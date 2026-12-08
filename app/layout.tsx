import { BRAND } from '@/lib/brand';
import type { Metadata } from 'next';
import { LanguageProvider } from '@/components/i18n/LanguageProvider';
import './globals.css';
import './workspace-design.css';
export const metadata: Metadata = {
  title: `${BRAND.name} — Prêt, investissement et crédit-bail`,
  description: 'Prêt direct, investissement et crédit-bail : des solutions pour vos projets en France, en Europe et sur les marchés éligibles.',
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="fr"><body><LanguageProvider>{children}</LanguageProvider></body></html>;
}
