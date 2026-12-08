import fs from 'node:fs/promises';
import { getAdmin } from '@/lib/auth';
import { dataPath, getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ deliveryid: string }> },
) {
  const admin = await getAdmin();
  if (!admin) return new Response('Unauthorized', { status: 401 });

  const { deliveryid: deliveryId } = await params;
  const row = getDb()
    .prepare('SELECT mail_file FROM email_deliveries WHERE id = ?')
    .get(deliveryId) as { mail_file: string | null } | undefined;

  if (!row?.mail_file || !/^mail_[a-f0-9-]+\.html$/.test(row.mail_file)) {
    return new Response('Not found', { status: 404 });
  }

  try {
    const html = await fs.readFile(dataPath('mail', row.mail_file), 'utf8');
    return new Response(html, {
      status: 200,
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        // Sandboxed: no scripts, no network, inline styles only.
        'Content-Security-Policy':
          "sandbox; default-src 'none'; style-src 'unsafe-inline'; img-src data:;",
        'Cache-Control': 'no-store, max-age=0',
        'X-Robots-Tag': 'noindex, nofollow',
        'Referrer-Policy': 'no-referrer',
      },
    });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
