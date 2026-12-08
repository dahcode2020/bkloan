import { languages, type Language } from './messages';
/** A supported primary language wins; unknown or empty browser settings fall back to English. */
export function browserLanguage(tag:string|undefined):Language {
 const primary=(tag || '').trim().toLowerCase().split(/[-_]/)[0];
 return languages.includes(primary as Language)?primary as Language:'en';
}
