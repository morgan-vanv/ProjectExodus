// Run on an idle GPU. MORGAN and PREVIEW are separately built portable games.
// Only disposable browser contexts get the camera, simulation speed and reload hooks.
import assert from 'node:assert/strict';
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { launch } from './shot.mjs';

const { MORGAN, PREVIEW = 'dist/Tidefall.html', OUT = 'dist/pacing', SMOKE } = process.env;
assert(MORGAN, 'Set MORGAN to the matching dist/Tidefall.html');
const builds = [MORGAN, PREVIEW].map(file => {
  const source = readFileSync(file, 'utf8');
  const html = source.replace('window.__tidefall = {', 'window.__tidefall = { loadGame, rate: v => { camGo = null; speed = v; },');
  assert(html !== source, 'Missing browser hooks');
  return { html, hash: createHash('sha256').update(source).digest('hex') };
});
mkdirSync(OUT, { recursive: true });
const log = OUT + (SMOKE ? '/smoke.jsonl' : '/runs.jsonl');
// With RESUME=1 reuse only complete samples from this exact pair and script.
const experiment = createHash('sha256')
  .update(readFileSync(new URL(import.meta.url)))
  .update(builds.map(b => b.hash).join())
  .digest('hex');
const done =
  process.env.RESUME && existsSync(log)
    ? readFileSync(log, 'utf8')
        .split('\n')
        .filter(Boolean)
        .map(line => JSON.parse(line))
    : [];
const browser = await launch();
try {
  for (let round = 0; round < (SMOKE ? 1 : 3); round++) {
    for (const tier of ['low', 'balanced']) {
      for (const i of round % 2 ? [1, 0] : [0, 1]) {
        const version = i ? 'candidate' : 'morgan';
        if (done.some(row => row.experiment === experiment && row.version === version && row.round === round + 1 && row.tier === tier))
          continue;
        const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        page.on('console', m => {
          if (m.type() === 'error' && !/net::ERR_/.test(m.text())) errors.push(m.text());
        });
        await page.route('**/*', r =>
          r.request().isNavigationRequest() ? r.fulfill({ contentType: 'text/html', body: builds[i].html }) : r.abort(),
        );
        await page.addInitScript(() => {
          window.TIDEFALL_CALM = true;
          window.TIDEFALL_SEED = 3645;
          let rng = 3645;
          Math.random = () => (rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0) / 4294967296;
        });
        await page.goto('https://fixture.invalid/game.html');
        const result = await page.evaluate(measure, { tier, duration: SMOKE ? 4000 : 60000 });
        const report = { experiment, version, hash: builds[i].hash, round: round + 1, tier, ...result, errors };
        console.log(report.version, tier, report.sha, report.ms, report.stalls, report.counts, report.memory);
        assert.deepEqual(errors, []);
        assert.equal(report.sites, 90);
        assert(report.storm && report.frames > 0 && report.ticks > 0, 'Expected live storm and animation');
        assert.equal(report.counts.length, 3);
        for (const sample of report.memory.slice(2)) assert.deepEqual(sample, report.memory[1], 'Resource count changed after warm-up');
        appendFileSync(log, JSON.stringify(report) + '\n');
        await page.close();
      }
    }
  }
} finally {
  await browser.close();
}

async function measure({ tier, duration }) {
  const byId = id => document.getElementById(id);
  const next = () => new Promise(resolve => requestAnimationFrame(resolve));
  const gfx = byId('gfxBtn');
  for (let i = 0; i < 3 && !gfx.textContent.endsWith(tier); i++) gfx.click();
  if (!gfx.textContent.endsWith(tier)) throw Error('Quality unavailable');
  byId('beginBtn').click();
  byId('mapGo').click();
  const T = window.__tidefall,
    { st, S, cam } = T;
  T.settle();
  T.rate(0);
  if (st.seed !== 3645) throw Error('Wrong island');
  // Use the perf.mjs placement order. Reserve its last site for the timed build.
  for (const key in S.TECH) if (key !== 'grid') st.tech[key] = true;
  st.pop = 160;
  let r = 7,
    build;
  const rnd = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let k = 0; k < 700 && !build; k++) {
    for (const key in st.res) st.res[key] = 5000;
    const type = S.BUILD_ORDER[Math.floor(rnd() * S.BUILD_ORDER.length)];
    const tiles = st.list.filter(t => S.canPlace(st, type, t).ok);
    if (!tiles.length) continue;
    const tile = tiles[Math.floor(rnd() * tiles.length)];
    if (st.bld.length === 89) build = { type, tile };
    else if (!S.place(st, type, tile)) throw Error('Fixture placement failed');
  }
  if (!build) throw Error('Not enough sites');
  const gl = byId('view').getContext('webgl2') || byId('view').getContext('webgl');
  const ext = gl.getExtension('WEBGL_debug_renderer_info');
  const gpu = ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
  const orbit = p => {
    cam.theta = 0.55 + p * 2 * Math.PI;
    cam.phi = 0.9;
    cam.dist = 56;
    cam.target.set(0, 1.1, 0.8);
  };
  const warm = await next();
  for (let elapsed = 0; elapsed < 4000; elapsed = (await next()) - warm) orbit(elapsed / 4000);
  orbit(0);
  const intervals = [],
    counts = [];
  let built = false,
    weather = false,
    storm = false;
  T.perf(true);
  T.rate(1);
  const start = await next();
  let now = start;
  while (now - start < duration) {
    const p = (now - start) / duration;
    orbit(p);
    if (p >= 0.1 && !built) {
      T.setTool(build.type);
      if (!S.place(st, build.type, build.tile)) throw Error('Timed build failed');
      built = true;
    }
    if (p >= 0.2 && built && T.tray.tool) T.setTool(null);
    if (p >= 0.4 && !weather) {
      const failure = S.devEvent(st, 'storm');
      if (failure) throw Error(failure);
      weather = true;
    }
    if (st.fx.storm && st.surge > 0) storm = true;
    if (p > [0.33, 0.8, 0.98][counts.length]) {
      const { calls, tris } = T.perf();
      counts.push([calls, tris]);
    }
    const stamp = await next();
    intervals.push(stamp - now);
    now = stamp;
  }
  const { frames, ticks } = T.perf();
  T.rate(0);
  T.save();
  const memory = [];
  for (let i = 0; i < 5; i++) {
    if (!T.loadGame()) throw Error('Reload failed');
    T.rate(0);
    orbit(0);
    for (let f = 0; f < 6; f++) await next();
    const { geometries, textures } = T.perf();
    memory.push([geometries, textures]);
  }
  intervals.sort((a, b) => a - b);
  return {
    sha: window.BUILD.sha,
    gpu,
    dpr: devicePixelRatio,
    size: [gl.drawingBufferWidth, gl.drawingBufferHeight],
    duration: now - start,
    build: [build.type, build.tile.i],
    sites: T.st.bld.length,
    frames,
    ticks,
    storm,
    counts,
    memory,
    ms: [0.5, 0.95].map(q => +intervals[Math.ceil(intervals.length * q) - 1].toFixed(2)),
    stalls: intervals.filter(t => t > 50).length,
  };
}
