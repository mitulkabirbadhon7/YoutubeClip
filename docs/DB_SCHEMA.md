# Database Schema Design (MongoDB + Mongoose)
## AI Video Clipping SaaS

---

## 1. Entities & Relationships

```mermaid
erDiagram
    USER ||--o{ VIDEO : submits
    USER ||--o{ CLIP : owns
    VIDEO ||--o{ CLIP : generates

    USER {
        ObjectId _id PK
        string username UK
        string email UK
        string fullName
        string passwordHash
        string refreshToken
        string role
        number monthlyClipQuota
        number clipsUsedThisMonth
        Date quotaResetAt
        Date createdAt
        Date updatedAt
    }

    VIDEO {
        ObjectId _id PK
        ObjectId owner FK
        string youtubeUrl
        string youtubeVideoId
        string title
        number sourceDurationSec
        string thumbnailUrl
        number targetClipDurationSec
        string targetQuality
        number requestedClipCount
        string subtitlePreset
        string status
        number progress
        string bullmqJobId
        string errorMessage
        Array transcriptSegments
        Date createdAt
        Date updatedAt
    }

    CLIP {
        ObjectId _id PK
        ObjectId videoId FK
        ObjectId owner FK
        string title
        string summary
        number viralScore
        number startTimeSec
        number endTimeSec
        number durationSec
        string quality
        string storageKey
        string videoUrl
        string thumbnailUrl
        number fileSizeBytes
        string status
        Date createdAt
        Date updatedAt
    }
```

---

## 2. Collection Specifications

### 2.1 `users` (`BackendJs/src/models/user.model.js`)
| Field | Type | Constraints / Validation | Notes |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary Key | Auto-generated |
| `username` | `String` | Required, unique, lowercase, trim, `minlength: 3`, `maxlength: 30`, `match: /^[a-z0-9_]+$/` | Public handle |
| `email` | `String` | Required, unique, lowercase, trim, valid email regex | Login identifier |
| `fullName` | `String` | Required, trim, `maxlength: 80` | Display name |
| `password` | `String` | Required, `minlength: 8`, `select: false` | Hashed via `bcryptjs` (salt rounds `>= 10`) in `pre('save')` |
| `refreshToken` | `String` | `select: false`, default `null` | Stored hashed or opaque JWT for session revocation |
| `role` | `String` | Enum: `['user', 'admin']`, default `'user'` | RBAC |
| `monthlyClipQuota` | `Number` | Default `20`, `min: 0` | Monthly generated clip cap |
| `clipsUsedThisMonth` | `Number` | Default `0`, `min: 0` | Incremented atomically on clip generation |
| `quotaResetAt` | `Date` | Default next month start | Reset trigger |
| `createdAt` / `updatedAt` | `Date` | Mongoose `timestamps: true` | Audit timestamps |

**Indexes:**
- `{ email: 1 }` (unique)
- `{ username: 1 }` (unique)

---

### 2.2 `videos` (`BackendJs/src/models/video.model.js`)
| Field | Type | Constraints / Validation | Notes |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary Key | Auto-generated |
| `owner` | `ObjectId` | Ref `'User'`, required, indexed | Ownership enforcement |
| `youtubeUrl` | `String` | Required, validated YouTube URL | Canonicalized `https://www.youtube.com/watch?v=<id>` |
| `youtubeVideoId` | `String` | Required, `match: /^[a-zA-Z0-9_-]{11}$/` | Extracted 11-char ID |
| `title` | `String` | Default `''`, `maxlength: 200` | Populated from `yt-dlp --dump-json` |
| `sourceDurationSec` | `Number` | Default `0`, `min: 0` | Source video length |
| `thumbnailUrl` | `String` | Default `''` | Source thumbnail |
| `targetClipDurationSec` | `Number` | Required, Enum `[15, 30, 45, 60, 90]` | Requested reel length |
| `targetQuality` | `String` | Required, Enum `['480p', '720p', '1080p']`, default `'720p'` | Output resolution |
| `requestedClipCount` | `Number` | Required, `min: 1`, `max: 5`, default `3` | Number of reels |
| `subtitlePreset` | `String` | Enum `['default', 'bold', 'minimal']`, default `'default'` | `.ass` style preset |
| `status` | `String` | Enum `['queued', 'downloading', 'transcribing', 'analyzing', 'rendering', 'completed', 'failed']`, default `'queued'` | Pipeline state machine |
| `progress` | `Number` | `min: 0`, `max: 100`, default `0` | UI progress bar |
| `bullmqJobId` | `String` | Default `null` | Correlates with Redis BullMQ job |
| `errorMessage` | `String` | Default `null`, `maxlength: 500` | Sanitized user-safe error |
| `transcriptSegments` | `[ { start: Number, end: Number, text: String } ]` | Default `[]` | Cached transcript segments (excluded from list projections) |
| `createdAt` / `updatedAt` | `Date` | Mongoose `timestamps: true` | Audit timestamps |

**Indexes:**
- `{ owner: 1, createdAt: -1 }` (user's paginated video history)
- `{ status: 1, createdAt: -1 }` (operational monitoring)

---

### 2.3 `clips` (`BackendJs/src/models/clip.model.js`)
| Field | Type | Constraints / Validation | Notes |
| :--- | :--- | :--- | :--- |
| `_id` | `ObjectId` | Primary Key | Auto-generated |
| `videoId` | `ObjectId` | Ref `'Video'`, required, indexed | Parent video |
| `owner` | `ObjectId` | Ref `'User'`, required, indexed | Denormalized for fast ownership check |
| `title` | `String` | Required, `maxlength: 150` | AI-generated hook title |
| `summary` | `String` | Default `''`, `maxlength: 500` | AI highlight reason/caption |
| `viralScore` | `Number` | `min: 0`, `max: 100`, default `0` | AI engagement score |
| `startTimeSec` | `Number` | Required, `min: 0` | Highlight start in source |
| `endTimeSec` | `Number` | Required, `min: 0` | Highlight end in source (`> startTimeSec`) |
| `durationSec` | `Number` | Required, `min: 1` | `endTimeSec - startTimeSec` |
| `quality` | `String` | Enum `['480p', '720p', '1080p']` | Rendered quality |
| `storageKey` | `String` | Required | Object storage key or relative local path |
| `videoUrl` | `String` | Required | Public/signed URL for playback & download |
| `thumbnailUrl` | `String` | Default `''` | Optional clip frame thumbnail |
| `fileSizeBytes` | `Number` | Default `0`, `min: 0` | MP4 size |
| `status` | `String` | Enum `['ready', 'failed']`, default `'ready'` | Clip state |
| `createdAt` / `updatedAt` | `Date` | Mongoose `timestamps: true` | Audit timestamps |

**Indexes:**
- `{ videoId: 1, viralScore: -1 }`
- `{ owner: 1, createdAt: -1 }`

---

## 3. Data Integrity, Lifecycle & Deletion Strategy
- **Data Integrity:**
  - `Clip.endTimeSec` must be strictly greater than `Clip.startTimeSec` (enforced via Mongoose schema validator).
  - Canonicalize `youtubeUrl` before saving to prevent duplicate formatting issues.
  - Sensitive fields (`password`, `refreshToken`) have `select: false` and are stripped in `toJSON` transforms.
- **Migration Strategy:**
  - Mongoose schema-level defaults + versioned Node migration scripts under `BackendJs/src/db/migrations/` when breaking schema changes occur.
- **Deletion Strategy:**
  - Deleting a `Video` triggers cascading deletion of all child `Clip` documents (`Clip.deleteMany({ videoId })`) and deletes associated objects from S3/R2 (or local storage), plus removes any active BullMQ job if still `queued`.
  - Deleting a single `Clip` removes the object from storage and deletes the `Clip` document.
