import 'server-only';
import { cookies } from 'next/headers';
import { isLocale, LOCALE_COOKIE, INTL_LOCALES, translator } from './core';
export async function getI18n() {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  const locale = isLocale(value) ? value : 'fr';
  return { locale, intlLocale: INTL_LOCALES[locale], t: translator(locale) };
}
