// Native visual diagnostic, kept out of the headless browser suite.
// CHROME=/usr/bin/chromium NATIVE_GL=1 node tools/verify-joins.mjs
// Set PREVIEW to an older portable build, or OUT to keep separate captures.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch } from './shot.mjs';

const out = process.env.OUT || 'dist/joins';
mkdirSync(out, { recursive: true });
// Expose the production camera, event drain and ray test only in the disposable page.
const html = readFileSync(process.env.PREVIEW || 'preview.html', 'utf8').replace(
  'window.__tidefall = {',
  'window.__tidefall = { camera, topY, rayPick: pick, drainEvents,',
);
const browser = await launch();
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', r => (r.request().isNavigationRequest() ? r.fulfill({ contentType: 'text/html', body: html }) : r.abort()));
  await page.addInitScript(() => {
    let clock = 0,
      pending = [],
      rng = (window.TIDEFALL_SEED = 3645);
    Math.random = () => (rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0) / 4294967296;
    performance.now = () => clock;
    window.requestAnimationFrame = cb => pending.push(cb);
    window.step = (n = 3) => {
      while (n--) {
        clock += 50;
        pending.splice(0).forEach(fn => fn(clock));
      }
    };
  });
  await page.goto('https://fixture.invalid/preview.html');
  await page.evaluate(() => {
    document.getElementById('beginBtn').click();
    document.getElementById('mapGo').click();
    window.step(24);
    const { cam, camera, topY, st, S } = window.__tidefall;
    if (st.seed !== 3645) throw Error('Wrong island');
    const open = t => t && !t.river && !t.flooded && ['hill', 'meadow'].includes(t.terrain);
    window.joins = st.list.filter(open).flatMap(a =>
      S.nbrs(st, a)
        .filter(b => open(b) && a.i < b.i && a.elev === b.elev)
        .map(b => [a, b]),
    );
    window.project = (a, b, along, across) => {
      const dx = (b.x - a.x) / Math.sqrt(3),
        dz = (b.z - a.z) / Math.sqrt(3);
      const p = cam.target.clone().set((a.x + b.x) / 2 - dz * along + dx * across, topY(a), (a.z + b.z) / 2 + dx * along + dz * across);
      p.project(camera);
      return [(1 + p.x) / 2, (1 - p.y) / 2];
    };
  });

  const samples = [];
  for (const tier of ['balanced', 'low']) {
    for (const yaw of [0.55, 2.6, 4.7]) {
      const { uri, ...sample } = await page.evaluate(
        ([tier, yaw]) => {
          const { cam, st } = window.__tidefall,
            btn = document.getElementById('gfxBtn');
          for (let i = 0; i < 3 && !btn.textContent.endsWith(tier); i++) btn.click();
          if (!btn.textContent.endsWith(tier)) throw Error(tier);
          const home = st.list[st.home];
          cam.target.set(home.x, 1.1, home.z);
          Object.assign(cam, { theta: yaw, phi: 0.96, dist: 25 });
          window.step();
          const c = document.getElementById('view'),
            { width, height } = c;
          const copy = Object.assign(document.createElement('canvas'), { width, height }),
            ctx = copy.getContext('2d');
          ctx.drawImage(c, 0, 0);
          const px = ctx.getImageData(0, 0, width, height).data;
          const light = (x, y) => {
            const i = 4 * (Math.floor(x) + Math.floor(y) * width);
            return px[i] + 2 * px[i + 1] + px[i + 2];
          };
          // Mask the shoulders of level-ground pairs and their adjacent triangle fans.
          // Masking in canvas space covers oblique views and any internal resolution.
          ctx.clearRect(0, 0, width, height);
          for (const [a, b] of window.joins) {
            ctx.beginPath();
            for (const [k, d] of [
              [-0.405, -0.75],
              [0.405, -0.75],
              [0.405, 0.75],
              [-0.405, 0.75],
            ]) {
              const [x, y] = window.project(a, b, k, d);
              ctx.lineTo(x * width, y * height);
            }
            ctx.fill();
          }
          const mask = ctx.getImageData(0, 0, width, height).data;
          let total = 0;
          let specks = 0;
          for (let y = 2; y < height - 2; y++)
            for (let x = 2; x < width - 2; x++) {
              if (!mask[4 * (y * width + x) + 3]) continue;
              total++;
              // Dashes are much darker than the surrounding surface. Count only
              // isolated specks, excluding broad patches of shadow and vegetation.
              const bright = light(x, y) / 0.53;
              let n = 0;
              for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (light(x + dx, y + dy) > bright) n++;
              if (n >= 7) specks++;
            }
          return { tier, yaw, total, specks, uri: c.toDataURL('image/webp', 0.94) };
        },
        [tier, yaw],
      );
      writeFileSync(out + '/' + tier + '-' + yaw + '.webp', Buffer.from(uri.split(',')[1], 'base64'));
      console.log(sample.tier, sample.yaw, sample.specks + '/' + sample.total, 'isolated dark samples');
      samples.push(sample);
    }
  }

  // In six native views, the broken wash in c962c8d produces 1.36–2.36
  // isolated dark pixels per thousand. The corrected version gives 0.04–0.41.
  for (const { tier, yaw, total, specks } of samples) {
    assert(total > 0, 'No visible joins');
    assert(specks / total < 0.0008, 'Thin dark marks concentrated on ' + tier + ' joins at yaw ' + yaw);
  }
  // The field can report a full-width crossing even if its triangulation
  // cuts a notch out of each bank. Inspect the actual surface on both tiles.
  const crossings = await page.evaluate(() => {
    const { st, S, water } = window.__tidefall;
    let count = 0;
    for (const a of st.list.filter(t => t.river && t.v.fresh))
      for (const b of S.nbrs(st, a)) {
        if (!b?.river || !water.linked(a, b)) continue;
        const pos = a.v.fresh.mesh.geometry.attributes.position,
          dx = (b.x - a.x) / Math.sqrt(3),
          dz = (b.z - a.z) / Math.sqrt(3),
          intervals = [];
        for (let i = 0; i < pos.count; i += 3) {
          const edge = [];
          for (let j = i; j < i + 3; j++) {
            const x = pos.getX(j),
              z = pos.getZ(j);
            if (Math.abs(x * dx + z * dz - Math.sqrt(3) / 2) < 1e-5) edge.push(z * dx - x * dz);
          }
          if (edge.length >= 2) intervals.push([Math.min(...edge), Math.max(...edge)]);
        }
        for (let k = -25; k <= 25; k++)
          if (water.wet(a, b, k / 100) && !intervals.some(([lo, hi]) => lo - 1e-5 <= k / 100 && hi + 1e-5 >= k / 100))
            throw Error('Surface stops short of river edge ' + a.i + ' to ' + b.i + ' at ' + k / 100);
        count++;
      }
    return count;
  });
  assert(crossings > 0, 'No river crossings');
  console.log(crossings, 'river edges meet their neighbours');
  const picks = await page.evaluate(() => {
    const { st, S, cam, rayPick, drainEvents } = window.__tidefall;
    for (const k in S.TECH) st.tech[k] = true;
    for (const k in st.res) st.res[k] = 5000;
    const pair = window.joins.find(([a, b]) => a.terrain === 'meadow' && b.terrain === 'meadow' && !a.feat && S.canWork(st, 'fill', a).ok);
    if (!pair) throw Error('No buildable meadow pair');
    const [a, b] = pair;
    cam.target.set((a.x + b.x) / 2, 1.1, (a.z + b.z) / 2);
    Object.assign(cam, { dist: 9, phi: 0.45 });
    let passes = 0;
    for (const op of [null, 'fill', 'level']) {
      if (op && !S.work(st, op, a)) throw Error(op);
      drainEvents();
      for (const yaw of [0.55, 2.6, 4.7]) {
        cam.theta = yaw;
        window.step();
        for (const t of [a, b]) {
          // Click just inside the shared edge, then allow for occlusion when
          // one of the two tiles has been raised to form a cliff.
          const [x, y] = window.project(t, t === a ? b : a, 0, op === 'fill' ? -0.45 : -0.003);
          const hit = rayPick({ clientX: x * innerWidth, clientY: y * innerHeight });
          if (hit !== t) throw Error('Expected ' + t.i + ' at yaw ' + yaw + ' (' + (op || 'initial') + '), got ' + hit?.i);
          passes++;
        }
      }
    }
    if (a.elev !== b.elev) throw Error('Unrestored join');
    return passes;
  });
  console.log(picks, 'ray picks across a meadow join, raised edge and restored join');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
