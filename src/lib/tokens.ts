import crypto from 'node:crypto';

/**
 * 256 bits of CSPRNG entropy, URL-safe. This is the only form of download
 * credential the app issues — never a sequential id or a short numeric code.
 */
export function generateDownloadToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

/** Only the hash is ever persisted. */
export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token, 'utf8').digest('hex');
}

/** Constant-time comparison for equal-length secrets (hashes, passwords). */
export function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function signPayload(payload: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(payload, 'utf8').digest('base64url');
}

const ORDER_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Random, human-transcribable order number (~59 bits). Not sequential, so it
 * cannot be used to enumerate other customers' orders.
 */
export function generateOrderNumber(): string {
  const bytes = crypto.randomBytes(12);
  let raw = '';
  for (let i = 0; i < 12; i += 1) raw += ORDER_ALPHABET[bytes[i] % ORDER_ALPHABET.length];
  return `MGB-${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
}

/** Attachment filename derived from the snapshot title, never from a path. */
export function safeFilename(title: string): string {
  const cleaned = title
    .normalize('NFC')
    .replace(/[\\/:*?"<>|\r\n]+/g, ' ')
    .trim()
    .slice(0, 80);
  return `${cleaned || 'book'}.pdf`;
}
