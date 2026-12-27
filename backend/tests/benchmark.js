const { performance } = require('perf_hooks');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const Complaint = require('../models/Complaint');

const DEPARTMENTS = [
  'Public Works Department (PWD)',
  'Municipal Corporation',
  'Water Supply Board',
  'Electricity Board',
  'Sanitation Department',
  'Traffic Police',
  'Health Department',
  'Other',
];
const STATUSES = ['Pending', 'In Progress', 'Resolved', 'Escalated', 'Closed'];
const PRIORITIES = ['Low', 'Medium', 'High', 'Critical'];
const DATASET_SIZE = 5000;
const WARMUP_RUNS = 5;
const SAMPLE_SIZE = 50;

const percentile = (sorted, p) => {
  if (sorted.length === 0) return 0;
  const idx = Math.ceil((p / 100) * sorted.length) - 1;
  return sorted[Math.max(0, Math.min(idx, sorted.length - 1))];
};

const summarizeStage = (stage) => {
  if (!stage) return 'UNKNOWN';
  if (stage.inputStage) {
    return `${stage.stage} <- ${summarizeStage(stage.inputStage)}`;
  }
  if (Array.isArray(stage.inputStages)) {
    return `${stage.stage} <- [${stage.inputStages.map(summarizeStage).join(', ')}]`;
  }
  return stage.indexName ? `${stage.stage}(${stage.indexName})` : stage.stage;
};

const buildSyntheticDataset = (nowMs) => {
  const docs = [];
  for (let i = 0; i < DATASET_SIZE; i += 1) {
    const dept = DEPARTMENTS[i % DEPARTMENTS.length];
    const status = STATUSES[i % STATUSES.length];
    const priority = PRIORITIES[i % PRIORITIES.length];
    // Deterministic timestamps (group every 5 docs on same second to test tie-breaking)
    const createdAt = new Date(nowMs - Math.floor(i / 5) * 60 * 1000);
    const slaOffsetHours = priority === 'Critical' ? 24 : priority === 'High' ? 48 : priority === 'Medium' ? 72 : 120;
    const slaDeadline = new Date(createdAt.getTime() + slaOffsetHours * 60 * 60 * 1000);
    docs.push({
      trackingId: `SS-BM${String(i).padStart(5, '0')}`,
      rawInput: `Synthetic civic report #${i}`,
      formalText: `Formal civic report #${i}`,
      problemType: 'Road',
      department: dept,
      priority,
      priorityScore: 50,
      location: `Sector ${(i % 20) + 1}, Rewari`,
      status,
      slaDeadline,
      escalatedAt: status === 'Escalated' ? new Date(createdAt.getTime() + 12 * 60 * 60 * 1000) : null,
      createdAt,
      updatedAt: createdAt,
    });
  }
  return docs;
};

const measureWorkload = async (name, explainFn, runFn) => {
  const explanation = await explainFn();
  const stats = explanation.executionStats || (explanation.stages && explanation.stages[0]?.$cursor?.executionStats) || {};
  const winningPlan = explanation.queryPlanner?.winningPlan || (explanation.stages && explanation.stages[0]?.$cursor?.queryPlanner?.winningPlan);

  for (let w = 0; w < WARMUP_RUNS; w += 1) {
    await runFn();
  }

  const samples = [];
  let errors = 0;
  for (let s = 0; s < SAMPLE_SIZE; s += 1) {
    const start = performance.now();
    try {
      await runFn();
    } catch (err) {
      errors += 1;
    }
    samples.push(performance.now() - start);
  }

  samples.sort((a, b) => a - b);
  return {
    workload: name,
    plan: summarizeStage(winningPlan),
    nReturned: stats.nReturned ?? 'N/A',
    totalDocsExamined: stats.totalDocsExamined ?? 'N/A',
    totalKeysExamined: stats.totalKeysExamined ?? 'N/A',
    warmupRuns: WARMUP_RUNS,
    sampleSize: SAMPLE_SIZE,
    medianMs: Number(percentile(samples, 50).toFixed(3)),
    p95Ms: Number(percentile(samples, 95).toFixed(3)),
    errors,
  };
};

const main = async () => {
  const mongoServer = await MongoMemoryServer.create();
  try {
    await mongoose.connect(mongoServer.getUri());
    await Complaint.init();

    const now = new Date('2026-12-27T12:00:00.000Z');
    const docs = buildSyntheticDataset(now.getTime());
    await Complaint.collection.insertMany(docs);

    const indexes = await Complaint.collection.indexes();

    const results = [];

    results.push(
      await measureWorkload(
        'dept_status_queue_page1 (limit 20)',
        () =>
          Complaint.find({
            department: 'Public Works Department (PWD)',
            status: 'Pending',
          })
            .sort({ createdAt: -1, _id: -1 })
            .limit(20)
            .explain('executionStats'),
        () =>
          Complaint.find({
            department: 'Public Works Department (PWD)',
            status: 'Pending',
          })
            .sort({ createdAt: -1, _id: -1 })
            .limit(20)
            .lean()
      )
    );

    results.push(
      await measureWorkload(
        'sla_breach_queue (Pending|In Progress, slaDeadline <= now)',
        () =>
          Complaint.find({
            status: { $in: ['Pending', 'In Progress'] },
            slaDeadline: { $lte: now },
            escalatedAt: null,
          })
            .sort({ slaDeadline: 1 })
            .limit(50)
            .explain('executionStats'),
        () =>
          Complaint.find({
            status: { $in: ['Pending', 'In Progress'] },
            slaDeadline: { $lte: now },
            escalatedAt: null,
          })
            .sort({ slaDeadline: 1 })
            .limit(50)
            .lean()
      )
    );

    results.push(
      await measureWorkload(
        'analytics_by_status_for_department',
        () =>
          Complaint.aggregate([
            { $match: { department: 'Public Works Department (PWD)' } },
            { $group: { _id: '$status', count: { $sum: 1 } } },
          ]).explain('executionStats'),
        () =>
          Complaint.aggregate([
            { $match: { department: 'Public Works Department (PWD)' } },
            { $group: { _id: '$status', count: { $sum: 1 } } },
          ])
      )
    );

    console.log(JSON.stringify({
      datasetSize: DATASET_SIZE,
      indexes: indexes.map((idx) => ({ name: idx.name, key: idx.key })),
      results,
    }, null, 2));
  } finally {
    await mongoose.disconnect();
    await mongoServer.stop();
  }
};

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
