# Database Performance & Benchmark Report

## 1. Index Strategy (ESR: Equality -> Sort -> Range)

`backend/models/Complaint.js` defines four compound indexes tailored to the application's real query shapes, in addition to the unique `trackingId` index:

1. `{ department: 1, status: 1, createdAt: -1, _id: -1 }`
   Serves department queues filtered by `status` (`GET /api/admin/complaints?status=...`, `GET /api/departments/:slug/complaints`) and analytics aggregations filtered by `department`, supporting deterministic tie-broken sorting without an in-memory `SORT` stage.
2. `{ department: 1, createdAt: -1, _id: -1 }`
   Serves unfiltered (`All`) department-head queues sorted newest-first with `_id` tie-breaking.
3. `{ assignedOfficer: 1, department: 1, createdAt: -1, _id: -1 }`
   Serves the officer dashboard `$or` query (`assignedOfficer: _id, department` OR `department, assignedOfficer: null`) via `SUBPLAN -> IXSCAN` on both branches.
4. `{ status: 1, slaDeadline: 1 }`
   Serves the hourly SLA escalation sweep (`backend/agents/scheduler.js`) and `/api/analytics/sla-breaches` range checks (`status: { $in: ['Pending', 'In Progress'] }, slaDeadline: { $lte: now }`).

Redis was evaluated and intentionally omitted: with compound indexes, all benchmarked workloads execute in ~2.0–2.6 ms p50 directly against MongoDB with 0 errors, so introducing Redis caching would add operational complexity without a measured bottleneck.

## 2. Benchmark Environment & Methodology

- **Command:** `cd backend && node tests/benchmark.js`
- **Database:** Isolated single-node `mongodb-memory-server` (MongoDB `8.3.16`) on Windows (`autoIndex: false` during baseline phase so baseline measures true pre-index execution on `_id_` + `trackingId_1`, followed by `Complaint.syncIndexes()` on the exact same dataset).
- **Dataset:** `5,000` synthetic `Complaint` documents distributed across 8 departments, 5 statuses, 4 priorities, 3 officer-assignment buckets, and ~20% breached SLA deadlines.
- **Sampling:** `5` warm-up runs + `50` timed runs per workload (`performance.now()`).

### Limitations
- Single-node in-memory storage engine eliminates disk I/O and network RTT; absolute millisecond latencies in production depend on network latency, working-set RAM, and concurrent write load, though `COLLSCAN -> IXSCAN` and `totalDocsExamined` reductions hold structurally.

## 3. Measured Results (Before vs. After Compound Indexes)

| Workload | Before Plan | After Plan | Docs Examined (Before -> After) | Keys Examined (After) | Avg Latency (Before -> After) | P50 Latency (Before -> After) | P95 Latency (Before -> After) |
|---|---|---|---|---|---|---|---|
| 1. Department filtering (`limit 20`) | `SORT <- COLLSCAN` | `LIMIT <- FETCH <- IXSCAN` | `5000 -> 20` (**-99.6%**) | `20` | `8.294 ms -> 2.275 ms` (**-72.6%**) | `7.957 ms -> 2.293 ms` (**-71.2%**) | `10.496 ms -> 2.909 ms` (**-72.3%**) |
| 2. Dept + status filtering (`limit 20`) | `SORT <- COLLSCAN` | `LIMIT <- FETCH <- IXSCAN` | `5000 -> 20` (**-99.6%**) | `20` | `7.910 ms -> 2.048 ms` (**-74.1%**) | `7.928 ms -> 2.016 ms` (**-74.6%**) | `8.557 ms -> 2.452 ms` (**-71.3%**) |
| 3. Paginated retrieval (`skip 20, limit 20`) | `SKIP <- SORT <- COLLSCAN` | `LIMIT <- FETCH <- SKIP <- IXSCAN` | `5000 -> 20` (**-99.6%**) | `40` | `7.919 ms -> 2.165 ms` (**-72.7%**) | `7.804 ms -> 2.131 ms` (**-72.7%**) | `8.986 ms -> 2.588 ms` (**-71.2%**) |
| 4. Officer dashboard (`$or`, `limit 20`) | `SUBPLAN <- SORT <- COLLSCAN` | `SUBPLAN <- LIMIT <- FETCH <- SORT_MERGE <- IXSCAN` | `5000 -> 30` (**-99.4%**) | `21` | `10.543 ms -> 2.341 ms` (**-77.8%**) | `10.468 ms -> 2.266 ms` (**-78.4%**) | `11.311 ms -> 2.894 ms` (**-74.4%**) |
| 5. SLA deadline query (`limit 50`) | `SORT <- COLLSCAN` | `LIMIT <- FETCH <- SORT_MERGE <- IXSCAN` | `5000 -> 50` (**-99.0%**) | `50` | `10.717 ms -> 2.586 ms` (**-75.9%**) | `10.516 ms -> 2.564 ms` (**-75.6%**) | `12.371 ms -> 3.092 ms` (**-75.0%**) |

All 50 sampled executions per workload completed with `0` errors.
