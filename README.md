# Tintro

Creative design platform built with Canva's core frontend stack: **TypeScript, React, MobX, RxJS, and PostCSS** (with Vite).

Live demo: https://tintro-frontend.vercel.app

## Project Structure

```text
tintro/
└── frontend/
    ├── index.html
    ├── package.json
    ├── postcss.config.js
    ├── tsconfig.json
    ├── vercel.json
    ├── vite.config.ts
    └── src/
        ├── assets/         # Images and SVG icons
        ├── components/     # BrandMark, CanvasElementView, ripple helper
        ├── data/           # Template and starter preset catalog
        ├── pages/          # Landing, Login, Signup, Home, Studio + CSS Modules
        ├── stores/         # MobX stores (EditorStore, WorkspaceStore, RootStore)
        ├── streams/        # RxJS debounced autosave and search pipelines
        ├── styles/         # Global CSS reset and animations
        ├── types/          # Strict TypeScript domain models
        ├── App.tsx         # Client-side routes
        └── main.tsx        # React entry point
```

## Routes

- `/` — Landing page
- `/login` — Sign In (links directly to `/signup`, preserving entered email)
- `/signup` — Sign Up (links directly to `/login`, preserving entered email)
- `/home` — Template dashboard with persistent favorites and Sign out
- `/studio` — Interactive `1080 × 700` design canvas editor with PNG export

## Run Locally

```bash
cd tintro/frontend
npm install
npm run dev
npm run typecheck
npm run build
```

## Deploy on Vercel

- **Root Directory:** `tintro/frontend`
- **Framework Preset:** `Vite`
- **Build Command:** `npm run build`
- **Output Directory:** `dist`

SPA routing is configured in `tintro/frontend/vercel.json`.

> **Note:** Sign Up / Sign In uses browser `localStorage` with SHA-256 hashing for local demo purposes only. Connect a backend or managed auth provider (Supabase or Firebase Auth) before production use.
