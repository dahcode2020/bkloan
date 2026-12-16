import messages from './messages.json';
export const LOCALES = ['fr', 'en', 'de', 'es'] as const;
export type Locale = typeof LOCALES[number];
export const LOCALE_COOKIE = 'hf_locale';
export const LANGUAGE_NAMES: Record<Locale, string> = { fr: 'Français', en: 'English', de: 'Deutsch', es: 'Español' };
export const INTL_LOCALES: Record<Locale, string> = { fr: 'fr-FR', en: 'en-GB', de: 'de-DE', es: 'es-ES' };
export const isLocale = (value: unknown): value is Locale => typeof value === 'string' && (LOCALES as readonly string[]).includes(value);
type Parameters = Record<string, string | number>;
const catalog = messages as Record<string, readonly string[]>;
// Linear matching for legacy interpolated application messages. No wildcard regex/backtracking
// against runtime content. Explicit parameters are preferred for newly written copy.
const patterns = Object.keys(catalog).filter(key => /\{[0-9]+\}/.test(key)).sort((a,b) => b.replace(/\{[0-9]+\}/g, '').length - a.replace(/\{[0-9]+\}/g, '').length).map(key => ({ key, parts: key.split(/(\{[0-9]+\})/g) }));
function matchTemplate(parts: string[], input: string): Record<string,string> | null {
  if (!input.startsWith(parts[0])) return null;
  const captured: Record<string,string> = {};
  let position = parts[0].length;
  for (let i = 1; i < parts.length; i += 2) {
    const next = parts[i + 1];
    // Adjacent placeholders are ambiguous: these messages require explicit parameters.
    if (!next && i + 2 < parts.length) return null;
    const end = i + 2 === parts.length ? input.length - next.length : input.indexOf(next, position);
    if (end < position || !input.startsWith(next, end)) return null;
    captured[parts[i].slice(1,-1)] = input.slice(position, end);
    position = end + next.length;
  }
  return position === input.length ? captured : null;
}
/** Only application-owned copy is translated. Never use this for customer messages, names or ledger references. */
export function translate<T>(locale: Locale, source: T, parameters?: Parameters): T {
  if (typeof source !== 'string') return source;
  const leading = source.match(/^\s*/)?.[0] || '', trailing = source.match(/\s*$/)?.[0] || '';
  const key = source.trim();
  const known = Object.hasOwn(catalog, key);
  const index = locale === 'en' ? 0 : locale === 'de' ? 1 : 2;
  let result = locale === 'fr' ? source : known ? leading + catalog[key][index] + trailing : source;
  if (locale !== 'fr' && !known) {
    for (const pattern of patterns) {
      const captured = matchTemplate(pattern.parts, key);
      if (!captured) continue;
      result = leading + catalog[pattern.key][index].replace(/\{([0-9]+)\}/g, (token, name) => captured[name] ?? token) + trailing;
      break;
    }
  }
  if (parameters) result = result.replace(/\{([a-zA-Z0-9_]+)\}/g, (match, key) => Object.hasOwn(parameters, key) ? String(parameters[key]) : match);
  return result as T;
}
export function translator(locale: Locale) { return <T>(source: T, parameters?: Parameters): T => translate(locale, source, parameters); }
