import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

const readJson = (path: string) => JSON.parse(readFileSync(path, 'utf8'));

test('Vercel utilise le preset Next.js et un vrai build de production', () => {
  const config = readJson('vercel.json');
  const manifest = readJson('package.json');
  assert.equal(config.framework, 'nextjs');
  assert.equal(config.installCommand, 'npm ci');
  assert.equal(config.buildCommand, 'npm run build');
  assert.equal(manifest.scripts.build, 'next build --webpack');
  assert.equal(config.outputDirectory, '.next');
  assert.equal(config.rewrites, undefined);
});

test('la version Node.js est cohérente pour les builds reproductibles', () => {
  const manifest = readJson('package.json');
  const lock = readJson('package-lock.json');
  assert.equal(manifest.engines.node, '22.x');
  assert.equal(lock.packages[''].engines.node, manifest.engines.node);
  assert.equal(readFileSync('.nvmrc', 'utf8').trim(), '22');
});

test('les fichiers locaux Vercel, caches et secrets sont exclus des envois', () => {
  const ignore = readFileSync('.vercelignore', 'utf8').split('\n');
  for (const entry of ['.vercel/', '.next/', '.cache/', 'node_modules/', '.env*']) assert.ok(ignore.includes(entry));
  assert.ok(readFileSync('.gitignore', 'utf8').split('\n').includes('.vercel/'));
  for (const font of ['NotoSans-Regular.ttf', 'NotoSans-Bold.ttf']) {
    assert.ok(readFileSync(`public/fonts/${font}`).length > 0);
  }
  assert.ok(!ignore.includes('public/'));
});
