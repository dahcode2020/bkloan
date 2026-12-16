'use client';
import { useI18n } from '@/components/i18n/LanguageProvider';
import {useEffect,useState} from 'react';
export default function ClientAvatar({name,version,large=false,demo=false}:{name:string;version?:string|null;large?:boolean;demo?:boolean}){
 const { t: tr } = useI18n();
 const[failed,setFailed]=useState(false);useEffect(()=>setFailed(false),[version]);
 return <span className={large?'cp-profile-avatar':'cp-avatar'}>{tr(version&&!failed&&!demo?<img src={`/espace-client/compte/photo?v=${encodeURIComponent(version)}`} width={large?80:40} height={large?80:40} alt={tr("Photo de profil")} onError={()=>setFailed(true)}/>:<span aria-label={tr("Initiales du profil")}>{tr(name.split(' ').slice(0,2).map(n=>n[0]).join(''))}</span>)}</span>;
}
