# AR Mart — Project Plan

> Your trusted online shop: quality spices and everyday groceries, delivered across Bangladesh.
> Client design: `AR-Mart-Page-Designs.pdf` (35 pages, December 2026). This file is the master plan. Jira project **AM** mirrors it.

Last updated: 2026-12-13

---

## 1. Project summary

AR Mart is an e-commerce site for spices and groceries (spices, rice and lentils, oil and ghee, honey, dates, combos) sold across Bangladesh in Taka (৳). It is built for phone users. Shoppers can check out without an account, cash on delivery (COD) is the main payment method, and orders are confirmed by phone.

The project has three parts:

| Part | What it is | Owner |
|---|---|---|
| **Backend API** | REST API, database, payments and image uploads | Backend developer (Samin) |
| **Storefront** | Public shop plus the customer panel | Frontend developer |
| **Admin panel** | Staff dashboard that manages everything (products, orders, content, settings) | Frontend developer (UI) and Backend developer (API) |

**Language:** English first. The designs are in Bangla. The frontend builds the same layouts with English text, and Bangla follows in a later phase. The database stores **Bangla and English names from day one**, so adding Bangla later needs no data migration.

---

## 2. Technology

### Backend (repo: `ar-mart-backend`)
- Node.js (LTS), **TypeScript**, **Express**
- **MySQL 8** with **Prisma ORM**
- Validation with Zod, and auth with JWTs in httpOnly cookies (access and refresh tokens)
- API docs in **OpenAPI / Swagger**, served at `/api/docs`
- Payments: **Cash on Delivery** and **Stripe (test mode)**
- File uploads saved on the backend's own disk (see §5.4)
- Runs in **Docker** in every environment (`docker compose`)

### Frontend (repo: `ar-mart-frontend`)
- **Next.js** (App Router) and **TypeScript**
- SEO-friendly: server rendering and static regeneration for public pages, plus per-page meta tags, Open Graph tags, a sitemap, robots.txt and JSON-LD structured data for products and breadcrumbs
- Fully responsive (see §4)
- Deployed on **Vercel**, which deploys automatically from GitHub

### Deployment
| Environment | Backend | Frontend |
|---|---|---|
| Local (both developers) | `docker compose up` (API and MySQL) | `next dev` pointed at the local API |
| Server | Docker on the company Ubuntu server, behind HTTPS | Vercel |

**Server requirements:**
- The API needs a **public HTTPS address** (e.g. `api.<domain>`) behind a reverse proxy. The Vercel frontend, its server-side rendering and Stripe's payment notifications (webhooks) all call it.
- CORS must allow the Vercel and production domains.

---

## 3. Team workflow

### 3.1 Phase cycle
Each phase runs in order. **The next phase starts only after verification.**

1. **Backend build.** The backend developer builds the phase's API, sample data and docs.
2. **Jira update.** Backend stories are marked Done. Each gets a comment listing the endpoints, request and response examples, and anything the frontend must know.
3. **Frontend build.** The frontend developer pulls the latest backend, runs it with `docker compose up`, and builds the phase's pages against the real API.
4. **Verification.** Samin checks the phase end to end against the PDF and the acceptance criteria. Bugs become Jira **Bug** issues in the same sprint.
5. **Phase closed.** The sprint is completed and the next phase starts.

**Sub-phases (from Phase 1).** A phase is split into sub-phases (1A, 1B, …). In each sub-phase the backend stories are finished and their Jira Done comments posted first; then the frontend connects to those endpoints **while the backend builds the next sub-phase**. Verification (step 4) still happens once, at the end of the phase. Rules:
- The frontend starts a sub-phase only when all its BE stories are Done and the endpoints are in Swagger.
- Response shapes shared across sub-phases (e.g. the product summary used by ProductCard) are fixed in the sub-phase that introduces them; later sub-phases only add fields, never rename or remove.
- In Jira, sub-phase stories have a `[1A]`-style summary prefix and a `phase-1a` label, and the backlog is ranked in sub-phase order.

### 3.2 Git and repos
- Two separate GitHub repos: `ar-mart-backend` and `ar-mart-frontend`.
- **Samin handles all git and GitHub operations by hand.** Claude never commits, pushes or branches.
- The frontend developer pulls the backend repo only to run it locally in Docker.

### 3.3 Jira (project AM, board 103)
- **One sprint per phase**, e.g. "AM Phase 1 – Catalog & Home".
- **Epics** are feature areas. **Stories** carry a label: `BE` (backend) or `FE` (frontend).
- Each phase has a **verification Task** assigned to Samin.
- The story IDs in this file (e.g. `P1-BE-03`) are written into the Jira summaries so the two stay in step.

**Jira keys (created 2026-12-13):**
| Phase | Sprint | Epic | Stories (in plan order: BE, FE, then QA task) |
|---|---|---|---|
| 0 Foundation | AM Phase 0 – Foundation | AM-1 | AM-6 – AM-20 (QA: AM-20) |
| 1 Catalog & Home | AM Phase 1 – Catalog & Home | AM-2 | AM-21 – AM-38 (QA: AM-38) |
| 2 Customer Accounts | AM Phase 2 – Customer Accounts | AM-3 | AM-39 – AM-52 (QA: AM-52) |
| 3 Cart & Checkout | AM Phase 3 – Cart & Checkout | AM-4 | AM-53 – AM-65 (QA: AM-65) |
| 4 Confirmation & Tracking | AM Phase 4 – Confirmation & Tracking | AM-5 | AM-66 – AM-75 (QA: AM-75) |

Labels: `BE`, `FE`, `QA`, `phase-N` and, from Phase 1, the sub-phase label `phase-1a` … `phase-1d`. Phase 1 also has AM-76 (P1-FE-03b) and AM-77 (P1-FE-06b), split off on 2026-12-13. Assignees: `BE` stories and QA tasks → Samin; `FE` stories → Md. Nisad Islam (frontend developer).

### 3.4 Claude on both machines
Both developers use Claude Code. The design and plan must be available in the **frontend repo** because the `AR_Mart/` root is not in any repo:
- `frontend/CLAUDE.md`: rules for the frontend's Claude (match the PDF exactly, responsive breakpoints, how to work a Jira story, how to run the backend).
- `frontend/docs/design/`: the PDF, the logo, and `pages/NN-*.jpg`, one image per PDF page (Claude reads images directly; the PDF is image-only).
- `frontend/docs/claude-onboarding-prompt.md`: the first prompt the frontend developer gives their Claude.
- `frontend/docs/plan.md`: a **copy** of this file. **This root `plan.md` is the master.** Whenever it changes, the copy is updated in the same step.
- `credentials.txt` (Jira token, passwords) stays on Samin's machine only. It never goes into either repo. The frontend developer uses their own Jira token.

---

## 4. Design rules for the frontend (client requirement)

> **The client requires the site to match `AR-Mart-Page-Designs.pdf` exactly.** Treat the PDF as the source of truth for layout, spacing, colours, typography, components and page structure. Do not redesign or "improve" anything. If something is unclear or missing in the PDF, raise it in Jira; do not invent it.

### 4.1 Page map (PDF page → route)
| PDF # | Page | Route |
|---|---|---|
| 01 | Home | `/` |
| 02 | Category / Search results | `/category/[slug]`, `/search?q=` |
| 03 | Product detail | `/product/[slug]` |
| 02 (reused) | Offer zone | `/offers`: the category/search layout with the "on offer" filter preset (linked from the nav, the Offer zone tile and banners) |
| 04 | Cart (checkout step 1) | `/cart` |
| 05 | Checkout (step 2) | `/checkout` |
| 06 | Order confirmation (step 3) | `/order/[orderNo]/confirmation` |
| 07 | Track order | `/track-order` |
| 08 | Sign in / Register | `/account/login` |
| 09 | My account | `/account`, `/account/orders`, `/account/addresses`, `/account/wishlist`, `/account/profile` |
| 10 | Mobile home (390px) | `/`, the mobile layout of page 01 |
| 11–21 | Admin pages | `/admin/...` (admin phases) |
| 22–34 | UI kit | Shared components (see §4.3) |

### 4.2 Responsiveness
- The PDF has a **desktop** design (~1440px wide) and a **mobile** design (390px, page 10). Both must match.
- Required breakpoints: **360–390** (mobile), **768** (tablet), **1024** (small laptop), **1280+** (desktop). Nothing may scroll sideways at any width.
- **Mobile pattern** (from page 10):
  - Slim announcement bar, then a hamburger, centred logo and cart icon.
  - Full-width search bar.
  - Categories as a horizontally scrolling row of round icons.
  - Products in a 2-column grid.
  - **Bottom tab bar**: Home, Categories, Cart (raised centre button with badge), Wishlist, Account.
- **Desktop pattern:** three-tier header (announcement bar, logo + search + account/wishlist/cart, category nav with the "All categories" mega menu and the orange "Flash sale" link) and a 4-column product grid.
- **Tablet:** 3-column grid. Use the mobile header pattern or a condensed desktop header, whichever is closer to the PDF.
- Category and search filters (page 02): left sidebar on desktop, slide-in filter drawer on mobile.
- Cart, checkout and My account: two columns on desktop, one column on mobile with the order summary below the form.
- Admin: fixed sidebar on desktop, collapsible on tablet and mobile.
- Touch targets are at least 44px. Images use `next/image` with correct sizes, and the hero image loads first.

### 4.3 Shared components (UI kit, pages 22–34)
Build these once and reuse them everywhere:
- **Button (22):** green primary, orange accent, outline, text, danger, disabled ("out of stock"), pill "SHOP NOW", icon buttons with badge.
- **Badge (23):** discount `-14%`, New, Best seller, Hot deal, Pre-order, Pure & Natural. Order-status pills: Pending, Confirmed, Shipped, Delivered, Cancelled, Returned. Selectable weight chips.
- **FormField (24):** input, phone input with `+88` prefix, select, textarea, checkbox, toggle, error state.
- **PaymentOptions (25):** selectable cards for payment method and delivery zone.
- **QuantityStepper (26):** 40px (product detail) and 32px (cart).
- **ProductCard (27):** square image, up to two badges, wishlist heart, rating, two-line name with weight, price with old price struck through, add to cart, and "out of stock" state.
- **CategoryTile (28):** round icon or image, name and product count.
- **StoreHeader (29)** and **StoreFooter (30)**.
- **CartDrawer (31):** 400px wide, slides in from the right, with a free-delivery progress bar.
- **Feedback (32):** success, info, warning and error alerts, plus a dark "added to cart" toast.
- **Navigation (33):** checkout stepper, tabs, breadcrumb, pagination, segmented filter.
- **StatCard (34):** admin KPI tile.

### 4.4 Visual language (read exact values from the PDF)
- **Colours:** dark forest green (header strip, footer, admin sidebar), primary green (buttons, active states), light green (accents, progress bars), orange (urgent action, flash sale) and rust (discount badges). The storefront background is cream or white; the admin background is warm off-white.
- **Type:** Poppins for headings and numbers (named in PDF page 34). A Bangla-capable body font for the later Bangla phase.
- **Shape:** rounded cards with soft borders, pill-shaped search bar and chips.
- Put all colours and fonts in one theme or token file. No hard-coded colours inside components.

---

## 5. Backend architecture

### 5.1 Project layout
```
ar-mart-backend/
  prisma/            schema.prisma, migrations/, seed/
  src/
    config/          env loading (validated)
    modules/         one folder per feature: routes, controller, service, schema (zod)
      catalog/ content/ auth/ customer/ cart/ checkout/ orders/ payments/ uploads/ admin/...
    middleware/      auth, error handler, rate limit, upload
    lib/             prisma client, logger, sms (interface + mock), stripe
    db/seed/         seed runner + steps (idempotent; `npm run seed`)
    generated/       Prisma Client (generated, git-ignored)
    app.ts  server.ts
  uploads/           (Docker volume)
  docker/            migrate.sh (migrate job), mysql-init/ (dev shadow DB)
  docker-compose.yml  Dockerfile  prisma.config.ts  .env.example
```

### 5.2 API conventions
- Base path `/api/v1`. Public routes: `/api/v1/...`. Customer routes need a customer session. Admin routes: `/api/v1/admin/...`, behind admin auth.
- Every response has the same shape: `{ success, data, meta? }` or `{ success: false, error: { code, message, details? } }`.
- Pagination: `?page=&limit=`, with `meta: { page, limit, total, totalPages }`.
- Money is stored as an integer in **poisha** (1/100 Taka). **The API sends Taka as a plain number** (`"price": 180`, or `180.5`); the currency is always BDT, so the frontend just formats `৳180`. Discounts are sent as whole percents (`discountPercent: 14`).
- **Product cards:** every endpoint that lists products (home, list, search, related) returns the same **ProductSummary** shape (PDF 27): image, names, the shown variant (id, SKU, label, price, compareAtPrice), discountPercent, stockStatus (`IN_STOCK` / `LOW_STOCK` / `OUT_OF_STOCK`; exact stock is not public), allowPreorder, badges, rating {average, count}, soldCount. Fields may be added later, never renamed or removed. Cost prices are never sent to the storefront.
- **Text in two languages:** public endpoints return both languages side by side (`nameBn` / `nameEn`, `textBn` / `textEn`, …); the frontend shows English now and switches to Bangla later without API changes, and one cached response serves both.
- **Images:** responses carry full URLs (`imageUrl`, built from `PUBLIC_URL`); the database stores upload paths.
- Every new endpoint is documented in Swagger in the same story that adds it: Swagger UI at `/api/docs`, spec at `/api/docs/openapi.json` (OpenAPI 3.1). Docs are generated from the same Zod schemas the code validates with: each module has a `<module>.docs.ts` that calls `registry.registerPath(...)`, imported in `src/docs/openapi.ts`. A test validates the whole spec.
- `GET /api/v1/health`: 200 with version, uptime and database status; 503 `SERVICE_UNAVAILABLE` when MySQL does not answer within 2 s. Used by the Docker health check.
- **Error codes** (`error.code`, part of the API contract; new ones can be added, existing ones are never renamed):

  | HTTP | code | When |
  |---|---|---|
  | 400 | `BAD_REQUEST` | Generic bad request |
  | 400 | `INVALID_JSON` | Body is not valid JSON |
  | 400 | `VALIDATION_ERROR` | Field errors; `details` is a list of `{ location: body\|query\|params, path, message }` |
  | 401 | `UNAUTHORIZED` | Not signed in or session expired |
  | 403 | `FORBIDDEN` | Signed in but not allowed |
  | 404 | `NOT_FOUND` | Unknown route or record |
  | 409 | `CONFLICT` | Already exists (e.g. phone already registered) |
  | 413 | `PAYLOAD_TOO_LARGE` | Body over 1 MB (upload limits are separate) |
  | 415 | `UNSUPPORTED_MEDIA_TYPE` | Unsupported encoding |
  | 429 | `TOO_MANY_REQUESTS` | Rate limit hit |
  | 500 | `INTERNAL_ERROR` | Unexpected; message is generic, details are only in the server log |
  | 503 | `SERVICE_UNAVAILABLE` | A dependency is down (e.g. health check when MySQL does not answer) |

### 5.3 Environment variables (`.env.example`)
The full, commented list lives in the backend repo's `.env.example` (AM-8). `src/config/env.ts` validates it on start-up, and the API refuses to start with a clear list of problems.
- **Required:** `DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET` (32+ characters, different from each other, example values refused in production), `CORS_ORIGINS`, `PUBLIC_URL`.
- **With defaults:** `NODE_ENV`, `PORT` (4100), `JWT_ACCESS_TTL` (15m), `JWT_REFRESH_TTL` (30d), `UPLOAD_DIR` (uploads), `MAX_UPLOAD_MB` (10), `SMS_PROVIDER` (mock).
- **Optional until Phase 3:** `STRIPE_SECRET_KEY` (`sk_test_`/`sk_live_`), `STRIPE_WEBHOOK_SECRET` (`whsec_`).
- **Docker Compose only:** `API_PORT` (4100), `DB_PORT` (3310, bound to 127.0.0.1), `SEED_ON_START`, `MYSQL_*`.
- **Security and logging (AM-11):** `TRUST_PROXY` (0 locally, **1 on the server** behind the reverse proxy), `RATE_LIMIT_WINDOW_SECONDS` / `RATE_LIMIT_MAX` (60 s / 300 per client IP on `/api`), `INTERNAL_API_KEY` (optional), `LOG_LEVEL` (info), `API_DOCS` (true: serve `/api/docs`).
- **Next.js server-side calls:** many shoppers' requests reach the API from a few shared Vercel IPs. The frontend server must send header `X-Internal-Key: <INTERNAL_API_KEY>` (server-side only, never in browser code) so its calls skip the per-IP rate limit.
- Only `src/config` reads `process.env`. Comments in `.env` files go on their own lines, because Docker Compose doesn't strip comments that follow a value.

### 5.4 Image uploads
- `POST /api/v1/uploads/images?folder=products|categories|banners|content`, multipart field **`files`** (1–10 images). Returns, per file, `{ path, url, mimeType, size }`. **Store `path` in the database**; build URLs from it.
- Only **JPG, PNG and WebP**, detected from the file's bytes (name and declared type are ignored). GIF and SVG are refused (SVG can carry scripts). Over `MAX_UPLOAD_MB` → 413; wrong type → 415.
- Saved as `uploads/<folder>/<yyyy>/<mm>/<uuid>.<ext>`, written atomically, in the original format (no server-side conversion; `next/image` optimises for shoppers).
- Served at `{PUBLIC_URL}/uploads/<path>` with `Cache-Control: public, max-age=31536000, immutable` and `Cross-Origin-Resource-Policy: cross-origin`. Missing files → JSON 404; paths cannot escape the folder; hidden files are not served.
- **Admin-only:** refused with 403 in production until admin sign-in protects it (Phase 5). Works locally for development.
- In Docker, `uploads/` is the named volume `uploads`, so files survive restarts and redeploys.
- Frontend: add the API host to `images.remotePatterns` in `next.config` (e.g. `http://localhost:4100/uploads/**`, and the server's HTTPS address).

### 5.5 Main data model (Prisma, grows by phase)
- **Category** (built in AM-21): nameBn, nameEn, slug, parentId (tree), imagePath or icon, sortOrder (menu order), showInMenu. A category with products or children cannot be deleted.
- **Brand** (name, slug) and **Tag** (lowercase name, linked through ProductTag).
- **Product** (built in AM-21): nameBn/En, slug, shortDescriptionBn/En (text under the price, PDF 03), descriptionBn/En and usageBn/En (sanitised HTML for the two tabs), category (one), brand (optional), tags, status DRAFT/PUBLISHED, showOnHomepage, allowPreorder, badges isNewArrival / isBestSeller / isHotDeal / isPureNatural (the discount badge is calculated), metaTitle, metaDescription, **defaultVariant** (its price, SKU and stock represent the product in lists, cards and price sorting; the admin "Pricing" box edits it), publishedAt, and kept-up-to-date ratingAverage, reviewCount and soldCount (for the rating filter and popularity sort).
- **ProductVariant** (built in AM-21): labelBn/En (chip text, e.g. ২৫০ গ্রাম / 250g), weightGrams (weight filter; null if not sold by weight), SKU (unique), price, compareAtPrice, costPrice (admin only, never sent to the storefront), stock, lowStockThreshold (default 20), sortOrder.
- **ProductImage:** path (from the uploads API), sortOrder; the first image is the main one.
- **Review:** rating 1–5, body, authorName, status PENDING/APPROVED/REJECTED (only approved ones are shown and counted); customer link added in Phase 2.
- MySQL CHECK constraints: rating 1–5, prices and counts not negative. Deleting a product removes its variants, images, reviews and tag links.
- **HeroSlide** (built in AM-22): headline, subtitle, button text (Bn/En), link, desktop (1600×640) and mobile (800×800) images, optional startsAt/endsAt, isActive, sortOrder. "Scheduled" = active but not started yet.
- **HomeSection** (AM-22): one row per section (HERO, TRUST_STRIP, CATEGORIES, FLASH_SALE, BEST_SELLERS, BRAND_BANNER, COMBO_OFFERS, JUST_FOR_YOU, TESTIMONIALS) with enabled and sortOrder; **created by the migration**, all enabled. `settings` JSON holds content with no admin form in the designs: HERO promo tiles, TRUST_STRIP badges, BRAND_BANNER banner.
- **AnnouncementBar** and **StoreInfo** (AM-22): single rows (id 1) created by the migration. StoreInfo: tagline, hotline, WhatsApp, email, address, socialLinks, footerColumns and deliveryHighlights (product page delivery box) as JSON.
- All JSON fields are validated by Zod schemas in `src/modules/content/content.schemas.ts` (links must be site paths or http(s); images must be upload paths).
- **FlashSale** (AM-22): startsAt, endsAt, isActive; **FlashSaleItem**: variant, salePrice, quantityLimit, soldCount (the "% sold" bar). **Testimonial**: quote, author, location, rating, isActive, sortOrder (content from sample data; no admin form in the designs).
- **Combo offers:** products in the "Combo offers" category (no separate model).
- **Customer:** name, phone (unique), email, passwordHash. **OtpCode, RefreshToken, Address** (division, district, thana, full address, label, isDefault). **WishlistItem.**
- **Division / District / Thana:** Bangladesh location data, loaded as seed data.
- **DeliveryZone:** name, covers, charge, time, active. **StoreSetting:** freeDeliveryOver, minimumOrder.
- **Cart / CartItem:** guest token or customer.
- **Coupon:** code, type (percent/fixed/free delivery), value, min order, usage limit, one per phone, start and end dates, scope.
- **Order:** orderNo `AR-xxxxx`, customer or guest contact, address snapshot, zone, subtotal, discount, delivery charge, total, payment method and status, order status, customer note. **OrderItem** (price snapshot), **OrderStatusHistory** (status, time, note, internal flag), **Payment** (provider, intent id, status, amount).
- **AdminUser / Role** (admin phases).

---

## 6. Phases

Status key: ⬜ not started · 🟨 in progress · ✅ verified

### Phase 0 — Foundation 🟨
**Goal:** both developers can run the stack locally, and the shared building blocks exist.

| ID | Type | Story | Acceptance criteria |
|---|---|---|---|
| P0-BE-01 | BE | Backend scaffold: TypeScript, Express, ESLint and Prettier, folder layout from §5.1 | `npm run dev` and `npm run build` work; strict TypeScript |
| P0-BE-02 | BE | Docker setup: `Dockerfile`, `docker-compose.yml` (API, MySQL 8, uploads volume, DB volume) | A fresh clone plus `cp .env.example .env` plus `docker compose up` runs the API on :4100 with migrations and sample data applied |
| P0-BE-03 | BE | Config and env validation, `.env.example` | The app refuses to start with a clear message if a required variable is missing |
| P0-BE-04 | BE | Prisma setup, first migration, seed runner | `npx prisma migrate deploy` and `npm run seed` can run repeatedly without errors or duplicates |
| P0-BE-05 | BE | Standard response format, error handler, Zod validation, 404 handler | Every error follows the shape in §5.2 |
| P0-BE-06 | BE | Security basics: CORS from env, helmet, rate limiting, request logging | Requests from origins not on the allowed list are rejected |
| P0-BE-07 | BE | Swagger at `/api/docs`, plus `GET /api/v1/health` | The docs page loads; health reports DB status |
| P0-BE-08 | BE | Upload module (§5.4): storage service, static serving of `/uploads` | Test upload works; the size and type limits are enforced |
| P0-BE-09 | BE | README: how to run locally, env reference, how to reset the DB | The frontend developer can run it from the README alone |
| P0-FE-01 | FE | Next.js scaffold (App Router, TypeScript), lint, env for API URL | Builds on Vercel |
| P0-FE-02 | FE | Design tokens from the PDF: colours, fonts, spacing, radius, shadows | Tokens match the PDF; no hard-coded colours |
| P0-FE-03 | FE | UI kit components (§4.3): Button, Badge, FormField, QuantityStepper, Feedback, Navigation | Match PDF pages 22–26 and 32–33 at all breakpoints |
| P0-FE-04 | FE | API client: base URL, error handling, cookie credentials | — |
| P0-FE-05 | FE | Store layout shell: StoreHeader and StoreFooter, desktop and mobile with the bottom tab bar (static data for now) | Matches PDF pages 29, 30 and 10 |
| P0-QA-01 | Task | **Phase 0 verification** (Samin) | The stack runs from a clean clone; UI kit matches the PDF |

### Phase 1 — Catalog & Home ⬜
**Goal:** visitors can browse the home page, categories, search and product details with realistic sample data.

Runs in four **sub-phases** (§3.1). In each, the BE stories are done first; then the FE stories connect to them while BE builds the next sub-phase.

| Sub-phase | BE (Jira) | then FE (Jira) |
|---|---|---|
| **1A Data and site shell** | P1-BE-01, 02, 03, 04, 09 (AM-21, 22, 23, 24, 29) | P1-FE-03a header/footer, P1-FE-06a CategoryTile (AM-33, AM-36) |
| **1B Home page** | P1-BE-08 (AM-28) | P1-FE-06b ProductCard, P1-FE-01, P1-FE-02 (AM-77, AM-31, AM-32) |
| **1C Category and search** | P1-BE-05, 06 (AM-25, AM-26) | P1-FE-04, P1-FE-03b header search (AM-34, AM-76) |
| **1D Product detail and SEO** | P1-BE-07, 10 (AM-27, AM-30) | P1-FE-05, P1-FE-07 (AM-35, AM-37) |
| **Verification** | | P1-QA-01 (AM-38), once at the end of the phase |

1A builds the whole catalog and content database and the sample data, because every later endpoint reads from it. The product summary shape (ProductCard) is fixed in 1B and reused unchanged in 1C and 1D.

#### 1A — Data and site shell
| ID | Type | Story | Acceptance criteria |
|---|---|---|---|
| P1-BE-01 | BE | Prisma models: Category, Product, ProductVariant, ProductImage, Brand/Tag, Review | Migration applied |
| P1-BE-02 | BE | Content models: HeroSlide, HomeSection, AnnouncementBar, StoreInfo, FlashSale | Migration applied |
| P1-BE-03 | BE | Sample data (built in AM-23): 13 categories (the home-page ones plus Spices › Ground / Whole / Mixed spices), 34 products with variants, images and ~1,000 reviews (spice products use the PDF's names, prices, SKUs and stock), 3 hero slides (one scheduled), a running flash sale, store info, announcement, home section settings (promo tiles, trust strip, 12 category tiles, brand banner) and 3 testimonials. Product photos come from the PDF; other products have labelled placeholders. Never loaded in production | Home and category pages look like the PDF using only sample data |
| P1-BE-04 | BE | `GET /categories` (tree in menu order; productCount = published products incl. sub-categories; imageUrl or icon; showInMenu) and `GET /categories/:slug` (children, parent, breadcrumb). Built in AM-24 | Sorted by sortOrder; includes counts |
| P1-BE-09 | BE | `GET /store-info`: tagline, hotline, WhatsApp (+ ready wa.me link), email, address, social links, footer link columns, product-page delivery box, **and the announcement bar** (needed by the header on every page). Built in AM-29 | — |
| P1-FE-03a | FE | Header and footer with live data: mega menu "All categories", category nav (from `GET /categories`), store info in header and footer (from `GET /store-info`) | Matches PDF 01 / 10; nothing hard-coded |
| P1-FE-06a | FE | CategoryTile with live data (PDF 28) | Matches PDF 28 and the PDF 01 categories grid |

#### 1B — Home page
| ID | Type | Story | Acceptance criteria |
|---|---|---|---|
| P1-BE-08 | BE | `GET /home` (built in AM-28): the enabled sections in the admin's order, each with its content: hero (live slides + promo tiles), trust strip, category tiles, running flash sale (endsAt, sale vs regular price, sold %), best sellers, brand banner, combos, just for you (page 1 + hasMore) and testimonials; `serverTime` for the countdown. `GET /home/just-for-you?page=` for "load more". The announcement bar is in `GET /store-info` | Section order and on/off come from the DB |
| P1-FE-06b | FE | ProductCard with live data (PDF 27); the same component everywhere | Matches PDF 27 |
| P1-FE-01 | FE | Home page, desktop (PDF 01): hero slider and promo tiles, trust strip, categories grid, flash sale with countdown, best sellers, brand banner, combo offers, just for you with "load more", testimonials | Pixel-close to the PDF |
| P1-FE-02 | FE | Home page, mobile (PDF 10) and tablet | Pixel-close to PDF 10 |

#### 1C — Category and search
| ID | Type | Story | Acceptance criteria |
|---|---|---|---|
| P1-BE-05 | BE | `GET /products` (built in AM-25): category page, `/offers` and search in one endpoint. Filters: `category` (with sub-categories), `subcategory` checkboxes, `minPrice`/`maxPrice` (Taka), `weight` (grams), `inStock`, `onOffer`, `minRating`; sort `popular` (default), `newest`, `price_asc`, `price_desc`; `page`/`limit` (12, max 48). `meta.facets`: options with counts and price slider limits. Cards use ProductSummary; a weight/price/stock/offer filter shows the matching variant | Matches the filters on PDF page 02 |
| P1-BE-06 | BE | Search (built in AM-26): `GET /products?q=` (with `category` from the header dropdown): every word must partly match the Bangla or English name, a SKU or a tag; case-insensitive; `%`/`_` matched literally; default sort `relevance` (whole name, SKU, name start, contains, then popularity) | Partial matches work |
| P1-FE-04 | FE | Category and search page (PDF 02): breadcrumb, filter sidebar or mobile drawer, active filter chips, sorting, pagination; filters kept in the URL | Shareable URLs; SEO meta tags |
| P1-FE-03b | FE | Header search: category dropdown and search box, linked to the search page (`GET /products?q=&category=`) | Query and category kept in the URL |

#### 1D — Product detail and SEO
| ID | Type | Story | Acceptance criteria |
|---|---|---|---|
| P1-BE-07 | BE | `GET /products/:slug`: variants, images, badges, rating summary (average and 5→1 breakdown), reviews (paged), related products, delivery info | Matches PDF page 03 |
| P1-BE-10 | BE | `GET /seo/sitemap`: published product and category slugs with updatedAt | Feeds the Next.js sitemap |
| P1-FE-05 | FE | Product detail (PDF 03): gallery, weight chips change price and stock, quantity, add to cart and buy now (wired up in P3), WhatsApp order link, delivery info box, tabs (description, usage & storage, reviews), rating summary, related products | JSON-LD Product schema |
| P1-FE-07 | FE | SEO: per-page metadata, Open Graph tags, `sitemap.xml`, `robots.txt`, canonical URLs | Lighthouse SEO score of 95 or higher |

#### Verification
| ID | Type | Story | Acceptance criteria |
|---|---|---|---|
| P1-QA-01 | Task | **Phase 1 verification** (Samin) | All pages match the PDF at 390, 768, 1024 and 1440 |

### Phase 2 — Customer accounts ⬜
**Goal:** customers can register and log in, and manage their profile, addresses and wishlist.

| ID | Type | Story | Acceptance criteria |
|---|---|---|---|
| P2-BE-01 | BE | Models: Customer, OtpCode, RefreshToken, Address, WishlistItem; Bangladesh division/district/thana seed data | — |
| P2-BE-02 | BE | SMS service interface plus **mock provider**, which prints the OTP to the log | A real provider can be added later without changing callers |
| P2-BE-03 | BE | Phone OTP login and register: `POST /auth/otp/request` and `/auth/otp/verify` (6 digits, 5-minute expiry, 60-second resend timer, attempt limits) | Matches PDF 08 |
| P2-BE-04 | BE | Email and password register and login, password hashing, forgot and reset password (link printed to the log in development) | — |
| P2-BE-05 | BE | Sessions: access and refresh JWTs in httpOnly cookies, `/auth/refresh`, `/auth/logout`, `GET /me` | Works across the Vercel and API domains |
| P2-BE-06 | BE | Profile: `GET/PATCH /me` | — |
| P2-BE-07 | BE | Address book: CRUD and set default; location lists `GET /locations/divisions`, `/districts?division=`, `/thanas?district=` | Matches PDF 09 "Saved addresses" |
| P2-BE-08 | BE | Wishlist: add, remove and list; `inWishlist` flag on product responses for logged-in users | — |
| P2-BE-09 | BE | Write a review: `POST /products/:slug/reviews`, logged-in customers only, one per product | — |
| P2-FE-01 | FE | Sign in / Register page (PDF 08): Login and Register tabs, phone + OTP boxes with resend timer, email/password option. The Google button is hidden until Google login is built | — |
| P2-FE-02 | FE | Account layout (PDF 09): profile card and menu (dashboard, orders, address book, wishlist, profile, logout); responsive | — |
| P2-FE-03 | FE | Address book, wishlist and profile pages, using the PDF 09 card style | Undesigned sub-pages reuse PDF 09 components only |
| P2-FE-04 | FE | Header state: logged-in name, wishlist count; review form on product detail | — |
| P2-QA-01 | Task | **Phase 2 verification** (Samin) | — |

### Phase 3 — Cart & Checkout ⬜
**Goal:** guests and customers can place orders with COD or Stripe (test).

| ID | Type | Story | Acceptance criteria |
|---|---|---|---|
| P3-BE-01 | BE | Models: Cart, CartItem, DeliveryZone, StoreSetting, Coupon, Order, OrderItem, OrderStatusHistory, Payment; sample delivery zones (Inside Dhaka ৳60/24h, Dhaka suburbs ৳100/1–2 days, Outside Dhaka ৳120/2–3 days), free delivery over ৳1000, minimum order ৳200; sample coupons | Values from PDF 21 |
| P3-BE-02 | BE | Cart API: guest cart token (cookie), add, update quantity, remove, clear; merged into the account on login; stock checks | — |
| P3-BE-03 | BE | Price calculation service: subtotal, coupon discount, delivery charge for the chosen zone, free-delivery progress ("৳X more for free delivery"), minimum-order check | One service used by cart, checkout and order |
| P3-BE-04 | BE | Coupon apply and remove: validity dates, min order, usage limit, one use per phone, product or category scope; clear error messages | Matches PDF 05 and 32 errors |
| P3-BE-05 | BE | `POST /checkout`: guest-friendly (name, phone, division/district/thana, address, optional email), delivery zone, payment method, note, terms accepted. Prices re-checked on the server; order `AR-xxxxx` created; stock deducted in a transaction; first status history entry | Overselling is impossible |
| P3-BE-06 | BE | COD flow: order created as Pending, payment Unpaid | — |
| P3-BE-07 | BE | Stripe (test): create a PaymentIntent for the order; webhook `/payments/stripe/webhook` with signature check marks the order Paid; payment failure and abandonment handled (stock released after a timeout) | Works with the Stripe CLI locally |
| P3-BE-08 | BE | `GET /checkout/options`: active zones, enabled payment methods, settings | Methods can be switched on and off in the DB (admin UI later) |
| P3-FE-01 | FE | Cart drawer (PDF 31) and added-to-cart toast (PDF 32) | — |
| P3-FE-02 | FE | Cart page (PDF 04): stepper, items table, quantity steppers, order summary, free-delivery bar, coupon box, "you may also like" | Mobile layout stacks |
| P3-FE-03 | FE | Checkout page (PDF 05): login hint, delivery info form with location dropdowns, delivery zone cards, payment cards (COD and Card active; bKash and Nagad hidden or "coming soon"), order note, summary with coupon, terms checkbox | Matches PDF 05 |
| P3-FE-04 | FE | Stripe Elements card payment flow, with success and failure states | Test cards work |
| P3-QA-01 | Task | **Phase 3 verification** (Samin) | COD and Stripe test orders end to end |

### Phase 4 — Confirmation, Tracking & Order history ⬜
**Goal:** customers see confirmations, can track orders, and see their order history.

| ID | Type | Story | Acceptance criteria |
|---|---|---|---|
| P4-BE-01 | BE | `GET /orders/:orderNo/confirmation`: limited to the session or a token issued at checkout | Nobody else can open someone's order |
| P4-BE-02 | BE | Public tracking `POST /orders/track` (orderNo and phone): status, timeline with times, courier name and tracking code, items, total and payment info | Matches PDF 07 |
| P4-BE-03 | BE | My orders: `GET /me/orders` (filter all, ongoing, completed, cancelled; paged), `GET /me/orders/:orderNo`, `POST /me/orders/:orderNo/reorder` (adds available items to the cart) | Matches PDF 09 |
| P4-BE-04 | BE | Account stats: total orders, ongoing orders, total savings | PDF 09 KPI cards |
| P4-BE-05 | BE | Printable invoice: `GET /orders/:orderNo/invoice` (HTML or PDF) | — |
| P4-BE-06 | BE | Development-only order-status endpoint (disabled in production) to move orders through the statuses until admin exists | — |
| P4-FE-01 | FE | Order confirmation page (PDF 06): success mark, order number, payment and delivery-date chips, items, address, "what happens next" timeline, track, continue shopping and invoice buttons | — |
| P4-FE-02 | FE | Track order page (PDF 07): lookup form, timeline, items, help box with call and WhatsApp | — |
| P4-FE-03 | FE | My orders (PDF 09): KPI cards, filter tabs, table with status pills, details and re-order buttons; order detail view | — |
| P4-QA-01 | Task | **Phase 4 verification**: full storefront sign-off (Samin) | All storefront pages (PDF 01–10) match the PDF at all breakpoints |

### Admin phases (outline — detailed before they start)
| Phase | Scope (PDF pages) |
|---|---|
| **Phase 5 — Admin foundation** | Admin login with email and password plus SMS two-step code (11), roles and permissions, admin layout and sidebar, global search, notifications bell |
| **Phase 6 — Catalog management** | Products list with filters, import/export and publish toggle (15); add/edit product with variants, images, SEO and badges (16); categories with drag-to-reorder and menu toggle (17) |
| **Phase 7 — Order management** | Orders list with KPIs, tabs, filters, bulk confirm, print and cancel, CSV export (13); order detail with status update and SMS, timeline and internal notes, customer card, courier consignment with COD amount (14); manual order |
| **Phase 8 — Customers, coupons & content** | Customers with KPIs, segments, SMS and export (18); coupons & offers (19); banners & content: hero slides, homepage sections, announcement bar (20) |
| **Phase 9 — Dashboard & settings** | Dashboard KPIs, sales chart, orders by status, top products, low stock (12); settings: delivery zones, thresholds, payment methods (21) |
| **Phase 10 — Go-live hardening** | Production Docker on Ubuntu, HTTPS reverse proxy, DB backups, Stripe live or local gateway decision, real SMS provider, monitoring |

---

## 7. Decisions log
| Date | Decision |
|---|---|
| 2026-12-13 | Separate repos: `ar-mart-backend`, `ar-mart-frontend`. Samin handles git and GitHub by hand. |
| 2026-12-13 | Storefront first (Phases 0–4), then admin. Each phase: BE → Jira update → FE → verification. |
| 2026-12-13 | Payments for now: **COD and Stripe (test)**. bKash, Nagad and Rocket later. |
| 2026-12-13 | Images stored on the backend disk (`UPLOAD_DIR`, `MAX_UPLOAD_MB=10`, `PUBLIC_URL`). |
| 2026-12-13 | English UI first; Bangla and English names stored in the DB from the start. |
| 2026-12-13 | **The frontend must match the client PDF exactly and be fully responsive** (client requirement). |
| 2026-12-13 | Database times are stored in **UTC** (MySQL runs at +00:00); convert to Asia/Dhaka only for display. |
| 2026-12-13 | Docker: a one-off `migrate` service applies Prisma migrations (and sample data when `SEED_ON_START=true`) before the API starts. The API image has no Prisma CLI. |
| 2026-12-13 | From Phase 1, phases run in **sub-phases**: BE finishes a sub-phase, then FE connects to it while BE builds the next; verification once per phase. P1-FE-03 and P1-FE-06 split into a/b (AM-76, AM-77). |
| 2026-12-13 | **Offer zone is not a category**: it is a link to `/offers` (products with a compare-at price). The 12 home category tiles are a list in the CATEGORIES section settings (category slugs, or a link tile for Offer zone); Ground spices is a sub-category of Spices that also has its own tile. Category product counts include sub-categories. |
| 2026-12-14 | **Product list:** one `GET /products` serves the category page, `/offers` (`onOffer=true`) and search. A product's "price" for filtering and sorting is the price of the variant the card shows: the default variant, or the first variant that passes the weight/price/stock/offer filters. Filter counts are computed in memory over the category/search scope (exact counts, fine for a few thousand products; move to a search index beyond that). No brand filter and no search suggestions: neither is in the design. |
| 2026-12-13 | Defaults (change if needed): SMS mocked until go-live; Google login later; undesigned pages (Reports, Inventory, footer content pages) out of scope for now. |

## 8. Open questions
1. Domain name, and the public HTTPS address for the API on the Ubuntu server.
2. Jira user for the frontend developer, for assigning FE stories.
3. SMS provider for production OTPs and order SMS.
4. Courier partner (Steadfast, Pathao or RedX) for Phase 7 consignments.
5. Customer segment rules (VIP, "returned twice") and the low-stock threshold, for the admin phases.
6. Whether prices ever have fractions (poisha), or whole Taka only.
