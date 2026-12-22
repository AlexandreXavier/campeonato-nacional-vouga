import { chromium, firefox } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

const base = process.argv[2] || 'http://localhost:5274';
const out = process.argv[3] || 'visual/conditions';
await mkdir(out, { recursive: true });
const useFirefox = process.env.BROWSER === 'firefox';
const browser = useFirefox
  ? await firefox.launch({ headless: false })
  : await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
console.log(browser.browserType().name(), browser.version());
const errors = [];
async function setup(width, height, lang = 'pt', noGL = false) {
  const context = await browser.newContext({
    viewport: { width, height },
    locale: 'pt-PT',
    timezoneId: 'America/New_York',
    acceptDownloads: true,
  });
  if (process.env.VERCEL_AUTOMATION_BYPASS_SECRET)
    await context.request.get(base, {
      headers: {
        'x-vercel-protection-bypass': process.env.VERCEL_AUTOMATION_BYPASS_SECRET,
        'x-vercel-set-bypass-cookie': 'true',
      },
    });
  await context.addCookies([{ name: 'vouga_lang', value: lang, url: base }]);
  const page = await context.newPage();
  page.setDefaultTimeout(22000);
  page.on('pageerror', (err) => errors.push(err.message));
  let staleFirstRead = false;
  if (noGL) {
    // Simulate the cached packet returned on the first visit after a long break.
    await page.route('**/api/condicoes/icon_eu', async (route) => {
      const response = await route.fetch();
      const packet = await response.json();
      if (!staleFirstRead) {
        packet.updated -= 4 * 3600;
        staleFirstRead = true;
      }
      await route.fulfill({ response, json: packet });
    });
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (name, ...args) {
        return name.startsWith('webgl') ? null : original.call(this, name, ...args);
      };
    });
  }
  await page.goto(base + '/condicoes', { waitUntil: 'domcontentloaded' });
  await page.locator('.wx').waitFor();
  assert.equal(await page.locator('html').getAttribute('lang'), lang === 'en' ? 'en' : 'pt-PT');
  await page.locator('.wx-stamp b').filter({ hasText: /\d/ }).waitFor();
  await page.locator('.wx-stage .wx-loading').waitFor({ state: 'hidden', timeout: 45000 });
  if (!noGL) assert.equal(await page.locator('.wx-lost').count(), 0);
  return page;
}
const shot = (name, p) => p.screenshot({ path: out + '/' + name + '.png' });
try {
  if (!process.env.LAYOUTS_ONLY) {
    const page = await setup(1440, 900);
    const click = (s) => page.locator(s).first().click();
    const close = () => page.keyboard.press('Escape');
    const button = (name) => page.getByRole('button', { name, exact: true }).first().click();

    await page.waitForTimeout(800);
    await shot('desktop', page);
    const readings = [];
    for (const model of [
      'icon_eu',
      'ecmwf_ifs',
      'ukmo_global_deterministic_10km',
      'meteofrance_arpege_europe',
      'gfs_seamless',
    ]) {
      await page.locator('.wx-model select').selectOption(model);
      await page.locator('.wx-target').filter({ hasText: /\d/ }).waitFor({ state: 'attached' });
      readings.push(await page.locator('.wx-target').innerText());
    }
    console.log('Wind', readings);
    assert(new Set(readings).size > 1);
    for (const label of ['Corrente', 'Ondas', 'Vento']) await button(label);
    await button('Camadas e aparência');
    await button('Noite');
    for (const box of await page.locator('dialog input[type=checkbox]').all()) {
      await box.uncheck();
      await box.check();
    }
    await close();
    await shot('night', page);
    await button('Pesquisar local');
    await page.locator('dialog input').fill('sao jacinto');
    await page.locator('.wx-option').first().click();
    await page.locator('.wx-place').filter({ hasText: 'São Jacinto' }).waitFor();
    await button('Campo de regatas');
    await page.locator('.wx-place').filter({ hasText: 'Costa Nova' }).waitFor();
    await button('Reproduzir');
    await page.waitForTimeout(600);
    await button('Pausa');
    await click('.wx-now');
    await click('.wx-fc');
    assert.equal(await page.locator('dialog thead button').count(), 97);
    await shot('forecast', page);
    await page.locator('dialog thead button').nth(30).click();
    await click('.wx-station');
    await page.locator('dialog table').waitFor();
    await close();
    await button('Ecrã inteiro');
    await page.locator('.wx-full').waitFor();
    await close();
    await page.context().setOffline(true);
    await page.locator('.wx-error').waitFor();
    assert(
      await page
        .locator('.wx-big')
        .innerText()
        .then((s) => /\d/.test(s)),
    );
    await page.context().setOffline(false);
    await page.locator('.wx-error').waitFor({ state: 'hidden' });
    await page.context().grantPermissions([]);
    await button('Localização GPS');
    await page.locator('.wx-error').filter({ hasText: 'Localização indisponível' }).click();
    await page
      .context()
      .grantPermissions(useFirefox ? ['geolocation'] : ['geolocation', 'clipboard-read', 'clipboard-write']);
    await page.context().setGeolocation({ latitude: 40.633126, longitude: -8.747129 });
    const sent = [];
    page.on('request', (req) => sent.push(req.url() + ' ' + req.postData()));
    await button('Localização GPS');
    await page.locator('.wx-pin.gps').waitFor();
    await page.waitForTimeout(900);
    assert(!sent.some((s) => s.includes('40.633126') || s.includes('-8.747129')));
    await button('Partilhar');
    await page.locator('.wx-preview').waitFor();
    // Firefox requires an interactive paste prompt to read the system clipboard.
    if (useFirefox)
      await page.evaluate(() => {
        const write = navigator.clipboard.writeText.bind(navigator.clipboard);
        navigator.clipboard.writeText = async (value) => {
          await write(value);
          window.copiedView = value;
        };
      });
    await page.getByText('Copiar ligação desta vista').click();
    if (useFirefox) await page.waitForFunction(() => !!window.copiedView);
    const link = await page.evaluate(() => window.copiedView ?? navigator.clipboard.readText());
    assert(link.includes('model=gfs_seamless') && link.includes('at='));
    await page.locator('dialog select').first().selectOption('1:1');
    await page.locator('dialog select').last().selectOption('540');
    await page.locator('dialog button').filter({ hasText: 'PNG' }).click();
    const save = page.waitForEvent('download');
    await page.getByText('Descarregar vouga.png').click();
    await (await save).saveAs(out + '/share.png');
    const video = page.locator('dialog button').filter({ hasText: 'MP4' });
    if (await video.isEnabled()) {
      await video.click();
      const abort = page.locator('dialog button').filter({ hasText: 'Cancelar' });
      await page.waitForTimeout(900);
      if (await abort.count()) {
        await abort.click();
        await abort.waitFor({ state: 'hidden' });
        console.log('Video cancel OK');
      } else console.log('Video status', await page.locator('dialog [role=status]').innerText());
    }
    await close();
    await page.goto(link);
    await page.locator('.wx-model select').waitFor();
    assert.equal(await page.locator('.wx-model select').inputValue(), 'gfs_seamless');
    const canLoseContext = await page.evaluate(() => {
      const gl = document.querySelector('.wx-map canvas').getContext('webgl2');
      const ext = gl.getExtension('WEBGL_lose_context');
      if (!ext) return false;
      ext.loseContext();
      setTimeout(() => ext.restoreContext(), 1500);
      return true;
    });
    if (canLoseContext) {
      await page.locator('.wx-lost').waitFor();
      await page.locator('.wx-lost').waitFor({ state: 'hidden' });
      await page.locator('.wx-target').filter({ hasText: /\d/ }).waitFor({ state: 'attached' });
      console.log('Context restore OK');
    }
    await page.context().close();
  }
  for (const [width, height] of [
    [375, 812],
    [768, 1024],
    [1440, 900],
  ]) {
    for (const lang of ['pt', 'en']) {
      if (width === 1440 && lang === 'pt' && !process.env.LAYOUTS_ONLY) continue;
      console.log('Layout', lang, width);
      const p = await setup(width, height, lang);
      await p.waitForTimeout(550);
      await shot(lang + '-' + width, p);
      if (width < 1000) {
        const grip = p.locator('.wx-grip');
        await grip.click();
        await p.locator('.wx-sheet-1').waitFor();
        await grip.click();
        await p.locator('.wx-sheet-2').waitFor();
        await shot(lang + '-' + width + '-sheet', p);
        await grip.click();
        await p.setViewportSize({ width: height, height: width });
        await p.waitForTimeout(450);
        await shot(lang + '-' + width + '-landscape', p);
      }
      await p.context().close();
    }
  }
  const fallback = await setup(375, 812, 'pt', true);
  await fallback.locator('.wx-lost').waitFor();
  await fallback.locator('.wx-fc').click();
  await fallback.locator('dialog table').waitFor();
  console.log('No WebGL fallback OK');
  await fallback.context().close();
  assert.deepEqual(errors, []);
  console.log('Conditions OK');
} finally {
  await browser.close();
}
