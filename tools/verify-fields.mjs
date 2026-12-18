// CHROME=/usr/bin/chromium NATIVE_GL=1 node tools/verify-fields.mjs
// Set PREVIEW to a production portable game and OUT to an ignored folder for portraits.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch } from './shot.mjs';

const html = readFileSync(process.env.PREVIEW || 'preview.html', 'utf8').replace(
    'window.__tidefall = {',
    'window.__tidefall = { topY, camera, rayPick: pick, viewOf: t => views.get(t.b.id), drainEvents, hold: () => { speed = 0; camGo = null; },',
  ),
  failures = [],
  browser = await launch();
try {
  for (const [seed, map] of [
    [3645, 'island'],
    [505, 'ridge'],
  ]) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.on('pageerror', e => failures.push(e.message));
    await page.route('**/*', r => (r.request().isNavigationRequest() ? r.fulfill({ contentType: 'text/html', body: html }) : r.abort()));
    await page.addInitScript(seed => {
      window.TIDEFALL_SEED = seed;
      window.TIDEFALL_CALM = true;
      let now = 0;
      const pending = [];
      window.requestAnimationFrame = f => pending.push(f);
      performance.now = () => now;
      window.step = () => {
        now += 100;
        pending.splice(0).forEach(f => f(now));
      };
    }, seed);
    await page.goto('https://fixture.invalid/game.html');
    const { shots, issues, ...report } = await page.evaluate(fields, { seed, map, capture: !!process.env.OUT });
    if (process.env.OUT) {
      mkdirSync(process.env.OUT, { recursive: true });
      for (const [name, uri] of Object.entries(shots))
        writeFileSync(process.env.OUT + '/' + seed + '-' + name + '.webp', Buffer.from(uri.split(',')[1], 'base64'));
    }
    console.log(seed, report);
    failures.push(...issues);
    await page.close();
  }
  assert.deepEqual(failures, []);
} finally {
  await browser.close();
}

function fields({ seed, map, capture }) {
  document.getElementById('beginBtn').click();
  document.querySelector('#mapCards [data-m="' + map + '"]').click();
  document.getElementById('mapGo').click();
  const T = window.__tidefall,
    { S, st, cam, topY } = T;
  T.settle();
  if (st.seed !== seed) throw Error('Wrong island');
  for (const k in S.TECH) st.tech[k] = true;
  for (const k in st.res) st.res[k] = 5000;
  const adjacent = p => S.nbrs(st, p).find(t => t && topY(t) === topY(p) && S.canPlace(st, 'farm', t).ok),
    pasture = st.list.find(t => t.feat === 'herd' && S.canPlace(st, 'pasture', t).ok && adjacent(t)),
    farm = pasture && adjacent(pasture),
    issues = [],
    shots = {},
    reaches = {};
  if (!farm) throw Error('No level field beside a herd');
  let picks = 0;
  T.hold();
  cam.target.set((farm.x + pasture.x) / 2, topY(farm), (farm.z + pasture.z) / 2);
  Object.assign(cam, { theta: 0.55, phi: 0.72, dist: 12 });
  for (let level = 1; level <= 3; level++) {
    for (const [type, t] of [
      ['farm', farm],
      ['pasture', pasture],
    ]) {
      if (!(level === 1 ? S.place(st, type, t) : S.upgrade(st, t))) throw Error('Cannot build ' + type + ' level ' + level);
    }
    T.drainEvents();
    T.hold();
    for (let i = 0; i < 8; i++) window.step();
    if (capture) shots['level' + level] = document.getElementById('view').toDataURL('image/webp', 0.94);
    for (const t of [farm, pasture]) {
      const v = T.viewOf(t),
        p = new THREE.Vector3(),
        label = t.b.type + '-' + t.i + '-L' + level;
      if (v.level !== level || !v.g.visible) throw Error('Missing ' + label);
      // Project every welded and upgraded vertex onto the three pairs of opposing hex normals.
      let reach = 0;
      v.g.traverseVisible(m => {
        if (!m.isMesh) return;
        const pos = m.geometry.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          p.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
          const x = Math.abs(p.x - t.x),
            z = Math.abs(p.z - t.z);
          reach = Math.max(reach, x, (x + Math.sqrt(3) * z) / 2);
        }
      });
      reaches[label] = +reach.toFixed(4);
      if (!reach || reach > Math.sqrt(3) / 2 + 1e-5) issues.push(seed + ' footprint ' + label + ' reach ' + reach);
      const n = t === farm ? pasture : farm;
      for (const u of [0, 0.47]) {
        p.set(t.x + (n.x - t.x) * u, topY(t), t.z + (n.z - t.z) * u).project(T.camera);
        if (T.rayPick({ clientX: ((1 + p.x) * innerWidth) / 2, clientY: ((1 - p.y) * innerHeight) / 2 }) !== t)
          issues.push(seed + ' pick ' + label + ' at ' + u);
        else picks++;
      }
    }
  }
  return { issues, shots, picks, reaches };
}
