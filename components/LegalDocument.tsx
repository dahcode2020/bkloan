import Link from 'next/link';
import { BRAND } from '@/lib/brand';
import { BrandContact, BrandWordmark } from './BrandIdentity';
import { LEGAL_DRAFT_NOTICE, type LegalDocument as LegalDocumentContent } from '@/lib/legal';

export default function LegalDocument({ document }: { document: LegalDocumentContent }) {
  return <main className="legal-page min-h-screen bg-[#F7F7F7] font-inter text-[#1B1A1B]">
    <header className="legal-toolbar flex flex-wrap items-center justify-between gap-4 border-b border-black/10 bg-white px-6 py-5 sm:px-12">
      <Link href="/" aria-label={`${BRAND.name} — Accueil`} className="text-3xl focus-visible:outline-[#FC640F]"><BrandWordmark /></Link>
      <Link href="/" className="text-sm underline underline-offset-4 focus-visible:outline-[#FC640F]">← Retour à l’accueil</Link>
    </header>
    <div className="mx-auto max-w-5xl px-5 py-12 sm:px-10 sm:py-16">
      <p className="text-xs font-semibold uppercase tracking-wider text-[#A93C00]">Informations juridiques · Projet à valider</p>
      <h1 className="mb-6 mt-4 font-bebas text-5xl leading-none sm:text-7xl">{document.title}</h1>
      <p className="max-w-3xl leading-relaxed text-black/65">{document.intro}</p>
      <aside aria-label="Statut du document" className="mb-8 mt-6 rounded-xl border border-orange-200 bg-orange-50 p-5 text-sm leading-relaxed"><strong>Projet non validé. </strong>{LEGAL_DRAFT_NOTICE}</aside>
      <BrandContact className="mb-8 border-b border-black/10 pb-6 text-black/65" />
      <nav aria-label="Sommaire" className="legal-toolbar mb-8 rounded-2xl bg-white p-6">
        <h2 className="mb-3 font-bebas text-2xl">Sommaire</h2>
        <ol className="grid gap-3 text-sm sm:grid-cols-2">{document.sections.map(section => <li key={section.id}><a href={`#${section.id}`} className="underline decoration-black/20 underline-offset-4 hover:text-[#A93C00] focus-visible:outline-[#FC640F]">{section.title}</a></li>)}</ol>
      </nav>
      <article className="space-y-6">{document.sections.map(section => <section id={section.id} key={section.id} aria-labelledby={`${section.id}-title`} className="scroll-mt-6 rounded-2xl bg-white p-6 sm:p-8">
        <h2 id={`${section.id}-title`} className="mb-4 font-bebas text-3xl leading-tight">{section.title}</h2>
        <div className="space-y-4 text-sm leading-relaxed text-black/75 sm:text-base">{section.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}</div>
      </section>)}</article>
      <nav aria-label="Autres informations juridiques" className="legal-toolbar mt-10 flex flex-wrap gap-5 text-sm">
        <Link href="/mentions-legales" className="underline underline-offset-4 hover:text-[#A93C00]">Mentions légales</Link>
        <Link href="/conditions-utilisation" className="underline underline-offset-4 hover:text-[#A93C00]">Conditions d’utilisation</Link>
        <Link href="/mentions-legales#donnees-personnelles" className="underline underline-offset-4 hover:text-[#A93C00]">Données personnelles</Link>
      </nav>
    </div>
  </main>;
}
