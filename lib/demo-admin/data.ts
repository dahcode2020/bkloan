import type { GroupSnapshot } from '@/lib/group-finance/model';

/** PUBLIC, SYNTHETIC display data. Never imported by a production DAL or migration. */
export const DEMO_PASSWORD = 'Demo-Helvetia-2026!';
export const DEMO_USERS = [
  { email:'admin.demo@helvetiaflow.test', role:'owner' as const, id:'d0000000-0000-4000-8000-000000000001', label:'Administrateur de démonstration' },
  { email:'validateur.demo@helvetiaflow.test', role:'reviewer' as const, id:'d0000000-0000-4000-8000-000000000002', label:'Validateur de démonstration' },
];
const space='d0000000-0000-4000-8000-000000000010';
const person='d0000000-0000-4000-8000-000000000020', company='d0000000-0000-4000-8000-000000000021', blocked='d0000000-0000-4000-8000-000000000022';
const accountA='d0000000-0000-4000-8000-000000000030',accountB='d0000000-0000-4000-8000-000000000031',accountC='d0000000-0000-4000-8000-000000000032';
const date='2026-11-20T10:00:00Z';
export function demoSnapshot(role: 'owner' | 'reviewer'): GroupSnapshot {
  return {
    workspace:{id:space,label:'DÉMONSTRATION · données entièrement de démonstration',mode:'sandbox'},role,
    metrics:{clients:3,active_accounts:2,restricted_accounts:1,posted_operations:3,pending_operations:1},
    balances:[{currency:'EUR',amount_minor:'2000000'},{currency:'CHF',amount_minor:'0'}],
    clients:[
      {id:person,kind:'person',name:'Camille Exemple · EXEMPLE',email:'camille@example.test',status:'active',kyc:'verified',created_at:date},
      {id:company,kind:'business',name:'Atelier Démonstration · EXEMPLE',email:'atelier@example.test',status:'active',kyc:'verified',created_at:date},
      {id:blocked,kind:'person',name:'Profil Bloqué · EXEMPLE',email:'bloque@example.test',status:'blocked',kyc:'rejected',created_at:date},
    ],
    accounts:[
      {id:accountA,client_id:person,client_name:'Camille Exemple · EXEMPLE',number:'TEST-DEMO-CAMILLE-001',kind:'current',currency:'EUR',region:'FR',status:'active',balance_minor:'1250000'},
      {id:accountB,client_id:company,client_name:'Atelier Démonstration · EXEMPLE',number:'TEST-DEMO-ATELIER-002',kind:'business',currency:'EUR',region:'DE',status:'active',balance_minor:'750000'},
      {id:accountC,client_id:blocked,client_name:'Profil Bloqué · EXEMPLE',number:'TEST-DEMO-BLOQUE-003',kind:'current',currency:'CHF',region:'LV',status:'blocked',balance_minor:'0'},
    ],
    operations:[
      {id:'d0000000-0000-4000-8000-000000000043',kind:'withdrawal',source_id:accountA,destination_id:null,amount_minor_text:'10000',currency:'EUR',reference:'DEMO-SORTIE-EN-ATTENTE',status:'pending',created_by:DEMO_USERS[0].id,reviewed_by:null,created_at:'2026-11-23T11:00:00Z'},
      {id:'d0000000-0000-4000-8000-000000000042',kind:'transfer',source_id:accountA,destination_id:accountB,amount_minor_text:'250000',currency:'EUR',reference:'DEMO-TRANSFERT-003',status:'posted',created_by:DEMO_USERS[0].id,reviewed_by:DEMO_USERS[1].id,created_at:'2026-11-22T11:00:00Z'},
      {id:'d0000000-0000-4000-8000-000000000041',kind:'deposit',source_id:null,destination_id:accountB,amount_minor_text:'500000',currency:'EUR',reference:'DEMO-ENTREE-002',status:'posted',created_by:DEMO_USERS[0].id,reviewed_by:DEMO_USERS[1].id,created_at:'2026-11-21T11:00:00Z'},
      {id:'d0000000-0000-4000-8000-000000000040',kind:'deposit',source_id:null,destination_id:accountA,amount_minor_text:'1500000',currency:'EUR',reference:'DEMO-ENTREE-001',status:'posted',created_by:DEMO_USERS[0].id,reviewed_by:DEMO_USERS[1].id,created_at:date},
    ],
    monthly:[{month:'2026-11',currency:'EUR',kind:'deposit',amount_minor:'2000000'},{month:'2026-11',currency:'EUR',kind:'transfer',amount_minor:'250000'}],
    audit:[{id:'d0000000-0000-4000-8000-000000000050',actor_id:DEMO_USERS[1].id,action:'operation_approve · EXEMPLE',entity_id:'d0000000-0000-4000-8000-000000000042',reason:'Scénario de démonstration : validation par une seconde personne.',created_at:date}],
    members:DEMO_USERS.map(user=>({user_id:user.id,role:user.role,active:true})),
    notices:[{id:'d0000000-0000-4000-8000-000000000060',title:'Exemple de notification · EXEMPLE',body:'Brouillon de démonstration. Aucun message n’a été envoyé et aucun destinataire réel n’est utilisé.',created_at:date}],
  };
}
