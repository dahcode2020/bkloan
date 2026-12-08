import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { KYC_DOCUMENTS, isLegacyKycCase, kycDocumentLabel } from '../lib/client-verification/model';

const oldKinds = ['identity', 'acceptance', 'partner_contract'];
const newKinds = ['identity', 'proof_of_address', 'partnership_agreement'];
const files = (kinds: string[]) => kinds.map((kind, i) => ({ kind, name: `${kind}.pdf`, sha256: String(i + 1).repeat(64), mime: 'application/pdf', size: '100' }));

test('nouveaux libellés et historique KYC non réinterprété', () => {
  assert.deepEqual(KYC_DOCUMENTS.map(([kind]) => kind), newKinds);
  assert.equal(kycDocumentLabel('proof_of_address'), 'Justificatif de domicile');
  assert.equal(kycDocumentLabel('partnership_agreement'), 'Contrat de partenariat');
  assert.match(kycDocumentLabel('acceptance'), /Lettre d’acceptation de crédit/);
  assert.match(kycDocumentLabel('partner_contract'), /Contrat de prêt/);
  assert.equal(isLegacyKycCase(files(oldKinds)), true);
  assert.equal(isLegacyKycCase(files(newKinds)), false);
  for (const path of ['components/client-portal/KycPanel.tsx', 'components/platform-admin/KycReview.tsx']) assert.match(readFileSync(path, 'utf8'), /kycDocumentLabel\(f.kind\)/);
  assert.match(readFileSync('components/client-portal/KycPanel.tsx', 'utf8'), /legacyRetry/);
  assert.match(readFileSync('lib/client-verification/actions.ts', 'utf8'), /justificatif de domicile, contrat de partenariat/);
});

test('migration 011 : nouvelles pièces, anciens dossiers inchangés et isolation conservée', async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon;create role authenticated;create role service_role;create schema auth;create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,raw_user_meta_data jsonb default '{}');create table auth.mfa_factors(id uuid primary key default gen_random_uuid(),user_id uuid,status text);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;`);
    for (const file of ['002_client_portal','003_integrated_ledger','004_services_notifications','005_external_withdrawals','006_client_verification','007_withdrawal_tracking','008_private_withdrawal_steps','009_withdrawal_management','010_random_internal_references']) await db.exec(readFileSync(`supabase/client-migrations/202611300${file}.sql`, 'utf8'));
    const a = 'b0000000-0000-4000-8000-000000000001', b = 'b0000000-0000-4000-8000-000000000002';
    for (const id of [a,b]) await db.query('insert into auth.users(id,email,email_confirmed_at) values($1,$2,now())',[id,`${id}@example.test`]);
    async function as(user:string, aal='aal2') { await db.exec('reset role'); await db.query("select set_config('request.jwt.claim.sub',$1,false),set_config('request.jwt.claims',$2,false)",[user,JSON.stringify({sub:user,aal})]); await db.exec('set role authenticated'); }
    const oldId = crypto.randomUUID();
    await as(a);
    const old = (await db.query<{r:any}>('select public.client_kyc_prepare($1,$2::jsonb) r',[oldId, JSON.stringify(files(oldKinds))])).rows[0].r;
    assert.equal(old.allowed, true);
    await db.exec('reset role');
    await db.exec(readFileSync('supabase/client-migrations/202611300011_kyc_document_types.sql','utf8'));
    const persisted = (await db.query<{files:any,status:string}>('select files,status from client_private.kyc_cases where id=$1',[oldId])).rows[0];
    assert.deepEqual(persisted.files, files(oldKinds));
    assert.equal(persisted.status, 'processing');
    await as(a);
    await assert.rejects(db.query('select public.client_kyc_prepare($1,$2::jsonb)',[oldId,JSON.stringify(files(oldKinds))]), /portal_kyc_documents/);
    await as(b, 'aal1');
    await assert.rejects(db.query('select public.client_kyc_prepare($1,$2::jsonb)',[crypto.randomUUID(),JSON.stringify(files(newKinds))]), /portal_mfa_required/);
    await as(b);
    const newId = crypto.randomUUID();
    const fresh = (await db.query<{r:any}>('select public.client_kyc_prepare($1,$2::jsonb) r',[newId,JSON.stringify(files(newKinds))])).rows[0].r;
    assert.equal(fresh.allowed,true);
    await assert.rejects(db.query('select public.client_kyc_prepare($1,$2::jsonb)',[oldId,JSON.stringify(files(newKinds))]), /portal_access_denied/);
    await assert.rejects(db.query('select public.client_kyc_finish($1,$2,$3,$4)',[newId,fresh.lease,'accepted','id']), /permission denied/);
  } finally { await db.close(); }
});
