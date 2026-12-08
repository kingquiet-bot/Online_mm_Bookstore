import Link from 'next/link';
import { LanguageSwitch } from '@/components/languageswitch';
import { storeName, storeTagline } from '@/lib/content';
import { getT } from '@/lib/locale';
import { getSettings } from '@/lib/settings';
import { isReadOnlyDemo } from '@/lib/demo';

export async function SiteHeader() {
  const { locale, t } = await getT();
  const settings = getSettings();

  return (
    <header className="site-header">
      <div className="container site-header__inner">
        <Link
          href="/"
          className="brand"
          aria-label={`${storeName(settings, locale)} — ${t('ပင်မစာမျက်နှာသို့')}`}
        >
          <span className="brand__mark" aria-hidden="true">
            မဂ
          </span>
          <span className="brand__text">
            <span className="brand__name">{storeName(settings, locale)}</span>
            <span className="brand__tag">{storeTagline(settings, locale)}</span>
          </span>
        </Link>
        <nav className="site-nav" aria-label={t('ပင်မ လမ်းညွှန်')}>
          <Link href="/#books">{t('စာအုပ်များ')}</Link>
          {!isReadOnlyDemo() && <Link href="/check-order">{t('Order စစ်ရန်')}</Link>}
          {!isReadOnlyDemo() && <Link href="/admin">{t('အုပ်ချုပ်သူ')}</Link>}
        </nav>
        <LanguageSwitch locale={locale} />
      </div>
    </header>
  );
}
