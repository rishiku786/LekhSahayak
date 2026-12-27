const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

// Mock external AI, geocoding, chatbot, and notification providers before loading app
jest.mock('../agents/orchestrator', () => {
  let seq = 0;
  return {
    processComplaint: jest.fn(async (rawInput, lat, lng, imagePaths, locationText) => {
      if (rawInput === 'SPAM_TEST') {
        const err = new Error('Rejected spam input');
        err.isValidationError = true;
        err.category = 'spam';
        throw err;
      }
      if (rawInput === 'NO_ADDR_TEST' && !lat && !lng && !locationText) {
        const err = new Error('Incomplete address');
        err.isValidationError = true;
        err.category = 'incomplete_address';
        throw err;
      }
      seq += 1;
      const isWater = /water|pipe|leak/i.test(rawInput);
      return {
        trackingId: `SS-TEST0${seq}`,
        rawInput: rawInput || 'Photo civic issue',
        formalText: `Formal draft for: ${rawInput || 'Photo civic issue'}`,
        formalTextTranslations: {
          hi: `औपचारिक शिकायत: ${rawInput || 'Photo civic issue'}`,
        },
        problemType: isWater ? 'Water' : 'Road',
        priority: 'High',
        priorityScore: 75,
        location: locationText || (lat && lng ? `Sector 14, Rewari (Lat: ${Number(lat).toFixed(5)}, Lng: ${Number(lng).toFixed(5)})` : 'Sector 14, Rewari'),
        department: isWater ? 'Water Supply Board' : 'Public Works Department (PWD)',
        status: 'Pending',
        language: 'English',
        sentiment: { score: -0.3, label: 'Frustrated' },
        isDuplicate: false,
        hasImageAnalysis: Array.isArray(imagePaths) && imagePaths.length > 0,
      };
    }),
    analyzeImageForComplaint: jest.fn(async () => ({
      hasCivicIssue: true,
      description: 'Broken road pothole',
      problemType: 'Road',
      severity: 'High',
      location_hint: null,
    })),
    detectLocationFromPhoto: jest.fn(async () => ({
      source: 'ai_visual',
      lat: null,
      lng: null,
      address: 'Main Market, Rewari',
      confidence: 'medium',
      clues: 'Shop signage',
    })),
  };
});

jest.mock('../agents/chatbot', () => ({
  discussWithChatbot: jest.fn(async (trackingId, question) => `Mock reply for ${trackingId || 'general'}: ${question}`),
}));

jest.mock('../services/notifications', () => ({
  sendSMS: jest.fn(async () => true),
  sendEmail: jest.fn(async () => true),
  sendStatusUpdate: jest.fn(async () => true),
  sendCriticalAlert: jest.fn(async () => true),
  sendSlaBreachAlert: jest.fn(async () => true),
}));

const { createApp } = require('../app');
const User = require('../models/User');
const Department = require('../models/Department');
const Complaint = require('../models/Complaint');
const AuditLog = require('../models/AuditLog');

// Minimal valid 1x1 PNG buffer
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64'
);

const complaintsUploadDir = path.join(__dirname, '..', 'uploads', 'complaints');
const proofsUploadDir = path.join(__dirname, '..', 'uploads', 'proofs');

const listExistingFiles = (dir) => {
  if (!fs.existsSync(dir)) return new Set();
  return new Set(fs.readdirSync(dir));
};

describe('Phase 1 Characterization Tests — LekhSahayak API', () => {
  let mongoServer;
  let app;
  let preExistingComplaintFiles;
  let preExistingProofFiles;

  let citizenToken;
  let pwdOfficerToken;
  let waterOfficerToken;
  let pwdHeadToken;
  let superAdminToken;

  let pwdOfficer;
  let pwdDept;
  let waterDept;

  beforeAll(async () => {
    preExistingComplaintFiles = listExistingFiles(complaintsUploadDir);
    preExistingProofFiles = listExistingFiles(proofsUploadDir);

    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());

    ({ app } = createApp());

    // Seed synthetic departments
    pwdDept = await Department.create({ name: 'Public Works Department (PWD)', slug: 'pwd' });
    waterDept = await Department.create({ name: 'Water Supply Board', slug: 'water-board' });

    // Seed synthetic users
    await User.create({
      name: 'Test Citizen',
      email: 'citizen@test.local',
      password: 'password123',
      phone: '9999900001',
      role: 'citizen',
      isVerified: true,
    });

    pwdOfficer = await User.create({
      name: 'PWD Officer',
      email: 'pwd.officer@test.local',
      password: 'password123',
      role: 'officer',
      department: pwdDept.name,
      isVerified: true,
    });

    const waterOfficer = await User.create({
      name: 'Water Officer',
      email: 'water.officer@test.local',
      password: 'password123',
      role: 'officer',
      department: waterDept.name,
      isVerified: true,
    });

    const pwdHead = await User.create({
      name: 'PWD Head',
      email: 'pwd.head@test.local',
      password: 'password123',
      role: 'department_head',
      department: pwdDept.name,
      isVerified: true,
    });

    await User.create({
      name: 'Super Admin',
      email: 'superadmin@test.local',
      password: 'password123',
      role: 'super_admin',
      isVerified: true,
    });

    pwdDept.head = pwdHead._id;
    pwdDept.officers.push(pwdOfficer._id);
    await pwdDept.save();

    waterDept.officers.push(waterOfficer._id);
    await waterDept.save();

    const loginAs = async (email) => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email, password: 'password123' });
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        success: true,
        token: expect.any(String),
        user: {
          email,
          role: expect.any(String),
        },
      });
      return res.body.token;
    };

    citizenToken = await loginAs('citizen@test.local');
    pwdOfficerToken = await loginAs('pwd.officer@test.local');
    waterOfficerToken = await loginAs('water.officer@test.local');
    pwdHeadToken = await loginAs('pwd.head@test.local');
    superAdminToken = await loginAs('superadmin@test.local');
  });

  afterAll(async () => {
    // Clean only files created during this test run
    for (const [dir, preSet] of [
      [complaintsUploadDir, preExistingComplaintFiles],
      [proofsUploadDir, preExistingProofFiles],
    ]) {
      if (fs.existsSync(dir)) {
        for (const file of fs.readdirSync(dir)) {
          if (!preSet.has(file)) {
            fs.unlinkSync(path.join(dir, file));
          }
        }
      }
    }

    await mongoose.disconnect();
    if (mongoServer) {
      await mongoServer.stop();
    }
  });

  describe('Upload restrictions & rate limits', () => {
    test('rejects non-image uploads with 400', async () => {
      const res = await request(app)
        .post('/api/complaint')
        .set('Authorization', `Bearer ${citizenToken}`)
        .field('message', 'Pothole near Sector 14 gate')
        .attach('images', Buffer.from('not-an-image'), {
          filename: 'note.txt',
          contentType: 'text/plain',
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/Only image files/i);
    });

    test('rejects more than 5 images with 400 LIMIT_FILE_COUNT', async () => {
      const req = request(app)
        .post('/api/complaint')
        .set('Authorization', `Bearer ${citizenToken}`)
        .field('message', 'Pothole near Sector 14 gate');

      for (let i = 0; i < 6; i += 1) {
        req.attach('images', TINY_PNG, { filename: `img-${i}.png`, contentType: 'image/png' });
      }

      const res = await req;
      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/Maximum 5 files allowed/i);
    });

    test('exposes RateLimit headers from complaintLimiter & generalLimiter', async () => {
      const res = await request(app)
        .post('/api/complaint')
        .send({});

      expect(res.status).toBe(400);
      expect(res.headers['ratelimit-limit']).toBeDefined();
      expect(res.headers['ratelimit-remaining']).toBeDefined();
    });
  });

  describe('End-to-end complaint lifecycle (citizen, guest, staff, resolution, feedback)', () => {
    let citizenTrackingId;
    let citizenComplaintId;
    let guestTrackingId;

    test('authenticated citizen submits multipart complaint with image and coordinates', async () => {
      const res = await request(app)
        .post('/api/complaint')
        .set('Authorization', `Bearer ${citizenToken}`)
        .field('message', 'Huge pothole on Sector 14 main road in Rewari')
        .field('lat', '28.1989')
        .field('lng', '76.6191')
        .attach('images', TINY_PNG, { filename: 'pothole.png', contentType: 'image/png' });

      expect(res.status).toBe(201);
      expect(res.body).toEqual({
        success: true,
        message: 'Complaint submitted successfully',
        trackingId: expect.stringMatching(/^SS-/),
        isDuplicate: false,
      });

      citizenTrackingId = res.body.trackingId;
      const saved = await Complaint.findOne({ trackingId: citizenTrackingId });
      expect(saved).not.toBeNull();
      expect(saved.citizen).not.toBeNull();
      expect(saved.department).toBe('Public Works Department (PWD)');
      expect(saved.status).toBe('Pending');
      expect(saved.images).toHaveLength(1);
      expect(saved.slaDeadline).toBeInstanceOf(Date);
      expect(saved.timeline).toHaveLength(1);
      citizenComplaintId = saved._id.toString();

      const audit = await AuditLog.findOne({ action: 'complaint_created', targetId: citizenTrackingId });
      expect(audit).not.toBeNull();
    });

    test('guest submission works without token via optionalAuth (citizen: null)', async () => {
      const res = await request(app)
        .post('/api/complaint')
        .field('message', 'Broken water pipe in Sector 5 main street Rewari')
        .field('locationText', 'Sector 5, Rewari');

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.trackingId).toMatch(/^SS-/);
      guestTrackingId = res.body.trackingId;

      const saved = await Complaint.findOne({ trackingId: guestTrackingId });
      expect(saved.citizen).toBeNull();
      expect(saved.department).toBe('Water Supply Board');
    });

    test('validation rejection from AI agent returns 400 with rejected: true', async () => {
      const res = await request(app)
        .post('/api/complaint')
        .send({ message: 'SPAM_TEST' });

      expect(res.status).toBe(400);
      expect(res.body).toMatchObject({
        error: expect.any(String),
        category: 'spam',
        rejected: true,
      });
    });

    test('track-by-ID lookup returns citizen-consumable fields and 404 for unknown ID', async () => {
      const res = await request(app).get(`/api/complaint/${citizenTrackingId}`);

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        trackingId: citizenTrackingId,
        status: 'Pending',
        problemType: 'Road',
        department: 'Public Works Department (PWD)',
        priority: 'High',
        priorityScore: 75,
        formalText: expect.any(String),
        formalTextTranslations: expect.objectContaining({ hi: expect.any(String) }),
        timeline: expect.any(Array),
        images: expect.any(Array),
      });

      const missingRes = await request(app).get('/api/complaint/SS-DOESNTEXIST');
      expect(missingRes.status).toBe(404);
    });

    test('route order: /api/complaint/check-duplicate is not swallowed by /api/complaint/:trackingId', async () => {
      const unauthRes = await request(app).get('/api/complaint/check-duplicate');
      expect(unauthRes.status).toBe(401);

      const citizenRes = await request(app)
        .get('/api/complaint/check-duplicate?problemType=Road&department=Public%20Works%20Department%20(PWD)')
        .set('Authorization', `Bearer ${citizenToken}`);
      expect(citizenRes.status).toBe(403);

      const officerRes = await request(app)
        .get('/api/complaint/check-duplicate?problemType=Road&department=Public%20Works%20Department%20(PWD)')
        .set('Authorization', `Bearer ${pwdOfficerToken}`);
      expect(officerRes.status).toBe(200);
      expect(Array.isArray(officerRes.body)).toBe(true);
    });

    test('role-based denial & department read isolation on admin routes', async () => {
      // Citizen denied on admin list & status update
      const citizenListRes = await request(app)
        .get('/api/admin/complaints')
        .set('Authorization', `Bearer ${citizenToken}`);
      expect(citizenListRes.status).toBe(403);

      const citizenUpdateRes = await request(app)
        .put(`/api/admin/complaint/${citizenComplaintId}`)
        .set('Authorization', `Bearer ${citizenToken}`)
        .send({ status: 'In Progress' });
      expect(citizenUpdateRes.status).toBe(403);

      // Officer denied from assigning officers (department_head / super_admin only)
      const officerAssignRes = await request(app)
        .put('/api/departments/pwd/assign')
        .set('Authorization', `Bearer ${pwdOfficerToken}`)
        .send({ complaintId: citizenComplaintId, officerId: pwdOfficer._id.toString() });
      expect(officerAssignRes.status).toBe(403);

      // Water officer does not see PWD complaint in GET /api/admin/complaints
      const waterListRes = await request(app)
        .get('/api/admin/complaints')
        .set('Authorization', `Bearer ${waterOfficerToken}`);
      expect(waterListRes.status).toBe(200);
      expect(waterListRes.body.some((c) => c.trackingId === citizenTrackingId)).toBe(false);
      expect(waterListRes.body.some((c) => c.trackingId === guestTrackingId)).toBe(true);

      // Super admin sees all complaints
      const adminListRes = await request(app)
        .get('/api/admin/complaints')
        .set('Authorization', `Bearer ${superAdminToken}`);
      expect(adminListRes.status).toBe(200);
      expect(adminListRes.body.length).toBeGreaterThanOrEqual(2);
    });

    test('authorized staff assignment, status update, internal note, and resolution with proof', async () => {
      // Department head assigns officer
      const assignRes = await request(app)
        .put('/api/departments/pwd/assign')
        .set('Authorization', `Bearer ${pwdHeadToken}`)
        .send({ complaintId: citizenComplaintId, officerId: pwdOfficer._id.toString() });
      expect(assignRes.status).toBe(200);
      expect(assignRes.body.assignedOfficer.email).toBe('pwd.officer@test.local');

      // Assigned officer updates status to In Progress
      const progressRes = await request(app)
        .put(`/api/admin/complaint/${citizenComplaintId}`)
        .set('Authorization', `Bearer ${pwdOfficerToken}`)
        .send({ status: 'In Progress' });
      expect(progressRes.status).toBe(200);
      expect(progressRes.body.status).toBe('In Progress');

      // Officer adds internal note
      const noteRes = await request(app)
        .post(`/api/admin/complaint/${citizenComplaintId}/notes`)
        .set('Authorization', `Bearer ${pwdOfficerToken}`)
        .send({ text: 'Repair crew dispatched' });
      expect(noteRes.status).toBe(200);
      expect(noteRes.body.adminNotes).toHaveLength(1);

      // Feedback before resolution fails with 400
      const earlyFeedbackRes = await request(app)
        .put(`/api/complaint/${citizenTrackingId}/feedback`)
        .send({ rating: 5, comment: 'Too early' });
      expect(earlyFeedbackRes.status).toBe(400);

      // Officer resolves complaint with multipart proof attachment
      const resolveRes = await request(app)
        .put(`/api/admin/complaint/${citizenComplaintId}/resolve`)
        .set('Authorization', `Bearer ${pwdOfficerToken}`)
        .attach('proofs', TINY_PNG, { filename: 'fixed.png', contentType: 'image/png' });

      expect(resolveRes.status).toBe(200);
      expect(resolveRes.body.status).toBe('Resolved');
      expect(resolveRes.body.resolutionProof).toHaveLength(1);

      const resolvedAudit = await AuditLog.findOne({
        action: 'complaint_resolved',
        targetId: citizenTrackingId,
      });
      expect(resolvedAudit).not.toBeNull();
    });

    test('citizen submits feedback after resolution', async () => {
      const invalidRes = await request(app)
        .put(`/api/complaint/${citizenTrackingId}/feedback`)
        .send({ rating: 6, comment: 'Out of bounds' });
      expect(invalidRes.status).toBe(400);

      const validRes = await request(app)
        .put(`/api/complaint/${citizenTrackingId}/feedback`)
        .send({ rating: 5, comment: 'Road repaired cleanly' });

      expect(validRes.status).toBe(200);
      expect(validRes.body).toEqual({
        success: true,
        message: 'Feedback submitted successfully',
      });

      const updated = await Complaint.findById(citizenComplaintId);
      expect(updated.feedback.rating).toBe(5);
      expect(updated.feedback.comment).toBe('Road repaired cleanly');

      const feedbackAudit = await AuditLog.findOne({
        action: 'feedback_submitted',
        targetId: citizenTrackingId,
      });
      expect(feedbackAudit).not.toBeNull();
    });
  });
});
