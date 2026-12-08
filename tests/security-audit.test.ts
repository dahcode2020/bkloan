import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { frameAncestors } from '../lib/security/frame-policy';

test('l’iframe Bolt est limitée aux pages publiques en développement', () => {
  for (const development of [true, false]) assert.equal(frameAncestors(false, development), "frame-ancestors 'none'");
  assert.match(frameAncestors(true, true), /https:\/\/bolt\.new/);
  assert.doesNotMatch(frameAncestors(true, false), /bolt\.new|stackblitz|webcontainer|e2b/);
});

test('les callbacks sans configuration ne redirigent pas selon un Host fourni', () => {
  for (const route of ['app/admin/auth/retour/route.ts', 'app/espace-client/auth/retour/route.ts']) {
    const source = readFileSync(route, 'utf8');
    assert.match(source, /if \(!config\) return new NextResponse\('Service indisponible', \{ status: 503/);
    assert.match(source, /new URL\(target, config.siteUrl\)/);
    assert.doesNotMatch(source, /request\.nextUrl\.origin/);
  }
});

test('en-têtes généraux sans interdire les aperçus du site public', () => {
  const config = readFileSync('next.config.ts', 'utf8');
  for (const header of ['poweredByHeader: false', 'X-Content-Type-Options', 'nosniff', 'Permissions-Policy', 'Referrer-Policy']) assert.ok(config.includes(header), header);
  assert.doesNotMatch(config, /X-Frame-Options/);
});
