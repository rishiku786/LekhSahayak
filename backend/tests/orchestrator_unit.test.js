const fs = require('fs');
const path = require('path');
const EventEmitter = require('events');
const mongoose = require('mongoose');
const request = require('supertest');
const { MongoMemoryServer } = require('mongodb-memory-server');

const { createApp } = require('../app');
const User = require('../models/User');
const Department = require('../models/Department');
const Complaint = require('../models/Complaint');

const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=',
  'base64'
);

describe('Phase 5 Orchestrator, Chatbot & Department Queue Coverage Tests', () => {
  let mongoServer;
  let app;
  let tempImagePath;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    ({ app } = createApp());

    const tmpDir = path.join(__dirname, '..', 'uploads', 'complaints');
    fs.mkdirSync(tmpDir, { recursive: true });
    tempImagePath = path.join(tmpDir, `unit-test-${Date.now()}.png`);
    fs.writeFileSync(tempImagePath, TINY_PNG);
  });

  afterAll(async () => {
    if (tempImagePath && fs.existsSync(tempImagePath)) {
      fs.unlinkSync(tempImagePath);
    }
    await mongoose.disconnect();
    if (mongoServer) await mongoServer.stop();
  });

  test('orchestrator real LLM pipeline with mocked OpenAI, https reverseGeocode, and exifr', async () => {
    const prevMock = process.env.MOCK_AI_PROVIDERS;
    delete process.env.MOCK_AI_PROVIDERS;

    let realOrch;
    jest.isolateModules(() => {
      let callCount = 0;
      jest.doMock('openai', () => {
        return jest.fn().mockImplementation(() => ({
          chat: {
            completions: {
              create: jest.fn(async (params) => {
                callCount += 1;
                const promptText = JSON.stringify(params.messages);
                if (promptText.includes('Analyze this image and identify if it shows a civic')) {
                  return {
                    choices: [{
                      message: {
                        content: JSON.stringify({
                          hasCivicIssue: true,
                          description: 'Broken main road near Sector 14',
                          problemType: 'Road',
                          severity: 'High',
                          location_hint: 'Sector 14',
                        }),
                      },
                    }],
                  };
                }
                if (promptText.includes('strict content moderator')) {
                  const isSpam = promptText.includes('SPAM_REJECT');
                  return {
                    choices: [{
                      message: {
                        content: JSON.stringify({
                          isValid: !isSpam,
                          reason: isSpam ? 'Spam rejected' : '',
                          category: isSpam ? 'spam' : 'civic',
                        }),
                      },
                    }],
                  };
                }
                if (promptText.includes('isAddressComplete')) {
                  const incomplete = promptText.includes('ONLY_CITY');
                  return {
                    choices: [{
                      message: {
                        content: JSON.stringify({
                          isAddressComplete: !incomplete,
                          reason: incomplete ? 'Exact locality required' : '',
                        }),
                      },
                    }],
                  };
                }
                if (promptText.includes('sentiment_score')) {
                  return {
                    choices: [{
                      message: {
                        content: JSON.stringify({
                          language: 'Hinglish',
                          sentiment_score: -0.6,
                          sentiment_label: 'Angry',
                        }),
                      },
                    }],
                  };
                }
                if (promptText.includes('safety_risk')) {
                  return {
                    choices: [{
                      message: {
                        content: JSON.stringify({
                          problem_type: 'Road',
                          metrics: { safety_risk: 8, public_impact: 7, urgency: 8 },
                          location_details: 'Sector 14, Rewari',
                        }),
                      },
                    }],
                  };
                }
                if (promptText.includes('government correspondence clerk')) {
                  return {
                    choices: [{
                      message: { content: 'To, The Concerned Authority, PWD\nSubject: Broken Road\nPlease fix.' },
                    }],
                  };
                }
                if (promptText.includes('Hindi (hi)')) {
                  return {
                    choices: [{
                      message: { content: JSON.stringify({ hi: 'hi-t', mr: 'mr-t', bn: 'bn-t', gu: 'gu-t' }) },
                    }],
                  };
                }
                if (promptText.includes('Punjabi (pa)')) {
                  return {
                    choices: [{
                      message: { content: JSON.stringify({ pa: 'pa-t', ta: 'ta-t', te: 'te-t' }) },
                    }],
                  };
                }
                if (promptText.includes('department_name')) {
                  return {
                    choices: [{
                      message: { content: JSON.stringify({ department_name: 'Public Works Department (PWD)' }) },
                    }],
                  };
                }
                if (promptText.includes('locationFound')) {
                  return {
                    choices: [{
                      message: {
                        content: JSON.stringify({
                          locationFound: true,
                          locationName: 'Main Chowk, Rewari',
                          confidence: 'high',
                          clues: 'Road sign',
                        }),
                      },
                    }],
                  };
                }
                return { choices: [{ message: { content: '{}' } }] };
              }),
            },
          },
        }));
      });

      jest.doMock('https', () => ({
        get: jest.fn((url, opts, cb) => {
          const res = new EventEmitter();
          res.statusCode = 200;
          process.nextTick(() => {
            cb(res);
            res.emit('data', JSON.stringify({
              address: { road: 'Circular Road', suburb: 'Sector 14', city: 'Rewari', state: 'Haryana' },
            }));
            res.emit('end');
          });
          return { setTimeout: jest.fn(), on: jest.fn(), destroy: jest.fn() };
        }),
      }));

      jest.doMock('exifr', () => ({
        gps: jest.fn()
          .mockResolvedValueOnce({ latitude: 28.1989, longitude: 76.6191 })
          .mockResolvedValueOnce(null),
      }));

      realOrch = jest.requireActual('../agents/orchestrator');
    });

    // Full pipeline with image + GPS
    const result = await realOrch.processComplaint(
      'Road broken in Sector 14',
      28.1989,
      76.6191,
      [tempImagePath],
      null,
      { name: 'Test Citizen', phone: '9999900001' }
    );
    expect(result.trackingId).toMatch(/^SS-/);
    expect(result.department).toBe('Public Works Department (PWD)');
    expect(result.priority).toBe('High');
    expect(result.formalTextTranslations.hi).toBe('hi-t');
    expect(result.hasImageAnalysis).toBe(true);

    // Validation & incomplete address rejections
    await expect(realOrch.processComplaint('SPAM_REJECT', null, null, [], 'Sector 14')).rejects.toMatchObject({
      isValidationError: true,
      category: 'spam',
    });
    await expect(realOrch.processComplaint('ONLY_CITY', null, null, [], null)).rejects.toMatchObject({
      isValidationError: true,
      category: 'incomplete_address',
    });

    // EXIF GPS detection then AI visual detection
    const exifLoc = await realOrch.detectLocationFromPhoto(tempImagePath);
    expect(exifLoc.source).toBe('exif');
    expect(exifLoc.address).toContain('Circular Road');

    const aiLoc = await realOrch.detectLocationFromPhoto(tempImagePath);
    expect(aiLoc.source).toBe('ai_visual');
    expect(aiLoc.address).toBe('Main Chowk, Rewari');

    if (prevMock !== undefined) process.env.MOCK_AI_PROVIDERS = prevMock;
  });

  test('orchestrator mock-provider mode routes across civic categories and rejects invalid inputs', async () => {
    process.env.MOCK_AI_PROVIDERS = 'true';
    const orch = require('../agents/orchestrator');

    await expect(orch.processComplaint('', null, null, [], null)).rejects.toMatchObject({ category: 'empty' });
    await expect(orch.processComplaint('spam', null, null, [], 'Sector 1')).rejects.toMatchObject({ category: 'spam' });
    await expect(orch.processComplaint('Broken pipe in city', null, null, [], null)).rejects.toMatchObject({
      category: 'incomplete_address',
    });

    const water = await orch.processComplaint('Water pipe leaking urgently in Sector 4', null, null, [], 'Sector 4');
    expect(water.department).toBe('Water Supply Board');
    expect(water.priority).toBe('High');

    const elec = await orch.processComplaint('Electric transformer sparks at Sector 5', 28.2, 76.6, [], null);
    expect(elec.department).toBe('Electricity Board');

    const garbage = await orch.processComplaint('Garbage overflow near Market Chowk', null, null, [], 'Market Chowk');
    expect(garbage.department).toBe('Sanitation Department');
  });

  test('chatbot real OpenAI path & error fallback and departments/:slug/complaints filters', async () => {
    const prevMock = process.env.MOCK_AI_PROVIDERS;
    delete process.env.MOCK_AI_PROVIDERS;

    let isolatedChat;
    jest.isolateModules(() => {
      jest.doMock('../models/Complaint', () => Complaint);
      jest.doMock('openai', () => {
        return jest.fn().mockImplementation(() => ({
          chat: {
            completions: {
              create: jest.fn()
                .mockResolvedValueOnce({ choices: [{ message: { content: 'Aapki complaint track ho rahi hai.' } }] })
                .mockRejectedValueOnce(new Error('OpenRouter 503')),
            },
          },
        }));
      });
      isolatedChat = jest.requireActual('../agents/chatbot');
    });

    const pwdDept = await Department.create({ name: 'Public Works Department (PWD)', slug: 'pwd' });
    const officer = await User.create({
      name: 'Dept Queue Officer',
      email: 'dq.off@test.local',
      password: 'password123',
      role: 'officer',
      department: pwdDept._id.toString(),
      isVerified: true,
    });

    await Complaint.create({
      trackingId: 'SS-CHAT01',
      rawInput: 'Broken road',
      formalText: 'Formal road',
      problemType: 'Road',
      department: 'Public Works Department (PWD)',
      priority: 'High',
      status: 'Pending',
      assignedOfficer: officer._id,
    });

    const reply1 = await isolatedChat.discussWithChatbot('SS-CHAT01', 'Kab tak solve hogi?');
    expect(reply1).toContain('track ho rahi hai');

    const replyErr = await isolatedChat.discussWithChatbot(null, 'Hello');
    expect(replyErr).toContain('server thoda busy');

    process.env.MOCK_AI_PROVIDERS = prevMock || 'true';

    const token = (await request(app).post('/api/auth/login').send({
      email: 'dq.off@test.local',
      password: 'password123',
    })).body.token;

    const listRes = await request(app)
      .get('/api/departments/pwd/complaints?status=Pending&priority=High&page=1&limit=10')
      .set('Authorization', `Bearer ${token}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.complaints).toHaveLength(1);
    expect(listRes.body.total).toBe(1);
  });
});
