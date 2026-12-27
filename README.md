# LekhSahayak

[![CI](https://github.com/rishiku786/LekhSahayak/actions/workflows/ci.yml/badge.svg)](https://github.com/rishiku786/LekhSahayak/actions/workflows/ci.yml)

**Live Demo (Frontend):** [https://lekh-sahayak.vercel.app](https://lekh-sahayak.vercel.app)

AI-powered civic complaint portal for Indian citizens featuring voice/text/photo reporting, 8-language UI & complaint translation, automated department routing, idempotent retries, role- and department-scoped staff workflows, and race-safe SLA escalation.

---

## Problem Statement

Municipal grievance portals often fail citizens and administrators due to unstructured complaints, slow networks causing duplicate submissions, lack of department-level access boundaries, silent SLA breaches, and full collection scans on growing complaint queues. LekhSahayak pairs an accessible multilingual intake flow with deterministic backend reliability controls.

## Technology Stack

- **Backend:** Node.js 24, Express 5, Mongoose 9 (MongoDB), Socket.IO 4, Pino, `express-rate-limit`, `helmet`, `multer`, `jsonwebtoken`, `bcryptjs`, `node-cron`, `pdfkit`, `json2csv`, `exifr`, OpenAI SDK (OpenRouter)
- **Frontend:** React 19, Vite 8, React Router 7, Axios, Socket.IO Client, `i18next` (8 languages), Tailwind CSS, Recharts, Leaflet
- **Testing & Tooling:** Jest 30, Supertest 7, `mongodb-memory-server` 12, Node `node:test`, Docker & Docker Compose, GitHub Actions

## Key Backend Engineering Features

- **Idempotent Complaint Intake:** Scoped `Idempotency-Key` (`user:<id>` or `guest:<context>`, never IP) backed by a unique MongoDB index, SHA-256 request/attachment digesting (`409` on mismatch), durable AI result caching, and failed-attempt upload cleanup.
- **Centralized RBAC & State Machine:** Single policy module (`backend/policy/complaintPolicy.js`) resolving `Department._id` vs. name mismatches, enforcing cross-department/ownership `403` guards across reads/writes/exports/analytics, and redacting internal `adminNotes` from public tracking.
- **Optimistic Concurrency & Race-Safe SLA Escalation:** Conditional `findOneAndUpdate` preconditions on `status` and `__v`, durable per-deadline `escalationKeys`, and `notificationIntents` retry tracking so resolved complaints are never reopened and duplicate ticks never double-escalate.
- **Indexed Queries & Bounded Pagination:** Compound ESR indexes on `Complaint` reducing examined documents by `99.0%–99.6%` on a 5,000-doc benchmark, plus bounded pagination (`limit` `1..100`, `_id` tie-breaker).
- **Observability & Safety:** Pino structured JSON logs with PII/secret redaction, `X-Request-Id` tracing, `/health` and `/ready` probes, startup environment validation (`backend/config/env.js`), centralized error middleware, and graceful `SIGINT`/`SIGTERM` shutdown.

## System Architecture & Complaint Lifecycle

Detailed diagrams and database schema relationships live in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

```mermaid
flowchart LR
  UI["React 19 SPA (Vercel / Nginx)"] -->|"REST + Multipart + Idempotency-Key"| API["Express 5 API + Socket.IO"]
  API --> Policy["RBAC & Transition Policy"]
  API --> AI["Orchestrator (OpenRouter / MOCK_AI_PROVIDERS)"]
  API --> DB[("MongoDB")]
  Cron["Hourly SLA Scheduler"] --> DB
```

```mermaid
stateDiagram-v2
  [*] --> Pending: "POST /api/complaint"
  Pending --> In_Progress: "Staff update"
  Pending --> Resolved: "Resolve + proof"
  Pending --> Escalated: "SLA / 7d scheduler"
  Pending --> Closed: "Staff close"
  In_Progress --> Pending: "Staff update"
  In_Progress --> Resolved: "Resolve + proof"
  In_Progress --> Escalated: "SLA / 7d scheduler"
  In_Progress --> Closed: "Staff close"
  Escalated --> In_Progress: "Staff pickup"
  Escalated --> Resolved: "Resolve + proof"
  Escalated --> Closed: "Staff close"
  Resolved --> Closed: "Staff close"
  Closed --> [*]
```

## Authentication, RBAC & Real-Time Communication

- **Roles:** `citizen`, `officer`, `department_head`, `super_admin` via Bearer JWT (`backend/middleware/auth.js`).
- **Department Scoping:** `officer` accesses own/unassigned complaints in their department; `department_head` accesses all complaints, analytics, and officer assignments in their department; `super_admin` has system-wide visibility.
- **Socket.IO:** Clients join tracking rooms (`join_tracking_room`) validated against `SS-*` format and receive `status_updated` payloads (`{ trackingId, newStatus, timestamp }`) emitted strictly after DB commit.

## Performance & Testing Highlights

Full methodology and per-file metrics are documented in [docs/PERFORMANCE.md](docs/PERFORMANCE.md) and [docs/TESTING.md](docs/TESTING.md).

- **Benchmark (5,000 synthetic `Complaint` docs, isolated `mongodb-memory-server`, 5 warm-up + 50 iterations):**
  - Department + status queue (`limit 20`): `COLLSCAN` (`5,000` docs, p50 `7.928 ms`) -> `IXSCAN` (`20` docs, p50 `2.016 ms`, **-74.6% p50**, **-99.6% docs examined**).
  - Officer dashboard `$or` query (`limit 20`): `COLLSCAN` (`5,000` docs, p50 `10.468 ms`) -> `IXSCAN` (`30` docs, p50 `2.266 ms`, **-78.4% p50**).
  - SLA breach sweep (`limit 50`): `COLLSCAN` (`5,000` docs, p50 `10.516 ms`) -> `IXSCAN` (`50` docs, p50 `2.564 ms`, **-75.6% p50**).
- **Automated Tests:** `7` backend suites (`34` tests passing) + `4` frontend idempotency unit tests (**38 total passing**). Backend coverage: **83.37%** statements, **67.92%** branches, **90.55%** functions, **84.70%** lines.

## API & Swagger Documentation

- **Interactive Explorer:** `http://localhost:5000/api/docs`
- **OpenAPI 3.0.3 JSON:** `http://localhost:5000/api/openapi.json` ([backend/docs/openapi.json](backend/docs/openapi.json))
- **Endpoint Summary:** See [docs/API.md](docs/API.md) (`37` endpoints total).

## Setup & Running Locally

### Option A: Docker Compose (Recommended from Clean Clone)

```bash
docker compose up --build
```

Starts `mongo` (`27017`), `backend` (`5000`, defaulting to `MOCK_AI_PROVIDERS=true`), and `frontend` (`5173`) with persistent volumes and health checks.

### Option B: Local Development (PowerShell / Bash)

```powershell
# Terminal 1 — Backend (with mock AI mode, no paid keys required)
cd backend
npm ci
$env:PORT="5000"; $env:MONGODB_URI="mongodb://127.0.0.1:27017/lekhsahayak"; $env:JWT_SECRET="local-dev-secret"; $env:MOCK_AI_PROVIDERS="true"
node server.js

# Terminal 2 — Frontend
cd frontend
npm ci
npm run dev
```

```bash
# Bash equivalent for Backend
cd backend && npm ci && PORT=5000 MONGODB_URI=mongodb://127.0.0.1:27017/lekhsahayak JWT_SECRET=local-dev-secret MOCK_AI_PROVIDERS=true node server.js
```

### Run Tests & Benchmarks

```bash
cd backend && npm test                 # Backend Jest + Supertest suite
cd backend && npm run test:coverage    # Jest suite with coverage summary
cd backend && node tests/benchmark.js  # Isolated 5,000-doc MongoDB benchmark
cd frontend && npm test && npm run build
```

## Environment Variables

- **Backend (`backend/.env.example`):** `PORT`, `MONGODB_URI`, `OPENROUTER_API_KEY` (required unless `MOCK_AI_PROVIDERS=true`), `MOCK_AI_PROVIDERS`, `JWT_SECRET` (required), `JWT_EXPIRE`, `FRONTEND_URL`, `LOG_LEVEL`, `AI_TIMEOUT_MS`, `GEOCODE_TIMEOUT_MS`, `IDEMPOTENCY_STALE_MS`.
- **Frontend (`frontend/.env.example`):** `VITE_API_URL`, `VITE_SOCKET_URL`.

## Engineering Trade-Offs, Limitations & Future Improvements

- **Single-Document Atomic Updates vs. Multi-Document Transactions:** Uses conditional `findOneAndUpdate` (`status` + `__v`) so standalone single-node MongoDB works without a replica set; `AuditLog` writes occur immediately after commit rather than inside an ACID transaction.
- **No Redis Layer:** Compound indexes already yield ~2 ms p50 queries on 5,000 docs; MongoDB remains the single source of truth.
- **Known Limitations:** Browser voice recognition uses client-side `SpeechRecognition` (`hi-IN`); uploaded files reside on local disk (`backend/uploads/`); `frontend` retains 26 pre-existing ESLint warnings/errors in untouched UI components; Docker runtime was not verified on this Windows host because Docker CLI is not installed locally.
- **Future Improvements:** S3/object storage for complaint/proof images, real SMS/email adapter (Twilio/SendGrid) behind `services/notifications.js`, and replica-set transactions for `Complaint` + `AuditLog` atomicity.

## Credits

- **Original Team:** Team ByteCraft (initial MERN/React UI, multilingual i18n, Web Speech voice intake, Leaflet/Recharts dashboards, and OpenRouter multi-agent prompt pipeline).
- **Backend Architecture & Reliability Hardening:** Idempotent retries, RBAC/state policy, conditional concurrency, SLA scheduler safety, compound indexing, structured Pino logging, health probes, Dockerfiles, CI, and 38 automated tests.
