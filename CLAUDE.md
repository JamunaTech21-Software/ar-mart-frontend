# AR Mart — Frontend (Next.js)

E-commerce storefront and admin panel for **AR Mart**, a Bangladeshi spice and grocery shop. Prices are in Taka (৳) and cash on delivery is the main payment method.
This repo is the **frontend only**. The backend is a separate repo (`ar-mart-backend`) that runs locally in Docker.

## Sources of truth — read these before building anything
| What | Where |
|---|---|
| **Client design (exact)** | `docs/design/pages/NN-*.jpg` (one image per PDF page) and `docs/design/AR-Mart-Page-Designs.pdf` |
| Project plan, phases, page→route map, components, design rules | `docs/plan.md` (copy of the master plan; do not edit, see below) |
| Tasks | Jira project **AM**, https://saminisrak1991.atlassian.net/jira/software/projects/AM/boards/103. Your stories carry the label `FE` |
| API | Swagger at `http://localhost:4100/api/docs`, plus the Done comments on the BE stories of the same phase |
| Logo | `docs/design/logo.jpeg` |

Design images (PDF page → file):
`01-home` · `02-category-search` · `03-product-detail` · `04-cart` · `05-checkout` · `06-order-confirmation` · `07-track-order` · `08-sign-in-register` · `09-my-account` · `10-mobile-home` · admin `11`–`21` · UI kit `22-ui-buttons` … `34-ui-stat-card`.

## Design rules (client requirement — non-negotiable)
1. **Match the design exactly:** layout, spacing, sizes, colours, typography, radius, shadows, icons and section order. Do not redesign, simplify or "improve".
2. **Before building or changing any page or component, open its design image** (use the Read tool on the `.jpg`) and compare your result against it. Zoom into regions if needed.
3. **Fully responsive:** must work at **390px** (mobile, per `10-mobile-home`), **768** (tablet), **1024** and **1440+** (desktop) with **no horizontal scroll**. Mobile has the bottom tab bar (Home, Categories, raised Cart, Wishlist, Account). See `docs/plan.md` §4.2 for every page's mobile behaviour.
4. **English text, same layout.** The designs are in Bangla; translate the text to English and keep the layout. Keep every UI string in one messages file (e.g. `src/i18n/en.ts`) so Bangla can be added later. No hard-coded strings in components.
5. **Design tokens:** all colours, fonts, spacing and radii come from one theme or token file. No colour literals in components. Headings and numbers use **Poppins**.
6. **Build the UI kit once** (PDF 22–34, `docs/plan.md` §4.3) and reuse it. No one-off copies of buttons, badges, cards and the like.
7. **If the design is unclear or missing** something, ask in a comment on the Jira story. Do not invent screens or features that are not in the design.

## Tech
- **Next.js** (App Router) and **TypeScript** (strict). Deployed on **Vercel** from GitHub.
- **SEO:** public pages are server components (SSR or ISR), with `generateMetadata` per page, Open Graph tags, canonical URLs, `sitemap.xml`, `robots.txt`, and JSON-LD for Product and BreadcrumbList.
- Images: `next/image`. The API host must be in `images.remotePatterns`, because uploads are served from `{API}/uploads/...`.
- API calls go through one API client (base URL from env `NEXT_PUBLIC_API_URL`, `credentials: 'include'` for cookie auth). Responses look like `{ success, data, meta? }` or `{ success: false, error: { code, message } }`.

## Running the backend locally
```bash
# clone ar-mart-backend next to this repo, then inside it:
cp .env.example .env
docker compose up        # API on http://localhost:4100, Swagger at /api/docs, sample data loaded
```
Do not change backend code. If an endpoint is missing or wrong, comment on the BE story or create a Jira **Bug** labelled `BE`.

## Working on a story
1. Take the next `FE` story in the current phase sprint. Phases run in order; the backend for a phase is done before its FE stories start.
2. Read the Jira description, the design image(s) it names, and `docs/plan.md` for that phase.
3. Build it, then check it against the design at 390, 768, 1024 and 1440.
4. When finished, move the story to **Done** and add a short comment: what was built, the routes, and anything not matching the design and why.
5. Use your **own** Jira API token, kept outside the repo. Never commit tokens, `.env` files or credentials.

## Phase workflow
Backend builds the phase → Jira updated → **frontend builds the phase** → Samin verifies against the PDF → next phase.

From Phase 1, phases run in **sub-phases** (1A, 1B, 1C, 1D; see `docs/plan.md` §3.1 and §6). Start a sub-phase's FE stories only when all of its BE stories are Done, then build them against the real API while the backend works on the next sub-phase. In Jira, stories have a `[1A]`-style prefix and a `phase-1a` label; take them in backlog order.

## Plan copy
`docs/plan.md` is a copy. The master is maintained by the backend developer (Samin) and synced here when it changes. Do not edit it here; propose changes in Jira.
