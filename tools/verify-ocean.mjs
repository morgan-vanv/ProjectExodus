// Run on the standalone game. Inject all inspection hooks into a disposable
// copy, never the playable build. Clocks, saves and actions are local to each page.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch } from './shot.mjs';

const { PREVIEW = 'preview.html', OUT = 'dist/ocean/proof', TIERS = 'low,balanced,high' } = process.env;
mkdirSync(OUT, { recursive: true });
const html = readFileSync(PREVIEW, 'utf8').replace(
  'window.__tidefall = {',
  `window.__tidefall = {
    drainEvents, loadGame, topY, rayPick: pick,
    hold() { speed = 0; camGo = null; paused = true; },
    seek(seconds) { time = seconds; },
    sea: () => ({
      y: seaHeight(time), dead:deadSea.value, color:seaMats[1].color.toArray().map(c=>+c.toFixed(4)).join(","),
      alpha:seaMats[1].opacity, drift:swellTex.offset.x,
      bodies:fishBatch.visible ? fishBatch.children[0].count : 0,
      version:fishBatch.children[0].instanceMatrix.version,
      schools:schools.size, slots:fishBatch.userData.slots.slice(),
      gulls:fishBatch.children[2]?.count || 0, splashes:fishBatch.children[3]?.count || 0,
      health:kelpUniforms.health.value, blades:kelpMesh.geometry.drawRange.count,
      kelp:kelpMesh.count,
    }),`,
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
      await page.route('**/*', r => (r.request().isNavigationRequest() ? r.fulfill({ contentType: 'text/html', body: html }) : r.abort()));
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
  const st = T.st;
  for (const id in S.TECH) st.tech[id] = true;
  for (const key in st.res) st.res[key] = 5000;
  const open = t => t && S.canWork(st, 'kelp', t).ok,
    near = t => S.nbrs(st, t).filter(Boolean),
    dockSpot = t => S.canPlace(st, 'dock', t).ok,
    reef = st.list.find(t => open(t) && S.depthOf(t) === 1 && near(t).some(dockSpot) && near(t).some(n => open(n) && S.depthOf(n) === 1)),
    kelp = near(reef).find(n => open(n) && S.depthOf(n) === 1),
    dock = near(reef).find(dockSpot);
  check(S.work(st, 'reef', reef) && S.work(st, 'kelp', kelp), 'construction');
  T.save();
  check(T.loadGame(), 'reload');
  step();
  const a = T.st.list[reef.i],
    b = T.st.list[kelp.i],
    d = T.st.list[dock.i];
  check(a.reef && a.v.shoal && b.kelp, 'restored plants');
  const records = [],
    view = btn('view'),
    sheet = document.createElement('canvas'),
    ctx = sheet.getContext('2d');
  const w = 330,
    h = 230;
  sheet.width = w * 3;
  sheet.height = h * 6;
  const capture = (t, label, dist = 13, yaw = 0.55) => {
    cam.target.set(t.x, T.sea().y, t.z);
    Object.assign(cam, { dist, theta: yaw, phi: 0.8 });
    step();
    const box = view.getBoundingClientRect(),
      k = view.height / 720,
      pick = T.rayPick({ clientX: box.x + box.width / 2, clientY: box.y + box.height / 2 })?.i;
    const col = records.length % 3,
      row = Math.floor(records.length / 3);
    ctx.drawImage(view, view.width / 2 - (w * k) / 2, view.height / 2 - (h * k) / 2, w * k, h * k, col * w, row * h, w, h);
    const { slots, ...o } = T.sea();
    records.push({ label, target: t.i, pick, ...o });
    check(pick === t.i, label + ' centre ' + pick + ' vs ' + t.i);
    check(
      slots.reduce((n, s) => n + s.count, 0) === o.bodies &&
        slots.every((s, i) => s.start === (i ? slots[i - 1].start + slots[i - 1].count : 0)),
      label + ' slot packing',
    );
    return o;
  };
  T.seek(4.5);
  const play = capture(a, 'play', 56);
  check(play.schools === T.st.list.filter(x => x.feat === 'shoal').length, 'stale schools');
  step(4); // Allow the sky and water to share the first HUD climate refresh.
  const cold = capture(a, 'coral');
  step(2);
  check(cold.version === T.sea().version, 'stationary upload');
  // Use the same global minimum as tickPollution. A wide, fixed frame
  // should cost the same before and after tinting the entire ocean.
  cam.dist = 56;
  step();
  const before = T.perf().calls;
  T.st.ocean = 0.15;
  for (const t of T.st.list) if (t.flooded) t.poll = T.st.ocean;
  step();
  const after = T.perf().calls;
  records[0].floorDraws = { before, after };
  check(after === before, 'shared tint draws ' + before + ' to ' + after);
  check(!a.v.foul.visible, 'double tint on ocean floor');
  T.st.ocean = 0;
  for (const t of T.st.list) if (t.flooded) t.poll = 0;
  const green = capture(b, 'healthy');
  check(green.kelp === 1 && green.health === 1, 'healthy canopy');
  T.st.warm = 60;
  T.st.ocean = 0.25;
  const brown = capture(b, 'browning');
  check(brown.health === S.kelpHealth(T.st) && brown.health < 0.5 && brown.health >= 0.25, 'browning');
  T.st.ocean = 0.38;
  const thin = capture(b, 'sparse');
  check(thin.health === S.kelpHealth(T.st) && thin.health < 0.25 && thin.blades < brown.blades, 'sparse');
  T.st.warm = 88;
  T.st.ocean = 0.3;
  for (const t of T.st.list) if (t.flooded) t.poll = T.st.ocean;
  const warm = capture(a, 'warm');
  check(!warm.dead && warm.alpha > cold.alpha && warm.color !== cold.color, 'warm tint and threshold');
  a.poll = 0.9;
  capture(a, 'pollution');
  check(a.v.foul.visible, 'local plume');
  a.poll = 0;
  T.st.ocean = 0.301;
  for (const t of T.st.list) if (t.flooded) t.poll = T.st.ocean;
  const dead = capture(a, 'dead');
  check(dead.dead && dead.drift === 0, 'film onset');
  check(!a.v.foul.visible, 'double painted ocean floor');
  b.poll = 0.9;
  T.seek(11);
  const still = capture(a, 'dead-later');
  check(still.dead && still.drift === 0, 'film drift');
  check(b.v.foul.visible, 'lost local pollution over dead water');
  T.st.ocean = 0;
  T.st.warm = st.warm;
  for (const t of T.st.list) if (t.flooded) t.poll = 0;
  step(4);
  const clear = capture(a, 'recovered', 22, Math.PI + 0.55);
  check(!clear.dead && clear.color === cold.color && clear.drift > 0 && clear.health === 1, 'recovered');
  for (const target of [a, ...T.st.list.filter(t => t.feat === 'shoal'), a]) {
    cam.target.set(target.x, clear.y, target.z);
    cam.dist = 10;
    step();
    const { slots } = T.sea();
    check(
      slots.some(s => s.t.i === target.i),
      'paused culling ' + target.i,
    );
  }
  const group = a.v.shoal,
    // Enter a fresh cycle after the warming sample. Revisiting that same
    // cycle would correctly retain its launch decision.
    base = (4 - group.phase) * group.period;
  T.seek(base + 0.34);
  capture(a, 'leap', 9);
  check(group.jump > 0.3 && group.jump < 0.4, 'jump apex');
  a.stock = 0.87; // A tick during the leap cannot cancel the splash.
  T.seek(base + 0.84);
  check(capture(a, 'splash', 9).splashes > 0 && group.jump > 0.8, 'jump entry');
  a.stock = 0.25;
  T.seek(base + group.period + 0.34);
  capture(a, 'depleted', 9);
  check(group.jump < 0, 'depleted jump');
  a.stock = 1;
  check(S.place(T.st, 'dock', d), 'dock');
  d.b.out = 1;
  step(5);
  const worked = capture(a, 'working dock', 19);
  check(worked.gulls > 0, 'docked gulls');
  d.b.out = 0;
  check(capture(a, 'idle dock', 19).gulls === 0, 'idle gulls');
  check(S.place(T.st, 'boat', a), 'boat');
  // Placement reassigns the colony. Isolate the boat from its neighbouring dock.
  d.b.out = 0;
  a.b.out = 1;
  step(5);
  check(capture(a, 'boat', 15).gulls > 0, 'boat gulls');
  check(!d.b.out, 'isolated boat');
  a.b.out = 0;
  check(capture(a, 'idle boat', 15).gulls === 0, 'idle boat');
  T.save();
  check(T.loadGame(), 'second reload');
  step();
  capture(T.st.list[b.i], 'reloaded', 30);
  return { records, failures, sheet: sheet.toDataURL('image/webp', 0.97) };
}
