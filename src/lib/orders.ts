import { getDb, newId, nowIso, transaction } from './db';
import {
  approvalEmail,
  adminNewOrderEmail,
  orderReceivedEmail,
  rejectionEmail,
  sendMail,
  siteUrl,
} from './mailer';
import { randomStorageKey, storage } from './storage';
import {
  generateDownloadToken,
  generateOrderNumber,
  hashToken,
  safeEqual,
} from './tokens';
import { getSetting, getBoolSetting, receiptRetentionDays } from './settings';
import { translate, type Locale } from './i18n';
import {
  getOrderById,
  getOrderByNumber,
  getPaymentMethodById,
  getPublishedBookBySlug,
  type Order,
  type OrderStatus,
} from './store';
import { recordAudit } from './audit';

export type CreateOrderInput = {
  bookSlug: string;
  name: string;
  phone: string;
  email: string;
  notes: string;
  paymentMethodId: string;
  locale: 'my' | 'en';
  receipt: { bytes: Buffer; mime: string; ext: string };
};

export type CreateOrderResult =
  | { ok: true; orderNumber: string }
  | { ok: false; error: string };

function deliveryRow(input: {
  orderId: string;
  kind: string;
  to: string;
  subject: string;
  preview: string;
  result: { ok: boolean; id: string; error?: string };
}): void {
  getDb()
    .prepare(
      `INSERT INTO email_deliveries
        (id, order_id, kind, to_email, subject, preview, mail_file, status, error, attempts, last_attempt_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)`,
    )
    .run(
      newId('del'),
      input.orderId,
      input.kind,
      input.to,
      input.subject,
      input.preview.slice(0, 400),
      input.result.ok ? `${input.result.id}.html` : null,
      input.result.ok ? 'SENT' : 'FAILED',
      input.result.error ?? null,
      nowIso(),
      nowIso(),
    );
}

async function deliver(input: {
  orderId: string;
  kind: string;
  to: string;
  message: { subject: string; html: string; text: string };
}): Promise<{ ok: boolean; error?: string }> {
  const result = await sendMail({ to: input.to, ...input.message });
  deliveryRow({
    orderId: input.orderId,
    kind: input.kind,
    to: input.to,
    subject: input.message.subject,
    preview: input.message.text,
    result,
  });
  return { ok: result.ok, error: result.error };
}

export async function createOrder(input: CreateOrderInput): Promise<CreateOrderResult> {
  const book = getPublishedBookBySlug(input.bookSlug);
  if (!book) return { ok: false, error: 'စာအုပ်ကို ရှာမတွေ့ပါ။' };

  const method = getPaymentMethodById(input.paymentMethodId);
  if (!method || method.is_active !== 1) {
    return { ok: false, error: 'ငွေပေးချေမှု နည်းလမ်းကို ရွေးချယ်ပေးပါ။' };
  }

  const receiptKey = randomStorageKey('receipts', input.receipt.ext);
  await storage.put(receiptKey, input.receipt.bytes, input.receipt.mime);

  const orderId = newId('ord');
  const createdAt = nowIso();
  const snapshot = JSON.stringify({
    id: method.id,
    providerName: method.provider_name,
    accountName: method.account_name,
    accountNumber: method.account_number,
  });

  let orderNumber = '';
  transaction((db) => {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const candidate = generateOrderNumber();
      const exists = db
        .prepare('SELECT 1 AS x FROM orders WHERE order_number = ?')
        .get(candidate) as { x: number } | undefined;
      if (!exists) {
        orderNumber = candidate;
        break;
      }
    }
    if (!orderNumber) throw new Error('Could not allocate order number');

    db.prepare(
      `INSERT INTO orders (
        id, order_number, book_id, book_title_snapshot, book_title_en_snapshot, price_mmk_snapshot,
        customer_name, customer_phone, customer_email, notes, receipt_storage_key,
        payment_method_snapshot, status, locale, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'PENDING', ?, ?, ?)`,
    ).run(
      orderId,
      orderNumber,
      book.id,
      book.title,
      book.title_en ?? book.title,
      book.price_mmk,
      input.name,
      input.phone,
      input.email.toLowerCase(),
      input.notes || null,
      receiptKey,
      snapshot,
      input.locale,
      createdAt,
      createdAt,
    );
  });

  recordAudit({
    actor: 'system',
    action: 'order.created',
    entityType: 'order',
    entityId: orderId,
    summary: `Order ${orderNumber} created for "${book.title}"`,
  });

  const storeName = getSetting('store_name');

  const received = orderReceivedEmail({
    storeName,
    customerName: input.name,
    orderNumber,
    bookTitle: book.title,
    priceMmk: book.price_mmk,
  });
  await deliver({
    orderId,
    kind: 'ORDER_RECEIVED',
    to: input.email.toLowerCase(),
    message: received,
  });

  if (getBoolSetting('admin_email_enabled')) {
    const basicOnly = getBoolSetting('telegram_basic_alert_only');
    const adminMail = adminNewOrderEmail({
      storeName,
      orderNumber,
      bookTitle: book.title,
      priceMmk: book.price_mmk,
      createdAt,
      basicAlertOnly: basicOnly,
      customerName: input.name,
      customerEmail: input.email.toLowerCase(),
      customerPhone: input.phone,
      notes: input.notes,
    });
    const allowlist = (process.env.ADMIN_EMAILS ?? '')
      .split(',')
      .map((entry) => entry.trim())
      .filter(Boolean);
    for (const adminEmail of allowlist) {
      await deliver({ orderId, kind: 'ADMIN_NEW_ORDER', to: adminEmail, message: adminMail });
    }
  }

  return { ok: true, orderNumber };
}

export type ApprovalResult = {
  ok: boolean;
  error?: string;
  delivery?: 'SENT' | 'FAILED';
  alreadyApproved?: boolean;
};

/**
 * Approves a pending order and issues a fresh download token. Repeat clicks are
 * idempotent: they never create a second approval and never rotate the token.
 */
export async function approveOrder(orderId: string, adminEmail: string): Promise<ApprovalResult> {
  const existing = getOrderById(orderId);
  if (!existing) return { ok: false, error: 'မှာယူမှုကို ရှာမတွေ့ပါ။' };
  if (existing.status === 'REJECTED') {
    return { ok: false, error: 'ပယ်ချပြီးသား မှာယူမှုကို အတည်ပြု၍ မရပါ။' };
  }
  if (existing.status === 'APPROVED') {
    const lastDelivery = getDb()
      .prepare(
        "SELECT status FROM email_deliveries WHERE order_id = ? AND kind = 'APPROVAL' ORDER BY created_at DESC LIMIT 1",
      )
      .get(orderId) as { status: string } | undefined;
    return {
      ok: true,
      alreadyApproved: true,
      delivery: lastDelivery?.status === 'SENT' ? 'SENT' : 'FAILED',
    };
  }

  const token = generateDownloadToken();
  const tokenHash = hashToken(token);
  const approvedAt = nowIso();

  transaction((db) => {
    const changed = db
      .prepare(
        `UPDATE orders
            SET status = 'APPROVED', approved_at = ?, approved_by = ?,
                download_token_hash = ?, download_token_expires_at = NULL, updated_at = ?
          WHERE id = ? AND status = 'PENDING'`,
      )
      .run(approvedAt, adminEmail, tokenHash, approvedAt, orderId);
    if (Number(changed.changes) !== 1) {
      throw new Error('STATE_CHANGED');
    }
  });

  recordAudit({
    actor: adminEmail,
    action: 'order.approved',
    entityType: 'order',
    entityId: orderId,
    summary: `Order ${existing.order_number} approved`,
  });

  const message = approvalEmail({
    storeName: getSetting('store_name'),
    customerName: existing.customer_name,
    orderNumber: existing.order_number,
    bookTitle: existing.book_title_snapshot,
    downloadUrl: `${siteUrl()}/download#token=${token}`,
  });

  const delivery = await deliver({
    orderId,
    kind: 'APPROVAL',
    to: existing.customer_email,
    message,
  });

  return { ok: true, delivery: delivery.ok ? 'SENT' : 'FAILED' };
}

/**
 * Retries the approval email. This is a delivery action, not an approval: the
 * order stays APPROVED, but a brand-new token is generated, the stored hash is
 * replaced (revoking every earlier link), and only then is delivery attempted.
 */
export async function retryApprovalEmail(
  orderId: string,
  adminEmail: string,
): Promise<ApprovalResult> {
  const order = getOrderById(orderId);
  if (!order) return { ok: false, error: 'မှာယူမှုကို ရှာမတွေ့ပါ။' };
  if (order.status !== 'APPROVED') {
    return { ok: false, error: 'အတည်ပြုပြီးသား မှာယူမှုအတွက်သာ ပြန်ပို့နိုင်ပါသည်။' };
  }

  const token = generateDownloadToken();
  const now = nowIso();
  getDb()
    .prepare('UPDATE orders SET download_token_hash = ?, updated_at = ? WHERE id = ?')
    .run(hashToken(token), now, orderId);

  recordAudit({
    actor: adminEmail,
    action: 'order.approval_email_retry',
    entityType: 'order',
    entityId: orderId,
    summary: `Approval email retried for ${order.order_number}; previous download link revoked`,
  });

  const message = approvalEmail({
    storeName: getSetting('store_name'),
    customerName: order.customer_name,
    orderNumber: order.order_number,
    bookTitle: order.book_title_snapshot,
    downloadUrl: `${siteUrl()}/download#token=${token}`,
  });

  const delivery = await deliver({
    orderId,
    kind: 'APPROVAL',
    to: order.customer_email,
    message,
  });

  return { ok: true, delivery: delivery.ok ? 'SENT' : 'FAILED' };
}

export async function rejectOrder(
  orderId: string,
  adminEmail: string,
  reason: string,
): Promise<ApprovalResult> {
  const order = getOrderById(orderId);
  if (!order) return { ok: false, error: 'မှာယူမှုကို ရှာမတွေ့ပါ။' };
  if (order.status !== 'PENDING') {
    return { ok: false, error: 'စောင့်ဆိုင်းနေသော မှာယူမှုကိုသာ ပယ်ချနိုင်ပါသည်။' };
  }

  const now = nowIso();
  transaction((db) => {
    const changed = db
      .prepare(
        `UPDATE orders
            SET status = 'REJECTED', rejected_at = ?, rejected_by = ?,
                rejection_reason = ?, download_token_hash = NULL, updated_at = ?
          WHERE id = ? AND status = 'PENDING'`,
      )
      .run(now, adminEmail, reason || null, now, orderId);
    if (Number(changed.changes) !== 1) throw new Error('STATE_CHANGED');
  });

  recordAudit({
    actor: adminEmail,
    action: 'order.rejected',
    entityType: 'order',
    entityId: orderId,
    summary: `Order ${order.order_number} rejected${reason ? ` — reason: ${reason}` : ''}`,
  });

  try {
    const message = rejectionEmail({
      storeName: getSetting('store_name'),
      customerName: order.customer_name,
      orderNumber: order.order_number,
      bookTitle: order.book_title_snapshot,
      reason: reason || null,
    });
    const delivery = await deliver({
      orderId,
      kind: 'REJECTION',
      to: order.customer_email,
      message,
    });
    return { ok: true, delivery: delivery.ok ? 'SENT' : 'FAILED' };
  } catch {
    return { ok: true, delivery: 'FAILED' };
  }
}

export type LookupResult =
  | {
      ok: true;
      orderNumber: string;
      bookTitle: string;
      status: OrderStatus;
      downloadPath?: string;
    }
  | { ok: false; message: string };

const GENERIC_MISMATCH =
  'မှာယူမှုအမှတ်နှင့် အီးမေးလ် မကိုက်ညီပါ။ အချက်အလက်များကို ပြန်လည်စစ်ဆေးပါ။';

/**
 * Requires the exact order number + checkout email pair. For an APPROVED match
 * the current token hash is atomically replaced, revoking any previous link.
 */
export function lookupOrder(
  orderNumberInput: string,
  emailInput: string,
  locale: Locale = 'my',
): LookupResult {
  const order = getOrderByNumber(orderNumberInput);
  const email = emailInput.trim().toLowerCase();
  const bookTitle =
    locale === 'en'
      ? order?.book_title_en_snapshot || order?.book_title_snapshot || ''
      : order?.book_title_snapshot || '';
  if (!order || !safeEqual(order.customer_email.toLowerCase(), email)) {
    return { ok: false, message: translate(locale, GENERIC_MISMATCH) };
  }

  if (order.status !== 'APPROVED') {
    return {
      ok: true,
      orderNumber: order.order_number,
      bookTitle,
      status: order.status,
    };
  }

  const token = generateDownloadToken();
  const tokenHash = hashToken(token);
  const changed = getDb()
    .prepare(
      'UPDATE orders SET download_token_hash = ?, updated_at = ? WHERE id = ? AND status = ?',
    )
    .run(tokenHash, nowIso(), order.id, 'APPROVED');

  if (Number(changed.changes) !== 1) {
    return { ok: false, message: translate(locale, GENERIC_MISMATCH) };
  }

  recordAudit({
    actor: 'customer',
    action: 'order.download_link_issued',
    entityType: 'order',
    entityId: order.id,
    summary: `Fresh download link issued via order lookup for ${order.order_number}; prior link revoked`,
  });

  return {
    ok: true,
    orderNumber: order.order_number,
    bookTitle,
    status: 'APPROVED',
    downloadPath: `/download#token=${token}`,
  };
}

export type DownloadAuthorization =
  | { ok: true; order: Order; pdfKey: string; filename: string }
  | { ok: false; reason: 'invalid' | 'expired' | 'exhausted' };

export function authorizeDownload(token: string): DownloadAuthorization {
  if (!token || token.length < 32 || token.length > 128) return { ok: false, reason: 'invalid' };
  const tokenHash = hashToken(token);
  const order = getDb()
    .prepare("SELECT * FROM orders WHERE download_token_hash = ? AND status = 'APPROVED'")
    .get(tokenHash) as Order | undefined;

  if (!order) return { ok: false, reason: 'invalid' };
  if (order.download_token_expires_at && new Date(order.download_token_expires_at).getTime() < Date.now()) {
    return { ok: false, reason: 'expired' };
  }
  if (order.max_downloads !== null && order.download_count >= order.max_downloads) {
    return { ok: false, reason: 'exhausted' };
  }

  const changed = getDb()
    .prepare(
      `UPDATE orders SET download_count = download_count + 1, updated_at = ?
        WHERE id = ? AND status = 'APPROVED' AND download_token_hash = ?
          AND (max_downloads IS NULL OR download_count < max_downloads)`,
    )
    .run(nowIso(), order.id, tokenHash);

  if (Number(changed.changes) !== 1) return { ok: false, reason: 'invalid' };

  return {
    ok: true,
    order,
    pdfKey: getPdfKeyForOrder(order),
    filename: order.book_title_snapshot,
  };
}

function getPdfKeyForOrder(order: Order): string {
  const book = getDb()
    .prepare('SELECT pdf_storage_key FROM books WHERE id = ?')
    .get(order.book_id) as { pdf_storage_key: string } | undefined;
  return book?.pdf_storage_key ?? '';
}

export type CleanupResult = { deleted: number; skippedPending: number };

export async function cleanupExpiredReceipts(
  adminEmail: string,
): Promise<CleanupResult> {
  const days = receiptRetentionDays();
  const cutoff = new Date(Date.now() - days * 86_400_000).toISOString();
  const rows = getDb()
    .prepare(
      "SELECT id, order_number, receipt_storage_key FROM orders WHERE receipt_deleted_at IS NULL AND created_at < ? AND status != 'PENDING'",
    )
    .all(cutoff) as Array<{ id: string; order_number: string; receipt_storage_key: string }>;

  let deleted = 0;
  for (const row of rows) {
    await storage.delete(row.receipt_storage_key);
    getDb()
      .prepare('UPDATE orders SET receipt_storage_key = ?, receipt_deleted_at = ?, updated_at = ? WHERE id = ?')
      .run('', nowIso(), nowIso(), row.id);
    deleted += 1;
  }

  const pending = getDb()
    .prepare(
      "SELECT COUNT(*) AS c FROM orders WHERE receipt_deleted_at IS NULL AND created_at < ? AND status = 'PENDING'",
    )
    .get(cutoff) as { c: number };

  if (deleted > 0) {
    recordAudit({
      actor: adminEmail,
      action: 'receipts.cleanup',
      entityType: 'receipt',
      summary: `Deleted ${deleted} receipt(s) older than ${days} days (retention policy)`,
    });
  }

  return { deleted, skippedPending: Number(pending.c) };
}
