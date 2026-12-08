import test from 'node:test';import assert from 'node:assert/strict';import {createElement} from 'react';import {renderToStaticMarkup} from './helpers/render';import {readFileSync} from 'node:fs';
import PasswordField from '@/components/portal/PasswordField';
test('champ mot de passe : masqué par défaut, bouton natif non submit et association accessible',()=>{
 const html=renderToStaticMarkup(createElement(PasswordField,{label:'Mot de passe',name:'password',required:true,autoComplete:'current-password',maxLength:1024}));
 assert.match(html,/type="password"/);assert.match(html,/type="button"/);assert.match(html,/aria-label="Afficher le mot de passe"/);assert.match(html,/aria-pressed="false"/);assert.match(html,/aria-controls="[^"]+"/);assert.match(html,/<label for="[^"]+">Mot de passe<\/label>/);
 assert.match(html,/autoComplete="current-password"/);assert.match(html,/maxLength="1024"/);assert.doesNotMatch(html,/type="submit"|value="/);
});
test('champ mot de passe : configuration désactivée respectée et réutilisation client/admin',()=>{
 const html=renderToStaticMarkup(createElement(PasswordField,{label:'Mot de passe',disabled:true}));assert.equal((html.match(/disabled=""/g)||[]).length,2);
 for(const file of ['components/portal/ClientAuthForm.tsx','components/admin/AdminAuthForm.tsx']){const text=readFileSync(file,'utf8');assert.match(text,/<PasswordField/);assert.doesNotMatch(text,/showPassword|underline[^\n]*Afficher/);}
 assert.match(readFileSync('app/espace-client/reinitialisation/page.tsx','utf8'),/className="portal-auth/);
 const component=readFileSync('components/portal/PasswordField.tsx','utf8');assert.doesNotMatch(component,/fetch\(|localStorage|sessionStorage|console\./);
 const css=readFileSync('app/workspace-design.css','utf8');assert.match(css,/\.hf-password-control>input \{[^}]*padding-right:58px/);assert.match(css,/\.hf-password-toggle:focus-visible/);
});
