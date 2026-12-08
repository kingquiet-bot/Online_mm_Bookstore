#!/usr/bin/env node
/**
 * HTTP smoke test for a running demo server (npm start).
 * Verifies public pages, admin protection, private file serving, and the
 * download-token rotation/revocation contract.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const BASE = process.env.SMOKE_BASE_URL || 'http://localhost:3000';
const root = process.cwd();

function loadEnv() {
  const file = path.join(root, '.env.local');
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2];
  }
}
loadEnv();

const secret = process.env.AUTH_SECRET;
const adminEmail = (process.env.ADMIN_EMAILS || '').split(',')[0].trim();
const dataDir = path.resolve(root, process.env.DATA_DIR || './data');
const db = new DatabaseSync(path.join(dataDir, 'bookstore.db'));

const payload = Buffer.from(JSON.stringify({ email: adminEmail, exp: Date.now() + 3600_000 })).toString('base64url');
const signature = crypto.createHmac('sha256', secret).update(payload).digest('base64url');
const cookie = `bs_admin_session=${payload}.${signature}`;

let failures = 0;
const results = [];

function check(name, condition, detail = '') {
  const ok = Boolean(condition);
  if (!ok) failures += 1;
  results.push(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
}

async function get(pathname, opts = {}) {
  return fetch(BASE + pathname, { redirect: 'manual', ...opts });
}

function sha(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

const pending = JSON.parse(fs.readFileSync(path.join(dataDir, 'demo-orders.json'), 'utf8')).pending;
const approved = JSON.parse(fs.readFileSync(path.join(dataDir, 'demo-orders.json'), 'utf8')).approved;

// 1. Public storefront
let res = await get('/');
let body = await res.text();
check('GET / returns 200', res.status === 200, String(res.status));
check('Storefront renders Burmese store name', body.includes('မင်္ဂလာ စာအုပ်တိုက်'));
check('Storefront lists seeded book', body.includes('ရန်ကုန်၏ ညနေခင်းများ'));
check('Storefront has order action', body.includes('မှာယူမည်'));

// 1b. English storefront
res = await get('/', { headers: { cookie: 'bs_locale=en' } });
body = await res.text();
check('English storefront 200', res.status === 200, String(res.status));
check('English store name renders', body.includes('Mingala Book House'));
check('English catalog heading renders', body.includes('Available books'));
check('English book title renders', body.includes('Everyday Burmese'));

res = await get('/books/yangon-evenings', { headers: { cookie: 'bs_locale=en' } });
body = await res.text();
check('English book detail renders', body.includes('Evenings in Yangon') && body.includes('Contents'));

res = await get('/books/yangon-evenings/order', { headers: { cookie: 'bs_locale=en' } });
body = await res.text();
check(
  'English order form renders',
  body.includes('Choose a payment method') && body.includes('Submit order'),
);

res = await get('/check-order', { headers: { cookie: 'bs_locale=en' } });
body = await res.text();
check('English check-order renders', body.includes('Check your order'));

// 2. Book detail
res = await get('/books/yangon-evenings');
body = await res.text();
check('GET book detail 200', res.status === 200, String(res.status));
check('Book detail shows TOC', body.includes('မာတိကာ'));
check('Book detail hides private pdf key', !body.includes('pdfs/yangon-evenings.pdf'));

// 3. Order page
res = await get('/books/yangon-evenings/order');
body = await res.text();
check('GET order page 200', res.status === 200, String(res.status));
check('Order page lists payment method', body.includes('KBZ Bank'));
check('Order page has receipt upload', body.includes('name="receipt"'));

// 4. Check-order page
res = await get('/check-order');
body = await res.text();
check('GET /check-order 200', res.status === 200, String(res.status));
check('Check-order explains both fields required', body.includes('မှာယူမှုအမှတ်နှင့် အီးမေးလ်'));

// 5. Confirmation page is public by high-entropy number
res = await get(`/orders/${pending.orderNumber}`);
check('GET order confirmation 200', res.status === 200, String(res.status));

// 6. Admin protection
res = await get('/admin');
check('GET /admin redirects when unauthenticated', [302, 303, 307, 308].includes(res.status), String(res.status));
check(
  'Redirect targets /admin/login',
  (res.headers.get('location') || '').includes('/admin/login'),
  res.headers.get('location') || '',
);

res = await get('/admin', { headers: { cookie } });
body = await res.text();
check('GET /admin 200 with admin cookie', res.status === 200, String(res.status));
check('Admin queue shows seeded pending order', body.includes(pending.orderNumber));

for (const pathname of ['/admin/books', '/admin/payments', '/admin/settings', '/admin/audit']) {
  res = await get(pathname, { headers: { cookie } });
  check(`GET ${pathname} 200`, res.status === 200, String(res.status));
}

res = await get('/admin/orders/ord_demo_pending', { headers: { cookie } });
body = await res.text();
check('Admin order detail 200', res.status === 200, String(res.status));
check('Admin detail shows customer email', body.includes('customer@example.com'));
check('Admin detail shows receipt preview link', body.includes('/api/admin/receipts/ord_demo_pending'));

// 7. Private cover route works, private PDF is not exposed
res = await get('/api/covers/yangon-evenings.png');
check('Cover image served', res.status === 200 && res.headers.get('content-type') === 'image/png', String(res.status));
res = await get('/pdfs/yangon-evenings.pdf');
check('Private PDF path not publicly served', res.status === 404, String(res.status));

// 8. Receipt requires auth + signature
const exp = Date.now() + 600_000;
const sig = crypto.createHmac('sha256', secret).update(`ord_demo_pending.${exp}`).digest('base64url');
res = await get(`/api/admin/receipts/ord_demo_pending?exp=${exp}&sig=${encodeURIComponent(sig)}`);
check('Receipt denied without admin session', res.status === 401, String(res.status));
res = await get(`/api/admin/receipts/ord_demo_pending?exp=${exp}&sig=${encodeURIComponent(sig)}`, {
  headers: { cookie },
});
check('Receipt served to signed-in admin', res.status === 200 && (res.headers.get('content-type') || '').startsWith('image/'), String(res.status));

// 9. Download token: valid, then revoked, then new token valid
const tokenA = crypto.randomBytes(32).toString('base64url');
db.prepare("UPDATE orders SET download_token_hash = ? WHERE id = 'ord_demo_approved'").run(sha(tokenA));

res = await fetch(BASE + '/api/download', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', cookie },
  body: JSON.stringify({ token: tokenA }),
});
const bytes = Buffer.from(await res.arrayBuffer());
check('Valid download token returns PDF', res.status === 200 && bytes.subarray(0, 5).toString() === '%PDF-', `${res.status}, ${bytes.length} bytes`);
check('Download response is no-store', (res.headers.get('cache-control') || '').includes('no-store'));
check('Download filename is attachment', (res.headers.get('content-disposition') || '').includes('attachment'));

const tokenB = crypto.randomBytes(32).toString('base64url');
db.prepare("UPDATE orders SET download_token_hash = ? WHERE id = 'ord_demo_approved'").run(sha(tokenB));

res = await fetch(BASE + '/api/download', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ token: tokenA }),
});
check('Rotated-out token is rejected', res.status === 403, String(res.status));

res = await fetch(BASE + '/api/download', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ token: tokenB }),
});
check('New token works after rotation', res.status === 200, String(res.status));

res = await fetch(BASE + '/api/download', { method: 'GET' });
check('GET /api/download is rejected', res.status === 405, String(res.status));

// 10. Credential page does not leak token into HTML
res = await get('/download');
body = await res.text();
check('Download page 200', res.status === 200, String(res.status));
check('Download page server HTML has no token', !body.includes('token='));
check('Download page sets no-referrer', (res.headers.get('referrer-policy') || '').includes('no-referrer'));

// 11. Pending order must not have a token from approval
const pendingRow = db.prepare("SELECT download_token_hash FROM orders WHERE id = 'ord_demo_pending'").get();
check('Pending order has no download token', pendingRow.download_token_hash === null);

db.close();

console.log(results.join('\n'));
console.log(`\n${results.length - failures}/${results.length} checks passed.`);
if (failures > 0) process.exit(1);
