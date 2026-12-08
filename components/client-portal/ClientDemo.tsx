'use client';
import { useI18n } from '@/components/i18n/LanguageProvider';
import LanguageSwitcher from '@/components/i18n/LanguageSwitcher';
import Link from 'next/link';
import { createContext,useContext,useState,useSyncExternalStore,type ReactNode } from 'react';
import ClientWorkspace from './ClientWorkspace';
import { clientDemoSnapshot } from '@/lib/client-portal/demo';
const Context=createContext<{open:boolean;setOpen:(value:boolean)=>void}>({open:false,setOpen:()=>{}});
export function ClientDemoProvider({children}:{children:ReactNode}){
 const [open,setOpen]=useState(false);return <Context.Provider value={{open,setOpen}}>{children}</Context.Provider>;}
export default function ClientDemo({section}:{section:string}){
 const { t: tr, locale } = useI18n();
 const {open,setOpen}=useContext(Context);const ready=useSyncExternalStore(()=>()=>{},()=>true,()=>false);
 if(!open)return <main className="cp-app hf-workspace cp-demo-login"><section className="cp-panel"><LanguageSwitcher /><Link href="/espace-client" className="text-3xl tracking-tight">{tr("HelvetiaFlow")}</Link><p className="cp-eyebrow">{tr("DÉMONSTRATION CLIENT · LECTURE SEULE")}</p><h1>{tr("Votre quotidien, en plus clair.")}</h1><p>{tr("Explorez le nouvel espace client avec Camille Exemple, un profil entièrement de démonstration. Comptes, mouvements et messages : toutes les données sont inventées.")}</p><button disabled={!ready} className="cp-button" onClick={()=>setOpen(true)}>{tr("Explorer l’espace de Camille ")}<span aria-hidden="true">↗</span></button><p>{tr("Pas de mot de passe nécessaire : il s’agit d’une visite publique, pas d’une authentification. Aucun cookie de connexion, stockage local ou envoi de données. Une actualisation ferme la visite.")}</p><Link href="/espace-client#connexion" className="cp-link">{tr("Connexion à mon véritable espace ↗")}</Link><noscript>{tr("Activez JavaScript pour cette visite locale.")}</noscript></section></main>;
 return <ClientWorkspace section={section} data={{state:'ready',snapshot:clientDemoSnapshot(locale)}} email="client.demo@helvetiaflow.test" demo onExit={()=>setOpen(false)}/>;
}
