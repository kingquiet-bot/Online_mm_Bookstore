import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import { SiteHeader } from '@/components/siteheader';
import { SiteFooter } from '@/components/sitefooter';
import { coverKeyFor, localizeBook } from '@/lib/content';
import { formatAmount } from '@/lib/format';
import { getT } from '@/lib/locale';
import { coverUrl } from '@/lib/media';
import { getPublishedBookBySlug } from '@/lib/store';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const book = getPublishedBookBySlug(slug);
  if (!book) return { title: 'Book not found' };
  const { locale } = await getT();
  const display = localizeBook(book, locale);
  return {
    title: display.title,
    description: display.description.slice(0, 160),
  };
}

export default async function BookDetailPage({ params }: Props) {
  const { slug } = await params;
  const book = getPublishedBookBySlug(slug);
  if (!book) notFound();

  const { locale, t } = await getT();
  const display = localizeBook(book, locale);
  const cover = coverUrl(coverKeyFor(book, locale));
  const chapters = display.chapters;

  return (
    <>
      <SiteHeader />
      <main>
        <div className="container" style={{ paddingTop: 14 }}>
          <nav className="small muted" aria-label={t('လမ်းကြောင်း')}>
            <Link href="/">{t('စာအုပ်များ')}</Link>
            <span aria-hidden="true"> / </span>
            <span>{display.title}</span>
          </nav>
        </div>

        <article className="container book-detail">
          <div className="book-detail__cover">
            {cover ? (
              <img src={cover} alt={`${display.title} — ${t('မျက်နှာဖုံး')}`} width={680} height={952} />
            ) : (
              <div className="card" style={{ aspectRatio: '3 / 4.2', display: 'grid', placeItems: 'center' }}>
                {t('မျက်နှာဖုံး မရှိပါ')}
              </div>
            )}
            <div className="book-detail__meta">
              <span>{t('PDF ဖိုင် · ဒေါင်းလုဒ်ဖြင့် ဖတ်ရှုနိုင်')}</span>
              <span>{t('ငွေလွှဲပြေစာ အတည်ပြုပြီးမှ ရရှိမည်')}</span>
            </div>
          </div>

          <div>
            <span className="eyebrow">{t('ဒစ်ဂျစ်တယ် စာအုပ်')}</span>
            <h1 className="book-detail__title" style={{ marginTop: 10 }}>
              {display.title}
            </h1>
            {display.subtitle ? <p className="book-detail__subtitle">{display.subtitle}</p> : null}
            <p className="book-detail__author">{t('ရေးသားသူ — {author}', { author: display.author })}</p>

            <div className="book-detail__price-row">
              <span className="book-detail__price">
                {formatAmount(book.price_mmk)}{' '}
                <span style={{ fontSize: '1rem', fontWeight: 500 }}>{t('ကျပ်')}</span>
              </span>
              <Link href={`/books/${book.slug}/order`} className="btn btn--lg">
                {t('မှာယူမည်')}
              </Link>
              <Link href="/check-order" className="btn btn--ghost btn--lg">
                {t('Order စစ်ရန်')}
              </Link>
            </div>

            <p className="book-detail__desc">{display.description}</p>

            {chapters.length > 0 ? (
              <section className="toc" aria-labelledby="toc-title">
                <h2 className="toc__title" id="toc-title">
                  {t('မာတိကာ')}
                </h2>
                <ol>
                  {chapters.map((chapter, index) => (
                    <li key={`${chapter}-${index}`}>{chapter}</li>
                  ))}
                </ol>
              </section>
            ) : null}

            <div className="notice notice--info" style={{ marginTop: 30 }}>
              <span className="notice__icon" aria-hidden="true">
                i
              </span>
              <span>
                {t(
                  'မှာယူပြီးနောက် ငွေလွှဲပြေစာ တင်သွင်းရပါမည်။ အုပ်ချုပ်သူ အတည်ပြုပြီးပါက ဒေါင်းလုဒ်လင့်ကို သင်ဖြည့်ထားသော အီးမေးလ်သို့ ပို့ပေးပါမည်။ လင့်တွင် သက်တမ်းမသတ်မှတ်ထားပါ၊ သို့သော် မှာယူမှုကို ထပ်မံစစ်ဆေးတိုင်း လင့်အသစ် ထွက်ပေါ်ပြီး ယခင်လင့် ပျက်ပြယ်သွားပါမည်။',
                )}
              </span>
            </div>
          </div>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}
