'use client';
import WorkspaceSearch from '@/components/workspace/WorkspaceSearch';
import WorkspaceMain from '@/components/workspace/WorkspaceMain';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useState, type CSSProperties, type ReactNode } from 'react';
import { ADMIN_CONFIG } from '@/lib/admin/config';
import { signOutAdmin } from '@/lib/admin/actions';
import AdminIcon from './AdminIcon';

export default function AdminShell({ email, children }: { email: string; children: ReactNode }) {
  const pathname = usePathname();
  const workspace = useSearchParams().get('workspace');
  const [menuOpen, setMenuOpen] = useState(false);
  return <div className="admin-theme hf-workspace min-h-screen bg-[#F5F6F8] font-inter text-[#202329] lg:flex" style={{ '--admin-accent': ADMIN_CONFIG.accent } as CSSProperties}>
    <a href="#admin-content" className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:bg-white focus:p-4">Aller au contenu</a>
    <aside className="hf-sidebar border-b border-white/10 bg-[#181A20] text-white lg:fixed lg:inset-y-0 lg:left-0 lg:w-[260px] lg:overflow-y-auto">
      <div className="flex items-center justify-between gap-3 px-6 py-6 lg:px-7 lg:py-9">
        <Link href="/admin" className="text-2xl font-semibold tracking-[-0.06em] focus-visible:outline-white">{ADMIN_CONFIG.productName}<span className="mt-2 block text-[10px] font-medium uppercase tracking-[0.2em] text-white/45">{ADMIN_CONFIG.label}</span></Link>
        <button type="button" aria-expanded={menuOpen} aria-controls="admin-navigation" onClick={() => setMenuOpen(value => !value)} className="rounded-lg border border-white/25 px-3 py-2 text-sm lg:hidden">{menuOpen ? 'Fermer' : 'Menu'}</button>
      </div>
      <nav id="admin-navigation" aria-label="Administration" className={`${menuOpen ? 'block' : 'hidden'} px-4 pb-5 lg:block`}>
        <p className="mb-3 mt-3 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35">Espace de travail</p>
        <ul className="space-y-1">{ADMIN_CONFIG.navigation.map(item => {
          const href = `/admin${item.slug ? `/${item.slug}` : ''}`;
          const current = pathname === href;
          return <li key={item.slug}><Link href={workspace && /^[0-9a-f-]{36}$/i.test(workspace) ? `${href}?workspace=${encodeURIComponent(workspace)}` : href} onClick={() => setMenuOpen(false)} aria-current={current ? 'page' : undefined} className={`flex min-h-[46px] items-center gap-3 rounded-xl px-3 py-3 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-white ${current ? 'bg-[var(--admin-accent)] font-semibold text-[#181A20]' : 'text-white/65 hover:bg-white/5 hover:text-white'}`}><AdminIcon name={item.icon} />{item.label}</Link></li>;
        })}</ul>
        <div className="mt-8 rounded-xl border border-white/10 bg-white/5 p-4 text-xs leading-relaxed text-white/60"><span className="mb-2 block font-semibold text-white/85">Groupe privé</span>Registre interne et bac à sable séparés. Les demandes publiques restent locales.</div>
        <Link href={ADMIN_CONFIG.publicHome} target="_blank" rel="noopener noreferrer" className="mt-7 inline-flex px-3 py-3 text-xs text-white/65 underline underline-offset-4">Voir le site public ↗</Link>
      </nav>
    </aside>
    <div className="min-w-0 flex-1 lg:ml-[260px]">
      <header className="hf-toolbar flex flex-wrap items-center justify-between gap-3 border-b border-black/5 bg-white px-5 py-4 sm:px-9">
        <WorkspaceSearch items={ADMIN_CONFIG.navigation.map(item=>({label:item.label,href:`/admin${item.slug?`/${item.slug}`:''}${workspace&&/^[0-9a-f-]{36}$/i.test(workspace)?`?workspace=${encodeURIComponent(workspace)}`:''}`}))}/>
        <div className="flex min-w-0 flex-wrap items-center gap-4"><span className="max-w-[220px] truncate text-xs text-[#6C717D]">Session vérifiée · {email}</span><form action={signOutAdmin}><button type="submit" className="rounded-lg border border-black/10 px-3 py-2 text-xs font-medium hover:bg-black/5">Se déconnecter</button></form></div>
      </header>
      <WorkspaceMain routeKey={pathname} id="admin-content" className="mx-auto max-w-[1560px] px-5 py-8 sm:px-9 sm:py-10">{children}</WorkspaceMain>
      <footer className="px-5 pb-7 text-[11px] text-[#777C87] sm:px-9">Registre privé · Aucun service bancaire externe activé · Formulaires publics non collectés</footer>
    </div>
  </div>;
}
