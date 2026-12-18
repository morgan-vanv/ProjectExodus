// CHROME=/usr/bin/chromium NATIVE_GL=1 node tools/verify-launch.mjs
// BASELINE=1 PREVIEW=old.html captures the earlier assembly and flight using the same pad and orders.
// TIMING=1 BEFORE=old.html PREVIEW=new.html measures real rAF intervals in equal five-second launch windows.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch } from './shot.mjs';

const timing = process.env.TIMING === '1';
const {
  PREVIEW = 'preview.html',
  OUT = 'dist/launch',
  TIERS = timing ? 'low,balanced' : 'low,balanced,high',
  BASELINE,
  BEFORE,
  ROUNDS = '3',
} = process.env;
const instrument = file =>
  readFileSync(file, 'utf8').replace(
    'window.__tidefall = {',
    `window.__tidefall = { camera, topY, drainEvents, loadGame, devAdopt, rayPick:pick, padView:()=>st.pad&&views.get(st.pad.id),
    restore:data=>{store.setItem(SAVE_KEY,data);return loadGame()},flight:()=>launching, hold:()=>{speed=0;camGo=null;}, frozen:()=>paused,`,
  );
const html = instrument(PREVIEW);
const fixtures = [
  { seed: 3645, map: 'island', pad: 83, source: 36, order: ['nav', 'fuel', 'life', 'propulsion', 'hull'] },
  { seed: 505, map: 'ridge', pad: 98, source: 24, order: ['hull', 'propulsion', 'fuel', 'nav', 'life'] },
];
mkdirSync(OUT, { recursive: true });
const browser = await launch(),
  failures = [];
try {
  if (timing) await compareTiming(browser, failures);
  else
    for (const fixture of fixtures)
      for (const tier of TIERS.split(',')) {
        const label = fixture.seed + '-' + tier;
        const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
        page.on('pageerror', e => failures.push(label + ' ' + e.message));
        page.on('console', m => {
          if (m.type() === 'error' && !/net::ERR_/.test(m.text())) failures.push(label + ' ' + m.text());
        });
        await page.route('**/*', r =>
          r.request().isNavigationRequest() ? r.fulfill({ contentType: 'text/html', body: html }) : r.abort(),
        );
        await page.addInitScript(clock, { seed: fixture.seed });
        await page.exposeFunction('reduceMotion', enabled => page.emulateMedia({ reducedMotion: enabled ? 'reduce' : 'no-preference' }));
        await page.exposeFunction('captureHud', async name => {
          await page.screenshot({ path: OUT + '/' + label + '-' + name + '-hud.jpg', quality: 92 });
        });
        await page.goto('https://fixture.invalid/game.html');
        const { shots, ...report } = await page.evaluate(study, { ...fixture, tier, baseline: BASELINE === '1' });
        for (const [name, data] of Object.entries(shots))
          writeFileSync(OUT + '/' + label + '-' + name + '.webp', Buffer.from(data.split(',')[1], 'base64'));
        writeFileSync(OUT + '/' + label + '.json', JSON.stringify(report, null, 2) + '\n');
        failures.push(...report.issues.map(x => label + ' ' + x));
        console.log(
          label,
          Object.keys(shots).length,
          'views,',
          report.picks,
          'picks,',
          report.masks,
          'module combinations,',
          report.launches,
          'launches,',
          report.issues.length,
          'failures',
        );
        await page.close();
      }
  assert.deepEqual(failures, []);
} finally {
  await browser.close();
}

function clock({ seed, timing }) {
  window.TIDEFALL_SEED = seed;
  window.TIDEFALL_CALM = true;
  const pending = [];
  let now = 0,
    rng = seed;
  Math.random = () => (rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0) / 4294967296;
  if (timing) return;
  performance.now = () => now;
  window.requestAnimationFrame = fn => pending.push(fn);
  window.step = (n = 1, ms = 100) => {
    const canvas = document.getElementById('view'),
      gl = canvas.getContext('webgl2') || canvas.getContext('webgl'),
      pixel = new Uint8Array(4);
    while (n--) {
      now += ms;
      pending.splice(0).forEach(fn => fn(now));
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    }
  };
}
async function study({ seed, map, pad, source, order, tier, baseline, timing }) {
  const $ = id => document.getElementById(id);
  if (!window.__tidefall)
    throw Error('Game boot failed on ' + seed + ' ' + tier + ': ' + JSON.stringify(window.TIDEFALL_ERRORS || []).slice(0, 500));
  $('beginBtn').click();
  document.querySelector('#mapCards [data-m="' + map + '"]').click();
  $('mapGo').click();
  const T = window.__tidefall,
    { S, cam, camera, padView, flight } = T,
    site = () => T.st.list[pad],
    shots = {},
    counts = {},
    issues = [],
    gfx = $('gfxBtn');
  let picks = 0,
    masks = 0,
    launches = 0;
  const check = (ok, msg) => {
    if (!ok && !issues.includes(msg)) issues.push(msg);
  };
  for (let n = 0; n < 3 && !gfx.textContent.endsWith(tier); n++) gfx.click();
  check(T.st.seed === seed && gfx.textContent.endsWith(tier), 'map or quality mismatch');
  check([...order].sort().join() === [...S.COMP_ORDER].sort().join(), 'project inventory changed');
  T.settle();
  T.hold();
  // Grant labour, materials and research. All haulage, construction, repairs and seating still use the rules.
  const stock = () => {
    for (const k in T.st.res) T.st.res[k] = 5000;
    T.st.pop = 76;
    T.st.ev.next = 1e9;
  };
  stock();
  for (const k in S.TECH) T.st.tech[k] = true;
  const tick = () => {
    stock();
    S.tick(T.st, 0.25);
  };
  function until(predicate) {
    for (let n = 0; n < 2000 && !predicate(); n++) tick();
    if (!predicate()) throw Error('Pad stalled at ' + S.readiness(T.st) + ' with ' + T.st.pad?.status);
  }
  const focus = (dist = 7.2) => {
    T.hold();
    const t = site();
    cam.target.set(t.x, T.topY(t) + 0.88, t.z);
    Object.assign(cam, { dist, theta: -0.52, phi: dist === 56 ? 0.9 : 1.12 });
  };
  const canvas = $('view'),
    gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
  let frame;
  const capture = name => {
    const plume = flight()?.plume;
    if (plume?.visible)
      check(
        plume.count > 0 && plume.count <= plume.instanceColor?.count && plume.count <= plume.instanceMatrix.count,
        name + ' plume count exceeds allocated data',
      );
    let painted;
    if (flight()) {
      const bytes = gl.drawingBufferWidth * gl.drawingBufferHeight * 4;
      if (frame?.length !== bytes) frame = new Uint8Array(bytes);
      gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, frame);
      painted = 0;
      const colors = new Set();
      for (let i = 0; i < frame.length; i += 4 * 43)
        if (frame[i + 3] && (frame[i] || frame[i + 1] || frame[i + 2])) {
          colors.add(frame[i] * 65536 + frame[i + 1] * 256 + frame[i + 2]);
          painted++;
        }
      check(painted > 100 && colors.size > 16, name + ' empty flight frame');
    }
    check(!gl.isContextLost(), name + ' WebGL context lost');
    const error = gl.getError();
    check(error === gl.NO_ERROR, name + ' GL error ' + error);
    shots[name] = canvas.toDataURL('image/webp', 0.94);
    const { calls, tris, geometries, textures } = T.perf();
    counts[name] = {
      calls,
      tris,
      geometries,
      textures,
      seats: T.st.ship.seats,
      readiness: S.readiness(T.st),
      time: flight()?.t,
      painted,
      smoke: plume?.count,
      height: padView()?.rocket.position.y,
    };
  };
  const pick = name => {
    const [clientX, clientY] = T.screen(site());
    check(T.rayPick({ clientX, clientY }) === site(), name + ' pad pick');
    picks++;
  };
  const inspect = name => {
    const v = padView(),
      { ship, pad: b } = T.st,
      progress = S.readiness(T.st),
      rings = (ship.seats - S.SHIP.baseSeats) / S.SHIP.seatStep;
    check(v?.g.visible && v.level === b.level && Math.abs(v.g.position.y - T.topY(site())) < 0.001, name + ' missing pad');
    check(!v.rflame.visible && !!v.rubble?.visible === !!b.wreck, name + ' flame or wreck mismatch');
    if (b.wreck) {
      check(!v.rocket.visible, name + ' rocket on wreck');
      return;
    }
    for (const key of S.COMP_ORDER) check(v.modules[key].visible === ship.comp[key].done, name + ' wrong ' + key);
    if (baseline) return;
    check(v.rocket.visible === progress > 0, name + ' first delivery');
    check(v.g.scale.x === 1 && v.carriage.visible, name + ' level footprint or lift');
    check(v.extras.children.length > 0 === b.level > 1, name + ' upgrade tanks');
    check(v.cabins.length === (S.SHIP.maxSeats - S.SHIP.baseSeats) / S.SHIP.seatStep, name + ' missing cabin slots');
    check(
      v.cabins.every((c, i) => c.visible === i < rings),
      name + ' cabin count',
    );
    check(Math.abs(v.modules.nav.position.y - (0.3 + v.body.scale.y + 0.082 * rings)) < 0.001, name + ' separated nose');
  };
  function stage(name, dist) {
    T.drainEvents();
    focus(dist);
    window.step(6);
    inspect(name);
    pick(name);
    capture(name);
    return padView().carriage?.position.y;
  }
  const reload = () => {
    T.save();
    if (!T.loadGame()) throw Error('preflight reload failed');
  };
  if (!S.place(T.st, 'pad', site())) throw Error('Pad site blocked');
  if (timing) {
    // Same pad, crew and construction order, without the deliberate outages in the visual study.
    const generator = T.st.list[source];
    if (
      issues.length ||
      !S.upgrade(T.st, site()) ||
      !S.upgrade(T.st, site()) ||
      !S.place(T.st, 'burner', generator) ||
      !S.upgrade(T.st, generator)
    )
      throw Error('Launch timing fixture failed');
    for (const key of order) {
      S.commission(T.st, key);
      until(() => T.st.ship.comp[key].done);
    }
    S.commission(T.st, 'seats');
    until(() => T.st.ship.seats === S.SHIP.maxSeats);
    return S.serialize(T.st);
  }
  stage('pad-1');
  for (const level of [2, 3]) {
    check(S.upgrade(T.st, site()), 'pad upgrade ' + level);
    stage('pad-' + level);
  }
  stage('pad-play', 56);
  check(!S.launch(T.st, {}), 'premature launch allowed');
  for (const key of order) {
    check(S.commission(T.st, key), 'commission ' + key);
    if (key === order[0]) {
      tick();
      check(S.readiness(T.st) === 0 && T.st.pad.status === 'nopower', 'unpowered pad working');
      stage('unpowered');
      const generator = T.st.list[source];
      check(S.place(T.st, 'burner', generator) && S.upgrade(T.st, generator), 'grid supply');
      tick();
      const delivered = stage('first-delivery');
      const initial = S.readiness(T.st);
      S.commission(T.st, key);
      tick();
      check(S.compState(T.st, key) === 'Paused' && S.readiness(T.st) === initial, 'paused work advanced');
      check(stage('held') === delivered, 'lift moved on hold');
      reload();
      check(stage('held-reload') === delivered, 'hold lost on reload');
      S.commission(T.st, key);
      S.wreckTile(T.st, site());
      tick();
      check(S.readiness(T.st) === initial && T.st.pad.wreck, 'work during wreck');
      stage('wreck');
      $('pauseBtn').click();
      check(S.rebuild(T.st, site()), 'cannot repair pad');
      check(stage('repaired') === delivered && T.frozen(), 'repaired lift changed');
      $('pauseBtn').click();
    }
    until(() => T.st.ship.comp[key].progress >= 0.5);
    stage(key + '-assembling');
    until(() => T.st.ship.comp[key].done);
    stage(key + '-done');
  }
  check(S.shipReady(T.st) && S.readiness(T.st) > 0.999, 'incomplete build');
  // Inspect every arbitrary order's possible set of completed modules in a separate static pass.
  if (tier === 'balanced') {
    const built = T.st.ship.comp;
    for (let mask = 0; mask < 1 << order.length; mask++) {
      T.st.ship.comp = Object.fromEntries(
        order.map((k, i) => [k, mask & (1 << i) ? built[k] : { got: {}, progress: 0, on: false, done: false }]),
      );
      window.step();
      inspect('mask ' + mask);
      masks++;
    }
    T.st.ship.comp = built;
  }
  S.commission(T.st, 'seats');
  tick();
  const partial = stage('partial-ring');
  check(T.st.ship.ring > 0 && T.st.ship.seats === S.SHIP.baseSeats, 'no partial ring');
  S.commission(T.st, 'seats');
  tick();
  check(stage('ring-hold') === partial, 'paused cabin moved');
  S.commission(T.st, 'seats');
  for (let n = S.SHIP.baseSeats + S.SHIP.seatStep; n <= S.SHIP.maxSeats; n += S.SHIP.seatStep) {
    until(() => T.st.ship.seats === n);
    stage('seats-' + n);
  }
  reload();
  stage('ready');
  stage('ready-play', 56);
  check(!$('boardBtn').hidden, 'boarding unavailable');
  $('boardBtn').click();
  check(T.frozen() && $('boardVeil').classList.contains('show'), 'boarding did not pause');
  $('boardClose').click();
  check(!T.frozen() && !flight() && !T.st.over, 'boarding cancellation failed');
  const ready = S.serialize(T.st, T.notes);
  const play = Sound.play;
  Sound.play = (name, ...args) => {
    if (name === 'launch') launches++;
    return play(name, ...args);
  };
  function start() {
    $('boardBtn').click();
    $('launchBtn').click();
    const over = T.st.over;
    check(over?.win && over.saved === S.SHIP.maxSeats && over.saved + over.left === Math.floor(T.st.pop), 'manifest mismatch');
    check(flight() && !$('boardVeil').classList.contains('show') && !T.loadGame(), 'launch or finished save retirement');
  }
  function finish() {
    check(flight()?.done && $('endVeil').classList.contains('show') && $('endTitle').textContent.includes('orbit'), 'missing ending');
    if (!baseline) check(!padView().rflame.visible && !padView().rocket.visible && !flight().plume?.parent, 'lingering flight geometry');
    $('againSame').click();
    window.step(3);
    check(!flight() && !T.st.over && !T.st.pad && T.st.seed === seed && !$('endVeil').classList.contains('show'), 'stale flight on replay');
  }
  const pose = () =>
    JSON.stringify([
      flight().t,
      camera.matrixWorld.elements,
      padView().rocket.matrixWorld.elements,
      padView().rflame.scale,
      flight().plume?.instanceMatrix.version,
    ]);
  const view = camera.matrixWorld.clone();
  start();
  const time = T.st.t;
  for (let n = 1; n <= 47; n++) {
    window.step();
    const v = padView(),
      f = flight();
    if ([2, 7, 14, 24, 32, 43, 47].includes(n)) capture('flight-' + String(n).padStart(2, '0'));
    check(T.st.t === time && T.st.over.win, 'simulation advanced after boarding');
    if (baseline) continue;
    if (n === 2) check(!v.rflame.visible && v.umbilical.rotation.y !== 0, 'arm retraction');
    if (n === 7) check(v.rflame.visible && Math.abs(v.rocket.position.y - f.lift) < 0.001, 'premature liftoff or delayed ignition');
    if (n === 14) {
      check(v.rocket.position.y > 0 && f.plume?.count > 0, 'missing exhaust or ascent');
      $('pauseBtn').click();
      const frozen = pose();
      window.step(8);
      check(T.frozen() && frozen === pose(), 'paused flight drift');
      capture('flight-paused');
      $('pauseBtn').click();
    }
    if (n === 24) await window.captureHud('ascent');
    if (n === 32) check(v.rocket.position.y > 2, 'no departure');
    if (n === 47) check(camera.matrixWorld.equals(view), 'camera not restored');
  }
  await window.captureHud('ending');
  finish();
  if (!baseline) {
    // Developer restores are supported even after launch. A completed ship can board at a wrecked pad.
    const restore = () => {
      T.devAdopt(S.deserialize(ready), 'preflight', ready);
      focus(20);
      window.step(6);
    };
    restore();
    await window.reduceMotion(true);
    start();
    window.step(6);
    const still = camera.matrixWorld.clone();
    window.step(7);
    check(flight().reduced && still.equals(camera.matrixWorld) && padView().rocket.position.y > flight().lift, 'reduced motion camera');
    const plume = flight().plume;
    await window.reduceMotion(false);
    restore();
    check(!flight() && !plume?.parent && !T.st.over, 'restore left flight active');
    S.wreckTile(T.st, site());
    stage('ready-wreck');
    check(S.shipReady(T.st), 'finished wreck not boardable');
    start();
    window.step(17);
    check(padView().rocket.visible && padView().rflame.visible, 'wrecked pad lost departing ship');
    capture('wreck-flight');
    window.step(31);
    finish();
  }
  check(launches === (baseline ? 1 : 3), 'launch sound count');
  return { shots, counts, picks, masks, launches, issues };
}

// Use fresh contexts, reverse the order in round two and retain the per-run results.
// Each clock window begins at the launch click and includes the return to the end screen.
async function compareTiming(browser, failures) {
  assert(BEFORE, 'Set BEFORE to the previous standalone game');
  const rounds = Number(ROUNDS),
    builds = { before: instrument(BEFORE), candidate: html };
  assert(Number.isInteger(rounds) && rounds > 0);
  const median = xs => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];
  for (const fixture of fixtures)
    for (const tier of TIERS.split(',')) {
      const label = fixture.seed + '-' + tier,
        rows = { before: [], candidate: [] };
      let snapshot, gpu;
      for (let round = 0; round < rounds; round++) {
        for (const version of round % 2 ? ['candidate', 'before'] : ['before', 'candidate']) {
          const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1 });
          page.on('pageerror', e => failures.push(label + ' ' + e.message));
          page.on('console', m => {
            if (m.type() === 'error' && !/net::ERR_/.test(m.text())) failures.push(label + ' ' + m.text());
          });
          await page.route('**/*', r =>
            r.request().isNavigationRequest() ? r.fulfill({ contentType: 'text/html', body: builds[version] }) : r.abort(),
          );
          await page.addInitScript(clock, { seed: fixture.seed, timing: true });
          await page.goto('https://fixture.invalid/game.html');
          const saved = await page.evaluate(study, { ...fixture, tier, timing: true });
          if (snapshot === undefined) snapshot = saved;
          assert(saved === snapshot, label + ' gameplay diverged before launch');
          const result = await page.evaluate(timeFlight, { ...fixture, tier, saved });
          gpu ??= result.gpu;
          assert(gpu && result.gpu === gpu, label + ' backend mismatch');
          rows[version].push(result);
          await page.close();
          writeFileSync(OUT + '/' + label + '-timing.json', JSON.stringify(rows, null, 2) + '\n');
        }
      }
      const summary = group => ['median', 'p95', 'stalls'].map(k => median(group.map(r => r[k])));
      const before = summary(rows.before),
        after = summary(rows.candidate);
      console.log(label, gpu, 'median/p95/stalls', before, '=>', after);
      if (after[1] > 33.3 || after[1] > 1.05 * before[1] || after[2] > before[2]) failures.push(label + ' launch pacing regression');
    }
}

async function timeFlight({ pad, tier, saved }) {
  const T = window.__tidefall,
    $ = id => document.getElementById(id),
    next = () => new Promise(resolve => requestAnimationFrame(resolve));
  if (!T.restore(saved) || T.st.pad.tile.i !== pad || !T.S.shipReady(T.st)) throw Error('Preflight restore failed');
  T.hold();
  const t = T.st.list[pad];
  T.cam.target.set(t.x, T.topY(t) + 0.88, t.z);
  Object.assign(T.cam, { dist: 56, theta: -0.52, phi: 0.9 });
  const warm = await next();
  while ((await next()) - warm < 1500) {}
  const gl = $('view').getContext('webgl2') || $('view').getContext('webgl'),
    ext = gl.getExtension('WEBGL_debug_renderer_info'),
    gpu = ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
  if (devicePixelRatio !== 1 || gl.drawingBufferWidth !== 1280 || gl.drawingBufferHeight !== 720 || !$('gfxBtn').textContent.endsWith(tier))
    throw Error('Wrong resolution or quality');
  if ($('boardBtn').hidden) throw Error('Boarding unavailable');
  $('boardBtn').click();
  await next();
  const gaps = [],
    start = await next();
  let stamp = start,
    ended;
  $('launchBtn').click();
  do {
    const now = await next();
    gaps.push(now - stamp);
    stamp = now;
    if (!ended && T.flight()?.done) ended = now - start;
  } while (stamp - start < 5000);
  if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) throw Error('WebGL error in live launch');
  if (!ended || !$('endVeil').classList.contains('show') || T.st.over.saved !== T.S.SHIP.maxSeats) throw Error('Incomplete live launch');
  const sorted = [...gaps].sort((a, b) => a - b);
  const pct = p => +sorted[Math.ceil(gaps.length * p) - 1].toFixed(1);
  return {
    sha: window.BUILD?.sha,
    gpu,
    dpr: devicePixelRatio,
    ended,
    frames: gaps.length,
    median: pct(0.5),
    p95: pct(0.95),
    stalls: gaps.filter(ms => ms > 50).length,
    longest: pct(1),
    intervals: gaps.map(ms => +ms.toFixed(2)),
  };
}
