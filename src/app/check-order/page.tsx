import type { Metadata } from 'next';
import { SiteHeader } from '@/components/siteheader';
import { SiteFooter } from '@/components/sitefooter';
import { getT } from '@/lib/locale';
import { CheckOrderForm } from './checkorderform';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await getT();
  return {
    title: t('မှာယူမှု အခြေအနေ စစ်ရန်'),
    robots: { index: false, follow: false },
  };
}

export default async function CheckOrderPage() {
  const { t } = await getT();
  return (
    <>
      <SiteHeader />
      <main className="container narrow" style={{ paddingBottom: 60 }}>
        <div className="page-head">
          <span className="eyebrow">{t('Order စစ်ရန်')}</span>
          <h1 className="page-title">{t('မှာယူမှု အခြေအနေ စစ်ဆေးရန်')}</h1>
          <p className="page-sub">
            {t(
              'မှာယူစဉ် ရရှိခဲ့သော မှာယူမှုအမှတ်နှင့် သုံးခဲ့သော အီးမေးလ်ကို ထည့်ပါ။ အတည်ပြုပြီးသား မှာယူမှုအတွက် ဒေါင်းလုဒ်လင့်အသစ်ကို ဤနေရာတွင် ရယူနိုင်ပါသည်။',
            )}
          </p>
        </div>
        <CheckOrderForm />
      </main>
      <SiteFooter />
    </>
  );
}
