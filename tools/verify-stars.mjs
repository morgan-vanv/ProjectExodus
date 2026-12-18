// Run after node tools/preview.mjs. Exercise survey visibility, trajectory,
// landing, resource disclosure and save restoration without changing the game.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch } from './shot.mjs';
const { PREVIEW = 'preview.html', TIERS = 'low,balanced,high', OUT = 'dist/stars' } = process.env;
const html = readFileSync(PREVIEW, 'utf8').replace(
  'window.__tidefall = {',
  `window.__tidefall = {drainEvents, topY, loadGame, ray:pick, site:t=>views.get(t.b?.id),
    hold:()=>{speed=0;camGo=null;},freeze:v=>paused=v,sky:()=>skyLight,falls:()=>stars,
    luminous:t=>t.v.decor.children.some(m=>m.material===glow(0xb6f06a)),`,
);
mkdirSync(OUT, { recursive: true });
const browser = await launch();
try {
  for (const [seed, map] of [
    [3645, 'island'],
    [505, 'ridge'],
  ])
    for (const tier of TIERS.split(',')) {
      const page = await browser.newPage({
        viewport: { width: 1280, height: 720 },
        reducedMotion: tier === 'low' ? 'reduce' : 'no-preference',
      });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', m => {
        if (m.type() === 'error' && !/net::ERR_/.test(m.text())) errors.push(m.text());
      });
      await page.route('**/*', r => (r.request().isNavigationRequest() ? r.fulfill({ contentType: 'text/html', body: html }) : r.abort()));
      await page.addInitScript(clock, seed);
      await page.goto('https://stars.invalid/preview.html');
      const prefix = OUT + '/' + seed + '-' + tier + '-';
      const { shots, ...report } = await page.evaluate(visit, { seed, map, tier });
      for (const [key, uri] of Object.entries(shots)) writeFileSync(prefix + key + '.webp', Buffer.from(uri.split(',')[1], 'base64'));
      console.log(seed, tier, Object.keys(shots).length, 'views', report);
      assert.deepEqual(errors, []);
      assert.deepEqual(report.failures, []);
      await page.close();
    }
} finally {
  await browser.close();
}

function clock(seed) {
  window.TIDEFALL_SEED = seed;
  window.TIDEFALL_CALM = true;
  let now = 0;
  const frames = [];
  performance.now = () => now;
  window.requestAnimationFrame = fn => frames.push(fn);
  window.step = (n = 1) => {
    const gl = document.getElementById('view').getContext('webgl2'),
      pixel = new Uint8Array(4);
    while (n--) {
      now += 100;
      frames.splice(0).forEach(fn => fn(now));
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    }
  };
}

function visit({ seed, map, tier }) {
  const byId = id => document.getElementById(id),
    gfx = byId('gfxBtn');
  for (let i = 0; i < 3 && !gfx.textContent.endsWith(tier); i++) gfx.click();
  if (!gfx.textContent.endsWith(tier)) throw Error('Wrong tier');
  byId('beginBtn').click();
  document.querySelector('#mapCards [data-m="' + map + '"]').click();
  byId('mapGo').click();
  const T = window.__tidefall,
    { S, cam } = T,
    failures = [],
    shots = {};
  const check = (ok, why) => {
    if (!ok) failures.push(why);
  };
  T.hold();
  T.settle();
  let { st } = T,
    picks = 0,
    reloads = 0;
  const capture = (t, name, distance = 18, pitch = 0.82) => {
    cam.target.set(t.x, T.topY(t), t.z);
    cam.dist = distance;
    cam.phi = pitch;
    step();
    shots[name] = byId('view').toDataURL('image/webp', 0.92);
    const [clientX, clientY] = T.screen(t);
    check(T.ray({ clientX, clientY }) === t, name + ' pick ' + t.i);
    picks++;
  };
  const reload = () => {
    T.save();
    if (!T.loadGame()) throw Error('Failed to restore');
    st = T.st;
    T.hold();
    step(2);
    reloads++;
  };
  const supply = () => {
    for (const key in st.res) st.res[key] = 3000;
    st.res.know = 0;
  };
  const draw = () => {
    T.drainEvents();
    T.hold();
    step(2);
  };
  supply();
  for (const id in S.TECH) if (!['survey', 'fission'].includes(id)) st.tech[id] = true;
  const pad = st.list.find(t => S.canPlace(st, 'pad', t).ok);
  check(S.place(st, 'pad', pad), 'pad');
  const clear = t => !t.b && !t.star && S.starTile(st, t);
  const land = st.list.find(t => clear(t) && !t.flooded && t.terrain === 'meadow' && t.elev >= 2);
  const from = st.list.find(t => clear(t) && S.hexDist(t, land) === 2);
  Object.assign(st.star, { ti: from.i, next: S.STAR.lead, steer: false });
  draw();
  check(!T.sky()?.visible, 'disclosed before survey');
  st.tech.survey = true;
  draw();
  capture(from, 'seen', 56);
  const x0 = T.sky().scale.x;
  st.star.next = 2;
  check(S.nudgeStar(st, land), 'nudge');
  draw();
  const atTarget = t => T.sky().position.x === t.x && T.sky().position.z === t.z;
  check(atTarget(land) === (tier === 'low'), 'nudge interpolation');
  step(6);
  check(atTarget(land) && T.sky().scale.x > x0, 'nudge position or brightness');
  capture(land, 'incoming', 56);
  const landId = land.i;
  reload();
  check(atTarget(st.list[landId]) && S.starComing(st).steered, 'saved target');
  st.star.next = 0.1;
  S.tick(st, 0.25);
  draw();
  check(!T.sky().visible, 'star still visible');
  step(12);
  check(!T.falls().length && st.list[landId].star === 'crater', 'land impact');
  const peak = st.list.find(t => clear(t) && t.terrain === 'peak');
  const sea = st.list.find(t => clear(t) && t.flooded && t.terrain === 'sea' && S.depthOf(t) > 1);
  const decorStats = t => t.v.decor.children.map(m => [m.type, m.geometry?.attributes.position.count]).join('|');
  const seabed = decorStats(sea);
  check(S.dropStar(st, peak) && S.dropStar(st, sea), 'mountain and water drops');
  draw();
  if (tier !== 'low') step(11);
  capture(sea, 'splash');
  check(
    T.falls().some(m => m.splash),
    'no foam',
  );
  step(13);
  check(!T.falls().length, 'stale splash');
  const ids = { land: landId, peak: peak.i, sea: sea.i };
  const study = (state, glow) => {
    for (const [name, id] of Object.entries(ids)) {
      const t = st.list[id];
      check(t.star === (name === 'sea' ? 'sunk' : 'crater'), name + ' state');
      check(T.luminous(t) === glow, name + ' ' + state + ' uranium disclosure');
      capture(t, state + '-' + name);
    }
  };
  reload();
  study('hidden', false);
  check(decorStats(st.list[ids.sea]) === seabed, 'hidden sea deposit changed the seabed');
  check(!T.sky().visible && !T.falls().length, 'stale flash after restoring impact');
  st.tech.fission = true;
  st.events.push({ type: 'researched', id: 'fission', unlocks: [] });
  draw();
  step(15);
  study('fission', true);
  capture(st.list[landId], 'play', 56);
  reload();
  supply();
  check(S.work(st, 'platform', st.list[ids.sea]), 'platform');
  for (const [name, id] of Object.entries(ids)) {
    const t = st.list[id];
    check(T.luminous(t), name + ' lost glow on load');
    check(S.place(st, 'umine', t), 'mine on ' + name);
  }
  draw();
  step(9);
  for (const [name, id] of Object.entries(ids)) {
    const t = st.list[id];
    check(T.site(t)?.kind === 'umine', name + ' no mine');
    check(!!T.site(t)?.afloat === (name === 'sea'), 'mine footing ' + name);
    capture(t, 'mine-' + name, 15, 1.08);
    for (let level = 2; level <= 3; level++) {
      supply();
      check(S.upgrade(st, t), name + ' upgrade to ' + level);
      draw();
      step(5);
      check(T.site(t)?.extras.position.y === (name === 'sea' ? 0.455 : name === 'peak' ? 0.33 : 0), 'upgrade footing ' + name);
      capture(t, 'level' + level + '-' + name, 15, 1.08);
    }
    // Repeat the rules' exhausted deposit transition without running months.
    t.ore = 0;
    t.feat = null;
    st.events.push({ type: 'spent', tile: t, b: t.b });
  }
  draw();
  reload();
  study('spent', false);
  for (const id of Object.values(ids)) S.wreckTile(st, st.list[id]);
  draw();
  step(9);
  for (const [name, id] of Object.entries(ids)) {
    const t = st.list[id],
      v = T.site(t);
    capture(t, 'damage-' + name, 12, 1.08);
    const bounds = new THREE.Box3().setFromObject(v.rubble, true);
    const y = v.g.position.y;
    const base = name === 'sea' ? 0.455 : name === 'peak' ? 0.33 : 0;
    check(v.rubble.visible && bounds.max.y > y + base + 0.1, name + ' buried rubble');
    if (name === 'sea') check(bounds.min.y < y - 0.4, 'missing deck piles');
    supply();
    check(S.rebuild(st, t), 'repair ' + name);
  }
  draw();
  step(9);
  for (const id of Object.values(ids)) check(!T.site(st.list[id]).rubble.visible, 'rubble after repair');
  for (const id of Object.values(ids)) S.demolish(st, st.list[id].b);
  draw();
  reload();
  study('former', false);
  return { shots, failures, picks, reloads };
}
