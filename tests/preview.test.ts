import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import test from 'node:test';
import { useLoanClientReady, useLoanReducedMotion } from '../lib/use-reduced-motion';

function ClientActionProbe() {
  const clientReady = useLoanClientReady();
  const reducedMotion = useLoanReducedMotion();
  return createElement('button', { disabled: !clientReady, 'data-reduced': String(reducedMotion) }, 'PDF');
}

test('les actions locales sont désactivées dans le HTML serveur avant hydratation', () => {
  const html = renderToString(createElement(ClientActionProbe));
  assert.match(html, /disabled=""/);
  assert.match(html, /data-reduced="false"/);
});

test('la commande StackBlitz utilise le serveur Webpack sur le port exposé', () => {
  const stackblitz = JSON.parse(readFileSync('.stackblitzrc', 'utf8'));
  const manifest = JSON.parse(readFileSync('package.json', 'utf8'));
  assert.equal(stackblitz.startCommand, 'npm run dev:bolt');
  assert.equal(manifest.scripts['dev:bolt'], 'npm run dev');
  assert.match(manifest.scripts.dev, /--webpack/);
  assert.match(manifest.scripts.dev, /--hostname 0\.0\.0\.0/);
  assert.match(manifest.scripts.dev, /--port 3000/);
});
