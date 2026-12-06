'use client';
import {useActionState,useEffect,useRef,useState,useSyncExternalStore} from 'react';
import {mutatePlatform,type PlatformActionState} from '@/lib/platform-admin/actions';
import type {PlatformPage} from '@/lib/platform-admin/model';
import {issueWithdrawalCode,readAdminWithdrawalTracking,type TrackingActionState} from '@/lib/withdrawal-tracking/actions';
import {parseTrackingSteps,type TrackingDetail,type TrackingStep} from '@/lib/withdrawal-tracking/model';
import PlatformForm from '@/components/platform-admin/PlatformForm';
import {TrackingConversation,TrackingProgress} from './ClientTracking';
const local=async():Promise<TrackingActionState>=>({error:'Démonstration en lecture seule : aucune action transmise.'});
const defaultSteps:TrackingStep[]=[{percent:25,label:'Contrôle administratif',reason:'Contrôle des informations du dossier de retrait.',notice:''}];
function PlanEditor({id,initial,currentStep=1,enabled,demo,onUpdated}:{id:string;initial?:TrackingStep[];currentStep?:number;enabled:boolean;demo:boolean;onUpdated?:()=>void}){
 const hydrated=useSyncExternalStore(()=>()=>{},()=>true,()=>false);
 const[key,setKey]=useState('');
 const[rows,setRows]=useState(()=>(initial||defaultSteps).map(s=>({...s,percent:String(s.percent)})));
 const[state,submit,pending]=useActionState<PlatformActionState,FormData>(demo?local:mutatePlatform,{});
 useEffect(()=>setKey(crypto.randomUUID()),[]);
 useEffect(()=>{if(state.success){setKey(crypto.randomUUID());onUpdated?.();}},[state,onUpdated]);
 const values=rows.map(s=>({...s,percent:Number(s.percent)}));
 const valid=!!parseTrackingSteps(values),changed=!initial||JSON.stringify(values)!==JSON.stringify(initial);
 function change(i:number,k:keyof TrackingStep,value:string){setRows(v=>v.map((row,n)=>n===i?{...row,[k]:value}:row));}
 return <form action={submit} className="wt-admin-form" aria-label={initial?'Modifier le plan de progression':'Créer le plan de progression'}>
  <header><span className="wt-section-number">01</span><h3>Pourcentages, motifs et notices rouges</h3></header>
  <p>Définissez de 1 à 8 paliers croissants entre 1 et 99 %. Le dernier code termine le suivi administratif à 100 %. Seuls les administrateurs habilités voient le plan complet.</p>
  <input type="hidden" name="command" value={initial?'withdrawal_tracking_update':'withdrawal_tracking_start'}/>
  <input type="hidden" name="id" value={id}/><input type="hidden" name="request_id" value={key}/>
  <input type="hidden" name="steps" value={JSON.stringify(values)}/>
  {initial&&<><input type="hidden" name="expected_steps" value={JSON.stringify(initial)}/><input type="hidden" name="expected_step" value={currentStep}/></>}
  <fieldset disabled={!hydrated||!enabled||demo||pending}>
   {rows.map((row,i)=>{const locked=!!initial&&i<currentStep-1;return <fieldset key={i} className="wt-step-editor" disabled={locked}>
    <legend>Palier {i+1}{locked?' · confirmé':initial&&i===currentStep-1?' · en cours':''}</legend>
    <div className="wt-plan-row"><label>Pourcentage (%)<input type="number" name={`step_percent_${i}`} value={row.percent} onChange={e=>change(i,'percent',e.target.value)} min={Math.max(i?Number(rows[i-1].percent)+1:1,initial&&i===currentStep-1?initial[i].percent:1)} max={99} step={1} required/></label>
    <label>Intitulé réservé à l’admin<input value={row.label} onChange={e=>change(i,'label',e.target.value)} minLength={3} maxLength={100} required/></label></div>
    <label>Motif affiché au client<textarea value={row.reason} onChange={e=>change(i,'reason',e.target.value)} minLength={3} maxLength={500} rows={2} required/></label>
    <label>Notice Rouge affichée au client (facultative)<textarea value={row.notice} onChange={e=>change(i,'notice',e.target.value)} maxLength={1000} rows={2}/></label>
    {row.notice&&<div className="wt-red-notice"><strong>Aperçu de la Notice Rouge</strong><p>{row.notice}</p></div>}
    {rows.length>1&&(!initial||i>=currentStep)&&<button type="button" className="wt-text-button" onClick={()=>setRows(v=>v.filter((_,n)=>n!==i))}>Retirer le palier {i+1}</button>}
   </fieldset>;})}
   <button type="button" className="wt-add-step" disabled={rows.length>=8||Number(rows.at(-1)!.percent)>=99} onClick={()=>setRows(v=>[...v,{percent:String(Math.min(99,Number(v.at(-1)!.percent)+10)),label:'Contrôle complémentaire',reason:'Vérification administrative complémentaire.',notice:''}])}>＋ Ajouter un palier</button>
   {!valid&&<p role="alert" className="cp-error">Vérifiez les pourcentages : entiers de 1 à 99, dans l’ordre strictement croissant, avec intitulé et motif renseignés.</p>}
   {initial&&<p>Les paliers déjà confirmés sont verrouillés. Le pourcentage courant ne peut pas reculer. Enregistrer une modification invalide le code en cours : émettez ensuite un nouveau code.</p>}
   <label>Motif d’audit de l’enregistrement<textarea name="reason" minLength={3} maxLength={500} rows={2} required/></label>
   <button className="wt-admin-button" disabled={!key||!valid||!changed}>{pending?'Enregistrement…':initial?'Enregistrer les modifications':'Démarrer le suivi administratif'}</button>
  </fieldset>
  {demo&&<p>Visite en lecture seule : les réglages ne sont pas enregistrables.</p>}
  {state.error&&<p role="alert" className="cp-error">{state.error}</p>}{state.success&&<p role="status" className="cp-success">{state.success}</p>}
 </form>;
}
function IssueCode({id,enabled,demo,onUpdated}:{id:string;enabled:boolean;demo:boolean;onUpdated:()=>void}){
 const[state,submit,pending]=useActionState<TrackingActionState,FormData>(demo?local:issueWithdrawalCode,{});
 useEffect(()=>{if(state.error||state.success)onUpdated();},[state,onUpdated]);
 return <form action={submit} className="wt-admin-form" aria-label="Émettre un code de confirmation"><header><span className="wt-section-number">02</span><h3>Codes de confirmation</h3></header><input name="id" type="hidden" value={id}/>
  <fieldset disabled={!enabled||demo||pending}><label>Canal de transmission<select name="channel" required><option value="platform">Espace privé du client</option><option value="email">Email confirmé du client</option></select></label>
  <div className="wt-code-policy"><strong>Sans date d’expiration · Usage unique</strong><p>Cinq essais maximum. Un nouveau code remplace le précédent. Une modification du plan invalide le code en cours. Le code reste réservé au client et n’exécute aucun paiement.</p></div>
  <button className="wt-admin-button">{pending?'Émission…':'Émettre le code'}</button></fieldset>
  {state.error&&<p role="alert" className="cp-error">{state.error}</p>}{state.success&&<p role="status" className="cp-success">{state.success}</p>}
 </form>;
}
function AdminDetails({initial,enabled,demo}:{initial:TrackingDetail;enabled:boolean;demo:boolean}){
 const[d,setD]=useState(initial),[open,setOpen]=useState(false),[error,setError]=useState(''),[nonce,setNonce]=useState(0);
 const refresh=useRef(()=>setNonce(n=>n+1)).current;
 useEffect(()=>{if(!open||demo)return;let cancelled=false,busy=false;const load=async()=>{if(busy||document.hidden)return;busy=true;try{const r=await readAdminWithdrawalTracking(initial.request_id);if(!cancelled){if(r.data){setD(r.data);setError('');}else setError(r.error||'Lecture indisponible.');}}catch{if(!cancelled)setError('Actualisation indisponible.');}finally{busy=false;}};void load();const interval=setInterval(()=>void load(),10000);return()=>{cancelled=true;clearInterval(interval);};},[open,nonce,demo,initial.request_id]);
 const writable=enabled&&d.request_status==='pending'&&!error,inProgress=writable&&d.percent<100;
 return <details onToggle={e=>setOpen(e.currentTarget.open)} className="wt-admin-details"><summary>Gérer le suivi — {d.percent} % administratif</summary>{open&&<div className="wt-stack">
  <TrackingProgress detail={d}/><button type="button" className="wt-text-button" onClick={refresh}>Actualiser le suivi et la discussion</button>{error&&<p role="alert" className="cp-error">{error}</p>}
  <div className="wt-plan-overview">{d.steps.map((s,i)=><span key={i} className={i<d.current_step-1?'wt-done':i===d.current_step-1?'wt-current':''}>{s.percent} % · {i<d.current_step-1?'confirmé':i===d.current_step-1?'en cours':'à venir'}</span>)}<span>100 % · fin administrative</span></div>
  <PlanEditor key={`${d.current_step}:${JSON.stringify(d.steps)}`} id={d.request_id} initial={d.steps} currentStep={d.current_step} enabled={!!inProgress} demo={demo} onUpdated={refresh}/>
  <section className="wt-management-section">{d.code&&<p className="cp-muted">Dernier code : {d.code.channel==='platform'?'espace privé':'email'} · {({platform_ready:'disponible au client',processing:'envoi en cours',accepted:'accepté par Resend, livraison non garantie',failed:'échec',uncertain:'résultat incertain'} as Record<string,string>)[d.code.delivery_status]||d.code.delivery_status} · {d.code.attempts}/5 essai(s) · {d.code.expires_at?`expiration ${new Date(d.code.expires_at).toLocaleString('fr-FR')}`:'sans date d’expiration'}</p>}
  <IssueCode id={d.request_id} enabled={!!inProgress} demo={demo} onUpdated={refresh}/></section>
  <section className="wt-management-section"><header><span className="wt-section-number">03</span><h3>Notifications et discussion privée</h3></header><p className="cp-muted">Le plan n’est pas notifié au client. Vos messages apparaissent dans cette discussion et génèrent une notification selon les canaux activés. Actualisation toutes les dix secondes.</p>
  <TrackingConversation messages={d.messages}/><PlatformForm command="withdrawal_tracking_message" title="Envoyer une notification et un message au client" enabled={!!writable} demo={demo} fields={[{name:'id',label:'',type:'hidden',value:d.request_id},{name:'body',label:'Message au client',type:'textarea',max:2000}]}/></section>
 </div>}</details>;
}
export default function AdminWithdrawalTracking({page,demo=false}:{page:PlatformPage;demo?:boolean}){
 const ready=useSyncExternalStore(()=>()=>{},()=>true,()=>false),s=page.snapshot;if(!s)return null;
 const enabled=ready&&page.state==='ready'&&s.role!=='auditor'&&!!page.trackingReady;
 const requests=s.requests.filter(r=>r.kind==='withdrawal'&&r.data.withdrawal_mode==='external_bank');
 return <section className="space-y-5 rounded-2xl border border-black/5 bg-white p-5 sm:p-7"><h2 className="text-lg font-semibold">Étapes et codes des retraits externes</h2><p className="text-sm leading-relaxed text-[#7F8795]">Gérez chaque dossier en trois parties : progression et informations client, codes de confirmation, notifications et discussion. Le plan reste privé. Le 100 % termine uniquement le suivi administratif ; la consignation d’un paiement vérifié hors plateforme reste une action séparée.</p>
 {!page.trackingReady&&!demo&&<p className="text-xs text-orange-800">Le suivi doit être activé côté serveur avec son secret dédié. Le canal email nécessite aussi Resend configuré.</p>}
 {requests.map(r=>{const tracking=s.withdrawal_tracking?.find(t=>t.request_id===r.id);return <article key={r.id} className="wt-admin-case"><h3>{r.client_name} · {r.id.slice(0,8)}</h3><p className="text-xs">{r.data.reference} · {r.status==='pending'?'Demande en attente':r.status==='completed'?'Dossier traité':r.status==='cancelled'?'Dossier annulé':'Dossier rejeté'}</p>{tracking?<AdminDetails initial={{...tracking,messages:[],code:null}} enabled={enabled} demo={demo}/>:<PlanEditor id={r.id} enabled={enabled&&r.status==='pending'} demo={demo}/>}</article>;})}
 {!requests.length&&<p className="text-sm text-[#7F8795]">Aucun retrait externe soumis.</p>}</section>;
}
