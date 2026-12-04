import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { clampProgress, portalScrollProgress, portalCardRange, PORTAL_PIN_QUERY } from '../lib/portal-motion';

test('la scène verticale progresse dès son entrée, pas après un écran épinglé vide', () => {
  assert.equal(portalScrollProgress(720, 1512, 720), 0);
  const entry = portalScrollProgress(8, 1512, 720);
  assert.ok(entry > 0.45 && entry < 0.5);
  // On reaching the sticky position, the first cards have already arrived.
  assert.ok(entry > portalCardRange(1)[1]);
  // The last cards still have a substantial fly-up during the pinned phase.
  assert.ok(entry < portalCardRange(7)[0]);
  // Every card is settled before the section unpins.
  for (let i = 0; i < 8; i++) assert.ok(portalCardRange(i)[1] < 0.8);
  assert.equal(portalScrollProgress(720 - 1512, 1512, 720), 1);
  assert.equal(portalScrollProgress(-4000, 1512, 720), 1);
  assert.equal(portalScrollProgress(2000, 1512, 720), 0);
});

test('progression bornée, décalages ordonnés et fenêtres courantes prises en charge', () => {
  for (const value of [-Infinity, Infinity, NaN]) assert.equal(clampProgress(value), 0);
  assert.equal(clampProgress(-1), 0); assert.equal(clampProgress(2), 1);
  assert.equal(portalScrollProgress(300, 200, 600, true), 0.375);
  for (let i = 1; i < 8; i++) assert.ok(portalCardRange(i)[0] > portalCardRange(i - 1)[0]);
  assert.deepEqual(portalCardRange(99), portalCardRange(7));
  assert.match(PORTAL_PIN_QUERY, /min-width: 1024px/);
  assert.match(PORTAL_PIN_QUERY, /min-height: 600px/);
  assert.match(PORTAL_PIN_QUERY, /prefers-reduced-motion: no-preference/);
});

test('UI animée verticalement sans neutralisation au simple clic et sans réécriture du scroll', () => {
  const landing = readFileSync('components/portal/PortalLanding.tsx', 'utf8');
  const motion = readFileSync('components/portal/PortalMotion.tsx', 'utf8');
  const css = readFileSync('app/espace-client/portal.css', 'utf8');
  assert.match(landing, /matches\(':focus-visible'\)/);
  assert.match(landing, /data-reading=\{reading\}/);
  assert.match(landing, /useTransform\(progress, range, \[480, 0\]/);
  assert.match(landing, /portalCardRange\(index\)/);
  assert.match(motion, /useMotionValue\(0\)/);
  assert.match(motion, /passive: true/);
  assert.match(motion, /observer.disconnect\(\)/);
  for (const source of [landing, motion, css]) assert.doesNotMatch(source, /translateX|onWheel|preventDefault\(|scrollTo\(/);
  for (const effect of ['portal-mask-up', 'portal-rise-in', 'portal-view-in', 'portal-arrow-down', 'portal-button-roll', 'portal-card-bracket']) assert.ok(css.includes(effect));
  assert.match(css, /prefers-reduced-motion: reduce/);
});
