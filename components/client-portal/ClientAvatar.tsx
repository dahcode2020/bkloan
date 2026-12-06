'use client';
import {useEffect,useState} from 'react';
export default function ClientAvatar({name,version,large=false,demo=false}:{name:string;version?:string|null;large?:boolean;demo?:boolean}){
 const[failed,setFailed]=useState(false);useEffect(()=>setFailed(false),[version]);
 return <span className={large?'cp-profile-avatar':'cp-avatar'}>{version&&!failed&&!demo?<img src={`/espace-client/compte/photo?v=${encodeURIComponent(version)}`} width={large?80:40} height={large?80:40} alt="Photo de profil" onError={()=>setFailed(true)}/>:<span aria-label="Initiales du profil">{name.split(' ').slice(0,2).map(n=>n[0]).join('')}</span>}</span>;
}
