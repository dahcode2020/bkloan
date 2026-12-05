import type { PortalSnapshot } from './model';
// Entirely public fixtures. Never imported by the real DAL, auth or SQL.
export function clientDemoSnapshot():PortalSnapshot{
 const a='e0000000-0000-4000-8000-000000000001',b='e0000000-0000-4000-8000-000000000002',c='e0000000-0000-4000-8000-000000000003';
 const tx:PortalSnapshot['transactions']=[];
 let index=10;const add=(account_id:string,kind:string,amount_minor:string,reference:string,date:string)=>tx.push({id:`e0000000-0000-4000-8000-${String(index++).padStart(12,'0')}`,account_id,kind,amount_minor,reference,created_at:date+'T10:00:00Z'});
 for(const [month,input,output] of [['06','320000','185000'],['07','450000','210000'],['08','380000','245000'],['09','520000','330000'],['10','485000','260000'],['11','640000','295000']]){
 add(a,'deposit',input,'Apport de groupe · EXEMPLE',`2026-${month}-05`);add(a,'withdrawal','-'+output,'Dépense de gestion · EXEMPLE',`2026-${month}-16`);
 }
 add(a,'transfer','-250000','Projet commun · EXEMPLE','2026-11-25');add(b,'transfer','250000','Projet commun · EXEMPLE','2026-11-25');add(c,'deposit','420000','Apport CHF · EXEMPLE','2026-10-07');
 const balance=(id:string)=>tx.filter(t=>t.account_id===id).reduce((sum,t)=>sum+BigInt(t.amount_minor),BigInt(0)).toString();
 return {profile:{identifier:'FR0000000000000000000000001',country:'FR',origin:'signup',name:'Camille Exemple',address:'12 rue de la Démonstration, 75000 Ville Fictive',phone:'+33 0 00 00 00 00',kyc:'verified',status:'active'},
 accounts:[{id:a,number:'FR0000000000000000000000001',label:'Compte principal',currency:'EUR',status:'active',balance_minor:balance(a),reserved_minor:'0'},{id:b,number:'FR0000000000000000000000001',label:'Projet commun',currency:'EUR',status:'active',balance_minor:balance(b),reserved_minor:'0'},{id:c,number:'FR0000000000000000000000001',label:'Réserve en francs',currency:'CHF',status:'active',balance_minor:balance(c),reserved_minor:'0'}],
 transactions:tx.sort((a,b)=>b.created_at.localeCompare(a.created_at)),
 requests:[{id:'e0000000-0000-4000-8000-000000000090',kind:'deposit',account_id:a,amount_minor:'15000',currency:'EUR',status:'pending',data:{reference:'Petite caisse · EXEMPLE',method:'manual'},created_at:'2026-11-29T10:00:00Z'},{id:'e0000000-0000-4000-8000-000000000091',kind:'support',account_id:null,amount_minor:null,currency:null,status:'completed',data:{message:'Exemple fictif : comment télécharger mon relevé de gestion ?'},created_at:'2026-11-27T10:00:00Z'}],
 beneficiaries:[{id:'e0000000-0000-4000-8000-000000000080',name:'Atelier Exemple · FICTIF',number:'LV00DEMO0000000000002'}],
 notifications:[{id:'e0000000-0000-4000-8000-000000000070',title:'Votre demande est enregistrée',body:'Exemple fictif : une demande de dépôt de 150 EUR attend un contrôle. Aucun paiement exécuté.',read:false,created_at:'2026-11-29T10:00:00Z'},{id:'e0000000-0000-4000-8000-000000000071',title:'Une réponse vous attend',body:'Exemple fictif : retrouvez la réponse à votre question dans la messagerie.',read:true,created_at:'2026-11-28T10:00:00Z'}],
 messages:[{id:'e0000000-0000-4000-8000-000000000060',request_id:'e0000000-0000-4000-8000-000000000091',body:'Réponse fictive : ouvrez Historique & relevés, choisissez vos filtres puis téléchargez le PDF de gestion interne. Ce document n’est pas un relevé bancaire.',created_at:'2026-11-28T10:00:00Z'}]};
}
