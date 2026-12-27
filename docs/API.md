# API Reference Summary

Interactive OpenAPI 3.0.3 documentation is served locally at `GET /api/docs` (raw JSON at `GET /api/openapi.json`, source at `backend/docs/openapi.json`).

Total implemented HTTP endpoints: **37** (`2` operational probes + `35` `/api/*` endpoints).

| Group | Method & Path | Auth / Role | Purpose |
|---|---|---|---|
| **Probes & Docs** | `GET /health` | Public | Liveness check (`status`, `uptimeSeconds`, `timestamp`) |
| | `GET /ready` | Public | Readiness check verifying MongoDB connectivity (`200` / `503`) |
| | `GET /api/openapi.json`, `GET /api/docs` | Public | OpenAPI 3.0.3 spec & HTML API explorer |
| **Auth** | `POST /api/auth/register` | Public | Register citizen account |
| | `POST /api/auth/login` | Public | Authenticate user and issue JWT |
| | `POST /api/auth/send-otp`, `POST /api/auth/verify-otp`, `GET /api/auth/me` | Authenticated | Mock OTP verification & user profile |
| | `POST /api/auth/create-official`, `GET /api/auth/officials` | `super_admin` | Provision & list official accounts |
| **Complaints** | `POST /api/complaint` | `optionalAuth` | Multipart complaint submission (`images[]`, max 5, 5MB) with optional `Idempotency-Key` |
| | `POST /api/detect-location` | Public | EXIF GPS + Vision AI photo location detection (`image`) |
| | `GET /api/complaint/:trackingId` | `optionalAuth` | Public redacted tracking view (or staff view for same-dept/admin) |
| | `GET /api/complaint/check-duplicate` | Staff (dept-scoped) | Find active complaints with matching `problemType` & `department` |
| | `PUT /api/complaint/:trackingId/feedback` | Public | Submit 1–5 star feedback on `Resolved` complaints |
| **Staff Workflow** | `GET /api/admin/complaints` | Staff (role/dept-scoped) | List complaints with optional `status`, `priority`, `page`, `limit` (`1..100`) |
| | `PUT /api/admin/complaint/:id` | Staff (dept/owner-scoped) | Transition status with `expectedStatus`/`expectedVersion` (`409` on conflict) |
| | `PUT /api/admin/complaint/:id/priority-override` | Staff (dept/owner-scoped) | Override priority/score and recalculate `slaDeadline` |
| | `POST /api/admin/complaint/:id/notes` | Staff (dept/owner-scoped) | Append internal staff note |
| | `PUT /api/admin/complaint/:id/resolve` | Staff (dept/owner-scoped) | Resolve complaint with multipart `proofs[]` (max 3) |
| **Departments** | `GET /api/departments`, `GET /api/departments/:slug`, `GET /api/departments/:slug/stats` | Public | Department directory & aggregate counts |
| | `GET /api/departments/:slug/complaints` | Staff (dept-scoped) | Paginated department queue |
| | `PUT /api/departments/:slug/assign` | `department_head`, `super_admin` (dept-scoped) | Assign complaint to department officer |
| **Analytics & Reports** | `GET /api/analytics/{overview,by-department,by-priority,trends,heatmap,sla-breaches,by-status}` | `department_head`, `super_admin` (dept-scoped) | Scoped operational analytics & SLA breach lists |
| | `GET /api/reports/pdf/:trackingId` | Owner citizen or scoped staff | Single-complaint PDF export |
| | `GET /api/reports/csv` | Staff (dept/owner-scoped) | Filtered CSV export |
| | `GET /api/reports/summary` | `department_head`, `super_admin` (dept-scoped) | 30-day summary metrics |
| **Chatbot** | `POST /api/chat` | Public | Tracking-aware Hinglish assistant (`MOCK_AI_PROVIDERS=true` supported) |
