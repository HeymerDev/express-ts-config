import { describe, expect, it } from 'vitest';
import { en } from '../../src/i18n/en.js';
import { es } from '../../src/i18n/es.js';
import { detectLang, langFromLocale } from '../../src/i18n/index.js';

function keysOf(value: object, prefix = ''): string[] {
  return Object.entries(value).flatMap(([key, entry]) =>
    entry !== null && typeof entry === 'object' && !Array.isArray(entry)
      ? keysOf(entry, `${prefix}${key}.`)
      : [`${prefix}${key}`],
  );
}

describe('messages', () => {
  it('has the same keys in Spanish and English', () => {
    expect(keysOf(es).sort()).toEqual(keysOf(en).sort());
  });
});

describe('langFromLocale', () => {
  it.each([
    ['es', 'es'],
    ['es_ES.UTF-8', 'es'],
    ['es-MX', 'es'],
    ['ES_co', 'es'],
    ['en_US.UTF-8', 'en'],
    ['pt-BR', 'en'],
    ['de', 'en'],
  ])('maps %s to %s', (locale, lang) => {
    expect(langFromLocale(locale)).toBe(lang);
  });

  it.each([undefined, '', 'C', 'C.UTF-8', 'POSIX'])('ignores %j', (locale) => {
    expect(langFromLocale(locale)).toBeUndefined();
  });
});

describe('detectLang (R14)', () => {
  it('prefers --lang over everything', () => {
    expect(detectLang({ flag: 'en', env: { LANG: 'es_ES.UTF-8' }, intlLocale: 'es-ES' })).toBe(
      'en',
    );
  });

  it('uses LC_ALL before LC_MESSAGES and LANG', () => {
    expect(detectLang({ env: { LC_ALL: 'es_ES', LC_MESSAGES: 'en_US', LANG: 'en_US' } })).toBe(
      'es',
    );
  });

  it('uses LC_MESSAGES before LANG', () => {
    expect(detectLang({ env: { LC_MESSAGES: 'es_ES', LANG: 'en_US' } })).toBe('es');
  });

  it('skips C/POSIX locales and falls back to Intl', () => {
    expect(detectLang({ env: { LANG: 'C.UTF-8' }, intlLocale: 'es-AR' })).toBe('es');
  });

  it('falls back to English', () => {
    expect(detectLang({})).toBe('en');
  });
});
