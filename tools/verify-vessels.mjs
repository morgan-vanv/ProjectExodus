// After node tools/preview.mjs run CHROME=/usr/bin/chromium NATIVE_GL=1 node tools/verify-vessels.mjs.
// Freeze the rules clock and exercise actual events, saves and renders in a disposable copy.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch } from './shot.mjs';

const out = process.env.OUT || 'dist/vessels',
  html = readFileSync(process.env.PREVIEW || 'preview.html', 'utf8').replace(
    'window.__tidefall = {',
    'window.__tidefall = { drainEvents, loadGame, topY, rayPick: pick, merchant: () => ship, padView: () => views.get(st.pad.id), ' +
      'hold: () => { speed = 0; camGo = null; }, sail: () => animShip(time, 0.05),',
  ),
  failures = [];
mkdirSync(out, { recursive: true });
const browser = await launch();
try {
  for (const [seed, map, dock] of [
    [3645, 'island', 207],
    [505, 'ridge', 176],
  ]) {
    for (const tier of (process.env.TIERS || 'balanced,low,high').split(',')) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
      const label = seed + '-' + tier;
      page.on('pageerror', e => failures.push(label + ' ' + e.message));
      await page.route('**/*', r => (r.request().isNavigationRequest() ? r.fulfill({ contentType: 'text/html', body: html }) : r.abort()));
      await page.addInitScript(seed => {
        window.TIDEFALL_SEED = seed;
        let now = 0,
          rng = seed;
        const pending = [];
        Math.random = () => (rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0) / 4294967296;
        performance.now = () => now;
        window.requestAnimationFrame = fn => pending.push(fn);
        window.frame = (n = 1) => {
          const view = document.getElementById('view'),
            gl = view.getContext('webgl2') || view.getContext('webgl'),
            pixel = new Uint8Array(4);
          while (n--) {
            now += 100;
            pending.splice(0).forEach(fn => fn(now));
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
          }
        };
      }, seed);
      await page.goto('https://fixture.invalid/preview.html');
      const { shots, issues, ...report } = await page.evaluate(voyage, { seed, map, dock, tier });
      for (const [name, uri] of Object.entries(shots))
        writeFileSync(out + '/' + label + '-' + name + '.webp', Buffer.from(uri.split(',')[1], 'base64'));
      console.log(label, Object.keys(shots).length, 'views', JSON.stringify(report));
      failures.push(...issues.map(issue => label + ' ' + issue));
      await page.close();
    }
  }
  assert.deepEqual(failures, []);
} finally {
  await browser.close();
}

function voyage({ seed, map, dock, tier }) {
  const shots = {},
    issues = [],
    cost = {};
  const check = (ok, why) => {
    if (!ok && !issues.includes(why)) issues.push(why);
  };
  const gfx = document.getElementById('gfxBtn');
  for (let i = 0; i < 3 && !gfx.textContent.endsWith(tier); i++) gfx.click();
  check(gfx.textContent.endsWith(tier), 'missing graphics tier');
  document.getElementById('beginBtn').click();
  document.querySelector('#mapCards [data-m="' + map + '"]').click();
  document.getElementById('mapGo').click();
  const T = window.__tidefall,
    { S, cam, merchant } = T;
  T.settle();
  T.hold();
  if (T.st.seed !== seed) throw Error('Wrong map');
  const draw = () => {
    T.drainEvents();
    T.hold();
    window.frame();
  };
  const capture = (name, point = merchant().g.position, theta = merchant().g.rotation.y + 2.38, dist = 5.2, phi = 1.03) => {
    cam.target.set(point.x, point.y + 0.34, point.z);
    Object.assign(cam, { dist, theta, phi });
    draw();
    shots[name] = document.getElementById('view').toDataURL('image/webp', 0.94);
    const { calls, tris } = T.perf();
    cost[name] = [calls, tris];
  };
  const wakeVersion = s => s.wake?.geometry.attributes.position.version;
  const reef = s => s.g.children[0].morphTargetInfluences?.[0];
  let picks = 0;
  function pick(tile) {
    const [clientX, clientY] = T.screen(tile);
    if (T.rayPick({ clientX, clientY }) === tile) picks++;
    else issues.push('missed pick ' + tile.i);
  }
  // Test the turned hull at deck height and below against all six faces of
  // nearby land or occupied hexes. A clear centre alone can miss a grounded bow.
  const point = new THREE.Vector3();
  function obstructed(g, t) {
    const mesh = g.children[0],
      vertices = mesh.geometry.attributes.position;
    if (Math.hypot(t.x - g.position.x, t.z - g.position.z) > 1.9) return false;
    mesh.updateWorldMatrix(true, false);
    for (let i = 0; i < vertices.count; i++) {
      if (vertices.getY(i) > 0.15) continue;
      point.fromBufferAttribute(vertices, i).applyMatrix4(mesh.matrixWorld);
      const x = Math.abs(point.x - t.x),
        z = Math.abs(point.z - t.z);
      if (x < Math.sqrt(3) / 2 && z + x / Math.sqrt(3) < 1) return true;
    }
    return false;
  }
  // A wake folded over itself at a corner flips the winding of its triangles.
  // Compare each face with its own first orientation, including both arms.
  const winding = [];
  function inspectWake(wake) {
    const {
      attributes: { position: p },
      index,
    } = wake.geometry;
    for (let i = 0; i < index.count; i += 3) {
      const a = index.getX(i),
        b = index.getX(i + 1),
        c = index.getX(i + 2);
      const signed = (p.getX(b) - p.getX(a)) * (p.getZ(c) - p.getZ(a)) - (p.getZ(b) - p.getZ(a)) * (p.getX(c) - p.getX(a));
      winding[i] ??= Math.sign(signed);
      check(winding[i] * signed > 0, 'folded or degenerate wake');
    }
  }
  let samples = 0,
    maxStep = 0,
    blocked = 0;
  // Sample the real animation at 50 ms intervals between rendered checkpoints.
  function follow(done) {
    for (let i = 0; merchant() && !done(merchant()); i++) {
      if (i > 1200) throw Error('Voyage stalled');
      const s = merchant(),
        { x, z } = s.g.position;
      T.sail();
      if (!merchant()) break;
      const p = s.g.position;
      if (s.wake.visible) inspectWake(s.wake);
      maxStep = Math.max(maxStep, Math.hypot(p.x - x, p.z - z));
      if (T.st.list.some(t => (!t.flooded || t.b || t.platform) && obstructed(s.g, t))) blocked++;
      samples++;
    }
  }
  function finish(s) {
    follow(() => false);
    draw();
    check(!merchant() && !s.g.parent && !s.wake?.parent, 'merchant not removed');
    check(!T.marks.course && !T.marks.dock, 'stale markers');
  }
  // Build on an actual upcoming waypoint, including unmarked water where
  // Morgan's angular course skips over a headland. Preserve the course rings.
  const detours = [],
    tileAt = p => T.st.list.find(t => t.x === p.x && t.z === p.z);
  function divert(s, label, freeze) {
    const curve = s.curve,
      course = s.course.map(t => t.i).join(),
      p = s.g.position.clone(),
      version = wakeVersion(s);
    T.st.res.steel = 500;
    let tile, slot;
    for (slot = Math.ceil(s.distance + 3); slot < s.end - 2; slot++) {
      tile = tileAt(curve.points[slot]);
      if (tile && S.canWork(T.st, 'platform', tile).ok) break;
    }
    if (slot >= s.end - 2) throw Error('No clear platform site ' + label);
    const pause = document.getElementById('pauseBtn');
    if (freeze) pause.click();
    if (!S.work(T.st, 'platform', tile)) throw Error('Could not obstruct ' + label);
    if (freeze) {
      draw();
      window.frame(4);
      check(p.equals(s.g.position) && wakeVersion(s) === version, 'construction advanced the paused voyage');
      pause.click();
    }
    follow(m => m.distance >= slot - 0.1);
    check(
      merchant() === s && s.curve !== curve && s.course.map(t => t.i).join() === course && T.marks.course === s.course.length,
      'detour lost the voyage or changed the marked course',
    );
    const a = s.g.position;
    capture(label, { x: (a.x + tile.x) / 2, y: a.y, z: (a.z + tile.z) / 2 }, Math.atan2(a.x - tile.x, a.z - tile.z) + 1.5, 8);
    pick(tile);
    detours.push(tile.i);
    return tile;
  }
  S.devEvent(T.st, 'traders');
  draw();
  const passing = merchant();
  check(!T.st.dilemma && passing.at === -1, 'no-dock ship stopped');
  follow(s => s.pos >= 2);
  capture('passing');
  for (const id in S.TECH) T.st.tech[id] = true;
  for (const id in T.st.res) T.st.res[id] = 5000;
  const platform = divert(passing, 'passing-detour', true);
  // Once the stern is clear, closing a tile behind the brig must not
  // reset its heading or pull the vessel back through a new detour.
  const onward = passing.curve;
  let astern;
  follow(s => {
    const i = Math.floor(s.distance);
    if (s.distance - i < 0.8) return false;
    const t = tileAt(s.curve.points[i]);
    if (!t || !S.canWork(T.st, 'platform', t).ok || obstructed(s.g, t)) return false;
    astern = t;
    return true;
  });
  const clearPose = passing.g.position.clone();
  document.getElementById('pauseBtn').click();
  if (!astern || !S.work(T.st, 'platform', astern)) throw Error('No clear platform site behind the ship');
  draw();
  check(clearPose.equals(passing.g.position), 'a platform behind the paused ship displaced it');
  document.getElementById('pauseBtn').click();
  finish(passing);
  check(passing.curve === onward, 'construction behind the stern changed the course');
  for (const t of [platform, astern]) if (!S.scrapPlatform(T.st, t)) throw Error('Cannot reopen channel');

  if (!S.place(T.st, 'dock', T.st.list[dock])) throw Error('Cannot place dock');
  const pad = T.st.list.find(t => S.canPlace(T.st, 'pad', t).ok);
  if (!pad || !S.place(T.st, 'pad', pad)) throw Error('Cannot place pad');
  // Show the assembled evacuation ship alongside a merchant call.
  for (const component of Object.values(T.st.ship.comp)) Object.assign(component, { done: true, progress: 1 });
  T.st.res.steel = 0;
  if (S.devEvent(T.st, 'traders')) throw Error('No merchant call');
  window.frame(8);
  draw();
  const call = T.st.dilemma,
    berth = T.st.list[call.at],
    arriving = merchant();
  check(call.ti === dock && T.marks.dock === 1 && T.marks.course === call.course.length, 'course or dock markers');
  check(arriving.wake && arriving.wake === passing.wake, 'wake buffer was not reused');
  follow(s => s.pos >= s.at - 1.1);
  capture('arrival');
  check(arriving.wake?.visible && reef(arriving) < 0.5, 'missing wake or sails');
  follow(s => s.state === 'lying');
  const p = arriving.g.position.clone(),
    stationary = wakeVersion(arriving);
  check(Math.hypot(p.x - berth.x, p.z - berth.z) < 0.001 && arriving.pos === arriving.at, 'wrong berth');
  const shore = T.st.list[dock],
    mid = { x: (p.x + shore.x) / 2, y: p.y, z: (p.z + shore.z) / 2 };
  capture('berth', mid, Math.atan2(shore.x - p.x, shore.z - p.z) + (map === 'ridge' ? -1.5 : 1.5), map === 'ridge' ? 12 : 9, 0.95);
  pick(shore);
  pick(berth);
  capture('reefed');
  check(!arriving.wake?.visible && reef(arriving) === 1 && wakeVersion(arriving) === stationary, 'wake or sails active while stopped');
  capture('evacuation', { x: pad.x, y: T.topY(pad), z: pad.z }, -0.8, 6);
  check(T.padView().rocket.visible && T.padView().rocket !== arriving.g, 'missing evacuation ship');
  check(S.trade(T.st, 'steel', 'timber', 7) && T.st.res.steel === 7, 'trade failed');
  draw();
  T.save();
  if (!T.loadGame()) throw Error('Merchant save did not load');
  window.frame();
  draw();
  const loaded = merchant();
  check(
    loaded &&
      loaded !== arriving &&
      loaded.state === 'lying' &&
      !arriving.g.parent &&
      !loaded.wake?.visible &&
      Math.hypot(p.x - loaded.g.position.x, p.z - loaded.g.position.z) < 0.001 &&
      T.st.res.steel === 7 &&
      T.st.dilemma.at === call.at,
    'reload lost trade or berth',
  );
  capture('reload');
  pick(T.st.list[call.at]);
  S.resolveDilemma(T.st, 0);
  draw();
  check(!T.st.dilemma && loaded.state === 'out' && !T.marks.dock, 'departure not triggered');
  window.frame(10);
  capture('departure');
  check(loaded.wake?.visible && wakeVersion(loaded) > stationary && reef(loaded) < 0.01, 'wake or sails failed on departure');
  divert(loaded, 'departure-detour', false);
  finish(loaded);
  check(T.padView().rocket.visible, 'evacuation ship vanished');
  // Reopen the same call with a fishing boat now occupying its original waypoint.
  if (!T.loadGame()) throw Error('Merchant save did not load');
  const moorBoat = () => {
    const t = T.st.list[call.at];
    T.st.res.steel = 200;
    if (!t.feat) S.work(T.st, 'reef', t);
    if (!S.place(T.st, 'boat', t)) throw Error('Cannot put a boat on the berth ' + t.feat);
    return t;
  };
  const occupied = moorBoat();
  draw();
  window.frame(16);
  const alternate = merchant(),
    a = alternate.g.position;
  check(
    Math.abs(Math.hypot(a.x - p.x, a.z - p.z) - Math.sqrt(3)) < 0.001 && T.st.dilemma.at === call.at,
    'occupied berth collision or rule change',
  );
  capture('occupied', { x: (a.x + p.x) / 2, y: a.y, z: (a.z + p.z) / 2 }, Math.atan2(a.x - p.x, a.z - p.z) + 1.5, 6);
  pick(occupied);
  const expected = a.clone();
  S.resolveDilemma(T.st, 0);
  draw();
  finish(alternate);

  // This time the fishing boat arrives after the trader has actually moored.
  if (!T.loadGame()) throw Error('Merchant save did not load');
  draw();
  const moored = merchant(),
    wake = wakeVersion(moored);
  check(Math.hypot(moored.g.position.x - p.x, moored.g.position.z - p.z) < 0.001, 'lost the original berth');
  document.getElementById('pauseBtn').click();
  const taken = moorBoat();
  draw();
  window.frame(5);
  const moved = moored.g.position;
  check(
    merchant() === moored &&
      moored.state === 'lying' &&
      Math.hypot(moved.x - expected.x, moved.z - expected.z) < 0.001 &&
      !obstructed(moored.g, taken) &&
      !moored.wake.visible &&
      wakeVersion(moored) === wake &&
      reef(moored) === 1 &&
      T.st.dilemma.at === call.at &&
      T.marks.dock === 1 &&
      T.marks.course === call.course.length,
    'newly occupied mooring lost clearance, markers or the paused state',
  );
  capture('displaced', { x: (moved.x + p.x) / 2, y: moved.y, z: (moved.z + p.z) / 2 }, Math.atan2(moved.x - p.x, moved.z - p.z) + 1.5, 6);
  pick(taken);
  document.getElementById('pauseBtn').click();
  S.resolveDilemma(T.st, 0);
  draw();
  finish(moored);
  check(maxStep < 0.25 && blocked === 0, 'course jumped or crossed land');
  return { shots, issues, samples, picks, blocked, maxStep, detours, berth: berth.i, cost };
}
