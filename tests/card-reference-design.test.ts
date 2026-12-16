import test from 'node:test';
import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToStaticMarkup} from './helpers/render';
import {readFileSync} from 'node:fs';
import CardReference from '@/components/client-portal/CardReference';
import type {CardRecord} from '@/lib/communications/model';
const card:CardRecord={id:'reference',user_id:'client',cardholder:'Camille Exemple',issuer:'Émetteur Exemple · DÉMONSTRATION',mode:'internal_record',last4:'4242',expiry_month:'12',expiry_year:'2029',currency:'EUR',status:'recorded',created_at:'2026-11-30T12:00:00Z'};
test('référence carte : nouvelle présentation, quatre chiffres seulement et nature interne explicite',()=>{
 const html=renderToStaticMarkup(createElement(CardReference,{card}));
 for(const value of ['hf-reference-card','4242','Camille Exemple','Émetteur Exemple','12/2029','EUR','FICHE INTERNE · SANS ÉMISSION','RÉFÉRENCE DÉCLARÉE','Fiche enregistrée','Référence carte masquée'])assert.ok(html.includes(value),value);
 assert.doesNotMatch(html,/<button|<input|<img|Visa|Mastercard|\bCVV\b|\bPIN\b|\d{12,}/i);
 assert.doesNotMatch(html,/cp-card-placeholder/);
});
test('référence carte : les trois états restent ceux de la fiche, pas ceux d’un moyen de paiement',()=>{
 for(const [status,label] of [['recorded','Fiche enregistrée'],['suspended','Fiche suspendue'],['archived','Fiche archivée']] as const){
  const html=renderToStaticMarkup(createElement(CardReference,{card:{...card,status,mode:'existing_reference'}}));
  assert.ok(html.includes(label));assert.ok(html.includes(`is-${status}`));assert.ok(html.includes('SANS ÉMISSION'));
 }
});
test('référence carte : noms longs échappés et CSS adaptatif sans dégradé',()=>{
 const html=renderToStaticMarkup(createElement(CardReference,{card:{...card,issuer:'<script>alert("issuer")</script>',cardholder:'<b>Titulaire</b>'}}));
 assert.ok(html.includes('&lt;script&gt;'));assert.doesNotMatch(html,/<script>|<b>Titulaire/);
 const css=readFileSync('app/workspace-design.css','utf8');assert.match(css,/\.hf-reference-card \{[^}]*background:#1b1a1b/);
 assert.match(css,/\.hf-card-issuer strong \{[^}]*overflow-wrap:anywhere/);assert.match(css,/\.hf-card-record \{[^}]*max-width:440px/);
 assert.doesNotMatch(css,/\.hf-reference-card[^}]*linear-gradient/);
});
test('boutons désactivés : fond neutre opaque y compris sous un fieldset disabled',()=>{
 const css=readFileSync('app/workspace-design.css','utf8');
 assert.match(css,/form fieldset:disabled \{ opacity:1; \}/);
 assert.match(css,/button:disabled:hover \{ background:var\(--hf-surface-muted\);color:var\(--hf-secondary\);[^}]*opacity:1/);
 // Only presentation changed: demo, configuration, and pending still gate submission.
 const form=readFileSync('components/client-portal/PortalForm.tsx','utf8');
 assert.match(form,/fieldset disabled=\{!hydrated\|\|!enabled\|\|demo\|\|pending\}/);
 assert.match(readFileSync('components/client-portal/ClientWorkspace.tsx','utf8'),/<ClientCardPreview key=\{c.id\} card=\{c\}\/>/);
});
