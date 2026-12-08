import { signPayload, safeEqual } from './tokens';

const TTL_MS = 10 * 60 * 1000;

function secret(): string {
  const value = process.env.AUTH_SECRET;
  if (!value) throw new Error('AUTH_SECRET missing');
  return value;
}

/**
 * Short-lived, signed receipt preview URL. Only meaningful together with an
 * authenticated admin session; the signature bounds the lifetime to 10 minutes.
 */
export function receiptPreviewUrl(orderId: string): string {
  const exp = Date.now() + TTL_MS;
  const sig = signPayload(`${orderId}.${exp}`, secret());
  return `/api/admin/receipts/${encodeURIComponent(orderId)}?exp=${exp}&sig=${encodeURIComponent(sig)}`;
}

export function verifyReceiptSignature(orderId: string, exp: string, sig: string): boolean {
  const expiry = Number.parseInt(exp, 10);
  if (!Number.isFinite(expiry) || expiry < Date.now()) return false;
  return safeEqual(sig, signPayload(`${orderId}.${expiry}`, secret()));
}
