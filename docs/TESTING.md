# Automated Testing & Coverage Report

## 1. Test Stack & Isolation

- **Backend:** Jest (`^30.5.2`), Supertest (`^7.3.2`), and `mongodb-memory-server` (`^12.1.0`) running against isolated in-memory MongoDB instances. External OpenRouter AI, OpenStreetMap Nominatim geocoding, and SMS/email providers are mocked or executed in deterministic `MOCK_AI_PROVIDERS=true` mode.
- **Frontend:** Node.js built-in `node --test` (`frontend/tests/idempotency.test.mjs`) verifying `createIdempotencyTracker()`, `computeSubmissionFingerprint()`, and `getGuestSubmissionContext()` in `frontend/src/utils/idempotency.js`, plus `vite build` production compilation check.

## 2. Commands

```powershell
# Backend tests
cd backend; npm test

# Backend tests with coverage report
cd backend; npm run test:coverage

# Frontend idempotency unit tests & production build
cd frontend; npm test; npm run build
```

## 3. Observed Test Execution Results

### Backend (`cd backend && npm run test:coverage`)
- **Test Suites:** `7 passed, 7 total`
- **Test Cases:** `34 passed, 34 total` (`0 failed`, `0 skipped`)
- **Suites Covered:**
  1. `tests/characterization.test.js` — Upload restrictions (`5MB`, max `5` files, image-only filter), rate-limit headers, authenticated & guest submissions, route order, tracking, staff updates, resolution proofs, feedback.
  2. `tests/idempotency.test.js` — Parallel identical submissions, lost-response replay, crash-after-save recovery, `409 Conflict` on changed text/image bytes, independent citizen/guest isolation, `503` provider timeout + temp upload cleanup, real orchestrator timeout.
  3. `tests/workflow.test.js` — `Department._id` vs. `Department.name` resolution, cross-department `403` across reads/updates/notes/resolves/assignments/exports/analytics, public `adminNotes` redaction, concurrent update `409`, priority-override SLA recalculation, fake-clock SLA sweep (before/at/after deadline, duplicate ticks, resolve-vs-escalation race, notification retry).
  4. `tests/performance.test.js` — Compound index `IXSCAN` verification (no blocking `SORT`), bounded pagination & `_id` tie-breaker stability.
  5. `tests/openapi_and_mock.test.js` — OpenAPI 3.0.3 schema validation, `/api/openapi.json` & `/api/docs`, full `MOCK_AI_PROVIDERS=true` end-to-end demo flow.
  6. `tests/reliability_and_routes.test.js` — Startup `validateEnv()`, Pino log redaction, `X-Request-Id` middleware, `/health` & `/ready` (`200`/`503`), centralized error handler (`404`, malformed JSON `400`, CORS `403`), auth register/OTP/officials, analytics/departments/reports/chat, 7-day inactivity escalation.
  7. `tests/orchestrator_unit.test.js` — Full `orchestrator.js` pipeline with mocked OpenAI/https/exifr, mock-provider routing categories, `chatbot.js` OpenAI & fallback paths, department paginated filtering.

### Frontend (`cd frontend && npm test`)
- **Test Cases:** `4 passed, 4 total` (`0 failed`)

## 4. Measured Backend Coverage Summary

| Scope | Statements | Branches | Functions | Lines |
|---|---|---|---|---|
| **Overall Backend** (`14` modules / `23` files) | **83.37%** (`1244/1492`) | **67.92%** (`648/954`) | **90.55%** (`115/127`) | **84.70%** (`1213/1432`) |
| `backend/config/env.js` | 100.00% | 86.84% | 100.00% | 100.00% |
| `backend/models/*` | 100.00% | 88.24% | 100.00% | 100.00% |
| `backend/middleware/requestLogger.js` | 100.00% | 81.81% | 100.00% | 100.00% |
| `backend/middleware/upload.js` | 95.65% | 87.50% | 100.00% | 95.65% |
| `backend/middleware/auth.js` | 88.88% | 81.81% | 100.00% | 88.88% |
| `backend/policy/complaintPolicy.js` | 85.07% | 65.88% | 100.00% | 88.13% |
| `backend/agents/scheduler.js` | 84.48% | 57.89% | 60.00% | 87.27% |
| `backend/agents/orchestrator.js` | 83.39% | 66.66% | 90.47% | 84.46% |
| `backend/agents/chatbot.js` | 93.10% | 62.50% | 100.00% | 92.85% |
| `backend/routes/api.js` | 80.83% | 72.75% | 95.65% | 82.14% |
| `backend/routes/auth.js` | 81.05% | 69.38% | 100.00% | 81.05% |
| `backend/routes/analytics.js` | 83.75% | 57.14% | 88.88% | 86.84% |
| `backend/routes/departments.js` | 81.11% | 64.58% | 83.33% | 80.68% |
| `backend/routes/reports.js` | 82.24% | 55.00% | 100.00% | 84.61% |
| `backend/routes/chat.js` | 84.61% | 100.00% | 100.00% | 84.61% |
| `backend/services/notifications.js` | 89.58% | 60.00% | 85.71% | 95.55% |
| `backend/utils/logger.js` | 77.77% | 33.33% | 100.00% | 85.71% |
| `backend/app.js` | 72.64% | 46.96% | 71.42% | 73.07% |
