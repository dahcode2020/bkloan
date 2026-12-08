/* Local production browser test; same isolated dependencies as scripts/i18n/browser-check.cjs. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root = process.env.I18N_BASE_URL || 'http://127.0.0.1:3001';
(async () => {
  const { default: binary } = await import(process.env.CHROMIUM_MODULE || '@sparticuz/chromium');
  const browser = await chromium.launch({ executablePath: await binary.executablePath(), args: binary.args.filter(arg => !['--disable-web-security', '--allow-running-insecure-content'].includes(arg)), headless: true });
  const report = { remoteTests: false, locales: [], fullMinute: false, elapsedWhileClosed: false, errors: [] };
  try {
    for (const [index, locale] of ['fr', 'en', 'de', 'es'].entries()) {
      const context = await browser.newContext({ viewport: { width: [375, 1366, 320, 375][index], height: 900 }, reducedMotion: 'reduce' });
      await context.addCookies([{ name: 'hf_locale', value: locale, url: root }]);
      const page = await context.newPage(), errors = [], posts = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('request', request => { if (request.method() !== 'GET') posts.push(request.url()); });
      if (locale === 'en') await page.clock.install();
      await page.goto(root + '/espace-client/demo/cartes');
      await page.locator('.cp-demo-login .cp-button').click();
      await page.locator('.hf-card-preview-trigger').waitFor();
      const form = page.locator('form').filter({ has: page.locator('input[name=last4]') });
      assert.equal(await form.locator('fieldset').evaluate(element => element.disabled), true, 'read-only demo');
      assert.deepEqual(await form.locator('[name]').evaluateAll(elements => elements.map(element => element.name).sort()), ['currency', 'expiry_month', 'expiry_year', 'issuer', 'last4', 'request_id'].sort());
      assert.equal(await form.locator('input[name=last4]').getAttribute('maxlength'), '4');
      assert.equal(await page.locator('.hf-reference-card').count(), 0, 'no details in the DOM before opening');
      const trigger = page.locator('.hf-card-preview-trigger');
      const started = Date.now();
      await trigger.focus(); await page.keyboard.press('Enter');
      const dialog = page.locator('.hf-card-detail-dialog');
      await dialog.waitFor({ state: 'visible' });
      assert.ok((await dialog.innerText()).includes('Camille Exemple'));
      assert.ok((await dialog.innerText()).includes('12/2029'));
      assert.ok((await dialog.innerText()).includes('4242'));
      assert.ok(await dialog.evaluate(element => element.contains(document.activeElement)), 'focus inside modal');
      assert.ok(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth + 2), 'no dialog overflow');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2), 'no page overflow');
      if (locale === 'fr') {
        await page.waitForTimeout(58_000);
        assert.ok(await dialog.isVisible(), 'still visible before the full minute');
        await dialog.waitFor({ state: 'detached', timeout: 10_000 });
        assert.ok(Date.now() - started >= 60_000, 'one full minute elapsed');
        assert.equal(await page.locator('.hf-reference-card').count(), 0);
        assert.ok(await trigger.evaluate(element => element === document.activeElement), 'focus restored');
        report.fullMinute = true;
        await trigger.click(); await dialog.waitFor({ state: 'visible' });
      }
      if (locale === 'en') {
        // Delayed/background timers must use the absolute deadline, not a decremented counter.
        await page.clock.fastForward(65_000);
        await dialog.waitFor({ state: 'detached' });
        report.elapsedWhileClosed = true;
        await trigger.click(); await dialog.waitFor({ state: 'visible' });
      }
      await page.keyboard.press('Escape'); await dialog.waitFor({ state: 'detached' });
      assert.equal(await page.locator('.hf-reference-card').count(), 0);
      assert.ok(await trigger.evaluate(element => element === document.activeElement));
      assert.equal(posts.length, 0, 'preview/demo does not transmit data');
      assert.deepEqual(errors, []); report.locales.push(locale);
      await context.close();
    }
  } finally {
    await browser.close();
    fs.mkdirSync('.cache/cards', { recursive: true });
    fs.writeFileSync('.cache/cards/browser-evidence.json', JSON.stringify(report, null, 2) + '\n');
  }
  console.log('PASS: card preview in four languages; real 60-second reveal, expiry after delayed timer, reopen/Escape/focus, responsive layout, no pre-open details or transmission, disabled demo form.');
})().catch(error => { console.error(error); process.exitCode = 1; });
