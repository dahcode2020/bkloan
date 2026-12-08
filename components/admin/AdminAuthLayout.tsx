'use client';
import LanguageSwitcher from '@/components/i18n/LanguageSwitcher';
import { useI18n } from '@/components/i18n/LanguageProvider';
import Link from 'next/link';
import {ArrowUpRight,ChartNoAxesCombined,LockKeyhole,ShieldCheck} from 'lucide-react';
import type {ReactNode} from 'react';
import {ADMIN_CONFIG} from '@/lib/admin/config';
import {BrandWordmark} from '@/components/BrandIdentity';
import {BRAND_COPYRIGHT_LINE} from '@/lib/brand';

export default function AdminAuthLayout({title,description,children,configured}:{title:string;description:string;children:ReactNode;configured:boolean}){
 const { t: tr } = useI18n();
 return <main className="hf-auth hf-staff-login">
  <header className="hf-login-header"><Link href="/" aria-label={tr(`${ADMIN_CONFIG.productName} — accueil`)}><BrandWordmark/></Link><LanguageSwitcher /><Link href="/espace-client">{tr("Espace client ")}<ArrowUpRight size={15} aria-hidden="true"/></Link></header>
  <div className="hf-staff-login-grid"><aside className="hf-staff-welcome"><span className="hf-login-label">{tr("HELVETIAFLOW · ADMINISTRATION")}</span><h2>{tr("Moins de dispersion.")}<br/>{tr("Plus de perspective.")}</h2><p>{tr("Un espace de travail pour suivre les dossiers, retrouver les opérations et accompagner chaque projet.")}</p><div className="hf-login-illustration" aria-hidden="true"><ChartNoAxesCombined size={72} strokeWidth={1}/><span>{tr("01 — Une vision d’ensemble")}</span></div><div className="hf-login-security"><ShieldCheck size={23} aria-hidden="true"/><p>{tr("Des accès distincts.")}<br/><strong>{tr("Des responsabilités clairement définies.")}</strong></p></div></aside>
   <section className="hf-staff-auth-card"><span className="hf-auth-icon"><LockKeyhole size={23} aria-hidden="true"/></span><p className="hf-login-label">{tr("VOTRE ESPACE DE TRAVAIL")}</p><h1>{tr(title)}</h1><p className="hf-auth-description">{tr(description)}</p>
    {!configured&&<aside role="status" className="mb-6 rounded-xl border border-orange-200 bg-orange-50 p-4 text-xs leading-relaxed text-[#87420D]"><strong>{tr("Accès verrouillé.")}</strong>{tr(" Le service d’identité et les comptes autorisés doivent être configurés par le propriétaire du projet. Aucun identifiant par défaut n’existe.")}</aside>}
    {children}<p className="hf-auth-privacy">{tr("Réservé aux administrateurs autorisés. Le choix de cet espace n’accorde aucun droit supplémentaire.")}</p><Link className="hf-auth-back" href="/">{tr("← Retour au site")}</Link>
   </section>
  </div><footer className="hf-login-footer">{tr(BRAND_COPYRIGHT_LINE)}</footer>
 </main>;
}
