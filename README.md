# AR Mart — Frontend

Next.js (App Router, TypeScript) storefront and admin panel for AR Mart. Rules for this repo are in `CLAUDE.md`; the plan is in `docs/plan.md`.

## Run locally

1. Start the backend (`ar-mart-backend`): `cp .env.example .env && docker compose up` (API on http://localhost:4100).
2. In this repo:

```bash
cp .env.example .env.local   # then adjust if needed
npm install
npm run dev                   # http://localhost:3000
```

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run build` | Production build (what Vercel runs) |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check without emitting |
| `npm run check:colors` | Fails if a colour literal appears in `src/` outside `src/styles/tokens.css` |

## Design tokens

All colours, font sizes, radii, shadows, breakpoints and layout sizes are in `src/styles/tokens.css` (Tailwind v4 `@theme`), measured from `docs/design/pages/*.jpg`. Tailwind's default palette and type scale are switched off, so only AR Mart tokens can be used, e.g. `bg-primary`, `text-ink`, `text-14`, `rounded-card`, `shadow-card`, `h-topbar`, and the `page-container` utility for centred page content. Fonts (Poppins for headings and numbers, Hind Siliguri for body text) are loaded in `src/styles/fonts.ts`.

## Environment variables

| Name | Example | Purpose |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | `http://localhost:4100` | Backend base URL (API under `/api/v1`, images under `/uploads`) |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` | Public storefront URL for canonical URLs and metadata |

Both are required; the build fails with a clear message if either is missing. Set them in Vercel → Project Settings → Environment Variables.
