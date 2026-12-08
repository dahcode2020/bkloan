import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { installationSql, migrationPlan, preflightSql, verificationSql } from '../scripts/database/bolt-kit.mjs';

const providerContract = `
create role anon;create role authenticated;create role service_role;
create schema auth;
create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,raw_user_meta_data jsonb default '{}');
create table auth.mfa_factors(id uuid primary key default gen_random_uuid(),user_id uuid,status text);
create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
`;

test('kit Bolt : sources canoniques, ordre 001 / 002–011 et transaction unique', () => {
  assert.equal(migrationPlan('admin').length, 1);
  const plan = migrationPlan('client');
  assert.equal(plan.length, 10);
  assert.match(plan[0].name, /^202611300002_/);
  assert.match(plan.at(-1)!.name, /^202611300011_/);
  for (const migration of plan) assert.match(migration.sha256, /^[a-f0-9]{64}$/);
  for (const target of ['admin', 'client']) {
    const sql = installationSql(target);
    assert.equal((sql.match(/^begin;$/gm) || []).length, 1);
    assert.equal((sql.match(/^commit;$/gm) || []).length, 1);
    assert.doesNotMatch(sql, /REPLACE_WITH_CONFIRMED_ADMIN_AUTH_UID|CHANGE_OWNER_EMAIL|replace-confirmed-client@example/);
    assert.match(sql, /pg_advisory_xact_lock/);
    assert.match(sql, /bolt_fresh_install_only/);
  }
  assert.throws(() => installationSql('unknown'));
  assert.match(readFileSync('.env.example', 'utf8'), /011/);
});

for (const target of ['admin', 'client']) {
  test(`kit Bolt ${target} : installation vierge, droits fermés, rejeu refusé`, async () => {
    const db = new PGlite();
    try {
      await db.exec(providerContract);
      await db.exec(installationSql(target));
      await db.exec(verificationSql(target));
      const schema = target === 'admin' ? 'group_private' : 'client_private';
      const applied = await db.query<{ n: number }>(`select count(*)::int n from ${schema}.installation_migrations`);
      assert.equal(applied.rows[0].n, target === 'admin' ? 1 : 10);
      assert.equal((await db.query('select * from auth.users')).rows.length, 0);
      if (target === 'client') {
        for (const table of ['profiles', 'accounts', 'staff', 'operations', 'ledger_entries']) {
          assert.equal((await db.query(`select * from client_private.${table}`)).rows.length, 0);
        }
        assert.equal((await db.query<{ initialized: boolean }>('select initialized from client_private.finance_settings')).rows[0].initialized, false);
        const definition = (await db.query<{ body: string }>("select pg_get_functiondef('public.client_kyc_prepare(uuid,jsonb)'::regprocedure) body")).rows[0].body;
        assert.match(definition, /proof_of_address/);
        assert.match(definition, /partnership_agreement/);
        assert.doesNotMatch(definition, /'acceptance'|'partner_contract'/);
        // Auth is simulated only for this test, never created by the installer.
        const subject = 'b0000000-0000-4000-8000-000000000001';
        await db.query("insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data) values($1,'bolt-test@example.test',now(),'{\"full_name\":\"Client recette\",\"country\":\"FR\",\"role\":\"owner\",\"status\":\"active\",\"kyc\":\"verified\"}')", [subject]);
        const profile = await db.query<{ status: string; kyc: string }>('select status,kyc from client_private.profiles where user_id=$1', [subject]);
        assert.deepEqual(profile.rows[0], { status: 'pending', kyc: 'pending' });
        assert.equal((await db.query('select * from client_private.accounts where user_id=$1', [subject])).rows.length, 4);
        assert.equal((await db.query('select * from client_private.staff')).rows.length, 0);
        assert.equal((await db.query('select * from client_private.ledger_entries')).rows.length, 0);
      }
      await assert.rejects(db.exec(installationSql(target)), /bolt_fresh_install_only/);
      await db.exec('rollback');
      await db.exec(verificationSql(target));
    } finally { await db.close(); }
  });
}

test('kit Bolt : fournisseur incompatible refusé, aucune création Auth ou métier', async () => {
  const db = new PGlite();
  try {
    await assert.rejects(db.exec(installationSql('client')), /bolt_missing_provider_role/);
    await db.exec('rollback');
    assert.equal((await db.query("select oid from pg_namespace where nspname in ('client_private','group_private','auth')")).rows.length, 0);
    await db.exec(providerContract);
    await db.exec('drop table auth.mfa_factors');
    await assert.rejects(db.exec(preflightSql('client')), /bolt_missing_auth_or_mfa_contract/);
  } finally { await db.close(); }
});

test('kit Bolt : échec après les migrations annule toute installation', async () => {
  const db = new PGlite();
  try {
    await db.exec(providerContract);
    const broken = installationSql('client').replace(/commit;\s*$/, "select 1/0;\ncommit;\n");
    await assert.rejects(db.exec(broken), /division by zero/);
    await db.exec('rollback');
    assert.equal((await db.query("select oid from pg_namespace where nspname='client_private'")).rows.length, 0);
    assert.equal((await db.query("select oid from pg_proc where proname='client_portal_capabilities'")).rows.length, 0);
    await db.exec(installationSql('client'));
    await db.exec('grant select on client_private.profiles to anon');
    await assert.rejects(db.exec(verificationSql('client')), /bolt_direct_table_privilege/);
  } finally { await db.close(); }
});

test('diagnostic configuration Bolt : hors ligne, isolation et absence de fuite de clés', async () => {
  const { checkDatabaseConfig } = await import('../scripts/database/check-config.mjs');
  const env = {
    ADMIN_SUPABASE_URL: 'https://admin.example.test', CLIENT_SUPABASE_URL: 'https://client.example.test',
    ADMIN_SITE_URL: 'https://site.example.test', CLIENT_SITE_URL: 'https://site.example.test',
    ADMIN_ALLOWED_EMAILS: 'owner@example.test',
    ADMIN_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_admin_placeholder',
    CLIENT_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_client_placeholder',
    CLIENT_PORTAL_SERVER_KEY: 'sb_secret_server_placeholder',
    CLIENT_PORTAL_ENABLED: 'true', ADMIN_CLIENT_BRIDGE_ENABLED: 'true',
  };
  const result = checkDatabaseConfig(env);
  assert.equal(result.readyForRemoteVerification, true);
  assert.equal(result.remoteVerified, false);
  assert.equal(checkDatabaseConfig({}).readyForRemoteVerification, false);
  assert.equal(checkDatabaseConfig({ ...env, CLIENT_SUPABASE_URL: env.ADMIN_SUPABASE_URL + '/' }).readyForRemoteVerification, false);
  assert.equal(checkDatabaseConfig({ ...env, NEXT_PUBLIC_LEAK: env.CLIENT_PORTAL_SERVER_KEY }).readyForRemoteVerification, false);
  assert.equal(checkDatabaseConfig({ ...env, CLIENT_SUPABASE_PUBLISHABLE_KEY: env.CLIENT_PORTAL_SERVER_KEY }).readyForRemoteVerification, false);
  const report = JSON.stringify(result);
  for (const value of Object.values(env).filter(value => value.includes('placeholder') || value.includes('example.test'))) assert.ok(!report.includes(value));
});
