# Technical Requirements Document (TRD)
## AI Video Clipping SaaS

---

## 1. Approved Technology Stack (Strict Constraints)

| Layer | Technology | Version / Notes | Rationale |
| :--- | :--- | :--- | :--- |
| **Language** | **JavaScript (ES Modules / CommonJS)** | Node.js `>= 20.x` LTS | Strictly JS only. **Zero TypeScript** (`.ts`/`.tsx` prohibited). |
| **Backend Runtime & Framework** | **Node.js + Express.js** | Express `^4.21.x` | Lightweight, mature ecosystem, explicit middleware pipeline. |
| **Database & ODM** | **MongoDB + Mongoose** | MongoDB `>= 7.x`, Mongoose `^8.x` | Flexible document model for nested clip metadata, transcripts, and job states. |
| **Queue & Worker** | **BullMQ + Redis** | BullMQ `^5.x`, Redis `>= 7.x` | Reliable distributed background job processing, retries, progress events, concurrency control. |
| **Frontend** | **React + Vite** | React `^18.x` / `^19.x`, Vite `^6.x` | Fast HMR, clean SPA build, `.jsx` / `.js` only. |
| **Testing Stack** | **Jest + Supertest** | Jest `^29.x`, Supertest `^7.x` | Mandatory unit and HTTP integration testing stack. |
| **Media Acquisition** | **yt-dlp** | Latest stable binary | Industry-standard YouTube metadata & stream downloader (invoked safely via `spawn`). |
| **Media Processing** | **FFmpeg / FFprobe** | FFmpeg `>= 6.x` | Industry-standard trimming, 9:16 scaling/cropping, and ASS/SRT subtitle burn-in. |
| **Transcription (AI)** | **OpenAI Whisper API** (or compatible local `whisper.cpp` / Groq Whisper adapter) | Configurable provider interface | Word/segment-level timestamps for accurate subtitle sync and highlight analysis. |
| **Highlight Detection (AI)** | **OpenAI / Gemini / LLM JSON API** | Configurable provider interface | Analyzes timestamped transcript to select top-N viral/coherent highlight windows. |
| **Validation** | **Zod** or **Joi** (JS) | `joi` / `zod` | Schema validation for request bodies, params, and env vars at startup. |
| **Security Middleware** | `helmet`, `cors`, `express-rate-limit`, `cookie-parser`, `bcryptjs`, `jsonwebtoken` | Latest stable | Standard Express security hardening and JWT auth. |
| **File Storage** | Local `public/temp/` (transient) + **S3-compatible Object Storage** (AWS S3 / Cloudflare R2 / MinIO) | `@aws-sdk/client-s3` | Persistent storage for rendered 9:16 MP4 clips; local disk fallback for dev. |

---

## 2. Architectural Constraints

### 2.1 Strict Backend Directory Structure (`BackendJs/`)
The backend **MUST** adhere strictly to the following structure:
```text
BackendJs/
├── public/
│   └── temp/                 # Transient job workspace (isolated per jobId, auto-cleaned)
├── src/
│   ├── controllers/          # Request handlers (user.controller.js, video.controller.js, clip.controller.js)
│   ├── db/                   # MongoDB connection (index.js)
│   ├── middlewares/          # Express middlewares (auth.middleware.js, multer.middleware.js, error.middleware.js, rateLimit.middleware.js, validate.middleware.js)
│   ├── models/               # Mongoose schemas (user.model.js, video.model.js, clip.model.js)
│   ├── routes/               # Express routers (user.routes.js, video.routes.js)
│   ├── utils/                # MUST INCLUDE: apiError.js, apiResponse.js, asyncHandler.js (+ logger.js, validators.js, mediaRunner.js, storage.js, etc.)
│   ├── workers/              # BullMQ workers & pipeline stages (videoProcessor.js, queue.js)
│   ├── app.js                # Express app configuration & route mounting
│   ├── constants.js          # Shared constants, enums, limits
│   └── index.js              # Entry point: env validation, DB connect, HTTP server start
├── tests/                    # Jest unit & Supertest integration tests
├── .env.example
└── package.json
```

### 2.2 Frontend Directory Structure (`FrontendJs/`)
```text
FrontendJs/
├── src/
│   ├── api/                  # Axios/fetch API client
│   ├── components/           # Reusable UI components (.jsx)
│   ├── context/              # Auth & app state context (.jsx)
│   ├── pages/                # Route pages (.jsx)
│   ├── App.jsx
│   └── main.jsx
├── index.html
├── vite.config.js
└── package.json
```

---

## 3. Technical & Performance Requirements
- **Video Input Limits (Configurable via Env):**
  - Max source video duration: `3600` seconds (60 minutes) default.
  - Allowed clip durations: `15`, `30`, `45`, `60`, `90` seconds (or `auto` within `[15, 90]`).
  - Allowed output qualities: `480p` (`480x854`), `720p` (`720x1280`), `1080p` (`1080x1920`).
  - Max clips per video request: `5`.
- **Worker Concurrency & Timeouts:**
  - Configurable BullMQ worker concurrency (default `2` per worker process to prevent CPU/RAM exhaustion during `ffmpeg` encoding).
  - Hard process timeouts: `yt-dlp` (`300s`), `ffmpeg` per clip (`300s`), transcription (`180s`), LLM analysis (`60s`).
- **API Latency:**
  - Auth & CRUD endpoints: `< 200ms` p95.
  - Video submission endpoint: `< 500ms` p95 (enqueues job immediately; metadata pre-check optional or inside worker).
- **Subtitles:**
  - Generated in `.ass` (Advanced SubStation Alpha) format for crisp, styled, centered-bottom burned-in captions with configurable font size, outline, and shadow, scaled proportionally to target resolution (`480p`/`720p`/`1080p`).

---

## 4. External Dependencies & System Binaries
The host/container running `BackendJs` workers **MUST** have:
1. `node` (`>= 20.x`)
2. `yt-dlp` (accessible on `PATH` or configured via `YTDLP_PATH`)
3. `ffmpeg` and `ffprobe` (accessible on `PATH` or configured via `FFMPEG_PATH` / `FFPROBE_PATH`)
4. `Redis` (`>= 7.x`)
5. `MongoDB` (`>= 7.x`)

---

## 5. Scalability & Integration Considerations
- **Decoupled Worker Process:** `videoProcessor.js` can run as a separate Node process (`node src/workers/videoProcessor.js`) independently of the Express HTTP server (`node src/index.js`), allowing independent horizontal scaling of compute-heavy workers.
- **Provider Abstraction:** Transcription and LLM highlight detection are wrapped in clean service/utility adapters so providers (e.g., OpenAI, Gemini, Groq, or mocked test doubles) can be swapped via environment variables without touching controller or worker orchestration logic.
- **Storage Abstraction:** A `storage.js` utility abstracts local disk serving (for local dev/testing) vs. S3/R2 signed-URL or public-CDN uploads (for production).
