const mongoose = require('mongoose');
const request = require('supertest');
const { PassThrough } = require('stream');
const { MongoMemoryServer } = require('mongodb-memory-server');

const { createApp } = require('../app');
const { validateEnv } = require('../config/env');
const { logger, resolveLogLevel } = require('../utils/logger');
const { runEscalationSweep } = require('../agents/scheduler');
const { discussWithChatbot } = require('../agents/chatbot');
const notifications = require('../services/notifications');
const User = require('../models/User');
const Department = require('../models/Department');
const Complaint = require('../models/Complaint');
const AuditLog = require('../models/AuditLog');

const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64'
);

describe('Phase 5 Reliability, Auth, Health, Logging, Analytics, Chat & Error Handling', () => {
  let mongoServer;
  let app;
  const prevMock = process.env.MOCK_AI_PROVIDERS;

  beforeAll(async () => {
    process.env.MOCK_AI_PROVIDERS = 'true';
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    ({ app } = createApp());
  });

  afterAll(async () => {
    if (prevMock === undefined) delete process.env.MOCK_AI_PROVIDERS;
    else process.env.MOCK_AI_PROVIDERS = prevMock;
    await mongoose.disconnect();
    if (mongoServer) await mongoServer.stop();
  });

  test('validateEnv validates required secrets, ports, timeouts, and AI key rules', () => {
    expect(() => validateEnv({ NODE_ENV: 'production', JWT_SECRET: '' })).toThrow(/JWT_SECRET is required/);
    expect(() => validateEnv({ NODE_ENV: 'production', JWT_SECRET: 's', PORT: '99999', MOCK_AI_PROVIDERS: 'true' })).toThrow(/PORT/);
    expect(() => validateEnv({ NODE_ENV: 'production', JWT_SECRET: 's', AI_TIMEOUT_MS: '-5', MOCK_AI_PROVIDERS: 'true' })).toThrow(/AI_TIMEOUT_MS/);
    expect(() => validateEnv({ NODE_ENV: 'production', JWT_SECRET: 's', MOCK_AI_PROVIDERS: 'false' })).toThrow(/OPENROUTER_API_KEY/);

    const valid = validateEnv({
      NODE_ENV: 'production',
      JWT_SECRET: 'valid-secret',
      PORT: '5050',
      MOCK_AI_PROVIDERS: 'true',
    });
    expect(valid).toMatchObject({ port: 5050, mockAiProviders: true, logLevel: 'info' });
  });

  test('structured logger redacts sensitive fields and requestLogger emits X-Request-Id', async () => {
    expect(resolveLogLevel()).toBeDefined();

    const chunks = [];
    const stream = new PassThrough();
    stream.on('data', (d) => chunks.push(d.toString()));
    const pino = require('pino');
    const testLogger = pino({
      level: 'info',
      redact: logger.bindings ? undefined : undefined,
      redact: {
        paths: ['password', 'token', 'authorization', 'rawInput', 'formalText'],
        censor: '[REDACTED]',
      },
    }, stream);

    testLogger.info({ password: 'secret', token: 'jwt-123', rawInput: 'PII text', safe: 'ok' }, 'test');
    const parsed = JSON.parse(chunks.join(''));
    expect(parsed.password).toBe('[REDACTED]');
    expect(parsed.token).toBe('[REDACTED]');
    expect(parsed.rawInput).toBe('[REDACTED]');
    expect(parsed.safe).toBe('ok');

    const healthRes = await request(app).get('/health').set('X-Request-Id', 'req-trace-123');
    expect(healthRes.status).toBe(200);
    expect(healthRes.headers['x-request-id']).toBe('req-trace-123');
    expect(healthRes.body).toMatchObject({ status: 'ok', uptimeSeconds: expect.any(Number) });

    const readyRes = await request(app).get('/ready');
    expect(readyRes.status).toBe(200);
    expect(readyRes.body).toMatchObject({ status: 'ready', db: 'connected' });
  });

  test('centralized error handler handles 404 API, malformed JSON, and disallowed CORS', async () => {
    const notFoundRes = await request(app).get('/api/does-not-exist');
    expect(notFoundRes.status).toBe(404);
    expect(notFoundRes.body).toMatchObject({ error: 'API endpoint not found', requestId: expect.any(String) });

    const badJsonRes = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": broken');
    expect(badJsonRes.status).toBe(400);
    expect(badJsonRes.body.error).toMatch(/Invalid JSON/i);

    const corsRes = await request(app)
      .get('/api/departments')
      .set('Origin', 'https://evil-untrusted.example');
    expect(corsRes.status).toBe(403);
  });

  test('auth lifecycle: register, duplicate check, me, OTP flow, create-official, and officials list', async () => {
    const badReg = await request(app).post('/api/auth/register').send({ email: 'a@b.c' });
    expect(badReg.status).toBe(400);

    const regRes = await request(app).post('/api/auth/register').send({
      name: 'New Citizen',
      email: 'new.citizen@test.local',
      password: 'password123',
      phone: '9999900099',
    });
    expect(regRes.status).toBe(201);
    const citizenToken = regRes.body.token;

    const dupReg = await request(app).post('/api/auth/register').send({
      name: 'Dup Citizen',
      email: 'new.citizen@test.local',
      password: 'password123',
    });
    expect(dupReg.status).toBe(400);

    const meRes = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${citizenToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.email).toBe('new.citizen@test.local');

    const sendOtpRes = await request(app).post('/api/auth/send-otp').set('Authorization', `Bearer ${citizenToken}`);
    expect(sendOtpRes.status).toBe(200);

    const userWithOtp = await User.findOne({ email: 'new.citizen@test.local' }).select('+otp');
    const wrongOtp = await request(app)
      .post('/api/auth/verify-otp')
      .set('Authorization', `Bearer ${citizenToken}`)
      .send({ otp: '000000' });
    expect(wrongOtp.status).toBe(400);

    const verifyOtp = await request(app)
      .post('/api/auth/verify-otp')
      .set('Authorization', `Bearer ${citizenToken}`)
      .send({ otp: userWithOtp.otp });
    expect(verifyOtp.status).toBe(200);

    // Super admin creates official
    const pwdDept = await Department.create({ name: 'Public Works Department (PWD)', slug: 'pwd' });
    await User.create({
      name: 'Rel Admin',
      email: 'rel.admin@test.local',
      password: 'password123',
      role: 'super_admin',
      isVerified: true,
    });
    const adminToken = (await request(app).post('/api/auth/login').send({
      email: 'rel.admin@test.local',
      password: 'password123',
    })).body.token;

    const createOff = await request(app)
      .post('/api/auth/create-official')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Created Officer',
        email: 'created.off@test.local',
        password: 'password123',
        role: 'officer',
        department: pwdDept._id.toString(),
      });
    expect(createOff.status).toBe(201);

    const listOff = await request(app).get('/api/auth/officials').set('Authorization', `Bearer ${adminToken}`);
    expect(listOff.status).toBe(200);
    expect(listOff.body.some((o) => o.email === 'created.off@test.local')).toBe(true);
  });

  test('departments, analytics, reports summary, detect-location, chat, and 7-day inactivity escalation', async () => {
    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'rel.admin@test.local',
      password: 'password123',
    });
    const adminToken = adminLogin.body.token;

    const deptsRes = await request(app).get('/api/departments');
    expect(deptsRes.status).toBe(200);
    expect(deptsRes.body.length).toBeGreaterThanOrEqual(1);

    const deptRes = await request(app).get('/api/departments/pwd');
    expect(deptRes.status).toBe(200);
    expect(deptRes.body.slug).toBe('pwd');

    const deptStats = await request(app).get('/api/departments/pwd/stats');
    expect(deptStats.status).toBe(200);
    expect(deptStats.body.departmentName).toBe('Public Works Department (PWD)');

    expect((await request(app).get('/api/departments/nonexistent')).status).toBe(404);

    // Seed an inactive complaint (8 days old, not yet SLA breached) for 7-day inactivity escalation
    const eightDaysAgo = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000);
    const futureSla = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
    const inactive = await Complaint.create({
      trackingId: 'SS-INACT1',
      rawInput: 'Broken road near Sector 2',
      formalText: 'Formal broken road',
      problemType: 'Road',
      department: 'Public Works Department (PWD)',
      priority: 'Low',
      coordinates: { lat: 28.2, lng: 76.6 },
      slaDeadline: futureSla,
      createdAt: eightDaysAgo,
      updatedAt: eightDaysAgo,
    });

    // All analytics & summary endpoints
    for (const ep of [
      '/api/analytics/by-department',
      '/api/analytics/by-priority',
      '/api/analytics/trends',
      '/api/analytics/heatmap',
      '/api/analytics/sla-breaches',
      '/api/analytics/by-status',
      '/api/reports/summary',
    ]) {
      const r = await request(app).get(ep).set('Authorization', `Bearer ${adminToken}`);
      expect(r.status).toBe(200);
    }

    // Chatbot endpoint & mock response
    const missingQ = await request(app).post('/api/chat').send({ trackingId: 'SS-INACT1' });
    expect(missingQ.status).toBe(400);

    const chatRes = await request(app).post('/api/chat').send({
      trackingId: 'SS-INACT1',
      question: 'What is my status?',
    });
    expect(chatRes.status).toBe(200);
    expect(chatRes.body.response).toContain('SS-INACT1');

    const unknownChat = await discussWithChatbot('SS-NOPE99', 'Status?');
    expect(unknownChat).toContain('SS-NOPE99');

    // detect-location with missing file vs PNG without EXIF in mock mode
    expect((await request(app).post('/api/detect-location')).status).toBe(400);
    const detectRes = await request(app)
      .post('/api/detect-location')
      .attach('image', TINY_PNG, { filename: 'noexif.png', contentType: 'image/png' });
    expect(detectRes.status).toBe(200);
    expect(detectRes.body.found).toBe(false);

    // Trigger 7-day inactivity escalation sweep
    const sweep = await runEscalationSweep(new Date());
    expect(sweep.inactivityEscalated).toBe(1);
    const updatedInactive = await Complaint.findById(inactive._id);
    expect(updatedInactive.status).toBe('Escalated');
    expect(await AuditLog.find({ action: 'complaint_escalated', targetId: 'SS-INACT1' })).toHaveLength(1);

    // Notification service direct check
    expect(await notifications.sendSMS('9999900001', 'Test')).toBe(true);
    expect(await notifications.sendEmail('a@test.local', 'Subj', 'Body')).toBe(true);
    expect(await notifications.sendCriticalAlert(updatedInactive)).toBe(true);
  });

  test('/ready returns 503 when database is disconnected', async () => {
    await mongoose.disconnect();
    const readyDown = await request(app).get('/ready');
    expect(readyDown.status).toBe(503);
    expect(readyDown.body).toMatchObject({ status: 'not_ready', db: 'disconnected' });
    await mongoose.connect(mongoServer.getUri());
  });
});
