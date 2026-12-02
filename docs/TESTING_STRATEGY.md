# Testing Strategy
## AI Video Clipping SaaS

---

## 1. Testing Stack (Strict Constraint)
- **Backend Unit & Integration:** **Jest** + **Supertest** (strictly JavaScript).
- **Database for Integration Tests:** `mongodb-memory-server` (isolated ephemeral MongoDB per test suite) or dedicated `MONGODB_TEST_URI`.
- **Queue / External Binaries / AI Mocking:** BullMQ Queue, Redis, `yt-dlp`, `ffmpeg`, Whisper API, and LLM API are mocked at module boundaries in unit/integration tests so tests are fast, deterministic, and offline-safe.
- **Frontend:** Vitest + React Testing Library (or Jest + RTL) for component, form validation, and state rendering tests.

---

## 2. Test Layers & Coverage Targets

### 2.1 Unit Tests (`BackendJs/tests/unit/`)
- **Utilities (`src/utils/`):**
  - `apiError.js` & `apiResponse.js`: Status codes, serialization, error array formatting.
  - `asyncHandler.js`: Catches rejected promises and forwards to `next(err)`.
  - `validators.js`: YouTube URL parsing, canonicalization, rejecting non-YouTube domains, rejecting shell metacharacters, validating duration/quality/clipCount.
  - `subtitleGenerator.js`: `.ass` timestamp formatting, line wrapping, relative offset calculation (`clipStart` subtracted).
  - `mediaRunner.js`: Verifies `spawn` is called with `shell: false`, `'--'` separator, timeout handling, and non-zero exit code error wrapping.
- **Middlewares (`src/middlewares/`):**
  - `auth.middleware.js`: Valid Bearer/cookie JWT, expired JWT, malformed JWT, missing user in DB.
  - `validate.middleware.js`: Schema validation failures return `400 ApiError`.
- **Worker Pipeline (`src/workers/videoProcessor.js`):**
  - Stage transitions (`queued -> downloading -> transcribing -> analyzing -> rendering -> completed`).
  - `finally` block guarantees `public/temp/<jobId>` cleanup even when `ffmpeg` or AI fails.
  - Non-retryable error handling vs. transient retryable errors.

### 2.2 Integration / API Tests (`BackendJs/tests/integration/`)
Using **Supertest** against the Express `app.js`:
- **Auth (`/api/v1/users`):**
  - Register success (`201`), duplicate email/username (`409`), weak password/invalid email (`400`).
  - Login success (`200` + cookies + tokens), wrong password (`401`), nonexistent user (`401`).
  - Refresh token rotation (`200`), reused/invalid refresh token (`401`).
  - Logout clears refresh token (`200`).
- **Videos & Clips (`/api/v1/videos`):**
  - Submit valid URL (`202`), unauthenticated (`401`), invalid URL / SSRF attempt (`400`), quota exceeded (`403`/`429`).
  - List videos pagination & status filter (`200`).
  - Get video / status / download / delete: owner succeeds (`200`), non-owner gets `403`/`404` (IDOR check), invalid ObjectId gets `400`.
  - Retry failed video (`202`), retry non-failed video (`400`).
  - Rate limit enforcement returns `429`.

### 2.3 Security Tests (`BackendJs/tests/security/`)
- Command injection payloads in `youtubeUrl` (e.g., `https://youtube.com/watch?v=dQw4w9WgXcQ;rm -rf /`, `$(whoami)`, `--exec ...`) must be rejected at validation (`400`) and never reach `spawn`.
- SSRF payloads (`http://169.254.169.254/...`, `http://localhost:6379/...`, `https://evil.com/watch?v=dQw4w9WgXcQ`) rejected (`400`).
- IDOR tests across two distinct users.

### 2.4 End-to-End (E2E) Verification
- Manual/automated smoke test against local Docker Compose (MongoDB + Redis + `yt-dlp` + `ffmpeg`) with a short Creative Commons YouTube video to verify real 9:16 MP4 output with burned-in subtitles.

---

## 3. Quality Gates
- **Target Coverage:** `>= 80%` statements/branches on `BackendJs/src/`.
- **Zero Skipped/Weakened Tests:** All tests must pass before any phase is marked complete (`npm test` + `npm run lint`).
- **CI Execution:** Every PR/push runs lint, unit tests, integration tests, and `npm audit --omit=dev`.
