import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import test from 'node:test';

test('le bloc de financement remplace entièrement l’ancienne vidéo externe', () => {
  const header = readFileSync('components/CapitalaHeader.tsx', 'utf8');
  assert.match(header, /<FinancingHero \/>/);
  assert.doesNotMatch(header, /capitala%20header%20video\.mp4|h-\[464px\]/);
  const hero = readFileSync('components/FinancingHero.tsx', 'utf8');
  assert.match(hero, /lg:min-h-\[640px\]/);
  assert.match(hero, /rounded-\[28px\]/);
  assert.match(hero, /href="\/demande"/);
});

test('l’animation locale est un MP4 léger avec une image de remplacement', () => {
  const path = 'public/media/financing-workspace.mp4';
  const bytes = readFileSync(path);
  assert.equal(bytes.subarray(4, 8).toString(), 'ftyp');
  assert.ok(bytes.indexOf(Buffer.from('moov')) < bytes.indexOf(Buffer.from('mdat')), 'faststart');
  assert.ok(statSync(path).size < 3_000_000);
  assert.ok(statSync('public/media/financing-workspace.jpg').size < 500_000);
});

test('contrôle de lecture, réduction des animations, hors-écran et repli sur image', () => {
  const hero = readFileSync('components/FinancingHero.tsx', 'utf8');
  for (const expected of [/useLoanReducedMotion/, /useLoanClientReady/, /visibilitychange/, /visible/, /element\.pause\(\)/, /Mettre l’animation en pause/, /onError=/, /Illustration générée et animée/, /loop muted playsInline/]) assert.match(hero, expected);
  assert.match(hero, /!reducedMotion \|\| intent !== 'auto'/);
});
