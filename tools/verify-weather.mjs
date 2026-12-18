// Run after tools/preview.mjs. Expose the real rain, bloom, wind and light
// state only in this disposable page. Exercise active weather via rules ticks.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch } from './shot.mjs';
const { PREVIEW = 'preview.html', TIERS = 'low,balanced,high', OUT = 'dist/weather' } = process.env;
const html = readFileSync(PREVIEW, 'utf8')
  .replace('const redTideAt =', 'const redTideAt = window.redTideAt =')
  .replace(
    'window.__tidefall = {',
    `window.__tidefall = {drainEvents, topY, loadGame, ray:pick,
      hold:()=>{speed=0;camGo=null;},
      freeze:v=>paused=v,weather:()=>({stars,rainMesh,splashMesh,bloomMesh,frontG,funnel,world,parched,breeze,surfClock,swellTex,sun,fallMat}),
      rotor:t=>views.get(t.b.id).spin.rotation.z,`,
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
      await page.goto('https://weather.invalid/preview.html');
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
    { S, cam, weather: W } = T,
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
  for (const key in st.res) st.res[key] = 500;
  for (const key in S.TECH) st.tech[key] = true;
  const wind = st.list.find(t => S.canPlace(st, 'turbine', t).ok);
  if (st.seed !== seed || !wind || !S.place(st, 'turbine', wind)) throw Error('No turbine');
  const mouth = st.list.find(t => t.river && st.list[t.down]?.terrain === 'sea')?.down;
  if (mouth == null) throw Error('No outlet');
  const start = id => {
    if (!S.startEvent(st, id)) throw Error('Could not forecast ' + id);
    T.drainEvents();
    step();
    if (id === 'storm' || id === 'cyclone') {
      check(st.ev.pending.fore && T.marks[id === 'storm' ? 'surge' : 'cyclone'] > 0, id + ' forecast');
      capture(id + '-forecast');
    }
    st.ev.pending.t = 0.25;
    S.tick(st, 0.25);
    check(st.fx[id] && st.ev.active?.id === id, id + ' active');
    T.drainEvents();
    step(3);
  };
  const end = id => {
    st.ev.active.t = 0.25;
    S.tick(st, 0.25);
    T.drainEvents();
    step(2);
    check(!st.ev.active && !st.fx[id], id + ' expired');
    check(!T.marks.bloom && !T.marks.surge && !T.marks.cyclone, id + ' ring cleanup');
  };
  const reload = () => {
    T.save();
    if (!T.loadGame()) throw Error('Failed to reload');
    st = T.st;
    T.hold();
    step(2);
    reloads++;
  };
  const capture = (id, t) => {
    const prev = cam.target.clone(),
      dist = cam.dist;
    if (t) {
      cam.target.set(t.x, T.topY(t), t.z);
      cam.dist = 18;
      step(2);
    }
    shots[id] = byId('view').toDataURL('image/webp', 0.92);
    const [clientX, clientY] = T.screen(t || st.list[wind.i]);
    check(T.ray({ clientX, clientY }) === (t || st.list[wind.i]), id + ' pick');
    picks++;
    if (t) {
      cam.target.copy(prev);
      cam.dist = dist;
      step();
    }
  };
  const checkBloom = id => {
    const m = W().bloomMesh,
      tiles = st.list.filter(t => (t.terrain === 'sea' || t.flooded) && redTideAt(st, t));
    check(
      m.visible && m.parent === W().world && m.count === tiles.length && tiles.every((t, i) => t === m.userData.band[i]),
      id + ' coverage',
    );
    const v = m.instanceMatrix.version;
    step(2);
    check(v === m.instanceMatrix.version, id + ' repeated uploads');
  };
  T.drainEvents();
  step(6);
  const wheel = () => T.rotor(st.list[wind.i]);
  const angle = wheel();
  step(4);
  check(wheel() !== angle, 'working turbine');
  capture('fair');
  start('rains');
  const shower = () => W().rainMesh.visible && W().splashMesh.visible && W().splashMesh.count > 0;
  check(shower(), 'streaks and rings');
  capture('rains');
  capture('ripples', st.list[mouth]);
  reload();
  check(shower(), 'rains restore');
  end('rains');
  check(!W().rainMesh.visible && !W().splashMesh.visible, 'stale rain');
  const river = st.list.find(t => t.river && t.v.fresh),
    pond = st.list.find(t => t.terrain === 'lake');
  const water = t => t.v.fresh.m[0].color.getHex();
  const wet = water(river),
    lake = pond && water(pond);
  const uploads = [W().rainMesh, W().splashMesh].map(m => m.instanceMatrix.version);
  start('drought');
  check(W().parched.value === 1 && W().fallMat.opacity === 0 && wet !== water(river), 'drought');
  check(!pond || water(pond) === lake, 'pond during drought');
  check(
    W().world.children.some(m => m.geometry?.attributes.aGrass?.array.some(x => x > 0)),
    'meadow weights',
  );
  capture('drought');
  capture('dry', river);
  end('drought');
  check(W().parched.value === 0 && water(river) === wet, 'water restored');
  check(
    [W().rainMesh, W().splashMesh].every((m, i) => m.instanceMatrix.version === uploads[i]),
    'idle rain uploads',
  );
  start('calm');
  const stopped = wheel(),
    waves = W().surfClock.value,
    offset = W().swellTex.offset.x;
  step(4);
  check(
    W().breeze.value === 0 && wheel() === stopped && W().surfClock.value === waves && W().swellTex.offset.x === offset,
    'still wind and sea',
  );
  capture('calm');
  end('calm');
  step(4);
  check(wheel() !== stopped && W().surfClock.value !== waves, 'wind returned');
  st.ev.thenAt = mouth;
  start('redtide');
  checkBloom('local');
  capture('bloom');
  capture('mouth', st.list[mouth]);
  reload();
  checkBloom('restored');
  end('redtide');
  check(!W().bloomMesh.visible, 'bloom lingered');
  start('redtide');
  checkBloom('global');
  check(!T.marks.bloom, 'invented source');
  capture('global');
  end('redtide');
  start('cyclone');
  const path = st.ev.active.data.path;
  check(W().funnel.visible && T.marks.cyclone === path.length, 'funnel path');
  st.ev.active.t = S.EVENTS.cyclone.dur * 0.5;
  S.tick(st, 0.25);
  T.drainEvents();
  step(2);
  capture('cyclone');
  end('cyclone');
  check(!W().funnel.visible, 'funnel lingered');
  start('storm');
  st.ev.active.t = S.EVENTS.storm.dur * 0.5;
  S.tick(st, 0.25);
  T.drainEvents();
  step(4);
  check(W().frontG.visible && T.marks.surge === S.surgeTiles(st).length && st.surge > 0, 'storm footprint');
  capture('storm');
  end('storm');
  check(!W().frontG.visible, 'front lingered');
  start('eclipse');
  reload();
  const sun = W().sun;
  check(sun.color.b > sun.color.r && +byId('dark').style.opacity > 0.3, 'eclipse light');
  capture('eclipse');
  end('eclipse');
  reload();
  check(W().sun.color.b < W().sun.color.r && byId('dark').style.display === 'none', 'eclipse cleanup');
  // A strike has no saved animation clock. It leaves real terrain and stock.
  const strike = id => {
    let target;
    if (id === 'meteor') {
      // Falling stars now use their own schedule, not the weather queue.
      target = st.list.find(t => !t.b && !t.flooded && t.terrain === 'meadow' && !t.star && S.starTile(st, t));
      if (!target || !S.dropStar(st, target)) throw Error('No place for a crater');
    } else {
      if (!S.startEvent(st, id)) throw Error('No target for ' + id);
      target = st.events.find(e => e.type === 'redraw' && e.pulse && e.tile.feat === 'herd').tile;
    }
    T.drainEvents();
    T.hold();
    cam.target.set(target.x, T.topY(target), target.z);
    cam.dist = 56;
    step(2);
    return target;
  };
  const impact = strike('meteor');
  if (tier !== 'low') {
    check(W().stars.length === 1 && W().stars[0].mesh.children.length > 1, 'missing trail');
    const pos = W().stars[0].mesh.children[0].position.clone();
    T.freeze(true);
    step(4);
    check(pos.equals(W().stars[0].mesh.children[0].position), 'meteor moved in pause');
    T.freeze(false);
    step(4);
    capture('trail', impact);
  }
  step(6);
  capture('impact', impact);
  check(!W().stars.length && impact.terrain === 'barren' && impact.star === 'crater' && S.knownFeat(st, impact) === 'uranium', 'impact');
  const herd = strike('herdcome');
  const radius = () => Math.max(...herd.v.herd.map(g => Math.hypot(g.position.x, g.position.z)));
  const incoming = radius();
  capture('arrival');
  // Look down over the ridge behind the herd. The default viewpoint
  // above is the player's arrival shot; the grazing study tests the pick.
  cam.phi = 0.45;
  capture('herd', herd);
  step(25);
  check(herd.v.herd.length && herd.stock === 1 && (tier === 'low' || radius() < incoming), 'herd arrival');
  capture('grazing', herd);
  strike('meteor');
  reload();
  check(
    !W().stars.length && st.list[impact.i].star === 'crater' && S.knownFeat(st, st.list[impact.i]) === 'uranium' && st.list[herd.i].v.herd?.length && st.list[herd.i].v.herdArrival == null,
    'strike restart',
  );
  return { shots, failures, picks, reloads };
}
