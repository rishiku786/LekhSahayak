const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

const { createApp } = require('../app');
const User = require('../models/User');
const Department = require('../models/Department');
const Complaint = require('../models/Complaint');
const AuditLog = require('../models/AuditLog');

describe('Phase 5 OpenAPI Spec & Mock-Provider End-to-End Demo', () => {
  let mongoServer;
  let app;
  const prevMockFlag = process.env.MOCK_AI_PROVIDERS;

  beforeAll(async () => {
    process.env.MOCK_AI_PROVIDERS = 'true';
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    ({ app } = createApp());
  });

  afterAll(async () => {
    if (prevMockFlag === undefined) delete process.env.MOCK_AI_PROVIDERS;
    else process.env.MOCK_AI_PROVIDERS = prevMockFlag;
    await mongoose.disconnect();
    if (mongoServer) await mongoServer.stop();
  });

  test('OpenAPI 3.0.3 spec is valid and served at /api/openapi.json and /api/docs', async () => {
    const specPath = path.join(__dirname, '..', 'docs', 'openapi.json');
    const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));

    expect(spec.openapi).toBe('3.0.3');
    expect(spec.paths['/complaint'].post.requestBody.content['multipart/form-data']).toBeDefined();
    expect(spec.paths['/complaint/{trackingId}'].get).toBeDefined();
    expect(spec.paths['/admin/complaint/{id}'].put).toBeDefined();
    expect(spec.paths['/admin/complaint/{id}/resolve'].put.requestBody.content['multipart/form-data']).toBeDefined();
    expect(spec.paths['/complaint/{trackingId}/feedback'].put).toBeDefined();

    const jsonRes = await request(app).get('/api/openapi.json');
    expect(jsonRes.status).toBe(200);
    expect(jsonRes.body.info.title).toBe('LekhSahayak Civic Complaint API');

    const docsRes = await request(app).get('/api/docs');
    expect(docsRes.status).toBe(200);
    expect(docsRes.text).toContain('/complaint');
  });

  test('mock-provider demo: submit once, retry same ID, dept update, public tracking, and 1 audit per transition', async () => {
    const pwdDept = await Department.create({ name: 'Public Works Department (PWD)', slug: 'pwd' });
    const waterDept = await Department.create({ name: 'Water Supply Board', slug: 'water-board' });

    await User.create({
      name: 'Demo Citizen',
      email: 'demo.citizen@test.local',
      password: 'password123',
      role: 'citizen',
      isVerified: true,
    });
    await User.create({
      name: 'Demo PWD Officer',
      email: 'demo.pwd@test.local',
      password: 'password123',
      role: 'officer',
      department: pwdDept._id.toString(),
      isVerified: true,
    });
    await User.create({
      name: 'Demo Water Officer',
      email: 'demo.water@test.local',
      password: 'password123',
      role: 'officer',
      department: waterDept._id.toString(),
      isVerified: true,
    });

    const login = async (email) =>
      (await request(app).post('/api/auth/login').send({ email, password: 'password123' })).body.token;

    const citizenToken = await login('demo.citizen@test.local');
    const pwdToken = await login('demo.pwd@test.local');
    const waterToken = await login('demo.water@test.local');

    // 1. Citizen submits once with Idempotency-Key (using real orchestrator in MOCK_AI_PROVIDERS=true mode)
    const submit1 = await request(app)
      .post('/api/complaint')
      .set('Authorization', `Bearer ${citizenToken}`)
      .set('Idempotency-Key', 'demo-key-1')
      .field('message', 'Broken road pothole near Sector 14 market')
      .field('locationText', 'Sector 14, Rewari');
    expect(submit1.status).toBe(201);
    const trackingId = submit1.body.trackingId;
    expect(trackingId).toMatch(/^SS-/);

    // 2. Retry recovers same trackingId
    const submitRetry = await request(app)
      .post('/api/complaint')
      .set('Authorization', `Bearer ${citizenToken}`)
      .set('Idempotency-Key', 'demo-key-1')
      .field('message', 'Broken road pothole near Sector 14 market')
      .field('locationText', 'Sector 14, Rewari');
    expect(submitRetry.status).toBe(201);
    expect(submitRetry.headers['x-idempotent-replay']).toBe('true');
    expect(submitRetry.body.trackingId).toBe(trackingId);

    // Failure case: same key with modified message -> 409 Conflict
    const conflictRes = await request(app)
      .post('/api/complaint')
      .set('Authorization', `Bearer ${citizenToken}`)
      .set('Idempotency-Key', 'demo-key-1')
      .field('message', 'Different complaint text')
      .field('locationText', 'Sector 14, Rewari');
    expect(conflictRes.status).toBe(409);

    // 3. Departmental update by PWD officer (and cross-dept denial for Water officer)
    const saved = await Complaint.findOne({ trackingId });
    expect(saved.department).toBe('Public Works Department (PWD)');

    const crossDeptRes = await request(app)
      .put(`/api/admin/complaint/${saved._id}`)
      .set('Authorization', `Bearer ${waterToken}`)
      .send({ status: 'In Progress' });
    expect(crossDeptRes.status).toBe(403);

    const deptUpdateRes = await request(app)
      .put(`/api/admin/complaint/${saved._id}`)
      .set('Authorization', `Bearer ${pwdToken}`)
      .send({ status: 'In Progress' });
    expect(deptUpdateRes.status).toBe(200);
    expect(deptUpdateRes.body.status).toBe('In Progress');

    // 4. Public tracking reflects status change without leaking internal notes
    const publicTrack = await request(app).get(`/api/complaint/${trackingId}`);
    expect(publicTrack.status).toBe(200);
    expect(publicTrack.body.status).toBe('In Progress');
    expect(publicTrack.body.adminNotes).toBeUndefined();

    // 5. Exactly one AuditLog per accepted transition
    const createdAudits = await AuditLog.find({ targetId: trackingId, action: 'complaint_created' });
    const statusAudits = await AuditLog.find({ targetId: trackingId, action: 'status_changed' });
    expect(createdAudits).toHaveLength(1);
    expect(statusAudits).toHaveLength(1);
  });
});
