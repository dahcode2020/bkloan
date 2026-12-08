/* Production smoke test. See docs/internationalisation.md for browser dependencies. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const catalog = require('../../lib/i18n/messages.json');
const root = process.env.I18N_BASE_URL || 'http://127.0.0.1:3001';
(async () => {
  const { default: binary } = await import(process.env.CHROMIUM_MODULE || '@sparticuz/chromium');
  const browser = await chromium.launch({ executablePath: await binary.executablePath(), args: binary.args.filter(arg => !['--disable-web-security', '--allow-running-insecure-content'].includes(arg)), headless: true });
  const report = { remoteTests: false, locales: [], persistence: false, localForm: false, errors: [] };
  try {
    for (const [index, locale] of ['fr', 'en', 'de', 'es'].entries()) {
      const context = await browser.newContext({ viewport: { width: 1366, height: 900 }, reducedMotion: 'reduce', acceptDownloads: true });
      await context.addCookies([{ name: 'hf_locale', value: locale, url: root }]);
      const page = await context.newPage();
      const errors = [], untranslated = [];
      page.on('pageerror', error => errors.push(error.message));
      async function check(path) {
        const response = await page.goto(root + path);
        assert.equal(response.status(), 200, path);
        await page.waitForTimeout(80);
        assert.equal(await page.locator('html').getAttribute('lang'), locale);
        const copy = await page.evaluate(() => document.body.innerText + ' ' + [...document.querySelectorAll('[title],[aria-label]')].map(element => (element.getAttribute('title') || '') + ' ' + (element.getAttribute('aria-label') || '')).join(' '));
        assert.doesNotMatch(copy, /\b(?:fictifs?|fictives?|fictional|fiktiv[a-z]*|fictici[oa]s?)\b/iu, locale + path + ': retired copy');

        assert.equal(await page.locator('.hf-language').count(), 1, 'one global control');
        assert.equal(await page.locator('.hf-language button').count(), 4);
        assert.equal(await page.locator(`.hf-language button[data-locale=${locale}]`).getAttribute('aria-pressed'), 'true');
        assert.equal(await page.locator('.hf-language select').count(), 0);
        await page.locator('.hf-language img').evaluateAll(images => Promise.all(images.map(image => image.decode())));
        for (const width of [320, 375, 1366]) {
          await page.setViewportSize({ width, height: 900 });
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2), `${locale}${path}: overflow ${width}`);
          const dock = await page.locator('.hf-language').evaluate(element => {
            const rect = element.getBoundingClientRect();
            return { right: innerWidth - rect.right, bottom: innerHeight - rect.bottom, fixed: getComputedStyle(element).position };
          });
          assert.equal(dock.fixed, 'fixed');
          assert.ok(dock.right >= 8 && dock.right <= 24 && dock.bottom >= 8 && dock.bottom <= 24, 'bottom-right corner');
          for (const button of await page.locator('.hf-language button').all()) {
            const shape = await button.evaluate(element => ({ width: element.clientWidth, height: element.clientHeight, radius: getComputedStyle(element).borderRadius }));
            assert.ok(shape.width >= 40 && shape.width === shape.height);
            assert.equal(shape.radius, '50%');
          }
        }
        const missed = await page.evaluate(({ catalog, index }) => {
          const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), result = [];
          let node;
          while ((node = walker.nextNode())) {
            if (['SCRIPT', 'STYLE', 'OPTION', 'NOSCRIPT'].includes(node.parentElement?.tagName)) continue;
            const source = node.textContent.trim();
            if (source.length > 2 && catalog[source] && catalog[source][index] !== source) result.push(source);
          }
          return [...new Set(result)];
        }, { catalog, index: index - 1 });
        if (locale !== 'fr' && missed.length) untranslated.push({ path, missed });
      }
      for (const path of ['/', '/espace-client', '/demande', '/mentions-legales', '/conditions-utilisation', '/admin/connexion', '/admin/mot-de-passe-oublie']) {
        await check(path);
        if (path === '/espace-client') {
          for (const mode of ['signup', 'recovery', 'admin']) {
            if (mode === 'signup') await page.locator('#connexion button[aria-pressed]').filter({ hasText: ['Créer un compte', 'Create an account', 'Konto erstellen', 'Crear una cuenta'][index] }).click();
            if (mode === 'recovery') { await page.reload(); await page.getByRole('button', { name: ['Mot de passe oublié ?', 'Forgot your password?', 'Passwort vergessen?', '¿Ha olvidado su contraseña?'][index], exact: true }).click(); }
            if (mode === 'admin') await page.locator('#connexion button').filter({ hasText: ['Administration', 'Administration', 'Verwaltung', 'Administración'][index] }).first().click();
            const source = await page.locator('#connexion').innerText();
            if (locale !== 'fr') assert.ok(!source.includes('Veuillez patienter') && !source.includes('Mot de passe oublié'), mode);
          }
        }
      }
      await check('/espace-client/demo');
      await page.locator('.cp-demo-login .cp-button').click();
      for (const section of ['', 'comptes', 'transactions', 'depots', 'retraits', 'virements', 'beneficiaires', 'cartes', 'credits', 'messages', 'documents', 'profil', 'securite']) {
        if (section) { await page.locator(`.cp-sidebar a[href="/espace-client/demo/${section}"]`).first().click(); await page.waitForURL(`**/espace-client/demo/${section}`); }
        await page.locator('.cp-content').waitFor();
        assert.equal(await page.locator('.hf-language').count(), 1);
        assert.ok(await page.locator('.hf-language button[aria-pressed=true]').isVisible());
        const french = await page.locator('.cp-content').evaluate((element, { catalog, index }) => {
          const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT), result = [];
          let node;
          while ((node = walker.nextNode())) {
            if (['SCRIPT', 'STYLE', 'OPTION'].includes(node.parentElement?.tagName)) continue;
            const value = node.textContent.trim();
            if (value.length > 2 && catalog[value] && catalog[value][index] !== value) result.push(value);
          }
          return [...new Set(result)];
        }, { catalog, index: index - 1 });
        if (locale !== 'fr' && french.length) untranslated.push({ path: 'demo/' + section, missed: french });
        if (section === 'messages') {
          await page.getByRole('button', { name: ['Vérifier mon retrait ↗', 'Check my withdrawal ↗', 'Meine Auszahlung prüfen ↗', 'Verificar mi retirada ↗'][index] }).click();
          await page.locator('dialog[open]').waitFor();
          await page.keyboard.press('Escape');
        }
        for (const width of [320, 375, 1366]) {
          await page.setViewportSize({ width, height: 900 });
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2), `${locale}/${section}: overflow ${width}`);
        }
      }
      report.locales.push({ locale, pages: 7, clientSections: 13, untranslated });
      assert.deepEqual(errors, [], locale + ': runtime errors');
      assert.deepEqual(untranslated, [], locale + ': untranslated application copy');
      await context.close();
    }
    // Exercise the actual server action, rather than just seeding the locale cookie.
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    const bodies = [];
    page.on('request', request => { if (request.method() !== 'GET') bodies.push(request.postData() || ''); });
    await page.goto(root + '/demande');
    await page.locator('#lastName').fill('I18N_PRIVATE_TEST_8472');
    await page.locator('.hf-language button[data-locale=de]').focus();
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.documentElement.lang === 'de');
    await page.waitForFunction(() => !document.querySelector('.hf-language button').disabled);
    assert.equal(await page.locator('#lastName').inputValue(), 'I18N_PRIVATE_TEST_8472');
    assert.ok(!bodies.some(body => body.includes('I18N_PRIVATE_TEST_8472')), 'form data must not leave the browser');
    const cookies = await context.cookies();
    const preference = cookies.find(cookie => cookie.name === 'hf_locale');
    assert.equal(preference.value, 'de'); assert.equal(preference.httpOnly, true); assert.equal(preference.path, '/');
    await page.goto(root + '/espace-client');
    assert.equal(await page.locator('html').getAttribute('lang'), 'de');
    await page.reload();
    assert.equal(await page.locator('html').getAttribute('lang'), 'de');
    report.persistence = true; report.localForm = true;
    await page.emulateMedia({ media: 'print' });
    assert.equal(await page.locator('.hf-language').isVisible(), false, 'flags hidden when printing');
    await context.close();
  } finally {
    await browser.close();
    fs.mkdirSync('.cache/i18n', { recursive: true });
    fs.writeFileSync('.cache/i18n/browser-evidence.json', JSON.stringify(report, null, 2) + '\n');
  }
  console.log('PASS: FR/EN/DE/ES, public pages, login/signup/recovery/admin selector, 13 client sections, mobile/desktop, cookie persistence and local form privacy.');
})().catch(error => { console.error(error); process.exitCode = 1; });
