#!/usr/bin/env node
/**
 * Screenshot + layout measurement via Chrome DevTools Protocol.
 * Usage: node scripts/shot.mjs <url> <out.png> [width] [height] [--admin] [--eval]
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PORT = 9300 + Math.floor(Math.random() * 500);

const [url, out, widthArg, heightArg, ...flags] = process.argv.slice(2);
const width = Number(widthArg || 390);
const height = Number(heightArg || 1400);
const asAdmin = flags.includes('--admin');
const doEval = flags.includes('--eval');
const viewportOnly = flags.includes('--viewport');

function loadEnv() {
  const file = path.join(process.cwd(), '.env.local');
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = /^([A-Z0-9_]+)=(.*)$/.exec(line.trim());
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2];
  }
}
loadEnv();

const profile = path.join(process.cwd(), '.openclaw', `cdp-${crypto.randomBytes(4).toString('hex')}`);
const chrome = spawn(CHROME, [
  '--headless=new',
  '--disable-gpu',
  '--no-sandbox',
  '--hide-scrollbars',
  '--remote-allow-origins=*',
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${profile}`,
  'about:blank',
]);

async function waitForChrome() {
  for (let i = 0; i < 60; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/version`);
      if (res.ok) return;
    } catch {
      /* retry */
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error('Chrome did not start');
}

await waitForChrome();

const target = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' }).then((r) =>
  r.json(),
);
const ws = new WebSocket(target.webSocketDebuggerUrl);

let nextId = 1;
const pending = new Map();
const listeners = [];

ws.addEventListener('message', (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(new Error(message.error.message));
    else resolve(message.result);
  } else if (message.method) {
    for (const listener of listeners) listener(message);
  }
});

function send(method, params = {}) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

function once(method, timeout = 15000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timeout waiting for ${method}`)), timeout);
    const listener = (message) => {
      if (message.method === method) {
        clearTimeout(timer);
        listeners.splice(listeners.indexOf(listener), 1);
        resolve(message.params);
      }
    };
    listeners.push(listener);
  });
}

await new Promise((resolve) => ws.addEventListener('open', resolve, { once: true }));

await send('Page.enable');
await send('Runtime.enable');
await send('Network.enable');

if (asAdmin) {
  const payload = Buffer.from(
    JSON.stringify({
      email: (process.env.ADMIN_EMAILS || '').split(',')[0].trim(),
      exp: Date.now() + 3600_000,
    }),
  ).toString('base64url');
  const signature = crypto
    .createHmac('sha256', process.env.AUTH_SECRET)
    .update(payload)
    .digest('base64url');
  await send('Network.setCookie', {
    name: 'bs_admin_session',
    value: `${payload}.${signature}`,
    domain: 'localhost',
    path: '/',
    httpOnly: true,
  });
}

if (flags.includes('--en')) {
  await send('Network.setCookie', {
    name: 'bs_locale',
    value: 'en',
    domain: 'localhost',
    path: '/',
  });
}

await send('Emulation.setDeviceMetricsOverride', {
  width,
  height,
  deviceScaleFactor: 2,
  mobile: width < 700,
});

const loaded = once('Page.loadEventFired');
await send('Page.navigate', { url });
await loaded;
await new Promise((r) => setTimeout(r, 1200));

if (doEval) {
  const expression = `(() => {
    const pick = (sel) => {
      const el = document.querySelector(sel);
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top), left: Math.round(r.left) };
    };
    return JSON.stringify({
      viewport: window.innerWidth,
      docScrollWidth: document.documentElement.scrollWidth,
      bodyScrollWidth: document.body.scrollWidth,
      cover: pick('.book-card__cover'),
      card: pick('.book-card'),
      header: pick('.site-header__inner'),
      hero: pick('.hero__grid'),
      foot: pick('.book-card__foot')
    }, null, 2);
  })()`;
  const result = await send('Runtime.evaluate', { expression, returnByValue: true });
  console.log(result.result.value);
}

const shot = await send('Page.captureScreenshot', {
  format: 'png',
  captureBeyondViewport: !viewportOnly,
  fromSurface: true,
});
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true });
fs.writeFileSync(path.resolve(out), Buffer.from(shot.data, 'base64'));

ws.close();
chrome.kill();
console.log(`saved ${out}`);
process.exit(0);
