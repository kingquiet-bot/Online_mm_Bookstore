import Link from 'next/link';
import { storeName, storeTagline } from '@/lib/content';
import { getT } from '@/lib/locale';
import { getSettings } from '@/lib/settings';
import { isReadOnlyDemo } from '@/lib/demo';

export async function SiteFooter() {
  const { locale, t } = await getT();
  const settings = getSettings();
  const tagline = storeTagline(settings, locale);
  const privacy = t('ငွေလွှဲပြေစာများကို လုံခြုံစွာ သိမ်းဆည်းပြီး အုပ်ချုပ်သူသာ ကြည့်ရှုနိုင်ပါသည်။');

  return (
    <footer className="site-footer">
      <div className="container site-footer__inner">
        <div style={{ maxWidth: '46ch' }}>
          <div className="strong" style={{ color: 'var(--ink)' }}>
            {storeName(settings, locale)}
          </div>
          <p style={{ marginTop: 4 }}>
            {locale === 'en' ? `${tagline}. ${privacy}` : `${tagline}။ ${privacy}`}
          </p>
        </div>
        <div className="stack" style={{ gap: 8 }}>
          <div className="footer-links">
            <Link href="/">{t('စာအုပ်များ')}</Link>
            {!isReadOnlyDemo() && <Link href="/check-order">{t('Order စစ်ရန်')}</Link>}
            {!isReadOnlyDemo() && <Link href="/admin">{t('အုပ်ချုပ်သူ')}</Link>}
          </div>
          <div className="tiny">
            {t('မှာယူမှုအခြေအနေနှင့် ဒေါင်းလုဒ်လင့်များကို အီးမေးလ်ဖြင့် ပေးပို့ပါသည်။')}
          </div>
        </div>
      </div>
    </footer>
  );
}
