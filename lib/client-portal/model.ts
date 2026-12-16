import {normalizeIban,validExternalIban,validBic,WITHDRAWAL_FIELDS} from '@/lib/withdrawals/model';
import { INTERNAL_REFERENCE } from '@/lib/platform-admin/model';
import { parseMinor, UUID } from '@/lib/group-finance/model';
export const CLIENT_SECTIONS = [
  ['','Vue d’ensemble','◉'],['comptes','Mes comptes','▤'],['transactions','Historique & relevés','↕'],['depots','Dépôts','↙'],['retraits','Retraits','↗'],['virements','Virements','⇄'],['beneficiaires','Bénéficiaires','♧'],['cartes','Mes cartes','▱'],['credits','Crédits & prêts','⌁'],['messages','Messages & assistance','✉'],['documents','Mes documents','▤'],['profil','Mon profil','◎'],['securite','Sécurité','◇'],
] as const;
export type ClientCommand = 'deposit'|'withdrawal'|'transfer'|'beneficiary_add'|'beneficiary_update'|'beneficiary_delete'|'profile_change'|'account_open'|'account_close'|'loan'|'support'|'complaint'|'suspicious'|'freeze'|'cancel'|'notification_read';
export interface PortalProfile { name:string; address:string; phone:string; kyc:'pending'|'verified'|'rejected'; status:'pending'|'active'|'blocked';identifier?:string;country?:string;origin?:string; }
export interface PortalAccount { id:string; number:string; label:string; currency:string; status:string; balance_minor:string; reserved_minor:string; }
export interface PortalTransaction { operation_id?:string; id:string; account_id:string; kind:string; amount_minor:string; reference:string; created_at:string; }
export interface PortalRequest { id:string; kind:string; account_id:string|null; amount_minor:string|null; currency:string|null; status:string; data:Record<string,string>; created_at:string; }
export interface PortalBeneficiary { id:string; name:string; number:string; }
export interface PortalNotice { event?:string; id:string; title:string; body:string; read:boolean; created_at:string; }
export interface PortalMessage { id:string; request_id:string; body:string; created_at:string; }
export interface PortalSnapshot {withdrawal_tracking?:import('@/lib/withdrawal-tracking/model').ClientTrackingSummary[];photo_version?:string|null;kyc_cases?:import('@/lib/client-verification/model').KycCase[]; cards?:import('@/lib/communications/model').CardRecord[];credit_decisions?:import('@/lib/communications/model').CreditDecision[];documents?:import('@/lib/communications/model').ClientDocument[];profile:PortalProfile; accounts:PortalAccount[]; transactions:PortalTransaction[]; requests:PortalRequest[]; beneficiaries:PortalBeneficiary[]; notifications:PortalNotice[]; messages:PortalMessage[];notices?:import('@/lib/platform-admin/model').RequestNotice[]; }
export interface PortalData {fictionalCardsReady?:boolean;selfCardsReady?:boolean;trackingReady?:boolean; state:'ready'|'disabled'|'unavailable'|'unlinked'|'mfa'; snapshot?:PortalSnapshot;verification?:{kyc_ready:boolean;photo_ready:boolean};documentUploadReady?:boolean; }
export const PORTAL_LABELS:Record<string,string> = {deposit:'Dépôt',withdrawal:'Retrait',transfer:'Virement interne',pending:'En attente de traitement',rejected:'Refusée',completed:'Traitée',cancelled:'Annulée',active:'Actif',blocked:'Bloqué',closed:'Clôturé',verified:'Identité contrôlée',profile_change:'Modification du profil',account_open:'Ouverture de compte',account_close:'Clôture de compte',loan:'Demande de crédit',support:'Assistance',complaint:'Réclamation',suspicious:'Signalement de sécurité',freeze:'Blocage de sécurité'};
export const portalLabel=(s:string)=>PORTAL_LABELS[s]||s;
export const availableMinor=(a:PortalAccount)=>a.status==='active'?(BigInt(a.balance_minor)-BigInt(a.reserved_minor)).toString():'0';
export function currencyTotals(accounts:PortalAccount[]) {
  const totals:Record<string,{balance:bigint;available:bigint}>={};
  for(const a of accounts){const t=totals[a.currency]??={balance:BigInt(0),available:BigInt(0)};t.balance+=BigInt(a.balance_minor);t.available+=BigInt(availableMinor(a));}
  return Object.entries(totals).map(([currency,t])=>({currency,balance:t.balance.toString(),available:t.available.toString()}));
}
export function filterTransactions(items:PortalTransaction[], filter:{query:string;from:string;to:string;kind:string;account:string}) {
  return items.filter(t=>(!filter.query||`${t.reference} ${t.id}`.toLocaleLowerCase('fr').includes(filter.query.toLocaleLowerCase('fr')))&&(!filter.from||t.created_at.slice(0,10)>=filter.from)&&(!filter.to||t.created_at.slice(0,10)<=filter.to)&&(!filter.kind||t.kind===filter.kind)&&(!filter.account||t.account_id===filter.account));
}
export function validatePortalCommand(form:FormData):{command:ClientCommand;requestId:string;data:Record<string,string>}|null {
  const command=String(form.get('command')||'') as ClientCommand, requestId=String(form.get('request_id')||'');
  if(!UUID.test(requestId)) return null;
  const data:Record<string,string>={};
  const text=(name:string,min=1,max=500)=>{const v=String(form.get(name)||'').trim();if(v.length<min||v.length>max)return false;data[name]=v;return true;};
  const id=(name:string)=>text(name,36,36)&&UUID.test(data[name]);
  const amount=()=>{const n=parseMinor(String(form.get('amount')||''));if(!n)return false;data.amount_minor=n;return true;};
  if(['deposit','withdrawal','transfer'].includes(command)) {
    if(!id('account_id')||!amount()||!text('reference',3,160)||form.get('confirmation')!=='on')return null;
    if(command==='withdrawal'){
      for(const[k,,max]of WITHDRAWAL_FIELDS)if(!text(k,k==='address'||k==='bank_address'?5:2,max+(k==='iban'?16:0))||/[\x00-\x1f\x7f]/.test(data[k]))return null;
      data.iban=normalizeIban(data.iban);data.bic=data.bic.toUpperCase();
      if(!validExternalIban(data.iban)||!validBic(data.bic)||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)||!/^\+?[0-9 ()-]{6,30}$/.test(data.phone))return null;
    }else if(command==='transfer'){if(!text('destination',5,64)||!INTERNAL_REFERENCE.test(data.destination))return null;}
    else if(!text('method')||!['bank_transfer','manual'].includes(data.method))return null;
  }else if(['beneficiary_add','beneficiary_update'].includes(command)){if(command==='beneficiary_update'&&!id('id'))return null;if(!text('name',2,100)||!text('number',5,64)||!INTERNAL_REFERENCE.test(data.number))return null;}
  else if(['beneficiary_delete','cancel','notification_read'].includes(command)){if(!id('id'))return null;}
  else if(command==='profile_change'){if(!text('name',2,150)||!text('address',5,500)||!text('phone',0,30)|| (data.phone&&!/^\+?[0-9 ()-]{6,30}$/.test(data.phone)))return null;}
  else if(command==='account_open'){if(!text('currency')||!['EUR','CHF','GBP','USD','CAD'].includes(data.currency))return null;}
  else if(command==='account_close'){if(!id('account_id'))return null;}
  else if(command==='loan'){if(!amount()||!text('currency')||!['EUR','CHF','GBP','USD','CAD'].includes(data.currency)||!text('message',10,2000))return null;}
  else if(['support','complaint','suspicious','freeze'].includes(command)){if(!text('message',10,2000))return null;}
  else return null;
  return {command,requestId,data};
}
