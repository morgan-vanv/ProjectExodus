// Desktop only. Generate the two local saves with SWEEP=1 SEEDS=3645
// FIXTURES=dist/ocean/saves node tools/verify-opening.mjs. Run on an idle GPU.
// CHROME=/usr/bin/chromium NATIVE_GL=1 node tools/verify-desktop.mjs
import assert from 'node:assert/strict';
import { appendFileSync, mkdirSync, readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { launch } from './shot.mjs';

const {
  PREVIEW = 'dist/Tidefall.html',
  FIXTURES = 'dist/ocean/saves',
  OUT = 'dist/ocean/desktop',
  WIDTHS = '1280,1920',
  TIERS = 'low,balanced,high',
  SCENES = 'opening,late,dense,paused',
  WARM = '1200',
  SAMPLE = '4000',
} = process.env;
const html = readFileSync(PREVIEW, 'utf8');
const hash = createHash('sha256').update(html).digest('hex');
const source = html.replace(
  'window.__tidefall = {',
  `window.__tidefall = {
  restore(raw) {
    store.setItem(SAVE_KEY,raw);
    if(!loadGame()) throw Error('could not restore fixture');
    camGo=null;
    paused=false;
    speed=4;
    acc=saveAcc=0;
    syncCtl();
  },
  pauseStudy(){paused=true;syncCtl();},
  counters:PERF,`,
);
assert(source !== html, 'Missing test entry point');
const saves = Object.fromEntries(['opening', 'late'].map(name => [name, readFileSync(FIXTURES + '/' + name + '.json', 'utf8')]));
mkdirSync(OUT, { recursive: true });
const browser = await launch();
try {
  for (const width of WIDTHS.split(',').map(Number)) {
    const height = (width * 9) / 16;
    for (const tier of TIERS.split(',')) {
      const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1 });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', m => {
        if (m.type() === 'error' && !m.text().includes('net::ERR_')) errors.push(m.text());
      });
      await page.route('**/*', r =>
        r.request().isNavigationRequest() ? r.fulfill({ contentType: 'text/html', body: source }) : r.abort(),
      );
      await page.addInitScript(() => {
        window.TIDEFALL_CALM = true;
        window.TIDEFALL_SEED = 3645;
        let rng = 3645;
        Math.random = () => (rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0) / 4294967296;
      });
      await page.goto('https://fixture.invalid/game.html');
      const boot = await page.evaluate(prepare, tier);
      for (const scene of SCENES.split(',')) {
        const raw = saves[scene] || boot.dense;
        assert(['opening', 'late', 'dense', 'paused'].includes(scene));
        const sample = await page.evaluate(measure, { raw, scene, warm: +WARM, duration: +SAMPLE });
        const row = {
          width,
          height,
          tier,
          scene,
          hash,
          fixture: createHash('sha256').update(raw).digest('hex'),
          gpu: boot.gpu,
          ...sample,
        };
        assert.deepEqual(errors, []);
        assert.equal(row.sites, { opening: 9, late: 34, dense: 90, paused: 90 }[scene]);
        assert(row.frames > 0 && row.frameTimes.length > 0 && (scene === 'paused' ? row.ticks === 0 : row.ticks > 0));
        appendFileSync(OUT + '/samples.jsonl', JSON.stringify(row) + '\n');
        console.log(width, tier, scene, row.p95, row.max, row.calls, row.triangles, row.geometries, row.textures, row.script);
      }
      await page.close();
    }
  }
} finally {
  await browser.close();
}

function prepare(tier) {
  const byId = id => document.getElementById(id),
    button = byId('gfxBtn');
  for (let i = 0; i < 3 && !button.textContent.endsWith(tier); i++) button.click();
  if (!button.textContent.endsWith(tier)) throw Error('unexpected tier');
  byId('beginBtn').click();
  byId('mapGo').click();
  const T = window.__tidefall,
    { S, st } = T,
    canvas = byId('view');
  T.settle();
  // Mirror tools/perf.mjs, then load the same 90 plots from a save for each run.
  for (const id in S.TECH) if (id !== 'grid') st.tech[id] = true;
  st.pop = 160;
  let r = 7;
  const rnd = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (let k = 0; k < 700 && st.bld.length < 90; k++) {
    for (const key in st.res) st.res[key] = 5000;
    const ty = S.BUILD_ORDER[Math.floor(rnd() * S.BUILD_ORDER.length)],
      c = st.list.filter(t => S.canPlace(st, ty, t).ok);
    if (c.length) S.place(st, ty, c[Math.floor(rnd() * c.length)]);
  }
  for (const key in st.res) st.res[key] = 5000;
  const gl = canvas.getContext('webgl2') || canvas.getContext('webgl'),
    ext = gl.getExtension('WEBGL_debug_renderer_info');
  return { gpu: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL), dense: S.serialize(st, []) };
}

async function measure({ raw, scene, warm, duration }) {
  const T = window.__tidefall,
    next = () => new Promise(resolve => requestAnimationFrame(resolve));
  T.restore(raw);
  const sites = T.st.bld.length,
    start = T.st.t,
    cam = T.cam;
  cam.target.set(0, 1.1, 0.8);
  Object.assign(cam, { theta: 0.55, phi: 0.9, dist: 56 });
  const at = await next();
  while ((await next()) - at < warm) {}
  if (scene === 'paused') {
    T.pauseStudy();
    for (let i = 0; i < 12; i++) await next();
  }
  const frameTimes = [],
    calls = [],
    triangles = [];
  let prev = await next();
  const begin = prev;
  T.perf(true);
  do {
    const now = await next();
    frameTimes.push(+(now - prev).toFixed(2));
    prev = now;
    calls.push(T.counters.calls);
    triangles.push(T.counters.tris);
    if (scene !== 'paused') cam.theta = 0.55 + Math.min(1, (now - begin) / duration) * 2 * Math.PI;
  } while (prev - begin < duration);
  const m = T.perf(),
    q = (a, f) => a.slice().sort((x, y) => x - y)[Math.ceil(f * a.length) - 1];
  const avg = k => +(m[k] / m.frames).toFixed(3);
  return {
    sha: window.BUILD.sha,
    pixels: [document.getElementById('view').width, document.getElementById('view').height],
    sites,
    start,
    warm,
    duration,
    frames: m.frames,
    ticks: m.ticks,
    p95: q(frameTimes, 0.95),
    max: Math.max(...frameTimes),
    calls: q(calls, 0.5),
    peakCalls: Math.max(...calls),
    triangles: q(triangles, 0.5),
    geometries: m.geometries,
    textures: m.textures,
    script: avg('frame'),
    render: avg('render'),
    tick: avg('tick'),
    hud: avg('hud'),
    frameTimes,
  };
}
