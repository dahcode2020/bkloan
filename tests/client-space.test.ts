import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

test('le bouton À propos ouvre la page Espace client avec un nom accessible', () => {
  const about = readFileSync('components/AboutUs.tsx', 'utf8');
  assert.match(about, /<Link href="\/espace-client" aria-label="Espace client"/);
  assert.match(about, /ESPACE CLIENT/);
  assert.doesNotMatch(about, /NOTRE APPROCHE/);
});

test('la page provisoire indique clairement son statut, sans fausse connexion', () => {
  const page = readFileSync('app/espace-client/page.tsx', 'utf8');
  assert.match(page, /Bientôt disponible/);
  assert.match(page, /Aucun compte ni accès à un dossier/);
  assert.match(page, /href="\/#a-propos"/);
  assert.match(page, /index: false/);
  assert.doesNotMatch(page, /<form|<input|fetch\(/);
});
