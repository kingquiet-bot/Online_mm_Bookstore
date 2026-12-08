import type { Metadata } from 'next';
import './globals.css';
import { I18nProvider } from '@/components/i18nprovider';
import { getLocale } from '@/lib/locale';
import { translate } from '@/lib/i18n';

export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const t = (text: string) => translate(locale, text);
  return {
    title: {
      default: t('မင်္ဂလာ စာအုပ်တိုက် — မြန်မာ ဒစ်ဂျစ်တယ် စာအုပ်'),
      template: `%s · ${t('မင်္ဂလာ စာအုပ်တိုက်')}`,
    },
    description: t(
      'မြန်မာစာအုပ်များကို PDF ပုံစံဖြင့် ဝယ်ယူနိုင်သော ဒစ်ဂျစ်တယ် စာအုပ်ဆိုင်။ ငွေလွှဲပြေစာ တင်သွင်းပြီး အတည်ပြုချက် ရရှိသည်နှင့် လုံခြုံစွာ ဒေါင်းလုဒ်ရယူနိုင်ပါသည်။',
    ),
    robots: { index: true, follow: true },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  return (
    <html lang={locale}>
      <body>
        <I18nProvider locale={locale}>{children}</I18nProvider>
      </body>
    </html>
  );
}
