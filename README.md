# Our Museum (Next.js)

An interactive 3D four-room personal gallery built with **Next.js App Router**, **React**, **TypeScript**, **Tailwind CSS**, and **Three.js**.

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in a modern browser.

## Controls

- **Move:** `W` `A` `S` `D` or Arrow keys (virtual thumbstick on touch screens)
- **Look around:** Click and drag (or drag the right side on touch devices)
- **Inspect exhibit:** `E` or click the prompt pill when near a photo, placard, words wall, or cinema screen (`←` / `→` navigates between photos while inspecting, `Esc` closes)
- **Floor Plan:** `M` or click **Map** to view your live position and jump to any gallery room or artwork

## Customizing Gallery Content

### 1. In-browser Curatorial Tools (Persisted Locally)
- **Photos / Studio:** Batch-upload up to 13 photos or replace individual frames (`01`–`13`). Customizations persist locally in IndexedDB.
- **Film:** Upload a video file for the Room IV cinema screen with play/pause and mute controls.
- **Words:** Edit the eyebrow, title, message, and signature rendered on both the Room III Words Wall and the Room I reading placard.

### 2. Permanent File Replacements (`public/assets/photos`)
Each framed slot is named `photo-01` through `photo-13`. Place `.jpg`, `.jpeg`, `.png`, or `.webp` files in `public/assets/photos/` — they automatically take priority over the bundled `.svg` placeholders on the server without 404 network probing.

## Scripts

- `npm run dev` — Run development server
- `npm run build` — Create production build
- `npm run start` — Start production server
- `npm run lint` — Run ESLint
- `npm run typecheck` — Run TypeScript typechecking
- `npm run test` — Run unit tests with Vitest
