// Disposable clocks and captures only. Use a portable game for PREVIEW.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch } from './shot.mjs';

const { PREVIEW = 'preview.html', OUT = 'dist/fire-cycle', TIERS = 'balanced,low,high' } = process.env;
mkdirSync(OUT, { recursive: true });
const game = readFileSync(PREVIEW, 'utf8').replace(
  'window.__tidefall = {',
  `window.__tidefall = {
    drainEvents, loadGame, topY, decorate, pickAt:pick,
    hold(){ speed=0; camGo=null },
    fire(){return [fireMesh,plumes.soot,plumes.smoke].map(m=>m?.parent===world && m.visible ? m.count : 0)},`,
);
const browser = await launch();
try {
  for (const tier of TIERS.split(','))
    for (const [seed, map] of [
      [3645, 'island'],
      [505, 'ridge'],
    ]) {
      const p = await browser.newPage({
        viewport: { width: 1280, height: 720 },
        reducedMotion: tier === 'low' ? 'reduce' : 'no-preference',
      });
      const errors = [];
      p.on('pageerror', e => errors.push(e.message));
      p.on('console', m => {
        if (m.type() === 'error' && !m.text().includes('net::ERR_')) errors.push(m.text());
      });
      await p.route('**/*', r => (r.request().isNavigationRequest() ? r.fulfill({ contentType: 'text/html', body: game }) : r.abort()));
      await p.addInitScript(seed => {
        window.TIDEFALL_SEED = seed;
        window.TIDEFALL_CALM = true;
        let clock = 0;
        const q = [];
        performance.now = () => clock;
        window.requestAnimationFrame = f => q.push(f);
        window.draw = (n = 4) => {
          const canvas = document.getElementById('view'),
            gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
          while (n--) {
            clock += 100;
            q.splice(0).forEach(f => f(clock));
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
          }
        };
      }, seed);
      await p.goto('https://island.invalid/');
      const { shots, ...log } = await p.evaluate(cycle, { map, tier });
      for (const [file, data] of Object.entries(shots))
        writeFileSync(OUT + '/' + seed + '-' + tier + '-' + file + '.webp', Buffer.from(data.split(',')[1], 'base64'));
      console.log(seed, tier, Object.keys(shots).length, 'views', JSON.stringify(log));
      assert.deepEqual(errors, []);
      assert.deepEqual(log.failures, []);
      await p.close();
    }
} finally {
  await browser.close();
}

function cycle({ map, tier }) {
  const $ = id => document.getElementById(id);
  for (let i = 0; i < 3 && !$('gfxBtn').textContent.endsWith(tier); i++) $('gfxBtn').click();
  $('beginBtn').click();
  document.querySelector('#mapCards [data-m="' + map + '"]').click();
  $('mapGo').click();
  const T = window.__tidefall,
    { S, cam } = T,
    failures = [],
    shots = {},
    food = {};
  T.hold();
  T.settle();
  let st = T.st,
    picks = 0;
  const check = (ok, why) => {
    if (!ok) failures.push(why);
  };
  const near = t => S.nbrs(st, t).filter(Boolean);
  const advance = n => {
    while (n--) S.tick(st, 0.25);
    T.drainEvents();
    draw();
  };
  const shot = (t, name, dist = 8) => {
    T.hold();
    cam.target.set(t.x, T.topY(t) + 0.12, t.z);
    Object.assign(cam, { dist, theta: 0.55, phi: 0.91 });
    draw();
    const [clientX, clientY] = T.screen(t);
    check(T.pickAt({ clientX, clientY }) === t, 'pick ' + name + ' at ' + t.i);
    picks++;
    shots[name] = $('view').toDataURL('image/webp', 0.94);
  };
  const restore = t => {
    const fields = t => [t.burn, t.ctl, t.escaped, t.ash, t.terrain, t.stand].join();
    T.save();
    if (!T.loadGame()) throw Error('load');
    st = T.st;
    draw();
    check(fields(st.list[t.i]) === fields(t), 'lost fire fields on reload');
    return st.list[t.i];
  };
  for (const k in st.res) st.res[k] = 500;
  st.ev.next = 1e8;
  const forest = t => t.terrain === 'forest' && !t.flooded && !t.b && !t.feat && !t.find;
  const camp = st.list.find(
    t => S.canPlace(st, 'camp', t).ok && t.terrain !== 'forest' && near(t).some(n => forest(n) && near(n).some(forest)),
  );
  let lit = near(camp).find(n => forest(n) && near(n).some(forest));
  shot(lit, 'tinder');
  S.place(st, 'camp', camp);
  advance(0);
  check(S.tended(st, lit) && lit.v.tended && S.burnable(st, lit), 'camp did not clear tinder');
  shot(lit, 'tended');
  S.demolish(st, camp.b);
  advance(0);
  check(!lit.v.tended, 'tended after camp removed');
  S.place(st, 'camp', camp);
  advance(0);
  const tape = Tape.record(S, st);
  check(S.burnOff(st, lit), 'controlled ignition');
  advance(2);
  const replay = Tape.replay(S, tape);
  check(!replay.drift && replay.end === Tape.hash(S.serialize(st)) && replay.st.list[lit.i].ctl, 'burnOff replay');
  lit = restore(lit);
  shot(lit, 'controlled', 25);
  check(T.fire()[0] && !T.fire()[1] && T.fire()[2], 'controlled ' + T.fire());
  advance(46);
  shot(lit, 'fresh');
  check(lit.v.kind === 'ash' && !T.fire()[0] && T.fire()[2], 'fresh ' + T.fire());
  lit.ash = S.ASH.secs * 0.5;
  lit = restore(lit);
  shot(lit, 'cold');
  check(lit.v.kind === 'ash' && T.fire().every(v => !v), 'cold smoke');
  lit.ash = 10;
  shot(lit, 'shoots');
  check(lit.v.ashStage === 3, 'late ash');
  lit.ash = 0.25;
  advance(1);
  shot(lit, 'reseed');
  check(lit.terrain === 'forest' && lit.stand >= S.ASH.seed && lit.stand < S.ASH.seed + 0.001 && lit.v.kind !== 'ash', 'seed ' + lit.stand);
  // Set up the two possible outcomes of the drought roll, leaving ignition to Morgan.
  st.fx.drought = true;
  let rng = st.rnd;
  st.rnd = () => 0;
  check(S.burnOff(st, lit) && lit.escaped, 'escaped ignition');
  st.rnd = rng;
  advance(0);
  lit = restore(lit);
  shot(lit, 'escaped', 56);
  check(!T.fire()[0] && T.fire()[1], 'escaped ' + T.fire());
  rng = st.rnd;
  st.rnd = () => 0;
  advance(24);
  st.rnd = rng;
  shot(lit, 'spread', 25);
  check(T.fire()[0] && T.fire()[1] && near(lit).some(n => n.burn > 6), 'spread ' + T.fire());
  st.fx.drought = false;
  advance(180);
  check(!T.fire()[0], 'lingering flame');
  check(S.canPlace(st, 'farm', lit).ok && S.place(st, 'farm', lit), 'farm on ash');
  advance(1);
  lit = restore(lit);
  shot(lit, 'farm');
  const ash = S.effect(st, 'farm', lit, 1).val;
  lit.ash = 0.25;
  advance(1);
  const bare = S.effect(st, 'farm', lit, 1).val;
  check(Math.abs(ash / bare - S.ASH.crop) < 0.005 && lit.terrain === 'meadow' && lit.v.kind !== 'ash', 'farm ash ' + ash + '/' + bare);
  check(!S.devEvent(st, 'wildfire'), 'wild start');
  advance(0);
  let wild = restore(st.list[st.dilemma.ti]);
  shot(wild, 'smoke', 56);
  check(!T.fire()[0] && T.fire()[1], 'smoke ' + T.fire());
  S.resolveDilemma(st, 0);
  advance(24);
  shot(wild, 'flames', 56);
  check(!st.dilemma && T.fire()[0] && wild.burn === 6, 'resolved before burnout');
  advance(24);
  check(!T.fire()[0] && wild.ash > 0, 'burnout');
  check(!S.devEvent(st, 'wildfire'), 'second ignition');
  advance(200);
  check(!st.dilemma && !document.querySelector('.beacon.act'), 'early closure');
  const isolated = st.list.find(
    t => t.terrain === 'meadow' && !t.flooded && !t.b && !t.river && !near(t).some(n => !n.flooded && n.terrain === 'forest'),
  );
  isolated.ash = 0.25;
  T.decorate(isolated);
  advance(1);
  check(isolated.terrain === 'meadow' && isolated.v.kind !== 'ash', 'isolated ash sprouted');
  // Compare identical herds beside one source. Only the fixture changes the water.
  const plot = st.list.find(
    t =>
      t.feat === 'herd' &&
      !S.freshTiles(st, t, true).length &&
      S.canPlace(st, 'pasture', t).ok &&
      near(t).some(n => !n.b && !n.flooded && n.terrain === 'meadow' && !n.river),
  );
  const bank = near(plot).find(n => !n.b && !n.flooded && n.terrain === 'meadow' && !n.river);
  S.place(st, 'pasture', plot);
  advance(0);
  for (const name of ['dry', 'river', 'drought', 'restored', 'pond', 'pond-drought']) {
    bank.river = ['river', 'drought', 'restored'].includes(name);
    bank.terrain = name.startsWith('pond') ? 'lake' : 'meadow';
    st.fx.drought = name.endsWith('drought');
    T.decorate(bank);
    food[name] = S.effect(st, 'pasture', plot, 1).val;
    shot(plot, name, 10);
  }
  check(
    food.river > food.pond &&
      food.pond > food.dry &&
      food.dry === food.drought &&
      food.river === food.restored &&
      food.pond === food['pond-drought'],
    'water response',
  );
  return { shots, failures, picks, food };
}
