import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {monthlyActivity,requestProgress} from '@/lib/workspace-overview';
import {cn} from '@/lib/utils';
test('synthèse SaaS : aucun pourcentage inventé pour un espace vide',()=>{
 assert.deepEqual(requestProgress([]),{completed:0,total:0,percent:0});
 assert.deepEqual(requestProgress(['completed','pending','rejected','cancelled','completed'].map(status=>({status}))),{completed:2,total:5,percent:40});
});
test('activité SaaS : six mois UTC, passage d’année et zéros préservés',()=>{
 const bars=monthlyActivity([{created_at:'2026-12-31T23:59:59Z'},{created_at:'2027-01-01T00:00:00Z'},{created_at:'2026-07-01T00:00:00Z'},{created_at:'2027-02-01T00:00:00Z'}],new Date('2027-01-30T12:00:00Z'));
 assert.deepEqual(bars.map(b=>b.key),['2026-08','2026-09','2026-10','2026-11','2026-12','2027-01']);
 assert.deepEqual(bars.map(b=>b.count),[0,0,0,0,1,1]);
});
test('composition UI : classes fusionnées et variantes locales surchargeables',()=>{
 assert.equal(cn('px-4 text-sm',{hidden:false},'px-6'),'text-sm px-6');
});
test('charte SaaS : Inter local, chrome opaque et navigation blanche',()=>{
 const css=readFileSync('app/workspace-design.css','utf8');
 assert.match(css,/--hf-font:Inter/);assert.doesNotMatch(css,/backdrop-filter:blur/);
 assert.match(css,/\.hf-workspace \.hf-sidebar \{ color:var\(--hf-ink\)/);
 assert.match(css,/\.hf-workspace \.hf-progress-ring>svg/);
 assert.match(css,/\.portal-page\.hf-login-page/);
 const admin=readFileSync('components/platform-admin/PlatformAdminWorkspace.tsx','utf8');
 assert.match(admin,/hf-treasury-card/);assert.doesNotMatch(admin,/bg-\[#22262E\]/);
 const search=readFileSync('components/workspace/WorkspaceSearch.tsx','utf8');
 for(const key of ['combobox','listbox','aria-activedescendant','ArrowDown','Escape','onBlur'])assert.ok(search.includes(key));
 assert.doesNotMatch(search,/fetch\(|localStorage|sessionStorage|console\./);
});
