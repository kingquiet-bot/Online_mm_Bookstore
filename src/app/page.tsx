import Link from 'next/link';
import { SiteHeader } from '@/components/siteheader';
import { SiteFooter } from '@/components/sitefooter';
import { coverKeyFor, localizeBook, storeIntro, storeName } from '@/lib/content';
import { formatAmount } from '@/lib/format';
import type { Locale } from '@/lib/i18n';
import { getT, type Translator } from '@/lib/locale';
import { coverUrl } from '@/lib/media';
import { getSettings } from '@/lib/settings';
import { isReadOnlyDemo } from '@/lib/demo';
import { listPublishedBooks, type Book } from '@/lib/store';

export const dynamic = 'force-dynamic';

function BookCard({
  book,
  locale,
  t,
}: {
  book: Book;
  locale: Locale;
  t: Translator;
}) {
  const cover = coverUrl(coverKeyFor(book, locale));
  const display = localizeBook(book, locale);
  return (
    <article className="book-card">
      <Link
        href={`/books/${book.slug}`}
        className="book-card__cover"
        aria-label={`${display.title} — ${t('အသေးစိတ်')}`}
      >
        {cover ? (
          <img
            src={cover}
            alt={`${display.title} — ${t('မျက်နှာဖုံး')}`}
            width={600}
            height={840}
            loading="lazy"
          />
        ) : (
          <div style={{ display: 'grid', placeItems: 'center', height: '100%', color: 'var(--muted)' }}>
            {t('မျက်နှာဖုံး မရှိပါ')}
          </div>
        )}
      </Link>
      <div className="book-card__body">
        <h3 className="book-card__title">
          <Link href={`/books/${book.slug}`} style={{ color: 'inherit', textDecoration: 'none' }}>
            {display.title}
          </Link>
        </h3>
        <div className="book-card__author">{display.author}</div>
        <p className="book-card__desc">{display.description}</p>
        <div className="book-card__foot">
          <span className="price">
            {formatAmount(book.price_mmk)} <span className="price__unit">{t('ကျပ်')}</span>
          </span>
          {!isReadOnlyDemo() && (
            <Link href={`/books/${book.slug}/order`} className="book-card__link">
              {t('မှာယူမည်')}
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

export default async function HomePage() {
  const { locale, t } = await getT();
  const settings = getSettings();
  const books = listPublishedBooks();

  return (
    <>
      <SiteHeader />
      <main>
        <section className="hero">
          <div className="container hero__grid">
            <div>
              <span className="eyebrow">{t('မြန်မာ · ဒစ်ဂျစ်တယ် စာအုပ်')}</span>
              <h1 className="hero__title">{storeName(settings, locale)}</h1>
              <p className="hero__intro">{storeIntro(settings, locale)}</p>
              <div className="hero__actions">
                <Link href="#books" className="btn btn--lg">
                  {t('စာအုပ်များ ကြည့်ရန်')}
                </Link>
                {!isReadOnlyDemo() && (
                  <Link href="/check-order" className="btn btn--ghost btn--lg">
                    {t('Order စစ်ရန်')}
                  </Link>
                )}
              </div>
            </div>
            <aside className="hero__aside">
              <div className="how">
                <div className="how__title">{t('ဘယ်လိုဝယ်ယူရမလဲ')}</div>
                <ol>
                  <li>
                    <span className="how__num">1</span>
                    <span className="how__label">
                      {t('စာအုပ်ရွေးပြီး မှာယူပါ။ အမည်၊ ဖုန်းနံပါတ်နှင့် အီးမေးလ် ဖြည့်ပါ။')}
                    </span>
                  </li>
                  <li>
                    <span className="how__num">2</span>
                    <span className="how__label">
                      {t('ဘဏ် သို့မဟုတ် ဝေါလက်သို့ ငွေလွှဲပြီး ငွေလွှဲပြေစာ ပုံကို တင်ပါ။')}
                    </span>
                  </li>
                  <li>
                    <span className="how__num">3</span>
                    <span className="how__label">
                      {t('အုပ်ချုပ်သူ အတည်ပြုပြီးပါက အီးမေးလ်မှ လုံခြုံသော ဒေါင်းလုဒ်လင့်ကို ရယူပါ။')}
                    </span>
                  </li>
                </ol>
              </div>
            </aside>
          </div>
        </section>

        <section id="books" className="container" style={{ paddingBottom: 20 }}>
          <div className="section-head">
            <h2 className="section-title">{t('ရရှိနိုင်သော စာအုပ်များ')}</h2>
            {books.length > 0 ? (
              <span className="small muted">{t('{count} အုပ်', { count: books.length })}</span>
            ) : null}
          </div>

          {books.length === 0 ? (
            <div className="card card__pad" style={{ textAlign: 'center', padding: '52px 24px' }}>
              <h3 style={{ fontSize: '1.05rem' }}>{t('စာအုပ်များ မရှိသေးပါ')}</h3>
              <p className="small muted" style={{ marginTop: 6 }}>
                {t('အုပ်ချုပ်သူက စာအုပ်အသစ်များ ထည့်သွင်းပြီးပါက ဤနေရာတွင် ပေါ်လာပါမည်။')}
              </p>
            </div>
          ) : (
            <div className="book-grid">
              {books.map((book) => (
                <BookCard key={book.id} book={book} locale={locale} t={t} />
              ))}
            </div>
          )}
        </section>

        <section className="container" style={{ paddingTop: 26 }}>
          <div className="panel" style={{ display: 'grid', gap: 18 }}>
            <div className="spread" style={{ alignItems: 'flex-start' }}>
              <div style={{ maxWidth: '60ch' }}>
                <div className="eyebrow">{t('လုံခြုံမှု')}</div>
                <h2 className="section-title" style={{ marginTop: 8 }}>
                  {t('သင့်အချက်အလက်နှင့် စာအုပ်ဖိုင်များကို သီးသန့် ထိန်းသိမ်းပါသည်')}
                </h2>
                <p className="small muted" style={{ marginTop: 6 }}>
                  {t(
                    'PDF ဖိုင်များနှင့် ငွေလွှဲပြေစာများကို အများပြည်သူ ကြည့်ရှုနိုင်သော နေရာတွင် မထားရှိပါ။ အတည်ပြုပြီး မှာယူမှုများအတွက်သာ ကုဒ်ဖြင့် ကာကွယ်ထားသော ဒေါင်းလုဒ်လင့် ထုတ်ပေးပါသည်။',
                  )}
                </p>
              </div>
              <Link href="/check-order" className="btn btn--ghost">
                {t('မှာယူမှု အခြေအနေ စစ်ရန်')}
              </Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
