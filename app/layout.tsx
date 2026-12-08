import { BRAND } from '@/lib/brand';
import type { Metadata } from 'next';
import './globals.css';
import './workspace-design.css';
// Per-request CSP nonces must never be reused by static HTML/ISR caches.
export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: `${BRAND.name} — Prêt, investissement et crédit-bail`,
  description: 'Prêt direct, investissement et crédit-bail : des solutions pour vos projets en France, en Europe et sur les marchés éligibles.',
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="fr"><body>{children}</body></html>;
}
