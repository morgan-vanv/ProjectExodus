// CHROME=/usr/bin/chromium NATIVE_GL=1 node tools/verify-life.mjs
// Fund the two opening farms, complete drone research, then run a passenger line through a pasture.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch } from './shot.mjs';

const { PREVIEW = 'preview.html', OUT = 'dist/life', TIERS = 'low,balanced' } = process.env;
const html = readFileSync(PREVIEW, 'utf8').replace(
  'window.__tidefall = {',
  `window.__tidefall = { topY, drainEvents, pickAt:pick, graze, animFolk, walkers:()=>folk, tunics:()=>folkMesh?.tunic,
    rolling:()=>trains, hold:()=>{speed=0;camGo=null;}, paused:()=>paused,`,
);
mkdirSync(OUT, { recursive: true });
const failures = [],
  browser = await launch();
try {
  for (const f of [
    { seed: 3645, map: 'island', home: 80, farm: 65, line: [69, 54, 40] },
    { seed: 505, map: 'ridge', home: 113, farm: 112, line: [100, 83, 67] },
  ]) {
    for (const tier of TIERS.split(',')) {
      const page = await browser.newPage({ viewport: { width: 1280, height: 720 } }),
        label = f.seed + '-' + tier;
      page.on('pageerror', e => failures.push(label + ' ' + e.message));
      page.on('console', m => {
        if (m.type() === 'error' && !/net::ERR_/.test(m.text())) failures.push(label + ' ' + m.text());
      });
      await page.route('**/*', r => (r.request().isNavigationRequest() ? r.fulfill({ contentType: 'text/html', body: html }) : r.abort()));
      await page.addInitScript(clock, f.seed);
      await page.goto('https://fixture.invalid/preview.html');
      const { shots, issues, ...stats } = await page.evaluate(study, { ...f, tier });
      for (const [name, uri] of Object.entries(shots))
        writeFileSync(OUT + '/' + label + '-' + name + '.webp', Buffer.from(uri.split(',')[1], 'base64'));
      console.log(label, Object.keys(shots).length, 'views', JSON.stringify(stats));
      failures.push(...issues.map(e => label + ' ' + e));
      await page.close();
    }
  }
  assert.deepEqual(failures, []);
} finally {
  await browser.close();
}

function clock(seed) {
  window.TIDEFALL_SEED = seed;
  window.TIDEFALL_CALM = true;
  let time = 0;
  const frames = [];
  performance.now = () => time;
  window.requestAnimationFrame = fn => frames.push(fn);
  window.step = n => {
    const canvas = document.getElementById('view'),
      gl = canvas.getContext('webgl2') || canvas.getContext('webgl'),
      pixel = new Uint8Array(4);
    while (n--) {
      time += 100;
      frames.splice(0).forEach(fn => fn(time));
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    }
  };
}

function study({ seed, map, tier, home, farm, line }) {
  const byId = id => document.getElementById(id),
    shots = {},
    issues = [],
    check = (ok, msg) => {
      if (!ok) issues.push(msg);
    };
  const button = byId('gfxBtn');
  for (let i = 0; i < 3 && !button.textContent.endsWith(tier); i++) button.click();
  check(button.textContent.endsWith(tier), 'wrong quality');
  byId('beginBtn').click();
  document.querySelector('#mapCards [data-m="' + map + '"]').click();
  byId('mapGo').click();
  const T = window.__tidefall,
    { st, S, cam, topY } = T;
  T.settle();
  if (st.seed !== seed || st.home !== home) throw Error('Wrong map');
  for (const id in S.TECH) if (id !== 'drones') st.tech[id] = true;
  for (const k in st.res) st.res[k] = k === 'food' ? 40 : 5000;
  const frame = (n, a, b = a) => {
      T.drainEvents();
      T.hold();
      cam.target.set((a.x + b.x) / 2, (topY(a) + topY(b)) / 2 + 0.13, (a.z + b.z) / 2);
      Object.assign(cam, { theta: 0.19, phi: 0.77, dist: 5.7 });
      window.step(n);
    },
    snap = name => (shots[name] = byId('view').toDataURL('image/webp', 0.94));
  // A free herd on a meadow below a steep bank needs room for every animal.
  const bank = st.list[seed === 3645 ? 54 : 83];
  frame(3, bank);
  for (const [name, dist, theta] of [
    ['play', 56, 0.55],
    ['cliff', 8, seed === 3645 ? 2.64 : Math.PI],
    ['side', 8, -0.9],
  ]) {
    Object.assign(cam, { dist, theta, phi: 0.9 });
    window.step(3);
    snap('herd-' + name);
    const herd = bank.v.herd.filter(g => g.visible);
    const reachable = herd.filter(g => {
      const { x, z } = g.position;
      const [clientX, clientY] = T.screen({ ...bank, x: bank.x + x, z: bank.z + z });
      return T.pickAt({ clientX, clientY }) === bank;
    });
    check(reachable.length > 0, 'herd wholly behind cliff ' + name);
    check(
      herd.every(g => Math.hypot(g.position.x, g.position.z) < 0.68),
      'herd left meadow',
    );
  }
  const h = st.list[home],
    f = st.list[farm],
    crew = S.place(st, 'farm', f),
    commute = () => S.commute(st, 'farm', f, 1).homes[0]?.by;
  if (!crew?.workers || commute() !== 'foot') throw Error('No opening commute');
  frame(17, h, f);
  snap('walk');

  // Sample actual feet from the instance matrices as workers cross the step in both directions.
  const [high, low] = topY(h) > topY(f) ? [h, f] : [f, h],
    dx = high.x - low.x,
    dz = high.z - low.z,
    tunics = T.tunics(),
    matrix = new THREE.Matrix4(),
    pos = new THREE.Vector3(),
    walker = T.walkers().findIndex(person => !person.stand);
  let crossings = 0,
    deepest = 0;
  if (walker >= 0 && tunics?.visible && tunics.count > walker)
    for (let i = 0; i < 320; i++) {
      T.animFolk(i * 0.05);
      tunics.getMatrixAt(walker, matrix);
      const { x, y, z } = pos.setFromMatrixPosition(matrix);
      const inset = ((x - high.x) * dx + (z - high.z) * dz) / Math.hypot(dx, dz) + Math.hypot(dx, dz) / 2;
      if (inset > 0.03 && inset < 0.17) {
        crossings++;
        deepest = Math.max(deepest, topY(high) - y);
      }
    }
  check(crossings > 0 && deepest < 0.025, 'missing or buried commuter');
  if (!S.startResearch(st, 'drones')) throw Error('Cannot research drones');
  S.tick(st, 0.25);
  frame(17, h, f);
  check(crew.workers > 0 && commute() === 'drone' && !T.live.walking, 'commute after drones');
  snap('drones');

  const [a, p, b] = line.map(i => st.list[i]);
  if (!S.place(st, 'station', a) || !S.work(st, 'rail', p) || !S.place(st, 'station', b) || !S.place(st, 'pasture', p))
    throw Error('Cannot build pasture on line');
  frame(17, p);
  const route = S.liveTrack(st)[0],
    train = T.rolling()[0],
    herd = p.v.herd,
    animals = () => herd.filter(g => g.visible),
    pose = () => JSON.stringify([...animals(), ...(train?.cars || [])].map(g => g.matrixWorld.elements));
  check(route?.people && !route.goods && train?.goods === false, 'false freight');
  const full = animals().length;
  snap('pasture');
  byId('pauseBtn').click();
  window.step(2);
  const frozen = pose();
  window.step(6);
  check(T.paused() && pose() === frozen, 'movement during pause');
  byId('pauseBtn').click();

  // Both station pairs run east–west, with Z constant through the center of the pasture.
  check(a.z === b.z && a.z === p.z, 'wrong rail orientation');
  let clearance = Infinity;
  for (let i = 0; i < 1200; i++) {
    T.graze(p, herd, i * 0.05);
    for (const g of animals()) clearance = Math.min(clearance, Math.abs(g.getWorldPosition(pos).z - p.z));
  }
  check(clearance >= 0.15 && Number.isFinite(clearance), 'animal on running line');
  p.stock = 0.05;
  window.step(3);
  const thin = animals().length;
  check(thin > 0 && thin < full, 'missing stock response');
  snap('thin');
  // Keep the very same stretch of rail through passenger, freight and mixed service.
  const wind = st.list[seed === 3645 ? 83 : 63],
    stop = st.list[seed === 3645 ? 55 : 82];
  for (const k in st.res) st.res[k] = k === 'food' ? 40 : 5000;
  if (!S.place(st, 'turbine', wind)) throw Error('Cannot power warehouses');
  for (const end of [a, b]) {
    S.demolish(st, end.b);
    if (!S.place(st, 'storehouse', end) || !S.upgrade(st, end)) throw Error('No warehouse');
  }
  const service = (stage, people, goods) => {
    frame(25, p);
    const lines = S.liveTrack(st),
      rolling = T.rolling();
    check(lines.length === +(people || goods) && rolling.length === lines.length, stage + ' line count');
    for (const line of [...lines, ...rolling]) check(line.people === people && line.goods === goods, stage + ' train type');
    snap(stage);
  };
  service('freight', false, true);
  S.wreckTile(st, wind);
  service('outage', false, false);
  if (!S.rebuild(st, wind) || !S.place(st, 'station', stop)) throw Error('Cannot restore mixed service');
  service('mixed', true, true);
  return { issues, shots, crossings, deepest, clearance, full, thin };
}
