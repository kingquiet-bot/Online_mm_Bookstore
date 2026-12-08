import Link from 'next/link';
import { StatusBadge } from '@/components/statusbadge';
import { formatDateTime, formatMmk } from '@/lib/format';
import {
  approvedRevenue,
  countOrdersByStatus,
  listFailedDeliveries,
  listOrders,
  type OrderStatus,
} from '@/lib/store';

export const dynamic = 'force-dynamic';

const STATUSES: Array<{ key: OrderStatus | 'ALL'; label: string }> = [
  { key: 'ALL', label: 'အားလုံး' },
  { key: 'PENDING', label: 'စောင့်ဆိုင်း' },
  { key: 'APPROVED', label: 'အတည်ပြု' },
  { key: 'REJECTED', label: 'ပယ်ချ' },
];

type Props = {
  searchParams: Promise<{ status?: string; from?: string; to?: string }>;
};

export default async function AdminOrdersPage({ searchParams }: Props) {
  const params = await searchParams;
  const status = (['PENDING', 'APPROVED', 'REJECTED'] as const).includes(
    params.status as OrderStatus,
  )
    ? (params.status as OrderStatus)
    : 'ALL';
  const from = params.from ?? '';
  const to = params.to ?? '';

  const orders = listOrders({ status, from, to, limit: 200 });
  const counts = countOrdersByStatus();
  const revenue = approvedRevenue();
  const failed = listFailedDeliveries();
  const failedOrderIds = Array.from(new Set(failed.map((row) => row.order_id).filter(Boolean)));

  return (
    <>
      <div className="admin-topbar">
        <div>
          <h1 className="admin-title">မှာယူမှုများ</h1>
          <p className="admin-sub">ငွေလွှဲပြေစာ စစ်ဆေးအတည်ပြုရန် စောင့်ဆိုင်းနေသော မှာယူမှုများ</p>
        </div>
        <Link href="/" className="btn btn--ghost btn--sm" target="_blank" rel="noreferrer">
          ဆိုင်သို့ ကြည့်ရန် ↗
        </Link>
      </div>

      <div className="stat-grid" style={{ marginBottom: 22 }}>
        <div className="stat">
          <div className="stat__label">စောင့်ဆိုင်းနေသည်</div>
          <div className="stat__value">{counts.PENDING}</div>
          <div className="stat__hint">စစ်ဆေးရန် လိုအပ်သည်</div>
        </div>
        <div className="stat">
          <div className="stat__label">အတည်ပြုပြီး</div>
          <div className="stat__value">{counts.APPROVED}</div>
          <div className="stat__hint">ဒေါင်းလုဒ် ရရှိနိုင်သည်</div>
        </div>
        <div className="stat">
          <div className="stat__label">ပယ်ချပြီး</div>
          <div className="stat__value">{counts.REJECTED}</div>
          <div className="stat__hint">အသိပေးအီးမေးလ် ပို့ထားသည်</div>
        </div>
        <div className="stat">
          <div className="stat__label">အတည်ပြု ဝင်ငွေ</div>
          <div className="stat__value" style={{ fontSize: '1.25rem' }}>
            {formatMmk(revenue)}
          </div>
          <div className="stat__hint">Asia/Yangon</div>
        </div>
      </div>

      {failedOrderIds.length > 0 ? (
        <div className="notice notice--warn" style={{ marginBottom: 18 }}>
          <span className="notice__icon" aria-hidden="true">
            !
          </span>
          <span>
            အီးမေးလ် ပို့ဆောင်မှု မအောင်မြင်သော မှာယူမှု {failedOrderIds.length} ခု ရှိပါသည်။
            မှာယူမှုအသေးစိတ်ထဲတွင် ပြန်ပို့နိုင်ပါသည်။
          </span>
        </div>
      ) : null}

      <div className="filter-bar">
        <div className="tabs" role="tablist" aria-label="အခြေအနေ">
          {STATUSES.map((item) => (
            <Link
              key={item.key}
              href={`/admin?status=${item.key === 'ALL' ? 'ALL' : item.key}${from ? `&from=${from}` : ''}${to ? `&to=${to}` : ''}`}
              aria-current={status === item.key ? 'page' : undefined}
              role="tab"
            >
              {item.label}
            </Link>
          ))}
        </div>

        <form method="get" action="/admin" className="row" style={{ marginLeft: 'auto' }}>
          <input type="hidden" name="status" value={status} />
          <label className="small muted" htmlFor="from">
            မှ
          </label>
          <input id="from" name="from" type="date" className="input" defaultValue={from} style={{ width: 150, minHeight: 38 }} />
          <label className="small muted" htmlFor="to">
            အထိ
          </label>
          <input id="to" name="to" type="date" className="input" defaultValue={to} style={{ width: 150, minHeight: 38 }} />
          <button type="submit" className="btn btn--sm btn--ghost">
            စစ်ထုတ်ရန်
          </button>
          {from || to ? (
            <Link href={`/admin?status=${status}`} className="small">
              ရှင်းလင်းရန်
            </Link>
          ) : null}
        </form>
      </div>

      {orders.length === 0 ? (
        <div className="card card__pad" style={{ textAlign: 'center', padding: '48px 20px' }}>
          <h2 style={{ fontSize: '1.02rem' }}>မှာယူမှု မရှိပါ</h2>
          <p className="small muted" style={{ marginTop: 6 }}>
            {status === 'ALL'
              ? 'မှာယူမှုအသစ်များ ရောက်လာပါက ဤနေရာတွင် ပေါ်လာပါမည်။'
              : 'ရွေးချယ်ထားသော အခြေအနေအတွက် မှာယူမှု မရှိပါ။'}
          </p>
        </div>
      ) : (
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>မှာယူမှုအမှတ်</th>
                <th>စာအုပ်</th>
                <th>ဝယ်ယူသူ</th>
                <th>အချိန်</th>
                <th>ပမာဏ</th>
                <th>အခြေအနေ</th>
                <th aria-label="လုပ်ဆောင်ချက်" />
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td className="mono">{order.order_number}</td>
                  <td style={{ maxWidth: 220 }}>{order.book_title_snapshot}</td>
                  <td>
                    <div>{order.customer_name}</div>
                    <div className="tiny muted">{order.customer_email}</div>
                  </td>
                  <td className="small muted nowrap">{formatDateTime(order.created_at)}</td>
                  <td className="nowrap">{formatMmk(order.price_mmk_snapshot)}</td>
                  <td>
                    <StatusBadge status={order.status} />
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <Link href={`/admin/orders/${order.id}`} className="btn btn--sm btn--ghost">
                      ကြည့်ရန်
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
