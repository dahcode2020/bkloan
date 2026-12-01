import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { promisify } from 'node:util';
import test from 'node:test';

const exec = promisify(execFile);

test('la compilation CSS fonctionne sans aucun addon natif', async () => {
  const { stdout } = await exec(process.execPath, [
    '--require', './tests/fixtures/disable-native-addons.cjs',
    '-e', String.raw`
      const postcss = require('postcss');
      postcss([require('tailwindcss'), require('autoprefixer')])
        .process('@tailwind base; @tailwind components; @tailwind utilities;', { from: 'app/globals.css' })
        .then(result => {
          const selectors = new Set();
          result.root.walkRules(rule => selectors.add(rule.selector));
          console.log(JSON.stringify({
            cssLength: result.css.length,
            font: selectors.has('.font-bebas'),
            opacity: selectors.has('.text-white\\/65'),
            customOpacity: selectors.has('.border-white\\/15'),
            duration: selectors.has('.duration-350'),
            radius: selectors.has('.rounded-xs'),
          }));
        })
        .catch(error => { console.error(error); process.exit(1); });
    `,
  ]);
  const result = JSON.parse(stdout);
  assert.ok(result.cssLength > 1000);
  for (const token of ['font', 'opacity', 'customOpacity', 'duration', 'radius']) assert.equal(result[token], true, token);
});

test('Next et son moteur WebAssembly sont fixés à la même version', () => {
  const manifest = JSON.parse(readFileSync('package.json', 'utf8'));
  assert.match(manifest.dependencies.next, /^\d+\.\d+\.\d+$/);
  assert.equal(manifest.devDependencies['@next/swc-wasm-nodejs'], manifest.dependencies.next);
  assert.equal(manifest.dependencies.react, manifest.dependencies['react-dom']);
  assert.match(manifest.devDependencies.tailwindcss, /^3\./);
  assert.equal(manifest.devDependencies['@tailwindcss/postcss'], undefined);
});
