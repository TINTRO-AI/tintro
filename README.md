# Tintro Creative Suite

An all-in-one browser-based **design, photo editing, and video creation platform** built in India using Canva's core frontend stack: **TypeScript, React, MobX, RxJS, and PostCSS** (powered by Vite).

**Live App:** https://tintro-frontend.vercel.app

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Language | **TypeScript 5** (strict mode) |
| UI Framework | **React 18** + **React Router 7** |
| State Management | **MobX 6** + `mobx-react-lite` (`EditorStore`, `WorkspaceStore`, `VideoStore`) |
| Reactive Streams | **RxJS 7** (debounced autosave & template search pipelines) |
| Styling | **PostCSS** + CSS Modules |
| Icons | **lucide-react** |
| Rendering & Export | Native **HTML5 Canvas 2D** (2x HD PNG export), **MediaRecorder** (WebM video export), **Web Audio API** (synthesized music loops) |
| Build & Hosting | **Vite 6** + **Vercel** (`tintro/frontend/vercel.json`) |

---

## Features & Step-by-Step Workflow

Move seamlessly through one connected creative workflow:

1. **Landing Page (`/`)**
   - Dark hero showcase with floating illustration, **Create Step by Step** cards (`Design Studio`, `Photo Editor`, `Video Maker`), live RxJS-debounced template search & category filters, **How It Works**, testimonials, and FAQ accordion.
2. **Authentication (`/login` ↔ `/signup`)**
   - Split-screen Sign In and Sign Up pages linked bi-directionally (preserving entered email across navigation), password visibility toggle, inline validation, duplicate-email/wrong-password checks, and **Sign out** from the dashboard.
3. **Workspace Dashboard (`/home`)**
   - Sticky top bar, collapsible sidebar (`Home`, `Explore`, `Design Studio`, `Photo Editor`, `Video Maker`, `Favorites`, `Community`, `Account`), 3 Creative Suite quick-launch cards, category filter pills, and **8 starter templates** with persistent `localStorage` favorites.
4. **Design Studio (`/studio`)**
   - `1080 × 700 px` interactive drag-and-resize canvas with inline double-click text editing (`DM Sans`, `Poppins`, `Arial`, `Georgia`, `Playfair Display`, sizes `16–80`, color, bold, italic, align).
   - **8 categorized templates:** Creative Showcase, Workshop Slide, Fresh Food Promo, Minimal Designer, Modern Agency, Greeting Card, YouTube Thumbnail, and Neon Event Poster.
   - **7 vector shapes:** Rectangle, Rounded Card, Circle, Line, Triangle, Star, Diamond.
   - **Freehand Brush tool:** Draw directly on the canvas with color swatches and brush size slider, then save your strokes as an editable image layer.
   - **Undo / Redo** (up to 60 history snapshots), zoom (`50%–120%`), grid toggle, background color swatches, RxJS-debounced `localStorage` autosave, and native **2x HD PNG export**.
5. **Photo Editor (`/studio?panel=adjust`)**
   - **8 one-click filter presets:** Original, Vivid, B&W Noir, Vintage, Cinema, Warm Glow, Cool Fade, Dramatic.
   - **8 non-destructive sliders:** Brightness, Contrast, Saturation, Warmth (Sepia), Grayscale, Hue Rotate, Gaussian Blur, Corner Radius.
   - **Photoshop-style layer controls:** 7 blend modes (`Normal`, `Multiply`, `Screen`, `Overlay`, `Darken`, `Lighten`, `Difference`), eye visibility toggle, rotation (`-180°` to `+180°`), Flip H/V, drop shadow, lock, duplicate, and z-order Forward/Back.
   - **One-click `To Video` bridge:** Exports the current canvas design (including filters, brush strokes, shapes, shadows, and text) straight into the Video Maker timeline as a new scene.
6. **Video Maker (`/video`)**
   - Dark InShot-style editor with aspect ratios **`16:9` (YouTube)**, **`9:16` (Reels/Shorts)**, **`1:1` (Square)**, and **`4:5` (Portrait)**.
   - Multi-track timeline (Video thumbnails, Text overlay lane, Audio waveform bar), play/pause, restart, playhead scrubber, duration slider (`1s–10s`), reorder Left/Right, duplicate, delete, and blank title scenes.
   - Text overlays (title, subtitle, position, size, color), color grading filters (`Original`, `Vivid`, `Cinema`, `B&W`, `Warm`, `Retro`), transitions (`None`, `Fade`, `Zoom`, `Slide Left`), Ken Burns slow zoom motion, built-in Web Audio API music loops (`Lo-Fi Chill`, `Upbeat Pop`, `Cinematic Pulse`), and browser-native **WebM export**.

---

## Keyboard Shortcuts (Design Studio)

| Shortcut | Action |
| --- | --- |
| `Ctrl` / `Cmd` + `S` | Save design locally |
| `Ctrl` / `Cmd` + `Z` | Undo |
| `Ctrl` / `Cmd` + `Y` | Redo |
| `Ctrl` / `Cmd` + `D` | Duplicate selected layer |
| `Delete` / `Backspace` | Delete selected layer |
| `Escape` | Deselect layer / close mobile panel |

---

## Project Structure

```text
tintro/
├── .github/workflows/
├── .gitignore
├── README.md
└── tintro/
    └── frontend/
        ├── .gitignore
        ├── README.md
        ├── index.html
        ├── package.json
        ├── package-lock.json
        ├── postcss.config.js
        ├── tsconfig.json
        ├── vercel.json
        ├── vite.config.ts
        └── src/
            ├── assets/
            │   ├── icons/          # SVG feature icons
            │   └── images/         # Template artwork & hero illustration
            ├── components/
            │   ├── BrandMark.tsx
            │   ├── CanvasElementView.tsx
            │   └── ripple.ts
            ├── data/
            │   └── templates.ts    # 8 starter presets + Landing/Home catalogs
            ├── pages/
            │   ├── LandingPage.tsx (+ .module.css)
            │   ├── LoginPage.tsx (+ .module.css)
            │   ├── SignupPage.tsx
            │   ├── HomePage.tsx (+ .module.css)
            │   ├── StudioPage.tsx (+ .module.css)
            │   └── VideoEditorPage.tsx (+ .module.css)
            ├── stores/
            │   ├── EditorStore.ts
            │   ├── WorkspaceStore.ts
            │   ├── VideoStore.ts
            │   └── RootStore.tsx
            ├── streams/
            │   └── reactiveStreams.ts
            ├── styles/
            │   └── global.css
            ├── types/
            │   ├── design.ts
            │   └── video.ts
            ├── utils/
            │   ├── audioSynth.ts   # Web Audio API synth music loops
            │   ├── canvasExport.ts # Native 2x Canvas 2D PNG exporter
            │   └── filters.ts      # Photo & video filter presets + blend modes
            ├── App.tsx
            ├── main.tsx
            └── vite-env.d.ts
```

---

## Run Locally

```bash
cd tintro/frontend
npm install
npm run dev        # Start local Vite dev server
npm run typecheck  # Strict TypeScript check
npm run build      # Type-check + production bundle (dist/)
npm run preview    # Preview built dist/ locally
```

---

## Deployment (Vercel)

- **Root Directory:** `tintro/frontend`
- **Framework Preset:** `Vite`
- **Install Command:** `npm install`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`

Build settings and SPA route rewrites (`/(.*) -> /index.html`) are configured in `tintro/frontend/vercel.json`.

---

## Notes & Current Limitations

- **Client-side demo auth:** Sign Up / Sign In stores demo accounts in browser `localStorage` using SHA-256 hashing (`crypto.subtle`). Connect a real backend or managed auth provider (e.g. Supabase or Firebase Auth) before production use.
- **Video Maker uploads:** Photo scenes, blank title scenes, transitions, Ken Burns motion, color grading, synthesized Web Audio beats, and WebM export run directly in the browser. Uploaded `.mp4`/`.webm` video files are currently added as timeline scenes using a solid-color backdrop rather than decoded `<video>` frames on canvas.
- **No backend/database included:** Legacy empty placeholder folders (`backened/xyz.py`, `database/sceme.sql`) and the old static HTML/CSS/JS frontend were removed to keep the repository clean; all previous versions remain in Git history.
