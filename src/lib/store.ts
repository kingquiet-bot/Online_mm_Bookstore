import { getDb } from './db';

export type Book = {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  author: string;
  description: string;
  title_en: string | null;
  subtitle_en: string | null;
  author_en: string | null;
  description_en: string | null;
  chapters_json_en: string | null;
  price_mmk: number;
  cover_image_key: string | null;
  cover_image_key_en: string | null;
  pdf_storage_key: string;
  chapters_json: string | null;
  is_published: number;
  is_archived: number;
  created_at: string;
  updated_at: string;
};

export type PaymentMethod = {
  id: string;
  provider_name: string;
  account_name: string;
  account_name_en: string | null;
  account_number: string;
  is_active: number;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type OrderStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export type Order = {
  id: string;
  order_number: string;
  book_id: string;
  book_title_snapshot: string;
  book_title_en_snapshot: string | null;
  price_mmk_snapshot: number;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  notes: string | null;
  receipt_storage_key: string;
  payment_method_snapshot: string;
  status: OrderStatus;
  rejection_reason: string | null;
  internal_notes: string | null;
  approved_at: string | null;
  approved_by: string | null;
  rejected_at: string | null;
  rejected_by: string | null;
  download_token_hash: string | null;
  download_token_expires_at: string | null;
  download_count: number;
  max_downloads: number | null;
  receipt_deleted_at: string | null;
  locale: 'my' | 'en';
  created_at: string;
  updated_at: string;
};

export type EmailDelivery = {
  id: string;
  order_id: string | null;
  kind: string;
  to_email: string;
  subject: string;
  preview: string | null;
  mail_file: string | null;
  status: 'SENT' | 'FAILED';
  error: string | null;
  attempts: number;
  last_attempt_at: string;
  created_at: string;
};

export function parseChapters(book: Pick<Book, 'chapters_json'>): string[] {
  return parseChapterJson(book.chapters_json);
}

export function parseChapterJson(value: string | null): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function listPublishedBooks(): Book[] {
  return getDb()
    .prepare(
      'SELECT * FROM books WHERE is_published = 1 AND is_archived = 0 ORDER BY created_at DESC',
    )
    .all() as Book[];
}

export function getPublishedBookBySlug(slug: string): Book | null {
  const row = getDb()
    .prepare('SELECT * FROM books WHERE slug = ? AND is_published = 1 AND is_archived = 0')
    .get(slug) as Book | undefined;
  return row ?? null;
}

export function getBookById(id: string): Book | null {
  const row = getDb().prepare('SELECT * FROM books WHERE id = ?').get(id) as Book | undefined;
  return row ?? null;
}

export function listAllBooks(): Book[] {
  return getDb()
    .prepare('SELECT * FROM books ORDER BY is_archived ASC, created_at DESC')
    .all() as Book[];
}

export function listActivePaymentMethods(): PaymentMethod[] {
  return getDb()
    .prepare('SELECT * FROM payment_methods WHERE is_active = 1 ORDER BY sort_order ASC, created_at ASC')
    .all() as PaymentMethod[];
}

export function listAllPaymentMethods(): PaymentMethod[] {
  return getDb()
    .prepare('SELECT * FROM payment_methods ORDER BY sort_order ASC, created_at ASC')
    .all() as PaymentMethod[];
}

export function getPaymentMethodById(id: string): PaymentMethod | null {
  const row = getDb().prepare('SELECT * FROM payment_methods WHERE id = ?').get(id) as
    | PaymentMethod
    | undefined;
  return row ?? null;
}

export function getOrderById(id: string): Order | null {
  const row = getDb().prepare('SELECT * FROM orders WHERE id = ?').get(id) as Order | undefined;
  return row ?? null;
}

export function getOrderByNumber(orderNumber: string): Order | null {
  const row = getDb()
    .prepare('SELECT * FROM orders WHERE order_number = ?')
    .get(orderNumber.trim().toUpperCase()) as Order | undefined;
  return row ?? null;
}

export function listOrders(filter: {
  status?: OrderStatus | 'ALL';
  from?: string;
  to?: string;
  limit?: number;
}): Order[] {
  const clauses: string[] = [];
  const params: Array<string | number> = [];
  if (filter.status && filter.status !== 'ALL') {
    clauses.push('status = ?');
    params.push(filter.status);
  }
  if (filter.from) {
    clauses.push('created_at >= ?');
    params.push(`${filter.from}T00:00:00.000Z`);
  }
  if (filter.to) {
    clauses.push('created_at <= ?');
    params.push(`${filter.to}T23:59:59.999Z`);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';
  const limit = filter.limit ?? 200;
  return getDb()
    .prepare(`SELECT * FROM orders ${where} ORDER BY created_at DESC LIMIT ?`)
    .all(...params, limit) as Order[];
}

export function listDeliveriesForOrder(orderId: string): EmailDelivery[] {
  return getDb()
    .prepare('SELECT * FROM email_deliveries WHERE order_id = ? ORDER BY created_at DESC')
    .all(orderId) as EmailDelivery[];
}

export function listFailedDeliveries(): EmailDelivery[] {
  return getDb()
    .prepare("SELECT * FROM email_deliveries WHERE status = 'FAILED' ORDER BY created_at DESC LIMIT 50")
    .all() as EmailDelivery[];
}

export function countOrdersByStatus(): Record<OrderStatus, number> {
  const rows = getDb()
    .prepare('SELECT status, COUNT(*) AS c FROM orders GROUP BY status')
    .all() as Array<{ status: OrderStatus; c: number }>;
  const result: Record<OrderStatus, number> = { PENDING: 0, APPROVED: 0, REJECTED: 0 };
  for (const row of rows) result[row.status] = Number(row.c);
  return result;
}

export function approvedRevenue(): number {
  const row = getDb()
    .prepare("SELECT COALESCE(SUM(price_mmk_snapshot), 0) AS total FROM orders WHERE status = 'APPROVED'")
    .get() as { total: number };
  return Number(row.total);
}
