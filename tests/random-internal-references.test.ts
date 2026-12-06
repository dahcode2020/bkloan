import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import {PGlite} from '@electric-sql/pglite';
import {INTERNAL_REFERENCE} from '@/lib/platform-admin/model';import {validExternalIban} from '@/lib/withdrawals/model';import {clientDemoSnapshot} from '@/lib/client-portal/demo';import {platformDemoSnapshot} from '@/lib/platform-admin/demo';
const migration=readFileSync('supabase/client-migrations/202611300010_random_internal_references.sql','utf8');
const A='b0000000-0000-4000-8000-000000000001',B='b0000000-0000-4000-8000-000000000002',OWNER='a0000000-0000-4000-8000-000000000001';
function check(ref:string){assert.ok(INTERNAL_REFERENCE.test(ref),ref);assert.equal(ref.slice(2,4),'00');assert.doesNotMatch(ref.slice(4),/00|^0/);assert.equal(validExternalIban(ref),false);}
test('références : démonstrations cohérentes sans remplissage par zéros',()=>{
 const client=clientDemoSnapshot(),admin=platformDemoSnapshot('owner');check(client.profile.identifier!);check(admin.staff_identifier);check(admin.clients[1].identifier);
 assert.ok(client.accounts.every(a=>a.number===client.profile.identifier));assert.ok(admin.accounts.every(a=>a.number===admin.clients[0].identifier));assert.equal(client.beneficiaries[0].number,admin.clients[1].identifier);
 assert.deepEqual(clientDemoSnapshot(),client);
});
test('migration 010 : renouvellement atomique, historique préservé, génération réservée et permissions fermées',async t=>{
 const db=new PGlite();try{
 await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,raw_user_meta_data jsonb default '{}');create table auth.mfa_factors(id uuid primary key default gen_random_uuid(),user_id uuid,status text);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;`);
 for(const file of ['202611300002_client_portal.sql','202611300003_integrated_ledger.sql','202611300004_services_notifications.sql','202611300005_external_withdrawals.sql','202611300006_client_verification.sql','202611300007_withdrawal_tracking.sql','202611300008_private_withdrawal_steps.sql','202611300009_withdrawal_management.sql'])await db.exec(readFileSync('supabase/client-migrations/'+file,'utf8'));
 await db.query("insert into client_private.staff(admin_subject,role) values($1,'owner')",[OWNER]);
 for(const[id,country]of[[A,'FR'],[B,'LV']])await db.query("insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) values($1,$2,now(),$3)",[id,id+'@example.test',JSON.stringify({full_name:'Client de recette',country})]);
 const old=(await db.query<{user_id:string;identifier:string}>('select user_id,identifier from client_private.profiles order by user_id')).rows;
 const oldStaff=(await db.query<{identifier:string}>('select identifier from client_private.staff')).rows[0].identifier;
 await db.query('update client_private.finance_settings set treasury_identifier=$1,initialized=true',[oldStaff]);
 await db.query("insert into client_private.beneficiaries(user_id,name,number) values($1,'Bénéficiaire test',$2)",[A,old[1].identifier]);
 const account=(await db.query<{id:string}>('select id from client_private.accounts where user_id=$1 and currency=\'EUR\'',[A])).rows[0].id;
 await db.query("select client_private.post('external_credit','external',null,'client',$1,50000,'EUR','Ancienne référence conservée','Recette de migration',null,$2)",[account,OWNER]);
 const frozen=async()=>{const out:Record<string,unknown>={};for(const table of ['operations','ledger_entries','transactions','requests','commands','admin_commands','notifications'])out[table]=(await db.query(`select * from client_private.${table} order by 1`)).rows;return out;};
 const before=await frozen();await db.exec(migration);
 await t.test('liens profil/poches/bénéficiaires/trésorerie mis à jour sans toucher aux soldes',async()=>{
  const profiles=(await db.query<{user_id:string;identifier:string}>('select user_id,identifier from client_private.profiles order by user_id')).rows;
  for(let i=0;i<profiles.length;i++){check(profiles[i].identifier);assert.notEqual(profiles[i].identifier,old[i].identifier);assert.equal((await db.query('select id from client_private.accounts where user_id=$1 and number<>$2',[profiles[i].user_id,profiles[i].identifier])).rows.length,0);}
  assert.equal((await db.query<{number:string}>('select number from client_private.beneficiaries')).rows[0].number,profiles[1].identifier);
  const staff=(await db.query<{identifier:string}>('select identifier from client_private.staff')).rows[0].identifier;check(staff);assert.notEqual(staff,oldStaff);
  assert.equal((await db.query<{treasury_identifier:string}>('select treasury_identifier from client_private.finance_settings')).rows[0].treasury_identifier,staff);
  assert.equal((await db.query<{balance:string}>('select client_private.balance($1)::text balance',[account])).rows[0].balance,'50000');assert.deepEqual(await frozen(),before);
  assert.equal((await db.query('select * from client_private.reference_rotations')).rows.length,3);
 });
 await t.test('sept formats, mille références distinctes, tirage numérique et clé 00 non bancaire',async()=>{
  const seen=new Set<string>();for(const[country,len]of[['LV',21],['FR',27],['ES',24],['DE',22],['IT',27],['BE',16],['CH',21]] as const){
   const refs=await db.query<{ref:string}>('select client_private.new_reference($1) ref from generate_series(1,150)',[country]);
   for(const{ref}of refs.rows){check(ref);assert.equal(ref.length,len);assert.equal(seen.has(ref),false);seen.add(ref);assert.match(ref.slice(country==='LV'?8:country==='IT'?5:4),/^[1-9][0-9]+$/);}
  }
  assert.equal(seen.size,1050);assert.equal((await db.query<{ref:null}>("select client_private.new_reference('XX') ref")).rows[0].ref,null);
 });
 await t.test('réexécution stable, correspondance immuable et accès privés interdits',async()=>{
  const current=(await db.query('select * from client_private.reference_rotations order by old_reference')).rows;await db.exec(migration);assert.deepEqual((await db.query('select * from client_private.reference_rotations order by old_reference')).rows,current);
  await assert.rejects(db.exec('delete from client_private.reference_rotations'),/portal_immutable/);
  for(const role of ['anon','authenticated','service_role']){await db.exec('set role '+role);await assert.rejects(db.exec('select * from client_private.reference_rotations'),/permission denied/);await assert.rejects(db.exec("select client_private.new_reference('CH')"),/permission denied/);await db.exec('reset role');}
 });
 await t.test('transfert après rotation : bénéficiaire actualisé, ancienne destination refusée',async()=>{
  await db.exec("update client_private.profiles set status='active',kyc='verified'");
  const destination=(await db.query<{identifier:string}>('select identifier from client_private.profiles where user_id=$1',[B])).rows[0].identifier;
  await db.query("select set_config('request.jwt.claim.sub',$1,false),set_config('request.jwt.claims',$2,false)",[A,JSON.stringify({sub:A,aal:'aal2'})]);await db.exec('set role authenticated');
  const transfer=async(dest:string)=>db.query('select public.client_portal_command($1,$2::jsonb,$3)', ['transfer',JSON.stringify({account_id:account,amount_minor:'100',destination:dest,reference:'Recette après renouvellement'}),crypto.randomUUID()]);
  await assert.rejects(transfer(old[1].identifier),/portal_account_invalid/);await transfer(destination);await db.exec('reset role');
  assert.equal((await db.query<{balance:string}>('select client_private.balance($1)::text balance',[account])).rows[0].balance,'49900');
 });
 await t.test('inscription ultérieure : nouvelle référence et statut toujours en attente',async()=>{
  const id='b0000000-0000-4000-8000-000000000003';await db.query("insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) values($1,'nouveau@example.test',now(),'{\"full_name\":\"Nouveau test\",\"country\":\"CH\"}')",[id]);
  const profile=(await db.query<{identifier:string;status:string;kyc:string}>('select identifier,status,kyc from client_private.profiles where user_id=$1',[id])).rows[0];check(profile.identifier);assert.equal(profile.status,'pending');assert.equal(profile.kyc,'pending');assert.equal((await db.query('select * from client_private.accounts where user_id=$1 and number<>$2',[id,profile.identifier])).rows.length,0);
 });
 }finally{await db.close();}
});
