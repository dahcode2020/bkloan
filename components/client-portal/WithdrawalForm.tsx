'use client';
import { useI18n } from '@/components/i18n/LanguageProvider';
import {useActionState,useEffect,useState,useSyncExternalStore} from 'react';
import {submitPortalRequest,type PortalActionState} from '@/lib/client-portal/actions';
import {availableMinor,type PortalAccount,type PortalProfile} from '@/lib/client-portal/model';
import {WITHDRAWAL_FIELDS,remainingAfterWithdrawal} from '@/lib/withdrawals/model';
import {formatMinor} from '@/lib/group-finance/model';
export default function WithdrawalForm({accounts,profile,email,enabled,demo}:{accounts:PortalAccount[];profile?:PortalProfile;email:string;enabled:boolean;demo:boolean}){
 const { t: tr, intlLocale } = useI18n();
 const ready=useSyncExternalStore(()=>()=>{},()=>true,()=>false);const[accountId,setAccountId]=useState(''),[amount,setAmount]=useState(''),[key,setKey]=useState('');
 const local=async():Promise<PortalActionState>=>({error:'Démonstration en lecture seule : aucune demande transmise.'});
 const[state,submit,pending]=useActionState<PortalActionState,FormData>(demo?local:submitPortalRequest,{});
 useEffect(()=>setKey(crypto.randomUUID()),[]);useEffect(()=>{if(state.success){setKey(crypto.randomUUID());setAmount('');}},[state]);
 const account=accounts.find(a=>a.id===accountId),available=account?availableMinor(account):'0';const remaining=account?remainingAfterWithdrawal(available,amount):null;const insufficient=remaining!==null&&BigInt(remaining)<BigInt(0);
 const defaults:Record<string,string|undefined>={name:profile?.name,address:profile?.address,email,phone:profile?.phone};
 return <form className="cp-form" action={submit}><h3>{tr("Retirer vers un compte bancaire externe")}</h3><input type="hidden" name="command" value="withdrawal"/><input type="hidden" name="request_id" value={key}/><fieldset disabled={!ready||!enabled||demo||pending}>
 <label>{tr("Compte à débiter *")}<select name="account_id" value={accountId} onChange={e=>setAccountId(e.target.value)} required><option value="">{tr("Sélectionner")}</option>{accounts.filter(a=>a.status==='active').map(a=><option key={a.id} value={a.id}>{a.label} · {a.currency} · {a.number.slice(-6)}</option>)}</select></label>
 {WITHDRAWAL_FIELDS.map(([name,label,max])=><label key={name}>{tr(label)} *{tr(['address','bank_address'].includes(name)?<textarea name={name} defaultValue={defaults[name]} maxLength={max} rows={2} required/>:<input name={name} type={name==='email'?'email':name==='phone'?'tel':'text'} defaultValue={defaults[name]} maxLength={name==='iban'?50:max} autoComplete="off" required spellCheck={false}/>)}</label>)}
 <label>{tr("Montant à retirer ")}{tr(account?`(${account.currency})`:'')} *<input name="amount" inputMode="decimal" value={amount} onChange={e=>setAmount(e.target.value)} maxLength={30} required/></label>
 <label>{tr("Motif du retrait *")}<textarea name="reference" minLength={3} maxLength={160} rows={3} required/></label>
 <p className="cp-muted">{tr("Solde disponible actuel : ")}{tr(account?formatMinor(available,account.currency, intlLocale):'Sélectionnez un compte')}{tr(". Les demandes de retrait en attente sont déjà déduites du disponible.")}</p>
 <label>{tr("Solde restant après retrait (estimé)")}<input aria-live="polite" readOnly value={remaining!==null&&account?formatMinor(remaining,account.currency, intlLocale):'—'} aria-invalid={insufficient}/></label>
 {insufficient&&<p role="alert" className="cp-error">{tr("Le montant dépasse votre solde disponible.")}</p>}
 <p className="cp-muted">{tr("Estimation sans frais ni conversion de devises. Le serveur recalcule le disponible à l’enregistrement ; ce champ ne peut pas imposer un solde.")}</p>
 <label className="cp-check"><input name="confirmation" type="checkbox" required/><span>{tr("Je confirme les coordonnées du compte externe et demande ce retrait. Le montant sera réservé dans le registre en attendant traitement ou annulation. Cette demande ne déclenche aucun virement bancaire automatique et ne prouve pas la disponibilité de fonds bancaires réels.")}</span></label>
 <button className="cp-button" disabled={insufficient}>{tr(pending?'Enregistrement…':'Envoyer la demande de retrait')}<span aria-hidden="true">↗</span></button></fieldset>
 {demo&&<p className="cp-muted">{tr("Démonstration : formulaire désactivé, aucune transmission. N’utilisez pas de vraies coordonnées bancaires.")}</p>}{!enabled&&!demo&&<p className="cp-muted">{tr("Un profil actif, un contrôle d’identité et une session 2FA sont nécessaires.")}</p>}{state.error&&<p role="alert" className="cp-error">{tr(state.error)}</p>}{state.success&&<p role="status" className="cp-success">{tr(state.success)}</p>}
 <p className="cp-muted">{tr("Les coordonnées sont conservées dans votre dossier privé et accessibles à l’administration habilitée, pas envoyées dans les emails d’alerte. ")}<a className="cp-link" href="/mentions-legales#donnees-personnelles" target="_blank" rel="noopener noreferrer">{tr("Confidentialité ↗")}</a></p></form>;
}
