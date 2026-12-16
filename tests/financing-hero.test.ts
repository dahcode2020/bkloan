import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import test from 'node:test';
import { CAROUSEL_INTERVAL_MS, FINANCING_SLIDES, nextSlide } from '../lib/financing-slides';

test('le carrousel plein format remplace la vidéo sans panneau sur les images', () => {
  const header = readFileSync('components/CapitalaHeader.tsx', 'utf8');
  assert.match(header, /<FinancingHero \/>/);
  assert.doesNotMatch(header, /capitala%20header%20video\.mp4|h-\[464px\]/);
  const hero = readFileSync('components/FinancingHero.tsx', 'utf8');
  assert.match(hero, /h-\[90svh\]/);
  assert.match(hero, /lg:min-h-\[640px\]/);
  assert.match(hero, /rounded-\[28px\]/);
  assert.match(hero, /href="\/demande"/);
  assert.doesNotMatch(hero, /<video|\.mp4|bg-\[\#1B1A1B\]\/55/);
});

test('trois photos locales légères avec une description et un thème distincts', () => {
  assert.equal(FINANCING_SLIDES.length, 3);
  assert.equal(new Set(FINANCING_SLIDES.map(slide => slide.category)).size, 3);
  for (const slide of FINANCING_SLIDES) {
    const path = `public${slide.src}`;
    assert.equal(readFileSync(path).subarray(0, 2).toString('hex'), 'ffd8');
    assert.ok(statSync(path).size < 500_000);
    assert.ok(slide.alt.length > 30 && slide.title.length > 10);
  }
  assert.equal(existsSync('public/media/financing-workspace.mp4'), false);
});

test('la navigation boucle dans les deux sens et le défilement reste lent', () => {
  assert.equal(nextSlide(0, -1), 2);
  assert.equal(nextSlide(2), 0);
  assert.equal(nextSlide(0), 1);
  assert.ok(CAROUSEL_INTERVAL_MS >= 6000);
});

test('le carrousel prévoit clavier, tactile, pause et réduction des mouvements', () => {
  const hero = readFileSync('components/FinancingHero.tsx', 'utf8');
  for (const expected of [/useLoanReducedMotion/, /useLoanClientReady/, /visibilitychange/, /autoRunning/, /window\.clearTimeout/, /Mettre le carrousel en pause/, /onError=/, /Visuels générés/, /onPointerUp/, /ArrowRight/, /aria-roledescription=\{tr\("carrousel"\)\}/, /aria-current=/, /motion-reduce:transition-none/]) assert.match(hero, expected);
  assert.match(hero, /!paused && !reducedMotion/);
  assert.match(hero, /!hovered && !focused/);
});
