// Run CHROME=/usr/bin/chromium NATIVE_GL=1 node tools/verify-rail.mjs after node tools/preview.mjs.
// Set PREVIEW and OUT to compare against a prior standalone build. Only the disposable page gains hooks.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch } from './shot.mjs';

const out = process.env.OUT || 'dist/rail',
  html = readFileSync(process.env.PREVIEW || 'preview.html', 'utf8')
    .replace('function train(tiles, off, line) {', 'function train(tiles, off, line) { window.route = tiles.map(t => t.i);')
    .replace(
      'window.__tidefall = {',
      'window.__tidefall = { topY, rayPick: pick, drainEvents, loadGame, animRail, TRAIN, ' +
        'hold: () => { speed = 0; camGo = null; }, rolling: () => trains, viewOf: t => views.get(t.b.id),',
    ),
  fixtures = [
    {
      seed: 3645,
      map: 'island',
      path: [206, 205, 204, 203, 217, 230, 229, 228],
      junction: 203,
      store: 187,
      flood: [229, 228],
      yaw: 1.55,
      lowYaw: 2.3,
      branchYaw: 1.55,
    },
    {
      seed: 505,
      map: 'ridge',
      path: [139, 158, 176, 193, 208, 207, 221, 235],
      junction: 207,
      store: 191,
      flood: [176, 193],
      yaw: 0.78,
      lowYaw: 0.65,
      branchYaw: 0.3,
    },
  ],
  failures = [];
mkdirSync(out, { recursive: true });
const browser = await launch();
try {
  for (const fixture of fixtures)
    for (const tier of (process.env.TIERS || 'balanced,low,high').split(',')) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
      page.on('pageerror', e => failures.push(e.message));
      page.on('console', m => {
        if (m.type() === 'error' && !/net::ERR_/.test(m.text())) failures.push(m.text());
      });
      await page.route('**/*', r => (r.request().isNavigationRequest() ? r.fulfill({ contentType: 'text/html', body: html }) : r.abort()));
      await page.addInitScript(seed => {
        window.TIDEFALL_SEED = seed;
        let clock = 0,
          rng = seed;
        const pending = [];
        Math.random = () => (rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0) / 4294967296;
        performance.now = () => clock;
        window.requestAnimationFrame = fn => pending.push(fn);
        window.step = n => {
          const view = document.getElementById('view'),
            gl = view.getContext('webgl2') || view.getContext('webgl'),
            pixel = new Uint8Array(4);
          while (n--) {
            clock += 100;
            pending.splice(0).forEach(fn => fn(clock));
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
          }
        };
      }, fixture.seed);
      await page.goto('https://fixture.invalid/preview.html');
      const { shots, issues, ...report } = await page.evaluate(study, { ...fixture, tier });
      const label = fixture.seed + '-' + tier;
      for (const [name, uri] of Object.entries(shots))
        writeFileSync(out + '/' + label + '-' + name + '.webp', Buffer.from(uri.split(',')[1], 'base64'));
      failures.push(...issues.map(x => label + ' ' + x));
      console.log(label, Object.keys(shots).length, 'views', JSON.stringify(report));
      await page.close();
    }
  assert.deepEqual(failures, []);
} finally {
  await browser.close();
}

function study({ seed, map, path, junction, store, flood, yaw, lowYaw, branchYaw, tier }) {
  const issues = [],
    shots = {},
    cost = {};
  const check = (ok, why) => {
    if (!ok) issues.push(why);
  };
  const gfx = document.getElementById('gfxBtn');
  for (let i = 0; i < 3 && !gfx.textContent.endsWith(tier); i++) gfx.click();
  check(gfx.textContent.endsWith(tier), 'missing graphics tier');
  document.getElementById('beginBtn').click();
  document.querySelector('#mapCards [data-m="' + map + '"]').click();
  document.getElementById('mapGo').click();
  const T = window.__tidefall,
    { S, cam } = T;
  T.settle();
  T.hold(); // Let the visual clock run and advance the rules only at specified stages.
  if (T.st.seed !== seed) throw Error('Wrong map');
  for (const id in S.TECH) T.st.tech[id] = true;
  const tile = i => T.st.list[i],
    tracks = path.slice(1, -1),
    end = path.at(-1),
    stock = () => {
      for (const k in T.st.res) T.st.res[k] = 5000;
    },
    build = (id, type = 'station') => {
      stock();
      if (!S.place(T.st, type, tile(id))) throw Error('Cannot build ' + type + ' on ' + id);
    },
    frame = n => {
      T.drainEvents();
      window.step(n);
    },
    checkLine = live => {
      const lines = S.liveTrack(T.st);
      check(
        live ? lines.length === 1 && lines[0].people && lines[0].tiles.length === tracks.length : !lines.length,
        'unexpected rules network',
      );
      check(T.live.trains === Number(live), 'wrong number of trains');
    },
    aim = (id, dist = 7, phi = 0.9, theta = yaw) => {
      const t = tile(id);
      cam.target.set(t.x, T.topY(t) + 0.2, t.z);
      Object.assign(cam, { theta, phi, dist });
    },
    snap = name => {
      shots[name] = document.getElementById('view').toDataURL('image/webp', 0.94);
      if (name === 'play' || name === 'line' || name === 'junction') {
        const { calls, tris, geometries, textures } = T.perf();
        cost[name] = { calls, tris, geometries, textures };
      }
    },
    // The regional renderer retains each tile's source vertices. Compare those after real events and world replacement.
    geometry = id =>
      tile(id)
        .v.decor.children.filter(m => m.isMesh)
        .map(m => m.geometry.attributes.position.array),
    matches = (id, before) => {
      const after = geometry(id);
      return before.length === after.length && before.every((a, k) => a.length === after[k].length && a.every((v, i) => v === after[k][i]));
    };
  build(path[0]);
  for (const id of tracks) {
    const t = tile(id);
    if (t.terrain === 'forest') S.consume(T.st, t);
    if (!S.work(T.st, 'rail', t)) throw Error('Cannot lay rail on ' + id);
  }
  build(end);
  aim(junction, 20);
  frame(6);
  checkLine(true);
  const plain = geometry(junction);
  build(store, 'storehouse');
  frame(9);
  check(!matches(junction, plain), 'no branch to storehouse');
  const branch = geometry(junction);
  if (!S.plant(T.st, tile(junction))) throw Error('Cannot replant the junction');
  aim(junction, 7, 0.9, branchYaw);
  frame(6);
  snap('young');
  const trees = () => tile(junction).v.decor.children.find(m => m.geometry?.attributes.aFlex)?.geometry.attributes.position.count || 0,
    young = trees();
  tile(junction).stand = 0.9999; // Let the normal growth tick finish the stand.
  S.tick(T.st, 0.25);
  frame(5);
  check(young > 0 && trees() > young && tile(junction).stand === 1, 'regrowth missing');
  snap('junction');
  // Measure the actual three car transforms across a pause, then sample 1.4 seconds of motion from the same low camera.
  const consist = () => T.rolling()[0].cars.map(c => c.position.clone()),
    start = consist();
  document.getElementById('pauseBtn').click();
  frame(4);
  check(
    consist().every((v, i) => v.equals(start[i])),
    'train moved while paused',
  );
  document.getElementById('pauseBtn').click();
  aim(path[4], 7.5, 1.2, lowYaw);
  frame(6);
  snap('low');
  frame(7);
  snap('moving');
  const moved = consist().map((v, i) => v.distanceTo(start[i]));
  check(moved.length === 3 && moved.every(d => d > 1 && d < 2.2), 'train did not resume at running speed');
  frame(7);
  snap('passing');
  aim(junction, 56, 0.9, 0.55);
  frame(4);
  snap('play');
  aim(path[4], 21, 0.84);
  frame(4);
  snap('line');
  let picks = 0;
  const pick = id => {
    const t = tile(id),
      [clientX, clientY] = T.screen(t);
    if (T.rayPick({ clientX, clientY }) === t) picks++;
    else issues.push('missed pick ' + id);
  };
  for (const id of [...path, store]) pick(id);
  // Sample one complete run including both reversals. Use the actual car transforms and
  // probe the triangles sent to the decoration batch, independent of the path generator.
  const train = T.rolling()[0],
    duration = 2 * (train.len / T.TRAIN.speed + T.TRAIN.wait),
    route = [...path, store].map(tile),
    down = new THREE.Vector3(0, -1, 0),
    ray = new THREE.Raycaster(),
    motion = { samples: 0, gap: Infinity, step: 0, blocked: 0, unsupported: 0 };
  let previous;
  for (let i = 0; i <= Math.ceil(duration * 20); i++) {
    T.animRail(i / 20);
    const next = consist();
    for (let j = 0; j < next.length; j++) {
      if (previous) motion.step = Math.max(motion.step, next[j].distanceTo(previous[j]));
      if (j) motion.gap = Math.min(motion.gap, next[j].distanceTo(next[j - 1]));
    }
    const resting = previous && previous[0].equals(next[0]);
    previous = next;
    if (resting) continue;
    const engine = train.cars[0];
    const near = route
      .filter(t => Math.hypot(engine.position.x - t.x, engine.position.z - t.z) < 1.15)
      .flatMap(t => (t.b ? [t.v.decor, T.viewOf(t).g] : [t.v.decor]));
    for (const side of [-0.1, 0, 0.1]) {
      const at = new THREE.Vector3(side, 0, 0).applyQuaternion(engine.quaternion).add(engine.position);
      ray.set(at.clone().addScaledVector(down, -0.32), down);
      const hit = ray.intersectObjects(near, true)[0];
      motion.samples++;
      if (!hit || hit.point.y < at.y - 0.11) {
        motion.unsupported++;
        motion.firstMiss ||= [at.toArray(), hit?.point?.toArray(), i];
      } else if (hit.point.y > at.y + 0.055) {
        motion.blocked++;
        motion.firstHit ||= [at.toArray(), hit?.point?.toArray(), i];
      }
    }
  }
  check(motion.gap > 0.26 && motion.step < 0.16, 'cars collapsed or jumped during reversal');
  check(motion.blocked === 0 && motion.unsupported === 0, 'rolling stock lacks support or clearance');
  const saved = tracks.map(geometry);
  T.save();
  // Upgrade both stops with the real rules before restoring the original service.
  const approach = tracks.at(-1);
  for (let level = 2; level <= 3; level++) {
    for (const id of [end, store]) {
      stock();
      if (!S.upgrade(T.st, tile(id))) throw Error(S.canUpgrade(T.st, tile(id)).why);
    }
    frame(12);
    for (const id of [end, store]) {
      const v = T.viewOf(tile(id));
      check(v.level === level, 'stale upgrade model on ' + id);
      // Both freight spurs approach from +X. Stay on that side to clear the Spine's peak.
      const theta = id === store ? Math.PI / 2 - Math.sign(Math.cos(v.g.rotation.y)) * 0.72 : v.g.rotation.y + 0.5;
      aim(id, 5.8, 0.9, theta);
      frame(1);
      snap((id === end ? 'station' : 'freight') + level);
      pick(id);
    }
  }
  if (!T.loadGame()) throw Error('Save did not load');
  check(
    [end, store].every(id => tile(id).b.level === 1),
    'stop upgrades survived loading an earlier save',
  );
  aim(path[4], 21, 0.84);
  frame(6);
  checkLine(true);
  check(
    tracks.every((id, i) => tile(id).rail && matches(id, saved[i])),
    'reload changed track or forest',
  );
  pick(junction);
  snap('reload');
  check(S.consume(T.st, tile(junction)) && tile(junction).terrain === 'meadow', 'cannot clear junction');
  frame(4);
  check(matches(junction, branch), 'clearing changed the spur');
  S.demolish(T.st, tile(store).b);
  frame(6);
  checkLine(true);
  check(matches(junction, plain), 'storehouse spur survived demolition');
  build(store, 'storehouse');
  frame(5);
  check(matches(junction, branch), 'missing restored spur');
  const connected = geometry(approach),
    memory = [];
  aim(approach, 7, 1.06, 2.3);
  for (let i = 0; i < 3; i++) {
    S.demolish(T.st, tile(end).b);
    frame(6);
    checkLine(false);
    if (!i) {
      check(!matches(approach, connected), 'approach still leads to demolished station');
      snap('removed');
      pick(approach);
    }
    // Keep every car in view for all memory samples, including on Low without a shadow pass.
    aim(path[4], 21, 0.84);
    build(end);
    frame(12);
    checkLine(true);
    check(matches(approach, connected), 'station approach failed to reconnect');
    memory.push(T.perf().geometries);
  }
  check(memory[1] === memory[2], 'geometry count changed over repeated restarts (' + memory + ')');
  aim(approach, 7, 1.06, 2.3);
  frame(1);
  snap('restored');
  // Sample the actual triangles. Empty corners of a rotated model's
  // world-aligned bounding box can reach across a bend.
  const clearsTrack = model => {
    const way = T.rolling()[0].pts;
    for (let j = 1; j < way.length; j++) {
      const a = way[j - 1],
        b = way[j],
        dx = b.x - a.x,
        dz = b.z - a.z,
        length = Math.hypot(dx, dz);
      for (let k = 0; k < length; k += 0.025)
        for (const offset of [-0.15, -0.075, 0, 0.075, 0.15]) {
          const y = a.y + ((b.y - a.y) * k) / length;
          ray.set(new THREE.Vector3(a.x + (dx * k - dz * offset) / length, y + 0.34, a.z + (dz * k + dx * offset) / length), down);
          if (ray.intersectObject(model, true).some(hit => hit.distance < 0.35)) return false;
        }
    }
    return true;
  };
  if (seed === 3645) {
    // A legal home on a working bend used to engulf the last wagon.
    build(229, 'habitat');
    frame(12);
    const home = tile(229),
      model = T.viewOf(home).g;
    const box = new THREE.Box3().setFromObject(model);
    check(Math.hypot(model.position.x - home.x, model.position.z - home.z) > 0.4, 'no space for the cottage');
    check(Math.abs(box.min.y - T.topY(home)) < 0.05, 'floating cottage');
    check(clearsTrack(model), 'track inside the cottage');
    aim(229, 4.8, 0.99, 1.3);
    frame(2);
    pick(229);
    snap('cottage');
    S.demolish(T.st, home.b);
    frame(6);
  }
  T.st.sea = 1.32;
  S.tick(T.st, 0.25);
  aim(flood[0], 9, 0.85);
  frame(16);
  checkLine(false);
  for (const id of path) check(tile(id).flooded === flood.includes(id), 'wrong flood extent on ' + id);
  for (const id of flood) {
    check(!geometry(id).length, 'submerged track still drawn on ' + id);
    pick(id);
  }
  snap('flood');
  // A platform can stand on track, including one that continues beyond it.
  // Once the coast floods, the inland stub must not make a train double back.
  if (seed === 3645) {
    stock();
    for (const id of [206, 207]) check(S.work(T.st, 'rail', tile(id)), 'cannot extend track to ' + id);
    build(204);
    frame(10);
    const through = () => T.live.trains === 1 && ['204,205,206', '206,205,204'].includes(window.route?.join());
    check(through(), 'unexpected route through stop ' + window.route);
    aim(204, 6.3, 1.02, T.viewOf(tile(204)).g.rotation.y + 0.3);
    frame(1);
    snap('through');
    // A cyclone can wreck a platform without closing the track between its neighbours.
    build(205);
    frame(12);
    const middle = tile(205);
    aim(205, 4.8, 1.04, T.viewOf(middle).g.rotation.y + 0.3);
    S.wreckTile(T.st, middle);
    frame(12);
    const damaged = T.viewOf(middle);
    check(through(), 'lost service through wrecked stop');
    check(damaged.rubble?.visible && !damaged.extras.visible, 'missing wrecked stop');
    check(through() && damaged.rubble && clearsTrack(damaged.rubble), 'wreckage on live track');
    snap('wrecked');
    stock();
    check(S.rebuild(T.st, middle), 'cannot rebuild stop');
    frame(12);
    const repaired = T.viewOf(middle);
    check(!repaired.rubble?.visible && repaired.extras.visible, 'repair failed to restore platform');
    check(T.live.trains === 1 && clearsTrack(repaired.extras), 'rebuilt stop blocks live track');
    snap('repaired');
    const hub = tile(53);
    if (hub.terrain === 'forest') S.consume(T.st, hub);
    build(53);
    for (let i = 0; i < 2; i++) {
      stock();
      check(S.upgrade(T.st, hub), 'dense terminal upgrade');
    }
    for (const n of S.nbrs(T.st, hub)) {
      if (n.terrain === 'forest') S.consume(T.st, n);
      stock();
      check(S.work(T.st, 'rail', n), 'missing spoke ' + n.i);
    }
    frame(12);
    const v = T.viewOf(hub);
    check(v.extras.scale.x === v.extras.scale.y, 'stretched terminal clock');
    aim(53, 4.8, 0.96, v.g.rotation.y + 0.3);
    frame(2);
    pick(53);
    snap('dense');
  }
  return { shots, issues, picks, memory, cost, motion };
}
