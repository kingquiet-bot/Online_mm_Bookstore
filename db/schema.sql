PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS books (
  id                TEXT PRIMARY KEY,
  slug              TEXT NOT NULL UNIQUE,
  title             TEXT NOT NULL,
  subtitle          TEXT,
  author            TEXT NOT NULL,
  description       TEXT NOT NULL,
  title_en          TEXT,
  subtitle_en       TEXT,
  author_en         TEXT,
  description_en    TEXT,
  chapters_json_en  TEXT,
  price_mmk         INTEGER NOT NULL CHECK (price_mmk >= 0),
  cover_image_key   TEXT,
  cover_image_key_en TEXT,
  pdf_storage_key   TEXT NOT NULL,
  chapters_json     TEXT,
  is_published      INTEGER NOT NULL DEFAULT 0 CHECK (is_published IN (0,1)),
  is_archived       INTEGER NOT NULL DEFAULT 0 CHECK (is_archived IN (0,1)),
  created_at        TEXT NOT NULL,
  updated_at        TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_books_published ON books(is_published, is_archived, created_at DESC);

CREATE TABLE IF NOT EXISTS payment_methods (
  id               TEXT PRIMARY KEY,
  provider_name    TEXT NOT NULL,
  account_name     TEXT NOT NULL,
  account_name_en  TEXT,
  account_number   TEXT NOT NULL,
  is_active        INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
  sort_order       INTEGER NOT NULL DEFAULT 0,
  created_at       TEXT NOT NULL,
  updated_at       TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id                     TEXT PRIMARY KEY,
  order_number           TEXT NOT NULL UNIQUE,
  book_id                TEXT NOT NULL REFERENCES books(id),
  book_title_snapshot    TEXT NOT NULL,
  book_title_en_snapshot TEXT,
  price_mmk_snapshot     INTEGER NOT NULL CHECK (price_mmk_snapshot >= 0),
  customer_name          TEXT NOT NULL,
  customer_phone         TEXT NOT NULL,
  customer_email         TEXT NOT NULL,
  notes                  TEXT,
  receipt_storage_key    TEXT NOT NULL,
  payment_method_snapshot TEXT NOT NULL,
  status                 TEXT NOT NULL DEFAULT 'PENDING'
                           CHECK (status IN ('PENDING','APPROVED','REJECTED')),
  rejection_reason       TEXT,
  internal_notes         TEXT,
  approved_at            TEXT,
  approved_by            TEXT,
  rejected_at            TEXT,
  rejected_by            TEXT,
  download_token_hash    TEXT,
  download_token_expires_at TEXT,
  download_count         INTEGER NOT NULL DEFAULT 0,
  max_downloads          INTEGER,
  receipt_deleted_at     TEXT,
  locale                 TEXT NOT NULL DEFAULT 'my',
  created_at             TEXT NOT NULL,
  updated_at             TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_orders_status_created ON orders(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_token ON orders(download_token_hash);
CREATE INDEX IF NOT EXISTS idx_orders_email ON orders(customer_email);

CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS audit_events (
  id           TEXT PRIMARY KEY,
  actor        TEXT NOT NULL,
  action       TEXT NOT NULL,
  entity_type  TEXT NOT NULL,
  entity_id    TEXT,
  summary      TEXT NOT NULL,
  created_at   TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_events(created_at DESC);

CREATE TABLE IF NOT EXISTS email_deliveries (
  id              TEXT PRIMARY KEY,
  order_id        TEXT REFERENCES orders(id),
  kind            TEXT NOT NULL,
  to_email        TEXT NOT NULL,
  subject         TEXT NOT NULL,
  preview         TEXT,
  mail_file       TEXT,
  status          TEXT NOT NULL CHECK (status IN ('SENT','FAILED')),
  error           TEXT,
  attempts        INTEGER NOT NULL DEFAULT 1,
  last_attempt_at TEXT NOT NULL,
  created_at      TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_email_order ON email_deliveries(order_id, created_at DESC);

CREATE TABLE IF NOT EXISTS rate_events (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  bucket     TEXT NOT NULL,
  identifier TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_rate_lookup ON rate_events(bucket, identifier, created_at);
