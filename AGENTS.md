# AGENTS.md — FromSoftware Progression Maps

Guidance for AI coding agents working in this repository.

## Project Overview

A multi-game, spoiler-light TypeScript + Vite interactive progression hub hosting:
- **Bloodborne** (+ *The Old Hunters* DLC) at `/bloodborne/`
- **Elden Ring** (+ *Shadow of the Erdtree* DLC) at `/elden-ring/`
- **Progression Hub** landing page at `/`

Both guides are modeled after Fextralife's Game Progress Routes and share a single typed progression engine with zero runtime dependencies.

- **Hosting:** GitHub Pages via GitHub Actions (`.github/workflows/deploy.yml`), building `dist/` from `main` with `base: "./"` so any repository name works seamlessly.

## Architecture & Constraints

- **TypeScript + Vite Multi-Page Static Site:**
  - `package.json`, `tsconfig.json` (`strict: true`), and `vite.config.ts` (3 entry points: `index.html`, `bloodborne/index.html`, `elden-ring/index.html`).
  - Keep **zero runtime dependencies** — TypeScript and Vite are `devDependencies` only.
  - `npm run build` runs `tsc --noEmit && vite build` to guarantee strict type safety before bundling.
- **Shared Engine + Per-Game Data/Themes:**
  - `index.html` & `css/hub.css` — Root Hub landing page (`src/hub/main.ts`) with live `localStorage` progress counters.
  - `shared/css/` — Game-agnostic structural CSS (`base.css`, `hud.css`, `map.css`, `drawer.css`, `responsive.css`) driven entirely by CSS custom properties.
  - `src/shared/` — Game-agnostic TypeScript engine:
    - `types.ts` — Shared interfaces (`GameMapData`, `MapNode`, `MapEdge`, `GameMeta`, `MapStore`, etc.).
    - `state.ts` — `createStore(data)`, adjacency maps, and per-game `localStorage` persistence (`data.meta.storageKey`).
    - `renderer.ts` — SVG rendering, highlight states, and `getComputedTextLength()` text fitting.
    - `camera.ts` — Mouse pan/wheel zoom, 1-finger touch drag, 2-finger pinch-to-zoom, and dynamic `minScale` framing.
    - `drawer.ts` — Detail panel, dynamic metadata boxes (e.g., Weapon Upgrade & Scadutree Blessing), and mobile swipe-down dismissal.
    - `hud.ts` — Game switcher menu, filters, search, route order toggle, progress counter, and overlay popover.
    - `bootstrap.ts` — `initProgressionMap(data)` wiring all modules together.
  - `bloodborne/` + `src/bloodborne/` — Bloodborne `index.html`, `css/theme.css`, `data.ts` (`storageKey: "bloodborne_map_completed_v1"` — do not rename so existing progress persists), and `main.ts`.
  - `elden-ring/` + `src/elden-ring/` — Elden Ring `index.html`, `css/theme.css`, `data.ts` (`storageKey: "elden_ring_map_completed_v1"`), and `main.ts`.
- **Future Map Overlay Readiness:** Preserve world-space coordinates in each game's `data.ts` and the `<g id="overlay-layer">` inside `#world-group`.

## Design & Content Guidelines

- **Spoiler-Light Copy:** Keep node labels and journal summaries brief and focused on navigation (area/boss name, key item/trigger, suggested level/upgrade/Scadutree tier, next reachable paths). Avoid story/lore spoilers.
- **No Embedded Artwork:** Do not commit or embed external/copyrighted reference images into the codebase; achieve atmosphere with CSS gradients and SVG.
- **Per-Game Visual Themes & Typography:**
  - **Bloodborne:** Sooty raven-black (`#08090a`), misty sage-verdigris fog (`#96a89e` / `#5b6e66`), piercing Blood Moon crimson (`#f5222d`), warm candlelit amber (`#e6b85c`), misty deep teal (`#589ba3` / `#92dce0`) for DLC. Fonts: `IM Fell English SC` + `Cormorant Garamond`.
  - **Elden Ring:** Lands Between night-obsidian (`#080a0b`), luminous Erdtree/Grace gold (`#e6be63`), Destined Death / Messmer flame (`#eb5030`) for active paths, Ranni frost-blue (`#649ecc`) for underground/secret paths, veiled umbral violet (`#9c7ec7` / `#cdb3f5`) for *Shadow of the Erdtree*. Fonts: `Cinzel` + `Cormorant Garamond`.
- **Visual State Clarity:**
  - **Completed nodes** must remain unmistakably distinct from optional/secondary nodes across all games: emerald fill (`#0c1d14`), bright emerald border/accent (`#38b86a` / `#5ce08d`), checkmark seal, and title strikethrough.
  - **Optional nodes** use cooler stone-slate (`#546066` / `#556168`) to avoid hue overlap with completed nodes.
- **No SVG Text Overflow:** Fit node titles and subtitles using `getComputedTextLength()` (and re-run on `document.fonts.ready`) rather than fixed character-count truncation.
- **Mobile-First Ergonomics:**
  - Maintain 1-finger touch pan, 2-finger pinch-to-zoom, and drag-threshold filtering so taps on nodes don't conflict with panning.
  - On viewports `<= 768px`, render the journal as a bottom sheet with swipe-down dismissal, center tapped nodes in the upper visible half, keep mobile search input at `16px` (prevents iOS auto-zoom), and respect `env(safe-area-inset-*)`.

## Git & Commit Conventions

- **Conventional Commits:** All commits **must** follow the [Conventional Commits](https://www.conventionalcommits.org/) specification:
  - Format: `<type>(<optional scope>): <short imperative summary>`
  - Common types: `feat`, `fix`, `style`, `refactor`, `docs`, `chore`, `perf`
  - Examples:
    - `refactor(ts): migrate progression engine and guides to Vite and TypeScript`
    - `ci(pages): add GitHub Actions workflow to build and deploy dist`
    - `feat(elden-ring): add 62-node Lands Between and Shadow of the Erdtree map`
    - `docs: update README and AGENTS.md for Vite + TypeScript setup`
- **Review Before Pushing:** For visual, theme, or major structural changes, keep changes local for user preview and wait for approval before pushing to `origin/main` unless the user explicitly asks to commit and push.
