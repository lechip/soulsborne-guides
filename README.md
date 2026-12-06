# Soulsborne Guides — Bloodborne & Elden Ring

Interactive, spoiler-light TypeScript + SVG progression maps for **Bloodborne** (+ *The Old Hunters*) and **Elden Ring** (+ *Shadow of the Erdtree*), modeled after the Fextralife Game Progress Routes.

**Live Site (GitHub Pages):**
- Hub: https://lechip.github.io/soulsborne-guides/
- Bloodborne: https://lechip.github.io/soulsborne-guides/bloodborne/
- Elden Ring: https://lechip.github.io/soulsborne-guides/elden-ring/

## Guides Included

- **Progression Hub (`/`)**: Landing page with live `localStorage` completion counters for every guide.
- **Bloodborne (`/bloodborne/`)**: 25 nodes · 30 numbered paths covering Central Yharnam through the Blood Moon finale and *The Old Hunters* DLC.
- **Elden Ring (`/elden-ring/`)**: 62 expanded checkpoint nodes · 68 numbered paths covering Limgrave to the Ashen Capital, Ranni's Eternal Cities, Haligtree, Mohgwyn Palace, and *Shadow of the Erdtree* (with Rune Levels, Weapon Upgrade tiers, and Scadutree Blessing ranks).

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
│   └── css/theme.css           # Blood Moon crimson & misty sage-verdigris theme
├── elden-ring/
│   ├── index.html              # Elden Ring route (/elden-ring/)
│   └── css/theme.css           # Erdtree Gold & Night Obsidian theme
└── src/
    ├── shared/                 # Typed engine (types, state, renderer, camera, drawer, hud, bootstrap)
    ├── hub/main.ts             # Hub progress hydrator
    ├── bloodborne/             # Bloodborne typed data & entry point
    └── elden-ring/             # Elden Ring + DLC typed data & entry point
```

## Local Development

Requires Node.js 20+:

```bash
npm install
npm run dev        # Start local Vite dev server with hot reload
npm run typecheck  # Run strict TypeScript check (tsc --noEmit)
npm run build      # Typecheck & output production static site to dist/
npm run preview    # Preview the built production site locally
```

## Hosting on GitHub Pages (GitHub Actions)

1. In your GitHub repository (`https://github.com/lechip/soulsborne-guides`), go to **Settings → Pages**.
2. Under **Build and deployment → Source**, select **GitHub Actions**.
3. Push to `main` — `.github/workflows/deploy.yml` automatically typechecks, builds `dist/`, and publishes `/`, `/bloodborne/`, and `/elden-ring/`.

## License

This project is licensed under the [MIT License](LICENSE).
