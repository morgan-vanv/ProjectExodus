// Disposable clocks and captures only. Use a portable game for PREVIEW.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch } from './shot.mjs';

const { PREVIEW = 'preview.html', OUT = 'dist/remnants', TIERS = 'balanced,low,high' } = process.env;
mkdirSync(OUT, { recursive: true });
const game = readFileSync(PREVIEW, 'utf8').replace(
  'window.__tidefall = {',
  `window.__tidefall = {
    drainEvents, loadGame, topY, decorate, camera, pickAt:pick, coast:()=>foreshore, FOUND, offsetFind,
    hold(){ speed=0; camGo=null },
    waterY:()=>seaHeight(time), viewOf:b=>views.get(b.id),`,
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
    shots = {};
  T.hold();
  T.settle();
  let st = T.st,
    picks = 0;
  const check = (ok, msg) => {
    if (!ok) failures.push(msg);
  };
  const shot = (t, name, dist = 8, theta = 0.55) => {
    T.drainEvents();
    T.hold();
    cam.target.set(t.x, Math.max(T.topY(t), T.waterY()) + 0.12, t.z);
    Object.assign(cam, { dist, theta, phi: 0.91 });
    draw(6);
    const hit = point => {
      const [clientX, clientY] = T.screen(point);
      return T.pickAt({ clientX, clientY });
    };
    const center = hit(t);
    if (center !== t && center?.i === { 62: 63, 77: 78, 110: 111, 215: 216 }[t.i]) {
      // Terrain is authoritative. The edge away from the foreground bank
      // remains pickable, as does the center from the opposite shore.
      check(hit({ ...t, x: t.x - 0.294, z: t.z - 0.509 }) === t, 'edge pick ' + name + ' on ' + t.i);
      if (t.v.hulk) {
        // The centre of the bed is behind the bank. Also project the actual
        // waterline at the translated hull and pick its visible side.
        const m = t.v.hulk,
          q = new THREE.Vector3(t.x + m.position.x, T.waterY() + 0.13, t.z + m.position.z).project(T.camera),
          box = $('view').getBoundingClientRect();
        const picked = T.pickAt({ clientX: box.left + (box.width * (q.x + 1)) / 2, clientY: box.top + (box.height * (1 - q.y)) / 2 });
        check(picked === t, 'visible hull ' + t.i + ' hit ' + picked?.i);
        picks++;
      }
      shots[name + '-bank'] = $('view').toDataURL('image/webp', 0.94);
      picks++;
      cam.theta += Math.PI;
      draw(3);
    }
    check(hit(t) === t, 'pick ' + name + ' on ' + t.i + ' hit ' + center?.i);
    picks++;
    shots[name] = $('view').toDataURL('image/webp', 0.94);
  };
  const restore = () => {
    T.save();
    if (!T.loadGame()) throw Error('load');
    st = T.st;
    T.hold();
    draw();
  };
  for (const k in st.res) st.res[k] = 5000;
  st.ev.next = 1e8;
  const wrecks = st.list.filter(t => t.find === 'wreck'),
    ruins = st.list.filter(t => t.find === 'ruin');
  check(wrecks.length === 2 && ruins.length === 2, 'seeded finds');
  // A buried cache should not change either model geometry or the planting pattern.
  const shape = t => {
    T.decorate(t);
    return t.v.decor.children.map(m => m.geometry && Array.from(m.geometry.attributes.position.array).join()).join('|');
  };
  for (const t of st.list.filter(t => t.cache)) {
    const cached = shape(t);
    t.cache = false;
    check(cached === shape(t), 'cache visible at ' + t.i);
    t.find = 'cache'; // Previous v13 saves used this form.
    check(cached === shape(t), 'legacy cache visible at ' + t.i);
    delete t.find;
    t.cache = true;
    T.decorate(t);
  }
  const [a, b] = ruins;
  const [w, r] = wrecks;
  const hull = t => {
    const m = t.v.hulk;
    check(m?.parent === t.v.decor && m.children.length === 1, 'one welded hull ' + t.i);
    const p = new THREE.Vector3(),
      pos = m.children[0].geometry.attributes.position;
    const ray = new THREE.Raycaster(),
      down = new THREE.Vector3(0, -1, 0);
    for (let i = 0; i < pos.count; i += 3) {
      p.fromBufferAttribute(pos, i).applyMatrix4(m.children[0].matrixWorld);
      ray.set(p.setY(T.waterY() + 2), down);
      if (ray.intersectObject(T.coast()).some(hit => hit.point.y > T.waterY() - 0.04)) {
        failures.push('hulk grounded ' + t.i);
        break;
      }
    }
    check(Math.abs(T.topY(t) + m.position.y - T.waterY() + 0.1) < 1e-4, 'wreck waterline ' + t.i);
  };
  for (const t of ruins) shot(t, 'ruin-' + t.i);
  for (const t of wrecks) {
    shot(t, 'wreck-' + t.i, 7);
    hull(t);
    const pose = m => [m.position.x, m.position.z, m.rotation.y, m.scale.x].join('/');
    const before = pose(t.v.hulk);
    const water = S.nbrs(st, t).find(n => n?.flooded);
    shot(t, 'oblique-' + t.i, 12, Math.atan2(water.x - t.x, water.z - t.z));
    check(pose(t.v.hulk) === before, 'orbit moved wreck ' + t.i);
    check(S.reefIn(st, t) === null, 'old wreck timer');
  }
  shot(a, 'ruin-play', 56);
  shot(w, 'wreck-play', 56);
  const place = (id, t) => {
    if (!S.place(st, id, t)) throw Error('cannot place ' + id + ' on ' + t.i);
  };
  place('habitat', a);
  place('farm', b);
  shot(a, 'block');
  check(!a.find && a.b.found && a.b.level === 2 && !b.find && !b.b.found, 'foundation inheritance');
  check(!S.devEvent(st, 'wreck'), 'storm wreck');
  T.drainEvents();
  const storm = st.list.find(t => t.find === 'wreck' && !wrecks.includes(t));
  if (!storm) throw Error('no new wreck');
  shot(storm, 'storm');
  check(!st.dilemma && S.reefIn(st, storm) === S.WRECK.reef, 'storm should seed a timed wreck');
  hull(storm);
  for (const t of wrecks)
    place(
      'dock',
      st.list.find(n => S.hexDist(n, t) <= S.WRECK.reach && S.canPlace(st, 'dock', n).ok),
    );
  check(S.salvage(st, w, false), 'salvage');
  shot(w, 'salvage', 8, w.i === 62 ? -2.5 : 0.55);
  check(!w.v.hulk && !w.find && w.v.foul.visible && w.poll > 0.5, 'salvage removes hull and stains sea');
  check(S.salvage(st, r, true), 'leave');
  st.ev.queue.find(q => q.ti === r.i && q.fn === 'reef').at = st.t + 1;
  restore();
  const leaving = st.list[r.i],
    founded = st.list[a.i];
  shot(founded, 'block-reload');
  check(founded.b.found && T.viewOf(founded.b), 'foundation lost on reload');
  hull(st.list[storm.i]);
  shot(leaving, 'fading');
  const m = leaving.v.hulk.children[0];
  check(Math.abs(m.material.opacity - 0.5) < 0.001, 'wreck restored mid-fade');
  let freed = 0;
  for (const asset of [m.material, m.geometry]) asset.addEventListener('dispose', () => freed++);
  for (let i = 0; i < 5; i++) S.tick(st, 0.25);
  shot(leaving, 'shoal');
  check(!leaving.v.hulk && !leaving.find && leaving.reef && leaving.v.shoal && leaving.feat === 'shoal', 'shoal handoff');
  check(freed === 2, 'wreck material and geometry cleanup');
  // Interrupt an actual countdown with a real impact. Morgan now clears
  // the hull on impact, even when its fade is already in progress.
  const blocked = st.list[storm.i];
  st.ev.queue.find(q => q.ti === blocked.i && q.fn === 'reef').at = st.t + 1;
  draw(2);
  const hullMat = blocked.v.hulk.children[0].material;
  check(Math.abs(hullMat.opacity - 0.5) < 0.001, 'interrupted countdown did not fade');
  Object.assign(st.star, { ti: blocked.i, next: 0.1, steer: false });
  for (let i = 0; i < 5; i++) S.tick(st, 0.25);
  shot(blocked, 'reef-cancelled');
  check(!blocked.find && !blocked.v.hulk && !blocked.v.shoal && blocked.star === 'sunk', 'impact left a hull or shoal');
  restore();
  check(st.list[r.i].v.shoal && !st.list[r.i].v.hulk && !st.list[w.i].v.hulk, 'wreck lifecycle stale after reload');
  if (map === 'island') {
    T.newGame(st.seed, map);
    T.hold();
    T.settle();
    st = T.st;
    for (const k in st.res) st.res[k] = 5000;
    for (const k in S.TECH) st.tech[k] = true;
    const t = st.list[229];
    place('storehouse', st.list[228]);
    for (const kind of ['rail', 'levee']) {
      check(S.work(st, kind, t), 'failed ' + kind);
      shot(t, kind, 6, 1.57);
      const g = new THREE.Group();
      T.FOUND.ruin(g, t);
      T.offsetFind(g, 0, t);
      const point = new THREE.Vector3();
      let reach = 0;
      for (const m of g.children) {
        m.updateMatrix();
        const p = m.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) {
          point.fromBufferAttribute(p, i).applyMatrix4(m.matrix);
          reach = Math.max(reach, Math.hypot(point.x, point.z));
        }
      }
      check(reach < (t.levee ? 0.705 : 0.866), 'village beyond ' + kind + ' verge at ' + reach);
    }
  }
  const gl = $('view').getContext('webgl2') || $('view').getContext('webgl');
  return { shots, failures, picks, gpu: gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL) };
}
