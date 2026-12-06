import Link from 'next/link';
import type { ReactNode } from 'react';
import { ADMIN_CONFIG } from '@/lib/admin/config';

export default function AdminAuthLayout({ title, description, children, configured }: { title: string; description: string; children: ReactNode; configured: boolean }) {
  return <main className="hf-auth min-h-screen bg-[#F5F6F8] px-5 py-10 font-inter text-[#202329] sm:py-16">
    <div className="mx-auto max-w-[440px]">
      <Link href="/" className="mb-10 block text-center text-3xl font-semibold tracking-[-0.06em]">{ADMIN_CONFIG.productName}<span className="mt-2 block text-[10px] font-medium uppercase tracking-[0.22em] text-[#8B909A]">Administration privée</span></Link>
      <section className="rounded-3xl border border-black/5 bg-white p-6 shadow-sm sm:p-9">
        <span className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#FD640F]/10 text-[#B4460A]" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></svg></span>
        <h1 className="mb-3 text-2xl font-semibold tracking-tight">{title}</h1><p className="mb-7 text-sm leading-relaxed text-[#737985]">{description}</p>
        {!configured && <aside role="status" className="mb-6 rounded-xl border border-orange-200 bg-orange-50 p-4 text-xs leading-relaxed text-[#87420D]"><strong>Accès verrouillé.</strong> Le service d’identité et les comptes autorisés doivent être configurés par le propriétaire du projet. Aucun identifiant par défaut n’existe.</aside>}
        {children}
      </section>
      <p className="mt-6 text-center text-xs leading-relaxed text-[#858B96]">Accès réservé aux comptes administrateurs autorisés.<br />Ce compte est distinct du futur espace client.</p>
      <Link href="/" className="mt-6 block text-center text-xs text-[#737985] underline underline-offset-4">← Retour au site</Link>
    </div>
  </main>;
}
