import { storage } from '@/lib/storage';
import { getDb } from '@/lib/db';
import { isReadOnlyDemo } from '@/lib/demo';

export const dynamic = 'force-dynamic';

const TYPES: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
};

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ file: string }> },
) {
  const { file } = await params;
  const match = /^([a-zA-Z0-9_-]+)\.([a-z0-9]+)$/.exec(file);
  if (!match || !TYPES[match[2]]) {
    return new Response('Not found', { status: 404 });
  }

  try {
    if (isReadOnlyDemo()) getDb();
    const bytes = await storage.get(`covers/${match[1]}.${match[2]}`);
    return new Response(new Uint8Array(bytes), {
      status: 200,
      headers: {
        'Content-Type': TYPES[match[2]],
        'Content-Length': String(bytes.byteLength),
        'Cache-Control': 'public, max-age=31536000, immutable',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
