'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { translate } from '@/lib/i18n';
import { getLocale } from '@/lib/locale';
import { createOrder } from '@/lib/orders';
import { clientIpFromHeaders, rateLimit, rateLimitMessage } from '@/lib/ratelimit';
import { verifyTurnstile } from '@/lib/turnstile';
import { isReadOnlyDemo } from '@/lib/demo';
import {
  cleanMultiline,
  cleanSingleLine,
  isEmail,
  isPhone,
  validateReceipt,
} from '@/lib/validation';

export type OrderFormState = {
  errors: Record<string, string>;
  message?: string;
  values?: {
    name: string;
    phone: string;
    email: string;
    notes: string;
    paymentMethodId: string;
  };
} | null;

export async function createOrderAction(
  _prev: OrderFormState,
  formData: FormData,
): Promise<OrderFormState> {
  if (isReadOnlyDemo()) {
    return { errors: {}, message: 'Online ordering is disabled in this demo.' };
  }
  const headerList = await headers();
  const ip = clientIpFromHeaders(headerList);
  const locale = await getLocale();
  const limit = rateLimit('order_create', ip, 5, 15 * 60_000);
  if (!limit.ok) {
    return { errors: {}, message: rateLimitMessage(limit.retryAfterSeconds, locale) };
  }

  const bookSlug = cleanSingleLine(formData.get('bookSlug'), 120);
  const name = cleanSingleLine(formData.get('name'), 80);
  const phone = cleanSingleLine(formData.get('phone'), 24);
  const email = cleanSingleLine(formData.get('email'), 254).toLowerCase();
  const notes = cleanMultiline(formData.get('notes'), 500);
  const paymentMethodId = cleanSingleLine(formData.get('paymentMethodId'), 80);

  const errors: Record<string, string> = {};
  if (name.length < 2) errors.name = translate(locale, 'အမည် အနည်းဆုံး ၂ လုံး ဖြည့်ပေးပါ။');
  if (!isPhone(phone)) {
    errors.phone = translate(locale, 'ဖုန်းနံပါတ်ကို မှန်ကန်စွာ ဖြည့်ပါ။ ဥပမာ 09xxxxxxxxx');
  }
  if (!isEmail(email)) errors.email = translate(locale, 'မှန်ကန်သော အီးမေးလ်လိပ်စာ ဖြည့်ပါ။');
  if (!paymentMethodId) errors.paymentMethodId = translate(locale, 'ငွေပေးချေမှု နည်းလမ်း ရွေးပါ။');
  if (notes.length > 500) errors.notes = translate(locale, 'မှတ်ချက် ၅၀၀ လုံးထက် မကျော်ရပါ။');

  const values = { name, phone, email, notes, paymentMethodId };

  const turnstileToken = formData.get('cf-turnstile-response');
  const human = await verifyTurnstile(
    typeof turnstileToken === 'string' ? turnstileToken : null,
    ip,
  );
  if (!human) {
    return {
      errors,
      message: translate(locale, 'လုံခြုံရေး စစ်ဆေးမှု မအောင်မြင်ပါ။ ထပ်မံကြိုးစားပါ။'),
      values,
    };
  }

  const receipt = await validateReceipt(formData.get('receipt'));
  if (!receipt.ok) {
    errors.receipt =
      locale === 'en' ? translate(locale, receipt.error) : receipt.error;
  }

  if (Object.keys(errors).length > 0 || !receipt.ok) {
    return { errors, values };
  }

  let orderNumber: string;
  try {
    const result = await createOrder({
      bookSlug,
      name,
      phone,
      email,
      notes,
      paymentMethodId,
      locale,
      receipt,
    });
    if (!result.ok) {
      return { errors: {}, message: translate(locale, result.error), values };
    }
    orderNumber = result.orderNumber;
  } catch (error) {
    console.error('createOrder failed', error instanceof Error ? error.message : 'unknown');
    return {
      errors: {},
      message: translate(locale, 'မှာယူမှု မအောင်မြင်ပါ။ ခဏနေပြီး ထပ်မံကြိုးစားပါ။'),
      values,
    };
  }

  redirect(`/orders/${orderNumber}`);
}
