import { cookies } from 'next/headers';
import { LOCALE_COOKIE, normalizeLocale, translate, type Locale } from './i18n';

export async function getLocale(): Promise<Locale> {
  const store = await cookies();
  return normalizeLocale(store.get(LOCALE_COOKIE)?.value);
}

export type Translator = (text: string, vars?: Record<string, string | number>) => string;

export async function getT(): Promise<{ locale: Locale; t: Translator }> {
  const locale = await getLocale();
  return {
    locale,
    t: (text, vars) => translate(locale, text, vars),
  };
}
