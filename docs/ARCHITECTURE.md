# System Architecture

## 1. High-Level Architecture

```mermaid
flowchart LR
  Client["React 19 + Vite SPA (Citizen & Staff UI)"] -->|"REST / Multipart + Idempotency-Key"| API["Express 5 App (backend/app.js)"]
  Client <-->|"Socket.IO (join_tracking_room / status_updated)"| API
  API --> Log["Pino Request Logger + X-Request-Id"]
  API --> Policy["Policy & RBAC (complaintPolicy.js)"]
  API --> Orch["AI Orchestrator (OpenRouter or MOCK_AI_PROVIDERS)"]
  Orch --> Geo["Nominatim Reverse Geocode + EXIF (exifr)"]
  API --> Mongo[("MongoDB: Complaint, User, Department, AuditLog, IdempotencyRecord")]
  Cron["Hourly SLA Cron (scheduler.js)"] --> Mongo
  Cron --> Notify["Notification Service (Simulated SMS / Email)"]
```

## 2. Database Schema Relationships

- `User` (`citizen | officer | department_head | super_admin`) references `Department` via `_id` or name string (`resolveUserDepartmentName` resolves both).
- `Department` stores `name`, `slug`, `head` (`User` ref), and `officers` (`[User]` refs).
- `Complaint` references `citizen` (`User` ref, nullable for guests), `assignedOfficer` (`User` ref), and `duplicateOf` (`Complaint` ref), and embeds `timeline[]`, `adminNotes[]`, `feedback`, `escalationKeys[]`, and `notificationIntents[]`.
- `IdempotencyRecord` enforces `{ scope, key }` uniqueness (`user:<id>` or `guest:<context>`), stores canonical `requestHash`, durable `processedResult`, `complaintId`, `trackingId`, response snapshot, and 24-hour TTL (`expiresAt`).
- `AuditLog` stores immutable transition/action records with a 90-day TTL on `createdAt`.

## 3. Complaint Lifecycle State Machine

```mermaid
stateDiagram-v2
  [*] --> Pending: "POST /api/complaint"
  Pending --> In_Progress: "Staff PUT /admin/complaint/:id"
  Pending --> Resolved: "Staff PUT /admin/complaint/:id/resolve"
  Pending --> Escalated: "Hourly Scheduler or Head/Admin"
  Pending --> Closed: "Staff PUT /admin/complaint/:id"
  In_Progress --> Pending: "Staff PUT /admin/complaint/:id"
  In_Progress --> Resolved: "Staff PUT /admin/complaint/:id/resolve"
  In_Progress --> Escalated: "Hourly Scheduler or Head/Admin"
  In_Progress --> Closed: "Staff PUT /admin/complaint/:id"
  Escalated --> In_Progress: "Staff PUT /admin/complaint/:id"
  Escalated --> Resolved: "Staff PUT /admin/complaint/:id/resolve"
  Escalated --> Closed: "Staff PUT /admin/complaint/:id"
  Resolved --> Closed: "Staff PUT /admin/complaint/:id"
  Closed --> [*]
```

## 4. Concurrency, Idempotency & SLA Escalation Design

1. **Idempotent Submission (`POST /api/complaint`):**
   - Frontend (`frontend/src/utils/idempotency.js`) generates one `crypto.randomUUID()` per logical submission fingerprint, preserves it across transient failures, resets on content change or completion, and guards double-clicks.
   - Backend reserves `(scope, key)` atomically via MongoDB unique index. Concurrent identical requests poll briefly and replay the stored `201` response; conflicting payloads return `409 Conflict`. Durable `processedResult` caching avoids re-invoking OpenRouter on crash recovery.
2. **Optimistic Conditional Concurrency:**
   - Staff updates and `scheduler.js` use `findOneAndUpdate` preconditions on `status` and `__v` (`409` on conflict) rather than multi-document transactions so standalone single-node MongoDB remains supported without replica-set requirements.
3. **Durable SLA Escalation & Notification Retry:**
   - `scheduler.js` computes per-deadline keys (`sla:<id>:<iso>` / `inactivity7d:<id>:<iso>`), atomically transitions eligible `Pending`/`In Progress` complaints, queues `notificationIntents`, and retries failed alerts on subsequent ticks without duplicating `AuditLog` entries or reopening `Resolved`/`Closed` complaints.
