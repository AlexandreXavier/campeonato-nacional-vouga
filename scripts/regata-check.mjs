import { chromium, firefox, webkit } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
const app = process.argv[2] || 'http://localhost:5273',
  out = process.argv[3] || 'visual/regata';
const engine = process.env.BROWSER || 'chromium',
  flat = !!process.env.FLAT,
  pt = process.env.LANG_SITE !== 'en';
const browser = await { chromium, firefox, webkit }[engine].launch(
  engine === 'chromium' ? { args: ['--enable-unsafe-swiftshader'] } : { headless: engine !== 'firefox' },
);
console.log(engine, browser.version());
const lang = (a, b) => (pt ? a : b);
const width = Number(process.env.WIDTH || 1440);
const p = await browser.newPage({ viewport: { width, height: width < 600 ? 844 : 900 }, acceptDownloads: true });
const errors = [];
p.setDefaultTimeout(60000);
p.on('pageerror', (e) => errors.push(e.message));
await p.context().addCookies([{ url: app, name: 'vouga_lang', value: lang('pt', 'en') }]);
if (flat)
  await p.addInitScript(() => {
    const g = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (name, ...args) {
      if (name === 'webgl2') return null;
      return g.call(this, name, ...args);
    };
  });
const button = (pt, en) => p.getByRole('button', { name: lang(pt, en), exact: true }).last();
const click = async (a, b) => button(a, b).click();
const shot = async (n) => p.screenshot({ path: out + '/' + engine + '-' + width + '-' + n + '.png' });
const close = async () => p.keyboard.press('Escape');
try {
  await mkdir(out, { recursive: true });
  await p.goto(app + '/regata', { waitUntil: 'domcontentloaded' });
  await p.locator('.rg-intro').waitFor();
  if (!flat)
    await p.waitForFunction(
      () =>
        document.querySelector('.rg-view canvas').width !== 300 ||
        document.querySelector('.rg-intro small').innerText.includes('2D'),
    );
  await shot('intro');
  await click('Configurar Regata', 'Configure race');
  await p.locator('.rg-editor').waitFor();
  await click('Frota', 'Fleet');
  assert.equal(await p.locator('.rg-body .rg-check').count(), 19);
  await click('Todos', 'All');
  assert.equal(await p.locator('.rg-check input:checked').count(), 19);
  await click('Limpar', 'Clear');
  for (const x of (await p.locator('.rg-check input').all()).slice(0, 4)) await x.check();
  await click('Condições', 'Conditions');
  await p.locator('dialog select').last().selectOption('2');
  await click('Percurso', 'Course');
  await p.locator('dialog select').first().selectOption('1');
  await shot('custom');
  await p.locator('dialog .rg-primary').click();
  await p.locator('.rg-deck').waitFor();
  await click('Largada', 'Start');
  await shot('race');
  if (process.env.REQUIRE_3D) {
    const cameras = p.getByRole('combobox', { name: lang('Câmara', 'Camera') });
    assert.equal(await cameras.locator('option').count(), 8);
    for (let i = 1; i <= 7; i++) {
      await cameras.selectOption(String(i));
      await p.waitForTimeout(200);
    }
    await cameras.selectOption('0');
    await click('Mapa 2D', '2D map');
    await click('Ver em 3D', 'Show 3D');
  }
  assert.equal(await p.locator('.rg-board button').count(), 4);
  await click('Classificação virtual', 'Virtual standings');
  assert.equal(await p.locator('dialog tbody tr').count(), 4);
  await close();
  await click('Momentos da manga', 'Heat events');
  await p.locator('dialog .rg-item').last().click();
  await click('Pausa', 'Pause');
  await click('Análise tática', 'Tactical analysis');
  assert.equal(await p.locator('dialog table').count(), 2);
  await p.locator('dialog .rg-primary').click();
  await p.locator('dialog').waitFor({ state: 'hidden' });
  console.log('Training', p.url().includes('#r='));
  await click('Partilhar Regata', 'Share race');
  await click('Geral PNG', 'Overall PNG');
  const download = p.locator('dialog a[download]');
  await download.waitFor();
  const [file] = await Promise.all([p.waitForEvent('download'), download.click()]);
  await file.saveAs(out + '/ranking.png');
  await click('PNG', 'PNG');
  await p.locator('dialog a[download]:not([download*="ranking"])').waitFor();
  if (process.env.VIDEO) {
    await click('MP4', 'MP4');
    await p.locator('dialog a[download$=".mp4"]').waitFor({ timeout: 400000 });
    const [movie] = await Promise.all([p.waitForEvent('download'), download.click()]);
    await movie.saveAs(out + '/race.mp4');
    console.log('MP4 OK');
  }
  await close();
  const href = p.url();
  await p.goto(app + '/regata', { waitUntil: 'domcontentloaded' });
  await p.reload();
  await click('Rever Regata', 'Replay race');
  assert((await p.locator('dialog .rg-item').count()) >= 2);
  await p.locator('dialog .rg-item').first().click();
  await p.locator('.rg-deck').waitFor();
  assert.equal(p.url(), href);
  await click('Transmissão', 'Broadcast');
  const fleet = p.locator('dialog select').first();
  const choice = await fleet.locator('option').nth(2).innerText();
  await fleet.selectOption({ index: 2 });
  const link = await p.locator('dialog a[href^="/jogo"]').getAttribute('href');
  assert.equal(new URLSearchParams(link.split('#')[1]).get('boat'), await fleet.inputValue());
  await p.goto(app + link);
  await p.locator('.rg-helm').waitFor();
  assert.equal(await p.locator('.rg-helm').getAttribute('aria-label'), choice.split(' · ')[0]);
  await p.keyboard.down('ArrowLeft');
  await p.waitForTimeout(600);
  await p.keyboard.up('ArrowLeft');
  await shot('helm');
  await p.locator('.rg-helm a').click();
  await p.locator('.rg-deck').waitFor();
  assert.equal(await p.locator('.rg-board button[aria-pressed=true] span').innerText(), choice.split(' · ')[0]);
  if (process.env.WEATHER) {
    await p.goto(app + '/regata?model=icon_eu&at=' + Math.floor(Date.now() / 1000));
    await p.locator('dialog').waitFor();
    assert.equal(await p.locator('dialog select').last().inputValue(), 'icon_eu');
    await p.locator('dialog .rg-primary').click();
    await p.locator('.rg-deck').waitFor();
    assert.match(await p.locator('.rg-source').innerText(), /ICON-EU/);
    const replay = p.url();
    let weatherReads = 0;
    await p.route('**/api/condicoes/**', (route) => {
      weatherReads++;
      return route.abort();
    });
    await p.reload();
    await p.locator('.rg-deck').waitFor();
    assert.equal(p.url(), replay);
    assert.equal(weatherReads, 0);
    console.log('ICON-EU replay OK');
  }
  assert.deepEqual(errors, []);
  console.log('Regata OK', width, lang('pt', 'en'));
} catch (e) {
  await shot('error').catch(() => {});
  console.error(String(e).slice(0, 550), errors.slice(0, 4));
  process.exitCode = 1;
} finally {
  await browser.close();
}
