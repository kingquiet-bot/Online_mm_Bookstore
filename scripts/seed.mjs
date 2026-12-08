#!/usr/bin/env node
/**
 * Seeds the demo database. Safe to re-run: it resets demo tables first.
 * Usage: npm run seed   (run `python scripts/make_assets.py` once beforehand)
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const root = process.cwd();
const dataDir = path.resolve(root, process.env.DATA_DIR || './data');
fs.mkdirSync(dataDir, { recursive: true });

const dbPath = path.join(dataDir, 'bookstore.db');
const db = new DatabaseSync(dbPath);
db.exec(fs.readFileSync(path.join(root, 'db', 'schema.sql'), 'utf8'));

const now = new Date().toISOString();
const iso = (offsetDays) => new Date(Date.now() + offsetDays * 86400000).toISOString();

const BOOKS = [
  {
    slug: 'yangon-evenings',
    title: 'ရန်ကုန်၏ ညနေခင်းများ',
    subtitle: 'ဝတ္ထုတို ခြောက်ပုဒ်',
    author: 'နန်းသီတာ',
    price: 8500,
    description:
      'ရန်ကုန်မြို့၏ ညနေခင်းများတွင် ဖြစ်ပေါ်သော လူတစ်ဦးချင်းစီ၏ ဇာတ်လမ်းတိုများ။ မြို့တော်၏ အရိပ်နှင့် အလင်းကြားတွင် ရှင်သန်နေသူများကို နူးညံ့သော စကားဖြင့် ရေးသားထားသည်။',
    chapters: [
      'ညနေ ၅ နာရီ',
      'မြို့တော်၏ အရိပ်',
      'မိုးရွာသော လမ်း',
      'ဆိပ်ကမ်းကို မျှော်ကြည့်ခြင်း',
      'နောက်ဆုံး ဘတ်စ်ကား',
      'အိမ်အပြန်',
    ],
  },
  {
    slug: 'everyday-burmese',
    title: 'တစ်နေ့တာ မြန်မာစာ',
    subtitle: 'နေ့စဉ်သုံး ဘာသာစကား လေ့လာရေး',
    author: 'ဒေါက်တာမျိုးသန့်',
    price: 12000,
    description:
      'မြန်မာစကားကို နေ့စဉ်ဘဝတွင် ပိုမို သဘာဝကျစွာ အသုံးပြုနိုင်ရန် ရေးသားထားသော လက်စွဲစာအုပ်။ စကားလုံးများ၊ သဒ္ဒါနှင့် နေ့စဉ်သုံး စကားစုများကို လွယ်ကူသော ဥပမာများဖြင့် ရှင်းပြထားသည်။',
    chapters: [
      'စကားလုံးများ၏ အစ',
      'သဒ္ဒါ၏ ရိုးရှင်းသော လမ်း',
      'နေ့စဉ်သုံး စကားစုများ',
      'ဖတ်ရှုနည်း',
      'ရေးသားနည်း',
      'ပြောဆိုနည်း',
    ],
  },
  {
    slug: 'business-thinking',
    title: 'စီးပွားရေး အတွေးအမြင်',
    subtitle: 'ငွေကြေးနှင့် ဈေးကွက် အခြေခံ',
    author: 'မောင်စံရှိန်',
    price: 15000,
    description:
      'စီးပွားရေးနှင့် ငွေကြေးဆိုင်ရာ အခြေခံ အတွေးအမြင်များကို ရိုးရှင်းစွာ တင်ပြထားသည်။ စွန့်ဦးတီထွင်သူများနှင့် ငွေကြေးစီမံခန့်ခွဲမှုကို စတင်လိုသူများအတွက် ရည်ရွယ်သည်။',
    chapters: [
      'အစပျိုးခြင်း',
      'ငွေကြေး၏ အဓိပ္ပာယ်',
      'ဈေးကွက်ကို နားလည်ခြင်း',
      'ရင်းနှီးမြှုပ်နှံမှု',
      'အန္တရာယ် စီမံခန့်ခွဲမှု',
      'ရေရှည် တွေးခေါ်မှု',
    ],
  },
  {
    slug: 'childhood-notes',
    title: 'ငယ်ဘဝ မှတ်တမ်း',
    subtitle: 'မြစ်ကမ်းဘေး နှစ်များ',
    author: 'ချစ်နိုင်',
    price: 9500,
    description:
      'မြစ်ကမ်းဘေးရှိ ရွာငယ်တစ်ခုတွင် ကြီးပြင်းခဲ့သော ငယ်ဘဝ၏ မှတ်တမ်း။ မိသားစု၊ ကျောင်း၊ မိုးရာသီနှင့် ပထမဆုံး စာအုပ်တစ်အုပ်အကြောင်း နွေးထွေးစွာ ပြန်လည် ပြောပြထားသည်။',
    chapters: [
      'မြစ်ကမ်းဘေး',
      'ကျောင်းသို့ လမ်း',
      'အမေ့ မီးဖိုချောင်',
      'မိုးရာသီ',
      'စာအုပ်တစ်အုပ်',
      'ဝေးကွာသော မြို့',
    ],
  },
  {
    slug: 'kitchen-handbook',
    title: 'ချက်ပြုတ်နည်း လက်စွဲ',
    subtitle: 'မြန်မာ ဟင်းလျာ အခြေခံ',
    author: 'အိအိခိုင်',
    price: 7000,
    description:
      'မြန်မာ့ မီးဖိုချောင်၏ အခြေခံ နည်းစနစ်များကို အဆင့်လိုက် ရှင်းပြထားသော လက်စွဲ။ ဟင်းခတ်အမွှေးအကြိုင်များမှ စ၍ ဟင်းရည်၊ ကြော်ချက်နှင့် အချိုပွဲများအထိ ပါဝင်သည်။',
    chapters: [
      'မီးဖိုချောင် အခြေခံ',
      'ဟင်းခတ်အမွှေးအကြိုင်များ',
      'ဟင်းရည်များ',
      'ကြော်ချက်များ',
      'အသုပ်များ',
      'အချိုပွဲများ',
    ],
  },
  {
    slug: 'poems-and-longing',
    title: 'ကဗျာနှင့် လွမ်းသူ',
    subtitle: 'ကဗျာတိုများ',
    author: 'မင်းသူရ',
    price: 6000,
    description:
      'မိုး၊ မြစ်၊ ညနှင့် အိမ်အကြောင်း ကဗျာတိုများ။ လွမ်းဆွတ်မှုကို ကျယ်လောင်သော စကားလုံးများမပါဘဲ ဖွဲ့ဆိုထားသည်။',
    chapters: ['ပထမ ကဗျာ', 'မိုး', 'မြစ်', 'ည', 'အိမ်', 'နောက်ဆုံး ကဗျာ'],
  },
];

const PAYMENTS = [
  {
    id: 'pay_kbz',
    provider: 'KBZ Bank',
    name: 'မင်္ဂလာ စာအုပ်တိုက်',
    nameEn: 'Mingala Book House',
    number: '0997 000 123 456',
    active: 1,
    sort: 1,
  },
  {
    id: 'pay_wave',
    provider: 'Wave Money',
    name: 'မင်္ဂလာ စာအုပ်တိုက်',
    nameEn: 'Mingala Book House',
    number: '09 750 000 111',
    active: 1,
    sort: 2,
  },
  {
    id: 'pay_aya',
    provider: 'AYA Bank',
    name: 'မင်္ဂလာ စာအုပ်တိုက်',
    nameEn: 'Mingala Book House',
    number: '0123 4567 8901',
    active: 0,
    sort: 3,
  },
];

const EN_BOOKS = {
  'yangon-evenings': {
    title: 'Evenings in Yangon',
    subtitle: 'Six short stories',
    author: 'Nan Thida',
    description:
      "Short stories set during the evening hours of Yangon. The lives of people moving between the city's shadow and light, told in a gentle voice.",
    chapters: ['Five in the Evening', "The City's Shadow", 'The Rainy Street', 'Watching the Port', 'The Last Bus', 'The Way Home'],
  },
  'everyday-burmese': {
    title: 'Everyday Burmese',
    subtitle: 'A practical guide to daily language',
    author: 'Dr. Myo Thant',
    description:
      'A handbook for using Burmese more naturally in daily life. Words, grammar and everyday phrases explained with simple examples.',
    chapters: ['Where Words Begin', 'A Simple Path Through Grammar', 'Everyday Phrases', 'Reading', 'Writing', 'Speaking'],
  },
  'business-thinking': {
    title: 'Business Thinking',
    subtitle: 'Money and markets, from the ground up',
    author: 'Mg San Shein',
    description:
      'A plain-language introduction to business and money. Written for first-time founders and anyone starting to manage their finances.',
    chapters: ['Getting Started', 'What Money Means', 'Understanding Markets', 'Investing', 'Managing Risk', 'Thinking Long Term'],
  },
  'childhood-notes': {
    title: 'Notes from a Childhood',
    subtitle: 'Years by the river',
    author: 'Chit Naing',
    description:
      'A memoir of growing up in a small village by the river. Family, school, the rainy season and the first book he ever owned, told with warmth.',
    chapters: ['By the River', 'The Road to School', "My Mother's Kitchen", 'The Rainy Season', 'One Book', 'A Distant City'],
  },
  'kitchen-handbook': {
    title: 'The Kitchen Handbook',
    subtitle: 'Burmese cooking, step by step',
    author: 'Ei Ei Khaing',
    description:
      'A practical guide to the basics of a Burmese kitchen, from spices to soups, stir-fries and sweets, explained step by step.',
    chapters: ['Kitchen Basics', 'Spices and Aromatics', 'Soups', 'Stir-fries', 'Salads', 'Sweets'],
  },
  'poems-and-longing': {
    title: 'Poems and Longing',
    subtitle: 'Short poems',
    author: 'Min Thuya',
    description:
      'Short poems about rain, rivers, night and home. Longing expressed without loud words.',
    chapters: ['First Poem', 'Rain', 'River', 'Night', 'Home', 'Last Poem'],
  },
};

const SETTINGS = {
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

function orderNumber() {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(12);
  let raw = '';
  for (let i = 0; i < 12; i += 1) raw += alphabet[bytes[i] % alphabet.length];
  return `MGB-${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
}

db.exec('PRAGMA foreign_keys = OFF;');
db.exec(`
  DELETE FROM email_deliveries;
  DELETE FROM audit_events;
  DELETE FROM orders;
  DELETE FROM books;
  DELETE FROM payment_methods;
  DELETE FROM settings;
  DELETE FROM rate_events;
`);
db.exec('PRAGMA foreign_keys = ON;');

const insertBook = db.prepare(`
  INSERT INTO books (id, slug, title, subtitle, author, description, price_mmk, cover_image_key,
    cover_image_key_en, pdf_storage_key, chapters_json, is_published, is_archived, created_at, updated_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0, ?, ?)
`);

for (const book of BOOKS) {
  insertBook.run(
    `book_${book.slug}`,
    book.slug,
    book.title,
    book.subtitle,
    book.author,
    book.description,
    book.price,
    `covers/${book.slug}.png`,
    `covers/${book.slug}-en.png`,
    `pdfs/${book.slug}.pdf`,
    JSON.stringify(book.chapters),
    now,
    now,
  );
}

const updateEnglish = db.prepare(`
  UPDATE books SET title_en = ?, subtitle_en = ?, author_en = ?, description_en = ?, chapters_json_en = ?
  WHERE slug = ?
`);
for (const [slug, data] of Object.entries(EN_BOOKS)) {
  updateEnglish.run(
    data.title,
    data.subtitle,
    data.author,
    data.description,
    JSON.stringify(data.chapters),
    slug,
  );
}

const insertPayment = db.prepare(`
  INSERT INTO payment_methods (id, provider_name, account_name, account_name_en, account_number, is_active, sort_order, created_at, updated_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
`);
for (const payment of PAYMENTS) {
  insertPayment.run(
    payment.id,
    payment.provider,
    payment.name,
    payment.nameEn,
    payment.number,
    payment.active,
    payment.sort,
    now,
    now,
  );
}

const insertSetting = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)');
for (const [key, value] of Object.entries(SETTINGS)) insertSetting.run(key, value);

const kbzSnapshot = JSON.stringify({
  id: 'pay_kbz',
  providerName: 'KBZ Bank',
  accountName: 'မင်္ဂလာ စာအုပ်တိုက်',
  accountNumber: '0997 000 123 456',
});

const insertOrder = db.prepare(`
  INSERT INTO orders (
    id, order_number, book_id, book_title_snapshot, book_title_en_snapshot, price_mmk_snapshot,
    customer_name, customer_phone, customer_email, notes, receipt_storage_key,
    payment_method_snapshot, status, locale, rejection_reason, approved_at, approved_by,
    download_token_hash, download_count, created_at, updated_at
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);

const pendingNumber = orderNumber();
const approvedNumber = orderNumber();

insertOrder.run(
  'ord_demo_pending',
  pendingNumber,
  'book_yangon-evenings',
  'ရန်ကုန်၏ ညနေခင်းများ',
  'Evenings in Yangon',
  8500,
  'မောင်အောင်',
  '09 777 123 456',
  'customer@example.com',
  'ငွေလွှဲပြီးပါပြီ။ စာအုပ်ကို အမြန် ရရှိလိုပါသည်။',
  'receipts/demo-receipt.png',
  kbzSnapshot,
  'PENDING',
  'en',
  null,
  null,
  null,
  null,
  0,
  iso(-0.2),
  iso(-0.2),
);

insertOrder.run(
  'ord_demo_approved',
  approvedNumber,
  'book_everyday-burmese',
  'တစ်နေ့တာ မြန်မာစာ',
  'Everyday Burmese',
  12000,
  'ခင်မျိုးဝင်း',
  '09 250 456 789',
  'approved@example.com',
  null,
  'receipts/demo-receipt.png',
  kbzSnapshot,
  'APPROVED',
  'en',
  null,
  iso(-2),
  'owner@bookstore.test',
  crypto.createHash('sha256').update(crypto.randomBytes(32)).digest('hex'),
  0,
  iso(-3),
  iso(-2),
);

const insertAudit = db.prepare(
  'INSERT INTO audit_events (id, actor, action, entity_type, entity_id, summary, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
);
insertAudit.run(
  'evt_demo_1',
  'system',
  'order.created',
  'order',
  'ord_demo_pending',
  `Order ${pendingNumber} created for "ရန်ကုန်၏ ညနေခင်းများ"`,
  iso(-0.2),
);
insertAudit.run(
  'evt_demo_2',
  'owner@bookstore.test',
  'order.approved',
  'order',
  'ord_demo_approved',
  `Order ${approvedNumber} approved`,
  iso(-2),
);

const insertDelivery = db.prepare(`
  INSERT INTO email_deliveries (id, order_id, kind, to_email, subject, preview, mail_file, status, error, attempts, last_attempt_at, created_at)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`);
insertDelivery.run(
  'del_demo_1',
  'ord_demo_approved',
  'ORDER_RECEIVED',
  'approved@example.com',
  `မှာယူမှု လက်ခံရရှိပါသည် — ${approvedNumber}`,
  'Demo seed: order received email recorded without a stored mail file.',
  null,
  'SENT',
  null,
  1,
  iso(-3),
  iso(-3),
);

const demo = {
  pending: { orderNumber: pendingNumber, email: 'customer@example.com' },
  approved: { orderNumber: approvedNumber, email: 'approved@example.com' },
  note: 'Approved demo order has no active token; use “အီးမေးလ် ပြန်ပို့မည်” in admin to issue a fresh link.',
};
fs.writeFileSync(path.join(dataDir, 'demo-orders.json'), JSON.stringify(demo, null, 2));

db.close();

console.log('Seed complete.');
console.log(`  Books: ${BOOKS.length}, payment methods: ${PAYMENTS.length}`);
console.log(`  Pending  order: ${pendingNumber}  / customer@example.com`);
console.log(`  Approved order: ${approvedNumber}  / approved@example.com`);
console.log(`  Written to ${path.join(dataDir, 'demo-orders.json')}`);
