# Architecture & Technology Decisions (ADR)
## AI Video Clipping SaaS

---

### ADR-001: JavaScript-Only (`BackendJs` + React Vite)
- **Decision:** Use plain JavaScript (`.js` / `.jsx`) exclusively across backend and frontend. Zero `.ts` / `.tsx` files.
- **Rationale:** Explicit project constraint. Reduces build/transpilation complexity on Node.js backend while maintaining strict validation via Mongoose schemas, JSDoc, ESLint, and runtime schema validation (`zod`/`joi`).
- **Consequences:** All API boundaries and env configs must be validated at runtime since there is no compile-time type checker.

### ADR-002: Asynchronous Processing via BullMQ + Redis
- **Decision:** Offload `yt-dlp`, transcription, LLM analysis, and `ffmpeg` rendering to BullMQ workers backed by Redis.
- **Rationale:** Video downloading and transcoding take 30s–5m+ and are CPU/IO intensive. Running them inside Express request handlers would cause HTTP timeouts and block the event loop.
- **Alternatives Considered:** In-memory `setTimeout`/promises (lost on crash, no concurrency control), RabbitMQ (heavier operational footprint for this scale).
- **Consequences:** Requires Redis in all non-mocked environments; API returns `202 Accepted` and clients poll `/status`.

### ADR-003: Subprocess Execution via `spawn` with `shell: false`
- **Decision:** Invoke `yt-dlp` and `ffmpeg` exclusively via `child_process.spawn` with `shell: false`, explicit argument arrays, and `--` before URLs/paths.
- **Rationale:** Prevents OS command injection even if validation were bypassed.
- **Alternatives Considered:** `exec()` or fluent-ffmpeg wrapper with shell strings (higher injection surface or opaque binary flags).

### ADR-004: ASS Subtitles (`libass`) Burned Into 9:16 Video
- **Decision:** Generate `.ass` subtitle files from Whisper timestamps and burn them in using `ffmpeg -vf "crop=...,scale=...,ass=..."`.
- **Rationale:** `.ass` provides precise styling (bold sans-serif, outline, shadow, bottom-center safe margin for Reels/Shorts UI) that plain `.srt` lacks, and burning in ensures consistent rendering across all social platforms.

### ADR-005: Split Storage (Transient `public/temp/` + Persistent S3/R2 or Local Adapter)
- **Decision:** Process raw downloads and intermediate audio in `public/temp/<jobId>/` and delete immediately in a `finally` block; persist only final rendered clips to S3/R2 (with local storage adapter for dev).
- **Rationale:** Keeps worker disk usage bounded and allows stateless horizontal scaling of workers.
