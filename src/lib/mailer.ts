import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import { dataPath, nowIso } from './db';
import { formatDateTime, formatMmk } from './format';

export type MailMessage = {
  to: string;
  subject: string;
  html: string;
  text: string;
};

export type MailResult = {
  ok: boolean;
  id: string;
  error?: string;
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
}

/**
 * Demo mail adapter. Writes the rendered message to DATA_DIR/mail so the flow
 * is fully observable offline. The production adapter is Supabase/Resend and
 * implements the same sendMail contract (see docs/PRODUCTION_MIGRATION.md).
 */
export async function sendMail(message: MailMessage): Promise<MailResult> {
  const id = `mail_${crypto.randomUUID()}`;

  if (process.env.MAIL_FAIL_TEST === '1') {
    return {
      ok: false,
      id,
      error: 'SMTP 550: simulated delivery failure (MAIL_FAIL_TEST=1)',
    };
  }

  try {
    await fs.mkdir(dataPath('mail'), { recursive: true });
    const header = [
      `To: ${message.to}`,
      `Subject: ${message.subject}`,
      `Date: ${nowIso()}`,
      'X-Demo-Mailer: file',
    ].join('\n');
    await fs.writeFile(dataPath('mail', `${id}.html`), message.html, 'utf8');
    await fs.writeFile(dataPath('mail', `${id}.txt`), `${header}\n\n${message.text}`, 'utf8');
    return { ok: true, id };
  } catch (error) {
    return { ok: false, id, error: error instanceof Error ? error.message : 'Unknown mail error' };
  }
}

type LayoutInput = {
  storeName: string;
  heading: string;
  bodyHtml: string;
  footer?: string;
};

function layout({ storeName, heading, bodyHtml, footer }: LayoutInput): string {
  return `<!doctype html>
<html lang="my">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:24px;background:#f4f7f6;font-family:'Myanmar Text','Noto Sans Myanmar',sans-serif;color:#111827;">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e3e8e6;border-radius:16px;overflow:hidden;">
    <div style="padding:20px 24px;border-bottom:1px solid #eef2f0;">
      <div style="font-size:13px;letter-spacing:.04em;color:#6b7280;">${escapeHtml(storeName)}</div>
    </div>
    <div style="padding:28px 24px;">
      <h1 style="margin:0 0 18px;font-size:20px;line-height:1.9;font-weight:600;">${escapeHtml(heading)}</h1>
      <div style="font-size:15px;line-height:2;color:#1f2937;">${bodyHtml}</div>
    </div>
    <div style="padding:16px 24px;border-top:1px solid #eef2f0;font-size:12px;line-height:1.9;color:#6b7280;">
      ${footer ?? 'ဤအီးမေးလ်သည် အလိုအလျောက် ပို့ဆောင်ထားခြင်း ဖြစ်ပါသည်။ ပြန်ကြားရန် မလိုအပ်ပါ။'}
    </div>
  </div>
</body>
</html>`;
}

function detailRow(label: string, value: string): string {
  return `<tr>
    <td style="padding:6px 0;color:#6b7280;font-size:13px;width:42%;vertical-align:top;">${escapeHtml(label)}</td>
    <td style="padding:6px 0;font-size:14px;color:#111827;">${escapeHtml(value)}</td>
  </tr>`;
}

function detailsTable(rows: Array<[string, string]>): string {
  return `<table role="presentation" style="width:100%;border-collapse:collapse;margin:16px 0;">${rows
    .map(([label, value]) => detailRow(label, value))
    .join('')}</table>`;
}

export function orderReceivedEmail(input: {
  storeName: string;
  customerName: string;
  orderNumber: string;
  bookTitle: string;
  priceMmk: number;
}): MailMessage {
  const bodyHtml = `
    <p style="margin:0 0 12px;">မင်္ဂလာပါ ${escapeHtml(input.customerName)}၊</p>
    <p style="margin:0 0 12px;">သင့်မှာယူမှုကို လက်ခံရရှိပါသည်။ ငွေလွှဲပြေစာကို စစ်ဆေးအတည်ပြုပြီးပါက ဒေါင်းလုဒ်လင့်ကို ဤအီးမေးလ်သို့ ပို့ပေးပါမည်။</p>
    ${detailsTable([
      ['မှာယူမှုအမှတ်', input.orderNumber],
      ['စာအုပ်', input.bookTitle],
      ['ကျသင့်ငွေ', formatMmk(input.priceMmk)],
    ])}
    <p style="margin:0 0 8px;color:#4b5563;font-size:14px;">အခြေအနေ စစ်ဆေးရန် မှာယူမှုအမှတ်နှင့် ဤအီးမေးလ်လိပ်စာကို တွဲဖက်အသုံးပြုပါ။</p>
    <p style="margin:0;"><a href="${siteUrl()}/check-order" style="color:#0f766e;">မှာယူမှု အခြေအနေ စစ်ဆေးရန်</a></p>
  `;
  return {
    to: '',
    subject: `မှာယူမှု လက်ခံရရှိပါသည် — ${input.orderNumber}`,
    html: layout({ storeName: input.storeName, heading: 'မှာယူမှု လက်ခံရရှိပါသည်', bodyHtml }),
    text: `မင်္ဂလာပါ ${input.customerName}၊\n\nသင့်မှာယူမှုကို လက်ခံရရှိပါသည်။\n\nမှာယူမှုအမှတ်: ${input.orderNumber}\nစာအုပ်: ${input.bookTitle}\nကျသင့်ငွေ: ${formatMmk(input.priceMmk)}\n\nအခြေအနေ စစ်ဆေးရန်: ${siteUrl()}/check-order\n`,
  };
}

export function adminNewOrderEmail(input: {
  storeName: string;
  orderNumber: string;
  bookTitle: string;
  priceMmk: number;
  createdAt: string;
  basicAlertOnly: boolean;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  notes?: string | null;
}): MailMessage {
  const rows: Array<[string, string]> = [
    ['မှာယူမှုအမှတ်', input.orderNumber],
    ['စာအုပ်', input.bookTitle],
    ['ကျသင့်ငွေ', formatMmk(input.priceMmk)],
    ['အချိန်', `${formatDateTime(input.createdAt)} (Asia/Yangon)`],
  ];
  if (!input.basicAlertOnly) {
    rows.push(['ဝယ်ယူသူ', input.customerName ?? '—']);
    rows.push(['အီးမေးလ်', input.customerEmail ?? '—']);
    rows.push(['ဖုန်း', input.customerPhone ?? '—']);
    if (input.notes) rows.push(['မှတ်ချက်', input.notes]);
  }
  const bodyHtml = `
    <p style="margin:0 0 12px;">မှာယူမှုအသစ် ရောက်ရှိပါသည်။ ငွေလွှဲပြေစာကို စစ်ဆေးရန် အုပ်ချုပ်သူ ဧရိယာသို့ ဝင်ရောက်ပါ။</p>
    ${detailsTable(rows)}
    <p style="margin:0;"><a href="${siteUrl()}/admin" style="color:#0f766e;">အုပ်ချုပ်သူ မှာယူမှုစာရင်း</a></p>
    ${input.basicAlertOnly ? '<p style="margin:14px 0 0;color:#6b7280;font-size:12px;">အသေးစိတ်အချက်အလက် မပါဝင်သော အခြေခံအသိပေးချက် ဖြစ်ပါသည်။</p>' : ''}
  `;
  return {
    to: '',
    subject: `မှာယူမှုအသစ် — ${input.orderNumber}`,
    html: layout({ storeName: input.storeName, heading: 'မှာယူမှုအသစ်', bodyHtml }),
    text: `မှာယူမှုအသစ်\n\n${rows.map(([k, v]) => `${k}: ${v}`).join('\n')}\n\n${siteUrl()}/admin\n`,
  };
}

export function approvalEmail(input: {
  storeName: string;
  customerName: string;
  orderNumber: string;
  bookTitle: string;
  downloadUrl: string;
}): MailMessage {
  const bodyHtml = `
    <p style="margin:0 0 12px;">မင်္ဂလာပါ ${escapeHtml(input.customerName)}၊</p>
    <p style="margin:0 0 12px;">သင့်ငွေလွှဲမှုကို အတည်ပြုပြီးပါပြီ။ သင့်စာအုပ်ကို အောက်ပါလင့်မှ ဒေါင်းလုဒ်ရယူနိုင်ပါသည်။</p>
    ${detailsTable([
      ['မှာယူမှုအမှတ်', input.orderNumber],
      ['စာအုပ်', input.bookTitle],
    ])}
    <p style="margin:20px 0;">
      <a href="${input.downloadUrl}" style="display:inline-block;background:#111827;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:10px;font-size:14px;">စာအုပ် ဒေါင်းလုဒ်ရယူရန်</a>
    </p>
    <p style="margin:0 0 8px;color:#4b5563;font-size:13px;">ဤလင့်သည် သင့်အတွက်သာ ဖြစ်ပါသည်။ မည်သူ့ကိုမျှ မမျှဝေပါနှင့်။ မှာယူမှုအခြေအနေ ထပ်မံစစ်ဆေးတိုင်း လင့်အသစ် ထွက်ပေါ်ပြီး ယခင်လင့် အလိုအလျောက် ပျက်ပြယ်သွားပါမည်။</p>
    <p style="margin:0;color:#4b5563;font-size:13px;">လင့် အလုပ်မလုပ်တော့ပါက ${siteUrl()}/check-order တွင် မှာယူမှုအမှတ်နှင့် အီးမေးလ်ဖြင့် လင့်အသစ် ရယူနိုင်ပါသည်။</p>
  `;
  return {
    to: '',
    subject: `သင့်စာအုပ် ဒေါင်းလုဒ် ရရှိနိုင်ပါပြီ — ${input.orderNumber}`,
    html: layout({ storeName: input.storeName, heading: 'ဒေါင်းလုဒ် ရရှိနိုင်ပါပြီ', bodyHtml }),
    text: `မင်္ဂလာပါ ${input.customerName}၊\n\nသင့်ငွေလွှဲမှုကို အတည်ပြုပြီးပါပြီ။\n\nမှာယူမှုအမှတ်: ${input.orderNumber}\nစာအုပ်: ${input.bookTitle}\n\nဒေါင်းလုဒ်လင့်: ${input.downloadUrl}\n\nဤလင့်သည် သင့်အတွက်သာ ဖြစ်ပါသည်။ မမျှဝေပါနှင့်။\n`,
  };
}

export function rejectionEmail(input: {
  storeName: string;
  customerName: string;
  orderNumber: string;
  bookTitle: string;
  reason?: string | null;
}): MailMessage {
  const reasonBlock = input.reason
    ? `<p style="margin:0 0 12px;">အကြောင်းပြချက် — ${escapeHtml(input.reason)}</p>`
    : '';
  const bodyHtml = `
    <p style="margin:0 0 12px;">မင်္ဂလာပါ ${escapeHtml(input.customerName)}၊</p>
    <p style="margin:0 0 12px;">သင့်မှာယူမှုကို အတည်ပြုနိုင်ခြင်း မရှိပါ။ ငွေလွှဲပြေစာကို ပြန်လည်စစ်ဆေးပြီး ဆက်သွယ်ပေးပါ။</p>
    ${detailsTable([
      ['မှာယူမှုအမှတ်', input.orderNumber],
      ['စာအုပ်', input.bookTitle],
    ])}
    ${reasonBlock}
  `;
  return {
    to: '',
    subject: `မှာယူမှု အခြေအနေ — ${input.orderNumber}`,
    html: layout({ storeName: input.storeName, heading: 'မှာယူမှု အခြေအနေ', bodyHtml }),
    text: `မင်္ဂလာပါ ${input.customerName}၊\n\nသင့်မှာယူမှုကို အတည်ပြုနိုင်ခြင်း မရှိပါ။\n\nမှာယူမှုအမှတ်: ${input.orderNumber}\nစာအုပ်: ${input.bookTitle}\n${input.reason ? `အကြောင်းပြချက်: ${input.reason}\n` : ''}`,
  };
}
