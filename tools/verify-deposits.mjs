// Inspect every natural deposit before and after granting each relevant project.
// Falling stars and their Fission reveal are exercised by verify-stars.mjs.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch } from './shot.mjs';

const { PREVIEW = 'preview.html', OUT = 'dist/deposits', TIERS = 'balanced,low,high' } = process.env;
const html = readFileSync(PREVIEW, 'utf8').replace(
  'window.__tidefall = {',
  'window.__tidefall = { topY, drainEvents, loadGame, rayPick:pick, hold:()=>{speed=0; camGo=null;},',
);
const browser = await launch(),
  errors = [];
mkdirSync(OUT, { recursive: true });
try {
  for (const [seed, map] of [
    [3645, 'island'],
    [505, 'ridge'],
  ])
    for (const tier of TIERS.split(',')) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
      page.on('pageerror', e => errors.push(e.message));
      await page.route('**/*', r => (r.request().isNavigationRequest() ? r.fulfill({ contentType: 'text/html', body: html }) : r.abort()));
      await page.addInitScript(clock, seed);
      await page.goto('https://study.invalid/index.html');
      const { crops, failures, records } = await page.evaluate(run, { map, tier });
      const file = OUT + '/' + seed + '-' + tier;
      writeFileSync(file + '.webp', Buffer.from(crops.split(',')[1], 'base64'));
      writeFileSync(file + '.json', JSON.stringify(records, null, 2));
      console.log(seed, tier, records.length, 'deposits', failures);
      errors.push(...failures);
      await page.close();
    }
} finally {
  await browser.close();
}
assert.deepEqual(errors, []);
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
function run({ map, tier }) {
  const failures = [],
    check = (ok, msg) => {
      if (!ok) failures.push(msg);
    };
  const btn = id => document.getElementById(id),
    gfx = btn('gfxBtn');
  for (let i = 0; i < 3 && !gfx.textContent.endsWith(tier); i++) gfx.click();
  check(gfx.textContent.endsWith(tier), 'tier');
  btn('beginBtn').click();
  document.querySelector('#mapCards [data-m="' + map + '"]').click();
  btn('mapGo').click();
  const T = window.__tidefall,
    { S, cam } = T;
  T.settle();
  step(6);
  const records = T.st.list
    .filter(t => t.feat && S.featTech[t.feat])
    .map(t => ({ i: t.i, kind: t.feat, tech: S.seaOil(t) ? 'offshore' : S.featTech[t.feat], picks: [] }))
    .sort((a, b) => a.tech.localeCompare(b.tech));
  const view = btn('view'),
    canvas = document.createElement('canvas'),
    ctx = canvas.getContext('2d');
  canvas.width = 5 * 148;
  canvas.height = records.length * 132;
  const capture = (r, i, column, dist, yaw) => {
    const t = T.st.list[r.i];
    cam.target.set(t.x, T.topY(t), t.z);
    Object.assign(cam, { dist, theta: yaw, phi: 0.88 });
    step();
    const box = view.getBoundingClientRect();
    r.picks.push(T.rayPick({ clientX: box.x + box.width / 2, clientY: box.y + box.height / 2 })?.i);
    const k = view.height / 720;
    ctx.drawImage(view, view.width / 2 - 74 * k, view.height / 2 - 82 * k, 148 * k, 132 * k, column * 148, i * 132, 148, 132);
  };
  records.forEach((r, i) => {
    const t = T.st.list[r.i];
    check(!S.knownFeat(T.st, t), r.i + ' early');
    r.before = t.v.decor.children.length;
    capture(r, i, 0, 25, 0.55);
  });
  for (const id of ['mining', 'drilling', 'offshore', 'survey']) {
    S.grant(T.st, id, 'fixture');
    step();
    for (const r of records) {
      const t = T.st.list[r.i];
      check(S.knownFeat(T.st, t) === (T.st.tech[r.tech] ? r.kind : null), r.i + ' ' + id + ' visibility');
      if (!T.st.tech[r.tech]) check(t.v.decor.children.length === r.before, r.i + ' revealed early');
    }
  }
  // Save then restore to clear survey pulses and other transient effects.
  T.save();
  check(T.loadGame(), 'load');
  step(6);
  records.forEach((r, i) => {
    const t = T.st.list[r.i];
    check(S.knownFeat(T.st, t) === r.kind, r.i + ' restored');
    r.after = t.v.decor.children.length;
    check(r.after > r.before, r.i + ' missing deposit');
    capture(r, i, 1, 25, 0.55);
    capture(r, i, 2, 25, 0.55 + Math.PI);
    capture(r, i, 3, 56, 0.55);
    capture(r, i, 4, 56, 0.55 + Math.PI);
    check(r.picks[0] === r.picks[1] && r.picks.includes(r.i), r.i + ' pick');
  });
  return { records, failures, crops: canvas.toDataURL('image/webp', 0.96) };
}
