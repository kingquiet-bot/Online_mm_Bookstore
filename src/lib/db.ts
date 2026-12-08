import { DatabaseSync, StatementSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

/**
 * node:sqlite returns rows with a null prototype, which React refuses to
 * serialize across the Server -> Client Component boundary. Normalize every
 * row to a plain object once, at the driver boundary.
 */
const statementProto = StatementSync.prototype as unknown as {
  get: (...args: unknown[]) => unknown;
  all: (...args: unknown[]) => unknown;
};
const originalGet = statementProto.get;
const originalAll = statementProto.all;

statementProto.get = function patchedGet(this: unknown, ...args: unknown[]) {
  const row = originalGet.apply(this, args);
  return row && typeof row === 'object' ? Object.assign({}, row) : row;
};

statementProto.all = function patchedAll(this: unknown, ...args: unknown[]) {
  const rows = originalAll.apply(this, args);
  return Array.isArray(rows) ? rows.map((row) => Object.assign({}, row)) : rows;
};

const vercelDemo = process.env.VERCEL === '1' && process.env.DEMO_READ_ONLY === '1';
const DATA_DIR = path.resolve(
  process.env.DATA_DIR || (vercelDemo ? '/tmp/bookstore-demo' : './data'),
);
const DB_PATH = path.join(DATA_DIR, 'bookstore.db');

declare global {
  // eslint-disable-next-line no-var
  var __bookstoreDb: DatabaseSync | undefined;
}

function createDb(): DatabaseSync {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (vercelDemo && !fs.existsSync(DB_PATH)) {
    fs.copyFileSync(path.join(process.cwd(), 'demo-assets', 'bookstore.db'), DB_PATH);
    const sourceCovers = path.join(process.cwd(), 'demo-assets', 'covers');
    const targetCovers = path.join(DATA_DIR, 'uploads', 'covers');
    fs.mkdirSync(targetCovers, { recursive: true });
    for (const file of fs.readdirSync(sourceCovers)) {
      fs.copyFileSync(path.join(sourceCovers, file), path.join(targetCovers, file));
    }
  }
  const db = new DatabaseSync(DB_PATH);
  const schema = fs.readFileSync(path.join(process.cwd(), 'db', 'schema.sql'), 'utf8');
  db.exec(schema);
  applyColumnMigrations(db);
  return db;
}

/** Adds bilingual columns to databases created before the English edition. */
export function applyColumnMigrations(db: DatabaseSync): void {
  const bookColumns: Array<[string, string]> = [
    ['title_en', 'TEXT'],
    ['subtitle_en', 'TEXT'],
    ['author_en', 'TEXT'],
    ['description_en', 'TEXT'],
    ['chapters_json_en', 'TEXT'],
    ['cover_image_key_en', 'TEXT'],
  ];
  const existing = new Set(
    (db.prepare('PRAGMA table_info(books)').all() as Array<{ name: string }>).map((row) => row.name),
  );
  for (const [name, type] of bookColumns) {
    if (!existing.has(name)) {
      db.exec(`ALTER TABLE books ADD COLUMN ${name} ${type}`);
    }
  }

  const orderColumns: Array<[string, string]> = [
    ['book_title_en_snapshot', 'TEXT'],
    ['locale', "TEXT NOT NULL DEFAULT 'my'"],
  ];
  const existingOrders = new Set(
    (db.prepare('PRAGMA table_info(orders)').all() as Array<{ name: string }>).map((row) => row.name),
  );
  for (const [name, type] of orderColumns) {
    if (!existingOrders.has(name)) {
      db.exec(`ALTER TABLE orders ADD COLUMN ${name} ${type}`);
    }
  }

  const existingPayments = new Set(
    (db.prepare('PRAGMA table_info(payment_methods)').all() as Array<{ name: string }>).map(
      (row) => row.name,
    ),
  );
  if (!existingPayments.has('account_name_en')) {
    db.exec('ALTER TABLE payment_methods ADD COLUMN account_name_en TEXT');
  }
}

export function getDb(): DatabaseSync {
  if (!globalThis.__bookstoreDb) {
    globalThis.__bookstoreDb = createDb();
  }
  return globalThis.__bookstoreDb;
}

export function dataPath(...parts: string[]): string {
  return path.join(DATA_DIR, ...parts);
}

export function nowIso(): string {
  return new Date().toISOString();
}

export function newId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID()}`;
}

/** Runs a function inside an immediate write transaction. */
export function transaction<T>(fn: (db: DatabaseSync) => T): T {
  const db = getDb();
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = fn(db);
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
