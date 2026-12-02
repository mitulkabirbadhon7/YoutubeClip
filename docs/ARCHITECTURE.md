# System Architecture
## AI Video Clipping SaaS

---

## 1. Architecture Style
The system uses a **Modular Monolith + Asynchronous Worker Queue** architecture:
- **Control Plane (`BackendJs/src/app.js`):** Stateless Express REST API handling authentication, request validation, rate limiting, job submission, status queries, and clip management.
- **Message Broker & State (`Redis` + `BullMQ`):** Durable job queue decoupling HTTP requests from long-running CPU/network-bound media processing.
- **Data Plane (`BackendJs/src/workers/videoProcessor.js`):** Background worker(s) executing the multi-stage media pipeline (`yt-dlp` -> audio extraction -> AI transcription -> LLM highlight selection -> `ffmpeg` 9:16 crop + subtitle burn-in -> object storage upload -> temp cleanup).
- **Persistence (`MongoDB`):** Stores users, video jobs, processing progress/errors, and generated clip metadata.
- **Client (`FrontendJs/`):** React (Vite) SPA communicating with the Express API over HTTPS/JSON, polling job status (or consuming SSE) and streaming/downloading final 9:16 MP4 reels.

---

## 2. High-Level System Architecture

```mermaid
flowchart LR
    User["User Browser (React + Vite)"] -->|HTTPS REST / JSON| API["Express API Server (BackendJs)"]
    API -->|Auth, CRUD, Job Status| Mongo[("MongoDB")]
    API -->|Enqueue Job| Redis[("Redis / BullMQ")]
    Redis -->|Dequeue Job| Worker["BullMQ Video Worker(s)"]
    Worker -->|Update Progress & Clips| Mongo
    Worker -->|Download Video| YTDLP["yt-dlp (Subprocess)"]
    YTDLP -->|YouTube Streams| YT["YouTube"]
    Worker -->|Transcribe Audio| STT["AI Transcription API (Whisper)"]
    Worker -->|Detect Highlights| LLM["AI Highlight Engine (LLM)"]
    Worker -->|Crop 9:16 & Burn Subtitles| FFMPEG["FFmpeg (Subprocess)"]
    Worker -->|Upload Final Reels| Storage[("S3 / R2 Object Storage")]
    User -->|Stream / Download MP4| Storage
```

---

## 3. Video Processing Pipeline Flow

```mermaid
sequenceDiagram
    autonumber
    participant U as User (React)
    participant A as Express API
    participant DB as MongoDB
    participant Q as BullMQ (Redis)
    participant W as Worker (videoProcessor.js)
    participant AI as Whisper & LLM
    participant S as Object Storage (S3/R2)

    U->>A: POST /api/v1/videos (youtubeUrl, duration, quality, clipCount)
    A->>A: Validate JWT, Rate Limit, URL Format
    A->>DB: Create Video doc (status: "queued")
    A->>Q: Enqueue job { videoId, userId, youtubeUrl, options }
    A-->>U: 202 Accepted { videoId, status: "queued" }

    Q->>W: Deliver job
    W->>DB: Update status: "downloading" (10%)
    W->>W: Create public/temp/<jobId>/
    W->>W: spawn yt-dlp (metadata check + download MP4/audio)

    W->>DB: Update status: "transcribing" (30%)
    W->>W: Extract 16kHz mono audio via ffmpeg
    W->>AI: Send audio -> Receive word/segment timestamps

    W->>DB: Update status: "analyzing" (55%)
    W->>AI: Send transcript + target duration -> Receive top-N highlight [start, end, title, score]

    W->>DB: Update status: "rendering" (70%)
    loop For each highlight clip
        W->>W: Generate .ass subtitle file (relative timestamps)
        W->>W: spawn ffmpeg (trim, 9:16 crop/scale, burn .ass subtitles)
        W->>S: Upload clip MP4 + thumbnail
        W->>DB: Create Clip doc linked to Video & User
    end

    W->>W: Cleanup public/temp/<jobId>/ (finally block)
    W->>DB: Update Video status: "completed" (100%)

    U->>A: GET /api/v1/videos/:videoId (polling / status)
    A-->>U: 200 OK { status: "completed", clips: [...] }
```

---

## 4. Component Responsibilities

| Component | Location | Responsibility |
| :--- | :--- | :--- |
| **API App** | `BackendJs/src/app.js` | Security headers (`helmet`), CORS, cookie/JSON parsing, rate limiters, route mounting, centralized error handler. |
| **Controllers** | `BackendJs/src/controllers/` | Request orchestration, calling services/models, returning standardized `ApiResponse` / throwing `ApiError`. |
| **Middlewares** | `BackendJs/src/middlewares/` | `auth.middleware.js` (JWT verification), `validate.middleware.js` (payload validation), `multer.middleware.js` (safe file upload handling if needed), `error.middleware.js`. |
| **Models** | `BackendJs/src/models/` | Mongoose schemas, indexes, password hashing hooks, JWT helper methods. |
| **Workers** | `BackendJs/src/workers/videoProcessor.js` | BullMQ worker consuming `video-processing` queue, orchestrating pipeline stages, updating progress, cleaning temp files. |
| **Utils** | `BackendJs/src/utils/` | `apiError.js`, `apiResponse.js`, `asyncHandler.js`, safe `spawn` wrapper (`mediaRunner.js`), URL validator, `.ass` subtitle generator, storage adapter. |

---

## 5. Failure Handling & Recovery
1. **Transient External Failures (Whisper/LLM/Network):**
   - BullMQ configured with `attempts: 3` and exponential backoff (`backoff: { type: 'exponential', delay: 5000 }`).
2. **Permanent Validation/Media Failures (Private video, age-restricted, exceeds max duration, invalid URL):**
   - Worker throws a `NonRetryableError` (`UnrecoverableError` in BullMQ) so the job immediately transitions to `failed` without wasting retries, recording a sanitized `errorMessage` in MongoDB.
3. **Disk Leak Prevention:**
   - Every job creates a unique directory `public/temp/<jobId>/`.
   - A `try { ... } finally { await fs.rm(jobDir, { recursive: true, force: true }); }` block guarantees cleanup on success, error, or timeout.
   - A startup/periodic sweep removes orphaned `public/temp/*` directories older than a threshold (e.g., 2 hours).
4. **Partial Clip Rendering:**
   - If 2 of 3 clips render and the 3rd fails, either clean up partial uploads or mark failed clips explicitly; default policy is atomic per-job or best-effort with explicit clip status (`ready` / `failed`).

---

## 6. Architectural Trade-offs
- **Express + BullMQ vs. Microservices:** Chosen Modular Monolith + Worker Queue to avoid premature distributed-systems overhead while keeping CPU-heavy `ffmpeg` work isolated from the HTTP event loop.
- **Polling vs. WebSockets:** Initial implementation uses lightweight HTTP polling (`GET /api/v1/videos/:id/status`) every 3–5 seconds—simple, stateless, proxy-friendly—with clean upgrade path to SSE if needed.
- **Static Center-Crop 9:16 vs. AI Face Tracking:** Center-crop (`crop=ih*9/16:ih`) with optional blurred background fallback for non-standard aspect ratios is deterministic, fast, and requires no GPU/OpenCV dependency.
