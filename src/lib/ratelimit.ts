import { getDb } from './db';
import { translate, type Locale } from './i18n';

export type RateResult = { ok: boolean; retryAfterSeconds: number };

/**
 * Fixed-window limiter backed by SQLite so limits survive restarts and are
 * shared across server instances on one host. In production this moves to
 * Redis / Upstash — see docs/PRODUCTION_MIGRATION.md.
 */
export function rateLimit(
  bucket: string,
  identifier: string,
  limit: number,
  windowMs: number,
): RateResult {
  const db = getDb();
  const now = Date.now();
  const since = now - windowMs;

  // Opportunistic cleanup keeps the table small without a scheduler.
  if (Math.random() < 0.02) {
    db.prepare('DELETE FROM rate_events WHERE created_at < ?').run(now - 7 * 86_400_000);
  }

  const count = db
    .prepare(
      'SELECT COUNT(*) AS c FROM rate_events WHERE bucket = ? AND identifier = ? AND created_at >= ?',
    )
    .get(bucket, identifier, since) as { c: number };

  if (Number(count.c) >= limit) {
    const oldest = db
      .prepare(
        'SELECT created_at FROM rate_events WHERE bucket = ? AND identifier = ? AND created_at >= ? ORDER BY created_at ASC LIMIT 1',
      )
      .get(bucket, identifier, since) as { created_at: number } | undefined;
    const retryAfterSeconds = oldest
      ? Math.max(1, Math.ceil((Number(oldest.created_at) + windowMs - now) / 1000))
      : Math.ceil(windowMs / 1000);
    return { ok: false, retryAfterSeconds };
  }

  db.prepare('INSERT INTO rate_events (bucket, identifier, created_at) VALUES (?, ?, ?)').run(
    bucket,
    identifier,
    now,
  );
  return { ok: true, retryAfterSeconds: 0 };
}

export function clientIpFromHeaders(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0]!.trim();
  return headers.get('x-real-ip') ?? 'local';
}

export function rateLimitMessage(retryAfterSeconds: number, locale: Locale = 'my'): string {
  const minutes = Math.max(1, Math.ceil(retryAfterSeconds / 60));
  return translate(
    locale,
    'ကြိုးစားမှု များလွန်းနေပါသည်။ {minutes} မိနစ်ခန့် စောင့်ပြီးမှ ထပ်မံကြိုးစားပါ။',
    { minutes },
  );
}
