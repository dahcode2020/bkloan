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
      assert.equal(await page.locator('.hf-card-add-dialog').count(), 0, 'association form is not inline');
      assert.equal(await page.locator('.hf-reference-card').count(), 1, 'supplied design used for preview');
      assert.equal(await page.locator('.hf-card-fictional-cvv').count(), 0, 'fictional details hidden before opening');
      assert.ok(!(await page.locator('.cp-content').innerText()).includes('0000 0000 1234 4242'));
      const trigger = page.locator('.hf-card-preview-trigger');
      const started = Date.now();
      await trigger.focus(); await page.keyboard.press('Enter');
      const dialog = page.locator('.hf-card-detail-dialog');
      await dialog.waitFor({ state: 'visible' });
      assert.doesNotMatch(await dialog.innerText(), /\b(?:fictifs?|fictives?|fictional|fiktiv[a-z]*|fictici[oa]s?)\b/iu);
      assert.ok((await dialog.innerText()).includes('Camille Exemple'));
      assert.ok((await dialog.innerText()).includes('12/2029'));
      assert.ok((await dialog.innerText()).includes('0000 0000 1234 4242'));
      assert.equal(await dialog.locator('.hf-card-fictional-cvv strong').innerText(), '123');
      assert.ok(await dialog.evaluate(element => element.contains(document.activeElement)), 'focus inside modal');
      assert.ok(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth + 2), 'no dialog overflow');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2), 'no page overflow');
      if (locale === 'fr') {
        await page.waitForTimeout(58_000);
        assert.ok(await dialog.isVisible(), 'still visible before the full minute');
        await dialog.waitFor({ state: 'detached', timeout: 10_000 });
        assert.ok(Date.now() - started >= 60_000, 'one full minute elapsed');
        assert.equal(await page.locator('.hf-card-fictional-cvv').count(), 0);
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
      assert.equal(await page.locator('.hf-card-fictional-cvv').count(), 0);
      assert.ok(await trigger.evaluate(element => element === document.activeElement));
      await page.locator('.hf-card-add>button').click();
      const add=page.locator('.hf-card-add-dialog');await add.waitFor({state:'visible'});
      assert.doesNotMatch(await add.innerText(), /\b(?:fictifs?|fictives?|fictional|fiktiv[a-z]*|fictici[oa]s?)\b/iu);
      const form=add.locator('form');
      assert.equal(await form.locator('fieldset').evaluate(element => element.disabled), true, 'read-only demo');
      assert.deepEqual(await form.locator('[name]').evaluateAll(elements=>elements.map(element=>element.name).sort()),['request_id','issuer','fictional_number','fictional_cvv','expiry_month','expiry_year','currency','appearance','fictional_confirmation'].sort());
      assert.equal(await form.locator('[name=fictional_number]').getAttribute('pattern'),'0000[0-9]{12}');
      assert.equal(await form.locator('[name=fictional_cvv]').getAttribute('maxlength'),'3');
      assert.ok(await add.evaluate(element=>element.scrollWidth<=element.clientWidth+2),'no popup overflow');
      await page.keyboard.press('Escape');await add.waitFor({state:'detached'});
      assert.equal(await page.locator('[name=fictional_number]').count(),0,'form values removed when closed');
      assert.equal(posts.length, 0, 'preview/demo does not transmit data');
      assert.deepEqual(errors, []); report.locales.push(locale);
      await context.close();
    }
    const context=await browser.newContext({viewport:{width:1366,height:900},reducedMotion:'reduce'});
    const page=await context.newPage();const adminErrors=[];page.on('pageerror',e=>adminErrors.push(e.message));
    await page.goto(root+'/demo-admin/cartes');
    await page.getByRole('button',{name:'Préremplir',exact:true}).first().click();
    await page.getByRole('button',{name:'Entrer dans la démonstration'}).click();
    await page.locator('.hf-card-preview-trigger').click();
    const adminDialog=page.locator('.hf-card-detail-dialog');await adminDialog.waitFor({state:'visible'});
    assert.ok((await adminDialog.innerText()).includes('0000 0000 1234 4242'));
    assert.equal(await adminDialog.locator('.hf-card-fictional-cvv strong').innerText(),'123');
    await page.keyboard.press('Escape');await adminDialog.waitFor({state:'detached'});
    assert.deepEqual(adminErrors,[]);report.admin=true;await context.close();
  } finally {
    await browser.close();
    fs.mkdirSync('.cache/cards', { recursive: true });
    fs.writeFileSync('.cache/cards/browser-evidence.json', JSON.stringify(report, null, 2) + '\n');
  }
  console.log('PASS: card preview in four languages; real 60-second reveal, expiry after delayed timer, reopen/Escape/focus, responsive layout, masked previews matching the card design, association popup, admin preview, no pre-open full fictional details or transmission, disabled demo form.');
})().catch(error => { console.error(error); process.exitCode = 1; });
