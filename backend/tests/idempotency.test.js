const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

jest.mock('../agents/orchestrator', () => {
  let seq = 0;
  return {
    processComplaint: jest.fn(async (rawInput, lat, lng, imagePaths, locationText) => {
      await new Promise((r) => setTimeout(r, 80));
      seq += 1;
      return {
        trackingId: `SS-IDEM0${seq}`,
        rawInput: rawInput || 'Photo civic issue',
        formalText: `Formal draft for: ${rawInput}`,
        formalTextTranslations: { hi: `औपचारिक शिकायत: ${rawInput}` },
        problemType: 'Road',
        priority: 'High',
        priorityScore: 75,
        location: locationText || 'Sector 14, Rewari',
        department: 'Public Works Department (PWD)',
        status: 'Pending',
        language: 'English',
        sentiment: { score: -0.2, label: 'Frustrated' },
        isDuplicate: false,
        hasImageAnalysis: Array.isArray(imagePaths) && imagePaths.length > 0,
      };
    }),
    analyzeImageForComplaint: jest.fn(async () => null),
    detectLocationFromPhoto: jest.fn(async () => null),
  };
});

jest.mock('../agents/chatbot', () => ({
  discussWithChatbot: jest.fn(async () => 'Mock reply'),
}));

jest.mock('../services/notifications', () => ({
  sendSMS: jest.fn(async () => true),
  sendEmail: jest.fn(async () => true),
  sendStatusUpdate: jest.fn(async () => true),
  sendCriticalAlert: jest.fn(async () => true),
  sendSlaBreachAlert: jest.fn(async () => true),
}));

const { createApp } = require('../app');
const orchestrator = require('../agents/orchestrator');
const User = require('../models/User');
const Complaint = require('../models/Complaint');
const AuditLog = require('../models/AuditLog');
const IdempotencyRecord = require('../models/IdempotencyRecord');

const TINY_PNG_A = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64'
);
const TINY_PNG_B = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

const complaintsUploadDir = path.join(__dirname, '..', 'uploads', 'complaints');
const listFiles = (dir) => (fs.existsSync(dir) ? new Set(fs.readdirSync(dir)) : new Set());

describe('Phase 2 Idempotency, Provider Timeouts, and Cleanup', () => {
  let mongoServer;
  let app;
  let preExistingComplaintFiles;
  let citizenAToken;
  let citizenBToken;

  beforeAll(async () => {
    preExistingComplaintFiles = listFiles(complaintsUploadDir);
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    ({ app } = createApp());

    await User.create({
      name: 'Citizen A',
      email: 'citizen.a@test.local',
      password: 'password123',
      role: 'citizen',
      isVerified: true,
    });

    await User.create({
      name: 'Citizen B',
      email: 'citizen.b@test.local',
      password: 'password123',
      role: 'citizen',
      isVerified: true,
    });

    const login = async (email) => {
      const res = await request(app).post('/api/auth/login').send({ email, password: 'password123' });
      return res.body.token;
    };

    citizenAToken = await login('citizen.a@test.local');
    citizenBToken = await login('citizen.b@test.local');
  });

  afterAll(async () => {
    if (fs.existsSync(complaintsUploadDir)) {
      for (const file of fs.readdirSync(complaintsUploadDir)) {
        if (!preExistingComplaintFiles.has(file)) {
          fs.unlinkSync(path.join(complaintsUploadDir, file));
        }
      }
    }
    await mongoose.disconnect();
    if (mongoServer) await mongoServer.stop();
  });

  beforeEach(() => {
    orchestrator.processComplaint.mockClear();
  });

  test('parallel identical requests converge on the same trackingId with 1 Complaint and 1 AuditLog', async () => {
    const key = 'idem-parallel-1';
    const beforeFiles = listFiles(complaintsUploadDir);

    const sendOnce = () =>
      request(app)
        .post('/api/complaint')
        .set('Authorization', `Bearer ${citizenAToken}`)
        .set('Idempotency-Key', key)
        .field('message', 'Broken streetlight near Sector 14 market')
        .field('locationText', 'Sector 14, Rewari')
        .attach('images', TINY_PNG_A, { filename: 'lamp.png', contentType: 'image/png' });

    const [res1, res2] = await Promise.all([sendOnce(), sendOnce()]);

    expect(res1.status).toBe(201);
    expect(res2.status).toBe(201);
    expect(res1.body.trackingId).toBe(res2.body.trackingId);
    expect(orchestrator.processComplaint).toHaveBeenCalledTimes(1);

    const complaints = await Complaint.find({ trackingId: res1.body.trackingId });
    expect(complaints).toHaveLength(1);

    const audits = await AuditLog.find({ action: 'complaint_created', targetId: res1.body.trackingId });
    expect(audits).toHaveLength(1);

    // Only 1 newly uploaded file should remain (the replay's temp file was cleaned up)
    const afterFiles = listFiles(complaintsUploadDir);
    const addedFiles = [...afterFiles].filter((f) => !beforeFiles.has(f));
    expect(addedFiles).toHaveLength(1);
  });

  test('lost response followed by retry replays stored response without calling AI again', async () => {
    const key = 'idem-retry-1';

    const first = await request(app)
      .post('/api/complaint')
      .set('Authorization', `Bearer ${citizenAToken}`)
      .set('Idempotency-Key', key)
      .field('message', 'Drainage overflow near Bus Stand')
      .field('locationText', 'Bus Stand, Rewari');

    expect(first.status).toBe(201);
    expect(orchestrator.processComplaint).toHaveBeenCalledTimes(1);

    const retry = await request(app)
      .post('/api/complaint')
      .set('Authorization', `Bearer ${citizenAToken}`)
      .set('Idempotency-Key', key)
      .field('message', 'Drainage overflow near Bus Stand')
      .field('locationText', 'Bus Stand, Rewari');

    expect(retry.status).toBe(201);
    expect(retry.headers['x-idempotent-replay']).toBe('true');
    expect(retry.body.trackingId).toBe(first.body.trackingId);
    expect(orchestrator.processComplaint).toHaveBeenCalledTimes(1);
  });

  test('crash after saving complaint recovers on retry without duplicating complaint or audit log', async () => {
    const key = 'idem-crash-after-save';
    const first = await request(app)
      .post('/api/complaint')
      .set('Authorization', `Bearer ${citizenAToken}`)
      .set('Idempotency-Key', key)
      .field('message', 'Garbage pileup at Model Town')
      .field('locationText', 'Model Town, Rewari');

    expect(first.status).toBe(201);

    // Simulate crash right after Complaint.save() by resetting record to failed while keeping trackingId
    await IdempotencyRecord.updateOne(
      { key },
      { $set: { status: 'failed', responseStatus: null, responseBody: null } }
    );
    orchestrator.processComplaint.mockClear();

    const retry = await request(app)
      .post('/api/complaint')
      .set('Authorization', `Bearer ${citizenAToken}`)
      .set('Idempotency-Key', key)
      .field('message', 'Garbage pileup at Model Town')
      .field('locationText', 'Model Town, Rewari');

    expect(retry.status).toBe(201);
    expect(retry.body.trackingId).toBe(first.body.trackingId);
    expect(orchestrator.processComplaint).not.toHaveBeenCalled();

    const complaints = await Complaint.find({ trackingId: first.body.trackingId });
    expect(complaints).toHaveLength(1);

    const audits = await AuditLog.find({ action: 'complaint_created', targetId: first.body.trackingId });
    expect(audits).toHaveLength(1);
  });

  test('changed content or changed image under same Idempotency-Key returns 409 Conflict and cleans temp uploads', async () => {
    const key = 'idem-conflict-1';

    const ok = await request(app)
      .post('/api/complaint')
      .set('Authorization', `Bearer ${citizenAToken}`)
      .set('Idempotency-Key', key)
      .field('message', 'Water leakage at Gate 1')
      .field('locationText', 'Gate 1, Rewari')
      .attach('images', TINY_PNG_A, { filename: 'leak.png', contentType: 'image/png' });
    expect(ok.status).toBe(201);

    const beforeConflictFiles = listFiles(complaintsUploadDir);

    const changedText = await request(app)
      .post('/api/complaint')
      .set('Authorization', `Bearer ${citizenAToken}`)
      .set('Idempotency-Key', key)
      .field('message', 'Different complaint text')
      .field('locationText', 'Gate 1, Rewari')
      .attach('images', TINY_PNG_A, { filename: 'leak.png', contentType: 'image/png' });
    expect(changedText.status).toBe(409);

    const changedImage = await request(app)
      .post('/api/complaint')
      .set('Authorization', `Bearer ${citizenAToken}`)
      .set('Idempotency-Key', key)
      .field('message', 'Water leakage at Gate 1')
      .field('locationText', 'Gate 1, Rewari')
      .attach('images', TINY_PNG_B, { filename: 'leak.png', contentType: 'image/png' });
    expect(changedImage.status).toBe(409);

    const afterConflictFiles = listFiles(complaintsUploadDir);
    expect(afterConflictFiles.size).toBe(beforeConflictFiles.size);
  });

  test('independent citizens & guest contexts keep separate reports even with same key or problem', async () => {
    const sharedKey = 'attempt-001';

    const resA = await request(app)
      .post('/api/complaint')
      .set('Authorization', `Bearer ${citizenAToken}`)
      .set('Idempotency-Key', sharedKey)
      .field('message', 'Same pothole reported by Citizen A')
      .field('locationText', 'Circular Road, Rewari');

    const resB = await request(app)
      .post('/api/complaint')
      .set('Authorization', `Bearer ${citizenBToken}`)
      .set('Idempotency-Key', sharedKey)
      .field('message', 'Same pothole reported by Citizen A')
      .field('locationText', 'Circular Road, Rewari');

    expect(resA.status).toBe(201);
    expect(resB.status).toBe(201);
    expect(resA.body.trackingId).not.toBe(resB.body.trackingId);

    // Guest without private context cannot use Idempotency-Key (never uses IP)
    const missingCtxGuest = await request(app)
      .post('/api/complaint')
      .set('Idempotency-Key', sharedKey)
      .field('message', 'Guest report without context')
      .field('locationText', 'Circular Road, Rewari');
    expect(missingCtxGuest.status).toBe(400);

    // Two distinct guest contexts get independent reports
    const guest1 = await request(app)
      .post('/api/complaint')
      .set('Idempotency-Key', sharedKey)
      .set('X-Guest-Submission-Context', 'guest-session-alpha')
      .field('message', 'Guest report')
      .field('locationText', 'Circular Road, Rewari');

    const guest2 = await request(app)
      .post('/api/complaint')
      .set('Idempotency-Key', sharedKey)
      .set('X-Guest-Submission-Context', 'guest-session-beta')
      .field('message', 'Guest report')
      .field('locationText', 'Circular Road, Rewari');

    expect(guest1.status).toBe(201);
    expect(guest2.status).toBe(201);
    expect(guest1.body.trackingId).not.toBe(guest2.body.trackingId);
  });

  test('provider unavailability returns 503 without stack trace, cleans temp upload, and allows retry', async () => {
    const key = 'idem-provider-outage';
    const beforeFiles = listFiles(complaintsUploadDir);

    const providerErr = new Error('AI provider error: Timed out after 15000ms');
    providerErr.isProviderError = true;
    orchestrator.processComplaint.mockRejectedValueOnce(providerErr);

    const failedRes = await request(app)
      .post('/api/complaint')
      .set('Authorization', `Bearer ${citizenAToken}`)
      .set('Idempotency-Key', key)
      .field('message', 'Power outage in Sector 3')
      .field('locationText', 'Sector 3, Rewari')
      .attach('images', TINY_PNG_A, { filename: 'outage.png', contentType: 'image/png' });

    expect(failedRes.status).toBe(503);
    expect(failedRes.body.stack).toBeUndefined();
    expect(listFiles(complaintsUploadDir).size).toBe(beforeFiles.size);

    // Retry succeeds once provider recovers
    const retryRes = await request(app)
      .post('/api/complaint')
      .set('Authorization', `Bearer ${citizenAToken}`)
      .set('Idempotency-Key', key)
      .field('message', 'Power outage in Sector 3')
      .field('locationText', 'Sector 3, Rewari')
      .attach('images', TINY_PNG_A, { filename: 'outage.png', contentType: 'image/png' });

    expect(retryRes.status).toBe(201);
    expect(retryRes.body.trackingId).toMatch(/^SS-/);
    expect(listFiles(complaintsUploadDir).size).toBe(beforeFiles.size + 1);
  });

  test('real orchestrator times out hanging AI provider with isProviderError instead of hanging or fabricating', async () => {
    jest.resetModules();
    process.env.AI_TIMEOUT_MS = '50';

    let realOrchestrator;
    jest.isolateModules(() => {
      jest.doMock('openai', () => {
        return jest.fn().mockImplementation(() => ({
          chat: {
            completions: {
              create: jest.fn(() => new Promise(() => {})), // never resolves
            },
          },
        }));
      });
      realOrchestrator = jest.requireActual('../agents/orchestrator');
    });

    await expect(
      realOrchestrator.processComplaint('Water pipe burst near Sector 4', null, null, [], 'Sector 4, Rewari')
    ).rejects.toMatchObject({ isProviderError: true });

    delete process.env.AI_TIMEOUT_MS;
  });
});
