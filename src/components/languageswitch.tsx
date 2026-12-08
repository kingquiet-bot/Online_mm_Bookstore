'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { LOCALE_COOKIE, type Locale } from '@/lib/i18n';

export function LanguageSwitch({
  locale,
  label = 'Language',
}: {
  locale: Locale;
  label?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function choose(next: Locale) {
    if (next === locale) return;
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax`;
    startTransition(() => router.refresh());
  }

  return (
    <div className="lang-switch" role="group" aria-label={label} data-pending={pending ? '1' : '0'}>
      <button
        type="button"
        className="lang-switch__btn"
        aria-pressed={locale === 'my'}
        aria-label="မြန်မာ"
        title="မြန်မာ"
        onClick={() => choose('my')}
      >
        MY
      </button>
      <button
        type="button"
        className="lang-switch__btn"
        aria-pressed={locale === 'en'}
        onClick={() => choose('en')}
      >
        EN
      </button>
    </div>
  );
}
