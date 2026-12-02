# Security Architecture & Threat Model
## AI Video Clipping SaaS

---

## 1. Threat Model & Attack Surface
| Threat | Impact | Mitigation |
| :--- | :--- | :--- |
| **OS Command Injection (`yt-dlp` / `ffmpeg`)** | Critical (RCE on worker) | **Never** use `child_process.exec` or `shell: true`. Use `execFile` / `spawn` with `shell: false`, strict argument arrays, `--` end-of-options separator, and canonicalized inputs. |
| **SSRF via `yt-dlp` URL** | High (Internal network probing) | Strict URL parser + hostname allowlist (`youtube.com`, `youtu.be`), canonicalize to `https://www.youtube.com/watch?v=<11-char-ID>`, pass `--no-playlist` & `--proto-protocols https`. |
| **Path Traversal in `public/temp/` & Filenames** | High (Arbitrary file read/delete) | Job workspaces use server-generated UUID/ObjectId (`path.resolve(TEMP_ROOT, jobId)`), verified with `resolved.startsWith(TEMP_ROOT + path.sep)`. Never use user-supplied strings in file paths. |
| **Broken Object Level Authorization (BOLA/IDOR)** | High (Access other users' clips) | Every `/videos/:videoId` and `/clips/:clipId` query filters by `{ _id, owner: req.user._id }` and validates `mongoose.isValidObjectId`. |
| **Resource Exhaustion / DoS (Huge videos / Zip-bomb streams)** | High (Disk/CPU crash) | Enforce `MAX_SOURCE_DURATION_SEC` via `yt-dlp --dump-json` pre-check, `--max-filesize`, hard subprocess timeouts, and BullMQ concurrency limits. |
| **JWT / Session Hijacking** | High (Account takeover) | `bcryptjs` (>=10 rounds), short-lived access tokens (15m), HTTP-only `SameSite=Lax` `Secure` cookies for refresh tokens, refresh token rotation & DB revocation. |
| **NoSQL Injection** | Medium | Mongoose strict schemas, explicit field allowlisting, input validation (`zod`/`joi`), reject `$` / `.` operators in user strings. |
| **Abuse / Brute Force** | Medium | `express-rate-limit` (backed by Redis in prod) on auth endpoints and video submission endpoints + per-user monthly clip quota. |

---

## 2. Command Injection Prevention (`yt-dlp` & `ffmpeg`) — MANDATORY RULES

1. **Strict Process Spawning (`src/utils/mediaRunner.js`):**
   - **PROHIBITED:** `exec()`, `execSync()`, `spawn(..., { shell: true })`, string interpolation of commands.
   - **REQUIRED:** `spawn(BINARY_PATH, argsArray, { shell: false, windowsHide: true, timeout })`.
2. **YouTube URL Canonicalization & Allowlist:**
   - Parse user input with `new URL(rawUrl)`.
   - Reject anything where `protocol !== 'https:' && protocol !== 'http:'`.
   - Reject any hostname not in `['www.youtube.com', 'youtube.com', 'm.youtube.com', 'youtu.be']`.
   - Extract the 11-character video ID matching `/^[a-zA-Z0-9_-]{11}$/`.
   - **Discard the user's raw string** and reconstruct the canonical URL: `` `https://www.youtube.com/watch?v=${videoId}` ``.
   - Pass `'--'` before the canonical URL in `yt-dlp` arguments so it can never be interpreted as a CLI flag (e.g., `--exec`).
3. **FFmpeg Filter & Path Safety:**
   - All numeric parameters (`startTimeSec`, `endTimeSec`, width, height) must be validated as finite numbers (`Number.isFinite`) within strict bounds before building filter strings.
   - Subtitle `.ass` file paths are generated internally by the worker (`<jobDir>/clip_0.ass`), never derived from user input.
   - Escape colons/backslashes/quotes in `.ass` path passed to `ffmpeg -vf "ass=..."` safely, or run `ffmpeg` with `cwd: jobDir` and use relative filename `clip_0.ass` to avoid path escaping edge cases on Windows/Linux!
4. **Hard Timeouts & Output Caps:**
   - `yt-dlp` timeout: `300_000 ms`; `ffmpeg` timeout: `300_000 ms`.
   - Bound `stdout`/`stderr` buffer capture (e.g., max `1 MB`) to prevent memory exhaustion.

---

## 3. Authentication, Authorization & Secrets
- **Passwords:** Hashed with `bcryptjs` (10–12 salt rounds). Never returned in API responses (`select: false`).
- **JWT:** Separate `ACCESS_TOKEN_SECRET` and `REFRESH_TOKEN_SECRET` (>= 32 random bytes). Validated at startup; server refuses to boot if missing.
- **Authorization:** Ownership checked on every read, retry, download, and delete.
- **Secrets:** Stored only in `.env` (gitignored). `.env.example` contains only placeholder keys. Never logged or sent to frontend.

---

## 4. Input Validation, Output Handling & HTTP Hardening
- **HTTP Headers:** `helmet()` enabled globally.
- **CORS:** Restricted to explicit `CORS_ORIGIN` allowlist with `credentials: true`.
- **Body Limits:** `express.json({ limit: '16kb' })` to prevent large payload DoS.
- **Error Handling:** Centralized `error.middleware.js` strips stack traces and internal paths in `NODE_ENV=production`.
- **Logging:** Structured logging (`pino` / `winston` or safe logger) that redacts `password`, `authorization`, `cookie`, `refreshToken`, and API keys.

---

## 5. Dependency & File Security
- Run `npm audit --omit=dev` in CI.
- `public/temp/` is never served as a public static directory; only final validated clips are served via signed S3/R2 URLs or an authenticated download controller.
