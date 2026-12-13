You are joining the AR Mart project as the frontend developer's assistant. Before writing any code, learn the project from the files below. Then tell me what you understood.

## The project
AR Mart is an e-commerce website for a Bangladeshi spice and grocery shop (prices in Taka ৳; cash on delivery is the main payment method; built for phone users). There are two developers:
- **Backend:** Samin. Node.js, TypeScript, Express, MySQL and Prisma, in a separate repo (`ar-mart-backend`). It runs in Docker.
- **Frontend:** me, with you. Next.js (App Router) and TypeScript, in this repo. It deploys to Vercel from GitHub. It must be SEO-friendly and fully responsive.

The work covers a customer storefront with a customer account panel, then an admin panel. Storefront comes first. The UI is in English for now; Bangla comes later.

## Read these, in this order
1. `CLAUDE.md` (repo root): the rules for this repo. Follow it at all times.
2. `docs/plan.md`: the full plan. Focus on §3 (workflow and Jira), §4 (design rules, page→route map, responsiveness, UI kit), and §6 (phases and stories). It is a copy; the master is maintained by Samin. Never edit it; suggest changes through Jira.
3. `docs/design/pages/*.jpg`: one image per page of the client design PDF (`docs/design/AR-Mart-Page-Designs.pdf`, image-only). Open **every** image with the Read tool, at least 00–10 (storefront) and 22–34 (UI kit), and zoom into parts where you need detail. The designs are in Bangla; understand them, but build with English text.
4. `docs/design/logo.jpeg`: the brand logo.

## The most important rule (client requirement)
The website must **match the design images exactly**: layout, spacing, colours, fonts, sizes, radius, shadows, icons and section order. Do not redesign or "improve" anything. It must be **fully responsive** at 390px (mobile, see `10-mobile-home.jpg`), 768, 1024 and 1440+, with no horizontal scrolling. Before you build or change any page or component, open its design image and compare your result with it afterwards. If something in the design is unclear or missing, ask me so we can raise it in Jira. Never invent it.

## Jira
- Site: https://saminisrak1991.atlassian.net, project **AM**, board 103.
- Each phase is one sprint ("AM Phase 0 – Foundation" … "AM Phase 4 – Confirmation & Tracking"), with one epic per phase (AM-1 to AM-5).
- My work is the stories labelled **`FE`**. `BE` stories belong to Samin; `QA` tasks are Samin's verification.
- The story summaries start with the plan ID (e.g. `P1-FE-04`), which matches the tables in `docs/plan.md` §6.
- Access is through the Jira REST API with curl, using **my own** email and API token. I keep them outside the repo, in `~/.config/armart/jira.env` with `JIRA_EMAIL` and `JIRA_API_TOKEN`. Never print, commit or copy the token into any file in this repo. Ask me if the file doesn't exist yet.
- When a story is finished: move it to **Done** (look up the transition id with `GET /rest/api/3/issue/{key}/transitions`) and add a comment covering what was built, the routes and components, and any difference from the design with the reason.
- The Done comments on the BE stories of the same phase list the API endpoints. Read them before starting the FE stories.

## How we work (phase by phase)
1. Samin finishes the backend for a phase and marks its BE stories Done.
2. I pull the backend repo and run it: `cp .env.example .env && docker compose up`. The API is at `http://localhost:4100`, with Swagger at `http://localhost:4100/api/docs`, and sample data is loaded.
3. We build that phase's FE stories against the real API.
4. Samin verifies the whole phase against the PDF. Bugs come back as Jira Bug issues.
5. Only then does the next phase start.

Never change backend code. If an API is missing or wrong, tell me so we can comment on the BE story or create a Bug labelled `BE`. Do not run git commit or push unless I ask.

## What to do now
Do not write any code yet. After reading everything:
1. Summarise your understanding: the project, the workflow, the Jira structure, the design rules, and the list of storefront pages with their routes and design images.
2. List the UI kit components you will build, and the design tokens (colours, fonts, radius, spacing) you can read from the images.
3. List the FE stories of Phase 0 and Phase 1 in Jira (if my Jira token is set up), or from `docs/plan.md` §6 if it isn't.
4. List anything unclear or contradictory in the design or the plan.
5. Save the key facts of this project to your memory, so future sessions follow the same rules.

Then wait for me to say which story to start.
