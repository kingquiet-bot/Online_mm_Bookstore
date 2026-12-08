import Link from 'next/link';
import { SiteHeader } from '@/components/siteheader';
import { SiteFooter } from '@/components/sitefooter';
import { getT } from '@/lib/locale';

export default async function NotFound() {
  const { t } = await getT();
  return (
    <>
      <SiteHeader />
      <main className="container narrow" style={{ padding: '80px 20px', textAlign: 'center' }}>
        <div className="eyebrow" style={{ justifyContent: 'center' }}>
          404
        </div>
        <h1 style={{ fontSize: '1.5rem', marginTop: 10 }}>{t('စာမျက်နှာ ရှာမတွေ့ပါ')}</h1>
        <p className="small muted" style={{ marginTop: 8 }}>
          {t('လင့်သည် မှားယွင်းနေခြင်း သို့မဟုတ် စာအုပ်ကို ဖယ်ရှားထားခြင်း ဖြစ်နိုင်ပါသည်။')}
        </p>
        <Link href="/" className="btn" style={{ marginTop: 22 }}>
          {t('ပင်မစာမျက်နှာသို့')}
        </Link>
      </main>
      <SiteFooter />
    </>
  );
}
