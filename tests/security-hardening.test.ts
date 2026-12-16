import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { deflateSync } from 'node:zlib';
import test from 'node:test';
import ts from 'typescript';
import { PDFDocument, PDFName, PDFString } from 'pdf-lib';
import { contentSecurityPolicy, isPrivatePage, BROWSER_HEADERS } from '../lib/security/http-policy';
import { validateDocument } from '../lib/communications/documents';

const nonce = 'ab'.repeat(16);
test('HTTP : CSP complète avec nonce, pas de scripts inline libres ni eval en production', () => {
  for (const privatePage of [true, false]) {
    const csp = contentSecurityPolicy(nonce, privatePage, false);
    for (const directive of ['default-src', 'script-src', 'style-src', 'img-src', 'font-src', 'media-src', 'connect-src', 'frame-src', 'frame-ancestors', 'object-src', 'base-uri', 'form-action']) assert.ok(csp.includes(directive), directive);
    const scripts = csp.split('; ').find(value => value.startsWith('script-src'))!;
    assert.ok(scripts.includes(`'nonce-${nonce}'`));
    assert.doesNotMatch(scripts, /unsafe-inline|unsafe-eval/);
    assert.equal(csp.includes("frame-ancestors 'none'"), privatePage);
    assert.doesNotMatch(csp, /bolt\.new|webcontainer|ws:/);
  }
  assert.match(contentSecurityPolicy(nonce, false, true), /bolt\.new/);
  assert.match(contentSecurityPolicy(nonce, true, true), /frame-ancestors 'none'/);
  assert.throws(() => contentSecurityPolicy("evil'; script-src *", false, false));
  for (const route of ['/admin', '/admin/connexion', '/admin/auth/retour', '/espace-client/compte', '/espace-client/reinitialisation']) assert.equal(isPrivatePage(route), true, route);
  for (const route of ['/', '/demande', '/mentions-legales', '/espace-client', '/espace-client/demo', '/espace-client/demo/cartes', '/demo-admin']) assert.equal(isPrivatePage(route), false, route);
  for (const key of ['X-Content-Type-Options', 'Referrer-Policy', 'Permissions-Policy']) assert.ok(BROWSER_HEADERS.some(header => header.key === key));
  const proxy = readFileSync('proxy.ts', 'utf8');
  assert.match(proxy, /crypto.randomUUID\(\)/);
  assert.match(proxy, /forwarded.set\('Content-Security-Policy', csp\)/);
  assert.match(readFileSync('app/layout.tsx', 'utf8'), /dynamic = 'force-dynamic'/);
});

function adminAction({ level = 'aal2', error = false, throws = false, missing = false, clientMissing = false, updateError = false, signOutError = false, identityError = false } = {}) {
  const calls = { identity: 0, assurance: 0, update: 0, signOut: 0 };
  const client = { auth: {
    mfa: { getAuthenticatorAssuranceLevel: async () => { calls.assurance++; if (throws) throw new Error('private provider details'); return { data: missing ? null : { currentLevel: level, nextLevel: 'aal2' }, error: error ? {} : null }; } },
    updateUser: async () => { calls.update++; return { error: updateError ? {} : null }; },
    signOut: async (options: { scope: string }) => { assert.equal(options.scope, 'global'); calls.signOut++; return { error: signOutError ? {} : null }; },
  } };
  const module = { exports: {} as { updateAdminPassword: (state: object, form: FormData) => Promise<{ error?: string }> } };
  const code = ts.transpileModule(readFileSync('lib/admin/actions.ts', 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  runInNewContext(code, { module, exports: module.exports, require: (name: string) => {
    if (name === './auth') return { requireAdmin: async () => { calls.identity++; if (identityError) throw new Error('unauthorised'); }, createAdminAuthClient: async () => clientMissing ? null : client };
    if (name === 'next/navigation') return { redirect: (path: string) => { throw new Error(`redirect:${path}`); } };
    if (['next/headers', './auth-config', './security'].includes(name)) return {};
    throw new Error(`Unexpected module ${name}`);
  } });
  const form = new FormData(); form.set('password', 'synthetic-audit-password'); form.set('confirmation', 'synthetic-audit-password');
  return { calls, form, run: () => module.exports.updateAdminPassword({}, form) };
}

for (const scenario of [{ level: 'aal1' }, { level: 'unknown' }, { missing: true }, { error: true }, { throws: true }, { clientMissing: true }]) {
  test(`MFA admin : échec fermé ${JSON.stringify(scenario)}`, async () => {
    const action = adminAction(scenario);
    const result = await action.run();
    assert.ok(result.error); assert.doesNotMatch(result.error!, /private provider details/);
    assert.equal(action.calls.identity, 1); assert.equal(action.calls.update, 0); assert.equal(action.calls.signOut, 0);
  });
}
test('MFA admin : aal2 autorise la modification et révoque les sessions ; absence d’identité et erreurs restent fermées', async () => {
  const success = adminAction();
  await assert.rejects(success.run(), /redirect:\/admin\/connexion\?password=updated/);
  assert.deepEqual(success.calls, { identity: 1, assurance: 1, update: 1, signOut: 1 });
  const denied = adminAction({ identityError: true });
  await assert.rejects(denied.run(), /unauthorised/); assert.equal(denied.calls.update, 0);
  const providerError = adminAction({ updateError: true }); assert.ok((await providerError.run()).error); assert.equal(providerError.calls.signOut, 0);
  const revokeFailed = adminAction({ signOutError: true }); assert.match((await revokeFailed.run()).error!, /mot de passe a été modifié/); assert.equal(revokeFailed.calls.update, 1);
  const invalid = adminAction(); invalid.form.set('confirmation', 'different'); assert.ok((await invalid.run()).error); assert.equal(invalid.calls.update, 0);
  assert.match(readFileSync('components/admin/AdminAuthForm.tsx', 'utf8'), /href="\/admin\/securite"/);
  assert.match(readFileSync('components/admin/AdminMfa.tsx', 'utf8'), /href="\/admin\/reinitialisation"/);
});

async function fixture(active = false, compressed = false) {
  const doc = await PDFDocument.create(); doc.addPage();
  if (active) doc.catalog.set(PDFName.of('OpenAction'), doc.context.register(doc.context.obj({ S: 'JavaScript', JS: PDFString.of('void 0') })));
  return doc.save({ useObjectStreams: compressed });
}
function minimal(objects: string[]): Uint8Array {
  let pdf = '%PDF-1.7\n'; const offsets = [0];
  for (const [index, object] of objects.entries()) { offsets.push(Buffer.byteLength(pdf, 'latin1')); pdf += `${index + 1} 0 obj\n${object}\nendobj\n`; }
  const start = Buffer.byteLength(pdf, 'latin1');
  pdf += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n` + offsets.slice(1).map(offset => `${String(offset).padStart(10, '0')} 00000 n \n`).join('');
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`;
  return Buffer.from(pdf, 'latin1');
}
const catalog = '<< /Type /Catalog /Pages 2 0 R >>', pages = '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', page = '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 100 100] >>';

test('PDF : corpus statique et actif, noms encodés, objets indirects et compressés, chiffrement et limites', async t => {
  for (const compressed of [false, true]) {
    await t.test(`PDF statique accepté, objets compressés=${compressed}`, async () => assert.equal(await validateDocument('statique.pdf', 'application/pdf', await fixture(false, compressed)), null));
    await t.test(`PDF actif refusé, objets compressés=${compressed}`, async () => assert.match((await validateDocument('actif.pdf', 'application/pdf', await fixture(true, compressed)))!, /fonctions actives/));
  }
  for (const key of ['Open#41ction', '#4fpenAction', 'Open#41ctio#6e']) {
    await t.test(`nom encodé ${key} refusé`, async () => {
      const bytes = minimal([catalog.replace(' >>', ` /${key} 4 0 R >>`), pages, page, '<< /S /Java#53cript /J#53 (void 0) >>']);
      assert.ok(await validateDocument('encode.pdf', 'application/pdf', bytes));
    });
  }
  // Active names appear only inside the FlateDecode ObjStm payload, not as raw file tokens.
  const hidden = '10 0 << /S /Java#53cript /J#53 (void 0) >>';
  const compressed = deflateSync(Buffer.from(hidden));
  const objStm = `<< /Type /ObjStm /N 1 /First 5 /Filter /FlateDecode /Length ${compressed.length} >>\nstream\n${compressed.toString('latin1')}\nendstream`;
  assert.match((await validateDocument('objets.pdf', 'application/pdf', minimal([catalog, pages, page, objStm])))!, /fonctions actives/);
  for (const name of ['EmbeddedFile', 'AcroForm', 'XFA', 'Launch', 'RichMedia', 'URI']) {
    assert.ok(await validateDocument('interdit.pdf', 'application/pdf', minimal([catalog, pages, page, `<< /Type /${name} >>`])), name);
  }
  assert.ok(await validateDocument('chiffre.pdf', 'application/pdf', Buffer.from(Buffer.from(minimal([catalog, pages, page, '<< /Filter /Standard >>'])).toString('latin1').replace('/Root 1 0 R', '/Root 1 0 R /Encrypt 4 0 R'), 'latin1')));
  assert.ok(await validateDocument('incomplet.pdf', 'application/pdf', Buffer.from('%PDF-1.4\nPas un document')));
  assert.ok(await validateDocument('complexe.pdf', 'application/pdf', minimal([catalog, pages, page, '['.repeat(100) + '0' + ']'.repeat(100)])));
  const bomb = deflateSync(Buffer.alloc(9 * 1024 * 1024, 32));
  assert.ok(await validateDocument('limite.pdf', 'application/pdf', minimal([catalog, pages, page, `<< /Type /ObjStm /N 1 /First 4 /Filter /FlateDecode /Length ${bomb.length} >>\nstream\n${bomb.toString('latin1')}\nendstream`])));
  const large = minimal([catalog, pages, page, `<< /Type /ObjStm /N 1 /First 4 /Filter /FlateDecode /Length ${bomb.length} >>\nstream\n${bomb.toString('latin1')}\nendstream`]);
  const first = validateDocument('limite1.pdf', 'application/pdf', large);
  const second = validateDocument('limite2.pdf', 'application/pdf', large);
  assert.match((await validateDocument('limite3.pdf', 'application/pdf', large))!, /occupé/);
  await Promise.all([first, second]);
  assert.equal(await validateDocument('retour.pdf', 'application/pdf', await fixture()), null);
  assert.equal(await validateDocument('photo.png', 'image/png', new Uint8Array([137,80,78,71,13,10,26,10,0])), null);
  for (const path of ['lib/client-portal/document-actions.ts', 'lib/client-verification/actions.ts']) {
    const source = readFileSync(path, 'utf8');
    assert.match(source, /invalid=await validateDocument\(/);
    assert.ok(source.indexOf('invalid=await validateDocument(') < source.indexOf('scannerUrl'));
    assert.match(source, /sha256/);
  }
});
