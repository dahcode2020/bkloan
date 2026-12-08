'use client';
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { languages, translate, type Language, type MessageKey } from '@/lib/i18n/messages';
import { browserLanguage } from '@/lib/i18n/browser-language';

const storageKey='helvetiaflow-language';
const defaultContext={locale:'fr' as Language,setLocale:(_value:Language)=>{},t:(key:MessageKey)=>translate('fr',key)};
const LanguageContext=createContext(defaultContext);
export function LanguageProvider({children}:{children:ReactNode}){
 const [locale,setLanguage]=useState<Language>('fr');
 useEffect(()=>{let saved:string|null=null;try{saved=localStorage.getItem(storageKey);}catch{/* Preference storage is optional. */}setLanguage(languages.includes(saved as Language)?saved as Language:browserLanguage(navigator.language));},[]);
 function setLocale(value:Language){setLanguage(value);try{localStorage.setItem(storageKey,value);}catch{/* Continue without persistence. */}}
 return <LanguageContext.Provider value={{locale,setLocale,t:(key)=>translate(locale,key)}}>{children}</LanguageContext.Provider>;
}
export const useLanguage=()=>useContext(LanguageContext);
