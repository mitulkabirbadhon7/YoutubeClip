# AI Video Clipping SaaS (`YouTube Clip`)

A production-ready AI Video Clipping SaaS that takes a YouTube URL, downloads and transcribes the video, uses an LLM to detect highlight moments, and renders vertical **9:16** reels with burned-in `.ass` subtitles.

## Architecture & Tech Stack
- **Backend:** Node.js + Express (`BackendJs/`, JavaScript only)
- **Frontend:** React + Vite (`FrontendJs/`, JavaScript only)
- **Database:** MongoDB + Mongoose
- **Queue / Workers:** BullMQ + Redis
- **Media & AI:** `yt-dlp`, `ffmpeg`, Whisper STT, LLM Highlight Engine
- **Testing:** Jest (Unit) + Supertest (Integration)

## Documentation
- [Product Requirements (PRD)](docs/PRD.md)
- [Technical Requirements (TRD)](docs/TRD.md)
- [System Architecture](docs/ARCHITECTURE.md)
- [Database Schema](docs/DB_SCHEMA.md)
- [API Specification](docs/API_SPEC.md)
- [Security & Threat Model](docs/SECURITY.md)
- [Testing Strategy](docs/TESTING_STRATEGY.md)
- [Deployment Architecture](docs/DEPLOYMENT.md)
- [Implementation Roadmap](docs/ROADMAP.md)
- [Architecture Decisions](docs/DECISIONS.md)
- [Implementation Tracker](IMPLEMENTATION_TRACKER.md)
- [Agent Workflow](AGENT_WORKFLOW.md) & [Agent Rules](AGENT_RULES.md)

> **Status:** Phase 0 (Planning & System Design) complete. Awaiting approval to begin Phase 1.
