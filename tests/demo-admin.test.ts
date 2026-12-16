import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { DEMO_USERS, demoSnapshot } from '../lib/demo-admin/data';

test('accès fictifs publics et données de démonstration comptablement cohérentes', () => {
  assert.equal(DEMO_USERS.length,2);
  assert.ok(DEMO_USERS.every(user=>!('email' in user)));
  assert.ok(demoSnapshot('owner').clients.every(client=>!client.email));
  const snapshot=demoSnapshot('owner');
  assert.equal(snapshot.workspace.mode,'sandbox');assert.match(snapshot.workspace.label,/DÉMONSTRATION/);
  assert.equal(snapshot.clients.length,snapshot.metrics.clients);
  assert.equal(snapshot.operations.filter(op=>op.status==='posted').length,snapshot.metrics.posted_operations);
  for(const account of snapshot.accounts){
    let balance=BigInt(0);
    for(const operation of snapshot.operations.filter(op=>op.status==='posted')){
      if(operation.source_id===account.id)balance-=BigInt(operation.amount_minor_text);
      if(operation.destination_id===account.id)balance+=BigInt(operation.amount_minor_text);
    }
    assert.equal(balance.toString(),account.balance_minor);
    assert.match(account.number,/^TEST-DEMO-/);
  }
  const copy=demoSnapshot('owner');copy.clients[0].name='changed';assert.notEqual(demoSnapshot('owner').clients[0].name,'changed');
});

test('visite isolée : aucune session réelle, aucun stockage navigateur, aucune mutation serveur de démo', () => {
  const view=readFileSync('components/demo-admin/DemoAdminView.tsx','utf8');
  assert.doesNotMatch(view, /type="(?:email|password)"|DEMO_PASSWORD|user.email/);
  const access=readFileSync('components/demo-admin/DemoAccess.tsx','utf8');
  assert.doesNotMatch(access,/localStorage|sessionStorage|fetch\(|cookies\(|supabase|createAdminAuthClient/);
  const form=readFileSync('components/group-finance/GroupForm.tsx','utf8');
  assert.match(form,/demo \? readOnlyDemo : mutateGroupFinance/);
  assert.match(form,/disabled=\{!enabled \|\| pending \|\| !!demo\}/);
  assert.match(readFileSync('components/demo-admin/DemoAdminView.tsx','utf8'),/basePath="\/demo-admin" demo/);
  assert.match(readFileSync('components/demo-admin/DemoAdminView.tsx','utf8'),/disabled=\{!ready\}/);
  assert.match(readFileSync('proxy.ts','utf8'),/adminConfig = adminPortal \? getAdminAuthConfig\(\) : null/);
  for(const path of ['lib/admin/auth.ts','lib/admin/actions.ts','lib/group-finance/data.ts','lib/group-finance/actions.ts','supabase/migrations/202611300001_group_finance.sql'])assert.doesNotMatch(readFileSync(path,'utf8'),/demo-admin|DEMO_PASSWORD|DEMO_USERS|demoSnapshot/);
});

test('aucune route admin réelle n’est substituée par un compte fictif', () => {
  assert.match(readFileSync('lib/admin/auth.ts','utf8'),/if \(!identity\) redirect\('\/admin\/connexion'\)/);
  assert.match(readFileSync('app/admin/(public)/connexion/page.tsx','utf8'),/href="\/demo-admin"/);
  assert.match(readFileSync('app/demo-admin/[[...section]]/page.tsx','utf8'),/notFound\(\)/);
  assert.match(readFileSync('app/demo-admin/layout.tsx','utf8'),/index:false,follow:false/);
});
