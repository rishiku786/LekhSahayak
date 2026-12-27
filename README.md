# LekhSahayak

AI-powered civic complaint system with voice input (Web Speech API), smart department routing, idempotent submission, role-scoped staff workflows, and automated SLA escalation. Built by Team ByteCraft.

## Architecture

```mermaid
flowchart LR
  C["Citizen / Staff Browser (React + Vite)"] -->|HTTP / Multipart| API["Express 5 API (backend/app.js)"]
  C <-->|"Socket.IO (tracking room)"| API
  API --> Policy["Policy & RBAC (complaintPolicy.js)"]
  API --> Orch["Orchestrator (OpenRouter / MOCK_AI_PROVIDERS)"]
  Orch --> Geo["Nominatim Reverse Geocode + EXIF"]
  API --> DB[("MongoDB (Complaint, User, Department, AuditLog, IdempotencyRecord)")]
  Cron["Hourly SLA Scheduler (scheduler.js)"] --> DB
  Cron --> Notify["Notification Service (mock SMS/Email)"]
```

## Tested Complaint State Machine

```mermaid
stateDiagram-v2
  [*] --> Pending: "POST /api/complaint"
  Pending --> In_Progress: "Staff PUT /admin/complaint/:id"
  Pending --> Resolved: "Staff PUT /admin/complaint/:id/resolve"
  Pending --> Escalated: "Scheduler SLA / 7d inactivity or Head/Admin"
  Pending --> Closed: "Staff PUT /admin/complaint/:id"
  In_Progress --> Pending: "Staff PUT /admin/complaint/:id"
  In_Progress --> Resolved: "Staff PUT /admin/complaint/:id/resolve"
  In_Progress --> Escalated: "Scheduler SLA / 7d inactivity or Head/Admin"
  In_Progress --> Closed: "Staff PUT /admin/complaint/:id"
  Escalated --> In_Progress: "Staff PUT /admin/complaint/:id"
  Escalated --> Resolved: "Staff PUT /admin/complaint/:id/resolve"
  Escalated --> Closed: "Staff PUT /admin/complaint/:id"
  Resolved --> Closed: "Staff PUT /admin/complaint/:id"
  Closed --> [*]
```

- `Resolved` and `Closed` complaints cannot be reopened by staff updates or scheduler escalation races.
- SLA deadlines by priority (`Complaint.js` & `complaintPolicy.js`): `Critical` = 24h, `High` = 48h, `Medium` = 72h, `Low` = 120h.

## Local Setup & Commands

### Prerequisites
- Node.js 24+ and `npm`
- Local MongoDB (or Docker Compose)

### Start Locally (Zero Paid Credentials with `MOCK_AI_PROVIDERS=true`)

1. Start MongoDB + Backend + Frontend with Docker Compose:
   ```bash
   docker compose up
   ```
   Or run directly in two terminals against a local MongoDB instance:
   ```bash
   # Terminal 1 (Backend)
   cd backend
   set PORT=5000
   set MONGODB_URI=mongodb://127.0.0.1:27017/lekhsahayak_demo
   set JWT_SECRET=local-dev-demo-secret
   set MOCK_AI_PROVIDERS=true
   node server.js

   # Terminal 2 (Frontend)
   cd frontend
   npm run dev
   ```
2. Open API docs at `http://localhost:5000/api/docs` (raw OpenAPI 3.0.3 JSON at `http://localhost:5000/api/openapi.json`).

### Run Automated Tests & Build

```bash
# Backend Jest + Supertest suite (uses isolated mongodb-memory-server, no external DB or paid keys)
cd backend && npm test

# Isolated synthetic 5,000-doc MongoDB query/index benchmark
cd backend && node tests/benchmark.js

# Frontend production build check
cd frontend && npm run build
```

## Synthetic Demo Accounts (Local Demo Only)

Created by `backend/seed.js` on a fresh local database (do **not** run `seed.js` against an existing populated database; it clears `Complaint` and `AuditLog`):

| Role | Synthetic Email | Password | Department |
|---|---|---|---|
| `super_admin` | `superadmin@lekhsahayak.gov.in` | `password123` | All |
| `department_head` | `pwd_head@lekhsahayak.gov.in` | `password123` | Public Works Department (PWD) |
| `officer` | `officer1@lekhsahayak.gov.in` | `password123` | Public Works Department (PWD) |

## Two-Minute Reviewer Demo (API Flow)

1. **Register & log in a synthetic citizen (`POST /api/auth/register`):**
   ```bash
   curl -s -X POST http://localhost:5000/api/auth/register \
     -H "Content-Type: application/json" \
     -d '{"name":"Demo Citizen","email":"citizen.demo@example.com","password":"password123"}'
   ```
2. **Submit once with `Idempotency-Key` (`POST /api/complaint`):**
   ```bash
   curl -s -X POST http://localhost:5000/api/complaint \
     -H "Authorization: Bearer <CITIZEN_TOKEN>" \
     -H "Idempotency-Key: demo-attempt-1" \
     -F "message=Broken road pothole on Sector 14 road" \
     -F "locationText=Sector 14, Rewari"
   ```
   Returns `201` with `trackingId` (e.g. `SS-XXXXXX`).
3. **Retry with the same `Idempotency-Key` to recover the same ID:**
   Run the exact same command again — returns `201`, header `X-Idempotent-Replay: true`, and the identical `trackingId` with no duplicate DB record.
   - *Failure check:* Reusing `demo-attempt-1` with a different `message` returns `409 Conflict`.
4. **Departmental update (`PUT /api/admin/complaint/:id`):**
   Log in as `officer1@lekhsahayak.gov.in`, fetch the complaint ID via `GET /api/admin/complaints`, and update status to `In Progress`:
   ```bash
   curl -s -X PUT http://localhost:5000/api/admin/complaint/<COMPLAINT_ID> \
     -H "Authorization: Bearer <OFFICER_TOKEN>" \
     -H "Content-Type: application/json" \
     -d '{"status":"In Progress"}'
   ```
   - *Failure check:* An officer from another department calling this route receives `403 Forbidden`.
5. **Verify public status & redacted tracking (`GET /api/complaint/:trackingId`):**
   ```bash
   curl -s http://localhost:5000/api/complaint/<TRACKING_ID>
   ```
   Shows `status: "In Progress"` and updated `timeline`, while omitting internal `adminNotes` and citizen contact details. Exactly one `complaint_created` and one `status_changed` `AuditLog` entry exist for that `trackingId`.
