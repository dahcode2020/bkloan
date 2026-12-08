import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import test from 'node:test';
import LanguagePicker from '../components/i18n/LanguagePicker';
import { languages, messages, names, sectionKeys, translate } from '../lib/i18n/messages';
import { CLIENT_SECTIONS } from '../lib/client-portal/model';

test('les chaînes traduites possèdent quatre langues et la navigation couvre toutes les rubriques', () => {
  for (const [key, values] of Object.entries(messages)) {
    assert.equal(values.length,4,key);
    if (key !== 'partial') for (const value of values) assert.ok(value.trim(),key);
  }
  for (const [slug] of CLIENT_SECTIONS) assert.ok(sectionKeys[slug] && translate('en',sectionKeys[slug]),slug);
  assert.deepEqual(languages,['fr','en','de','es']);
  assert.equal(translate('de','security'),'Sicherheit');
});

test('sélecteur accessible avec français par défaut et préférence non sensible', () => {
  const html=renderToStaticMarkup(createElement(LanguagePicker));
  for (const code of languages) assert.ok(html.includes(names[code]));
  assert.match(html,/aria-label="Langue"/);
  const provider=readFileSync('components/i18n/LanguageProvider.tsx','utf8');
  assert.match(provider,/helvetiaflow-language/);
  assert.doesNotMatch(provider,/fetch\(|document\.cookie/);
  for (const path of ['components/home/HomePage.tsx','components/portal/PortalLanding.tsx','components/client-portal/ClientWorkspace.tsx']) {
    const source=readFileSync(path,'utf8');
    assert.match(source,/<LanguagePicker/);
    assert.match(source,/<LanguageNotice/);
  }
});

test('langue du navigateur : langues connues et repli anglais', async () => {
  const {browserLanguage}=await import('../lib/i18n/browser-language');
  for (const [tag,expected] of [['fr-CH','fr'],['en-US','en'],['de-CH','de'],['es-MX','es'],['it-IT','en'],['','en']] as const) assert.equal(browserLanguage(tag),expected);
});

test('libellés multilingues sans changement des valeurs de formulaire', async () => {
  const {multilingualFormLabel:ml}=await import('../lib/i18n/form-labels');
  assert.equal(ml('Nom'),'Nom / Last name / Nachname / Apellido');
  assert.equal(ml('Justificatif de domicile'),'Justificatif de domicile / Proof of address / Wohnsitznachweis / Justificante de domicilio');
  assert.equal(ml('une valeur utilisateur inconnue'),'une valeur utilisateur inconnue');
  const application=readFileSync('components/ApplicationForm.tsx','utf8');
  assert.match(application,/<option key=\{option\} value=\{option\}>\{ml\(option\)\}/);
  assert.match(application,/<option key=\{item\} value=\{item\}>\{ml\(item\)\}/);
});

test('messages client et opérations : texte français et anglais', () => {
  const auth=readFileSync('lib/client/actions.ts','utf8');
  const actions=readFileSync('lib/client-portal/actions.ts','utf8');
  assert.match(auth,/Connexion impossible\..* \/ Sign-in failed\./);
  assert.match(actions,/Aucun paiement bancaire externe exécuté\. \/.*No external bank payment was executed\./);
  assert.match(actions,/Aucune nouvelle écriture n’a été demandée\. \/.*No new entry was requested\./);
});
