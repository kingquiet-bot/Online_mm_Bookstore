import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { safeEqual, signPayload } from './tokens';
import { isReadOnlyDemo } from './demo';

export const SESSION_COOKIE = 'bs_admin_session';
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;

export type AdminIdentity = { email: string };

function authSecret(): string {
  const secret = process.env.AUTH_SECRET ?? '';
  if (secret.length < 16) {
    throw new Error('AUTH_SECRET is missing or too short. See .env.example.');
  }
  return secret;
}

export function adminAllowlist(): string[] {
  return (process.env.ADMIN_EMAILS ?? '')
    .split(',')
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean);
}

export function isAllowedAdmin(email: string): boolean {
  const normalized = email.trim().toLowerCase();
  return adminAllowlist().some((allowed) => safeEqual(allowed, normalized));
}

export function verifyPassword(input: string): boolean {
  const expected = process.env.ADMIN_PASSWORD ?? '';
  if (!expected) return false;
  const a = crypto.createHash('sha256').update(input, 'utf8').digest();
  const b = crypto.createHash('sha256').update(expected, 'utf8').digest();
  return crypto.timingSafeEqual(a, b);
}

export function createSessionValue(email: string): string {
  const payload = Buffer.from(
    JSON.stringify({ email: email.toLowerCase(), exp: Date.now() + SESSION_TTL_MS }),
  ).toString('base64url');
  return `${payload}.${signPayload(payload, authSecret())}`;
}

export function verifySessionValue(value: string | undefined): AdminIdentity | null {
  if (!value) return null;
  const [payload, signature] = value.split('.');
  if (!payload || !signature) return null;
  if (!safeEqual(signature, signPayload(payload, authSecret()))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      email?: string;
      exp?: number;
    };
    if (!parsed.email || !parsed.exp || parsed.exp < Date.now()) return null;
    if (!isAllowedAdmin(parsed.email)) return null;
    return { email: parsed.email };
  } catch {
    return null;
  }
}

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: process.env.NODE_ENV === 'production',
  path: '/',
  maxAge: SESSION_TTL_MS / 1000,
};

export async function getAdmin(): Promise<AdminIdentity | null> {
  if (isReadOnlyDemo()) return null;
  const store = await cookies();
  return verifySessionValue(store.get(SESSION_COOKIE)?.value);
}

/** For server components and server actions. Redirects unauthenticated users. */
export async function requireAdmin(): Promise<AdminIdentity> {
  if (isReadOnlyDemo()) {
    throw new Error('Admin access is disabled in the public demo.');
  }
  const admin = await getAdmin();
  if (!admin) redirect('/admin/login');
  return admin;
}
