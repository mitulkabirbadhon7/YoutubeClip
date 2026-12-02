# AGENT_RULES.md
## Project-Specific Engineering & Workflow Rules

1. **Follow `AGENT_WORKFLOW.md` Strictly:** Work one approved phase at a time. Never implement future phases. Stop and wait for user approval after every phase.
2. **Strict Language Constraint:** **JavaScript ONLY (`.js`, `.jsx`)**. Never create `.ts`, `.tsx`, or `tsconfig.json` files.
3. **Strict Backend Structure:** Maintain the exact `BackendJs/` directory layout:
   - `public/temp/`
   - `src/controllers/`, `src/db/`, `src/middlewares/`, `src/models/`, `src/routes/`, `src/utils/` (must include `apiError.js`, `apiResponse.js`, `asyncHandler.js`), `src/workers/`
   - `src/app.js`, `src/constants.js`, `src/index.js`
   - `tests/`
4. **Command Execution Safety:** Never use `child_process.exec`, `execSync`, or `shell: true` for `yt-dlp`, `ffmpeg`, or any external binary. Always use `spawn`/`execFile` with `shell: false`, validated arguments, and `--` before URLs.
5. **Testing Stack:** Use **Jest** (unit) and **Supertest** (integration). Never delete, skip, or weaken tests to pass a build.
6. **Git Safety:** Never run `git commit`, `git push`, `git pull`, or destructive Git commands. Provide manual commit instructions at the end of each phase.
7. **Secrets:** Never commit `.env` or hardcode secrets. Update `.env.example` whenever new environment variables are introduced.
8. **Tracker & Docs:** Always update `IMPLEMENTATION_TRACKER.md` and relevant `docs/*.md` files before completing a phase.
