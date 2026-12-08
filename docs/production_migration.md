# Production Migration Plan — Railway + Supabase

Status: **partial detail** (as requested). This document specifies the production build of the same product: what changes from the local demo, the exact schema, provider setup, security controls, deployment sequence, and the acceptance tests that must pass before taking real money.

It is intentionally not a line-by-line implementation. Items marked **TODO** need a product-owner decision or credentials that do not exist in this workspace.

---

## 1. Target architecture

```
Browser (Burmese UI, mobile-first)
   │
   ▼
Next.js 15 on Railway  ──────────────►  Resend / Postmark (transactional email)
   │  server actions + route handlers        │  delivery webhooks
   │                                         ▼
   ├── Prisma ─────────────► Supabase Postgres (orders, catalog, audit, settings)
   ├── Supabase Auth ──────► admin users (allowlist table, TOTP MFA)
   └── StorageAdapter ─────► Supabase Storage
                              ├── covers            (public read)
                              ├── books-private     (no public access)
                              └── receipts-private  (no public access)
```

**Hard rules carried over from the spec**

- No payment automation. Admin verifies transfers manually.
- Only a hash of the download token is stored. Raw tokens exist only in the email body or the transient lookup response.
- Tokens travel in a URL **fragment**, are stripped client-side, and are exchanged via same-origin `POST`.
- Every admin page **and** every admin API/action re-checks the session and allowlist.
- Receipts and PDFs are never public, never attached to email, never in logs.

---

## 2. Adapter mapping (demo → production)

| Concern | Demo implementation | Production implementation |
| --- | --- | --- |
| Database | `node:sqlite`, `db/schema.sql` | Supabase Postgres + Prisma migrations |
| Session | HMAC-signed cookie (`src/lib/auth.ts`) | Supabase Auth (`@supabase/ssr`) + `admin_users` allowlist |
| File storage | `LocalStorageAdapter` (`data/uploads`) | `SupabaseStorageAdapter` (3 buckets) |
| Email | `FileMailAdapter` (`data/mail`) | `ResendMailAdapter` + webhook delivery status |
| Rate limiting | SQLite `rate_events` | Upstash Redis (sliding window) |
| Bot protection | Optional Turnstile | Turnstile required on order submission |
| Receipt preview URL | HMAC signed, 10 min | Same, or Supabase signed URL (60 s) |
| Audit | `audit_events` table | Same table, append-only policy |

The `StorageAdapter` and mailer interfaces are already provider-agnostic; the order/approval/token logic does not change.

---

## 3. Environment variables

Names only — never commit values.

```dotenv
# App
NEXT_PUBLIC_SITE_URL=https://books.example.com
NODE_ENV=production

# Supabase
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=          # server only, never exposed to the browser
DATABASE_URL=                        # pooled connection (PgBouncer, port 6543)
DIRECT_URL=                          # migration connection (port 5432)

# Auth / crypto
AUTH_SECRET=                         # 48 random bytes, base64url
ADMIN_EMAILS=owner@example.com      # bootstrap allowlist; runtime source is admin_users

# Email
RESEND_API_KEY=
MAIL_FROM="မင်္ဂလာ စာအုပ်တိုက် <orders@example.com>"
MAIL_WEBHOOK_SECRET=

# Abuse controls
TURNSTILE_SECRET_KEY=
NEXT_PUBLIC_TURNSTILE_SITE_KEY=
UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=

# Ops
RECEIPT_CLEANUP_SECRET=             # bearer for the scheduled cleanup endpoint
```

`SUPABASE_SERVICE_ROLE_KEY` must only be read in server modules. Add a lint rule / review check that no `NEXT_PUBLIC_*` variable contains a secret.

---

## 4. Prisma schema (core)

```prisma
enum OrderStatus {
  PENDING
  APPROVED
  REJECTED
}

model Book {
  id            String   @id @default(cuid())
  slug          String   @unique
  title         String
  subtitle      String?
  author        String
  description   String
  titleEn       String?
  subtitleEn    String?
  authorEn      String?
  descriptionEn String?
  chaptersEn    Json?
  priceMmk      Int      @db.Integer
  coverImageKey String?
  coverImageKeyEn String?
  pdfStorageKey String
  chapters      Json?
  isPublished   Boolean  @default(false)
  isArchived    Boolean  @default(false)
  orders        Order[]
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  @@index([isPublished, isArchived, createdAt])
  @@map("books")
}

model PaymentMethod {
  id            String   @id @default(cuid())
  providerName  String
  accountName   String
  accountNameEn String?
  accountNumber String
  isActive      Boolean  @default(true)
  sortOrder     Int      @default(0)
  createdAt     DateTime @default(now())
  updatedAt     DateTime @updatedAt

  @@map("payment_methods")
}

model Order {
  id                    String      @id @default(cuid())
  orderNumber           String      @unique
  bookId                String
  book                  Book        @relation(fields: [bookId], references: [id])
  bookTitleSnapshot     String
  bookTitleEnSnapshot   String?
  priceMmkSnapshot      Int
  customerName          String
  customerPhone         String
  customerEmail         String
  notes                 String?
  receiptStorageKey     String
  paymentMethodSnapshot Json
  status                OrderStatus @default(PENDING)
  locale                String      @default("my") // my | en

  rejectionReason       String?
  internalNotes         String?
  approvedAt            DateTime?
  approvedBy            String?
  rejectedAt            DateTime?
  rejectedBy            String?

  downloadTokenHash     String?     @unique   // only the current token
  downloadTokenExpiresAt DateTime?
  downloadCount         Int         @default(0)
  maxDownloads          Int?                  // null = unlimited
  receiptDeletedAt      DateTime?

  deliveries            EmailDelivery[]
  createdAt             DateTime    @default(now())
  updatedAt             DateTime    @updatedAt

  @@index([status, createdAt])
  @@index([customerEmail])
  @@map("orders")
}

model Setting {
  key   String @id
  value String
  @@map("settings")
}

model AuditEvent {
  id         String   @id @default(cuid())
  actor      String
  action     String
  entityType String
  entityId   String?
  summary    String
  createdAt  DateTime @default(now())
  @@index([createdAt])
  @@index([entityType, entityId])
  @@map("audit_events")
}

model EmailDelivery {
  id            String   @id @default(cuid())
  orderId       String?
  order         Order?   @relation(fields: [orderId], references: [id])
  kind          String   // ORDER_RECEIVED | ADMIN_NEW_ORDER | APPROVAL | REJECTION
  toEmail       String
  subject       String
  providerId    String?
  status        String   // SENT | FAILED | DELIVERED | BOUNCED
  error         String?
  attempts      Int      @default(1)
  lastAttemptAt DateTime @default(now())
  createdAt     DateTime @default(now())
  @@index([orderId, createdAt])
  @@map("email_deliveries")
}

model AdminUser {
  id        String   @id @default(cuid())
  email     String   @unique
  isActive  Boolean  @default(true)
  createdAt DateTime @default(now())
  @@map("admin_users")
}
```

Add a DB constraint equivalent to `price_mmk >= 0` and a partial unique index for the active token hash if needed (`@@unique` already gives it).

---

## 5. Supabase setup

### 5.1 Buckets

| Bucket | Public | Contents | Access |
| --- | --- | --- | --- |
| `covers` | yes | cover images | read-only public; writes via service role |
| `books-private` | no | book PDFs | service role only |
| `receipts-private` | no | transfer receipts | service role only |

Do **not** create anon read policies on the private buckets. The app streams/signs from the server after authorization. Cover uploads go through the admin action, not the browser.

### 5.2 Auth

1. Enable Email provider; disable public sign-up (Supabase: “Allow new users to sign up” **off**).
2. Create one auth user per administrator.
3. Insert their email into `admin_users` (`isActive = true`). This table is the runtime allowlist; `ADMIN_EMAILS` is only for bootstrap.
4. Enable TOTP MFA in the Supabase dashboard; require it for the admin role in app middleware.
5. Use `@supabase/ssr` with HttpOnly cookies; refresh sessions in middleware.
6. Every server action begins with `requireAdmin()` which:
   - verifies the Supabase session,
   - looks up `admin_users` by email and checks `isActive`,
   - rejects if MFA is not satisfied (AAL2).

### 5.3 Storage adapter

```ts
class SupabaseStorageAdapter implements StorageAdapter {
  constructor(private client: SupabaseClient) {}

  async put(key: string, bytes: Uint8Array, contentType: string) {
    const { error } = await this.client.storage
      .from(bucketFor(key))
      .upload(key, bytes, { contentType, upsert: false });
    if (error) throw error;
  }

  async get(key: string) {
    const { data, error } = await this.client.storage.from(bucketFor(key)).download(key);
    if (error) throw error;
    return Buffer.from(await data.arrayBuffer());
  }

  async delete(key: string) {
    await this.client.storage.from(bucketFor(key)).remove([key]);
  }

  async exists(key: string) {
    const [folder, ...rest] = key.split('/');
    const { data } = await this.client.storage.from(bucketFor(key)).list(folder, {
      search: rest.join('/'),
      limit: 1,
    });
    return !!data?.length;
  }
}

function bucketFor(key: string) {
  if (key.startsWith('covers/')) return 'covers';
  if (key.startsWith('pdfs/')) return 'books-private';
  if (key.startsWith('receipts/')) return 'receipts-private';
  throw new Error('Unknown bucket');
}
```

Download route: authorize first, then `storage.get()` and stream. If you prefer a signed redirect, use a 60-second URL with `download: safeFilename(title)` — never longer.

---

## 6. Email

Use a provider with delivery events (Resend or Postmark) and a **verified sending domain** (SPF, DKIM, DMARC).

- Templates already exist in `src/lib/mailer.ts`; port them to the provider’s HTML payload.
- Store `providerId`, `status`, `error`, `attempts`, `lastAttemptAt` in `email_deliveries`.
- Webhook (`/api/webhooks/email`) verifies the provider signature, then updates `SENT → DELIVERED / BOUNCED / FAILED`.
- Approval retry **must**:
  1. generate a new token,
  2. replace `downloadTokenHash` in a transaction,
  3. only then call the provider.
  If the provider call times out, the old link is already revoked and the UI shows “delivery uncertain” with a retry button.
- Never attach the PDF or the receipt. Never BCC a second recipient.

Admin new-order alert respects the `telegram_basic_alert_only` setting (used here as “basic alert / order summary”): when true, omit customer name, email, phone and notes from the alert body.

---

## 7. Rate limiting and abuse controls

Replace `src/lib/ratelimit.ts` with Upstash sliding windows:

| Bucket | Limit | Window |
| --- | --- | --- |
| `order_create` | 5 | 15 min / IP |
| `lookup_ip` | 8 | 10 min / IP |
| `lookup_order` | 20 | 10 min / order number |
| `admin_login` | 8 | 15 min / IP |
| `download` | 30 | 10 min / IP |

- Require Turnstile on order submission; verify server-side with the client IP.
- Add a generic 429 page/JSON with `Retry-After`.
- Never log request bodies on `/api/download`, `/check-order`, or admin auth routes. Configure the platform log drain to redact `token`, `password`, `receipt`, `authorization`.

---

## 8. Token and link handling (must not regress)

Current demo behaviour is the reference implementation:

1. `generateDownloadToken()` → 32 random bytes, base64url (256 bits).
2. Store `sha256(token)` only.
3. Email link: `https://host/download#token=<raw>`.
4. `/download` is `no-store`, `no-referrer`, no analytics.
5. JS reads `location.hash`, calls `history.replaceState(null, '', '/download')`, then `POST /api/download` with JSON `{ token }`.
6. Server hashes, matches `downloadTokenHash`, checks `APPROVED`, expiry, `maxDownloads`, increments count, streams PDF.
7. Lookup of an `APPROVED` order rotates the hash atomically **before** returning the new link.
8. Retry of a failed approval email rotates the hash **before** attempting delivery.

Production additions:

- Put `/download` behind the same CSP as the rest of the app (`script-src 'self'`).
- Ensure the proxy (Railway/Cloudflare) does not log POST bodies.
- Add a `Referrer-Policy: no-referrer` response header at the edge as defence in depth.
- Consider `Permissions-Policy: interest-cohort=()` and no third-party tags.

---

## 9. Migrations, seed and data

1. `npx prisma migrate dev --name init` locally; commit the migration.
2. On deploy: `npx prisma migrate deploy`.
3. Seed:
   - `settings` defaults (store copy, retention 90, email on, Telegram off, basic alert on).
   - demo books only in non-production; production starts empty with an admin-created catalog.
   - `admin_users` bootstrap from `ADMIN_EMAILS` **once**, then managed in the DB.
4. Backups: enable Supabase daily backups (paid tier). Document restore:
   - restore Postgres to a new project,
   - copy storage objects from the backup bucket,
   - re-point `DATABASE_URL` and keys,
   - verify one approved order can still download.
5. Receipt cleanup:
   - `pg_cron` daily or a Railway cron hitting `POST /api/ops/cleanup-receipts` with `RECEIPT_CLEANUP_SECRET`.
   - Deletes only `APPROVED`/`REJECTED` receipts older than the setting; writes one audit event with the count.

---

## 10. Railway deployment

1. Create a Railway project; connect the repo.
2. Build: `npm ci && npx prisma generate && npm run build`.
3. Start: `npm start` (Next standalone is fine; ensure `output: 'standalone'` if using Docker).
4. Health check: `GET /api/health` → `{ ok: true }` (no DB details).
5. Set all environment variables in Railway; never commit `.env`.
6. Custom domain + TLS; force HTTPS; HSTS.
7. Log drain with body redaction; alerts on 5xx rate and failed email deliveries.
8. Scale: stateless app, so multiple replicas are safe once SQLite is gone. Rate limits must be Redis-backed first.

---

## 11. Acceptance test matrix

| # | Spec check | Test |
| --- | --- | --- |
| 1 | Browse published books; no private PDF access | request `pdfs/<key>` directly → 404/403 |
| 2 | Valid order + receipt; invalid/oversized/disallowed rejected server-side | upload `.jpg` containing PHP, 6 MB PNG, valid WebP |
| 3 | Confirmation shows usable order number, no secrets | inspect HTML for token/email/phone |
| 4 | Unauthenticated admin/API/receipt/PDF denied | 307 for pages, 401 for APIs |
| 5 | Approve/reject safe and auditable; repeat approval safe | double-click approve; check one audit row, one status transition |
| 6 | Approval email failure visible + retry without re-approval; each retry revokes prior link | `MAIL_FAIL_TEST=1`, approve, retry, test old vs new token |
| 7 | Lookup requires matching pair, rate-limited, generic mismatch | wrong email vs wrong number → identical body |
| 8 | Approved lookup rotates token; pending/rejected issue none | capture link A, lookup, link A 403, link B 200 |
| 9 | Valid link works; revoked/expired denied; fragment + POST only | grep logs/URLs for token; `GET` download → 405 |
| 10 | Burmese renders on mobile and desktop | 390 px and 1440 px screenshots; check stacked marks |
| 11 | No secrets/tokens/receipts in repo, logs, analytics, URLs | secret scan + log sample + referrer header check |
| 12 | English storefront renders and falls back cleanly | set `bs_locale=en`; every book without `*En` values shows Burmese |

The local `scripts/smoke.mjs` covers 1, 3, 4, 7, 8, 9 and the `no-store` / `no-referrer` / `attachment` headers. Items 2, 5, 6, 10, 11 need a browser-driven suite (Playwright) plus a log review in the deployed environment.

### Localisation notes

- UI copy lives in `src/lib/i18n.ts` (English keyed by the Burmese source string; missing keys fall back to Burmese).
- Per-language catalogue data lives in the `*_en` columns above; `cover_image_key_en` and `account_name_en` do the same for images and bank accounts.
- The locale is a non-sensitive cookie (`bs_locale=my|en`), read server-side; no URL prefix, so links stay stable across languages.
- Transactional emails currently use the Burmese templates. Production should render the email in `Order.locale`; the column is already stored.

---

## 12. Open items (need decisions)

- **TODO:** final store name, author/seller copy, book list, prices, and real payment accounts.
- **TODO:** transactional email provider choice and verified domain.
- **TODO:** retention period sign-off (default 90 days) and who may run deletion besides the owner.
- **TODO:** whether Telegram alerts are in scope for launch; the setting and copy already exist.
- **TODO:** refunds/chargebacks policy (manual, outside the app).
- **TODO:** legal copy (privacy notice, terms) in Burmese; the app collects name, phone, email, receipt.
- **TODO:** backup/restore drill owner and RPO/RTO targets.

## 13. What this document does not include

- Full Prisma repository code and every server action rewrite.
- Supabase RLS SQL for every table (the app uses the service role server-side; no client-side table access).
- Provider-specific webhook signature code.
- Playwright end-to-end specs (the acceptance matrix defines what they must assert).

Those are implementation tasks for the production branch, not architecture decisions.
