#!/usr/bin/env node
/**
 * Visual regression for the public site (ADR 0003: public pages must stay pixel-identical).
 *
 *   node scripts/visual.mjs capture <base-url> <out-dir>
 *   node scripts/visual.mjs compare <baseline-dir> <current-dir> [diff-dir]
 *
 * `capture` takes a full-page screenshot of every public route, at 375, 768 and 1440 px,
 * in PT and EN, plus the mobile menu open. Time, animations and lazy images are pinned so
 * two captures of the same site are identical. `compare` exits with 1 if any pixel differs.
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';
import { news } from '../src/content/site.ts';

const WIDTHS = [375, 768, 1440];
const LANGS = ['pt', 'en'];
/** Every capture sees the same moment, so dates, the footer year and the countdown never move. */
const FIXED_TIME = '2026-12-10T12:00:00Z';
const LANG_KEY = 'vouga_lang';
/** Pin rasterisation to the CPU, grayscale antialiasing and sRGB so text renders the same every run. */
const CHROMIUM_ARGS = ['--disable-gpu', '--disable-lcd-text', '--font-render-hinting=none', '--force-color-profile=srgb'];

const ROUTES = [
  '/',
  '/campeonato',
  '/programa',
  '/frota',
  '/informacao-velejadores',
  '/faq',
  '/sede',
  '/logistica',
  '/alojamento',
  '/noticias',
  ...news.map((n) => `/noticias/${n.slug}`),
  '/galeria',
  '/parceiros',
  '/contacto',
  '/patrocinio',
  '/inscricoes',
  '/documentos',
  '/resultados',
  '/pagina-que-nao-existe',
];

const shotName = (route, lang, width, suffix = '') =>
  `${route === '/' ? 'home' : route.slice(1).replaceAll('/', '__')}${suffix}.${lang}.${width}.png`;

async function settle(page) {
  // Lazy images below the fold would otherwise be blank in a full-page shot.
  await page.evaluate(async () => {
    for (const img of document.images) img.loading = 'eager';
    await Promise.all(
      [...document.images].map((img) =>
        img.complete
          ? null
          : new Promise((r) => {
              img.addEventListener('load', r, { once: true });
              img.addEventListener('error', r, { once: true });
            }),
      ),
    );
    await document.fonts.ready;
  });
  await page.waitForLoadState('networkidle');
}

/** Every screenshot of one language × width, taken in a fresh browser. Returns file name → PNG bytes. */
async function shootJob(baseUrl, lang, width) {
  const shots = new Map();
  const browser = await chromium.launch({ args: CHROMIUM_ARGS });
  const context = await browser.newContext({
    viewport: { width, height: 900 },
    deviceScaleFactor: 1,
    reducedMotion: 'reduce',
    locale: 'pt-PT',
    timezoneId: 'Europe/Lisbon',
  });
  // Language lives in localStorage on the Vite site and in a cookie after the migration: set both.
  await context.addCookies([{ name: LANG_KEY, value: lang, url: baseUrl }]);
  await context.addInitScript(([k, v]) => localStorage.setItem(k, v), [LANG_KEY, lang]);
  // Protected Vercel previews: trade the automation bypass secret for Vercel's bypass cookie once,
  // instead of a header on every request (which would also go to Google Fonts and break CORS).
  const bypass = process.env.VERCEL_AUTOMATION_BYPASS_SECRET;
  if (bypass) {
    await context.request.get(baseUrl + '/', {
      headers: { 'x-vercel-protection-bypass': bypass, 'x-vercel-set-bypass-cookie': 'true' },
    });
  }
  const page = await context.newPage();
  await page.clock.setFixedTime(FIXED_TIME);

  for (const route of ROUTES) {
    await page.goto(baseUrl + route, { waitUntil: 'load' });
    await settle(page);
    shots.set(shotName(route, lang, width), await page.screenshot({ fullPage: true, animations: 'disabled', caret: 'hide' }));
  }
  if (width < 1280) {
    await page.goto(baseUrl + '/', { waitUntil: 'load' });
    await settle(page);
    await page.getByRole('button', { name: 'Menu' }).click();
    shots.set(shotName('/', lang, width, '__menu'), await page.screenshot({ animations: 'disabled', caret: 'hide' }));
  }
  await browser.close();
  return shots;
}

const sameShots = (a, b) => a.size === b.size && [...a].every(([name, buf]) => b.get(name)?.equals(buf));

async function capture(baseUrl, outDir) {
  mkdirSync(outDir, { recursive: true });
  for (const lang of LANGS) {
    for (const width of WIDTHS) {
      // Now and then Chromium renders a whole browser session's text a hair lighter (invisible, but not
      // zero pixels). It is a property of the browser session, not of the site, so each job is shot in two
      // fresh browsers and, if they disagree, a third casts the deciding vote. A real change to the site
      // shows up in every session and is never voted away. Jobs run one at a time: in parallel it happens more.
      const first = await shootJob(baseUrl, lang, width);
      const second = await shootJob(baseUrl, lang, width);
      let chosen = first;
      if (!sameShots(first, second)) {
        const third = await shootJob(baseUrl, lang, width);
        chosen = sameShots(third, first) ? first : sameShots(third, second) ? second : null;
        console.log(`  ${lang} ${width}px: sessões diferentes, desempate ${chosen ? 'resolvido' : 'sem maioria'}`);
        if (!chosen) throw new Error(`${lang} ${width}px: três sessões do browser deram três resultados diferentes`);
      }
      for (const [name, buf] of chosen) writeFileSync(join(outDir, name), buf);
    }
  }
  console.log(`${readdirSync(outDir).filter((f) => f.endsWith('.png')).length} capturas em ${outDir}`);
}

function compare(baseDir, curDir, diffDir = join(curDir, '..', 'diff')) {
  mkdirSync(diffDir, { recursive: true });
  const names = [...new Set([...readdirSync(baseDir), ...readdirSync(curDir)])].filter((f) => f.endsWith('.png')).sort();
  const failures = [];
  for (const name of names) {
    const a = join(baseDir, name);
    const b = join(curDir, name);
    if (!existsSync(a) || !existsSync(b)) {
      failures.push(`${name}: só existe em ${existsSync(a) ? 'baseline' : 'current'}`);
      continue;
    }
    const imgA = PNG.sync.read(readFileSync(a));
    const imgB = PNG.sync.read(readFileSync(b));
    if (imgA.width !== imgB.width || imgA.height !== imgB.height) {
      failures.push(`${name}: tamanho ${imgA.width}x${imgA.height} → ${imgB.width}x${imgB.height}`);
      continue;
    }
    const diff = new PNG({ width: imgA.width, height: imgA.height });
    const n = pixelmatch(imgA.data, imgB.data, diff.data, imgA.width, imgA.height, { threshold: 0, includeAA: true });
    if (n > 0) {
      writeFileSync(join(diffDir, name), PNG.sync.write(diff));
      failures.push(`${name}: ${n} píxeis diferentes`);
    }
  }
  if (failures.length) {
    console.log(`✗ ${failures.length} de ${names.length} capturas diferem (diffs em ${diffDir}):`);
    for (const f of failures) console.log('  ' + f);
    process.exit(1);
  }
  console.log(`✓ ${names.length} capturas iguais ao píxel`);
}

const [cmd, ...args] = process.argv.slice(2);
if (cmd === 'capture' && args.length === 2) await capture(args[0].replace(/\/$/, ''), args[1]);
else if (cmd === 'compare' && args.length >= 2) compare(...args);
else {
  console.error('uso: visual.mjs capture <base-url> <out-dir> | compare <baseline-dir> <current-dir> [diff-dir]');
  process.exit(2);
}
