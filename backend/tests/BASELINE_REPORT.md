# Phase 1 Baseline Report — LekhSahayak API

## 1. Test Environment & Isolation
- **Test Runner:** Jest + Supertest against `mongodb-memory-server` (isolated disposable local MongoDB instance; zero writes to any pre-existing local or cloud database).
- **Stubbed Providers:** `backend/agents/orchestrator.js`, `backend/agents/chatbot.js`, and `backend/services/notifications.js` are mocked in `backend/tests/characterization.test.js`. No real OpenRouter, OpenStreetMap Nominatim, SMS, or email calls occur.
- **App Construction:** `backend/app.js` exports `createApp()` without connecting to MongoDB, starting `node-cron`, or binding a listening socket. `backend/server.js` remains the production entrypoint (`node server.js`).

## 2. Documented HTTP Contracts (Frontend-Compatible)

| Endpoint | Auth & Middleware | Request Shape | Observed Baseline Response | Frontend Consumer |
|---|---|---|---|---|
| `POST /api/auth/login` | `authLimiter` | `{ email, password }` | `200 { success: true, token, user: { id, name, email, role, department, phone, isVerified } }` | `AuthContext.jsx` |
| `POST /api/complaint` | `optionalAuth`, `complaintLimiter` (50/1h), `upload.array('images', 5)` | Multipart (`message`, `lat`, `lng`, `locationText`, `images[]`) | `201 { success: true, message, trackingId, isDuplicate }`; validation reject `400 { error, category, rejected: true }`; upload errors `400 { error }` | `CitizenLanding.jsx` |
| `POST /api/detect-location` | `upload.single('image')` | Multipart (`image`) | `200 { found, source?, lat?, lng?, address?, confidence?, clues? }` | `CitizenLanding.jsx` |
| `GET /api/complaint/:trackingId` | Public | Path param `trackingId` | `200` Complaint document (populated `assignedOfficer.name`, `citizen.name`); `404 { error }` | `TrackComplaint.jsx`, `ComplaintDetail.jsx` |
| `GET /api/complaint/check-duplicate` | `authenticate`, `authorize(staff)` | Query `problemType`, `department`, `excludeId?` | `200` Array (up to 5 complaints) | Unused by frontend |
| `GET /api/admin/complaints` | `authenticate`, `authorize(staff)` | JWT bearer | `200` Array sorted by `createdAt: -1` (populated `citizen`, `assignedOfficer`) | `AdminDashboard.jsx` |
| `PUT /api/admin/complaint/:id` | `authenticate`, `authorize(staff)` | `{ status }` | `200` Updated complaint; emits Socket.IO `status_updated` (`{ trackingId, newStatus, timestamp }`) | `ComplaintDetail.jsx` |
| `POST /api/admin/complaint/:id/notes` | `authenticate`, `authorize(staff)` | `{ text }` | `200` Updated complaint with `adminNotes` | `ComplaintDetail.jsx` |
| `PUT /api/admin/complaint/:id/resolve` | `authenticate`, `authorize(staff)`, `upload.array('proofs', 3)` | Multipart (`proofs[]`) | `200` Updated complaint (`status: 'Resolved'`, `resolutionProof[]`); emits `status_updated` | `ComplaintDetail.jsx` |
| `PUT /api/departments/:slug/assign` | `authenticate`, `authorize('department_head', 'super_admin')` | `{ complaintId, officerId }` | `200` Updated complaint with populated `assignedOfficer` | Not wired in UI |
| `PUT /api/complaint/:trackingId/feedback` | Public | `{ rating (1-5), comment? }` | `200 { success: true, message }`; `400` if status !== `'Resolved'` or invalid rating | `FeedbackForm.jsx` |

## 3. Recorded Baseline Defects (Not Altered in Phase 1)
1. **Department ID vs Name Mismatch (`seed.js`, `auth.js`, `api.js`):** `create-official` and `seed.js` store `User.department` as `Department._id`, whereas `Complaint.department` stores `Department.name`, and `GET /api/admin/complaints` queries `{ department: req.user.department }`. (Phase 1 tests pass `dept.name` directly for staff fixtures so read scoping can be observed; Phase 3 will resolve both cleanly.)
2. **Missing Cross-Department Ownership Enforcement on Staff Mutations:** `PUT /api/admin/complaint/:id`, `/priority-override`, `/notes`, `/resolve`, `GET /api/departments/:slug/complaints`, and `PUT /api/departments/:slug/assign` check only `role`, not whether the caller belongs to the complaint's department or assignment.
3. **Unintended Private Data Exposure on Public Tracking:** `GET /api/complaint/:trackingId` returns the entire Mongoose document including `adminNotes` (internal staff notes), `citizen`, and `coordinates`.
4. **Unauthenticated Analytics & Overly Broad Report Exports:** `/api/analytics/*` and `/api/reports/summary` have no authentication; `GET /api/reports/pdf/:trackingId` allows any logged-in citizen to export any complaint; `AdminDashboard.jsx` links to `/api/reports/csv` via `<a href>` without an `Authorization` header.
5. **Stack Trace Leak & Orphaned Uploads:** `POST /api/complaint` returns `stack: error.stack` on `500` errors (`api.js:116`), and failed/rejected submissions leave uploaded files on disk in `backend/uploads/complaints/`.
6. **Non-Idempotent Submission & Unbounded Provider Calls:** Double-tap submissions create duplicate complaints and duplicate LLM calls (`processComplaint` runs 7+ OpenRouter calls + Nominatim HTTP call with no timeouts).
7. **Non-Atomic Updates & Scheduler Races:** Staff status/resolve handlers and `scheduler.js` perform non-atomic read-modify-save cycles without status preconditions, allowing resolved complaints to be overwritten by concurrent escalation ticks.
8. **SLA Config Drift:** `backend/.env.example` lists `SLA_CRITICAL_HOURS`, `SLA_HIGH_HOURS`, `SLA_DEFAULT_HOURS`, which are unused because `Complaint.js` pre-save hardcodes `24 / 48 / 72 / 120` hours.
