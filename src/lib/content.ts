import { pickLocalized, type Locale } from './i18n';
import type { Book } from './store';

export type LocalizedBook = {
  title: string;
  subtitle: string | null;
  author: string;
  description: string;
  chapters: string[];
};

function parseChapters(value: string | null): string[] {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((entry): entry is string => typeof entry === 'string') : [];
  } catch {
    return [];
  }
}

/**
 * Pure, client-safe projection of a book for the active locale. Kept free of
 * database imports so client components can use it without bundling node:sqlite.
 */
export function localizeBook(book: Book, locale: Locale): LocalizedBook {
  const chapters =
    locale === 'en' && book.chapters_json_en
      ? parseChapters(book.chapters_json_en)
      : parseChapters(book.chapters_json);
  return {
    title: pickLocalized(locale, book.title, book.title_en),
    subtitle: pickLocalized(locale, book.subtitle, book.subtitle_en) || null,
    author: pickLocalized(locale, book.author, book.author_en),
    description: pickLocalized(locale, book.description, book.description_en),
    chapters,
  };
}

export function storeName(settings: Record<string, string>, locale: Locale): string {
  return pickLocalized(locale, settings.store_name, settings.store_name_en);
}

export function storeTagline(settings: Record<string, string>, locale: Locale): string {
  return pickLocalized(locale, settings.store_tagline, settings.store_tagline_en);
}

export function storeIntro(settings: Record<string, string>, locale: Locale): string {
  return pickLocalized(locale, settings.store_intro, settings.store_intro_en);
}

export function storeAuthor(settings: Record<string, string>, locale: Locale): string {
  return pickLocalized(locale, settings.store_author_name, settings.store_author_name_en);
}

export function coverKeyFor(book: Book, locale: Locale): string | null {
  return locale === 'en' && book.cover_image_key_en
    ? book.cover_image_key_en
    : book.cover_image_key;
}
