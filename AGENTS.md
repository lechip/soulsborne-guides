# AGENTS.md — Soulsborne Guides

Guidance for AI coding agents working in this repository (`https://github.com/lechip/soulsborne-guides`).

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
  - `shared/css/` — Game-agnostic structural CSS (`base.css`, `hud.css`, `map.css`, `drawer.css`, `responsive.css`) holding layout only; colour, type and material live in each `theme.css`.
  - `src/shared/` — Game-agnostic TypeScript engine:
    - `types.ts` — Shared interfaces (`GameMapData`, `MapNode`, `MapEdge`, `RouteType`, `GameMeta`, `MapStore`, etc.).
    - `state.ts` — `createStore(data)`, adjacency maps, route visibility helpers (`isNodeVisible`, `isEdgeVisible`, `isSheetOptionalOnly`), route-aware `nextStop`, and per-game `localStorage` persistence (`data.meta.storageKey`).
    - `renderer.ts` — SVG paths, stops, route visibility filtering before label placement and interaction, measured name wrapping, near/far detail and highlight states. Appearance comes from the game's `GameSkin` (`types.ts`): scenery and stop marks.
    - `sections.ts` — Section grouping and level-range helpers used by drawn-map section headings and stop labels.
    - `draw.ts` — Seeded random numbers and the tree generator used by the scenery.
    - `camera.ts` — Mouse pan/wheel zoom, 1-finger touch drag, 2-finger pinch-to-zoom, and dynamic `minScale` framing.
    - `drawer.ts` — Detail panel showing route type, expansion membership, facts list (e.g., Weapon Upgrade & Scadutree Blessing), access directions, connected stops, and mobile swipe-down dismissal.
    - `hud.ts` — Game switcher menu, shared Hide optional routes toggle (`#route-controls`), two-style legend (`#route-legend`), search across all stops/sheets, progress counter, and route-aware Next button.
    - `bootstrap.ts` — `initProgressionMap(data, skin)` wiring all modules together.
  - `bloodborne/` + `src/bloodborne/` — Bloodborne `index.html`, `css/theme.css`, `data.ts` (`storageKey: "soulsborne_guides_bloodborne_v1"`), and `main.ts`.
  - `elden-ring/` + `src/elden-ring/` — Elden Ring `index.html`, `css/theme.css`, `data.ts` (`storageKey: "soulsborne_guides_elden_ring_v1"`), and `main.ts`.
- **Route Model & Future Guides:**
  - Every `MapNode` and `MapEdge` has an explicit `route: "main" | "optional"`. A connection carries its own route type independently of its endpoints (e.g. an optional bypass between two main stops), and keeps access details (elevators, secret entrances, prerequisites) in its `label`.
  - Expansion membership is stored separately via `expansion?: string` on stops, phases, and atlas plates, with display names in `meta.expansions`. **Next** tracks the active main route (`null` for base game, or an expansion id) and hides once that main route is complete.
  - Game pages provide `#route-controls` and `#route-legend` mounting points so `hud.ts` renders the shared **Hide optional routes** toggle (optional routes shown by default) and two-style legend automatically.
- **Atlas Maps:** When a game's data has `maps`, stops sit on real map sheets (`src/elden-ring/maps.ts`): `x`/`y` are pixels of the full-size in-game map and `map` names the sheet. Sheets sharing a `space` share coordinates; paths to another space need a `gates` position. Sheets whose stops are all `optional` (like Underground) automatically reveal their content without altering `state.showOptional`. `plates.ts` shows the images (overview plus tiles), `placement.ts` decides which names fit at each zoom (with hidden optional stops excluded and main stops prioritized). Check new positions against the artwork, not only against community data.

## Design & Content Guidelines

- **Spoiler-Light Copy:** Keep node labels and journal summaries brief and focused on navigation (area/boss name, key item/trigger, suggested level/upgrade/Scadutree tier, next reachable paths). Avoid story/lore spoilers.
- **Embedded Artwork:** The only external artwork allowed is the Elden Ring map set in `public/maps/`, added at the owner's request and credited in the README. Everything else is CSS and SVG.
- **Each Game Is Its Own Place:** The games share an engine, never a look. A new game needs its own picture, material and lettering, not a recolour. Keep glows, bordered cards, badge pills and tracked capitals out.
  - **Bloodborne** (`src/bloodborne/skin.ts`, `skyline.ts`): one night over Yharnam. The sky runs dusk, night, Blood Moon along the route; the lower wards sit under the streets; The Old Hunters is the city upside down in dark teal water. Stops are hunter's lamps (areas) and claw marks (bosses). Details are on torn grey rag paper. Blood red marks where to go, lamplight amber marks what is done. Fonts: `Grenze Gotisch` + `Grenze`.
  - **Elden Ring** (`src/elden-ring/skin.ts`, `maps.ts`): the game's own maps, with pale lettering on a dark halo. Stops are graces (areas) and great runes (bosses). Details are on double-ruled vellum. Gold is kept for grace, the way forward and what is done. Fonts: `Marcellus SC` + `Alegreya`.
  - **Hub** (`src/hub/art.ts`): both worlds side by side, drawn with the same code as the guides.

- **Quiet Backgrounds:** Scenery stays within a few shades of the ground. Stops, names and paths are the brightest things on screen.
- **Visual State Clarity:** Cleared stops stay unmistakable by form as well as colour: the mark fills with light (amber or gold), gains a tick, and its name is muted. Optional stops are smaller and stone grey. The next stop on the route has a dashed ring.
- **No Truncated Names:** Names wrap by measured width (and are laid out again on `document.fonts.ready`). Drawn maps always show code, name, subtitle and level. On atlas maps, names that would collide are hidden until there is room (with main stops prioritized and hidden optional stops excluded), and the journal always has full details.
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
