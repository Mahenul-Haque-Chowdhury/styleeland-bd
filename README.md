# Stylee Land

Direct-order fashion storefront for Bangladesh with cash on delivery, plus an admin panel at `/management`.

- Site: https://styleeland.com
- Email: styleeland24@gmail.com
- Phone and WhatsApp: 01577184053
- Facebook: https://www.facebook.com/styleeLandbd
- Address: Majukhan, Pubail, Gazipur

## Stack

- Next.js 16 (App Router) with React 19 and TypeScript
- Tailwind CSS 4 (brand tokens in `app/globals.css`)
- Prisma 6 on Supabase Postgres
- Cloudflare R2 for product images (S3 API)
- Resend for order notification emails
- GA4, Meta Pixel and Meta Conversions API for tracking
- Recharts for the admin analytics dashboard
- Playwright for QA tests (`tests-qa/`)
- Hosted on Vercel

## Brand theme

| Token | Value |
| --- | --- |
| Primary (`--color-ink`) | `#2e1a47` |
| Accent (`--color-accent`) | `#ff0000` |
| Highlight (`--color-highlight`) | `#8044ee` |
| Background (`--color-paper`) | `#f7f5fa` |

## Setup

Requires Node.js 20 or newer.

```bash
npm install            # also runs prisma generate
cp .env.example .env   # then fill in the values
npx prisma db push     # create the schema in an empty database
npm run dev            # http://localhost:3000
```

Useful scripts:

```bash
npm run build
npm run lint
npx tsc --noEmit
npx playwright test
```

## Environment variables

All variables are listed with comments in `.env.example`.

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Supabase pooled connection (port 6543) |
| `DIRECT_URL` | Supabase direct connection (port 5432), used for migrations |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_URL` | Product image storage |
| `ADMIN_PASSWORD`, `ADMIN_SESSION_SECRET` | Admin panel login and session signing |
| `GA_MEASUREMENT_ID` | GA4 measurement ID (G-XXXXXXX), leave empty to disable |
| `META_PIXEL_ID` | Meta Pixel ID, leave empty to disable |
| `META_CAPI_ACCESS_TOKEN`, `META_TEST_EVENT_CODE` | Meta Conversions API (optional) |
| `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY`, `GA4_PROPERTY_ID`, `SEARCH_CONSOLE_SITE_URL` | Analytics dashboard data (optional) |
| `META_AD_ACCOUNT_ID`, `META_SYSTEM_USER_TOKEN` | Ad spend on the analytics dashboard (optional) |
| `RESEND_API_KEY`, `ORDER_NOTIFY_FROM`, `ORDER_NOTIFY_TO` | New order emails (optional) |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Fallback WhatsApp number when the admin setting is empty |

Tracking IDs are read only from the environment. Never hardcode them in source.

## Deploy (Vercel)

1. Import the GitHub repository into Vercel.
2. Add every variable from `.env.example` under Project Settings > Environment Variables.
3. Run `npx prisma db push` against the production database once (with `DIRECT_URL` set).
4. Deploy. The build runs `prisma generate` on install, then `next build`.
5. Add `styleeland.com` under Project Settings > Domains and point DNS at Vercel.
6. Log in at `/management`, then add products, hero slides and the WhatsApp number.

## Open placeholders

Search the codebase for `TODO(styleeland)` to find content still to be supplied (logo, icons, About and legal page text).
