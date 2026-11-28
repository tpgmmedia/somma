# SOMMA website

Public website and admin for the **Special Ops Ministry and Missions Academy**.

- **Public site:** Home, About, Programmes (Basic Ministry School, School of Apologetics), Events, Register, FAQ, Contact, Privacy
- **Payments:** registration fees through Flutterwave, verified on the server and by webhook
- **Admin (`/admin`):** dashboard, events (create, flyer upload, publish, copy link, attendees), registrations (payments, filters, CSV), messages inbox, programmes (fees, dates, open or close registration)

## Stack

| Part | Tool |
| --- | --- |
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS 4 + a hand-built design system (`src/app/site.css`) |
| Motion | GSAP 3.13 (ScrollTrigger, SplitText), Lenis smooth scroll, canvas topographic maps |
| Database | Neon (Postgres) via Prisma 6 |
| Admin sign-in | Built in: scrypt passwords, database sessions (no third party) |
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
docker run -d --name somma-pg-dev -e POSTGRES_USER=somma -e POSTGRES_PASSWORD=change-me -e POSTGRES_DB=somma -p 55432:5432 postgres:17-alpine
# DATABASE_URL and DIRECT_URL = postgresql://somma:change-me@localhost:55432/somma
```

### Admin sign-in (built in)

Staff accounts live in the `AdminUser` table in Neon. Nothing to sign up for.

1. Create the first admin from this folder: `npm run admin:create`. It asks for a name, email and password (typed hidden; only a scrypt hash is stored). Run it again with the same email to reset a forgotten password.
2. Sign in at `/admin/login`.
3. Add more admins, remove them, or change your password under **Admin > Team**.

Sessions last 14 days and are stored hashed in `AdminSession`; signing out or changing your password ends them. Five wrong passwords lock an account for 15 minutes.

### Payments: Flutterwave

1. In the Flutterwave dashboard open **Settings > API keys** and copy the secret key into `.env.local` as `FLW_SECRET_KEY` (test key first: `FLWSECK_TEST-...`).
2. Under **Settings > Webhooks** set the URL to `https://<your-domain>/api/flutterwave/webhook`, choose any long random **secret hash**, and put the same value in `FLW_SECRET_HASH`.
3. Set each programme's fee in `/admin/programmes` and each event's fee in its editor. A fee of 0 means no payment step.

Without `FLW_SECRET_KEY`, registrations are still saved and marked Unpaid, and the page tells people the team will contact them about payment.

### Email: InboxMail

The site sends email through [InboxMail](https://developers.useinbox.email) (`src/lib/mailer.ts`).

1. In InboxMail open **Developer**, switch to **Production** (a Sandbox key captures mail and never delivers it) and create an API key.
2. In the site admin open **Settings > Email**, paste the key, enter the sending address (an alias that exists in your InboxMail domain, e.g. `admissions@specialopsacademy.org`), save, then **Send me a test email**.

What gets sent:

- **Registration emails** (Admin > Emails > Registration emails): each programme has its own welcome email; one more covers events. Free registrations get it straight away; paid ones when Flutterwave confirms the payment. Each person gets it once. The School of Apologetics text is the one SOMMA supplied.
- **Bulk email** (Admin > Emails): choose a group (a programme's paid or registered people, or an event's attendees), write, send yourself a test, review, send. Everyone gets their own copy. If InboxMail refuses part-way (plan quota or rate limit), the send stops and **Send to the rest** finishes it later without repeating anyone.
- Every attempt is listed in the sending log. InboxMail's free plan allows 300 emails a month.

### Programmes

**Admin > Programmes > New programme** creates a programme with its own page at `/programmes/<web-address>` (shared design in `src/app/(site)/programmes/[slug]/page.tsx`), listed automatically on the home and Programmes pages, the menu, the footer, the sitemap and the registration form. **Show on website** hides a programme everywhere (its page returns 404 and registration is refused) without touching registrations. A programme nobody has registered for can be deleted. The three original programmes keep their hand-built pages (`BUILT_IN_PROGRAMMES` in `src/lib/content.ts`), so the page text and image fields only apply to new ones.

### Extra form questions

Add questions without code: **Admin > Programmes** (each programme's registration form), **Admin > Events > an event** (its registration form) and **Admin > Messages > Contact form questions**. Types: short answer, paragraph, email, phone, number, date, link, dropdown, multiple choice, checkboxes and tick-to-agree; each can be required. The site checks answers on the server, shows them under each registration, attendee or message, and adds a column per question to the CSV exports. Answers are stored with the question's wording at the time, so editing or removing a question later keeps old answers readable (`src/lib/form-fields.ts`).

### Events and flyer storage (Neon)

Event flyers upload to the Neon storage bucket `public-bucket` using the `AWS_*` values already in `.env.local` and are served from `/media/...`. In the admin: **Events > New event**, fill it in, upload the flyer, **Publish**, then **Copy link** to share it. Drafts can be checked with the **Preview** link before publishing.

## Security

- **Admin sign-in:** scrypt-hashed passwords; database sessions with `__Host-` httpOnly cookies (7 days); **two-step verification is required** for every admin (authenticator app codes, single use, plus 8 one-time recovery codes). Changing payment keys or the team needs your password again.
- **Brute force and spam:** rate limits in Neon per IP and per email for login and two-step codes, and per IP for registration, event sign-up, contact and payment retries. Identical answers whether or not an account or registration exists.
- **Browser protections:** strict Content-Security-Policy with a per-request nonce (`src/proxy.ts`), HSTS, frame blocking, COOP, a locked-down Permissions-Policy; admin pages are `no-store` and `noindex`.
- **Payments:** every Flutterwave transaction is re-verified server-side (amount, currency, reference that belongs to the registration); the webhook needs the secret hash; payment keys are encrypted at rest with `APP_SECRET` (AES-256-GCM).
- **Uploads:** flyers are accepted only if their bytes are a real JPG, PNG or WebP; `/media` serves only event flyer keys, with a sandbox CSP.
- **Dependencies:** `npm audit` is clean; patched `effect` and `deepmerge-ts` are pinned via `overrides`.

Lost phone? Another admin can't reset it for you; run `npm run admin:create` with your email to reset your password, which also clears two-step so you can set it up again.

## Deploy (Vercel)

1. Push this folder to a Git repository and import it in Vercel.
2. Add the environment variables from `.env.local` / `.env.example`: the Neon database URLs (`DATABASE_URL_POOLER` and the unpooled one, or `DATABASE_URL` and `DIRECT_URL`), the Neon storage `AWS_*` values, `FLW_SECRET_KEY`, `FLW_SECRET_HASH` and `NEXT_PUBLIC_SITE_URL`.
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
    auth.ts            built-in admin login (passwords, sessions)
    mailer.ts          InboxMail sending and the email layout
    notify.ts          registration confirmation emails
    email-templates.ts default email texts and placeholders
    audience.ts        who a bulk email goes to
    admin.ts           admin access checks
  proxy.ts             sends signed-out visitors of /admin to /admin/login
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
- **Email key.** Registration and bulk emails start once the InboxMail key is saved in Admin > Settings > Email.
