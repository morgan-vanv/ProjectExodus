// A dry track must clear the raised gate. Inundating its lower end must restore the sea wall.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch } from './shot.mjs';

const out = process.env.OUT || 'dist/crossing',
  html = readFileSync(process.env.PREVIEW || 'preview.html', 'utf8').replace(
    'window.__tidefall = {',
    'window.__tidefall = { topY, drainEvents, hold: () => { speed = 0; camGo = null; },',
  );
mkdirSync(out, { recursive: true });
const browser = await launch();
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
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
        // Synchronous frame bursts on native GL sometimes leave transparent geometry in the capture.
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      }
    };
  }, 3645);
  await page.goto('https://fixture.invalid/preview.html');
  await page.evaluate(() => {
    const T = window.__tidefall;
    document.getElementById('beginBtn').click();
    document.getElementById('mapGo').click();

    T.settle();
    T.hold();
    const { S, st, cam } = T;
    for (const k in S.TECH) st.tech[k] = true;
    for (const k in st.res) st.res[k] = 5000;
    const [station, low, high, up] = [207, 191, 174, 156].map(i => st.list[i]);
    if (!S.place(st, 'station', station) || ![low, high, up].every(t => S.work(st, 'rail', t)) || !S.work(st, 'levee', high))
      throw Error('Crossing build failed');
    T.drainEvents();
    window.focusGate = () => cam.target.set(high.x + 0.87, T.topY(high) + 0.08, high.z);
    Object.assign(cam, { theta: 0.86, phi: 1.14, dist: 4.3 });
    window.inspectGate = wet => {
      if (wet && !low.flooded) {
        st.sea = 3.35;
        S.tick(st, 0.25);
        T.drainEvents();
      }
      if (!!low.flooded !== wet || high.flooded || !high.levee || !low.rail) throw Error('Unexpected flood state');
      // Probe the actual local meshes that are copied into the regional decoration batch.
      const y = T.topY(high);
      const hit = (x, h, z, dx, dy, far) => {
        const ray = new THREE.Raycaster(new THREE.Vector3(high.x + x, y + h, high.z + z), new THREE.Vector3(dx, dy, 0), 0, far);
        return ray.intersectObjects([high.v.decor, low.v.decor], true)[0]?.point.y - y;
      };
      return {
        obstruction: [-0.1, 0, 0.1].some(z => [0.17, 0.29, 0.36].some(h => Number.isFinite(hit(1.1, h, z, -1, 0, 0.51)))),
        crest: Number.isFinite(hit(0.8, 0.8, 0, 0, -1, 0.34)),
        railheads: [0.68, 0.8, 0.864, 0.868, 0.94, 1.03].flatMap(x => [-0.13, 0.13].map(z => hit(x, 0.16, z, 0, -1, 0.6))),
      };
    };
  });
  let dry;
  for (const view of ['gate', 'grade', 'flood']) {
    await page.evaluate(view => {
      if (view === 'grade') Object.assign(window.__tidefall.cam, { theta: 0.38, phi: 0.58, dist: 5.2 });
      if (view === 'flood') window.inspectGate(true);
    }, view);
    const { uri, probe } = await page.evaluate(view => {
      window.step(22);
      window.focusGate();
      window.step(1);
      return { uri: document.getElementById('view').toDataURL('image/webp', 0.94), probe: window.inspectGate(view === 'flood') };
    }, view);
    writeFileSync(out + '/' + view + '.webp', Buffer.from(uri.split(',')[1], 'base64'));
    if (view === 'gate') dry = probe;
    if (view === 'flood') assert.ok(probe.crest && probe.obstruction, 'flood left an opening');
  }
  console.log(dry);
  assert.ok(dry.crest && !dry.obstruction, 'wall blocks rolling stock or lost its crest');
  assert.ok(
    dry.railheads.every(h => h > 0.005 && h < 0.15),
    'rail lost at the grade change',
  );
  assert.ok(Math.abs(dry.railheads[4] - dry.railheads[6]) < 0.01, 'step across tile boundary');
} finally {
  await browser.close();
}
