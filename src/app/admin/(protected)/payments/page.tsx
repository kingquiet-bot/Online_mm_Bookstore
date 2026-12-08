import Link from 'next/link';
import { togglePaymentMethodAction } from '@/app/actions/admin';
import { PaymentEditor } from '@/components/admin/paymenteditor';
import { listAllPaymentMethods } from '@/lib/store';

export const dynamic = 'force-dynamic';

export default async function AdminPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const { edit } = await searchParams;
  const methods = listAllPaymentMethods();
  const editing = edit ? methods.find((method) => method.id === edit) ?? null : null;

  return (
    <>
      <div className="admin-topbar">
        <div>
          <h1 className="admin-title">ငွေပေးချေမှု နည်းလမ်းများ</h1>
          <p className="admin-sub">မှာယူသူများ ငွေလွှဲရမည့် ဘဏ်/ဝေါလက် အကောင့်များ</p>
        </div>
      </div>

      <div className="detail-grid">
        <div className="stack">
          {methods.length === 0 ? (
            <div className="card card__pad" style={{ textAlign: 'center' }}>
              <p className="small muted">ငွေပေးချေမှု နည်းလမ်း မရှိသေးပါ။ ညာဘက်တွင် ထည့်ပါ။</p>
            </div>
          ) : (
            methods.map((method) => (
              <div className="card card__pad" key={method.id}>
                <div className="spread" style={{ alignItems: 'flex-start' }}>
                  <div style={{ minWidth: 0 }}>
                    <div className="row" style={{ gap: 8 }}>
                      <span className="strong">{method.provider_name}</span>
                      {method.is_active === 1 ? (
                        <span className="badge badge--approved">အသုံးပြုနေသည်</span>
                      ) : (
                        <span className="badge badge--neutral">ပိတ်ထား</span>
                      )}
                      <span className="tiny muted">အစီအစဉ် {method.sort_order}</span>
                    </div>
                    <div className="small muted" style={{ marginTop: 4 }}>
                      {method.account_name}
                    </div>
                    <div className="mono" style={{ marginTop: 2 }}>
                      {method.account_number}
                    </div>
                  </div>
                  <div className="row" style={{ gap: 6 }}>
                    <Link href={`/admin/payments?edit=${method.id}`} className="btn btn--sm btn--ghost">
                      ပြင်ရန်
                    </Link>
                    <form action={togglePaymentMethodAction}>
                      <input type="hidden" name="id" value={method.id} />
                      <button type="submit" className="btn btn--sm btn--ghost">
                        {method.is_active === 1 ? 'ပိတ်ရန်' : 'ဖွင့်ရန်'}
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            ))
          )}

          <div className="notice notice--info">
            <span className="notice__icon" aria-hidden="true">
              i
            </span>
            <span>
              ဤနေရာတွင် ထည့်ထားသော အကောင့်အချက်အလက်များသည် မှာယူစာမျက်နှာတွင် ချက်ချင်း ပေါ်လာပါမည်။
              စမ်းသပ်ရန် အကောင့်အတု ထည့်ထားပါသည် — စစ်မှန်သော အကောင့်များ မထည့်မီ ဒေတာကို ပြန်လည်စစ်ပါ။
            </span>
          </div>
        </div>

        <div style={{ position: 'sticky', top: 20 }}>
          <PaymentEditor key={editing?.id ?? 'new'} method={editing} />
        </div>
      </div>
    </>
  );
}
