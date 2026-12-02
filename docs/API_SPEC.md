# API Specification (REST v1)
## AI Video Clipping SaaS

Base URL: `/api/v1`  
Content-Type: `application/json`

---

## 1. Standard Response & Error Contracts

### Success (`ApiResponse` from `src/utils/apiResponse.js`)
```json
{
  "statusCode": 200,
  "data": {},
  "message": "Success",
  "success": true
}
```

### Error (`ApiError` from `src/utils/apiError.js`)
```json
{
  "statusCode": 400,
  "data": null,
  "message": "Validation failed",
  "success": false,
  "errors": [
    { "field": "youtubeUrl", "message": "Must be a valid YouTube URL" }
  ]
}
```

---

## 2. Authentication & User Routes (`/api/v1/users`)

| Method | Endpoint | Auth | Rate Limit | Description |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/users/register` | Public | 10 req / 15m / IP | Register a new user account |
| `POST` | `/users/login` | Public | 10 req / 15m / IP | Authenticate & issue access + refresh tokens (HTTP-only cookies + JSON) |
| `POST` | `/users/refresh-token` | Refresh Cookie/Body | 20 req / 15m / IP | Rotate refresh token & issue new access token |
| `POST` | `/users/logout` | Bearer / Cookie | Standard | Clear refresh token in DB and clear cookies |
| `GET` | `/users/me` | Required | Standard | Get current user profile & monthly clip quota usage |
| `PATCH` | `/users/me` | Required | Standard | Update `fullName` (strictly allowlisted fields) |

### Key Payloads
- **`POST /users/register`**
  - Request: `{ "username": "creator1", "email": "c@example.com", "fullName": "Creator One", "password": "StrongPassword123!" }`
  - Response (`201`): User object (without `password` or `refreshToken`).
- **`POST /users/login`**
  - Request: `{ "email": "c@example.com", "password": "StrongPassword123!" }`
  - Response (`200`): `{ user, accessToken, refreshToken }` + `Set-Cookie` (`httpOnly`, `secure` in prod, `sameSite: 'lax'`).

---

## 3. Video & Clip Routes (`/api/v1/videos`)

All `/videos` endpoints require valid JWT authentication (`auth.middleware.js`) and enforce **resource ownership** (`video.owner === req.user._id`).

| Method | Endpoint | Auth | Rate Limit | Description |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/videos` | Required | 10 req / hour / user | Submit YouTube URL to enqueue clipping job |
| `GET` | `/videos` | Required | 60 req / min / user | List user's videos (paginated, filterable by `status`) |
| `GET` | `/videos/:videoId` | Required + Owner | 60 req / min / user | Get video details + generated clips |
| `GET` | `/videos/:videoId/status` | Required + Owner | 120 req / min / user | Lightweight polling endpoint (`status`, `progress`, `errorMessage`, `clipCount`) |
| `POST` | `/videos/:videoId/retry` | Required + Owner | 5 req / hour / user | Retry a `failed` video job |
| `DELETE` | `/videos/:videoId` | Required + Owner | 20 req / min / user | Delete video, its clips, and stored media |
| `GET` | `/videos/:videoId/clips/:clipId/download` | Required + Owner | 30 req / min / user | Stream or redirect to signed download URL for MP4 |
| `DELETE` | `/videos/:videoId/clips/:clipId` | Required + Owner | 20 req / min / user | Delete a single clip |

### Key Payloads & Validation
- **`POST /videos`**
  - Request:
    ```json
    {
      "youtubeUrl": "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      "targetClipDurationSec": 30,
      "targetQuality": "1080p",
      "requestedClipCount": 3,
      "subtitlePreset": "bold"
    }
    ```
  - Validation Rules:
    - `youtubeUrl`: Must parse via `new URL()`, protocol `https:` (or `http:` normalized to `https:`), hostname strictly in `['www.youtube.com', 'youtube.com', 'm.youtube.com', 'youtu.be']`, valid 11-char video ID.
    - `targetClipDurationSec`: Integer in `[15, 30, 45, 60, 90]`.
    - `targetQuality`: String in `['480p', '720p', '1080p']`.
    - `requestedClipCount`: Integer `1..5`.
    - Quota Check: Reject `429` / `403` if `user.clipsUsedThisMonth + requestedClipCount > user.monthlyClipQuota`.
  - Response (`202 Accepted`):
    ```json
    {
      "statusCode": 202,
      "data": {
        "video": {
          "_id": "66f1...",
          "youtubeVideoId": "dQw4w9WgXcQ",
          "status": "queued",
          "progress": 0,
          "targetClipDurationSec": 30,
          "targetQuality": "1080p",
          "requestedClipCount": 3
        }
      },
      "message": "Video queued for processing",
      "success": true
    }
    ```

- **`GET /videos?page=1&limit=10&status=completed`**
  - Pagination: `page` (default `1`, min `1`), `limit` (default `10`, max `50`).
  - Response (`200`): `{ videos: [...], pagination: { page, limit, totalDocs, totalPages } }`.

---

## 4. Health Check Route (`/api/v1/health`)
- **`GET /health`**: Returns `200 OK` with `{ status: "ok", db: "connected", redis: "connected", uptime: ... }` (returns `503` if critical dependencies are down).
