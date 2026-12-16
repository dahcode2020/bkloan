'use client';
import { useState, useTransition } from 'react';
import { LANGUAGE_NAMES, LOCALES } from '@/lib/i18n/core';
import { useI18n } from './LanguageProvider';

/** One global, corner-mounted control; native names remain accessible to assistive technology. */
export default function LanguageSwitcher() {
  const { locale, t, selectLanguage } = useI18n();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState(false);
  return <div className="hf-language-space">
    <div className="hf-language" role="group" aria-label={t('Langue du site')} aria-busy={pending}>
      {LOCALES.map(value => <button key={value} type="button" className="hf-language-button"
        data-locale={value} lang={value} aria-label={LANGUAGE_NAMES[value]} title={LANGUAGE_NAMES[value]}
        aria-pressed={locale === value} disabled={pending} onClick={() => {
          if (value === locale) return;
          setError(false);
          startTransition(async () => { try { await selectLanguage(value); } catch { setError(true); } });
        }}><img src={`/media/flags/${value}.svg`} alt="" aria-hidden="true" width={30} height={30} /></button>)}
      {error && <span role="alert">{t('Impossible de mémoriser la langue. Réessayez.')}</span>}
      <noscript><span>{t('Activez JavaScript pour changer de langue.')}</span></noscript>
    </div>
  </div>;
}
