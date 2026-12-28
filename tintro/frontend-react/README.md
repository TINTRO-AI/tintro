# Tintro Frontend (TypeScript + React + MobX + RxJS)

Recreated Tintro frontend using Canva's core frontend stack:

- **TypeScript 5** (strict mode)
- **React 18** + **React Router 7**
- **MobX 6** (`EditorStore`, `WorkspaceStore`)
- **RxJS 7** (debounced autosave & search streams)
- **PostCSS** + CSS Modules
- **Vite 6** + **html2canvas** PNG export

## Routes

- `/` — Landing page (template search, category filters, FAQ)
- `/signup` — Local account registration (linked to `/login`)
- `/login` — Sign in with registered local demo account (linked to `/signup`)
- `/home` — Workspace dashboard with persistent favorites
- `/studio` — Interactive `1080 × 700` design editor with drag/resize, layers, undo/redo, lock, opacity, background grid, and PNG export

## Commands

```bash
npm install
npm run dev
npm run typecheck
npm run build
```

> Auth accounts in this frontend use browser `localStorage` with SHA-256 hashing for local demo purposes only. Connect a backend or managed auth provider (Supabase/Firebase Auth) before production use.
