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

const buildSyntheticDataset = (nowMs, officerId) => {
  const docs = [];
  for (let i = 0; i < DATASET_SIZE; i += 1) {
    const dept = DEPARTMENTS[i % DEPARTMENTS.length];
    const status = STATUSES[i % STATUSES.length];
    const priority = PRIORITIES[i % PRIORITIES.length];
    const createdAt = new Date(nowMs - Math.floor(i / 5) * 60 * 1000);
    // Make ~20% of Pending/In Progress docs past SLA deadline so sla_deadline_query returns real breached rows
    const slaOffsetHours = i % 10 === 0 ? -48 : (priority === 'Critical' ? 24 : priority === 'High' ? 48 : priority === 'Medium' ? 72 : 120);
    const slaDeadline = new Date(createdAt.getTime() + slaOffsetHours * 60 * 60 * 1000);
    // Distribute assignedOfficer: 1/3 assigned to target officer, 1/3 unassigned, 1/3 other officer
    const assignedOfficer = i % 3 === 0 ? officerId : i % 3 === 1 ? null : new mongoose.Types.ObjectId();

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
      assignedOfficer,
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
    } catch {
      errors += 1;
    }
    samples.push(performance.now() - start);
  }

  const totalMs = samples.reduce((acc, val) => acc + val, 0);
  samples.sort((a, b) => a - b);

  return {
    workload: name,
    plan: summarizeStage(winningPlan),
    nReturned: stats.nReturned ?? 0,
    totalDocsExamined: stats.totalDocsExamined ?? 0,
    totalKeysExamined: stats.totalKeysExamined ?? 0,
    warmupRuns: WARMUP_RUNS,
    sampleSize: SAMPLE_SIZE,
    avgMs: Number((totalMs / samples.length).toFixed(3)),
    p50Ms: Number(percentile(samples, 50).toFixed(3)),
    p95Ms: Number(percentile(samples, 95).toFixed(3)),
    errors,
  };
};

const runSuite = async (now, officerId) => {
  const targetDept = 'Public Works Department (PWD)';
  const results = [];

  results.push(await measureWorkload(
    '1_department_filtering_limit_20',
    () => Complaint.find({ department: targetDept }).sort({ createdAt: -1, _id: -1 }).limit(20).explain('executionStats'),
    () => Complaint.find({ department: targetDept }).sort({ createdAt: -1, _id: -1 }).limit(20).lean()
  ));

  results.push(await measureWorkload(
    '2_department_status_filtering_limit_20',
    () => Complaint.find({ department: targetDept, status: 'Pending' }).sort({ createdAt: -1, _id: -1 }).limit(20).explain('executionStats'),
    () => Complaint.find({ department: targetDept, status: 'Pending' }).sort({ createdAt: -1, _id: -1 }).limit(20).lean()
  ));

  results.push(await measureWorkload(
    '3_paginated_retrieval_page2_skip20_limit20',
    () => Complaint.find({ department: targetDept, status: 'Pending' }).sort({ createdAt: -1, _id: -1 }).skip(20).limit(20).explain('executionStats'),
    () => Complaint.find({ department: targetDept, status: 'Pending' }).sort({ createdAt: -1, _id: -1 }).skip(20).limit(20).lean()
  ));

  const officerQuery = {
    $or: [
      { assignedOfficer: officerId, department: targetDept },
      { department: targetDept, assignedOfficer: null },
    ],
  };
  results.push(await measureWorkload(
    '4_officer_dashboard_query_limit_20',
    () => Complaint.find(officerQuery).sort({ createdAt: -1, _id: -1 }).limit(20).explain('executionStats'),
    () => Complaint.find(officerQuery).sort({ createdAt: -1, _id: -1 }).limit(20).lean()
  ));

  const slaQuery = {
    status: { $in: ['Pending', 'In Progress'] },
    slaDeadline: { $lte: now },
    escalatedAt: null,
  };
  results.push(await measureWorkload(
    '5_sla_deadline_query_limit_50',
    () => Complaint.find(slaQuery).sort({ slaDeadline: 1 }).limit(50).explain('executionStats'),
    () => Complaint.find(slaQuery).sort({ slaDeadline: 1 }).limit(50).lean()
  ));

  return results;
};

const pctReduction = (before, after) => {
  if (!before || before <= 0) return 'N/A';
  return `${(((before - after) / before) * 100).toFixed(1)}%`;
};

const main = async () => {
  const mongoServer = await MongoMemoryServer.create();
  try {
    await mongoose.connect(mongoServer.getUri(), { autoIndex: false });
    const now = new Date('2026-12-27T12:00:00.000Z');
    const officerId = new mongoose.Types.ObjectId();

    const docs = buildSyntheticDataset(now.getTime(), officerId);
    await Complaint.collection.insertMany(docs);

    // Phase A: Keep only default _id_ and trackingId_1 (true pre-optimization baseline)
    await Complaint.collection.createIndex({ trackingId: 1 }, { unique: true });
    const baselineIndexes = await Complaint.collection.indexes();
    const before = await runSuite(now, officerId);

    // Phase B: Build compound indexes defined on ComplaintSchema on the exact same dataset
    await Complaint.syncIndexes();
    const optimizedIndexes = await Complaint.collection.indexes();
    const after = await runSuite(now, officerId);

    const comparison = before.map((b, i) => {
      const a = after[i];
      return {
        workload: b.workload,
        before: b,
        after: a,
        improvement: {
          avgLatencyReduction: pctReduction(b.avgMs, a.avgMs),
          p50LatencyReduction: pctReduction(b.p50Ms, a.p50Ms),
          p95LatencyReduction: pctReduction(b.p95Ms, a.p95Ms),
          docsExaminedReduction: pctReduction(b.totalDocsExamined, a.totalDocsExamined),
        },
      };
    });

    console.log(JSON.stringify({
      datasetSize: DATASET_SIZE,
      warmupRuns: WARMUP_RUNS,
      sampleSize: SAMPLE_SIZE,
      baselineIndexes: baselineIndexes.map((idx) => idx.name),
      optimizedIndexes: optimizedIndexes.map((idx) => idx.name),
      comparison,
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
