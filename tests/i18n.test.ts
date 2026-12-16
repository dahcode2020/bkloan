import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createElement } from 'react';
import ts from 'typescript';
import { renderToStaticMarkup } from './helpers/render';
import { INTL_LOCALES, isLocale, LOCALES, translate, translator } from '@/lib/i18n/core';
import messages from '@/lib/i18n/messages.json';
import { CLIENT_SECTIONS, PORTAL_LABELS } from '@/lib/client-portal/model';
import { KYC_DOCUMENTS } from '@/lib/client-verification/model';
import { APPLICATION_GROUPS, applicationSections } from '@/lib/application';
import { formatMinor } from '@/lib/group-finance/model';
import { formatMoney, calculateLoan } from '@/lib/loan';
import { clientDemoSnapshot } from '@/lib/client-portal/demo';
import { statementCsv, statementExcel, statementRows } from '@/lib/client-portal/exports';
import { buildLoanPdf } from '@/lib/loan-pdf';
import { buildApplicationPdf } from '@/lib/application-pdf';
import { LEGAL_NOTICES, TERMS_OF_USE, LEGAL_DRAFT_NOTICE } from '@/lib/legal';
import PasswordField from '@/components/portal/PasswordField';
import { PDFDocument } from 'pdf-lib';
import CardReference from '@/components/client-portal/CardReference';
import LegalDocument from '@/components/LegalDocument';
import LanguageSwitcher from '@/components/i18n/LanguageSwitcher';

const catalog = messages as Record<string, string[]>;
const tokens = (text: string) => [...new Set(text.match(/\{[a-zA-Z0-9_]+\}/g) || [])].sort();
test('catalogue : trois traductions non vides et mêmes paramètres pour chaque message', () => {
  assert.ok(Object.keys(catalog).length > 1300);
  for (const [source, translations] of Object.entries(catalog)) {
    assert.equal(source, source.trim(), source);
    assert.equal(translations.length, 3, source);
    for (const text of translations) {
      assert.ok(text.trim(), source);
      assert.deepEqual(tokens(text), tokens(source), source);
      assert.doesNotMatch(text, /<script|javascript:|TRANSLATE_ME/i, source);
    }
  }
});
test('langues strictement autorisées ; les entrées inconnues et propriétés héritées restent inchangées', () => {
  for (const locale of LOCALES) assert.ok(isLocale(locale));
  for (const value of ['EN', 'en-US', '../../de', '<script>', '', null, undefined, '__proto__']) assert.equal(isLocale(value), false);
  for (const locale of LOCALES) {
    for (const text of ['__proto__', 'constructor', 'toString', 'Texte privé non catalogué']) assert.equal(translate(locale, text), text);
    assert.equal(translate(locale, null), null); assert.equal(translate(locale, 42), 42);
  }
});
test('interpolation : explicite ou héritée, échappement React et coût borné sans regex de retour arrière', () => {
  assert.equal(translate('en', 'Bonjour, {0}.', { 0: 'Camille' }), 'Hello, Camille.');
  assert.equal(translate('de', 'Bonjour, Camille.'), 'Guten Tag, Camille.');
  assert.equal(translate('es', ' 36 mois '), ' 36 meses ');
  const hostile = '<script>alert(1)</script>{1}';
  assert.equal(translate('en', 'Bonjour, {0}.', { 0: hostile }), `Hello, ${hostile}.`);
  const unknown = 'x'.repeat(100_000) + '.';
  assert.equal(translate('es', unknown), unknown);
});
test('couverture des rubriques, états, KYC, formulaires et documents légaux', () => {
  const required = [...CLIENT_SECTIONS.map(section => section[1]), ...Object.values(PORTAL_LABELS), ...KYC_DOCUMENTS.map(document => document[1]), ...APPLICATION_GROUPS.flatMap(group => [group.title, ...group.fields.flatMap(field => [field.label, ...(field.options || [])])]), LEGAL_DRAFT_NOTICE];
  for (const source of required) assert.ok(Object.hasOwn(catalog, source), source);
  for (const document of [LEGAL_NOTICES, TERMS_OF_USE]) {
    for (const source of [document.title, document.intro, ...document.sections.flatMap(section => [section.title, ...section.paragraphs])]) {
      for (const locale of ['en', 'de', 'es'] as const) assert.notEqual(translate(locale, source), source, source);
    }
  }
});
test('aucun libellé littéral explicitement traduit ne manque au catalogue', () => {
  const paths: string[] = [];
  const walk = (path: string) => { for (const entry of readdirSync(path, { withFileTypes: true })) { const next = path + '/' + entry.name; if (entry.isDirectory()) walk(next); else if (entry.name.endsWith('.tsx')) paths.push(next); } };
  walk('components');
  for (const path of paths) {
    const source = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
    const check = (node: ts.Node) => {
      if (ts.isStringLiteral(node) && /[\p{L}]{2}/u.test(node.text) && !['HelvetiaFlow', 'aal2'].includes(node.text)) assert.ok(Object.hasOwn(catalog, node.text.trim()), `${path}: ${node.text}`);
      if (ts.isConditionalExpression(node)) { check(node.whenTrue); check(node.whenFalse); }
    };
    const visit = (node: ts.Node) => { if (ts.isCallExpression(node) && node.expression.getText(source) === 'tr') node.arguments.forEach(check); ts.forEachChild(node, visit); };
    visit(source);
  }
});
test('rendu serveur des sélecteurs, mots de passe et références carte dans quatre langues', () => {
  for (const locale of LOCALES) {
    const tr = translator(locale);
    const select = renderToStaticMarkup(createElement(LanguageSwitcher), locale);
    assert.equal((select.match(/<button/g) || []).length, 4);
    assert.ok(!select.includes('<select'));
    assert.equal((select.match(/<img/g) || []).length, 4);
    assert.match(select, new RegExp(`data-locale="${locale}"[^>]*aria-pressed="true"`));
    const field = renderToStaticMarkup(createElement(PasswordField, { label: 'Mot de passe', name: 'password', disabled: true }), locale);
    assert.ok(field.includes(tr('Mot de passe')));
    assert.ok(field.includes(tr('Afficher le mot de passe')));
    assert.match(field, /disabled/);
    const card = { ...clientDemoSnapshot().cards![0], issuer: 'Nom', cardholder: '<b>Prêt</b>' };
    const html = renderToStaticMarkup(createElement(CardReference, { card }), locale);
    assert.ok(html.includes(tr('ÉMETTEUR RENSEIGNÉ')));
    assert.ok(html.includes('Nom')); assert.ok(html.includes('&lt;b&gt;Prêt&lt;/b&gt;'));
    const legal = renderToStaticMarkup(createElement(LegalDocument, { document: TERMS_OF_USE }), locale);
    assert.ok(legal.includes(tr('Conditions d’utilisation')));
  }
});
test('montants exacts et formats locaux sans changer les valeurs ou convertir les devises', () => {
  assert.equal(formatMinor('123456789012345678901', 'EUR', 'en-GB'), '1,234,567,890,123,456,789.01 EUR');
  assert.equal(formatMinor('123456', 'EUR', 'de-DE'), '1.234,56 EUR');
  assert.equal(formatMinor('123456', 'EUR', 'es-ES'), '1234,56 EUR');
  assert.equal(formatMinor('-123456', 'CHF', 'en-GB'), '−1,234.56 CHF');
  for (const locale of LOCALES) assert.equal(formatMoney(123456, 'EUR', INTL_LOCALES[locale]), new Intl.NumberFormat(INTL_LOCALES[locale], { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(1234.56));
});
test('exports : en-têtes et types localisés, références privées intactes, protections CSV/XML conservées', () => {
  const snapshot = clientDemoSnapshot();
  const transaction = { ...snapshot.transactions[0], reference: '=1+2', kind: 'deposit' };
  for (const locale of LOCALES) {
    const tr = translator(locale), rows = statementRows([transaction], snapshot.accounts, locale);
    assert.equal(rows[0][1], '=1+2'); assert.equal(rows[0][2], tr('Dépôt'));
    assert.equal(rows[0][3], snapshot.accounts[0].number);
    assert.ok(statementCsv(rows, locale).includes(tr('Compte interne')));
    assert.ok(statementCsv(rows, locale).includes("'=1+2"));
    assert.ok(statementExcel([['<script>=1+2</script>']], locale).includes('&lt;script&gt;=1+2&lt;/script&gt;'));
    assert.ok(!statementExcel(rows, locale).includes('ss:Formula'));
    const demo = clientDemoSnapshot(locale);
    assert.deepEqual(demo.accounts.map(account => [account.id, account.balance_minor, account.number]), snapshot.accounts.map(account => [account.id, account.balance_minor, account.number]));
  }
});
test('PDF demande et simulation : langue sélectionnée et données personnelles préservées', async () => {
  const fonts = { regular: readFileSync('public/fonts/NotoSans-Regular.ttf').toString('base64'), bold: readFileSync('public/fonts/NotoSans-Bold.ttf').toString('base64') };
  const values = { firstName: 'Prêt', lastName: 'Nom', expertise: 'Crédit-bail', amount: '11000000', repaymentMonths: '12', currency: 'EUR', gender: 'Femme', date: '2026-11-30' };
  for (const locale of LOCALES) {
    const tr = translator(locale);
    const sections = applicationSections(values, locale);
    assert.equal(sections[0].rows[0][1], tr('Crédit-bail'));
    assert.equal(sections[1].rows.find(([label]) => label === tr('Prénoms'))?.[1], 'Prêt');
    assert.equal(sections[1].rows.find(([label]) => label === tr('Genre'))?.[1], tr('Femme'));
    const application = buildApplicationPdf(values, fonts, locale);
    assert.equal((await PDFDocument.load(application.output('arraybuffer'))).getTitle(), tr('HelvetiaFlow — Demande de financement'));
    const loan = buildLoanPdf(calculateLoan({ amount: 11000000, repaymentMonths: 12, currency: 'EUR' }), { fullName: 'Nom', email: 'test@example.test' }, fonts, locale);
    assert.equal((await PDFDocument.load(loan.output('arraybuffer'))).getTitle(), tr('HelvetiaFlow — Simulation de prêt'));
    assert.ok(loan.getNumberOfPages() >= 2);
    const last = (loan as unknown as { lastAutoTable: { head: { cells: Record<string, { text: string[] }> }[] } }).lastAutoTable;
    assert.equal(last.head[0].cells['0'].text.join(''), tr('Mois'));
  }
});
test('préférence isolée : cookie validé, httpOnly, aucun accès ni stockage de dossier ajouté', () => {
  const action = readFileSync('lib/i18n/actions.ts', 'utf8');
  assert.match(action, /if \(!isLocale\(value\)\) return false/);
  assert.match(action, /httpOnly: true/); assert.match(action, /sameSite: 'lax'/);
  assert.doesNotMatch(action, /localStorage|supabase|fetch\(|FormData|password|email/);
  const ui = readFileSync('components/client-portal/ClientWorkspace.tsx', 'utf8');
  assert.ok(!ui.includes('tr(n.body)') && !ui.includes('tr(m.body)') && !ui.includes('tr(v)') && !ui.includes('tr(name)'));
});

test('notifications système identifiées : traduction sans réécrire les messages privés ni les références', async () => {
  const { notificationCopy } = await import('@/lib/i18n/notifications');
  const privateNotice = { title: 'Prêt', body: 'Votre message', event: 'general' };
  for (const locale of LOCALES) {
    assert.deepEqual(notificationCopy(locale, privateNotice), { title: privateNotice.title, body: privateNotice.body });
    const legacy = { title: 'Votre profil interne est créé', body: 'Vos comptes de gestion commencent à zéro et restent restreints avant activation.' };
    assert.deepEqual(notificationCopy(locale, legacy), legacy);
    const generated = notificationCopy(locale, { ...legacy, event: 'welcome' });
    assert.equal(generated.title, translate(locale, legacy.title));
    assert.equal(generated.body, translate(locale, legacy.body));
    const reference = 'Prêt personnel · REF-CLIENT-007';
    const movement = notificationCopy(locale, { event: 'transfer_posted', title: 'Mouvement consigné au registre', body: `${reference}. Référence abc-123. Écriture de gestion, pas une preuve de paiement bancaire.` });
    assert.ok(movement.body.startsWith(reference));
    assert.ok(movement.body.includes('abc-123'));
    if (locale !== 'fr') assert.ok(!movement.body.includes('Écriture de gestion'));
  }
});

test('textes animés traduits avant leur découpage ; sécurité présentée dans le contexte de langue actif', async () => {
  const { RollingNumber } = await import('@/components/RollingNumber');
  for (const locale of LOCALES) {
    const html = renderToStaticMarkup(createElement(RollingNumber, { value: 'CRÉDIT-BAIL' }), locale);
    assert.ok(html.includes(translate(locale, 'CRÉDIT-BAIL')));
  }
  const server = readFileSync('components/client-portal/ClientSecurity.tsx', 'utf8');
  assert.match(server, /await requireClient\(\)/);
  assert.match(server, /ClientSecurityContent/);
  const presentation = readFileSync('components/client-portal/ClientSecurityContent.tsx', 'utf8');
  assert.match(presentation, /useI18n\(\)/);
  assert.ok(!presentation.includes('tr(email)'));
});

test('drapeaux : commande globale unique, fichiers locaux et retrait des anciens emplacements', () => {
  const layout = readFileSync('app/layout.tsx', 'utf8');
  assert.equal((layout.match(/<LanguageSwitcher\s*\/>/g) || []).length, 1);
  const paths = ['CapitalaHeader', 'Footer', 'ApplicationForm', 'LegalDocument', 'portal/PortalLanding', 'admin/AdminAuthLayout', 'client-portal/ClientDemo', 'client-portal/ClientWorkspace'];
  for (const path of paths) assert.ok(!readFileSync(`components/${path}.tsx`, 'utf8').includes('LanguageSwitcher'), path);
  for (const locale of LOCALES) {
    const svg = readFileSync(`public/media/flags/${locale}.svg`, 'utf8');
    assert.match(svg, /viewBox="0 0 60 60"/);
    assert.doesNotMatch(svg.replace('xmlns="http://www.w3.org/2000/svg"', ''), /script|https?:|href=/i);
  }
  const css = readFileSync('app/globals.css', 'utf8');
  assert.match(css, /\.hf-language\{position:fixed;right:/);
  assert.match(css, /\.hf-language-button img\{[^}]*border-radius:50%/);
  assert.match(css, /@media print\{\.hf-language-space\{display:none!important/);
});


test('copie publique : termes retirés absents du catalogue dans les quatre langues', () => {
  assert.doesNotMatch(JSON.stringify(messages), /\b(?:fictifs?|fictives?|fictional|fiktiv[a-z]*|fictici[oa]s?)\b/iu);
  for (const locale of LOCALES) {
    assert.ok(translate(locale, 'CVV de simulation'));
    assert.ok(translate(locale, 'Numéro de simulation complet'));
  }
  const copy = readFileSync('components/client-portal/ClientCardForm.tsx', 'utf8');
  assert.ok(copy.includes('pattern="0000[0-9]{12}"'));
  assert.ok(copy.includes('fictional_confirmation'));
});
