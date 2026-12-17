# Stylee Land: project context and progress

_Last updated: 2026-12-17_

## The goal

Build the new **Stylee Land BD** website so it **replaces the old site at styleeland.com**.
The old site will be taken down once this upgrade is complete.

- This codebase started as a copy of **Menz Look** (`L:\menz-look`), a separate brand.
  Stylee Land must look and feel like its **own brand**, not a copy of Menz Look.
- Data from the old site is exported in `data/legacy/styleeland-export.json`.
  It is gitignored and holds 16 products, 24 categories, 149 images and 2 videos.
- GitHub: `Mahenul-Haque-Chowdhury/styleeland-bd`, branch `main`. Commit and push after each change.
- Menz Look: commit only, **do not push** unless asked.

## Brand

- Logo: round navy badge with silver ring, "Stylee Land BD, EST 2018" (`public/styleeland-badge.png`).
- Colours (taken from the logo): navy `#0c2747` / `#003869`, cobalt accent `#1d63c9`,
  silver `#aab4c3`, cool off-white background `#f4f6f9`.
- Fonts: **Fraunces** (serif headings, sentence case), **Manrope** (body),
  **Hind Siliguri** (Bangla, used in the admin).
- Style: rounded cards (about 18–20px), pill buttons, soft shadows, light paper grain.
- Admin: navy sidebar, labels in **English and Bangla** (Bangla shown smaller and lighter).

## Done

- [x] Storefront redesign: home page, header, footer, hero, product card, category rail, trust row
- [x] Badge logo in the header, footer, admin and login
- [x] Category mega menu (Men / Women / Kids / Home & Lifestyle), `Category.parent` field,
      22 categories seeded from the export with local images (`scripts/seed-categories.mjs`)
- [x] Admin redesign: grouped sidebar, top bar, new dashboard, bilingual labels
- [x] Steadfast courier page (send, track, balance). COD = unit price × qty + delivery fee.
      Shared `lib/confirmedPurchase.ts` sends Meta ConfirmedPurchase. Tested against a mock server.
- [x] The same courier feature added to Menz Look (commit `8639438`, not pushed)
- [x] Tracking IDs emptied in `.env.example` and the README (add them back at launch)
- [x] Type check and lint pass

## To do

### 1. Restyle the remaining pages (done 2026-12-17)
- [x] Shop, category pages, product page, cart, search, combo, track order, order confirmation
- [x] Add-to-cart picker modal, landing page (`/lp`) order form and variant picker, `SimplePage`

### 2. Content
- [x] Import the 16 products from the export, without images (`scripts/import-products.mjs`). New photos to be added in the admin
- [ ] Add hero banner slides
- [x] Real text for About, Privacy, Terms and Returns (Bangla + English) (adapted from Menz Look)
- [x] Footer categories read from the DB (departments + Combo + Shop all)
- [x] Admin Categories: choose a parent department when adding, move categories between departments
- [x] New order refs start with `SL-` (numbering continues after the old `ML-` refs)
- [ ] `og.jpg`, favicons and app icons made from the badge

### 3. Launch setup
- [x] Production database: Supabase project `styleeland` (hkptzrgtnfuhsokvryxy, Frankfurt). Tables pushed, RLS on for every table (no policies, the app connects as owner), 22 categories + 16 products seeded. Connection strings in `.env.production.local` (gitignored); add the same `DATABASE_URL` / `DIRECT_URL` to Vercel
- [ ] Vercel hosting (pick region fra1 to sit next to the database); strong `ADMIN_PASSWORD`
- Schema changes: after `npx prisma db push` locally, push to Supabase too (load `.env.production.local`, run `npx prisma db push --skip-generate`), then enable RLS on any new table
- [x] Cloudflare R2: bucket `styleeland`, public URL pub-511723710cf14cb5b0bedab57f62a396.r2.dev, keys in local `.env` (add the same to Vercel; switch to a custom domain at launch)
- [ ] Resend key for new-order emails
- [ ] Steadfast `STEADFAST_API_KEY` / `STEADFAST_SECRET_KEY`. Test one real order; confirm the
      base URL (`portal.packzy.com` vs `portal.steadfast.com.bd`) and header names
- [ ] Launch day: use the **same** Meta Pixel and GA4 IDs as the old site, so ad and analytics
      history carries over
- [ ] Point styleeland.com here and redirect old URLs (SEO and shared links)

### 4. Small gaps
- [ ] Admin Categories page: choose a parent group when adding a category
- [x] Track Order link in the desktop header

## Local development

- Database: Docker container `styleeland-db` (Postgres 17, port **54329**, password `styleeland`).
  After a restart: start Docker Desktop, then run `docker start styleeland-db`.
- `npm run dev`, then open http://localhost:3000. Admin: http://localhost:3000/management (local password `admin123`).
- After a schema change: `npx prisma db push`. Stop the dev server first, or the Prisma engine file stays locked on Windows.
