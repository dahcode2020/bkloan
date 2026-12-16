import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { resolveDatabaseEnvironment, isDemoEmail, OFFICIAL_ADMIN_EMAIL } from '../lib/database/environment.mjs';
import { checkDatabaseConfig } from '../scripts/database/check-config.mjs';
import { probeBoltConnection } from '../scripts/database/probe-bolt.mjs';

const env = {
  BOLT_ADMIN_API_URL:'https://admin.example.test', BOLT_ADMIN_PUBLISHABLE_KEY:'sb_publishable_admin_fixture',
  BOLT_CLIENT_API_URL:'https://client.example.test', BOLT_CLIENT_PUBLISHABLE_KEY:'sb_publishable_client_fixture',
  BOLT_CLIENT_SERVER_KEY:'sb_secret_private_fixture', ADMIN_SITE_URL:'https://site.example.test', CLIENT_SITE_URL:'https://site.example.test',
  ADMIN_ALLOWED_EMAILS:OFFICIAL_ADMIN_EMAIL, CLIENT_PORTAL_ENABLED:'true', ADMIN_CLIENT_BRIDGE_ENABLED:'true',
};

test('Bolt : alias explicites, compatibilité historique et conflits fermés', () => {
  assert.equal(checkDatabaseConfig(env).readyForRemoteVerification,true);
  assert.equal(resolveDatabaseEnvironment({...env,ADMIN_SUPABASE_URL:env.BOLT_ADMIN_API_URL+'/'}).conflicts.length,0);
  for (const [name,value] of Object.entries({ADMIN_SUPABASE_URL:'https://other.example.test',CLIENT_SUPABASE_URL:'https://other.example.test',ADMIN_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_other_fixture',CLIENT_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_other_fixture',CLIENT_PORTAL_SERVER_KEY:'sb_secret_other_fixture'})) {
    assert.equal(checkDatabaseConfig({...env,[name]:value}).readyForRemoteVerification,false);
  }
  assert.equal(checkDatabaseConfig({...env,BOLT_CLIENT_API_URL:env.BOLT_ADMIN_API_URL+'/'}).readyForRemoteVerification,false);
  assert.equal(checkDatabaseConfig({...env,BOLT_CLIENT_API_URL:'postgresql://private.example.test/db'}).readyForRemoteVerification,false);
});

test('Bolt : adresse officielle obligatoire, identités de démonstration exclues', () => {
  for (const email of ['client@example.test','owner@example.com','client@exemple.fr','client@sub.invalid']) assert.equal(isDemoEmail(email),true);
  assert.equal(isDemoEmail(OFFICIAL_ADMIN_EMAIL),false);
  assert.equal(checkDatabaseConfig({...env,ADMIN_ALLOWED_EMAILS:'owner@example.test'}).readyForRemoteVerification,false);
  assert.equal(checkDatabaseConfig({...env,ADMIN_ALLOWED_EMAILS:OFFICIAL_ADMIN_EMAIL+',owner@example.test'}).readyForRemoteVerification,false);
});

test('Bolt : configuration Next ADMIN/CLIENT utilise les alias sans contourner les contrôles', async () => {
  const code = `
    const admin=await import('./lib/admin/auth-config.ts');const {getAdminAuthConfig}=admin.default||admin;
    const client=await import('./lib/client/auth-config.ts');const {getClientAuthConfig}=client.default||client;
    for(const name of Object.keys(process.env)) if(/^(ADMIN_|CLIENT_|BOLT_)/.test(name)) delete process.env[name];
    Object.assign(process.env,${JSON.stringify(env)});
    const valid=[!!getAdminAuthConfig(),!!getClientAuthConfig()];
    process.env.CLIENT_PORTAL_SERVER_KEY='sb_secret_conflicting_fixture';
    const conflicts=[getAdminAuthConfig(),getClientAuthConfig()];
    delete process.env.CLIENT_PORTAL_SERVER_KEY;
    process.env.ADMIN_ALLOWED_EMAILS='owner@example.test';
    const demo=getAdminAuthConfig();
    process.env.ADMIN_ALLOWED_EMAILS=${JSON.stringify(OFFICIAL_ADMIN_EMAIL)};
    process.env.BOLT_CLIENT_API_URL=process.env.BOLT_ADMIN_API_URL;
    console.log(JSON.stringify({valid,conflicts,demo,shared:getClientAuthConfig()}));
  `;
  const {stdout}=await promisify(execFile)(process.execPath,['--conditions=react-server','--import','tsx','--input-type=module','-e',code]);
  assert.deepEqual(JSON.parse(stdout),{valid:[true,true],conflicts:[null,null],demo:null,shared:null});
});

const fetcher = (async (input: URL, init: RequestInit) => {
  assert.equal(init.method,'GET'); assert.equal(init.redirect,'error');
  assert.equal(init.body,undefined);
  if(input.pathname==='/auth/v1/settings') return new Response(JSON.stringify({disable_signup:input.hostname.startsWith('admin.'),external:{email:true},mailer_autoconfirm:false}));
  assert.equal(input.pathname,'/rest/v1/');
  assert.equal((init.headers as Record<string,string>).Accept,'application/openapi+json');
  return new Response(JSON.stringify({swagger:'2.0',paths:{'/rpc/client_admin_snapshot':{},'/rpc/client_admin_command':{}}}));
}) as typeof fetch;

test('Bolt : probe lecture seule, exécutable avant activation, sans certification trompeuse ni fuite', async () => {
  const report=await probeBoltConnection({...env,CLIENT_PORTAL_ENABLED:'false',ADMIN_CLIENT_BRIDGE_ENABLED:'false'},fetcher);
  assert.equal(report.apiChecksPassed,true); assert.equal(report.remoteDatabaseCertified,false); assert.equal(report.writesPerformed,false);
  for(const value of Object.values(env).filter(value=>value.includes('fixture')||value.includes('https:')||value.includes('@'))) assert.ok(!JSON.stringify(report).includes(value));
});

test('Bolt : aucune requête sans configuration cohérente et aucune erreur réseau exposée', async () => {
  let calls=0;
  const never=(async()=>{calls++;throw new Error('private_key_or_body');}) as typeof fetch;
  assert.equal((await probeBoltConnection({},never)).apiChecksPassed,false); assert.equal(calls,0);
  const failed=await probeBoltConnection(env,never);
  assert.equal(failed.apiChecksPassed,false); assert.doesNotMatch(JSON.stringify(failed),/private_key_or_body/);
  assert.equal(failed.checks.filter(check=>check.status==='unavailable').length,3);
});

test('Bolt : signup admin public, auto-confirmation et description RPC absente refusés', async () => {
  for(const data of [{disable_signup:false,mailer_autoconfirm:false,external:{email:true}},{disable_signup:true,mailer_autoconfirm:true,external:{email:true}},{}]) {
    const report=await probeBoltConnection(env,(async()=>new Response(JSON.stringify(data))) as typeof fetch);
    assert.equal(report.apiChecksPassed,false);
  }
});

test('visites publiques : plus d’adresses de démonstration ni de mot de passe public', () => {
  for (const path of ['lib/demo-admin/data.ts','lib/platform-admin/demo.ts','components/client-portal/ClientDemo.tsx','components/demo-admin/DemoAdminView.tsx','README.md','docs/group-finance.md','supabase/client-bootstrap.example.sql']) {
    assert.doesNotMatch(readFileSync(path,'utf8'),/[\w.+-]+@(?:[\w.-]+\.(?:test|invalid)|example\.(?:com|fr)|exemple\.fr)|Demo-Helvetia-2026/);
  }
  const template=readFileSync('.env.example','utf8');
  assert.match(template,/ADMIN_ALLOWED_EMAILS=contact@helvetiaflow.com/);
  assert.doesNotMatch(readFileSync('components/demo-admin/DemoAccess.tsx','utf8'),/password|fetch\(|localStorage|sessionStorage/);
});
