import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { SiteHeader } from '@/components/siteheader';
import { SiteFooter } from '@/components/sitefooter';
import { coverKeyFor, localizeBook } from '@/lib/content';
import { formatAmount } from '@/lib/format';
import { getT } from '@/lib/locale';
import { coverUrl } from '@/lib/media';
import { getPublishedBookBySlug, listActivePaymentMethods } from '@/lib/store';
import { turnstileSiteKey } from '@/lib/turnstile';
import { OrderForm } from './orderform';
import { isReadOnlyDemo } from '@/lib/demo';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const book = getPublishedBookBySlug(slug);
  const { locale, t } = await getT();
  if (!book) return { title: t('စာအုပ် မှာယူရန်') };
  return { title: `${localizeBook(book, locale).title} — ${t('မှာယူရန်')}` };
}

export default async function OrderPage({ params }: Props) {
  const { slug } = await params;
  const book = getPublishedBookBySlug(slug);
  if (!book) notFound();

  const { locale, t } = await getT();
  if (isReadOnlyDemo()) {
    return (
      <>
        <SiteHeader />
        <main className="container" style={{ paddingBlock: '4rem' }}>
          <h1>{t('သရုပ်ပြ စာမျက်နှာ')}</h1>
          <p>{t('ဤယာယီသရုပ်ပြတွင် အော်ဒါတင်ခြင်းကို ပိတ်ထားပါသည်။')}</p>
          <Link href={`/books/${book.slug}`} className="btn">{t('စာအုပ်သို့ ပြန်သွားရန်')}</Link>
        </main>
        <SiteFooter />
      </>
    );
  }
  const display = localizeBook(book, locale);
  const methods = listActivePaymentMethods();
  const cover = coverUrl(coverKeyFor(book, locale));
  const siteKey = turnstileSiteKey();

  return (
    <>
      <SiteHeader />
      <main className="container">
        <div className="page-head">
          <nav className="small muted" aria-label={t('လမ်းကြောင်း')}>
            <Link href="/">{t('စာအုပ်များ')}</Link>
            <span aria-hidden="true"> / </span>
            <Link href={`/books/${book.slug}`}>{display.title}</Link>
            <span aria-hidden="true"> / </span>
            <span>{t('မှာယူရန်')}</span>
          </nav>
          <h1 className="page-title">{t('စာအုပ် မှာယူရန်')}</h1>
          <p className="page-sub">
            {t(
              'ငွေလွှဲပြေစာ တင်သွင်းပြီးနောက် အုပ်ချုပ်သူက စစ်ဆေးအတည်ပြုပါမည်။ အတည်ပြုချက် အီးမေးလ် ရရှိသည်နှင့် ဒေါင်းလုဒ်လင့်ကို အသုံးပြုနိုင်ပါသည်။',
            )}
          </p>
        </div>

        <div className="order-layout">
          <OrderForm book={book} methods={methods} siteKey={siteKey} />

          <aside className="stack" style={{ position: 'sticky', top: 92 }}>
            <div className="card card__pad">
              <div className="eyebrow">{t('သင့်မှာယူမှု')}</div>
              <div className="summary-book" style={{ marginTop: 14 }}>
                {cover ? (
                  <img src={cover} alt={`${display.title} — ${t('မျက်နှာဖုံး')}`} width={156} height={218} />
                ) : (
                  <div
                    style={{
                      width: 78,
                      aspectRatio: '3 / 4.2',
                      borderRadius: 8,
                      background: '#e9efec',
                    }}
                  />
                )}
                <div>
                  <div className="strong" style={{ lineHeight: 1.8 }}>
                    {display.title}
                  </div>
                  <div className="tiny muted">{display.author}</div>
                  <div className="tiny muted">{t('PDF · ဒစ်ဂျစ်တယ် စာအုပ်')}</div>
                </div>
              </div>

              <div className="divider" />

              <div className="spread">
                <span className="small muted">{t('ကျသင့်ငွေ')}</span>
                <span className="price" style={{ fontSize: '1.14rem' }}>
                  {formatAmount(book.price_mmk)} <span className="price__unit">{t('ကျပ်')}</span>
                </span>
              </div>

              <div className="notice notice--warn" style={{ marginTop: 18 }}>
                <span className="notice__icon" aria-hidden="true">
                  !
                </span>
                <span className="tiny">
                  {t(
                    'ငွေလွှဲပြေစာ မတင်သွင်းမီ ငွေလွှဲပြီးကြောင်း သေချာပါစေ။ အတည်ပြုချိန်တွင် မှာယူမှုအမှတ်နှင့် အီးမေးလ်ကို တွဲဖက်အသုံးပြု၍ အခြေအနေ စစ်နိုင်ပါသည်။',
                  )}
                </span>
              </div>
            </div>

            <div className="panel">
              <div className="how__title">{t('အဆင့်များ')}</div>
              <div className="steps" style={{ marginTop: 14 }}>
                <div className="step">
                  <div>
                    <div className="step__title">{t('ငွေလွှဲပါ')}</div>
                    <div className="step__body">{t('ရွေးချယ်ထားသော အကောင့်သို့ ကျသင့်ငွေ လွှဲပါ။')}</div>
                  </div>
                </div>
                <div className="step">
                  <div>
                    <div className="step__title">{t('ပြေစာ တင်ပါ')}</div>
                    <div className="step__body">{t('ငွေလွှဲပြေစာ ပုံနှင့် အချက်အလက် ဖြည့်ပါ။')}</div>
                  </div>
                </div>
                <div className="step">
                  <div>
                    <div className="step__title">{t('အတည်ပြုချက် စောင့်ပါ')}</div>
                    <div className="step__body">{t('အတည်ပြုပြီးပါက အီးမေးလ်မှ ဒေါင်းလုဒ်လင့် ရပါမည်။')}</div>
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
