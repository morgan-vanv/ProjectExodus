// Run CHROME=/usr/bin/chromium NATIVE_GL=1 node tools/verify-harbor.mjs after node tools/preview.mjs.
// Set PREVIEW and OUT to compare against a prior standalone build. Only the disposable page gains hooks.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch } from './shot.mjs';

const out = process.env.OUT || 'dist/harbor',
  html = readFileSync(process.env.PREVIEW || 'preview.html', 'utf8').replace(
    'window.__tidefall = {',
    'window.__tidefall = { H, topY, seaY:()=>seaHeight(time), coast:()=>foreshore, rayPick: pick, drainEvents, loadGame, ' +
      'hold: () => { speed = 0; camGo = null; }, rolling: () => trains, viewOf: b => views.get(b.id),',
  ),
  fixtures = [
    { seed: 3645, map: 'island', dock: 207, boat: 222, first: 191, stops: [206, 192] },
    { seed: 505, map: 'ridge', dock: 176, boat: 177, first: 175, stops: [193, 158] },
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

function study({ seed, map, dock, boat, first, stops, tier }) {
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
    view = i => T.viewOf(tile(i).b),
    stock = () => {
      for (const k in T.st.res) T.st.res[k] = 5000;
    },
    build = (id, type) => {
      stock();
      if (!S.place(T.st, type, tile(id))) throw Error('Cannot build ' + type + ' on ' + id);
    },
    frame = n => {
      T.drainEvents();
      window.step(n);
    },
    water = Math.atan2(tile(boat).x - tile(dock).x, tile(boat).z - tile(dock).z),
    aim = (dist = 5.8, phi = 1, theta = water - 0.87) => {
      const t = tile(dock),
        n = tile(boat);
      cam.target.set((t.x * 2 + n.x) / 3, T.topY(t), (t.z * 2 + n.z) / 3);
      Object.assign(cam, { theta, phi, dist });
    },
    snap = name => {
      shots[name] = document.getElementById('view').toDataURL('image/webp', 0.94);
      if (name === 'play' || name === 'close' || name === 'rail') {
        const { calls, tris, geometries, textures } = T.perf();
        cost[name] = { calls, tris, geometries, textures };
      }
    };
  let picks = 0;
  const pick = (...ids) => {
    for (const id of ids) {
      const t = tile(id),
        [clientX, clientY] = T.screen(t);
      if (T.rayPick({ clientX, clientY }) === t) picks++;
      else issues.push('missed pick ' + id);
    }
  };
  const pair = [dock, boat],
    down = new THREE.Vector3(0, -1, 0),
    ray = new THREE.Raycaster(),
    reach = {},
    visible = () => {
      const meshes = [];
      view(dock).g.traverseVisible(m => {
        if (m.isMesh) meshes.push(m);
      });
      return meshes;
    };
  // Test the hull itself against the real beach and rock draw, independently
  // of the low-water berth search. Check the line reaches both ends.
  function tender(name) {
    const { tender: boat, painter, dock: plan } = view(dock);
    check(boat?.visible && painter?.visible, name + ' missing moored tender');
    if (!boat?.visible) return;
    const wy = T.seaY(),
      p = new THREE.Vector3(),
      mesh = boat.children[0],
      pos = mesh.geometry.attributes.position;
    check(Math.abs(boat.position.y + plan.top - wy - 0.018) < 1e-4, name + ' tender off waterline');
    for (let i = 0; i < pos.count; i += 3) {
      p.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
      ray.set(p.setY(wy + 2), down);
      if (ray.intersectObject(T.coast()).some(hit => hit.point.y > wy - 0.04)) {
        issues.push(name + ' tender grounded on rock or beach');
        break;
      }
    }
    const end = p.set(0, 0.5, 0).applyMatrix4(painter.matrix);
    check(Math.abs(end.y - plan.deck - 0.048) < 1e-4 && Math.abs(end.x - plan.end + 0.065) < 1e-4, name + ' painter detached');
  }
  // Inspect the transformed model, including the shift to make room for a train.
  // An isolated lamp projecting over the water is no substitute for supporting piles.
  function pier(name) {
    tender(name);
    const t = tile(dock),
      meshes = visible().filter(m => m.parent !== view(dock).tender && m !== view(dock).painter),
      dx = Math.sin(water),
      dz = Math.cos(water),
      pt = new THREE.Vector3();
    let edge = 0,
      pile = 0;
    for (const m of meshes) {
      const p = m.geometry.attributes.position;
      for (let i = 0; i < p.count; i++) {
        pt.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld);
        const out = (pt.x - t.x) * dx + (pt.z - t.z) * dz;
        edge = Math.max(edge, out);
        if (pt.y < T.st.sea * T.H) pile = Math.max(pile, out);
      }
    }
    reach[name] = [+edge.toFixed(3), +pile.toFixed(3)];
    check(edge > 1.18 && pile > 1, name + ' pier or piles stop short of water');
    if (!t.levee) return;
    for (const d of [0.79, 0.88, 0.91]) {
      ray.set(pt.set(t.x + d * dx, T.topY(t) + 2, t.z + d * dz), down);
      const hits = ray.intersectObjects(meshes);
      check(
        hits.some(hit => hit.point.y > T.topY(t) + S.WALL * T.H + 0.04),
        name + ' missing deck above levee at ' + d,
      );
    }
  }
  // Sweep five offsets along the working train path, including through the turn.
  function clear(name) {
    const pts = T.rolling()[0]?.pts;
    if (!pts?.length) return issues.push(name + ' train missing');
    const meshes = visible();
    for (let j = 1; j < pts.length; j++) {
      const a = pts[j - 1],
        b = pts[j],
        dx = b.x - a.x,
        dz = b.z - a.z,
        len = Math.hypot(dx, dz);
      for (let s = 0; s < len; s += 0.025)
        for (const side of [-0.15, -0.075, 0, 0.075, 0.15]) {
          const y = a.y + ((b.y - a.y) * s) / len;
          ray.set(new THREE.Vector3(a.x + (s * dx - side * dz) / len, y + 0.34, a.z + (s * dz + side * dx) / len), down);
          if (ray.intersectObjects(meshes).some(hit => hit.distance < 0.35)) return issues.push(name + ' dock blocks train');
        }
    }
  }
  T.st.pop = 40;
  build(dock, 'dock');
  aim();
  frame(8);
  snap('dock');
  const lift = () => view(dock).lift.weight[0];
  const start = lift();
  frame(7);
  check(Math.abs(lift() - start) > 0.1, 'working dock has a static winch');
  snap('hoist');
  const pause = document.getElementById('pauseBtn');
  pause.click();
  const highLoad = lift();
  frame(3);
  check(lift() === highLoad, 'winch moved while paused');
  pause.click();
  pick(dock);
  pier('dock');
  build(boat, 'boat');
  aim(5.5, 1.18, water + (seed === 505 ? -0.76 : 1.19));
  frame(8);
  snap('quay');
  stock();
  check(S.work(T.st, 'levee', tile(dock)), 'cannot wall dock');
  aim();
  frame(8);
  snap('wall');
  pier('wall');
  // A single approach opposite the shoal aims the buffer straight at the slip.
  build(first, 'station');
  stock();
  check(S.work(T.st, 'rail', tile(dock)), 'cannot lay rail');
  aim(7, 0.78, water - 1);
  frame(8);
  snap('buffer');
  pier('buffer');
  S.demolish(T.st, tile(first).b);
  for (const stop of stops) build(stop, 'station');
  frame(10);
  snap('rail');
  pick(...pair);
  pier('rail');
  clear('rail');
  aim(56, 0.9, 0.55);
  frame(3);
  snap('play');
  pick(...pair);
  aim(21, 0.8);
  frame(3);
  snap('close');
  pick(...pair);
  aim(6.8);
  for (let level = 2; level <= 3; level++) {
    for (const id of pair) {
      stock();
      check(S.upgrade(T.st, tile(id)), 'failed upgrade on ' + id);
    }
    frame(8);
    for (const id of pair) check(view(id).level === level, 'wrong stage on ' + id);
    snap('level' + level);
    pick(...pair);
    pier('level' + level);
    clear('level' + level);
  }
  for (const type of ['boat', 'dock']) S.setPriority(T.st, type, 0);
  const idleHeight = lift();
  frame(4);
  check(lift() === idleHeight, 'uncrewed winch still moving');
  check(view(boat).reef[0] === 1, 'idle crew left the sail up');
  check(
    pair.every(id => !tile(id).b.out && !view(id).on),
    'idle harbor still active',
  );
  snap('idle');
  for (const type of ['boat', 'dock']) S.setPriority(T.st, type, 3);
  frame(4);
  check(view(boat).reef[0] === 0, 'crew did not set sail');
  check(
    pair.every(id => tile(id).b.out > 0),
    'harbor did not restart',
  );
  for (const id of pair) S.wreckTile(T.st, tile(id));
  frame(6);
  check(
    pair.every(id => view(id).rubble?.visible && !view(id).extras.visible),
    'missing damage',
  );
  clear('wreck');
  check(!view(dock).tender.visible && !view(dock).painter.visible, 'wrecked dock kept its tender');
  snap('wreck');
  T.save();
  const repair = () => {
    for (const id of pair) {
      stock();
      check(S.rebuild(T.st, tile(id)), 'cannot rebuild ' + id);
    }
    frame(8);
    check(
      pair.every(id => !view(id).rubble?.visible && view(id).extras.visible),
      'repair failed',
    );
    pier('repaired');
    clear('repaired');
  };
  repair();
  snap('repaired');
  if (!T.loadGame()) throw Error('save did not load');
  T.hold();
  aim(6.8);
  frame(8);
  check(
    pair.every(id => tile(id).b.level === 3 && view(id).rubble?.visible),
    'damage lost on reload',
  );
  snap('reload');
  clear('reload');
  pick(...pair);
  repair();
  // Advance the actual weather timers to the middle and end of a storm.
  T.st.res.food = 75;
  S.startEvent(T.st, 'storm');
  T.st.ev.pending.t = 0.01;
  S.tick(T.st, 0.25);
  T.st.ev.active.t = 25;
  S.tick(T.st, 0.25);
  T.hold();
  aim(7, 0.9);
  frame(16);
  check(T.st.surge > 0.49 && tile(boat).b.down && !view(boat).on, 'boat still fishing in storm');
  check(view(boat).reef[0] === 1, 'storm sail still up');
  const high = view(boat).g.position.y;
  tender('storm');
  snap('storm');
  T.st.ev.active.t = tile(boat).b.storm = 0.01;
  S.tick(T.st, 0.25);
  frame(16);
  check(T.st.surge === 0 && pair.every(id => tile(id).b.out > 0), 'failed to resume fishing');
  check(view(boat).reef[0] === 0, 'sail still down after storm');
  check(high - view(boat).g.position.y > 0.13, 'boat did not follow surge');
  snap('receded');
  // A boat survives the loss of a shoal. It can still have a full crew.
  const ground = tile(boat);
  ground.stock = 0.00001;
  ground.poll = 1;
  for (let i = 0; i < 3; i++) S.tick(T.st, 0.25);
  frame(6);
  check(!ground.feat && ground.b.out > 0 && S.effect(T.st, 'boat', ground, ground.b.level).val === 0, 'shoal did not collapse');
  check(view(boat).reef[0] === 1 && !view(boat).on, 'depleted shoal still being fished');
  snap('depleted');
  // A marsh can cut off a dock without the rules removing it. Then crowd a
  // single shoal on three sides, including a level-three bow facing the ladder.
  if (seed === 505) {
    const focus = (id, theta, dist, phi) => {
      const t = tile(id);
      cam.target.set(t.x, Math.max(T.topY(t), T.st.sea * T.H) + 0.12, t.z);
      Object.assign(cam, { theta, dist, phi });
      frame(8);
    };
    build(101, 'dock');
    build(119, 'station');
    stock();
    check(S.work(T.st, 'rail', tile(101)), 'missing dry spur');
    focus(101, -2, 5.7, 0.48);
    snap('inlet');
    stock();
    check(S.work(T.st, 'marsh', tile(85)), 'cannot plant last inlet');
    frame(8);
    const mass = () => {
      let n = 0;
      view(101).g.traverseVisible(m => {
        if (m.isMesh) n += m.geometry.attributes.position.count;
      });
      return n;
    };
    check(mass() > 100, 'dry dock disappeared');
    snap('marsh');
    pick(101);
    S.wreckTile(T.st, tile(101));
    frame(4);
    check(mass() > 100, 'dry wreck disappeared');
    build(26, 'boat');
    for (const id of [39, 38, 25]) build(id, 'dock');
    for (const id of [26, 39, 38, 25])
      for (let i = 0; i < 2; i++) {
        stock();
        check(S.upgrade(T.st, tile(id)), 'cannot upgrade in cove');
      }
    focus(26, 2, 5.8, 0.54);
    snap('cove');
    pick(26, 39, 38, 25);
    const p = new THREE.Vector3();
    // Compare actual vertex extents along each approach, including heel.
    const clearance = (id, other, label) => {
      const t = tile(id),
        n = tile(other),
        dx = n.x - t.x,
        dz = n.z - t.z;
      const extent = (site, sign) => {
        let high = -Infinity;
        view(site).g.traverseVisible(m => {
          if (!m.isMesh) return;
          const pos = m.geometry.attributes.position;
          for (let i = 0; i < pos.count; i++) {
            p.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
            high = Math.max(high, (sign * ((p.x - t.x) * dx + (p.z - t.z) * dz)) / Math.sqrt(3));
          }
        });
        return high;
      };
      const gap = -extent(other, -1) - extent(id, 1);
      check(gap > 0.015, label + ' clearance ' + id + ' = ' + gap);
    };
    for (const id of [39, 38, 25]) clearance(id, 26, 'hull');

    // The upgraded platform used to engulf the lamp and ladder of an existing pier.
    build(121, 'dock');
    frame(8);
    const t = tile(121),
      n = tile(104);
    stock();
    check(S.work(T.st, 'platform', n), 'cannot add offshore platform');
    build(104, 'turbine');
    cam.target.set((t.x + 2 * n.x) / 3, T.st.sea * T.H + 0.58, (t.z + 2 * n.z) / 3);
    Object.assign(cam, { theta: Math.atan2(n.x - t.x, n.z - t.z) + 1.28, phi: 1.04, dist: 4.2 });
    for (let level = 1; level <= 3; level++) {
      stock();
      if (level > 1) check(S.upgrade(T.st, n), 'cannot upgrade offshore turbine');
      frame(8);
      clearance(121, 104, 'platform level ' + level);
    }
    snap('platform');
    pick(121, 104);
    stock();
    check(S.work(T.st, 'platform', tile(122)), 'cannot close last channel');
    frame(4);
    check(view(121).dock.blocked, 'pier left in last channel');
    clearance(121, 104, 'closed cove');
    snap('closed');
    check(S.scrapPlatform(T.st, tile(122)), 'cannot reopen channel');
    frame(4);
    check(!view(121).dock.blocked && view(121).dock.end > 1.2, 'pier did not return');
    clearance(121, 104, 'reopened cove');
  }
  const former = tile(dock).b;
  T.st.sea = tile(dock).elev + S.WALL + 0.1;
  S.tick(T.st, 0.25);
  frame(28);
  check(tile(dock).flooded && former.gone && !T.viewOf(former), 'flood left dock standing');
  check(!tile(boat).b.gone && view(boat).g.position.y > T.st.sea * T.H - 0.08, 'flood lost boat');
  aim(9, 0.74);
  frame(3);
  snap('flood');
  pick(...pair);
  return { shots, issues, picks, cost, reach };
}
