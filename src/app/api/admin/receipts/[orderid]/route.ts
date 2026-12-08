import { getAdmin } from '@/lib/auth';
import { verifyReceiptSignature } from '@/lib/receipt-url';
import { getOrderById } from '@/lib/store';
import { sniffImage, storage } from '@/lib/storage';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ orderid: string }> },
) {
  const admin = await getAdmin();
  if (!admin) return new Response('Unauthorized', { status: 401 });

  const { orderid: orderId } = await params;
  const url = new URL(request.url);
  const exp = url.searchParams.get('exp') ?? '';
  const sig = url.searchParams.get('sig') ?? '';

  if (!verifyReceiptSignature(orderId, exp, sig)) {
    return new Response('Link expired', { status: 403 });
  }

  const order = getOrderById(orderId);
  if (!order || !order.receipt_storage_key) {
    return new Response('Not found', { status: 404 });
  }

  try {
    const bytes = await storage.get(order.receipt_storage_key);
    const sniffed = sniffImage(bytes);
    return new Response(new Uint8Array(bytes), {
      status: 200,
      headers: {
        'Content-Type': sniffed?.mime ?? 'application/octet-stream',
        'Content-Length': String(bytes.byteLength),
        'Cache-Control': 'no-store, max-age=0',
        'Content-Disposition': 'inline; filename="receipt"',
        'X-Content-Type-Options': 'nosniff',
        'Referrer-Policy': 'no-referrer',
        'X-Frame-Options': 'SAMEORIGIN',
      },
    });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
