'use client';

import { createContext, useContext, useMemo } from 'react';
import { translate, type Locale } from '@/lib/i18n';

type I18nValue = {
  locale: Locale;
  t: (text: string, vars?: Record<string, string | number>) => string;
  isEnglish: boolean;
};

const I18nContext = createContext<I18nValue>({
  locale: 'my',
  t: (text) => text,
  isEnglish: false,
});

export function I18nProvider({
  locale,
  children,
}: {
  locale: Locale;
  children: React.ReactNode;
}) {
  const value = useMemo<I18nValue>(
    () => ({
      locale,
      t: (text, vars) => translate(locale, text, vars),
      isEnglish: locale === 'en',
    }),
    [locale],
  );
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useT(): I18nValue {
  return useContext(I18nContext);
}
