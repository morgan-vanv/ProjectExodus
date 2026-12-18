// Capture consecutive world frames around actual placements, upgrades, loss,
// repair and restoration. Stock, technology and the sea level are accelerated.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch } from './shot.mjs';
const { PREVIEW = 'preview.html', OUT = 'dist/transitions' } = process.env;
const html = readFileSync(PREVIEW, 'utf8').replace(
  'window.__tidefall = {',
  `window.__tidefall = {drainEvents, loadGame, topY,
    hold:()=>{speed=0;camGo=null;}, pause:b=>paused=b, siteById:id=>views.get(id),`,
);
const browser = await launch();
const errors = [];
mkdirSync(OUT, { recursive: true });
try {
  for (const [seed, map, id] of [
    [3645, 'island', 129],
    [505, 'ridge', 101],
  ])
    for (const reduced of [false, true]) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: reduced ? 'reduce' : 'no-preference' });
      page.on('pageerror', e => errors.push(e.message));
      await page.route('**/*', r => (r.request().isNavigationRequest() ? r.fulfill({ contentType: 'text/html', body: html }) : r.abort()));
      await page.addInitScript(clock, seed);
      await page.goto('https://sweep.invalid/index.html');
      const { shots, traces, failures } = await page.evaluate(visit, { map, id, reduced });
      const name = OUT + '/' + seed + '-' + (reduced ? 'reduce' : 'full');
      for (const [label, frame] of Object.entries(shots))
        writeFileSync(name + '-' + label + '.webp', Buffer.from(frame.split(',')[1], 'base64'));
      writeFileSync(name + '.json', JSON.stringify({ traces, failures }, null, 2));
      console.log(seed, reduced ? 'reduced' : 'full', Object.keys(shots).length, 'frames', failures);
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
  let now = 0;
  const queue = [];
  performance.now = () => now;
  window.requestAnimationFrame = fn => queue.push(fn);
  window.step = (n = 1) => {
    while (n--) {
      now += 50;
      queue.splice(0).forEach(fn => fn(now));
    }
  };
}
function visit({ map, id, reduced }) {
  const btn = k => document.getElementById(k);
  btn('beginBtn').click();
  document.querySelector('#mapCards [data-m="' + map + '"]').click();
  btn('mapGo').click();
  const T = window.__tidefall,
    { S, cam } = T;
  T.hold();
  T.settle();
  const stock = () => {
    for (const key in T.st.res) T.st.res[key] = 3000;
  };
  stock();
  for (const k in S.TECH) T.st.tech[k] = true;
  const t = () => T.st.list[id],
    traces = {},
    shots = {},
    failures = [];
  const check = (ok, msg) => {
    if (!ok) failures.push(msg);
  };
  cam.target.set(t().x, T.topY(t()), t().z);
  Object.assign(cam, { theta: 0.55, phi: 0.85, dist: 16 });
  step(9);
  // Sea sites always stand on flooded tiles. Demolition still has to
  // finish while paused, even when a replacement occupies the same tile.
  const sea = T.st.list.find(t => t.flooded && S.canPlace(T.st, 'tidal', t).ok);
  if (!sea || !S.place(T.st, 'tidal', sea)) throw Error('no tidal mill');
  const mill = sea.b;
  T.drainEvents();
  step(9);
  T.pause(true);
  check(!!T.siteById(mill.id), 'missing tidal mill');
  S.demolish(T.st, mill);
  T.drainEvents();
  if (!S.place(T.st, 'tidal', sea)) throw Error('cannot replace mill');
  T.drainEvents();
  step(30);
  check(!T.siteById(mill.id) && !!T.siteById(sea.b.id), 'paused replacement left a second mill');
  S.demolish(T.st, sea.b);
  T.drainEvents();
  T.pause(false);
  stock();
  if (!S.place(T.st, 'farm', t())) throw Error('no farm');
  const bid = t().b.id,
    site = () => T.siteById(bid);
  const crop = document.createElement('canvas');
  crop.width = 360;
  crop.height = 240;
  const capture = label => {
    const view = btn('view');
    crop.getContext('2d').drawImage(view, (view.width - 360) / 2, (view.height - 240) / 2, 360, 240, 0, 0, 360, 240);
    shots[label] = crop.toDataURL('image/webp', 0.94);
  };
  const study = label => {
    T.drainEvents();
    T.hold();
    cam.target.set(t().x, T.topY(t()), t().z);
    const trace = (traces[label] = []);
    for (let i = 0; i < 8; i++) {
      step();
      const v = site();
      trace.push(v ? [v.g.scale.x, v.g.scale.y, v.g.position.y, v.g.rotation.z, v.rubble?.scale.y] : null);
      if (i === 0 || i === 2 || i === 7) capture(label + i);
    }
  };
  study('build');
  check(S.upgrade(T.st, t()), 'upgrade');
  study('upgrade');
  S.wreckTile(T.st, t());
  study('wreck');
  T.pause(true);
  T.save();
  check(T.loadGame(), 'load wreck');
  study('wreckLoad');
  stock();
  check(S.rebuild(T.st, t()), 'repair');
  study('repair');
  T.save();
  check(T.loadGame(), 'load');
  study('load');
  T.pause(false);
  T.st.sea = S.floodLevel(t()) + 0.1;
  S.tick(T.st, 0.25);
  if (!t().flooded) throw Error('flood did not reach farm');
  study('flood');
  T.pause(true);
  study('held');
  T.pause(false);
  step(50);
  check(!site(), 'stale drowned site');
  for (const key of ['build', 'upgrade', 'repair', 'load']) {
    const frames = traces[key];
    check(
      frames.every(v => v[0] === 1),
      key + ' moved the footprint',
    );
    check(
      frames.every((v, i) => v[1] <= 1 && (i === 0 || v[1] >= frames[i - 1][1])),
      key + ' non-monotonic lift',
    );
    check(frames.at(-1)[1] === 1, key + ' failed to complete');
    if (key === 'load' || reduced)
      check(
        frames.every(v => v[1] === 1),
        key + ' replayed unexpectedly',
      );
    else check(frames[0][1] < 1, key + ' missing transition');
  }
  check(
    traces.wreckLoad.every(v => v[4] === 1),
    'saved wreck replayed collapse',
  );
  check(traces.wreck.at(-1)[4] === 1, 'rubble did not settle');
  check(reduced ? traces.wreck[0][4] === 1 : traces.wreck[0][4] > 1, 'collapse motion');
  const still = traces.flood.at(-1);
  if (reduced) check(!still, 'reduced motion kept sinking');
  else
    check(
      traces.held.every(v => v[2] === still[2] && v[3] === still[3]),
      'paused flood kept moving',
    );
  return { shots, traces, failures };
}
