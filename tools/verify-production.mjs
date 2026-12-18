// CHROME=/usr/bin/chromium NATIVE_GL=1 PREVIEW=preview.html node tools/verify-production.mjs
// Accelerated fixture. Grant stock and tech, shorten deposit and event timers,
// then use normal placements, weather, work rates, reserves and speed controls.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch } from './shot.mjs';

const { PREVIEW = 'preview.html', OUT = 'dist/production' } = process.env;
mkdirSync(OUT, { recursive: true });
const html = readFileSync(PREVIEW, 'utf8').replace(
  'window.__tidefall = {',
  `window.__tidefall = { topY, loadGame, hold:()=>{speed=0;camGo=null}, site:t=>views.get(t.b.id), lock:()=>{camGo=null},
    cables:()=>cableRuns, idle:()=>hazardMeshes.idle, smoke:()=>plumes.smoke, paused:()=>paused,`,
);
const browser = await launch(),
  errors = [];
try {
  for (const fixture of [
    // Coal pit, kiln, turbine, ore mine, supply and demand substations.
    { seed: 3645, map: 'island', sites: [84, 85, 70, 119, 86, 120], yaw: -0.18 },
    { seed: 505, map: 'ridge', sites: [136, 118, 101, 137, 100, 138], yaw: 0.36 },
  ]) {
    let reference;
    for (const tier of ['low', 'balanced']) {
      const name = fixture.seed + '-' + tier,
        page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
      page.on('pageerror', e => errors.push(name + ' ' + e.message));
      page.on('console', m => {
        if (m.type() === 'error' && !/net::ERR_/.test(m.text())) errors.push(name + ' ' + m.text());
      });
      await page.route('**/*', r => (r.request().isNavigationRequest() ? r.fulfill({ contentType: 'text/html', body: html }) : r.abort()));
      await page.addInitScript(clock, fixture.seed);
      await page.goto('https://fixture.invalid/game.html');
      const { shots, states, motion, issues } = await page.evaluate(visit, { ...fixture, tier });
      for (const [label, uri] of Object.entries(shots))
        writeFileSync(OUT + '/' + name + '-' + label + '.webp', Buffer.from(uri.split(',')[1], 'base64'));
      writeFileSync(OUT + '/' + name + '.json', JSON.stringify({ states, motion, issues }, null, 2) + '\n');
      errors.push(...issues.map(msg => name + ' ' + msg));
      console.log(name, Object.keys(shots).length, 'views,', issues.length, 'issues');
      if (reference) assert.deepEqual(states, reference, name + ' simulation diverged at equal game time');
      reference = states;
      await page.close();
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}

function clock(seed) {
  window.TIDEFALL_SEED = seed;
  window.TIDEFALL_CALM = true;
  let now = 0,
    rng = seed;
  const frames = [];
  Math.random = () => (rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0) / 4294967296;
  performance.now = () => now;
  window.requestAnimationFrame = fn => frames.push(fn);
  window.step = n => {
    const canvas = document.getElementById('view'),
      gl = canvas.getContext('webgl2') || canvas.getContext('webgl'),
      pixel = new Uint8Array(4);
    while (n--) {
      now += 62.5; // One quarter-second tick every 4, 2 or 1 frames.
      frames.splice(0).forEach(fn => fn(now));
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    }
  };
}

function visit({ seed, map, sites, yaw, tier }) {
  const button = id => document.getElementById(id),
    gfx = button('gfxBtn'),
    quality = q => {
      for (let i = 0; i < 3 && !gfx.textContent.endsWith(q); i++) gfx.click();
      if (!gfx.textContent.endsWith(q)) throw Error('Missing tier ' + q);
    };
  quality(tier);
  button('beginBtn').click();
  document.querySelector('#mapCards [data-m="' + map + '"]').click();
  button('mapGo').click();
  const T = window.__tidefall,
    { st, S, cam } = T;
  if (st.seed !== seed) throw Error('Wrong map');
  T.settle();
  st.pop = 18;
  for (const k in S.TECH) if (k !== 'grid') st.tech[k] = true;
  for (const k in st.res) st.res[k] = 1000;
  Object.assign(st.res, { food: 65, fuel: 10, ore: 20 });
  const tiles = sites.map(i => st.list[i]),
    [pit, kiln, wind, mine, a, b] = tiles,
    place = (type, t) => {
      if (!S.place(st, type, t) || (type === 'mine' && !S.upgrade(st, t))) throw Error('Placement failed ' + t.i);
    };
  place('substation', a);
  place('substation', b);
  T.lock();
  const avg = f => tiles.reduce((n, t) => n + f(t), 0) / tiles.length;
  cam.target.set(
    avg(t => t.x),
    avg(T.topY) + 0.6,
    avg(t => t.z),
  );
  Object.assign(cam, { dist: 16, theta: yaw, phi: 0.73 });
  const shots = {},
    states = {},
    motion = {},
    issues = [];
  const check = (ok, why) => {
    if (!ok) issues.push(why);
  };
  const cable = () => T.cables()[0].m;
  const capture = (name, load) => {
    check(T.cables().length === 1 && cable().visible === !!load, name + ' cable light');
    check(
      [a, b].every(t => t.b.thru === S.SUB_CAP[t.b.level - 1] - load),
      name + ' substation throughput',
    );
    shots[name] = button('view').toDataURL('image/webp', 0.95);
    states[name] = {
      t: st.t,
      stock: { ...st.res },
      power: { ...st.power },
      rates: [st.rates.fuel.made, st.rates.ore.made, st.rates.timber.used],
      sites: tiles.map(t => t.b && [t.b.status, t.b.out, t.b.pgot, t.ore]),
    };
  };
  window.step(8);
  capture('orphan', 0);
  place('mine', pit);
  place('kiln', kiln);
  place('turbine', wind);
  place('mine', mine);
  const pose = () => [
    T.site(wind).spin.rotation.z,
    T.site(mine).spin.rotation.z,
    ...cable().position.toArray(),
    T.smoke()?.instanceMatrix.array[13] || 0,
  ];
  const idle = tile => {
    const m = T.idle();
    if (!m?.visible) return false;
    for (let i = 0; i < m.count; i++) {
      const k = i * 16 + 12,
        p = m.instanceMatrix.array;
      if (Math.hypot(p[k] - tile.x, p[k + 2] - tile.z) < 0.001) return true;
    }
    return false;
  };
  const kilnState = (name, active) => {
    const lights = T.site(kiln).lit,
      fumes = T.smoke();
    check(lights.length && lights.every(m => m.visible === active), name + ' kiln glow');
    check(!!(fumes?.visible && fumes.count) === active && idle(kiln) === !active, name + ' smoke or gate');
  };
  const run = (name, rate, fired, powered) => {
    const speed = tier === 'low' ? rate : 1,
      start = st.t;
    document.querySelector('.spd[data-s="' + speed + '"]').click();
    window.step(16 / speed - 2);
    const before = pose();
    window.step(2);
    const delta = (motion[name] = pose().map((x, i) => Math.abs(x - before[i])));
    check(st.t === start + 1 && !T.paused(), name + ' speed');
    check(delta[0] > 0 === powered && delta[2] + delta[4] > 0 === powered, name + ' wind or cable motion');
    check(delta[1] > 0 && mine.b.out === (powered ? 1 : 0.5) && st.rates.ore.made > 0, name + ' mine winding');
    check(delta[5] > 0 === fired && st.rates.timber.used > 0 === fired && st.rates.fuel.made > 0 === fired, name + ' kiln rates');
    check(pit.b.status === 'unplugged' && pit.b.out === 0.5 && idle(pit) === (pit.ore === 0), name + ' depleted pit');
    kilnState(name, fired);
    capture(name, +powered);
  };
  run('working', 1, true, true);
  const frozen = pose(),
    at = st.t;
  button('pauseBtn').click();
  quality(tier === 'low' ? 'balanced' : 'low');
  window.step(6);
  check(T.paused() && st.t === at && pose().every((x, i) => x === frozen[i]), 'motion while paused');
  kilnState('paused', true);
  capture('paused-switched', 1);
  st.keep.timber = st.res.timber;
  quality(tier);
  window.step(2);
  kilnState('reserved before tick', false);
  capture('reserved', 1);
  pit.ore = 0.002;
  run('starved', 2, false, true);
  check(!pit.ore && kiln.b.issue === 'noinput', 'failed to exhaust both fuel sources');
  check(!S.devEvent(st, 'calm'), 'force calm');
  run('calm', 4, false, false);
  check(motion.calm[1] < motion.working[1], 'unpowered mine did not slow');
  check(!S.devEvent(st, 'storm'), 'force storm');
  st.ev.active.t = 26;
  run('storm', 1, false, true);
  check(st.surge > 0 && st.power.supply > states.working.power.supply && motion.storm[0] > motion.working[0], 'storm boost');
  st.ev.active.t = 0.25;
  st.keep.timber = 30;
  run('restored', 1, true, true);
  check(!st.fx.storm && !st.surge && st.power.supply === states.working.power.supply, 'storm persisted');
  // The normal benchmark seldom connects a pair. Check private wire buffers on a live line.
  T.save();
  motion.rebuilds = [];
  for (let i = 0; i < 5; i++) {
    const old = cable().parent.geometry;
    let disposed = false;
    old.addEventListener('dispose', () => (disposed = true));
    check(T.loadGame(), 'load failed');
    T.hold();
    // Exercise all regional buffers. A close camera uploads only the regions
    // intersecting its frustum, which varies as the game returns to the island.
    cam.target.set(0, 1.1, 0.8);
    Object.assign(cam, { theta: 0.55, phi: 0.9, dist: 56 });
    window.step(10);
    check(disposed && T.cables().length === 1 && cable().visible, 'line lost or leaked on reload');
    const { geometries, textures } = T.perf();
    motion.rebuilds.push([geometries, textures]);
  }
  check(new Set(motion.rebuilds.slice(1).map(String)).size === 1, 'resource growth after rebuilding wires');
  return { shots, states, motion, issues };
}
