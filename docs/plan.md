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

Labels: `BE`, `FE`, `QA` and `phase-N`. QA tasks are assigned to Samin; FE stories are unassigned until the frontend developer joins Jira.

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
    app.ts  server.ts
  uploads/           (Docker volume)
  docker-compose.yml  Dockerfile  .env.example
```

### 5.2 API conventions
- Base path `/api/v1`. Public routes: `/api/v1/...`. Customer routes need a customer session. Admin routes: `/api/v1/admin/...`, behind admin auth.
- Every response has the same shape: `{ success, data, meta? }` or `{ success: false, error: { code, message, details? } }`.
- Pagination: `?page=&limit=`, with `meta: { page, limit, total, totalPages }`.
- Money is stored as an integer in **poisha** (1/100 Taka), or in whole Taka if the client confirms there are no fractions. It is sent to the frontend as a number with the currency `BDT`.
- Every new endpoint is documented in Swagger in the same story that adds it.

### 5.3 Environment variables (`.env.example`)
```
NODE_ENV=development
PORT=4100
DATABASE_URL=mysql://armart:armart@db:3306/armart
JWT_ACCESS_SECRET=
JWT_REFRESH_SECRET=
CORS_ORIGINS=http://localhost:3000
UPLOAD_DIR=uploads                 # files are written to ./uploads on the server
MAX_UPLOAD_MB=10
PUBLIC_URL=http://localhost:4100   # base for file links; on the server use the public HTTPS API address
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
SMS_PROVIDER=mock                  # mock = OTP printed to the log
```

### 5.4 Image uploads
- Files are saved under `UPLOAD_DIR`, organised by type and date (e.g. `uploads/products/2026/12/<uuid>.webp`), with random file names.
- Maximum size is `MAX_UPLOAD_MB`. Only JPG, PNG and WebP are accepted; the type is checked from the file's content, not only its extension.
- Files are served as static files at `{PUBLIC_URL}/uploads/...` with long cache headers. The API returns full URLs.
- In Docker, `uploads/` is a **named volume**, so files survive restarts and redeploys.
- The frontend adds the API host to the image settings (`next.config` `images.remotePatterns`).

### 5.5 Main data model (Prisma, grows by phase)
- **Category:** nameBn, nameEn, slug, parentId, icon/image, sortOrder, showInMenu.
- **Product:** nameBn, nameEn, slug, description, usage & storage, brand, tags, badges (new, bestSeller, hotDeal, pureNatural), status (draft/published), showOnHomepage, allowPreorder, metaTitle, metaDescription.
- **ProductVariant:** weight label, SKU, price, compareAtPrice, costPrice, stock, lowStockThreshold.
- **ProductImage:** url, sortOrder.
- **Review:** rating, text, customer, status.
- **HeroSlide, HomeSection** (key, enabled, sortOrder), **AnnouncementBar, StoreInfo** (hotline, WhatsApp, email, social links, address).
- **FlashSale:** start, end and product prices. **Combo:** a product flagged as combo.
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

### Phase 0 — Foundation ⬜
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

| ID | Type | Story | Acceptance criteria |
|---|---|---|---|
| P1-BE-01 | BE | Prisma models: Category, Product, ProductVariant, ProductImage, Brand/Tag, Review | Migration applied |
| P1-BE-02 | BE | Content models: HeroSlide, HomeSection, AnnouncementBar, StoreInfo, FlashSale | Migration applied |
| P1-BE-03 | BE | Sample data: the 12 home-page categories from PDF 01 (Spices, Ground spices, Rice & lentils, Oil & ghee, Honey, Dates, Nuts & seeds, Pickles, Tea & drinks, Combo offers, Organic, Offer zone) with the sub-categories from PDF 17 (Spices › Ground spices / Whole spices); about 30 products with variants, images, reviews, 3 hero slides, flash sale, store info | Home and category pages look like the PDF using only sample data |
| P1-BE-04 | BE | `GET /categories` (tree, menu order, product counts) and `GET /categories/:slug` | Sorted by sortOrder; includes counts |
| P1-BE-05 | BE | `GET /products`: filters for category (including child categories), price range, weight, in stock, on offer, min rating; sort by popularity, newest, price ascending and descending; pagination | Matches the filters on PDF page 02 |
| P1-BE-06 | BE | Search: `GET /products?q=`, matching Bangla and English names, SKU and tags, optionally limited to one category (header category dropdown) | Partial matches work |
| P1-BE-07 | BE | `GET /products/:slug`: variants, images, badges, rating summary (average and 5→1 breakdown), reviews (paged), related products, delivery info | Matches PDF page 03 |
| P1-BE-08 | BE | `GET /home`: announcement bar, hero slides (active and scheduled), enabled sections in order, trust strip, category tiles, flash sale with end time, best sellers, combos, "just for you" (paged), testimonials | Section order and on/off come from the DB |
| P1-BE-09 | BE | `GET /store-info`: hotline, WhatsApp, email, social links, footer links, delivery promise | — |
| P1-BE-10 | BE | `GET /seo/sitemap`: published product and category slugs with updatedAt | Feeds the Next.js sitemap |
| P1-FE-01 | FE | Home page, desktop (PDF 01): hero slider and promo tiles, trust strip, categories grid, flash sale with countdown, best sellers, brand banner, combo offers, just for you with "load more", testimonials | Pixel-close to the PDF |
| P1-FE-02 | FE | Home page, mobile (PDF 10) and tablet | Pixel-close to PDF 10 |
| P1-FE-03 | FE | Header with live data: mega menu "All categories", category nav, search with category dropdown | — |
| P1-FE-04 | FE | Category and search page (PDF 02): breadcrumb, filter sidebar or mobile drawer, active filter chips, sorting, pagination; filters kept in the URL | Shareable URLs; SEO meta tags |
| P1-FE-05 | FE | Product detail (PDF 03): gallery, weight chips change price and stock, quantity, add to cart and buy now (wired up in P3), WhatsApp order link, delivery info box, tabs (description, usage & storage, reviews), rating summary, related products | JSON-LD Product schema |
| P1-FE-06 | FE | ProductCard and CategoryTile with live data (PDF 27, 28) | — |
| P1-FE-07 | FE | SEO: per-page metadata, Open Graph tags, `sitemap.xml`, `robots.txt`, canonical URLs | Lighthouse SEO score of 95 or higher |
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
| 2026-12-13 | Defaults (change if needed): SMS mocked until go-live; Google login later; undesigned pages (Reports, Inventory, footer content pages) out of scope for now. |

## 8. Open questions
1. Domain name, and the public HTTPS address for the API on the Ubuntu server.
2. Jira user for the frontend developer, for assigning FE stories.
3. SMS provider for production OTPs and order SMS.
4. Courier partner (Steadfast, Pathao or RedX) for Phase 7 consignments.
5. Customer segment rules (VIP, "returned twice") and the low-stock threshold, for the admin phases.
6. Whether prices ever have fractions (poisha), or whole Taka only.
