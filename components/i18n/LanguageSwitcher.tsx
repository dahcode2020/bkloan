'use client';
import { useId, useState, useTransition } from 'react';
import { Globe2 } from 'lucide-react';
import { isLocale, LANGUAGE_NAMES, LOCALES } from '@/lib/i18n/core';
import { useI18n } from './LanguageProvider';
export default function LanguageSwitcher() {
  const { locale, t, selectLanguage } = useI18n();
  const id = useId();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState(false);
  return <div className="hf-language" aria-busy={pending}>
    <Globe2 size={16} aria-hidden="true" />
    <label htmlFor={id} className="sr-only">{t('Langue du site')}</label>
    <select id={id} value={locale} disabled={pending} onChange={event => {
      const value = event.target.value;
      if (!isLocale(value)) return;
      setError(false);
      startTransition(async () => { try { await selectLanguage(value); } catch { setError(true); } });
    }}>{LOCALES.map(value => <option key={value} value={value} lang={value}>{LANGUAGE_NAMES[value]}</option>)}</select>
    {error && <span role="alert">{t('Impossible de mémoriser la langue. Réessayez.')}</span>}
    <noscript><span>{t('Activez JavaScript pour changer de langue.')}</span></noscript>
  </div>;
}
