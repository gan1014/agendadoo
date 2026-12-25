# AGENDADO — Digital Growth & Automation Studio

A complete, production-ready Next.js website for AGENDADO: sculpted dark-mode
design, four service pages, interactive demonstrations, scope-based pricing,
and a secure project-enquiry pipeline.

> **Design authority:** the five supplied design references and the official
> AGENDADO colour system (Electric Acid Lime `#DCFE50`, Deep Obsidian
> `#1A1A1A`, Secondary Charcoal `#232323`, Pale Lime White `#FBFEEB`,
> Deep Wine Burgundy `#4A172C`). Typography: **Manrope** (body) +
> **Space Grotesk** (display), self-hosted via `next/font`.

---

## Quick start

Requires **Node.js 18.18+** (Node 20 or 22 recommended).

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

Other scripts:

| Command             | Purpose                          |
| ------------------- | -------------------------------- |
| `npm run dev`       | Development server               |
| `npm run build`     | Production build                 |
| `npm start`         | Serve the production build       |
| `npm run lint`      | ESLint                           |
| `npm run typecheck` | TypeScript type-check (`tsc`)    |

---

## Routes

```
/                                        Homepage
/services                                All four services
/services/website-development            Service detail
/services/ai-business-automation         Service detail
/services/social-media-management        Service detail
/services/digital-marketing              Service detail
/work                                    Portfolio
/work/[slug]                             Case study (from Supabase)
/about                                   About
/process                                 Process
/pricing                                 Pricing / estimates
/contact                                 Enquiry form (?service= preselects)
/privacy-policy                          Privacy policy
/api/leads                               Enquiry API (POST)
/sitemap.xml                             Sitemap (when NEXT_PUBLIC_SITE_URL set)
/robots.txt                              Robots (when NEXT_PUBLIC_SITE_URL set)
```

---

## Configuration (`.env.local`)

Copy `.env.example` to `.env.local` and fill in what you have.
**The site runs fully without any credentials** — see "Enquiry storage modes".

| Variable                       | Purpose                                              |
| ------------------------------ | ---------------------------------------------------- |
| `NEXT_PUBLIC_SITE_URL`         | Official origin, no trailing slash (enables SEO)     |
| `NEXT_PUBLIC_WHATSAPP_NUMBER`   | Digits + country code, e.g. `919876543210`. **Leave empty → all WhatsApp buttons stay hidden; fill it in → every CTA lights up with a service-specific prefilled message.** |
| `NEXT_PUBLIC_CONTACT_EMAIL`     | Public contact email shown on `/contact`             |
| `SUPABASE_URL`                 | Supabase project URL                                 |
| `SUPABASE_SERVICE_ROLE_KEY`    | Server-only service-role key (never exposed to client) |
| `RATE_LIMIT_SECRET`            | `openssl rand -hex 32`                               |
| `RESEND_API_KEY`               | Optional Resend key for lead notification emails     |
| `RESEND_FROM`                  | Verified sender address                              |
| `LEAD_NOTIFICATION_EMAIL`      | Destination inbox for new enquiries                  |
| `LEADS_LOCAL_FALLBACK`         | `"true"` = demo mode (see below)                     |

---

## Enquiry storage modes

The API only reports success **after the enquiry is really stored**.

1. **Local demo mode** (`LEADS_LOCAL_FALLBACK=true`, Supabase empty)
   — enquiries are validated (Zod, server-side), rate-limited
   (5 / 15 min / fingerprint, in-memory) and appended to
   `.data/leads.json` in the project root. Open that file to read leads.
   This is what ships enabled so the form works out of the box.

2. **Supabase mode** (all three Supabase variables set)
   — same validation, plus persistent rate limiting through the
   `allow_lead_request` RPC, storage in the `leads` table, and optional
   Resend email notifications.

### Enabling Supabase for production

1. Create a Supabase project.
2. Run `supabase/migrations/001_agendado.sql` in the SQL Editor
   (creates `leads`, `projects`, `lead_rate_limits`, RLS policies and the
   rate-limit RPC).
3. Fill `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RATE_LIMIT_SECRET`.
4. Set `LEADS_LOCAL_FALLBACK=false` (or remove it).
5. Optionally configure Resend for notification emails.

### Enabling WhatsApp

Put your real number (country code + digits, no `+`) in
`NEXT_PUBLIC_WHATSAPP_NUMBER`. WhatsApp CTAs appear in the footer,
closing CTA, contact page, success panel and per-service headers —
each with its own prefilled message. No number = buttons hidden
(no fake numbers anywhere).

---

## Portfolio

`/work` shows clearly-labelled **studio demonstrations** until real
projects exist. To publish real work:

1. Drop cover images in `public/projects/` (e.g. `my-project.webp`).
2. Insert a row into `public.projects` (see the migration for the schema —
   `project_type` must be `Client project`, `Concept` or `Demonstration`;
   set `published = true`).

Case studies then appear on `/work` and `/work/[slug]`.

---

## Verification performed

| Check                       | Result                                     |
| --------------------------- | ------------------------------------------ |
| `tsc --noEmit`              | ✅ 0 errors                                |
| `eslint .`                  | ✅ 0 errors / 0 warnings                   |
| `npm run build`             | ✅ compiled, linted, typed, 8 static pages |
| All 15 routes               | ✅ 200 (404 for unknown paths)             |
| Valid enquiry POST          | ✅ 201 + stored in `.data/leads.json`      |
| Invalid payload             | ✅ 422 server-side Zod rejection           |
| Honeypot fill               | ✅ 422                                     |
| 6th request in window       | ✅ 429 rate-limited                        |
| Self-hosted fonts           | ✅ woff2 served from `/_next/static/media` |
| Reduced-motion support      | ✅ global CSS + framer-motion hooks        |

Responsive breakpoints to review visually: 360 / 390 / 430 / 768 / 1024 / 1440 px.

---

## Deploy (Vercel)

```bash
git init
git add .
git commit -m "Build AGENDADO website"
```

Push to GitHub → import in Vercel → set the environment variables above →
deploy → connect the domain → set `NEXT_PUBLIC_SITE_URL` to the live origin →
submit `sitemap.xml` to Google Search Console.

---

## Project structure

```
agendado/
├── public/projects/            Portfolio covers
├── src/
│   ├── app/
│   │   ├── layout.tsx          Fonts, metadata, header/footer frame
│   │   ├── page.tsx            Homepage
│   │   ├── globals.css         Full design system
│   │   ├── [...slug]/page.tsx  Services, work, about, process,
│   │   │                       pricing, contact, privacy, case studies
│   │   ├── api/leads/route.ts  Validated, rate-limited enquiry API
│   │   ├── icon.svg  sitemap.ts  robots.ts
│   │   ├── not-found.tsx  error.tsx
│   ├── components/             artwork, interactive, sections,
│   │                           portfolio, enquiry-form
│   ├── lib/                    site config, supabase, projects, zod schema
├── supabase/migrations/001_agendado.sql
├── .env.example  .env.local  eslint.config.mjs  postcss.config.mjs
```

---

## Notes

- `.env.local` and `.data/` are gitignored — never commit them.
- No fabricated testimonials, client logos, statistics or project claims.
- Privacy policy text should be reviewed against your actual business
  location and legal obligations before launch.
