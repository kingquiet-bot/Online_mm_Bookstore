'use client';

import { useT } from '@/components/i18nprovider';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const { t } = useT();
  return (
    <div className="container narrow" style={{ padding: '70px 20px' }}>
      <div className="card card__pad" style={{ textAlign: 'center' }}>
        <div className="download-icon download-icon--err" aria-hidden="true">
          !
        </div>
        <h1 style={{ fontSize: '1.3rem' }}>{t('တစ်ခုခု မှားယွင်းသွားပါသည်')}</h1>
        <p className="small muted" style={{ marginTop: 8 }}>
          {t('စာမျက်နှာကို ပြန်လည်ဖွင့်ကြည့်ပါ။ ပြဿနာ ဆက်ဖြစ်နေပါက အုပ်ချုပ်သူကို ဆက်သွယ်ပါ။')}
        </p>
        {error.digest ? (
          <p className="tiny mono muted" style={{ marginTop: 10 }}>
            {t('ရည်ညွှန်း')}: {error.digest}
          </p>
        ) : null}
        <button type="button" className="btn" style={{ marginTop: 20 }} onClick={() => reset()}>
          {t('ထပ်မံကြိုးစားရန်')}
        </button>
      </div>
    </div>
  );
}
