import { createElement, type ReactNode } from 'react';
import { renderToStaticMarkup as render } from 'react-dom/server';
import LanguageProvider from '@/components/i18n/LanguageProvider';
import type { Locale } from '@/lib/i18n/core';
export function renderToStaticMarkup(children: ReactNode, locale: Locale = 'fr') {
  return render(createElement(LanguageProvider, { locale, children }));
}
