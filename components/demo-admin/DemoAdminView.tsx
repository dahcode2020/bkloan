'use client';
import WorkspaceSearch from '@/components/workspace/WorkspaceSearch';
import WorkspaceMain from '@/components/workspace/WorkspaceMain';
import PlatformAdminWorkspace from '@/components/platform-admin/PlatformAdminWorkspace';
import { platformDemoSnapshot } from '@/lib/platform-admin/demo';
import { PLATFORM_SECTIONS } from '@/lib/platform-admin/model';
import Link from 'next/link';
import { useState, useSyncExternalStore } from 'react';
import { useDemoAccess } from './DemoAccess';
import { DEMO_USERS, demoSnapshot } from '@/lib/demo-admin/data';
import { ADMIN_CONFIG } from '@/lib/admin/config';
import { BRAND } from '@/lib/brand';
import GroupWorkspace, { GROUP_SECTIONS } from '@/components/group-finance/GroupWorkspace';
import AdminIcon from '@/components/admin/AdminIcon';

export default function DemoAdminView({section}:{section:string}) {
  const access=useDemoAccess();
  const ready=useSyncExternalStore(()=>()=>{},()=>true,()=>false);
  const [menu,setMenu]=useState(false);
  const user=access?.user;
  if(!user)return <main className="hf-auth min-h-screen bg-[#F3F5F8] px-5 py-10 font-inter text-[#242832] sm:py-16"><section className="mx-auto max-w-2xl rounded-3xl border border-black/5 bg-white p-6 shadow-sm sm:p-10">
    <Link href="/" className="text-3xl font-semibold tracking-[-.06em]">{BRAND.name}</Link>
    <p className="mb-4 mt-8 text-[10px] font-semibold uppercase tracking-[.2em] text-[#C35219]">Visite de démonstration · lecture seule</p>
    <h1 className="text-3xl font-semibold tracking-tight">Découvrez l’administration.</h1>
    <p className="my-5 text-sm leading-relaxed text-[#7C8492]">Accès publics de démonstration, sans configuration nécessaire. Toutes les personnes, opérations et sommes de cette visite sont inventées. Ce n’est pas une authentification administrateur réelle.</p>
    <div className="my-6 grid gap-3 sm:grid-cols-2">{DEMO_USERS.map(entry=><button key={entry.id} type="button" disabled={!ready} onClick={()=>access?.login(entry.id)} className="min-h-12 rounded-xl border border-black/10 bg-white px-4 py-4 text-left text-sm font-medium hover:border-[#FD640F] disabled:opacity-40">{entry.label}<span aria-hidden="true" className="ml-3">↗</span></button>)}</div>
    <noscript><p>Activez JavaScript pour cette visite locale.</p></noscript>
    <p className="mt-5 text-xs leading-relaxed text-[#8B929E]">Aucun cookie de connexion, aucune session réelle ni donnée saisie ne sont sauvegardés. Une actualisation ferme cette visite. N’utilisez pas de vrais identifiants ici.</p><Link href="/admin/connexion" className="mt-5 inline-block text-xs underline underline-offset-4">Accéder à la connexion réelle ↗</Link>
  </section></main>;
  const snapshot=demoSnapshot(user.role);
  return <div className="hf-workspace admin-theme min-h-screen bg-[#F5F6F8] font-inter text-[#202329] lg:flex">
    <aside className="hf-sidebar bg-[#181A20] text-white lg:fixed lg:inset-y-0 lg:w-[260px] lg:overflow-y-auto"><div className="flex items-center justify-between gap-3 px-6 py-7"><Link href="/demo-admin" className="text-2xl font-semibold tracking-[-.06em]">{BRAND.name}<span className="mt-2 block text-[10px] tracking-widest text-orange-300">ADMIN · DÉMONSTRATION</span></Link><button type="button" onClick={()=>setMenu(!menu)} aria-expanded={menu} aria-controls="demo-navigation" className="rounded-lg border border-white/30 px-3 py-2 text-xs lg:hidden">{menu?'Fermer':'Menu'}</button></div><nav id="demo-navigation" aria-label="Administration de démonstration" className={`${menu?'block':'hidden'} px-4 pb-6 lg:block`}><ul className="space-y-1">{ADMIN_CONFIG.navigation.map(item=><li key={item.slug}><Link href={`/demo-admin${item.slug?`/${item.slug}`:''}`} onClick={()=>setMenu(false)} aria-current={section===item.slug?'page':undefined} className={`flex min-h-11 items-center gap-3 rounded-xl px-3 py-3 text-sm ${section===item.slug?'bg-[#FD640F] font-semibold text-[#181A20]':'text-white/65 hover:bg-white/5'}`}><AdminIcon name={item.icon}/>{item.label}</Link></li>)}</ul></nav></aside>
    <div className="min-w-0 flex-1 lg:ml-[260px]"><header className="hf-toolbar flex flex-wrap items-center justify-between gap-3 border-b border-orange-200 bg-orange-50 px-5 py-4 sm:px-9"><WorkspaceSearch items={ADMIN_CONFIG.navigation.map(item=>({label:item.label,href:`/demo-admin${item.slug?`/${item.slug}`:''}`}))}/><p className="text-xs font-semibold text-[#994C21]">DÉMO · LECTURE SEULE</p><div className="flex flex-wrap items-center gap-3"><span className="break-all text-xs text-[#777F8C]">{user.label}</span><button type="button" onClick={()=>{access?.logout();setMenu(false)}} className="rounded-lg border border-orange-200 bg-white px-3 py-2 text-xs">Quitter la démonstration</button></div></header>
      <WorkspaceMain routeKey={section} className="mx-auto max-w-[1560px] space-y-6 px-5 py-8 sm:px-9"><div role="note" className="hf-info-note rounded-xl border border-[#DCE5F3] bg-white p-4 text-xs leading-relaxed text-[#697A94]">Vous consultez l’interface actuelle avec un jeu d’exemples public. Les boutons de création, validation et modification sont désactivés ; aucune action ne sera envoyée à Supabase. Les vrais accès administrateur restent protégés. Les exports éventuels contiennent uniquement ces exemples de démonstration.</div>
        {(PLATFORM_SECTIONS as readonly string[]).includes(section)?<PlatformAdminWorkspace key={`${user.id}-${section}`} section={section} page={{state:'ready',snapshot:platformDemoSnapshot(user.role==='owner'?'owner':'auditor')}} demo/>:GROUP_SECTIONS.includes(section)?<GroupWorkspace key={`${user.id}-${section}`} section={section} page={{spaces:[snapshot.workspace],selected:snapshot.workspace,snapshot,state:'ready'}} actorId={user.id} basePath="/demo-admin" demo/>:<DemoInformation section={section}/>}
      </WorkspaceMain>
    </div>
  </div>;
}
function DemoInformation({section}:{section:string}) {
  const title=ADMIN_CONFIG.navigation.find(item=>item.slug===section)?.label || 'Démonstration';
  return <section className="space-y-5 rounded-2xl border border-black/5 bg-white p-6"><h1 className="text-3xl font-semibold tracking-tight">{title}</h1>{section==='securite'?<><p className="text-sm leading-relaxed text-[#7F8794]">En administration réelle, un facteur TOTP est requis pour l’espace interne. Cette visite ne crée aucun facteur, QR secret ou session aal2. Les identifiants publics de démonstration n’ouvrent pas cet espace.</p><p className="text-xs text-[#969DA8]">Contrôles implémentés : identité confirmée, habilitation par espace, rôles en base, double validation et journal d’audit.</p></>:section==='demandes'?<p className="text-sm leading-relaxed text-[#7F8794]">Les demandes publiques restent locales au navigateur : aucune demande visiteur n’est collectée. Les validations d’opérations internes se consultent dans « Validations ».</p>:section==='parametres'?<><p className="text-sm text-[#7F8794]">Identité publique en lecture seule. Aucun secret ni réglage d’environnement n’est disponible dans la démonstration.</p><p>{BRAND.name} · {BRAND.descriptor}</p></>:<><p className="text-sm leading-relaxed text-[#7F8794]">Les contenus du site restent définis dans le code. Les documents publics sont générés localement, sans archive des dossiers visiteurs. Aucun CMS ni dépôt de document privé n’est simulé.</p><div className="flex flex-wrap gap-4 text-xs underline"><Link href="/" target="_blank" rel="noopener noreferrer">Site public ↗</Link><Link href="/demande" target="_blank" rel="noopener noreferrer">Formulaire local ↗</Link><Link href="/mentions-legales" target="_blank" rel="noopener noreferrer">Mentions légales ↗</Link></div></>}</section>;
}
