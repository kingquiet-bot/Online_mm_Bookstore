import { MAX_RECEIPT_BYTES, sniffImage } from './storage';

export type FieldErrors = Record<string, string>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^[0-9+\-()\s]{6,20}$/;

export function cleanSingleLine(value: FormDataEntryValue | null, max: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/[\r\n\t]+/g, ' ').trim().slice(0, max);
}

export function cleanMultiline(value: FormDataEntryValue | null, max: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\r\n/g, '\n').trim().slice(0, max);
}

export function isEmail(value: string): boolean {
  return value.length <= 254 && EMAIL_RE.test(value);
}

export function isPhone(value: string): boolean {
  if (!PHONE_RE.test(value)) return false;
  const digits = value.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

export type ReceiptCheck =
  | { ok: true; bytes: Buffer; mime: string; ext: string }
  | { ok: false; error: string };

/**
 * Server-side receipt validation: size first, then magic bytes. Browser MIME
 * types and file extensions are never trusted.
 */
export async function validateReceipt(file: FormDataEntryValue | null): Promise<ReceiptCheck> {
  if (!(file instanceof File) || file.size === 0) {
    return { ok: false, error: 'ငွေလွှဲပြေစာ ပုံ ရွေးချယ်ပေးပါ။' };
  }
  if (file.size > MAX_RECEIPT_BYTES) {
    return { ok: false, error: 'ပုံအရွယ်အစား ၅ MB ထက် မကျော်ရပါ။' };
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  const sniffed = sniffImage(bytes);
  if (!sniffed) {
    return { ok: false, error: 'JPEG, PNG သို့မဟုတ် WebP ပုံသာ လက်ခံပါသည်။' };
  }
  return { ok: true, bytes, mime: sniffed.mime, ext: sniffed.ext };
}
