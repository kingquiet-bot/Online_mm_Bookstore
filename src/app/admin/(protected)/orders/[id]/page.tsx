import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { OrderActions } from '@/components/admin/orderactions';
import { ReceiptViewer } from '@/components/admin/receiptviewer';
import { StatusBadge } from '@/components/statusbadge';
import { listAuditForEntity } from '@/lib/audit';
import { formatDateTime, formatMmk } from '@/lib/format';
import { receiptPreviewUrl } from '@/lib/receipt-url';
import { getOrderById, listDeliveriesForOrder } from '@/lib/store';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'မှာယူမှု အသေးစိတ်',
  robots: { index: false, follow: false },
};

type Props = { params: Promise<{ id: string }> };

const KIND_LABEL: Record<string, string> = {
  ORDER_RECEIVED: 'မှာယူမှု လက်ခံအီးမေးလ်',
  ADMIN_NEW_ORDER: 'အုပ်ချုပ်သူ အသိပေးချက်',
  APPROVAL: 'အတည်ပြု အီးမေးလ်',
  REJECTION: 'ပယ်ချ အီးမေးလ်',
};

export default async function AdminOrderDetailPage({ params }: Props) {
  const { id } = await params;
  const order = getOrderById(id);
  if (!order) notFound();

  const deliveries = listDeliveriesForOrder(order.id);
  const audit = listAuditForEntity('order', order.id, 20);
  const receiptSrc = order.receipt_storage_key ? receiptPreviewUrl(order.id) : null;

  let payment: { providerName?: string; accountName?: string; accountNumber?: string } = {};
  try {
    payment = JSON.parse(order.payment_method_snapshot) as typeof payment;
  } catch {
    payment = {};
  }

  return (
    <>
      <div className="admin-topbar">
        <div>
          <Link href="/admin" className="small muted" style={{ textDecoration: 'none' }}>
            ← မှာယူမှုစာရင်း
          </Link>
          <h1 className="admin-title mono" style={{ marginTop: 4 }}>
            {order.order_number}
          </h1>
          <p className="admin-sub">{formatDateTime(order.created_at)} · Asia/Yangon</p>
        </div>
        <StatusBadge status={order.status} />
      </div>

      <div className="detail-grid">
        <div className="stack stack-lg">
          <section className="card card__pad">
            <h2 style={{ fontSize: '1.02rem', marginBottom: 14 }}>မှာယူမှု အချက်အလက်</h2>
            <dl className="kv">
              <dt>စာအုပ်</dt>
              <dd>{order.book_title_snapshot}</dd>
              <dt>ပမာဏ</dt>
              <dd>{formatMmk(order.price_mmk_snapshot)}</dd>
              <dt>ဝယ်ယူသူ</dt>
              <dd>{order.customer_name}</dd>
              <dt>ဖုန်း</dt>
              <dd className="mono">{order.customer_phone}</dd>
              <dt>အီးမေးလ်</dt>
              <dd>{order.customer_email}</dd>
              <dt>ငွေလွှဲခဲ့သည့် အကောင့်</dt>
              <dd>
                {payment.providerName ?? '—'} · {payment.accountName ?? '—'}
                <br />
                <span className="mono">{payment.accountNumber ?? '—'}</span>
              </dd>
              <dt>ဖောက်သည် မှတ်ချက်</dt>
              <dd>{order.notes || '—'}</dd>
            </dl>
          </section>

          <section className="card card__pad">
            <div className="spread" style={{ marginBottom: 12 }}>
              <h2 style={{ fontSize: '1.02rem' }}>ငွေလွှဲပြေစာ</h2>
              <span className="tiny muted">သီးသန့် · ၁၀ မိနစ် သက်တမ်းရှိ လင့်</span>
            </div>
            <ReceiptViewer src={receiptSrc} title={order.order_number} />
            {order.receipt_deleted_at ? (
              <p className="tiny muted" style={{ marginTop: 10 }}>
                ပြေစာကို {formatDateTime(order.receipt_deleted_at)} တွင် သိမ်းဆည်းကာလ ပြည့်၍ ဖျက်ခဲ့ပါသည်။
              </p>
            ) : null}
          </section>

          <section className="card card__pad">
            <h2 style={{ fontSize: '1.02rem', marginBottom: 12 }}>အီးမေးလ် မှတ်တမ်း</h2>
            {deliveries.length === 0 ? (
              <p className="small muted">မှတ်တမ်း မရှိပါ။</p>
            ) : (
              deliveries.map((delivery) => (
                <div className="delivery-row" key={delivery.id}>
                  <div style={{ minWidth: 0 }}>
                    <div className="strong">{KIND_LABEL[delivery.kind] ?? delivery.kind}</div>
                    <div className="tiny muted">
                      {delivery.to_email} · {formatDateTime(delivery.last_attempt_at)} · ကြိုးစား{' '}
                      {delivery.attempts} ကြိမ်
                    </div>
                    {delivery.error ? <div className="tiny" style={{ color: 'var(--red)' }}>{delivery.error}</div> : null}
                  </div>
                  <div className="row" style={{ gap: 8 }}>
                    <span className={`badge ${delivery.status === 'SENT' ? 'badge--approved' : 'badge--rejected'}`}>
                      {delivery.status === 'SENT' ? 'ပို့ပြီး' : 'မအောင်မြင်'}
                    </span>
                    {delivery.mail_file ? (
                      <a
                        href={`/api/admin/mail/${delivery.id}`}
                        target="_blank"
                        rel="noreferrer"
                        className="btn btn--sm btn--ghost"
                      >
                        ကြည့်ရန်
                      </a>
                    ) : null}
                  </div>
                </div>
              ))
            )}
          </section>
        </div>

        <aside className="stack stack-lg">
          <OrderActions order={order} deliveries={deliveries} />

          <section className="panel">
            <h2 style={{ fontSize: '0.92rem', marginBottom: 12 }}>မှတ်တမ်း</h2>
            <ul className="timeline">
              <li>
                <strong>မှာယူမှု ဖန်တီးခဲ့သည်</strong>
                <div>{formatDateTime(order.created_at)}</div>
              </li>
              {order.approved_at ? (
                <li>
                  <strong>အတည်ပြုခဲ့သည်</strong>
                  <div>
                    {formatDateTime(order.approved_at)} · {order.approved_by}
                  </div>
                </li>
              ) : null}
              {order.rejected_at ? (
                <li>
                  <strong>ပယ်ချခဲ့သည်</strong>
                  <div>
                    {formatDateTime(order.rejected_at)} · {order.rejected_by}
                  </div>
                </li>
              ) : null}
              {audit
                .filter((event) => event.action.includes('retry') || event.action.includes('link'))
                .map((event) => (
                  <li key={event.id}>
                    <strong>{event.action === 'order.approval_email_retry' ? 'အီးမေးလ် ပြန်ပို့' : 'လင့်အသစ် ထုတ်ပေး'}</strong>
                    <div>
                      {formatDateTime(event.created_at)} · {event.actor}
                    </div>
                  </li>
                ))}
            </ul>
            <div className="divider" style={{ margin: '14px 0' }} />
            <dl className="kv" style={{ gridTemplateColumns: '1fr', gap: 4 }}>
              <dt>ဒေါင်းလုဒ် အရေအတွက်</dt>
              <dd>{order.download_count}</dd>
              <dt>လင့် သက်တမ်း</dt>
              <dd>{order.download_token_expires_at ? formatDateTime(order.download_token_expires_at) : 'မသတ်မှတ် (အုပ်ချုပ်သူ ပျက်ပြယ်စေနိုင်)'}</dd>
            </dl>
          </section>
        </aside>
      </div>
    </>
  );
}
