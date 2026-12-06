import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
test('apple-design installé et styles limités aux espaces privés et à leur connexion',()=>{
 const skill=readFileSync('.agents/skills/apple-design/SKILL.md','utf8');assert.match(skill,/name: apple-design/);
 const alternate=readFileSync('agent/skills/apple-design/SKILL.md','utf8');
 assert.equal(skill.slice(skill.indexOf('# Apple Design')),alternate.slice(alternate.indexOf('# Apple Design')));
 assert.equal(JSON.parse(readFileSync('skills-lock.json','utf8')).skills['apple-design'].source,'emilkowalski/skills');
 const css=readFileSync('app/workspace-design.css','utf8');assert.doesNotMatch(css,/:root\s*\{|^body\s*\{/m);
 for(const signal of ['prefers-reduced-motion','prefers-reduced-transparency','prefers-contrast'])assert.ok(css.includes(signal));
 assert.match(css,/focus-visible/);assert.match(css,/min-height:46px/);assert.match(css,/font-variant-numeric:tabular-nums/);
 assert.match(css,/--cp-orange:var\(--hf-brand\)/);assert.match(css,/\.hf-workspace/);
});
test('mouvement vertical sans masquer le contenu serveur ni bloquer les actions',()=>{
 const main=readFileSync('components/workspace/WorkspaceMain.tsx','utf8');assert.match(main,/bounce:0/);assert.match(main,/y:\[6,0\]/);assert.match(main,/animation.stop\(\)/);assert.match(main,/preference.addEventListener/);
 assert.doesNotMatch(main,/initial=|pointerEvents|setTimeout|fetch\(/);
 const workspace=readFileSync('components/client-portal/ClientWorkspace.tsx','utf8');assert.match(workspace,/id="client-content"/);assert.match(workspace,/hf-skip-link/);
 const table=readFileSync('components/group-finance/GroupTable.tsx','utf8');assert.match(table,/tabIndex=\{0\}/);assert.match(table,/role="region"/);
});
