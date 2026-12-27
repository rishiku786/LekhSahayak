const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

jest.mock('../agents/orchestrator', () => ({
  processComplaint: jest.fn(),
  analyzeImageForComplaint: jest.fn(),
  detectLocationFromPhoto: jest.fn(),
}));

jest.mock('../agents/chatbot', () => ({
  discussWithChatbot: jest.fn(async () => 'Mock'),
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

describe('Phase 4 Compound Indexes & Bounded Pagination', () => {
  let mongoServer;
  let app;
  let pwdHeadToken;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    await Complaint.init();
    ({ app } = createApp());

    const pwdDept = await Department.create({ name: 'Public Works Department (PWD)', slug: 'pwd' });
    const head = await User.create({
      name: 'PWD Head Perf',
      email: 'perf.head@test.local',
      password: 'password123',
      role: 'department_head',
      department: pwdDept._id.toString(),
      isVerified: true,
    });

    const loginRes = await request(app)
      .post('/api/auth/login')
      .send({ email: head.email, password: 'password123' });
    pwdHeadToken = loginRes.body.token;

    // Insert 25 complaints with colliding createdAt timestamps to verify stable _id tie-breaker
    const sharedDate = new Date('2026-12-27T10:00:00.000Z');
    const docs = [];
    for (let i = 0; i < 25; i += 1) {
      docs.push({
        trackingId: `SS-PERF${String(i).padStart(2, '0')}`,
        rawInput: `Perf issue ${i}`,
        formalText: `Formal perf issue ${i}`,
        problemType: 'Road',
        department: 'Public Works Department (PWD)',
        priority: i % 2 === 0 ? 'High' : 'Low',
        status: i < 20 ? 'Pending' : 'Resolved',
        location: 'Sector 14, Rewari',
        createdAt: sharedDate,
        updatedAt: sharedDate,
      });
    }
    // Add 10 complaints in another department to verify index selectivity
    for (let i = 0; i < 10; i += 1) {
      docs.push({
        trackingId: `SS-WTR${String(i).padStart(2, '0')}`,
        rawInput: `Water issue ${i}`,
        formalText: `Formal water issue ${i}`,
        problemType: 'Water',
        department: 'Water Supply Board',
        priority: 'Medium',
        status: 'Pending',
        location: 'Sector 5, Rewari',
        createdAt: sharedDate,
        updatedAt: sharedDate,
      });
    }
    await Complaint.collection.insertMany(docs);
  });

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongoServer) await mongoServer.stop();
  });

  test('department+status+createdAt compound index produces IXSCAN without blocking in-memory SORT', async () => {
    const explain = await Complaint.find({
      department: 'Public Works Department (PWD)',
      status: 'Pending',
    })
      .sort({ createdAt: -1, _id: -1 })
      .limit(10)
      .explain('executionStats');

    const planStr = JSON.stringify(explain.queryPlanner.winningPlan);
    expect(planStr).toContain('IXSCAN');
    expect(planStr).not.toContain('"stage":"SORT"');
    expect(explain.executionStats.nReturned).toBe(10);
    expect(explain.executionStats.totalDocsExamined).toBe(10);
  });

  test('bounded pagination preserves unpaginated array contract and provides stable tie-breaker across pages', async () => {
    // Unpaginated call returns full array of 25 PWD complaints
    const allRes = await request(app)
      .get('/api/admin/complaints')
      .set('Authorization', `Bearer ${pwdHeadToken}`);
    expect(allRes.status).toBe(200);
    expect(Array.isArray(allRes.body)).toBe(true);
    expect(allRes.body).toHaveLength(25);

    // Filtered & paginated call returns 10 per page with no overlap/gaps across colliding timestamps
    const page1 = await request(app)
      .get('/api/admin/complaints?status=Pending&page=1&limit=10')
      .set('Authorization', `Bearer ${pwdHeadToken}`);
    const page2 = await request(app)
      .get('/api/admin/complaints?status=Pending&page=2&limit=10')
      .set('Authorization', `Bearer ${pwdHeadToken}`);

    expect(page1.status).toBe(200);
    expect(page2.status).toBe(200);
    expect(page1.headers['x-total-count']).toBe('20');
    expect(page1.headers['x-total-pages']).toBe('2');
    expect(page1.body).toHaveLength(10);
    expect(page2.body).toHaveLength(10);

    const ids1 = new Set(page1.body.map((c) => c._id));
    const ids2 = new Set(page2.body.map((c) => c._id));
    const intersection = [...ids1].filter((id) => ids2.has(id));
    expect(intersection).toHaveLength(0);
    expect(page1.body.every((c) => c.status === 'Pending')).toBe(true);
    expect(page2.body.every((c) => c.status === 'Pending')).toBe(true);

    // Limit is clamped to max 100
    const clampedRes = await request(app)
      .get('/api/admin/complaints?limit=500')
      .set('Authorization', `Bearer ${pwdHeadToken}`);
    expect(clampedRes.status).toBe(200);
    expect(clampedRes.headers['x-limit']).toBe('100');
  });
});
