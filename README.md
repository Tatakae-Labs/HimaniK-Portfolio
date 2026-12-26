# HimaniK-Portfolio

Editorial, monochrome multi-page portfolio website for **Himani Khandagale** — a Mumbai-based Production Designer and Architect from Nagpur.

## Tech Stack

- **Framework:** React 18 + Vite
- **Language:** TypeScript & JSX
- **Styling:** Tailwind CSS + `Clash Display` (via Fontshare CDN)
- **Motion & Icons:** Framer Motion, Lucide React
- **Routing:** React Router (`react-router-dom`)

## Architecture & Features

- **Pages:**
  - `/` (`ABOUT US`) — Monochrome editorial hero, biography, career milestones (`2018`, `100+`, `7–8`), and showcase links.
  - `/commercial` (`COMMERCIAL`) — Tiered showcase featuring the 3D Glassmorphism Slider (Production Designer, capped at 6 slides) and an expandable Set Decorator collection (`SEE MORE`).
  - `/movies-web-series` (`MOVIES & WEB SERIES`) — Narrative cinema and OTT showcase using the same 2-tier 3D Glass Slider + Set Decorator reveal.
  - `/contact` (`CONTACT US`) — Direct contact details (`+91 8600524946`, `himanikhandagale@gmail.com`), Behance link, and validated inquiry form.
- **Centralized Manifest:** All project metadata, credits, and asset paths live in `src/data/behancePortfolio.ts` with development-mode validation guards.

## Getting Started

```bash
npm install
npm run dev
```

### Production Build

```bash
npm run build
```

## Adding Behance Media Assets

Place downloaded Behance video thumbnails and clips under `public/behance/<slug>/`:

```text
public/behance/<slug>/thumb.jpg
public/behance/<slug>/video.mp4
```

Then update titles, credits, and URLs in `src/data/behancePortfolio.ts`.
