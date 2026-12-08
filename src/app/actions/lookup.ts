'use server';

import { headers } from 'next/headers';
import { lookupOrder } from '@/lib/orders';
import { getLocale } from '@/lib/locale';
import { translate } from '@/lib/i18n';
import { clientIpFromHeaders, rateLimit, rateLimitMessage } from '@/lib/ratelimit';
import { cleanSingleLine, isEmail } from '@/lib/validation';
import type { OrderStatus } from '@/lib/store';

export type LookupState = {
  ok: boolean;
  message?: string;
  result?: {
    orderNumber: string;
    bookTitle: string;
    status: OrderStatus;
    downloadPath?: string;
  };
} | null;

export async function lookupOrderAction(
  _prev: LookupState,
  formData: FormData,
): Promise<LookupState> {
  const headerList = await headers();
  const ip = clientIpFromHeaders(headerList);
  const locale = await getLocale();

  const ipLimit = rateLimit('lookup_ip', ip, 8, 10 * 60_000);
  if (!ipLimit.ok) {
    return { ok: false, message: rateLimitMessage(ipLimit.retryAfterSeconds, locale) };
  }

  const orderNumber = cleanSingleLine(formData.get('orderNumber'), 40).toUpperCase();
  const email = cleanSingleLine(formData.get('email'), 254).toLowerCase();

  if (!orderNumber || !email) {
    return {
      ok: false,
      message: translate(locale, 'မှာယူမှုအမှတ်နှင့် အီးမေးလ် နှစ်ခုလုံး ဖြည့်ပါ။'),
    };
  }
  if (!isEmail(email)) {
    return {
      ok: false,
      message: translate(locale, 'မှန်ကန်သော အီးမေးလ်လိပ်စာ ဖြည့်ပါ။'),
    };
  }

  // Secondary limiter keyed on the order number. Higher ceiling than the IP
  // limit so an attacker cannot trivially lock a real customer out.
  const orderLimit = rateLimit('lookup_order', orderNumber, 20, 10 * 60_000);
  if (!orderLimit.ok) {
    return { ok: false, message: rateLimitMessage(orderLimit.retryAfterSeconds, locale) };
  }

  const result = lookupOrder(orderNumber, email, locale);
  if (!result.ok) {
    return { ok: false, message: result.message };
  }

  return {
    ok: true,
    result: {
      orderNumber: result.orderNumber,
      bookTitle: result.bookTitle,
      status: result.status,
      downloadPath: result.downloadPath,
    },
  };
}
