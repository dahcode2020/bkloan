import Link from 'next/link';
import {ArrowUpRight,Sparkles,WalletCards,ShieldCheck} from 'lucide-react';
import {Button} from '@/components/ui/button';
export default function SaasHero({admin=false,base}:{admin?:boolean;base:string}){
 return <section className="hf-saas-hero" aria-label={admin?'Votre centre de pilotage':'Votre espace financier'}>
  <div><span className="hf-hero-kicker">HELVETIAFLOW · {admin?'PILOTAGE':'À VOS CÔTÉS'}</span><h2>{admin?<>Une vision claire.<br/>Des décisions éclairées.</>:<>Vos projets, vos comptes.<br/>Tout commence ici.</>}</h2><p>{admin?'Retrouvez vos dossiers, vos validations et l’activité de votre registre.':'Gardez le fil de vos démarches et retrouvez l’essentiel de votre espace personnel.'}</p><Button asChild variant="outline"><Link href={`${base}/${admin?'demandes':'comptes'}`}>{admin?'Consulter les dossiers':'Explorer mes comptes'}<ArrowUpRight size={17}/></Link></Button></div>
  <div className="hf-hero-art" aria-hidden="true"><Sparkles className="hf-hero-star" size={28}/><div className="hf-hero-orbit"><div className="hf-hero-art-icon">{admin?<ShieldCheck size={48} strokeWidth={1.25}/>:<WalletCards size={48} strokeWidth={1.25}/>}</div></div><span className="hf-hero-dot"/></div>
 </section>;
}
