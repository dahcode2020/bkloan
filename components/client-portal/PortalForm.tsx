'use client';
import { useActionState, useEffect, useState, useSyncExternalStore } from 'react';
import { submitPortalRequest, type PortalActionState } from '@/lib/client-portal/actions';
import { multilingualFormLabel as ml } from '@/lib/i18n/form-labels';
import type { ClientCommand } from '@/lib/client-portal/model';
export interface PortalField { name:string;label:string;type?:'text'|'textarea'|'select'|'hidden'|'tel';value?:string;options?:{value:string;label:string}[];max?:number;required?:boolean; }
export default function PortalForm({command,title,fields,demo=false,enabled=true,confirm=false,button}:{command:ClientCommand;title:string;fields:PortalField[];demo?:boolean;enabled?:boolean;confirm?:boolean;button?:string}){
 const hydrated=useSyncExternalStore(()=>()=>{},()=>true,()=>false);
 const local=async():Promise<PortalActionState>=>({error:'Démonstration en lecture seule : aucune donnée enregistrée.'});
 const [state,submit,pending]=useActionState<PortalActionState,FormData>(demo?local:submitPortalRequest,{});
 const [key,setKey]=useState('');useEffect(()=>setKey(crypto.randomUUID()),[]);
 useEffect(()=>{if(state.success)setKey(crypto.randomUUID());},[state]);
 return <form action={submit} className="cp-form"><h3>{title}</h3><input type="hidden" name="command" value={command}/><input type="hidden" name="request_id" value={key}/><fieldset disabled={!hydrated||!enabled||demo||pending}>
 {fields.map(f=>f.type==='hidden'?<input key={f.name} type="hidden" name={f.name} value={f.value||''}/>:<label key={f.name}>{ml(f.label)}{f.required!==false?' *':''}{f.type==='select'?<select name={f.name} defaultValue={f.value||''} required={f.required!==false}><option value="">{ml('Sélectionner')}</option>{f.options?.map(o=><option value={o.value} key={o.value}>{ml(o.label)}</option>)}</select>:f.type==='textarea'?<textarea name={f.name} defaultValue={f.value} rows={3} required={f.required!==false} maxLength={f.max||2000}/>:<input type={f.type||'text'} name={f.name} defaultValue={f.value} required={f.required!==false} inputMode={f.name==='amount'?'decimal':undefined} maxLength={f.max||160} autoComplete="off"/>}</label>)}
 {confirm&&<label className="cp-check"><input name="confirmation" type="checkbox" required/><span>{command==='withdrawal'?'Je confirme ma demande de retrait vers un compte bancaire externe, sans exécution bancaire automatique.':command==='transfer'?'Je confirme l’exécution immédiate dans le registre interne. Aucun paiement bancaire externe n’est exécuté.':'Je confirme les informations. Le dépôt sera contrôlé et approuvé avant tout crédit depuis la trésorerie interne.'}</span></label>}
 <button className="cp-button" type="submit">{pending?'Traitement…':button||(command==='transfer'?'Exécuter l’opération interne':'Envoyer la demande')}<span aria-hidden="true">↗</span></button></fieldset>
 {demo&&<p className="cp-muted">Démonstration : formulaire désactivé, aucune transmission.</p>}{!enabled&&<p className="cp-muted">Raccordement et profil autorisé requis.</p>}
 {state.error&&<p role="alert" className="cp-error">{state.error}</p>}{state.success&&<p role="status" className="cp-success">{state.success}</p>}
 </form>;
}
