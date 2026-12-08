#!/usr/bin/env node
/**
 * End-to-end browser test via CDP:
 * create order (with real file upload) -> approve in admin -> read approval email
 * -> download PDF -> lookup rotates token -> old link revoked.
 */
import { spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9444;
const BASE = 'http://localhost:3000';
const root = process.cwd();

function loadEnv() {
  const file = path.join(root, '.env.local');
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const m = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}
loadEnv();

const adminEmail = (process.env.ADMIN_EMAILS || '').split(',')[0].trim();
const payload = Buffer.from(JSON.stringify({ email: adminEmail, exp: Date.now() + 3600_000 })).toString('base64url');
const signature = crypto.createHmac('sha256', process.env.AUTH_SECRET).update(payload).digest('base64url');
const cookieValue = `${payload}.${signature}`;

const profile = path.join(root, '.openclaw', `e2e-${crypto.randomBytes(4).toString('hex')}`);
const chrome = spawn(CHROME, [
  '--headless=new',
  '--disable-gpu',
  '--no-sandbox',
  '--remote-allow-origins=*',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${profile}`,
  'about:blank',
]);

async function waitForChrome() {
  for (let i = 0; i < 80; i += 1) {
    try {
      if ((await fetch(`http://127.0.0.1:${PORT}/json/version`)).ok) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('Chrome failed to start');
}
await waitForChrome();

const target = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' }).then((r) => r.json());
const ws = new WebSocket(target.webSocketDebuggerUrl);
let id = 1;
const pending = new Map();
const listeners = [];

ws.addEventListener('message', (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    msg.error ? reject(new Error(msg.error.message)) : resolve(msg.result);
  } else if (msg.method) listeners.forEach((fn) => fn(msg));
});

function send(method, params = {}) {
  const msgId = id++;
  return new Promise((resolve, reject) => {
    pending.set(msgId, { resolve, reject });
    ws.send(JSON.stringify({ id: msgId, method, params }));
  });
}
function once(method, timeout = 20000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timeout ${method}`)), timeout);
    const fn = (msg) => {
      if (msg.method === method) {
        clearTimeout(timer);
        listeners.splice(listeners.indexOf(fn), 1);
        resolve(msg.params);
      }
    };
    listeners.push(fn);
  });
}
async function evaluate(expression) {
  const r = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.text || 'eval failed');
  return r.result.value;
}
async function goto(url) {
  const loaded = once('Page.loadEventFired');
  await send('Page.navigate', { url });
  await loaded;
  await new Promise((r) => setTimeout(r, 1500));
}
async function waitFor(fn, label, timeout = 25000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await fn()) return true;
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error(`waitFor failed: ${label}`);
}

let failures = 0;
function check(name, ok, detail = '') {
  if (!ok) failures += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
}

await new Promise((resolve) => ws.addEventListener('open', resolve, { once: true }));
await send('Page.enable');
await send('Runtime.enable');
await send('DOM.enable');
await send('Page.setLifecycleEventsEnabled', { enabled: true });

try {
  // ---------------------------------------------------------------- create order
  await goto(`${BASE}/books/kitchen-handbook/order`);
  check('order page loaded', (await evaluate('document.title')).includes('မှာယူရန်'));

  const email = `e2e.${Date.now()}@example.com`;
  await evaluate(`(() => {
    const set = (name, value) => {
      const el = document.querySelector('[name="' + name + '"]');
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      setter.call(el, value);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    };
    set('name', 'စမ်းသပ်ဝယ်ယူသူ');
    set('phone', '09123456789');
    set('email', ${JSON.stringify(email)});
    const notes = document.querySelector('[name="notes"]');
    const nset = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
    nset.call(notes, 'E2E test order');
    notes.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('[name="paymentMethodId"][value="pay_kbz"]').checked = true;
    return true;
  })()`);

  const doc = await send('DOM.getDocument', { depth: -1 });
  const node = await send('DOM.querySelector', { nodeId: doc.root.nodeId, selector: 'input[type=file][name="receipt"]' });
  await send('DOM.setFileInputFiles', {
    nodeId: node.nodeId,
    files: [path.join(root, 'data', 'uploads', 'receipts', 'demo-receipt.png')],
  });
  await new Promise((r) => setTimeout(r, 700));

  const previewOk = await evaluate(`!!document.querySelector('.preview-thumb')`);
  check('receipt preview appears after file selection', previewOk);

  await evaluate(`document.querySelector('form button[type="submit"]').click()`);

  await waitFor(async () => (await evaluate('location.pathname')).startsWith('/orders/'), 'redirect to confirmation');
  const confirmationPath = await evaluate('location.pathname');
  const orderNumber = decodeURIComponent(confirmationPath.split('/').pop());
  check('order created and redirected', /^MGB-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(orderNumber), orderNumber);

  const confirmationText = await evaluate('document.body.innerText');
  check('confirmation shows order number', confirmationText.includes(orderNumber));
  check('confirmation shows pending status', confirmationText.includes('စောင့်ဆိုင်းနေသည်'));

  // ---------------------------------------------------------------- admin approve
  await send('Network.enable');
  await send('Network.setCookie', {
    name: 'bs_admin_session',
    value: cookieValue,
    domain: 'localhost',
    path: '/',
    httpOnly: true,
  });

  const db = new DatabaseSync(path.join(root, 'data', 'bookstore.db'));
  const row = db.prepare('SELECT id FROM orders WHERE order_number = ?').get(orderNumber);
  check('order persisted in DB', Boolean(row?.id), row?.id ?? 'missing');

  await goto(`${BASE}/admin/orders/${row.id}`);
  const adminText = await evaluate('document.body.innerText');
  check('admin sees pending order', adminText.includes(orderNumber) && adminText.includes('အတည်ပြုမည်'));

  const mailDir = path.join(root, 'data', 'mail');
  const before = new Set(fs.existsSync(mailDir) ? fs.readdirSync(mailDir) : []);

  await evaluate(`(() => {
    const forms = [...document.querySelectorAll('form')];
    const form = forms.find(f => f.textContent.includes('အတည်ပြုမည်'));
    form.querySelector('button[type="submit"]').click();
    return true;
  })()`);

  await waitFor(async () => {
    const text = await evaluate('document.body.innerText');
    return text.includes('အတည်ပြုပြီးပါပြီ');
  }, 'approval confirmation');
  check('approve action succeeds', true);

  const dbRow = db.prepare('SELECT status, download_token_hash FROM orders WHERE id = ?').get(row.id);
  check('order status is APPROVED', dbRow.status === 'APPROVED', dbRow.status);
  check('token hash stored, not raw token', /^[a-f0-9]{64}$/.test(dbRow.download_token_hash));

  // find the newest approval email file
  await new Promise((r) => setTimeout(r, 600));
  const after = fs.readdirSync(mailDir).filter((f) => !before.has(f) && f.endsWith('.html'));
  check('approval email written', after.length > 0, after.join(','));

  let token = '';
  for (const file of after) {
    const html = fs.readFileSync(path.join(mailDir, file), 'utf8');
    const match = /\/download#token=([A-Za-z0-9_-]+)/.exec(html);
    if (match) token = match[1];
  }
  check('approval email contains fragment link', token.length >= 40, `${token.length} chars`);

  // ---------------------------------------------------------------- download
  const dl = await fetch(`${BASE}/api/download`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  });
  const pdf = Buffer.from(await dl.arrayBuffer());
  check('emailed token downloads PDF', dl.status === 200 && pdf.subarray(0, 5).toString() === '%PDF-', `${dl.status}, ${pdf.length} bytes`);

  // ---------------------------------------------------------------- lookup rotates
  await goto(`${BASE}/check-order`);
  await evaluate(`(() => {
    const set = (name, value) => {
      const el = document.querySelector('[name="' + name + '"]');
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      setter.call(el, value);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    };
    set('orderNumber', ${JSON.stringify(orderNumber)});
    set('email', ${JSON.stringify(email)});
    document.querySelector('form button[type="submit"]').click();
    return true;
  })()`);

  await waitFor(async () => {
    const text = await evaluate('document.body.innerText');
    return text.includes('ဒေါင်းလုဒ်ရယူရန်');
  }, 'lookup result with download link');

  const lookupText = await evaluate('document.body.innerText');
  check('lookup shows approved status', lookupText.includes('အတည်ပြုပြီး'));
  check('lookup shows book title', lookupText.includes('ချက်ပြုတ်နည်း လက်စွဲ'));

  const oldAgain = await fetch(`${BASE}/api/download`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token }),
  });
  check('lookup revoked the emailed link', oldAgain.status === 403, String(oldAgain.status));

  const newLink = await evaluate(`(() => {
    const a = [...document.querySelectorAll('a')].find(x => x.textContent.includes('ဒေါင်းလုဒ်ရယူရန်'));
    return a ? a.getAttribute('href') : '';
  })()`);
  const newToken = /#token=(.+)$/.exec(newLink)?.[1] ?? '';
  check('lookup returns a fresh link', newToken.length >= 40 && newToken !== token);

  const newDl = await fetch(`${BASE}/api/download`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: newToken }),
  });
  check('fresh lookup link downloads', newDl.status === 200, String(newDl.status));

  // ---------------------------------------------------------------- mismatch is generic
  await goto(`${BASE}/check-order`);
  await evaluate(`(() => {
    const set = (name, value) => {
      const el = document.querySelector('[name="' + name + '"]');
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      setter.call(el, value);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    };
    set('orderNumber', ${JSON.stringify(orderNumber)});
    set('email', 'wrong@example.com');
    document.querySelector('form button[type="submit"]').click();
    return true;
  })()`);
  await waitFor(async () => (await evaluate('document.body.innerText')).includes('မကိုက်ညီပါ'), 'generic mismatch');
  const mismatch = await evaluate('document.body.innerText');
  check('mismatch does not reveal which field is wrong', !mismatch.includes(email));
  check('mismatch has no download link', !mismatch.includes('ဒေါင်းလုဒ်ရယူရန်'));

  db.close();
} catch (error) {
  console.error('E2E ERROR:', error.message);
  failures += 1;
} finally {
  ws.close();
  chrome.kill();
}

console.log(`\n${failures === 0 ? 'E2E passed.' : `${failures} E2E check(s) failed.`}`);
process.exit(failures === 0 ? 0 : 1);
