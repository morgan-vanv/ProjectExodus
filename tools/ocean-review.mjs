// Run on the standalone game. Inject all inspection hooks into a disposable
// copy, never the playable build. Clocks, saves and actions are local to each page.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch } from './shot.mjs';

export async function review(path, hooks, run) {
  const { PREVIEW = 'preview.html', OUT = path, TIERS = 'low,balanced,high' } = process.env;
  mkdirSync(OUT, { recursive: true });
  const html = readFileSync(PREVIEW, 'utf8').replace(
    'window.__tidefall = {',
    `window.__tidefall = {
    drainEvents, loadGame, topY, rayPick: pick,
    hold() { speed = 0; camGo = null; paused = true; },
    seek(seconds) { time = seconds; },
    ${hooks}`,
  );
  const errors = [],
    browser = await launch();
  try {
    for (const [seed, map] of [
      [3645, 'island'],
      [505, 'ridge'],
    ])
      for (const tier of TIERS.split(',')) {
        const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
        page.on('pageerror', e => errors.push(e.message));
        page.on('console', m => {
          if (m.type() === 'error' && !m.text().includes('net::ERR_')) errors.push(m.text());
        });
        await page.route('**/*', r =>
          r.request().isNavigationRequest() ? r.fulfill({ contentType: 'text/html', body: html }) : r.abort(),
        );
        await page.addInitScript(clock, seed);
        await page.goto('https://ocean.invalid/game.html');
        const { sheet, records, failures } = await page.evaluate(run, { map, tier });
        const name = OUT + '/' + seed + '-' + tier;
        writeFileSync(name + '.webp', Buffer.from(sheet.split(',')[1], 'base64'));
        writeFileSync(name + '.json', JSON.stringify(records, null, 2));
        errors.push(...failures.map(x => seed + ' ' + tier + ' ' + x));
        console.log(seed, tier, records.length, 'views', failures);
        await page.close();
      }
  } finally {
    await browser.close();
  }
  assert.deepEqual(errors, []);
}
function clock(seed) {
  window.TIDEFALL_SEED = seed;
  window.TIDEFALL_CALM = true;
  let now = 0,
    rng = seed;
  const pending = [];
  performance.now = () => now;
  Math.random = () => (rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0) / 4294967296;
  window.requestAnimationFrame = f => pending.push(f);
  window.step = (n = 1) => {
    const T = window.__tidefall;
    T.drainEvents();
    T.hold();
    const view = document.getElementById('view'),
      gl = view.getContext('webgl2') || view.getContext('webgl'),
      px = new Uint8Array(4);
    while (n--) {
      now += 100;
      pending.splice(0).forEach(f => f(now));
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    }
  };
}
