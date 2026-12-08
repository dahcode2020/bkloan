import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import test from 'node:test';
import CardSandbox from '../components/client-portal/CardSandbox';

test('compte réel : association désactivée, pas de collecte bancaire', () => {
  const html = renderToStaticMarkup(createElement(CardSandbox, { demo: false }));
  assert.match(html, /disabled=""/);
  assert.match(html, /pas encore disponible/);
  assert.doesNotMatch(html, /<input|<select|<form/);
});
test('démonstration : exemple local clairement fictif et aucun champ de carte', () => {
  const html = renderToStaticMarkup(createElement(CardSandbox, { demo: true }));
  assert.match(html, /DONNÉES DE DÉMONSTRATION/);
  assert.match(html, /Skyflow n’est pas connecté/);
  assert.match(html, /Associer une carte de démonstration/);
  const source = readFileSync('components/client-portal/CardSandbox.tsx', 'utf8');
  assert.doesNotMatch(source, /<input|localStorage|sessionStorage|fetch\(/);
  assert.match(source, /60_000/);
  assert.match(source, /visibilitychange/);
  assert.match(source, /addEventListener\('blur', hide\)/);
  assert.match(readFileSync('components/client-portal/ClientWorkspace.tsx', 'utf8'), /<CardSandbox demo=\{demo\}\/>/);
});
