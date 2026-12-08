'use server';

import { revalidatePath } from 'next/cache';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { recordAudit } from '@/lib/audit';
import {
  createSessionValue,
  isAllowedAdmin,
  requireAdmin,
  SESSION_COOKIE,
  sessionCookieOptions,
  verifyPassword,
} from '@/lib/auth';
import { getDb, newId, nowIso } from '@/lib/db';
import { cleanupExpiredReceipts, approveOrder, rejectOrder, retryApprovalEmail } from '@/lib/orders';
import { clientIpFromHeaders, rateLimit, rateLimitMessage } from '@/lib/ratelimit';
import { updateSettings } from '@/lib/settings';
import { MAX_COVER_BYTES, MAX_PDF_BYTES, randomStorageKey, sniffImage, storage } from '@/lib/storage';
import { cleanMultiline, cleanSingleLine, isEmail } from '@/lib/validation';
import { getBookById } from '@/lib/store';
import { isReadOnlyDemo } from '@/lib/demo';

export type AdminState = {
  ok?: boolean;
  message?: string;
  fieldErrors?: Record<string, string>;
} | null;

/* ----------------------------------- auth ---------------------------------- */

export async function loginAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  if (isReadOnlyDemo()) {
    return { ok: false, message: 'Admin access is disabled in this demo.' };
  }
  const headerList = await headers();
  const ip = clientIpFromHeaders(headerList);
  const limit = rateLimit('admin_login', ip, 8, 15 * 60_000);
  if (!limit.ok) {
    return { ok: false, message: rateLimitMessage(limit.retryAfterSeconds) };
  }

  const email = cleanSingleLine(formData.get('email'), 254).toLowerCase();
  const password = typeof formData.get('password') === 'string' ? String(formData.get('password')) : '';

  if (!isEmail(email) || !password) {
    return { ok: false, message: 'အီးမေးလ်နှင့် စကားဝှက် ဖြည့်ပါ။' };
  }

  const allowed = isAllowedAdmin(email);
  const passwordOk = verifyPassword(password);
  if (!allowed || !passwordOk) {
    return { ok: false, message: 'အီးမေးလ် သို့မဟုတ် စကားဝှက် မမှန်ကန်ပါ။' };
  }

  const store = await cookies();
  store.set(SESSION_COOKIE, createSessionValue(email), sessionCookieOptions);
  recordAudit({
    actor: email,
    action: 'admin.login',
    entityType: 'session',
    summary: 'Administrator signed in',
  });
  redirect('/admin');
}

export async function logoutAction(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  redirect('/admin/login');
}

/* ---------------------------------- orders --------------------------------- */

export async function approveOrderAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const orderId = cleanSingleLine(formData.get('orderId'), 80);
  const result = await approveOrder(orderId, admin.email);
  revalidatePath('/admin');
  revalidatePath(`/admin/orders/${orderId}`);
  if (!result.ok) return { ok: false, message: result.error };
  if (result.alreadyApproved) {
    return { ok: true, message: 'ဤမှာယူမှုကို အတည်ပြုပြီးဖြစ်ပါသည်။ ထပ်မံအတည်ပြုခြင်း မပြုလုပ်ပါ။' };
  }
  return {
    ok: true,
    message:
      result.delivery === 'SENT'
        ? 'အတည်ပြုပြီးပါပြီ။ ဒေါင်းလုဒ်လင့်ကို အီးမေးလ်ဖြင့် ပို့ပြီးပါပြီ။'
        : 'အတည်ပြုပြီးပါပြီ၊ သို့သော် အီးမေးလ် ပို့ဆောင်မှု မအောင်မြင်ပါ။ အောက်တွင် ပြန်ပို့နိုင်ပါသည်။',
  };
}

export async function retryApprovalAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const orderId = cleanSingleLine(formData.get('orderId'), 80);
  const result = await retryApprovalEmail(orderId, admin.email);
  revalidatePath(`/admin/orders/${orderId}`);
  if (!result.ok) return { ok: false, message: result.error };
  return {
    ok: result.delivery === 'SENT',
    message:
      result.delivery === 'SENT'
        ? 'အီးမေးလ်ကို ပြန်ပို့ပြီးပါပြီ။ လင့်အသစ် ထုတ်ပေးထားပြီး ယခင်လင့် ပျက်ပြယ်သွားပါပြီ။'
        : 'ပြန်ပို့မှု မအောင်မြင်ပါ။ လင့်အသစ် ထုတ်ပေးထားပြီး ယခင်လင့် ပျက်ပြယ်သွားပါသည်။ ထပ်မံကြိုးစားပါ။',
  };
}

export async function rejectOrderAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const orderId = cleanSingleLine(formData.get('orderId'), 80);
  const reason = cleanMultiline(formData.get('reason'), 300);
  const result = await rejectOrder(orderId, admin.email, reason);
  revalidatePath('/admin');
  revalidatePath(`/admin/orders/${orderId}`);
  if (!result.ok) return { ok: false, message: result.error };
  return {
    ok: true,
    message:
      result.delivery === 'SENT'
        ? 'မှာယူမှုကို ပယ်ချပြီးပါပြီ။ အသိပေးအီးမေးလ် ပို့ပြီးပါပြီ။'
        : 'မှာယူမှုကို ပယ်ချပြီးပါပြီ။ အီးမေးလ် ပို့ဆောင်မှု မအောင်မြင်ပါ။',
  };
}

export async function cleanupReceiptsAction(_prev: AdminState, _formData: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const result = await cleanupExpiredReceipts(admin.email);
  revalidatePath('/admin/settings');
  return {
    ok: true,
    message: `ပြေစာ ${result.deleted} ခု ဖျက်ပြီးပါပြီ။ စောင့်ဆိုင်းနေသာ မှာယူမှု ${result.skippedPending} ခုကို မဖျက်ပါ။`,
  };
}

/* ----------------------------------- books --------------------------------- */

function isValidSlug(slug: string): boolean {
  return /^[a-z0-9][a-z0-9-]{1,78}[a-z0-9]$/.test(slug);
}

async function readPdf(formData: FormData, required: boolean): Promise<
  { ok: true; bytes: Buffer } | { ok: false; error?: string }
> {
  const file = formData.get('pdf');
  if (!(file instanceof File) || file.size === 0) {
    return required ? { ok: false, error: 'PDF ဖိုင် ရွေးချယ်ပေးပါ။' } : { ok: true, bytes: Buffer.alloc(0) };
  }
  if (file.size > MAX_PDF_BYTES) return { ok: false, error: 'PDF ဖိုင် ၂၅ MB ထက် မကျော်ရပါ။' };
  const bytes = Buffer.from(await file.arrayBuffer());
  if (bytes.subarray(0, 5).toString('ascii') !== '%PDF-') {
    return { ok: false, error: 'PDF ဖိုင် မမှန်ကန်ပါ။' };
  }
  return { ok: true, bytes };
}

export async function saveBookAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = cleanSingleLine(formData.get('id'), 80);
  const title = cleanSingleLine(formData.get('title'), 160);
  const slug = cleanSingleLine(formData.get('slug'), 80).toLowerCase();
  const subtitle = cleanSingleLine(formData.get('subtitle'), 200);
  const author = cleanSingleLine(formData.get('author'), 120);
  const description = cleanMultiline(formData.get('description'), 4000);
  const titleEn = cleanSingleLine(formData.get('title_en'), 160);
  const subtitleEn = cleanSingleLine(formData.get('subtitle_en'), 200);
  const authorEn = cleanSingleLine(formData.get('author_en'), 120);
  const descriptionEn = cleanMultiline(formData.get('description_en'), 4000);
  const chaptersEnRaw = cleanMultiline(formData.get('chapters_en'), 3000);
  const priceRaw = cleanSingleLine(formData.get('priceMmk'), 20);
  const chaptersRaw = cleanMultiline(formData.get('chapters'), 3000);
  const isPublished = formData.get('isPublished') === 'on' ? 1 : 0;

  const fieldErrors: Record<string, string> = {};
  if (title.length < 2) fieldErrors.title = 'စာအုပ်အမည် ဖြည့်ပါ။';
  if (!isValidSlug(slug)) fieldErrors.slug = 'Slug တွင် အင်္ဂလိပ်စာ၊ ဂဏန်းနှင့် - သာ သုံးပါ။';
  if (author.length < 2) fieldErrors.author = 'ရေးသားသူ အမည် ဖြည့်ပါ။';
  if (description.length < 10) fieldErrors.description = 'ဖော်ပြချက် အနည်းဆုံး ၁၀ လုံး ဖြည့်ပါ။';
  const price = Number.parseInt(priceRaw, 10);
  if (!Number.isFinite(price) || price < 0) fieldErrors.priceMmk = 'ဈေးနှုန်းကို ၀ သို့မဟုတ် အပေါင်းကိန်း ဖြည့်ပါ။';

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, message: 'အချက်အလက်များကို ပြန်လည်စစ်ဆေးပါ။', fieldErrors };
  }

  const existing = id ? getBookById(id) : null;
  if (id && !existing) return { ok: false, message: 'စာအုပ်ကို ရှာမတွေ့ပါ။' };

  const duplicate = getDb().prepare('SELECT id FROM books WHERE slug = ? AND id != ?').get(slug, id || '') as
    | { id: string }
    | undefined;
  if (duplicate) {
    return { ok: false, message: 'ဤ slug ကို အခြားစာအုပ်တွင် သုံးထားပါသည်။', fieldErrors: { slug: 'Slug ထပ်နေပါသည်။' } };
  }

  const pdf = await readPdf(formData, !existing);
  if (!pdf.ok) {
    return { ok: false, message: pdf.error, fieldErrors: { pdf: pdf.error ?? '' } };
  }

  let coverKey = existing?.cover_image_key ?? null;
  const coverFile = formData.get('cover');
  if (coverFile instanceof File && coverFile.size > 0) {
    if (coverFile.size > MAX_COVER_BYTES) {
      return { ok: false, message: 'မျက်နှာဖုံးပုံ ၄ MB ထက် မကျော်ရပါ။' };
    }
    const coverBytes = Buffer.from(await coverFile.arrayBuffer());
    const sniffed = sniffImage(coverBytes);
    if (!sniffed) {
      return { ok: false, message: 'မျက်နှာဖုံးပုံသည် JPEG, PNG သို့မဟုတ် WebP ဖြစ်ရပါမည်။' };
    }
    const nextKey = randomStorageKey('covers', sniffed.ext);
    await storage.put(nextKey, coverBytes, sniffed.mime);
    if (coverKey) await storage.delete(coverKey);
    coverKey = nextKey;
  }

  let coverKeyEn = existing?.cover_image_key_en ?? null;
  const coverEnFile = formData.get('cover_en');
  if (coverEnFile instanceof File && coverEnFile.size > 0) {
    if (coverEnFile.size > MAX_COVER_BYTES) {
      return { ok: false, message: 'English မျက်နှာဖုံးပုံ ၄ MB ထက် မကျော်ရပါ။' };
    }
    const coverEnBytes = Buffer.from(await coverEnFile.arrayBuffer());
    const sniffedEn = sniffImage(coverEnBytes);
    if (!sniffedEn) {
      return { ok: false, message: 'English မျက်နှာဖုံးပုံသည် JPEG, PNG သို့မဟုတ် WebP ဖြစ်ရပါမည်။' };
    }
    const nextKeyEn = randomStorageKey('covers', sniffedEn.ext);
    await storage.put(nextKeyEn, coverEnBytes, sniffedEn.mime);
    if (coverKeyEn) await storage.delete(coverKeyEn);
    coverKeyEn = nextKeyEn;
  }

  let pdfKey = existing?.pdf_storage_key ?? '';
  if (pdf.ok && pdf.bytes.length > 0) {
    const nextKey = randomStorageKey('pdfs', 'pdf');
    await storage.put(nextKey, pdf.bytes, 'application/pdf');
    if (existing?.pdf_storage_key) await storage.delete(existing.pdf_storage_key);
    pdfKey = nextKey;
  }

  const chapters = chaptersRaw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const chaptersEn = chaptersEnRaw
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);

  const now = nowIso();
  if (existing) {
    getDb()
      .prepare(
        `UPDATE books SET slug=?, title=?, subtitle=?, author=?, description=?, price_mmk=?,
           cover_image_key=?, pdf_storage_key=?, chapters_json=?, is_published=?, updated_at=?,
           title_en=?, subtitle_en=?, author_en=?, description_en=?, chapters_json_en=?,
           cover_image_key_en=? WHERE id=?`,
      )
      .run(
        slug,
        title,
        subtitle || null,
        author,
        description,
        price,
        coverKey,
        pdfKey,
        chapters.length ? JSON.stringify(chapters) : null,
        isPublished,
        now,
        titleEn || null,
        subtitleEn || null,
        authorEn || null,
        descriptionEn || null,
        chaptersEn.length ? JSON.stringify(chaptersEn) : null,
        coverKeyEn,
        existing.id,
      );
    recordAudit({
      actor: admin.email,
      action: 'book.updated',
      entityType: 'book',
      entityId: existing.id,
      summary: `Book "${title}" updated${isPublished ? ' (published)' : ' (unpublished)'}`,
    });
  } else {
    const bookId = newId('book');
    getDb()
      .prepare(
        `INSERT INTO books (id, slug, title, subtitle, author, description, price_mmk, cover_image_key,
           pdf_storage_key, chapters_json, is_published, is_archived, created_at, updated_at,
           title_en, subtitle_en, author_en, description_en, chapters_json_en, cover_image_key_en)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(
        bookId,
        slug,
        title,
        subtitle || null,
        author,
        description,
        price,
        coverKey,
        pdfKey,
        chapters.length ? JSON.stringify(chapters) : null,
        isPublished,
        now,
        now,
        titleEn || null,
        subtitleEn || null,
        authorEn || null,
        descriptionEn || null,
        chaptersEn.length ? JSON.stringify(chaptersEn) : null,
        coverKeyEn,
      );
    recordAudit({
      actor: admin.email,
      action: 'book.created',
      entityType: 'book',
      entityId: bookId,
      summary: `Book "${title}" created`,
    });
  }

  revalidatePath('/');
  revalidatePath('/admin/books');
  revalidatePath(`/books/${slug}`);
  redirect('/admin/books?saved=1');
}

export async function setBookStateAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = cleanSingleLine(formData.get('id'), 80);
  const action = cleanSingleLine(formData.get('action'), 20);
  const book = getBookById(id);
  if (!book) redirect('/admin/books');

  if (action === 'publish') {
    getDb().prepare('UPDATE books SET is_published = 1, is_archived = 0, updated_at = ? WHERE id = ?').run(nowIso(), id);
    recordAudit({ actor: admin.email, action: 'book.published', entityType: 'book', entityId: id, summary: `Book "${book.title}" published` });
  } else if (action === 'unpublish') {
    getDb().prepare('UPDATE books SET is_published = 0, updated_at = ? WHERE id = ?').run(nowIso(), id);
    recordAudit({ actor: admin.email, action: 'book.unpublished', entityType: 'book', entityId: id, summary: `Book "${book.title}" unpublished` });
  } else if (action === 'archive') {
    getDb().prepare('UPDATE books SET is_published = 0, is_archived = 1, updated_at = ? WHERE id = ?').run(nowIso(), id);
    recordAudit({ actor: admin.email, action: 'book.archived', entityType: 'book', entityId: id, summary: `Book "${book.title}" archived` });
  } else if (action === 'restore') {
    getDb().prepare('UPDATE books SET is_archived = 0, updated_at = ? WHERE id = ?').run(nowIso(), id);
    recordAudit({ actor: admin.email, action: 'book.restored', entityType: 'book', entityId: id, summary: `Book "${book.title}" restored` });
  }

  revalidatePath('/');
  revalidatePath('/admin/books');
  redirect('/admin/books');
}

/* -------------------------------- payments --------------------------------- */

export async function savePaymentMethodAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const id = cleanSingleLine(formData.get('id'), 80);
  const providerName = cleanSingleLine(formData.get('providerName'), 80);
  const accountName = cleanSingleLine(formData.get('accountName'), 100);
  const accountNameEn = cleanSingleLine(formData.get('accountNameEn'), 100);
  const accountNumber = cleanSingleLine(formData.get('accountNumber'), 60);
  const sortOrder = Number.parseInt(cleanSingleLine(formData.get('sortOrder'), 10) || '0', 10) || 0;
  const isActive = formData.get('isActive') === 'on' ? 1 : 0;

  if (!providerName || !accountName || !accountNumber) {
    return { ok: false, message: 'ဘဏ်/ဝေါလက် အမည်၊ အကောင့်အမည်နှင့် အကောင့်နံပါတ် အားလုံး ဖြည့်ပါ။' };
  }

  const now = nowIso();
  if (id) {
    getDb()
      .prepare(
        'UPDATE payment_methods SET provider_name=?, account_name=?, account_name_en=?, account_number=?, is_active=?, sort_order=?, updated_at=? WHERE id=?',
      )
      .run(providerName, accountName, accountNameEn || null, accountNumber, isActive, sortOrder, now, id);
    recordAudit({ actor: admin.email, action: 'payment.updated', entityType: 'payment_method', entityId: id, summary: `Payment method "${providerName}" updated` });
  } else {
    const newIdValue = newId('pay');
    getDb()
      .prepare(
        `INSERT INTO payment_methods (id, provider_name, account_name, account_name_en, account_number, is_active, sort_order, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(newIdValue, providerName, accountName, accountNameEn || null, accountNumber, isActive, sortOrder, now, now);
    recordAudit({ actor: admin.email, action: 'payment.created', entityType: 'payment_method', entityId: newIdValue, summary: `Payment method "${providerName}" created` });
  }

  revalidatePath('/admin/payments');
  revalidatePath('/');
  return { ok: true, message: 'ငွေပေးချေမှု နည်းလမ်းကို သိမ်းပြီးပါပြီ။' };
}

export async function togglePaymentMethodAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const id = cleanSingleLine(formData.get('id'), 80);
  const row = getDb().prepare('SELECT * FROM payment_methods WHERE id = ?').get(id) as
    | { id: string; provider_name: string; is_active: number }
    | undefined;
  if (!row) redirect('/admin/payments');
  const next = row.is_active === 1 ? 0 : 1;
  getDb().prepare('UPDATE payment_methods SET is_active = ?, updated_at = ? WHERE id = ?').run(next, nowIso(), id);
  recordAudit({
    actor: admin.email,
    action: next ? 'payment.activated' : 'payment.deactivated',
    entityType: 'payment_method',
    entityId: id,
    summary: `Payment method "${row.provider_name}" ${next ? 'activated' : 'deactivated'}`,
  });
  revalidatePath('/admin/payments');
  revalidatePath('/');
  redirect('/admin/payments');
}

/* --------------------------------- settings -------------------------------- */

export async function saveSettingsAction(_prev: AdminState, formData: FormData): Promise<AdminState> {
  const admin = await requireAdmin();
  const storeName = cleanSingleLine(formData.get('store_name'), 120);
  const tagline = cleanSingleLine(formData.get('store_tagline'), 160);
  const intro = cleanMultiline(formData.get('store_intro'), 1200);
  const authorName = cleanSingleLine(formData.get('store_author_name'), 120);
  const storeNameEn = cleanSingleLine(formData.get('store_name_en'), 120);
  const taglineEn = cleanSingleLine(formData.get('store_tagline_en'), 160);
  const introEn = cleanMultiline(formData.get('store_intro_en'), 1200);
  const authorNameEn = cleanSingleLine(formData.get('store_author_name_en'), 120);
  const retention = Number.parseInt(cleanSingleLine(formData.get('receipt_retention_days'), 10), 10);

  if (!storeName || !intro) {
    return { ok: false, message: 'ဆိုင်အမည်နှင့် မိတ်ဆက် စာသား ဖြည့်ပါ။' };
  }
  if (!Number.isFinite(retention) || retention < 1 || retention > 3650) {
    return { ok: false, message: 'ပြေစာ သိမ်းဆည်းကာလကို ၁ ရက်မှ ၃၆၅၀ ရက်အတွင်း သတ်မှတ်ပါ။' };
  }

  updateSettings({
    store_name: storeName,
    store_tagline: tagline,
    store_intro: intro,
    store_author_name: authorName,
    store_name_en: storeNameEn,
    store_tagline_en: taglineEn,
    store_intro_en: introEn,
    store_author_name_en: authorNameEn,
    receipt_retention_days: String(retention),
    admin_email_enabled: formData.get('admin_email_enabled') === 'on' ? 'true' : 'false',
    telegram_enabled: formData.get('telegram_enabled') === 'on' ? 'true' : 'false',
    telegram_basic_alert_only: formData.get('telegram_basic_alert_only') === 'on' ? 'true' : 'false',
  });

  recordAudit({
    actor: admin.email,
    action: 'settings.updated',
    entityType: 'settings',
    summary: `Store settings updated (retention ${retention} days, email ${formData.get('admin_email_enabled') === 'on' ? 'on' : 'off'})`,
  });

  revalidatePath('/');
  revalidatePath('/admin/settings');
  return { ok: true, message: 'ဆက်တင်များကို သိမ်းပြီးပါပြီ။' };
}
