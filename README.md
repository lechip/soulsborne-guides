# FromSoftware Progression Maps — Bloodborne & Elden Ring

Interactive, spoiler-light HTML/SVG progression maps for **Bloodborne** (+ *The Old Hunters*) and **Elden Ring** (+ *Shadow of the Erdtree*), modeled after the Fextralife Game Progress Routes.

## Guides Included

- **Progression Hub (`/`)**: Landing page with live `localStorage` completion counters for every guide.
- **Bloodborne (`/bloodborne/`)**: 25 nodes · 30 numbered paths covering Central Yharnam through the Blood Moon finale and *The Old Hunters* DLC.
- **Elden Ring (`/elden-ring/`)**: 62 expanded checkpoint nodes · 68 numbered paths covering Limgrave to the Ashen Capital, Ranni's Eternal Cities, Haligtree, Mohgwyn Palace, and *Shadow of the Erdtree* (with Rune Levels, Weapon Upgrade tiers, and Scadutree Blessing ranks).

## Features

- **Shared Zero-Build Engine:** Single modular CSS/JS engine under `shared/` reused by every game guide — works identically on GitHub Pages and when opened directly via `file://`.
- **Click-to-Navigate Next Paths:** Click any node to illuminate all reachable next paths, dim unrelated branches, and inspect unlock triggers in the journal drawer.
- **Numbered Progression & Route Order:** Every node and path is numbered; toggle **Route Order** to view Fextralife's recommended step sequence.
- **In-Header Game Switcher:** Jump seamlessly between the Hub, Bloodborne, and Elden Ring from any page.
- **Playthrough Checklist:** Saved locally per game in `localStorage` (`bloodborne_map_completed_v1` and `elden_ring_map_completed_v1`).
- **Mobile-First Touch Support:** 1-finger drag pan, 2-finger pinch-to-zoom, and a swipe-down bottom sheet journal on screens `≤ 768px`.
- **Future Map Overlay Ready:** Built-in **Map Overlay** tool to align a game world map image behind the logical SVG node graph.

## Project Structure

```
├── index.html                  # Multi-game Hub landing page
├── css/
│   └── hub.css                 # Hub landing page styles
├── shared/
│   ├── css/                    # Shared structural CSS (base, hud, map, drawer, responsive)
│   └── js/                     # Shared engine (state, renderer, camera, drawer, hud, main)
├── bloodborne/
│   ├── index.html              # Bloodborne route (/bloodborne/)
│   ├── css/theme.css           # Blood Moon crimson & misty sage-verdigris theme
│   └── js/data.js              # 25 nodes, 30 paths + Bloodborne metadata
└── elden-ring/
    ├── index.html              # Elden Ring route (/elden-ring/)
    ├── css/theme.css           # Erdtree Gold & Night Obsidian theme
    └── js/data.js              # 62 nodes, 68 paths + Elden Ring & DLC metadata
```

## Local Usage

No build step or dependencies required — open `index.html` (or directly open `bloodborne/index.html` / `elden-ring/index.html`) in any modern browser.

## Hosting Multiple Guides on GitHub Pages

GitHub Pages natively serves every subfolder containing an `index.html` as a clean route from the same repository (`/` hub, `/bloodborne/`, `/elden-ring/`).

If you rename the repository on GitHub (e.g. from `bloodborne-guide` to `fromsoft-guides`):
1. Rename the repo in **Settings → General → Repository name**.
2. Update your local remote:
   ```bash
   git remote set-url origin https://github.com/lechip/<new-repo-name>.git
   ```
3. Your live routes will be available at:
   - `https://lechip.github.io/<new-repo-name>/`
   - `https://lechip.github.io/<new-repo-name>/bloodborne/`
   - `https://lechip.github.io/<new-repo-name>/elden-ring/`

## License

This project is licensed under the [MIT License](LICENSE).
