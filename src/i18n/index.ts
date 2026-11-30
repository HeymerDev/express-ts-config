import { en } from './en.js';
import { es } from './es.js';
import type { Messages } from './types.js';

export type { Messages } from './types.js';

export const LANGS = ['es', 'en'] as const;
export type Lang = (typeof LANGS)[number];

const CATALOG: Record<Lang, Messages> = { en, es };

export function messages(lang: Lang): Messages {
  return CATALOG[lang];
}

export function isLang(value: unknown): value is Lang {
  return (LANGS as readonly unknown[]).includes(value);
}

/** Maps a locale like `es_ES.UTF-8`, `es-MX` or `en-US` to a supported language. */
export function langFromLocale(locale: string | undefined): Lang | undefined {
  if (!locale) return undefined;
  const value = locale.trim().toLowerCase();
  if (value === '' || value === 'c' || value.startsWith('c.') || value === 'posix') {
    return undefined;
  }
  if (/^es(?:[-_.@]|$)/.test(value)) return 'es';
  if (/^[a-z]{2,3}(?:[-_.@]|$)/.test(value)) return 'en';
  return undefined;
}

export interface DetectLangInput {
  flag?: Lang | undefined;
  env?: Readonly<Record<string, string | undefined>>;
  intlLocale?: string | undefined;
}

/**
 * Picks the CLI language (R14): `--lang` > `LC_ALL` > `LC_MESSAGES` > `LANG` > Intl > `en`.
 */
export function detectLang({ flag, env = {}, intlLocale }: DetectLangInput = {}): Lang {
  if (flag) return flag;
  for (const key of ['LC_ALL', 'LC_MESSAGES', 'LANG']) {
    const lang = langFromLocale(env[key]);
    if (lang) return lang;
  }
  return langFromLocale(intlLocale) ?? 'en';
}

export function systemLocale(): string | undefined {
  try {
    return Intl.DateTimeFormat().resolvedOptions().locale;
  } catch {
    return undefined;
  }
}
