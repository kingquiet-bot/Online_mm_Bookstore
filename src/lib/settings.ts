import { getDb } from './db';

export const SETTING_DEFAULTS: Record<string, string> = {
  store_name: 'မင်္ဂလာ စာအုပ်တိုက်',
  store_tagline: 'မြန်မာစာဖတ်သူများအတွက် ဒစ်ဂျစ်တယ် စာအုပ်ဆိုင်',
  store_intro:
    'ကျွန်ုပ်တို့သည် မြန်မာစာအုပ်များကို PDF ပုံစံဖြင့် ရောင်းချပေးနေပါသည်။ ငွေလွှဲပြေစာ တင်သွင်းပြီး အတည်ပြုချက် ရရှိသည်နှင့် သင့်စာအုပ်ကို လုံခြုံစွာ ဒေါင်းလုဒ်ရယူနိုင်ပါသည်။',
  store_author_name: 'မောင်စံရှိန်',
  store_name_en: 'Mingala Book House',
  store_tagline_en: 'A digital bookshop for Myanmar readers',
  store_intro_en:
    'We sell Myanmar books as downloadable PDFs. Submit your transfer receipt, and once it is verified you can download your book securely.',
  store_author_name_en: 'Mg San Shein',
  receipt_retention_days: '90',
  admin_email_enabled: 'true',
  telegram_enabled: 'false',
  telegram_basic_alert_only: 'true',
};

export function getSettings(): Record<string, string> {
  const rows = getDb().prepare('SELECT key, value FROM settings').all() as Array<{
    key: string;
    value: string;
  }>;
  const values = { ...SETTING_DEFAULTS };
  for (const row of rows) values[row.key] = row.value;
  return values;
}

export function getSetting(key: string): string {
  return getSettings()[key] ?? '';
}

export function getBoolSetting(key: string): boolean {
  return getSetting(key) === 'true';
}

export function updateSettings(entries: Record<string, string>): void {
  const db = getDb();
  const statement = db.prepare(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
  );
  for (const [key, value] of Object.entries(entries)) {
    statement.run(key, value);
  }
}

export function receiptRetentionDays(): number {
  const parsed = Number.parseInt(getSetting('receipt_retention_days'), 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 90;
}
