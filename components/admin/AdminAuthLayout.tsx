import Link from 'next/link';
import {ArrowUpRight,ChartNoAxesCombined,LockKeyhole,ShieldCheck} from 'lucide-react';
import type {ReactNode} from 'react';
import {ADMIN_CONFIG} from '@/lib/admin/config';
import {BrandWordmark} from '@/components/BrandIdentity';
import {BRAND_COPYRIGHT_LINE} from '@/lib/brand';

export default function AdminAuthLayout({title,description,children,configured}:{title:string;description:string;children:ReactNode;configured:boolean}){
 return <main className="hf-auth hf-staff-login">
  <header className="hf-login-header"><Link href="/" aria-label={`${ADMIN_CONFIG.productName} — accueil`}><BrandWordmark/></Link><Link href="/espace-client">Espace client <ArrowUpRight size={15} aria-hidden="true"/></Link></header>
  <div className="hf-staff-login-grid"><aside className="hf-staff-welcome"><span className="hf-login-label">HELVETIAFLOW · ADMINISTRATION</span><h2>Moins de dispersion.<br/>Plus de perspective.</h2><p>Un espace de travail pour suivre les dossiers, retrouver les opérations et accompagner chaque projet.</p><div className="hf-login-illustration" aria-hidden="true"><ChartNoAxesCombined size={72} strokeWidth={1}/><span>01 — Une vision d’ensemble</span></div><div className="hf-login-security"><ShieldCheck size={23} aria-hidden="true"/><p>Des accès distincts.<br/><strong>Des responsabilités clairement définies.</strong></p></div></aside>
   <section className="hf-staff-auth-card"><span className="hf-auth-icon"><LockKeyhole size={23} aria-hidden="true"/></span><p className="hf-login-label">VOTRE ESPACE DE TRAVAIL</p><h1>{title}</h1><p className="hf-auth-description">{description}</p>
    {!configured&&<aside role="status" className="mb-6 rounded-xl border border-orange-200 bg-orange-50 p-4 text-xs leading-relaxed text-[#87420D]"><strong>Accès verrouillé.</strong> Le service d’identité et les comptes autorisés doivent être configurés par le propriétaire du projet. Aucun identifiant par défaut n’existe.</aside>}
    {children}<p className="hf-auth-privacy">Réservé aux administrateurs autorisés. Le choix de cet espace n’accorde aucun droit supplémentaire.</p><Link className="hf-auth-back" href="/">← Retour au site</Link>
   </section>
  </div><footer className="hf-login-footer">{BRAND_COPYRIGHT_LINE}</footer>
 </main>;
}
