# Clipframe Design System Rules (`FrontendJs`)

## 1. Token Definitions
- **Location:** `FrontendJs/src/styles/tokens.css`
- **Format:** CSS Custom Properties (`:root`) for surfaces, ink, borders, restrained studio accent (`--accent-primary: #e11d48`), semantic status colors, typography (`--font-sans: 'Inter'`, `--font-mono: 'JetBrains Mono'`), radii, and minimal lift shadows.
- **Motion Tokens:** `FrontendJs/src/motion/presets.js` (`STUDIO_EASE`, `fadeSlideUp`, `staggerContainer`, `staggerItem`, `tactileTap`).

```css
:root {
  --bg-canvas: #f5f5f7;
  --bg-surface: #ffffff;
  --ink-primary: #141416;
  --accent-primary: #e11d48;
}
```

## 2. Component Library
- **Location:** `FrontendJs/src/components/`
- **Architecture:** Plain JavaScript (`.jsx`) functional components with explicit prop contracts and `motion/react` wrappers.
  - `Navbar.jsx` — Sticky glass top bar with quota pill and sign-out.
  - `VideoSubmitForm.jsx` — URL + duration/quality/count/caption preset controls.
  - `JobStatusCard.jsx` — Animated progress bar + retry/delete actions.
  - `ClipCard.jsx` — `9 / 16` aspect-ratio `<video>` player + viral score + download/delete.
  - `ProtectedRoute.jsx` — Auth route guard.

## 3. Frameworks & Libraries
- **UI Framework:** React 19 + `react-router-dom` v7 (JavaScript only, zero TypeScript).
- **Motion:** `motion` (`motion/react`) wrapped globally in `<MotionConfig reducedMotion="user">` in `src/App.jsx`.
- **Icons:** `lucide-react`.
- **Bundler & Test:** Vite 6 + Vitest + React Testing Library.

## 4. Asset Management
- Fonts (`Inter`, `JetBrains Mono`) loaded via Google Fonts in `FrontendJs/index.html`.
- Rendered 9:16 MP4 clips served via `/uploads/...` (proxied to Express in dev) or signed S3/R2 URLs in production, with `preload="metadata"` on `<video>`.

## 5. Icon System
- All UI icons use `lucide-react` named imports (`Film`, `Scissors`, `Download`, `Trash2`, `RotateCcw`, `LogOut`) sized `14px–16px` inline with labels.

## 6. Styling Approach
- Semantic CSS classes in `FrontendJs/src/styles/app.css` consuming CSS custom properties from `tokens.css`.
- Responsive breakpoints at `920px` (2-column form, stacked workspace) and `540px` (1-column form).
- Accessibility: `@media (prefers-reduced-motion: reduce)` disables CSS transitions and `<MotionConfig reducedMotion="user">` disables Motion animations.

## 7. Project Structure
```text
FrontendJs/
├── src/
│   ├── api/client.js         # Fetch wrapper + silent refresh
│   ├── components/           # Reusable UI components
│   ├── context/AuthContext.jsx
│   ├── motion/presets.js     # Shared Motion.dev presets
│   ├── pages/                # LoginPage, RegisterPage, DashboardPage
│   ├── styles/               # tokens.css & app.css
│   ├── App.jsx
│   └── main.jsx
└── tests/                    # Vitest + RTL component tests
```
