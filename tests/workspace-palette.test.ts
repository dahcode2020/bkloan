import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const css=readFileSync('app/workspace-design.css','utf8');
function token(name:string){const result=css.match(new RegExp(`${name}:(#[a-f0-9]{6})[;}]`));assert.ok(result,`Missing color token ${name}`);return result[1];}
function luminance(hex:string){return [.2126,.7152,.0722].reduce((sum,weight,index)=>{const channel=parseInt(hex.slice(1+index*2,3+index*2),16)/255;return sum+weight*(channel<=.04045?channel/12.92:((channel+.055)/1.055)**2.4);},0);}
function contrast(a:string,b:string){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
test('palette : orange exact de la référence, canvas et encre communs aux espaces',()=>{
 assert.equal(token('--hf-brand'),'#fd640f');assert.equal(token('--hf-ink'),'#1b1a1b');assert.equal(token('--hf-canvas'),'#f5f6fa');
 assert.match(css,/\.hf-workspace,\.hf-auth,\.portal-auth,\.hf-login-page\s*\{/);
 assert.match(css,/--cp-orange:var\(--hf-brand\)/);
});
test('palette : contraste AA pour textes et focus de la famille orange',()=>{
 for(const background of ['--hf-brand','--hf-brand-hover','--hf-brand-light','--hf-surface-muted'])assert.ok(contrast(token('--hf-ink'),token(background))>=4.5,background);
 for(const background of ['#ffffff',token('--hf-surface-muted'),token('--hf-canvas')])assert.ok(contrast(token('--hf-brand-ink'),background)>=4.5);
 assert.ok(contrast(token('--hf-secondary'),'#ffffff')>=4.5);
 assert.match(css,/outline:3px solid var\(--hf-brand-ink\)/);
 assert.match(css,/\.hf-login-page \.hf-login-welcome \.portal-line-mask \{ color:var\(--hf-ink\)/);
});
test('palette : boutons principaux explicites, CTA de bannière secondaire et alertes conservées',()=>{
 const button=readFileSync('components/ui/button.tsx','utf8');assert.match(button,/default:'bg-\[var\(--hf-brand,#FD640F\)\] text-\[#1B1A1B\]/);
 assert.match(readFileSync('components/workspace/SaasHero.tsx','utf8'),/<Button asChild variant="outline">/);
 for(const file of ['components/platform-admin/PlatformForm.tsx','components/group-finance/GroupForm.tsx','components/admin/AdminAuthForm.tsx','components/admin/AdminMfa.tsx'])assert.ok(readFileSync(file,'utf8').includes('hf-primary-action'));
 assert.doesNotMatch(css,/\.(?:bg-red-50|bg-green-50|wt-red-notice)\s*\{/);
 assert.match(readFileSync('app/espace-client/client-workspace.css','utf8'),/\.wt-red-notice \{ border:1px solid #fecaca/);
});

test('palette : les surfaces pêche sont remplacées par un gris neutre sans changer l’orange',()=>{
 assert.equal(token('--hf-surface-muted'),'#eef0f3');
 assert.equal(token('--hf-muted-border'),'#dde0e5');
 assert.doesNotMatch(css,/#fff0e6|#ffd6bf|--hf-brand-soft|--hf-brand-border/i);
 for(const selector of ['.hf-auth-icon','.cp-demo-banner','.hf-ring-center','.hf-contact-row>span'])assert.ok(css.includes(selector));
 assert.match(css,/\.bg-orange-50 \{ background-color:var\(--hf-surface-muted\)/);
});
