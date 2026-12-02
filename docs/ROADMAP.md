# Phased Implementation Roadmap
## AI Video Clipping SaaS

Each phase is independently reviewable, tested, and gated by `AGENT_WORKFLOW.md`. No phase begins without explicit user approval.

---

## Phase 1: Backend Foundation, Core Utilities & Database Setup
- **Scope:**
  - Initialize `BackendJs/` with exact required folder structure (`public/temp/`, `src/controllers/`, `src/db/`, `src/middlewares/`, `src/models/`, `src/routes/`, `src/utils/`, `src/workers/`, `tests/`).
  - Configure `package.json`, ESLint, Prettier, Jest, and Supertest.
  - Implement startup environment validation (`src/config/env.js` or in `index.js`), `src/constants.js`, `src/db/index.js`.
  - Implement mandatory utilities: `apiError.js`, `apiResponse.js`, `asyncHandler.js`, `logger.js`.
  - Implement `app.js` with `helmet`, `cors`, `cookie-parser`, `express.json`, `/api/v1/health`, and `error.middleware.js`.
- **Dependencies:** Phase 0 approval.
- **Complexity:** Low–Medium.
- **Acceptance Criteria:** Server boots cleanly, `/api/v1/health` returns `200`, Jest unit tests for `apiError`, `apiResponse`, `asyncHandler`, and health endpoint pass.

---

## Phase 2: Authentication, User Model & Security Middleware
- **Scope:**
  - Implement `user.model.js` (Mongoose schema, `bcryptjs` hashing, JWT access/refresh token methods).
  - Implement `auth.middleware.js` (JWT verification), `validate.middleware.js`, `rateLimit.middleware.js`.
  - Implement `user.controller.js` & `user.routes.js` (`register`, `login`, `logout`, `refresh-token`, `me`).
- **Dependencies:** Phase 1.
- **Complexity:** Medium.
- **Acceptance Criteria:** Full Jest unit tests + Supertest integration tests for all auth flows (success, invalid payloads, duplicate email/username, invalid/expired tokens, rate limiting) pass.

---

## Phase 3: Video & Clip Models, URL Validation & Queue Integration
- **Scope:**
  - Implement `video.model.js` and `clip.model.js` with indexes and integrity validators.
  - Implement `validators.js` (strict YouTube URL parser/canonicalizer, SSRF/injection defense).
  - Implement `workers/queue.js` (BullMQ queue + Redis connection).
  - Implement `video.controller.js` & `video.routes.js` (`POST /videos`, `GET /videos`, `GET /videos/:videoId`, `GET /videos/:videoId/status`, `POST /videos/:videoId/retry`, `DELETE /videos/:videoId`, `GET /videos/:videoId/clips/:clipId/download`, `DELETE /videos/:videoId/clips/:clipId`).
  - Enforce ownership checks and monthly quota checks.
- **Dependencies:** Phase 2.
- **Complexity:** Medium.
- **Acceptance Criteria:** Unit tests for URL canonicalizer/security rejections + Supertest integration tests for all video/clip endpoints (with mocked BullMQ queue) including IDOR/ownership tests pass.

---

## Phase 4: Safe Media Runner (`yt-dlp` & `ffmpeg`) & Subtitle Generator
- **Scope:**
  - Implement `utils/mediaRunner.js` using `child_process.spawn` with `shell: false`, `--` separator, timeouts, and bounded output.
  - Implement `yt-dlp` metadata fetcher (`--dump-json`) & downloader.
  - Implement `ffmpeg` audio extractor (`16kHz` mono WAV/MP3) and 9:16 vertical crop/scale + `.ass` subtitle burn-in command builder.
  - Implement `utils/subtitleGenerator.js` to convert timestamped segments into styled `.ass` files relative to clip start time.
  - Implement `utils/storage.js` (local dev storage + S3/R2 adapter).
- **Dependencies:** Phase 3.
- **Complexity:** High.
- **Acceptance Criteria:** Unit tests verify `spawn` argument arrays (`shell: false`), path traversal guards, `.ass` timestamp math, and error handling without executing unsafe shell commands.

---

## Phase 5: AI Transcription, Highlight Detection & BullMQ Worker Pipeline
- **Scope:**
  - Implement AI adapters (`utils/transcriptionService.js` for Whisper API + `utils/highlightService.js` for LLM highlight selection with strict JSON output validation & fallback clamping).
  - Implement `workers/videoProcessor.js` orchestrating all stages (`downloading -> transcribing -> analyzing -> rendering -> completed/failed`), progress updates, `NonRetryableError` handling, and guaranteed `public/temp/<jobId>` cleanup.
  - Implement orphan temp directory cleanup utility.
- **Dependencies:** Phase 4.
- **Complexity:** High.
- **Acceptance Criteria:** Unit/integration tests for `videoProcessor.js` covering full happy path (mocked binaries & AI), failure cleanup (`public/temp/` removed), and non-retryable vs. retryable errors pass.

---

## Phase 6: Frontend React (Vite) Application
- **Scope:**
  - Scaffold `FrontendJs/` with React + Vite (strictly `.js`/`.jsx`, zero TypeScript).
  - Implement Auth pages (`Login`, `Register`), Protected Route wrapper, and API client with token refresh interceptor.
  - Implement Dashboard: YouTube URL submission form (duration, quality, clip count, subtitle preset), live job status tracker (polling `/status`), and Clip Library with 9:16 video player preview, AI summary/score badge, download, and delete actions.
- **Dependencies:** Phase 3 & Phase 5 (API contract finalized).
- **Complexity:** Medium–High.
- **Acceptance Criteria:** Frontend builds cleanly (`npm run build`), component/form tests pass, loading/empty/error/success states verified.

---

## Phase 7: End-to-End Integration, Security Hardening & Docker/CI
- **Scope:**
  - Create `docker-compose.yml` (MongoDB, Redis, Backend API, Backend Worker, Frontend) and `BackendJs/Dockerfile` (Node 20 + `ffmpeg` + `yt-dlp`).
  - Add GitHub Actions CI workflow (lint, audit, Jest + Supertest, Vite build).
  - Perform security test suite execution (injection, SSRF, IDOR, rate limits) and E2E verification with a real sample video.
- **Dependencies:** Phase 5 & Phase 6.
- **Complexity:** Medium.
- **Acceptance Criteria:** Full test suite passes, Docker images build, CI pipeline passes, E2E reel generation verified.

---

## Phase 8: Final Project Audit & Production Readiness Sign-off
- **Scope:**
  - Execute `AGENT_WORKFLOW.md` Section 15 Final Project Audit across all dimensions (requirements, architecture, security, tests, docs, env, git cleanliness).
- **Dependencies:** Phase 7.
- **Complexity:** Low–Medium.
- **Acceptance Criteria:** Final audit report delivered with verified metrics and zero critical/high unresolved issues.
