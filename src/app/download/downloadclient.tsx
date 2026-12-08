'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useT } from '@/components/i18nprovider';

type Phase = 'working' | 'done' | 'error';

type Failure = { code: string; message: string };

const FAILURE_COPY: Record<string, string> = {
  invalid:
    'ဤဒေါင်းလုဒ်လင့်သည် မမှန်ကန်ပါ သို့မဟုတ် သက်တမ်းကုန်ဆုံးသွားပါပြီ။ မှာယူမှုကို ပြန်လည်စစ်ဆေး၍ လင့်အသစ် ရယူပါ။',
  expired: 'ဤလင့်၏ သက်တမ်း ကုန်ဆုံးသွားပါပြီ။ လင့်အသစ် ရယူပါ။',
  exhausted: 'ဒေါင်းလုဒ် အရေအတွက် ကန့်သတ်ချက် ပြည့်သွားပါပြီ။ အုပ်ချုပ်သူကို ဆက်သွယ်ပါ။',
  rate_limited: 'ဒေါင်းလုဒ် ကြိုးစားမှု များလွန်းနေပါသည်။ ခဏစောင့်ပြီး ထပ်မံကြိုးစားပါ။',
  file_unavailable: 'ဖိုင်ကို ယာယီ ရယူ၍ မရပါ။ ခဏနေပြီး ထပ်မံကြိုးစားပါ။',
  bad_request: 'လင့်သည် မပြည့်စုံပါ။ မှာယူမှုကို ပြန်လည်စစ်ဆေးပါ။',
  network: 'ကွန်ရက် ချိတ်ဆက်မှု မအောင်မြင်ပါ။ ထပ်မံကြိုးစားပါ။',
};

function filenameFromDisposition(header: string | null): string {
  if (!header) return 'book.pdf';
  const utf8 = /filename\*=UTF-8''([^;]+)/i.exec(header);
  if (utf8?.[1]) {
    try {
      return decodeURIComponent(utf8[1]);
    } catch {
      return 'book.pdf';
    }
  }
  const plain = /filename="([^"]+)"/i.exec(header);
  return plain?.[1] ?? 'book.pdf';
}

export function DownloadClient() {
  const { t } = useT();
  const [phase, setPhase] = useState<Phase>('working');
  const [failure, setFailure] = useState<Failure | null>(null);
  const [filename, setFilename] = useState('book.pdf');
  const [activeToken, setActiveToken] = useState('');
  const started = useRef(false);

  const run = useCallback(
    async (token: string) => {
      setPhase('working');
      setFailure(null);
      try {
        const response = await fetch('/api/download', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token }),
          cache: 'no-store',
          credentials: 'same-origin',
        });

        if (!response.ok) {
          let code = 'invalid';
          try {
            const payload = (await response.json()) as { error?: string };
            if (payload.error) code = payload.error;
          } catch {
            // keep the generic code
          }
          setFailure({ code, message: FAILURE_COPY[code] ?? FAILURE_COPY.invalid });
          setPhase('error');
          return;
        }

        const name = filenameFromDisposition(response.headers.get('Content-Disposition'));
        const blob = await response.blob();
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = name;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60_000);

        setFilename(name);
        setPhase('done');
      } catch {
        setFailure({ code: 'network', message: FAILURE_COPY.network });
        setPhase('error');
      }
    },
    [],
  );

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const raw = window.location.hash.startsWith('#') ? window.location.hash.slice(1) : '';
    const params = new URLSearchParams(raw);
    const token = params.get('token') ?? '';

    // Remove the credential from the address bar before doing anything else.
    window.history.replaceState(null, '', window.location.pathname);

    if (!token) {
      setFailure({ code: 'bad_request', message: FAILURE_COPY.bad_request });
      setPhase('error');
      return;
    }
    setActiveToken(token);
    void run(token);
  }, [run]);

  if (phase === 'working') {
    return (
      <div className="card download-card">
        <div className="spinner-lg" aria-hidden="true" />
        <h1 style={{ fontSize: '1.2rem' }}>{t('ဒေါင်းလုဒ် ပြင်ဆင်နေသည်…')}</h1>
        <p className="small muted" style={{ marginTop: 8 }} role="status">
          {t('လုံခြုံသော လင့်ကို စစ်ဆေးပြီး ဖိုင်ကို ရယူနေပါသည်။ ဤစာမျက်နှာကို မပိတ်ပါနှင့်။')}
        </p>
      </div>
    );
  }

  if (phase === 'error') {
    return (
      <div className="card download-card">
        <div className="download-icon download-icon--err" aria-hidden="true">
          !
        </div>
        <h1 style={{ fontSize: '1.2rem' }}>{t('ဒေါင်းလုဒ် မအောင်မြင်ပါ')}</h1>
        <p className="small muted" style={{ marginTop: 8 }} role="alert">
          {failure ? t(failure.message) : ''}
        </p>
        <div className="stack" style={{ marginTop: 22, gap: 10 }}>
          <a href="/check-order" className="btn btn--block">
            {t('Order ပြန်စစ်ပြီး လင့်အသစ် ရယူရန်')}
          </a>
          <a href="/" className="btn btn--ghost btn--block">
            {t('ပင်မစာမျက်နှာသို့')}
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="card download-card">
      <div className="download-icon download-icon--ok" aria-hidden="true">
        ↓
      </div>
      <h1 style={{ fontSize: '1.2rem' }}>{t('ဒေါင်းလုဒ် စတင်ပါပြီ')}</h1>
      <p className="small muted" style={{ marginTop: 8 }} role="status">
        {t('{filename} ကို ဒေါင်းလုဒ်ရယူနေပါသည်။ မရရှိပါက အောက်တွင် ထပ်မံကြိုးစားနိုင်ပါသည်။', {
          filename,
        })}
      </p>
      <div className="stack" style={{ marginTop: 22, gap: 10 }}>
        <button type="button" className="btn btn--block" onClick={() => void run(activeToken)}>
          {t('ထပ်မံ ဒေါင်းလုဒ်ရယူရန်')}
        </button>
        <a href="/check-order" className="btn btn--ghost btn--block">
          {t('လင့်အသစ် ရယူရန်')}
        </a>
        <a href="/" className="btn btn--ghost btn--block">
          {t('စာအုပ်များ ဆက်ကြည့်ရန်')}
        </a>
      </div>
    </div>
  );
}
