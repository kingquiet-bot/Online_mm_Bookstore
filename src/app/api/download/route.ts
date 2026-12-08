import { NextRequest } from 'next/server';
import { authorizeDownload } from '@/lib/orders';
import { clientIpFromHeaders, rateLimit } from '@/lib/ratelimit';
import { storage } from '@/lib/storage';
import { safeFilename } from '@/lib/tokens';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const NO_STORE = {
  'Cache-Control': 'no-store, max-age=0',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
};

function deny(status: number, code: string) {
  return Response.json({ error: code }, { status, headers: NO_STORE });
}

export async function POST(request: NextRequest) {
  const ip = clientIpFromHeaders(request.headers);
  const limit = rateLimit('download', ip, 30, 10 * 60_000);
  if (!limit.ok) {
    return Response.json(
      { error: 'rate_limited', retryAfter: limit.retryAfterSeconds },
      { status: 429, headers: { ...NO_STORE, 'Retry-After': String(limit.retryAfterSeconds) } },
    );
  }

  let token = '';
  try {
    const body = (await request.json()) as { token?: unknown };
    if (typeof body.token === 'string') token = body.token;
  } catch {
    return deny(400, 'bad_request');
  }

  if (!token) return deny(400, 'bad_request');

  const authorization = authorizeDownload(token);
  if (!authorization.ok) return deny(403, authorization.reason);

  let bytes: Buffer;
  try {
    bytes = await storage.get(authorization.pdfKey);
  } catch {
    return deny(404, 'file_unavailable');
  }

  const filename = safeFilename(authorization.filename);
  const encoded = encodeURIComponent(filename);

  return new Response(new Uint8Array(bytes), {
    status: 200,
    headers: {
      ...NO_STORE,
      'Content-Type': 'application/pdf',
      'Content-Length': String(bytes.byteLength),
      'Content-Disposition': `attachment; filename="book.pdf"; filename*=UTF-8''${encoded}`,
      'X-Download-Count': String(authorization.order.download_count + 1),
    },
  });
}

export async function GET() {
  return deny(405, 'method_not_allowed');
}
