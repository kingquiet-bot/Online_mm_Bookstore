# မင်္ဂလာ စာအုပ်တိုက် — Myanmar Digital Bookstore (working demo)

A Burmese-first storefront for selling downloadable PDF books with **manual bank/wallet transfer verification**. Built from the supplied `CLAUDE.md` specification as a **self-contained, runnable demo** (option #2), with the same domain model and security behaviours the production build needs.

Everything runs locally with **zero external services**: SQLite (`node:sqlite`), local private file storage, and a file-based mail adapter. The Supabase/Railway production path is documented separately in [docs/PRODUCTION_MIGRATION.md](docs/PRODUCTION_MIGRATION.md).

**Bilingual:** the storefront and the whole customer journey switch between **မြန်မာ** and **English** via the `MY / EN` control in the header. Book titles, descriptions, contents, covers, payment account names and store copy are stored per language; a missing English value falls back to Burmese. The admin back office remains Burmese (it is the seller's internal tool) but lets you edit the English metadata.

---

## Quick start

Requirements: **Node 22.13+** (uses the built-in `node:sqlite`), npm, Python 3 with `pymupdf` (only needed to regenerate demo assets).

```powershell
cd bookstore
npm install

# 1. Generate demo covers, sample PDFs and a demo receipt into data/uploads
python scripts/make_assets.py

# 2. Create + seed the SQLite database
npm run seed

# 3. Run
npm run dev
# → http://localhost:3000
```

Production-mode check:

```powershell
npm run typecheck
npm run build
npm start
node scripts/smoke.mjs     # 45 HTTP assertions against the running server
```

### Demo credentials

| Role | Value |
| --- | --- |
| Admin URL | `/admin` |
| Admin email | `owner@bookstore.test` |
| Admin password | `bookstore-demo-2026` |
| Customer order (pending) | printed by `npm run seed`, also in `data/demo-orders.json` |
| Customer email for that order | `customer@example.com` |
| Approved demo order | printed by seed — use **အီးမေးလ် ပြန်ပို့မည်** in admin to issue a working link |

`npm run seed` regenerates order numbers, so always read `data/demo-orders.json` (or the seed output) for the current values. Demo emails are written to `data/mail/` and can be opened from the admin order screen.

> The password above is intentionally public **for the local demo only**. Change `ADMIN_PASSWORD` and `AUTH_SECRET` in `.env.local` before showing this to anyone, and never reuse them in production.

---

## What is implemented

| Spec area | Status in demo |
| --- | --- |
| Responsive Burmese storefront, multiple books | ✅ 6 seeded books, cover art, TOC, empty/error states |
| Bilingual storefront (Burmese + English) | ✅ cookie-based toggle; English book metadata, covers and account names |
| Book detail without exposing PDF | ✅ private `pdfs/` never routed publicly |
| Order + payment instructions + copy button | ✅ active methods, accessible copy feedback in Burmese |
| Receipt upload (JPEG/PNG/WebP ≤ 5 MB) | ✅ client + server validation by magic bytes |
| Mandatory email | ✅ enforced client and server side |
| Order confirmation with order number | ✅ no customer data leaked on the public confirmation |
| Order lookup (number + email, rate-limited) | ✅ generic mismatch, limited status, fresh token on `APPROVED` |
| Admin auth + allowlist, no sign-up | ✅ signed HttpOnly cookie, allowlist, login rate limit |
| Order queue, filters, receipt preview | ✅ status/date filters, 10-minute signed preview URL, zoom/lightbox |
| Approve / reject with audit | ✅ idempotent approval, customer-safe rejection reason |
| Approval email failure + retry | ✅ visible delivery status, retry rotates token and revokes prior link |
| Secure download links | ✅ 256-bit token, SHA-256 hash at rest, `#fragment` → `POST`, `no-store`, `no-referrer` |
| Books / PDFs / covers management | ✅ create, edit, publish, unpublish, archive, replace files |
| Payment methods management | ✅ create, edit, activate/deactivate, ordering |
| Settings: store copy, retention, notifications | ✅ including the “basic alert / order summary” option box |
| Audit log | ✅ approval, rejection, retries, book/payment/settings changes, receipt cleanup |
| Receipt retention + admin-only deletion | ✅ configurable days, skips `PENDING`, audited |
| Bot protection | ✅ optional Cloudflare Turnstile (enabled when keys are set) |
| Email-only admin alerts (Telegram later) | ✅ email active; Telegram toggle persisted but not wired |

### Deliberate demo boundaries

- **No real email delivery.** Messages are written to `data/mail/*.html`; the admin can open them. A failure can be simulated with `MAIL_FAIL_TEST=1` to exercise the retry/rotation flow.
- **No Supabase Auth / Postgres / object storage.** These sit behind `StorageAdapter` + the DB access layer, ready to swap.
- **Rate limits are SQLite-backed and per-host.** Production should use Redis/Upstash.
- **Single-process SQLite.** Fine for a demo; not for horizontal scaling.
- **No payment automation.** Manual verification is the product.
- **Admin UI is Burmese-only.** The public storefront and all customer flows are fully bilingual; translating the back office is a separate follow-up.
- **Emails are Burmese.** Order and approval emails use the Burmese templates in this demo; localising them is part of the production follow-up.

---

## How the important flow works

### 1. Order submission

```
Book page → /books/[slug]/order
  → server action validates fields + receipt magic bytes (≤5 MB)
  → rate limit: 5 submissions / 15 min / IP
  → receipt saved as receipts/<random>.jpg (private)
  → order row with snapshots: bookTitle, priceMmk, payment method
  → emails: order received (customer) + new order (admin)
  → redirect /orders/<orderNumber>
```

### 2. Approval and delivery

```
Admin → /admin/orders/[id]
  → approve (only from PENDING; repeat clicks are idempotent)
  → 256-bit token generated, SHA-256 hash stored, raw token kept only in memory
  → approval email with /download#token=<raw>
  → delivery row records SENT/FAILED
  → on failure, “အီးမေးလ် ပြန်ပို့မည်”:
       new token → hash replaced (old link revoked) → send again
```

### 3. Customer download

```
/download#token=...
  → client reads location.hash, immediately history.replaceState('/download')
  → POST /api/download { token }        (token never in request URL)
  → server hashes, matches current hash, checks APPROVED + expiry + cap
  → increments download_count, streams PDF with no-store / no-referrer
```

### 4. Order lookup

```
/check-order (order number + email)
  → per-IP limit (8 / 10 min) + per-order limit (20 / 10 min)
  → constant-time email compare; mismatch → identical generic response
  → PENDING / REJECTED → status + book title only, no credential
  → APPROVED → new token, hash replaced atomically, new link shown
```

---

## Project structure

```
bookstore/
├ db/schema.sql                  SQLite schema, indexes, constraints
├ data/                          runtime (gitignored): DB, uploads, mail
├ docs/PRODUCTION_MIGRATION.md   Railway + Supabase migration plan
├ scripts/
│   ├ make_assets.py             Burmese covers, sample PDFs, demo receipt
│   ├ seed.mjs                   reset + seed demo catalog and orders
│   ├ smoke.mjs                  45 HTTP checks (Burmese + English, admin, token rotation)
│   └ shot.mjs                   CDP screenshots / layout measurement
└ src/
    ├ app/
    │   ├ page.tsx               storefront
    │   ├ books/[slug]/          detail + order form
    │   ├ orders/[ordernumber]/  confirmation
    │   ├ check-order/           lookup
    │   ├ download/              fragment capture → POST
    │   ├ admin/                 login + (protected) back office
    │   ├ actions/               server actions (orders, lookup, admin)
    │   └ api/                   download, covers, signed receipt, mail preview
    ├ components/                shared + admin UI
    └ lib/
        ├ db.ts                  node:sqlite + row normalisation + transactions
        ├ orders.ts              order/approval/lookup/download service
        ├ auth.ts                signed cookie session + allowlist
        ├ tokens.ts              256-bit tokens, hashing, order numbers
        ├ storage.ts             StorageAdapter + local implementation
        ├ mailer.ts              MailAdapter + Burmese email templates
        ├ ratelimit.ts           SQLite fixed-window limiter
        └ settings.ts            editable store/retention/notification settings
```

### Data model

`books`, `payment_methods`, `orders`, `settings`, `audit_events`, `email_deliveries`, `rate_events`. Orders snapshot the book title, price and payment account so later catalog edits never rewrite history. See `db/schema.sql`.

---

## Customising the demo

| What you want to change | Where |
| --- | --- |
| Store name, tagline, intro | `/admin/settings` (DB-backed, no redeploy) |
| English store name / tagline / intro | `/admin/settings` → English storefront |
| Books, prices, covers, PDFs | `/admin/books` (upload replaces files; archive hides) |
| English title, description, contents, cover | `/admin/books/[id]` → English edition |
| Bank / wallet accounts | `/admin/payments` (never hard-coded) |
| English account holder name | `/admin/payments` → Account name (English) |
| Receipt retention | `/admin/settings` → `receipt_retention_days` |
| Admin alert detail level | `/admin/settings` → “basic alert / order summary” |
| Colours, type, spacing | `src/app/globals.css` — CSS variables at the top |
| Myanmar font | `--font-mm` stack; uses **Myanmar Text** / **Noto Sans Myanmar** / Padauk locally |
| Email copy | `src/lib/mailer.ts` (`orderReceivedEmail`, `approvalEmail`, …) |
| Seed catalog | `scripts/seed.mjs` + `scripts/make_assets.py` |
| Rate limits | `src/app/actions/*.ts` — `rateLimit(bucket, id, limit, windowMs)` |

Colour tokens: `--bg #F4F7F6`, `--ink #111827`, `--jade #0F766E`, `--line #E3E8E6`. Body line-height is `1.95` so stacked Burmese marks are not clipped; headings use `1.6–1.7`.

---

## Security behaviours worth reviewing

- **Tokens:** 32 random bytes (`base64url`), SHA-256 at rest, never logged, never in a query string. Only the current hash is kept; replacing it revokes every earlier link.
- **Fragment transport:** `/download#token=…` is read by JS, stripped with `replaceState`, then POSTed. The server never sees the token in a URL.
- **Private files:** PDFs and receipts live outside `public/`. Covers are served through a narrow, validated route. Receipts require both an admin session **and** a 10-minute HMAC signature.
- **Receipt validation:** size checked first, then magic bytes; extensions and browser MIME types are ignored. Storage keys are random; path traversal is rejected.
- **Admin:** every page and every action calls `requireAdmin()`; public sign-up does not exist; login is rate-limited; cookie is HttpOnly/SameSite=Lax/Secure in production.
- **Lookup:** requires the exact number + email pair; constant-time compare; identical generic error; rate-limited on both IP and order number.
- **Data minimisation:** confirmation page shows only order number/book/price; lookup shows only status/book title/safe next steps.
- **Audit:** records actor, action, entity and a short summary — never tokens, receipts or secrets.
- **No third-party scripts** on credential pages; no analytics at all in this build.

Verified by `node scripts/smoke.mjs`:

```
45/45 checks passed
```

including: unauthenticated `/admin` → 307, receipt 401 without session, private PDF 404, valid token → PDF, rotated-out token → 403, `GET /api/download` → 405, `/download` HTML contains no token.

---

## Quality coverage

- **Responsive:** verified at 390 px (true CDP viewport) and 1440 px; header collapses into full-width tabs; book grid 2→4 columns; no horizontal overflow (`scrollWidth === 390`).
- **States:** empty catalog, empty order queue, empty payment methods, loading, error boundary, 404, upload preview, disabled/pending buttons, copy success/failure, delivery failure, expired/revoked link.
- **Forms:** labels, required markers, inline Burmese errors, `aria-invalid`, `aria-describedby`, focus management to the first invalid field, server-side re-validation.
- **Accessibility:** visible focus rings, `aria-live` copy feedback, status badges use text + colour, keyboard-dismissable receipt lightbox (Esc), semantic tables and nav landmarks.
- **Burmese:** Noto/Myanmar Text stack, generous line-height, no Zawgyi, all customer-facing copy in Burmese, `Asia/Yangon` timestamps.

---

## Deployment note (demo)

The included Vercel preview is a **read-only catalog demo**. Its clean sample database and cover images are copied into the function's temporary storage on cold start. In Vercel, set the environment variable `DEMO_READ_ONLY` to `1` for **Production, Preview, and Development** to disable admin access and order submission. Vercel's temporary storage can reset at any time, so this is not suitable for real orders or customer information. No other environment variables are needed for the preview.

For a writable single-instance demo, Railway requires a persistent volume mounted at `DATA_DIR`. Before taking real orders, follow [docs/PRODUCTION_MIGRATION.md](docs/PRODUCTION_MIGRATION.md) to replace SQLite and local file storage with managed services.

---

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Next dev server on :3000 |
| `npm run build` / `npm start` | production build / serve |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run assets` | regenerate covers, PDFs, demo receipt |
| `npm run seed` | reset and seed demo data |
| `npm run smoke` | 45 HTTP assertions (Burmese + English) against a running server |
| `npm run e2e` | browser-driven order → approve → email → download → rotation test |
| `node scripts/shot.mjs <url> <out> [w] [h] [--admin] [--viewport] [--eval]` | CDP screenshot / layout metrics |
