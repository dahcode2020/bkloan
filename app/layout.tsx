import LanguageSwitcher from '@/components/i18n/LanguageSwitcher';
import LanguageProvider from '@/components/i18n/LanguageProvider';
import { getI18n } from '@/lib/i18n/server';
import { BRAND } from '@/lib/brand';
import type { Metadata } from 'next';
import './globals.css';
import './workspace-design.css';
// Per-request CSP nonces must never be reused by static HTML/ISR caches.
export const dynamic = 'force-dynamic';
export async function generateMetadata(): Promise<Metadata> {
  const { t: tr } = await getI18n();
  return {
  title: tr(`${BRAND.name} — Prêt, investissement et crédit-bail`),
  description: tr('Prêt direct, investissement et crédit-bail : des solutions pour vos projets en France, en Europe et sur les marchés éligibles.'),
};
}
export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const { locale } = await getI18n();
  return <html lang={locale}><body><LanguageProvider locale={locale}>{children}<LanguageSwitcher /></LanguageProvider></body></html>;
}
