'use client';
import Link from 'next/link';
import { createContext,useContext,useState,useSyncExternalStore,type ReactNode } from 'react';
import ClientWorkspace from './ClientWorkspace';
import { clientDemoSnapshot } from '@/lib/client-portal/demo';
const Context=createContext<{open:boolean;setOpen:(value:boolean)=>void}>({open:false,setOpen:()=>{}});
export function ClientDemoProvider({children}:{children:ReactNode}){const [open,setOpen]=useState(false);return <Context.Provider value={{open,setOpen}}>{children}</Context.Provider>;}
export default function ClientDemo({section}:{section:string}){
 const {open,setOpen}=useContext(Context);const ready=useSyncExternalStore(()=>()=>{},()=>true,()=>false);
 if(!open)return <main className="cp-app hf-workspace cp-demo-login"><section className="cp-panel"><Link href="/espace-client" className="text-3xl tracking-tight">HelvetiaFlow</Link><p className="cp-eyebrow">DÉMONSTRATION CLIENT · LECTURE SEULE</p><h1>Votre quotidien, en plus clair.</h1><p>Explorez le nouvel espace client avec Camille Exemple, un profil entièrement de démonstration. Comptes, mouvements et messages : toutes les données sont inventées.</p><button disabled={!ready} className="cp-button" onClick={()=>setOpen(true)}>Explorer l’espace de Camille <span aria-hidden="true">↗</span></button><p>Pas de mot de passe nécessaire : il s’agit d’une visite publique, pas d’une authentification. Aucun cookie de connexion, stockage local ou envoi de données. Une actualisation ferme la visite.</p><Link href="/espace-client#connexion" className="cp-link">Connexion à mon véritable espace ↗</Link><noscript>Activez JavaScript pour cette visite locale.</noscript></section></main>;
 return <ClientWorkspace section={section} data={{state:'ready',snapshot:clientDemoSnapshot()}} email="client.demo@helvetiaflow.test" demo onExit={()=>setOpen(false)}/>;
}
