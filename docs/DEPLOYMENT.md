# Deployment & Operations Architecture
## AI Video Clipping SaaS

---

## 1. Deployment Architecture
The system is designed for **split control-plane and worker-plane** deployment:
- **Frontend (`FrontendJs`):** Built as static assets (`npm run build` -> `dist/`) and served via CDN (Vercel, Cloudflare Pages, or Nginx).
- **API Service (`BackendJs/src/index.js`):** Stateless Node.js Express containers behind a load balancer / reverse proxy (HTTPS termination).
- **Worker Service (`BackendJs/src/workers/videoProcessor.js`):** Dedicated Node.js containers bundled with `ffmpeg` and `yt-dlp` binaries, scaling independently based on Redis queue depth.
- **Stateful Services:**
  - **MongoDB:** Managed MongoDB Atlas (replica set) or self-hosted container with persistent volume.
  - **Redis:** Managed Redis (Upstash / Redis Cloud / ElastiCache) for BullMQ + rate limiting.
  - **Object Storage:** AWS S3 or Cloudflare R2 for durable storage of rendered 9:16 MP4 clips and thumbnails.

```mermaid
flowchart TB
    CDN["CDN / Static Host (React Vite)"] --> Users["End Users"]
    Users -->|HTTPS| LB["Reverse Proxy / Load Balancer"]
    LB --> API1["API Container 1"]
    LB --> API2["API Container 2"]
    API1 --> Mongo[("MongoDB Atlas")]
    API2 --> Mongo
    API1 --> Redis[("Managed Redis")]
    API2 --> Redis
    Redis --> W1["Worker Container 1 (Node + yt-dlp + ffmpeg)"]
    Redis --> W2["Worker Container 2 (Node + yt-dlp + ffmpeg)"]
    W1 --> Mongo
    W2 --> Mongo
    W1 --> S3[("S3 / R2 Object Storage")]
    W2 --> S3
    Users -->|Signed/CDN URL| S3
```

---

## 2. Environment Variables
See `.env.example` for the full list. Critical variables validated at startup:
- `NODE_ENV`, `PORT`, `CORS_ORIGIN`
- `MONGODB_URI`
- `REDIS_URL`
- `ACCESS_TOKEN_SECRET`, `ACCESS_TOKEN_EXPIRY`, `REFRESH_TOKEN_SECRET`, `REFRESH_TOKEN_EXPIRY`
- `OPENAI_API_KEY` (or configured STT/LLM provider keys)
- `STORAGE_PROVIDER` (`local` | `s3`), `S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`
- `MAX_SOURCE_DURATION_SEC`, `WORKER_CONCURRENCY`

---

## 3. Local Development & Containerization
- Provide `docker-compose.yml` for local infrastructure:
  - `mongo` (MongoDB 7)
  - `redis` (Redis 7)
  - Optional `minio` for local S3 testing (or `STORAGE_PROVIDER=local`).
- `BackendJs/Dockerfile`: Multi-stage or slim Debian/Node 20 image installing `ffmpeg`, `python3`, and `yt-dlp` (kept up-to-date since YouTube extractor changes frequently).

---

## 4. CI/CD Pipeline (GitHub Actions)
1. **Lint & Format Check:** `eslint` + `prettier --check`.
2. **Security Audit:** `npm audit --omit=dev`.
3. **Backend Tests:** `npm test -- --coverage` (Jest + Supertest).
4. **Frontend Build & Tests:** `npm run build` + frontend unit tests.
5. **Docker Build Verification:** Build API/Worker image on main branch.

---

## 5. Monitoring, Backups & Rollback
- **Health Checks:** `GET /api/v1/health` checks MongoDB and Redis connectivity.
- **Logging:** JSON structured logs with `jobId`, `videoId`, `userId`, and stage duration (no secrets/PII).
- **Backups:** Automated daily MongoDB snapshots; S3/R2 lifecycle rules to expire old clips if retention policies are enabled.
- **Rollback:** Immutable container image tags (`git-sha`); rollback by redeploying previous tag and draining BullMQ workers gracefully (`SIGTERM` -> `worker.close()`).
