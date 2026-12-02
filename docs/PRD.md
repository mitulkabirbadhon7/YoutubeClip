# Product Requirements Document (PRD)
## AI Video Clipping SaaS (`YouTube Clip`)

---

## 1. Problem Statement
Long-form video creators, podcasters, educators, and marketers spend hours manually scrubbing through lengthy YouTube videos to find engaging moments, crop them into vertical 9:16 format for short-form platforms (YouTube Shorts, TikTok, Instagram Reels), and transcribe/burn in readable subtitles. Existing manual workflows require multiple tools (downloaders, NLEs like Premiere/CapCut, transcription software), while many automated SaaS tools are opaque, expensive, or produce poorly framed/inaccurately captioned clips.

## 2. Product Vision
Build a production-ready, reliable, and scalable **AI Video Clipping SaaS** where users paste a YouTube URL, choose their desired clip duration and output quality, and receive ready-to-publish vertical (9:16) short-form reels with AI-selected highlight moments and burned-in synchronized subtitles—all processed asynchronously with real-time status tracking.

## 3. Target Users & Personas
1. **Solo Content Creator / YouTuber**
   - *Goal:* Repurpose 30–120 minute podcasts, streams, or tutorials into 3–5 viral Shorts/Reels per video.
   - *Pain Point:* Limited editing time; needs fast turnaround and accurate captions.
2. **Social Media Manager / Agency**
   - *Goal:* Manage multiple client channels, generate clips at consistent quality (720p/1080p), and download/publish quickly.
   - *Pain Point:* Needs reliable batch/background processing, predictable quotas, and clean asset management.
3. **Educator / Course Creator**
   - *Goal:* Extract concise 30–60 second conceptual highlights from long lectures with clear subtitles for accessibility.

## 4. Functional Requirements

### 4.1 Authentication & User Management
- **FR-1.1:** Users can register with email, username, and password.
- **FR-1.2:** Users can log in and log out securely using JWT (access + refresh tokens, HTTP-only cookies / Bearer support).
- **FR-1.3:** Users can view and update their profile and see their processing quota/usage.
- **FR-1.4:** Users can refresh expired access tokens seamlessly.

### 4.2 Video Submission & Configuration
- **FR-2.1:** Authenticated users can submit a valid YouTube URL (`youtube.com/watch?v=...`, `youtu.be/...`, `youtube.com/shorts/...`).
- **FR-2.2:** Users can specify target clip duration (e.g., `15s`, `30s`, `60s`, or `auto` within a bounded range like 15–90 seconds).
- **FR-2.3:** Users can specify output video quality (`480p`, `720p`, `1080p`).
- **FR-2.4:** Users can optionally specify number of clips to generate (e.g., 1–5, bounded by plan/system limits) and subtitle style preset (e.g., default bold bottom-center / highlighted).
- **FR-2.5:** System validates the URL, checks video metadata/duration limits before queuing, and returns a job/video ID immediately (`202 Accepted` / `201 Created`).

### 4.3 Asynchronous Video Processing Pipeline
- **FR-3.1:** Background worker downloads the source video safely via `yt-dlp` into an isolated temporary workspace (`public/temp/<jobId>/`).
- **FR-3.2:** Worker extracts audio and generates word/segment-level timestamped transcription (Whisper / Speech-to-Text API or local Whisper).
- **FR-3.3:** AI Highlight Engine analyzes the transcript (and optionally audio/title context) to identify top-N contiguous highlight segments matching the requested duration, returning start/end timestamps, viral/engagement score, title, and summary.
- **FR-3.4:** Worker generates `.srt` / `.ass` subtitle files for each highlight segment with accurate relative timestamps.
- **FR-3.5:** Worker uses `ffmpeg` to:
  - Trim the source video to the highlight `[start, end]` window.
  - Convert/crop/pad to vertical **9:16** aspect ratio (e.g., `1080x1920` for 1080p, `720x1280` for 720p, `480x854` for 480p).
  - Burn in stylized subtitles (`ass` / `subtitles` filter).
- **FR-3.6:** Worker uploads final clips (and optionally thumbnails) to persistent storage (or serves from managed storage/local static in dev) and cleans up all temporary files in `public/temp/<jobId>/`.

### 4.4 Job Tracking, Library & Clip Management
- **FR-4.1:** Users can view the real-time/polled status of their video processing jobs (`queued`, `downloading`, `transcribing`, `analyzing`, `rendering`, `completed`, `failed`) with progress percentage and error reason if failed.
- **FR-4.2:** Users can list all their submitted videos and generated clips with pagination and status filtering.
- **FR-4.3:** Users can preview generated 9:16 reels in the browser, view the AI-generated title/transcript snippet/score, and download the MP4 file.
- **FR-4.4:** Users can delete their own videos and associated clips (soft or hard delete with storage cleanup).
- **FR-4.5:** Users can retry a failed job (bounded retry limit).

## 5. Non-Functional Requirements
- **NFR-1 (Performance):** API submission endpoint responds in `< 300ms` (excluding external metadata check if async) by offloading all heavy work to BullMQ workers.
- **NFR-2 (Scalability):** Workers are stateless and horizontally scalable; Redis + BullMQ handles job distribution, retries, and backpressure.
- **NFR-3 (Security):** Zero shell/command injection vulnerabilities when invoking `yt-dlp` and `ffmpeg`; strict URL validation, SSRF mitigation, ownership enforcement, and rate limiting.
- **NFR-4 (Reliability):** Automatic cleanup of `public/temp/` on both success and failure (`try/finally` + scheduled orphan cleanup). Idempotent job state transitions.
- **NFR-5 (Maintainability):** Strict JavaScript-only codebase (`BackendJs/` + React Vite frontend), modular MVC + Worker architecture, consistent `ApiResponse`/`ApiError` contracts, and automated Jest + Supertest coverage.
- **NFR-6 (Usability):** Clean, responsive React UI showing clear upload/URL form, live job progress pipeline, video player for 9:16 clips, and actionable error messages.

## 6. User Journeys
1. **Primary Journey (URL to Reels):**
   - User logs in -> Pastes YouTube URL -> Selects `30s` duration and `1080p` quality -> Clicks "Generate Clips" -> Sees job card transition through `Queued -> Downloading -> Transcribing -> Finding Highlights -> Rendering -> Completed` -> Previews 3 vertical reels with burned-in subtitles -> Downloads MP4s.
2. **Failure & Recovery Journey:**
   - User submits an invalid/private/too-long YouTube URL -> API or worker rejects with clear error code & message -> User sees actionable error state and can submit a valid URL or retry transient failures.

## 7. Scope & Non-Goals

### In Scope
- User authentication (JWT + refresh tokens)
- YouTube URL submission with duration, quality, and clip count options
- BullMQ + Redis background processing pipeline
- `yt-dlp` download, Whisper transcription, LLM highlight selection, `ffmpeg` 9:16 cropping + burned-in subtitles
- Clip library, preview player, download, and deletion
- React (Vite) frontend dashboard
- Unit & integration test suite (Jest + Supertest)

### Non-Goals (Out of Scope for Initial Release)
- Direct publishing/OAuth integration to TikTok, Instagram, or YouTube Shorts APIs
- Full browser-based timeline/non-linear video editor (NLE)
- Multi-speaker active-speaker face-tracking ML pipeline (Phase 1–X uses center-crop / smart static 9:16 framing; face-tracking can be a future enhancement)
- Stripe/payment billing integration (quota tracking is included; billing gateway is deferred)
- Live stream clipping

## 8. Success Metrics
- **Job Completion Rate:** `>= 95%` for valid public YouTube videos under max duration limit.
- **API Availability:** `>= 99.5%` uptime for control-plane API.
- **Security:** `0` high/critical vulnerabilities in static analysis or command-execution paths.
- **Test Coverage:** `>= 80%` unit/integration coverage on backend controllers, models, middlewares, and utilities.

## 9. Acceptance Criteria
- All Phase 0–X deliverables verified against `AGENT_WORKFLOW.md`.
- Strictly JavaScript-only (`.js` / `.jsx`), zero `.ts` or `.tsx` files.
- Exact `BackendJs/` directory structure preserved.
- End-to-end flow works: URL submission -> BullMQ worker -> 9:16 MP4 with burned-in subtitles -> React UI preview & download.
