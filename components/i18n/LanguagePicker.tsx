'use client';
import { useId } from 'react';
import { languages, names, type Language } from '@/lib/i18n/messages';
import { useLanguage } from './LanguageProvider';
export default function LanguagePicker(){
 const {locale,setLocale,t}=useLanguage();const id=useId();
 return <div className="hf-language-picker"><label htmlFor={id} className="sr-only">{t('language')}</label><select id={id} aria-label={t('language')} value={locale} onChange={event=>setLocale(event.target.value as Language)}>{languages.map(code=><option value={code} key={code}>{names[code]}</option>)}</select></div>;
}
export function LanguageNotice(){const{locale,t}=useLanguage();return locale==='fr'?null:<p lang={locale} className="hf-language-notice" role="status">{t('partial')}</p>;}
