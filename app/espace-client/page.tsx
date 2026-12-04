import { BrandContact, BrandWordmark } from '@/components/BrandIdentity';
import { BRAND } from '@/lib/brand';
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: `Espace client — ${BRAND.name}`,
  description: `L’espace client ${BRAND.name} est en préparation.`,
  robots: { index: false, follow: false },
};

export default function ClientSpacePage() {
  return <main className="min-h-screen bg-[#F7F7F7] font-inter text-[#1B1A1B]">
    <header className="flex flex-wrap items-center justify-between gap-4 border-b border-black/10 bg-white px-6 py-5 sm:px-12">
      <Link href="/" aria-label={`${BRAND.name} — Accueil`} className="font-bebas text-4xl focus-visible:outline-[#FC640F]"><BrandWordmark /></Link>
      <Link href="/#a-propos" className="text-sm underline underline-offset-4 focus-visible:outline-[#FC640F]">← Retour à propos</Link>
    </header>
    <section aria-labelledby="client-space-title" className="mx-auto max-w-4xl px-6 py-20 sm:py-28">
      <span className="inline-block rounded-full border border-[#FC640F]/20 bg-[#FC640F]/10 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#A93C00]">Bientôt disponible</span>
      <h1 id="client-space-title" className="mb-6 mt-8 font-bebas text-[64px] leading-none tracking-[-2px] sm:text-[88px]">Votre espace client.</h1>
      <p className="max-w-xl text-lg leading-relaxed text-black/65 sm:text-xl">Cette page est en préparation. Nous construirons prochainement les fonctionnalités de votre espace client.</p>
      <p className="mt-4 max-w-xl text-sm leading-relaxed text-black/55">Aucun compte ni accès à un dossier n’est disponible pour le moment. Aucune connexion n’est requise sur cette page.</p>
      <Link href="/" className="mt-10 inline-flex items-center gap-4 rounded-xl bg-[#1B1A1B] px-6 py-4 font-bebas text-2xl text-white transition-colors hover:bg-[#FC640F] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FC640F]">Retour à l’accueil <span aria-hidden="true">↗</span></Link>
      <BrandContact className="mt-12 border-t border-black/10 pt-6 text-black/65" />
    </section>
  </main>;
}
