# SOMMA website

Public website and admin for the **Special Ops Ministry and Missions Academy**.

- **Public site:** Home, Basic Ministry School, School of Apologetics, Register
- **Admin (`/admin`):** dashboard, registrations (filter, change status, export CSV), programmes (open or close registration, edit details)

## Stack

| Part | Tool |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS 4 + a hand-built design system (`src/app/site.css`) |
| Motion | GSAP 3.13 (ScrollTrigger, SplitText), Lenis smooth scroll, canvas topographic maps |
| Database | Neon (Postgres) via Prisma 6 |
| Admin sign-in | Clerk 7 |
| Validation | Zod 4 |

## Run it locally

```bash
npm install
cp .env.example .env        # then fill in DATABASE_URL and DIRECT_URL
npm run setup               # creates the tables and adds the two programmes
npm run dev                 # http://localhost:3000
```

### Database: Neon

In the Neon console open your project, click **Connect**, and copy two connection strings into `.env`:

- `DATABASE_URL`: the **pooled** string (its host contains `-pooler`). The app uses this.
- `DIRECT_URL`: the **direct** string (same, without `-pooler`). Prisma uses this to create tables.

Then run `npm run setup` once. It never overwrites edits made in the admin, so it is safe to run again.

Tip: use a Neon **branch** (for example `dev`) for local work and the main branch for the live site.

For local development without Neon you can run Postgres in Docker:

```bash
docker run -d --name somma-pg-dev -e POSTGRES_USER=somma -e POSTGRES_PASSWORD=somma_local_dev -e POSTGRES_DB=somma -p 55432:5432 postgres:17-alpine
# DATABASE_URL and DIRECT_URL = postgresql://somma:somma_local_dev@localhost:55432/somma
```

### Admin sign-in: Clerk

- **Development:** leave the Clerk keys empty. Clerk runs in keyless mode and creates a temporary app; a "Claim application" prompt lets you attach it to your Clerk account.
- **Production:** create an app at [dashboard.clerk.com](https://dashboard.clerk.com), then set `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY`.
- **Who can open `/admin`:** set `ADMIN_EMAILS` to a comma-separated list of staff emails. While it is empty in development, any signed-in user gets in (a yellow banner says so). In production an empty list lets nobody in.

## Deploy (Vercel)

1. Push this folder to a Git repository and import it in Vercel.
2. Add the environment variables from `.env.example` (Neon pooled + direct URLs, Clerk production keys, `ADMIN_EMAILS`).
3. Vercel runs `npm run build`, which also generates the Prisma client.
4. Run `npm run setup` once against the production database (locally, with the production `DIRECT_URL` and `DATABASE_URL` in your shell).

## Where things live

```
src/
  app/
    (site)/            public pages (home, programmes, register)
    admin/             admin pages, server actions, CSV export
    actions/register.ts  registration form action (validation, duplicate check)
    site.css           the design system (tokens, components, motion states)
  components/
    site/              nav, footer, motion engine, topographic canvas, form
    admin/             admin UI pieces
  lib/
    content.ts         all copy from the website brief
    motion/topo.ts     the animated topographic map
    admin.ts           who may use the admin
  proxy.ts             Clerk, only on /admin and sign-in routes
prisma/
  schema.prisma        Programme and Registration tables
  seed.ts              adds the two programmes
```

## Motion

All animation lives in `src/components/site/motion-engine.tsx` and is driven by data attributes in the page markup (`data-lines`, `data-scrub`, `data-hpan`, and so on), so pages stay server-rendered. Every effect is turned off for visitors who ask their device for reduced motion.

| Effect | Where | Inspired by |
| --- | --- | --- |
| Intro loader and amber page-transition curtain | every page | Awwwards studio sites |
| Live topographic map with a Purpose → Ministry → Missions route; contours bend around the cursor | heroes, cards | survey maps, Lusion / Active Theory |
| Line-by-line headline reveals | headings | Apple, Obys |
| Words lighting up as you scroll, pinned | mandate, statements | Apple product pages, Linear |
| Two squads: the special operations panel takes over | home | scroll storytelling |
| 3D tilt + spotlight programme cards | home | Raycast, Apple |
| Scroll-speed marquee | home | studio sites |
| Stacking journey cards | Basic Ministry School | Basement, Malvah |
| Sideways module track while scrolling down | School of Apologetics | agency portfolios |
| Magnetic buttons | CTAs | Lusion, Dogstudio |

## Still needed from the academy

- **Logo.** The wordmark "SOMMA" is set in type for now (`src/components/site/nav.tsx`, `footer.tsx`).
- **Photos.** One marked photo slot on the home page ("How the academy trains"). Real photos of classes, prayer and worship will lift the site.
- **Contact details and social links** for the footer (`src/components/site/footer.tsx`).
- **Dates** for the School of Apologetics (editable in `/admin/programmes`).
- **Copy review.** Short lines for the training format cards (`TRAINING_FORMAT` in `src/lib/content.ts`) were written to fill the layout; everything else is from the brief.
- **Emails.** Registrations are saved and visible in the admin; automatic confirmation emails are not set up yet.
