<div align="center">

# Soulsborne Guides

**Interactive, spoiler-light progression maps for Bloodborne & Elden Ring**

[![Live Site](https://img.shields.io/badge/Live_Site-soulsborne--guides-c9a24b?style=for-the-badge&logo=githubpages&logoColor=white)](https://lechip.github.io/soulsborne-guides/)
[![Bloodborne](https://img.shields.io/badge/Bloodborne-Open_Map-a8121c?style=for-the-badge)](https://lechip.github.io/soulsborne-guides/bloodborne/)
[![Elden Ring](https://img.shields.io/badge/Elden_Ring-Open_Map-b8882e?style=for-the-badge)](https://lechip.github.io/soulsborne-guides/elden-ring/)

[![Deploy to GitHub Pages](https://github.com/lechip/soulsborne-guides/actions/workflows/deploy.yml/badge.svg)](https://github.com/lechip/soulsborne-guides/actions/workflows/deploy.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-Multi--Page-646cff?logo=vite&logoColor=white)
[![License: MIT](https://img.shields.io/badge/License-MIT-38b86a.svg)](LICENSE)

[**Explore the Live Site →**](https://lechip.github.io/soulsborne-guides/)

</div>

---

## Live Guides

| Guide | Coverage | Live Link |
| :--- | :--- | :--- |
| **Progression Hub** | Game selector with live `localStorage` completion progress | [lechip.github.io/soulsborne-guides](https://lechip.github.io/soulsborne-guides/) |
| **Bloodborne** | Base Game + *The Old Hunters* DLC · **25 nodes · 30 paths** · Blood Levels | [/bloodborne/](https://lechip.github.io/soulsborne-guides/bloodborne/) |
| **Elden Ring** | Lands Between + *Shadow of the Erdtree* DLC · **62 nodes · 68 paths** · Rune Levels, Weapon Upgrades & Scadutree Ranks | [/elden-ring/](https://lechip.github.io/soulsborne-guides/elden-ring/) |

## Features

- **Main & Optional Routes:** Both guides show the main route (solid paths) and optional side branches (dashed paths and distinct markers) by default. Toggle **Hide optional routes** to focus solely on the main route.
- **Click-to-Navigate Branching Paths:** Select any boss or region stop to illuminate all reachable next paths, dim unrelated branches, and inspect key items, suggested levels, and access directions in the journal panel.
- **Smart Next & Search:** **Next** jumps to the earliest uncleared main stop in the current base-game or expansion route. Search finds all stops—including hidden optional stops and stops on other map sheets—and reveals them automatically when selected.
- **Spoiler-Light Design:** Brief orientation notes, suggested levels/upgrades, and unlock triggers without story spoilers.
- **Playthrough Checklist:** Mark stops as cleared; progress counts every stop (main, optional, and expansion) and persists locally in `localStorage` per game (`soulsborne_guides_bloodborne_v1` and `soulsborne_guides_elden_ring_v1`).
- **Mobile & Touch Ready:** 1-finger pan, 2-finger pinch-to-zoom, and a swipe-down bottom sheet journal on mobile screens.
- **Real Elden Ring Maps:** Every stop sits at its true place on three sheets: Lands Between, Underground (which automatically reveals its optional stops), and the Realm of Shadow. Dashed rings are doors to stops on another sheet.

## Tech Stack & Project Structure

Built with **TypeScript** (`strict: true`) and **Vite** (multi-page static build, zero runtime dependencies):

```
├── .github/workflows/
│   └── deploy.yml              # Typecheck, Vite build & deploy to GitHub Pages
├── package.json
├── tsconfig.json
├── vite.config.ts              # Multi-page config (/, /bloodborne/, /elden-ring/)
├── index.html                  # Multi-game Hub landing page
├── css/hub.css                 # Hub landing page styles
├── shared/css/                 # Shared structural CSS (base, hud, map, drawer, responsive)
├── bloodborne/
│   ├── index.html              # Bloodborne route (/bloodborne/)
│   └── css/theme.css           # One night over Yharnam: lamps, blood and torn notes
├── elden-ring/
│   ├── index.html              # Elden Ring route (/elden-ring/)
│   └── css/theme.css           # The game's maps, vellum, verdigris and grace gold
├── src/
    ├── shared/                 # Typed engine (types, state, renderer, camera, drawer, hud, bootstrap)
    ├── hub/main.ts             # Hub pictures & progress
    ├── bloodborne/             # Bloodborne typed data, skyline drawing & entry point
    └── elden-ring/             # Elden Ring + DLC typed data, atlas sheets & entry point
└── public/maps/                # Elden Ring map images (see "Map images")
```

## Adding a New Guide

Future guides inherit the shared route toggle, two-style legend, search, Next recommendations, and journal by providing their own `GameMapData`, `GameSkin`, HTML page (with `#route-controls` and `#route-legend` mounting points), and `css/theme.css`:

- **Main vs. Optional Routes:** Give every stop (`MapNode`) and connection (`MapEdge`) an explicit `route: "main" | "optional"`. Keep access details (elevators, secret entrances, prerequisites) in the connection `label`.
- **Expansions:** Register expansion display names in `meta.expansions` (e.g. `{ "old-hunters": "The Old Hunters" }`) and set `expansion` on expansion stops, phases, and atlas plates. **Next** automatically tracks base-game and expansion main routes separately.
- **Map Sheets:** Provide `maps: MapPlate[]` for multi-sheet atlases, or omit it for a single illustrated map. Any sheet whose stops are all `optional` automatically reveals its content when opened without changing the player's Hide optional routes toggle.

## Local Development

Requires Node.js 20+:

```bash
npm install
npm run dev        # Start local Vite dev server with hot reload
npm run typecheck  # Run strict TypeScript check (tsc --noEmit)
npm run build      # Typecheck & output production static site to dist/
npm run preview    # Preview the built production site locally
```

## Hosting on GitHub Pages

1. In your GitHub repository (`https://github.com/lechip/soulsborne-guides`), go to **Settings → Pages**.
2. Under **Build and deployment → Source**, select **GitHub Actions**.
3. Push to `main` — `.github/workflows/deploy.yml` automatically typechecks, builds `dist/`, and publishes `/`, `/bloodborne/`, and `/elden-ring/`.

## Map images

The images in `public/maps/` are the in-game maps of *Elden Ring* and *Shadow of the Erdtree*, © FromSoftware, Inc. and Bandai Namco Entertainment Inc. They come from the tiles in [jw-ofs/elden-ring-map](https://github.com/jw-ofs/elden-ring-map) and are **not** covered by this project's MIT License. This is an unofficial, non-commercial fan project. Without that folder the guide still works: stops keep their places on a plain ground.

## License

This project is licensed under the [MIT License](LICENSE).
