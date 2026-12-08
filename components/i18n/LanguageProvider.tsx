'use client';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { INTL_LOCALES, translator, type Locale } from '@/lib/i18n/core';
import { changeLanguage } from '@/lib/i18n/actions';
interface LanguageContext { locale: Locale; selectLanguage: (locale: Locale) => Promise<void>; }
const Context = createContext<LanguageContext | null>(null);
export default function LanguageProvider({ locale: initialLocale, children }: { locale: Locale; children: ReactNode }) {
  const [locale, setLocale] = useState(initialLocale);
  useEffect(() => { setLocale(initialLocale); }, [initialLocale]);
  useEffect(() => { document.documentElement.lang = locale; }, [locale]);
  async function selectLanguage(next: Locale) {
    const previous = locale;
    setLocale(next);
    try { if (!await changeLanguage(next)) setLocale(previous); }
    catch { setLocale(previous); throw new Error('language_preference_unavailable'); }
  }
  return <Context.Provider value={{ locale, selectLanguage }}>{children}</Context.Provider>;
}
export function useI18n() {
  const context = useContext(Context);
  if (!context) throw new Error('LanguageProvider required');
  const { locale } = context;
  const t = useMemo(() => translator(locale), [locale]);
  return { ...context, t, intlLocale: INTL_LOCALES[locale] };
}
