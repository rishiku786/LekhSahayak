const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

jest.mock('../agents/orchestrator', () => {
  let seq = 0;
  return {
    processComplaint: jest.fn(async (rawInput, lat, lng, imagePaths, locationText) => {
      seq += 1;
      const isWater = /water/i.test(rawInput);
      return {
        trackingId: `SS-WF00${seq}`,
        rawInput,
        formalText: `Formal: ${rawInput}`,
        formalTextTranslations: { hi: `औपचारिक: ${rawInput}` },
        problemType: isWater ? 'Water' : 'Road',
        priority: 'Medium',
        priorityScore: 50,
        location: locationText || 'Sector 14, Rewari',
        department: isWater ? 'Water Supply Board' : 'Public Works Department (PWD)',
        status: 'Pending',
        language: 'English',
        sentiment: { score: 0, label: 'Neutral' },
        isDuplicate: false,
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
const notifications = require('../services/notifications');
const { runEscalationSweep } = require('../agents/scheduler');
const User = require('../models/User');
const Department = require('../models/Department');
const Complaint = require('../models/Complaint');
const AuditLog = require('../models/AuditLog');

const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64'
);

const proofsUploadDir = path.join(__dirname, '..', 'uploads', 'proofs');
const listFiles = (dir) => (fs.existsSync(dir) ? new Set(fs.readdirSync(dir)) : new Set());

describe('Phase 3 Workflow, RBAC, Public Redaction, Concurrency & SLA Scheduler', () => {
  let mongoServer;
  let app;
  let preExistingProofFiles;

  let citizenA;
  let citizenB;
  let pwdOfficer1;
  let pwdOfficer2;
  let waterOfficer;
  let pwdHead;
  let superAdmin;

  let citizenAToken;
  let citizenBToken;
  let pwdOfficer1Token;
  let pwdOfficer2Token;
  let waterOfficerToken;
  let pwdHeadToken;
  let superAdminToken;

  beforeAll(async () => {
    preExistingProofFiles = listFiles(proofsUploadDir);
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    ({ app } = createApp());

    const pwdDept = await Department.create({ name: 'Public Works Department (PWD)', slug: 'pwd' });
    const waterDept = await Department.create({ name: 'Water Supply Board', slug: 'water-board' });

    citizenA = await User.create({
      name: 'Citizen A',
      email: 'wf.citizena@test.local',
      password: 'password123',
      phone: '9999900011',
      role: 'citizen',
      isVerified: true,
    });
    citizenB = await User.create({
      name: 'Citizen B',
      email: 'wf.citizenb@test.local',
      password: 'password123',
      role: 'citizen',
      isVerified: true,
    });

    // Seed with Department._id string (matching seed.js / create-official) to verify ID-vs-Name resolution
    pwdOfficer1 = await User.create({
      name: 'PWD Officer 1',
      email: 'wf.pwd.off1@test.local',
      password: 'password123',
      role: 'officer',
      department: pwdDept._id.toString(),
      isVerified: true,
    });
    pwdOfficer2 = await User.create({
      name: 'PWD Officer 2',
      email: 'wf.pwd.off2@test.local',
      password: 'password123',
      role: 'officer',
      department: pwdDept._id.toString(),
      isVerified: true,
    });
    waterOfficer = await User.create({
      name: 'Water Officer',
      email: 'wf.water.off@test.local',
      password: 'password123',
      role: 'officer',
      department: waterDept._id.toString(),
      isVerified: true,
    });
    pwdHead = await User.create({
      name: 'PWD Head',
      email: 'wf.pwd.head@test.local',
      password: 'password123',
      role: 'department_head',
      department: pwdDept._id.toString(),
      isVerified: true,
    });
    superAdmin = await User.create({
      name: 'Super Admin',
      email: 'wf.admin@test.local',
      password: 'password123',
      role: 'super_admin',
      isVerified: true,
    });

    pwdDept.head = pwdHead._id;
    pwdDept.officers.push(pwdOfficer1._id, pwdOfficer2._id);
    await pwdDept.save();

    waterDept.officers.push(waterOfficer._id);
    await waterDept.save();

    const login = async (email) => {
      const res = await request(app).post('/api/auth/login').send({ email, password: 'password123' });
      return res.body.token;
    };

    citizenAToken = await login(citizenA.email);
    citizenBToken = await login(citizenB.email);
    pwdOfficer1Token = await login(pwdOfficer1.email);
    pwdOfficer2Token = await login(pwdOfficer2.email);
    waterOfficerToken = await login(waterOfficer.email);
    pwdHeadToken = await login(pwdHead.email);
    superAdminToken = await login(superAdmin.email);
  });

  afterAll(async () => {
    jest.useRealTimers();
    if (fs.existsSync(proofsUploadDir)) {
      for (const file of fs.readdirSync(proofsUploadDir)) {
        if (!preExistingProofFiles.has(file)) {
          fs.unlinkSync(path.join(proofsUploadDir, file));
        }
      }
    }
    await mongoose.disconnect();
    if (mongoServer) await mongoServer.stop();
  });

  beforeEach(() => {
    notifications.sendStatusUpdate.mockClear();
    notifications.sendSlaBreachAlert.mockClear();
  });

  test('resolves Department._id on staff accounts, enforces cross-dept & ownership checks, and redacts public tracking', async () => {
    const fileRes = await request(app)
      .post('/api/complaint')
      .set('Authorization', `Bearer ${citizenAToken}`)
      .field('message', 'Road broken near PWD chowk')
      .field('lat', '28.1989')
      .field('lng', '76.6191')
      .field('locationText', 'PWD Chowk, Rewari');
    expect(fileRes.status).toBe(201);
    const pwdTrackingId = fileRes.body.trackingId;

    const waterFileRes = await request(app)
      .post('/api/complaint')
      .set('Authorization', `Bearer ${citizenBToken}`)
      .field('message', 'Water supply low in Sector 8')
      .field('locationText', 'Sector 8, Rewari');
    expect(waterFileRes.status).toBe(201);
    const waterTrackingId = waterFileRes.body.trackingId;

    const pwdDoc = await Complaint.findOne({ trackingId: pwdTrackingId });

    // Staff seeded with Department._id sees only their own department
    const pwdList = await request(app)
      .get('/api/admin/complaints')
      .set('Authorization', `Bearer ${pwdHeadToken}`);
    expect(pwdList.status).toBe(200);
    expect(pwdList.body.some((c) => c.trackingId === pwdTrackingId)).toBe(true);
    expect(pwdList.body.some((c) => c.trackingId === waterTrackingId)).toBe(false);

    // Cross-department reads, updates, notes, resolves, assignments, duplicates, exports return 403
    expect(
      (await request(app).get('/api/departments/pwd/complaints').set('Authorization', `Bearer ${waterOfficerToken}`)).status
    ).toBe(403);
    expect(
      (await request(app)
        .get('/api/complaint/check-duplicate?problemType=Road&department=Public%20Works%20Department%20(PWD)')
        .set('Authorization', `Bearer ${waterOfficerToken}`)).status
    ).toBe(403);
    expect(
      (await request(app)
        .put(`/api/admin/complaint/${pwdDoc._id}`)
        .set('Authorization', `Bearer ${waterOfficerToken}`)
        .send({ status: 'In Progress' })).status
    ).toBe(403);
    expect(
      (await request(app)
        .post(`/api/admin/complaint/${pwdDoc._id}/notes`)
        .set('Authorization', `Bearer ${waterOfficerToken}`)
        .send({ text: 'Unauthorized note' })).status
    ).toBe(403);

    const beforeProofs = listFiles(proofsUploadDir);
    const crossResolve = await request(app)
      .put(`/api/admin/complaint/${pwdDoc._id}/resolve`)
      .set('Authorization', `Bearer ${waterOfficerToken}`)
      .attach('proofs', TINY_PNG, { filename: 'unauth.png', contentType: 'image/png' });
    expect(crossResolve.status).toBe(403);
    // Proof file from denied cross-dept resolve must be cleaned up
    expect(listFiles(proofsUploadDir).size).toBe(beforeProofs.size);

    expect(
      (await request(app)
        .put('/api/departments/pwd/assign')
        .set('Authorization', `Bearer ${pwdHeadToken}`)
        .send({ complaintId: pwdDoc._id.toString(), officerId: waterOfficer._id.toString() })).status
    ).toBe(403);

    // Assign to PWD Officer 1; PWD Officer 2 is then blocked from mutating Officer 1's assigned complaint
    const assignRes = await request(app)
      .put('/api/departments/pwd/assign')
      .set('Authorization', `Bearer ${pwdHeadToken}`)
      .send({ complaintId: pwdDoc._id.toString(), officerId: pwdOfficer1._id.toString() });
    expect(assignRes.status).toBe(200);

    expect(
      (await request(app)
        .put(`/api/admin/complaint/${pwdDoc._id}`)
        .set('Authorization', `Bearer ${pwdOfficer2Token}`)
        .send({ status: 'In Progress' })).status
    ).toBe(403);

    // PWD Officer 1 adds internal note
    const noteRes = await request(app)
      .post(`/api/admin/complaint/${pwdDoc._id}/notes`)
      .set('Authorization', `Bearer ${pwdOfficer1Token}`)
      .send({ text: 'Internal crew phone: 9876543210' });
    expect(noteRes.status).toBe(200);

    // Public, citizen, and cross-dept tracking responses omit internal notes and private fields
    for (const token of [null, citizenAToken, waterOfficerToken]) {
      const req = request(app).get(`/api/complaint/${pwdTrackingId}`);
      if (token) req.set('Authorization', `Bearer ${token}`);
      const trackRes = await req;
      expect(trackRes.status).toBe(200);
      expect(trackRes.body.trackingId).toBe(pwdTrackingId);
      expect(trackRes.body.adminNotes).toBeUndefined();
      expect(trackRes.body.citizen).toBeUndefined();
      expect(trackRes.body.rawInput).toBeUndefined();
      expect(trackRes.body.coordinates).toBeUndefined();
    }

    // Same-dept staff sees adminNotes for ComplaintDetail.jsx
    const staffTrackRes = await request(app)
      .get(`/api/complaint/${pwdTrackingId}`)
      .set('Authorization', `Bearer ${pwdOfficer1Token}`);
    expect(staffTrackRes.status).toBe(200);
    expect(staffTrackRes.body.adminNotes).toHaveLength(1);

    // PDF export ownership & CSV department scope
    expect(
      (await request(app).get(`/api/reports/pdf/${pwdTrackingId}`).set('Authorization', `Bearer ${citizenBToken}`)).status
    ).toBe(403);
    expect(
      (await request(app).get(`/api/reports/pdf/${pwdTrackingId}`).set('Authorization', `Bearer ${waterOfficerToken}`)).status
    ).toBe(403);
    expect(
      (await request(app).get(`/api/reports/pdf/${pwdTrackingId}`).set('Authorization', `Bearer ${citizenAToken}`)).status
    ).toBe(200);
    expect(
      (await request(app).get('/api/reports/csv?department=Water%20Supply%20Board').set('Authorization', `Bearer ${pwdHeadToken}`)).status
    ).toBe(403);
    const pwdCsv = await request(app).get('/api/reports/csv').set('Authorization', `Bearer ${pwdHeadToken}`);
    expect(pwdCsv.status).toBe(200);
    expect(pwdCsv.text).toContain(pwdTrackingId);
    expect(pwdCsv.text).not.toContain(waterTrackingId);

    // Analytics authorization & department scoping
    expect((await request(app).get('/api/analytics/overview')).status).toBe(401);
    expect((await request(app).get('/api/analytics/overview').set('Authorization', `Bearer ${pwdOfficer1Token}`)).status).toBe(403);
    const headOverview = await request(app).get('/api/analytics/overview').set('Authorization', `Bearer ${pwdHeadToken}`);
    expect(headOverview.status).toBe(200);
    expect(headOverview.body.total).toBe(1);
    const adminOverview = await request(app).get('/api/analytics/overview').set('Authorization', `Bearer ${superAdminToken}`);
    expect(adminOverview.status).toBe(200);
    expect(adminOverview.body.total).toBeGreaterThanOrEqual(2);
  });

  test('simultaneous staff updates use conditional locking and priority override updates SLA deadline', async () => {
    const res = await request(app)
      .post('/api/complaint')
      .set('Authorization', `Bearer ${citizenAToken}`)
      .field('message', 'Manhole cover missing near Market')
      .field('locationText', 'Market Road, Rewari');
    const doc = await Complaint.findOne({ trackingId: res.body.trackingId });

    // Priority override from Medium (72h) to Critical (24h) recalculates slaDeadline
    const oldDeadlineMs = new Date(doc.slaDeadline).getTime();
    const overrideRes = await request(app)
      .put(`/api/admin/complaint/${doc._id}/priority-override`)
      .set('Authorization', `Bearer ${pwdHeadToken}`)
      .send({ priority: 'Critical', priorityScore: 95 });
    expect(overrideRes.status).toBe(200);
    expect(overrideRes.body.priority).toBe('Critical');
    expect(new Date(overrideRes.body.slaDeadline).getTime()).toBeLessThan(oldDeadlineMs);

    // Two concurrent updates competing at same version: only one succeeds, other gets 409
    const [u1, u2] = await Promise.all([
      request(app)
        .put(`/api/admin/complaint/${doc._id}`)
        .set('Authorization', `Bearer ${pwdHeadToken}`)
        .send({ status: 'In Progress', expectedVersion: overrideRes.body.__v }),
      request(app)
        .put(`/api/admin/complaint/${doc._id}`)
        .set('Authorization', `Bearer ${pwdOfficer1Token}`)
        .send({ status: 'In Progress', expectedVersion: overrideRes.body.__v }),
    ]);

    const statuses = [u1.status, u2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 409]);

    const statusAudits = await AuditLog.find({ action: 'status_changed', targetId: doc.trackingId });
    expect(statusAudits).toHaveLength(1);
    expect(notifications.sendStatusUpdate).toHaveBeenCalledTimes(1);

    // Resolve and verify resolved complaint cannot be reopened
    const resolved = await request(app)
      .put(`/api/admin/complaint/${doc._id}/resolve`)
      .set('Authorization', `Bearer ${pwdOfficer1Token}`)
      .attach('proofs', TINY_PNG, { filename: 'done.png', contentType: 'image/png' });
    expect(resolved.status).toBe(200);

    const reopenAttempt = await request(app)
      .put(`/api/admin/complaint/${doc._id}`)
      .set('Authorization', `Bearer ${superAdminToken}`)
      .send({ status: 'Pending' });
    expect(reopenAttempt.status).toBe(409);
  });

  test('fake-clock SLA escalation: before/at/after deadline, duplicate ticks, resolve race, and notification retry', async () => {
    jest.useFakeTimers({
      doNotFake: [
        'hrtime',
        'nextTick',
        'performance',
        'queueMicrotask',
        'setTimeout',
        'clearTimeout',
        'setInterval',
        'clearInterval',
        'setImmediate',
        'clearImmediate',
      ],
    });

    const baseMs = Date.now() + 60 * 1000;
    const t0 = new Date(baseMs);
    const deadline = new Date(baseMs + 24 * 60 * 60 * 1000);
    jest.setSystemTime(t0);

    const c1 = await Complaint.create({
      trackingId: 'SS-SLA001',
      rawInput: 'Broken pole',
      formalText: 'Formal broken pole',
      problemType: 'Road',
      department: 'Public Works Department (PWD)',
      priority: 'Critical',
      slaDeadline: deadline,
    });

    // 1. Before deadline -> no escalation
    const beforeDeadline = new Date(deadline.getTime() - 1000);
    jest.setSystemTime(beforeDeadline);
    const beforeSweep = await runEscalationSweep(beforeDeadline);
    expect(beforeSweep.slaEscalated).toBe(0);
    expect((await Complaint.findById(c1._id)).status).toBe('Pending');
    expect(notifications.sendSlaBreachAlert).not.toHaveBeenCalled();

    // 2. Notification fails transiently on first attempt at deadline, then succeeds on retry without re-escalating
    notifications.sendSlaBreachAlert.mockRejectedValueOnce(new Error('Gateway timeout'));
    jest.setSystemTime(deadline);

    const firstSweep = await runEscalationSweep(deadline);
    expect(firstSweep.slaEscalated).toBe(1);
    expect(firstSweep.notifications.failedCount).toBe(1);

    let afterFirst = await Complaint.findById(c1._id);
    expect(afterFirst.status).toBe('Escalated');
    expect(afterFirst.timeline[afterFirst.timeline.length - 1].actor).toBe('System (Scheduler)');
    expect(afterFirst.notificationIntents[0].status).toBe('failed');
    expect(afterFirst.notificationIntents[0].attempts).toBe(1);

    // Duplicate parallel scheduler ticks after deadline: neither re-escalates, notification retry succeeds once
    const afterDeadline = new Date(deadline.getTime() + 60 * 60 * 1000);
    jest.setSystemTime(afterDeadline);
    const [tickA, tickB] = await Promise.all([
      runEscalationSweep(afterDeadline),
      runEscalationSweep(afterDeadline),
    ]);

    expect(tickA.slaEscalated + tickB.slaEscalated).toBe(0);
    expect(tickA.notifications.sentCount + tickB.notifications.sentCount).toBe(1);

    // Subsequent tick sends zero notifications
    const tickC = await runEscalationSweep(new Date(deadline.getTime() + 2 * 60 * 60 * 1000));
    expect(tickC.notifications.sentCount).toBe(0);

    const escalationAudits = await AuditLog.find({ action: 'complaint_escalated', targetId: 'SS-SLA001' });
    expect(escalationAudits).toHaveLength(1);
    // 1 failed attempt + 1 successful retry = 2 calls total
    expect(notifications.sendSlaBreachAlert).toHaveBeenCalledTimes(2);

    // 3. Resolution racing with SLA escalation: resolved complaint must never be reopened by scheduler
    notifications.sendSlaBreachAlert.mockClear();
    const c2 = await Complaint.create({
      trackingId: 'SS-RACE02',
      rawInput: 'Pothole near gate',
      formalText: 'Formal pothole',
      problemType: 'Road',
      department: 'Public Works Department (PWD)',
      priority: 'Critical',
      slaDeadline: deadline,
    });

    const [resolveRaceRes, sweepRaceRes] = await Promise.all([
      request(app)
        .put(`/api/admin/complaint/${c2._id}/resolve`)
        .set('Authorization', `Bearer ${pwdOfficer1Token}`)
        .attach('proofs', TINY_PNG, { filename: 'race-proof.png', contentType: 'image/png' }),
      runEscalationSweep(afterDeadline),
    ]);

    const c2Final = await Complaint.findById(c2._id);
    const c2EscAudits = await AuditLog.find({ action: 'complaint_escalated', targetId: 'SS-RACE02' });
    const c2ResAudits = await AuditLog.find({ action: 'complaint_resolved', targetId: 'SS-RACE02' });

    expect(c2EscAudits).toHaveLength(sweepRaceRes.slaEscalated);
    if (resolveRaceRes.status === 200) {
      expect(c2Final.status).toBe('Resolved');
      expect(c2Final.timeline[c2Final.timeline.length - 1].actor).toBe(pwdOfficer1.name);
      expect(c2ResAudits).toHaveLength(1);
    } else {
      // Scheduler committed before resolve's conditional update, so resolve rejected with 409
      expect(resolveRaceRes.status).toBe(409);
      expect(sweepRaceRes.slaEscalated).toBe(1);
      expect(c2Final.status).toBe('Escalated');
      expect(c2Final.timeline[c2Final.timeline.length - 1].actor).toBe('System (Scheduler)');
      expect(c2ResAudits).toHaveLength(0);
    }

    // Once resolved, subsequent scheduler ticks must NEVER reopen it
    if (c2Final.status !== 'Resolved') {
      const resolveAfter = await request(app)
        .put(`/api/admin/complaint/${c2._id}/resolve`)
        .set('Authorization', `Bearer ${pwdOfficer1Token}`)
        .attach('proofs', TINY_PNG, { filename: 'race-proof-after.png', contentType: 'image/png' });
      expect(resolveAfter.status).toBe(200);
    }
    notifications.sendSlaBreachAlert.mockClear();
    const postResolveTick = await runEscalationSweep(new Date(deadline.getTime() + 24 * 60 * 60 * 1000));
    expect(postResolveTick.slaEscalated).toBe(0);
    expect((await Complaint.findById(c2._id)).status).toBe('Resolved');
    expect(notifications.sendSlaBreachAlert).not.toHaveBeenCalled();

    jest.useRealTimers();
  });
});
