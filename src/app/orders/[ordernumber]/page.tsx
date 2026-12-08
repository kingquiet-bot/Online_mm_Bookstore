import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { SiteHeader } from '@/components/siteheader';
import { SiteFooter } from '@/components/sitefooter';
import { CopyButton } from '@/components/copybutton';
import { StatusBadge } from '@/components/statusbadge';
import { formatMmk } from '@/lib/format';
import { getT } from '@/lib/locale';
import { getOrderByNumber } from '@/lib/store';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Order received',
  robots: { index: false, follow: false },
};

type Props = { params: Promise<{ ordernumber: string }> };

export default async function ConfirmationPage({ params }: Props) {
  const { ordernumber } = await params;
  const order = getOrderByNumber(decodeURIComponent(ordernumber));
  if (!order) notFound();

  const { locale, t } = await getT();
  const bookTitle =
    locale === 'en'
      ? order.book_title_en_snapshot || order.book_title_snapshot
      : order.book_title_snapshot;
  const maskedEmail = order.customer_email.replace(/(.{2}).*(@.*)/, '$1•••$2');

  return (
    <>
      <SiteHeader />
      <main className="container narrow">
        <div className="confirm-hero">
          <div className="confirm-check" aria-hidden="true">
            ✓
          </div>
          <h1 className="page-title">{t('မှာယူမှု လက်ခံရရှိပါသည်')}</h1>
          <p className="page-sub" style={{ margin: '8px auto 0' }}>
            {t('ငွေလွှဲပြေစာကို အုပ်ချုပ်သူ စစ်ဆေးပြီးပါက အတည်ပြုချက် အီးမေးလ်ကို ပို့ပေးပါမည်။')}
          </p>
          <div className="order-number">
            <span>{order.order_number}</span>
            <CopyButton
              value={order.order_number}
              label={t('အမှတ် ကူးယူရန်')}
              copiedLabel={t('ကူးယူပြီး')}
              className="copy-btn"
            />
          </div>
          <p className="tiny muted">
            {t('ဤမှာယူမှုအမှတ်ကို သိမ်းထားပါ။ အခြေအနေ စစ်ဆေးရန် လိုအပ်ပါမည်။')}
          </p>
        </div>

        <div className="card card__pad stack" style={{ marginBottom: 40 }}>
          <div className="spread">
            <div>
              <div className="tiny muted">{t('စာအုပ်')}</div>
              <div className="strong">{bookTitle}</div>
            </div>
            <StatusBadge status={order.status} />
          </div>
          <div className="divider" style={{ margin: '6px 0' }} />
          <div className="spread">
            <span className="small muted">{t('ကျသင့်ငွေ')}</span>
            <span className="price">{formatMmk(order.price_mmk_snapshot)}</span>
          </div>

          <div className="notice notice--info" style={{ marginTop: 8 }}>
            <span className="notice__icon" aria-hidden="true">
              i
            </span>
            <span>
              {t('အတည်ပြုချက် အီးမေးလ်ကို {email} သို့ ပို့ထားပါသည်။ အီးမေးလ် မတွေ့ပါက Spam/Junk ဖိုဒါကို စစ်ဆေးပါ။', {
                email: maskedEmail,
              })}
            </span>
          </div>

          <div className="steps" style={{ marginTop: 14 }}>
            <div className="step">
              <div>
                <div className="step__title">{t('အုပ်ချုပ်သူ စစ်ဆေးနေသည်')}</div>
                <div className="step__body">
                  {t(
                    'ငွေလွှဲပြေစာနှင့် ငွေလွှဲမှုကို တိုက်ဆိုင်စစ်ဆေးပါသည်။ များသောအားဖြင့် ၂၄ နာရီအတွင်း ပြီးစီးပါသည်။',
                  )}
                </div>
              </div>
            </div>
            <div className="step">
              <div>
                <div className="step__title">{t('အတည်ပြုချက် အီးမေးလ်')}</div>
                <div className="step__body">
                  {t('အတည်ပြုပြီးပါက လုံခြုံသော ဒေါင်းလုဒ်လင့်ကို အီးမေးလ်ဖြင့် ပို့ပါမည်။')}
                </div>
              </div>
            </div>
            <div className="step">
              <div>
                <div className="step__title">{t('ဒေါင်းလုဒ် ရယူပါ')}</div>
                <div className="step__body">
                  {t('လင့်ကို ဖွင့်ပြီး PDF ကို ဒေါင်းလုဒ်ရယူနိုင်ပါသည်။ လင့်သည် သင့်အတွက်သာ ဖြစ်ပါသည်။')}
                </div>
              </div>
            </div>
          </div>

          <div className="row" style={{ marginTop: 8 }}>
            <Link href="/check-order" className="btn">
              {t('မှာယူမှု အခြေအနေ စစ်ရန်')}
            </Link>
            <Link href="/" className="btn btn--ghost">
              {t('စာအုပ်များ ဆက်ကြည့်ရန်')}
            </Link>
          </div>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
