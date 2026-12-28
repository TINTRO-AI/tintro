# Tintro Frontend (`tintro-frontend`)

TypeScript + React + MobX + RxJS + PostCSS frontend for the **Tintro Creative Suite** (Canva-style Design Studio, Photoshop-style Photo Editor, and InShot-style Video Maker).

For full feature details, keyboard shortcuts, deployment instructions, and limitations, see the [root README](../../README.md).

## Stack

- **TypeScript 5** (strict mode)
- **React 18** + **React Router 7**
- **MobX 6** (`EditorStore`, `WorkspaceStore`, `VideoStore`)
- **RxJS 7** (debounced autosave & search streams)
- **PostCSS** + CSS Modules
- **lucide-react** icons
- **Vite 6** + native **Canvas 2D**, **MediaRecorder**, and **Web Audio API**

## Routes

| Route | View |
| --- | --- |
| `/` | Landing page (3-step Creative Suite, template search, filters, FAQ) |
| `/login` | Sign In (links to `/signup`, preserving entered email) |
| `/signup` | Sign Up (links to `/login`, preserving entered email) |
| `/home` | Workspace dashboard (suite cards, 8 templates, favorites, Sign out) |
| `/studio` | Design Studio (templates, shapes, brush, layers, **To Video**, 2x PNG export) |
| `/studio?panel=adjust` | Photoshop-style Photo Editor (filters, tone sliders, blend modes, rotation, flip, shadow) |
| `/video` | InShot-style Video Maker (multi-clip timeline, transitions, synth audio, WebM export) |

## Scripts

```bash
npm install
npm run dev        # Development server
npm run typecheck  # tsc --noEmit
npm run build      # Type-check + production bundle into dist/
npm run preview    # Serve dist/ locally
```

> **Note:** Sign Up / Sign In uses browser `localStorage` with SHA-256 hashing for local demo purposes only. Connect Supabase, Firebase Auth, or your own backend before production launch.
