'use client';
import { useI18n } from '@/components/i18n/LanguageProvider';
import Link from 'next/link';
import {ArrowUpRight,Sparkles,WalletCards,ShieldCheck} from 'lucide-react';
import {Button} from '@/components/ui/button';
export default function SaasHero({admin=false,base}:{admin?:boolean;base:string}){
 const { t: tr } = useI18n();
 return <section className="hf-saas-hero" aria-label={tr(admin?'Votre centre de pilotage':'Votre espace financier')}>
  <div><span className="hf-hero-kicker">{tr("HELVETIAFLOW · ")}{tr(admin?'PILOTAGE':'À VOS CÔTÉS')}</span><h2>{tr(admin?<>{tr("Une vision claire.")}<br/>{tr("Des décisions éclairées.")}</>:<>{tr("Vos projets, vos comptes.")}<br/>{tr("Tout commence ici.")}</>)}</h2><p>{tr(admin?'Retrouvez vos dossiers, vos validations et l’activité de votre registre.':'Gardez le fil de vos démarches et retrouvez l’essentiel de votre espace personnel.')}</p><Button asChild variant="outline"><Link href={`${base}/${admin?'demandes':'comptes'}`}>{tr(admin?'Consulter les dossiers':'Explorer mes comptes')}<ArrowUpRight size={17}/></Link></Button></div>
  <div className="hf-hero-art" aria-hidden="true"><Sparkles className="hf-hero-star" size={28}/><div className="hf-hero-orbit"><div className="hf-hero-art-icon">{tr(admin?<ShieldCheck size={48} strokeWidth={1.25}/>:<WalletCards size={48} strokeWidth={1.25}/>)}</div></div><span className="hf-hero-dot"/></div>
 </section>;
}
