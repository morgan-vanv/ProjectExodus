// Compare effect traffic and render-target ownership across five normal quality cycles.
// Only the test page exposes the renderer internals. Drive frames synchronously to
// measure the exact buffer views sent to WebGL, including the first frame back.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch } from './shot.mjs';

const { PREVIEW = 'preview.html', OUT = 'dist/efficiency' } = process.env;
const html = readFileSync(PREVIEW, 'utf8').replace(
  'window.__tidefall = {',
  `window.__tidefall = {
    showLinks,clearLinks,showSelLinks, drainEvents,topY,
    people:()=>[folkMesh.tunic, folkMesh.rest],
    effects:()=>[fireMesh,slickMesh?.oil,slickMesh?.sheen,plumes.cloud],
    lines:()=>[linkLines,selLines], shadow:()=>sun.shadow.map,
    hold:()=>{speed=0;camGo=null;},`,
);
mkdirSync(OUT, { recursive: true });
const browser = await launch(),
  errors = [];
try {
  for (const f of [
    { seed: 3645, map: 'island', farm: 65 },
    { seed: 505, map: 'ridge', farm: 112 },
  ]) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => {
      if (m.type() === 'error' && !/net::ERR_/.test(m.text())) errors.push(m.text());
    });
    await page.route('**/*', r => (r.request().isNavigationRequest() ? r.fulfill({ contentType: 'text/html', body: html }) : r.abort()));
    await page.addInitScript(seed => {
      window.TIDEFALL_SEED = seed;
      window.TIDEFALL_CALM = true;
      const queue = [];
      let time = 0;
      performance.now = () => time;
      window.requestAnimationFrame = fn => queue.push(fn);
      const pixel = new Uint8Array(4);
      window.draw = (n = 1) => {
        const canvas = document.getElementById('view'),
          gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
        while (n--) {
          time += 100;
          queue.splice(0).forEach(fn => fn(time));
          // Complete synthetic frames before the next camera or quality change.
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
        }
      };
    }, f.seed);
    await page.goto('https://efficiency.invalid/game.html');
    const { shots, ...report } = await page.evaluate(probe, f);
    for (const [name, uri] of Object.entries(shots))
      writeFileSync(OUT + '/' + f.seed + '-' + name + '.webp', Buffer.from(uri.split(',')[1], 'base64'));
    console.log(f.seed, JSON.stringify(report));
    assert.deepEqual(errors, []);
    assert.deepEqual(report.issues, []);
    await page.close();
  }
} finally {
  await browser.close();
}

function probe({ seed, map, farm }) {
  const issues = [],
    check = (ok, why) => {
      if (!ok && !issues.includes(why)) issues.push(why);
    };
  const byId = id => document.getElementById(id),
    canvas = byId('view'),
    shots = {};
  byId('beginBtn').click();
  document.querySelector('#mapCards [data-m="' + map + '"]').click();
  byId('mapGo').click();
  const T = window.__tidefall,
    { S, st, cam } = T,
    site = st.list[farm],
    water = st.list.find(t => t.terrain === 'sea');
  T.settle();
  T.hold();
  if (st.seed !== seed) throw Error('Wrong map');
  for (const key in st.res) st.res[key] = 500;
  cam.target.set(site.x, T.topY(site), site.z);
  Object.assign(cam, { theta: 0.24, phi: 0.94, dist: 8 });
  const snap = name => (shots[name] = canvas.toDataURL('image/webp', 0.93));
  const released = (object, close) => {
    const seen = [];
    for (const a of [object.geometry, object.material]) a.addEventListener('dispose', () => seen.push(a));
    close();
    return !object.parent && new Set(seen).size === 2;
  };
  T.setTool('farm');
  for (let i = 0; i < 5; i++) {
    T.showLinks(site);
    draw();
    check(released(T.lines()[0], T.clearLinks), 'hover ownership');
  }
  T.setTool(null);
  if (!S.place(st, 'farm', site)) throw Error('No farm');
  T.drainEvents();
  draw(15);
  const gl = canvas.getContext('webgl2') || canvas.getContext('webgl'),
    upload = gl.bufferSubData;
  let arrays = new Set(),
    bytes = 0;
  gl.bufferSubData = function (...args) {
    const [, , data, offset = 0, length] = args;
    if (arrays.has(data.buffer)) bytes += (length || data.length - offset) * data.BYTES_PER_ELEMENT;
    return upload.apply(this, args);
  };
  // An opening commute should send just the visible pairs of matrices.
  // Pausing keeps full frames and interactive overlays, without pose uploads.
  const people = T.people(),
    masks = st.list.flatMap(t => [t.v.foul, t.v.cap, t.v.tide]).filter(Boolean),
    deferred = masks.filter(m => !m.parent).length,
    activeBytes = people.reduce((n, m) => n + m.count * 64, 0);
  check(deferred > 0 && masks.every(m => !m.visible || m.parent), 'mask attachment');
  for (const m of people) arrays.add(m.instanceMatrix.array.buffer);
  draw();
  const moving = bytes;
  check(activeBytes > 0 && moving === activeBytes, 'commuter upload range');
  byId('pauseBtn').click();
  const before = T.frames,
    pollution = water.poll;
  bytes = 0;
  water.poll = 0.5;
  draw();
  check(water.v.foul.visible && water.v.foul.parent, 'missing paused pollution');
  water.poll = pollution;
  draw(3);
  const still = bytes;
  check(T.frames === before + 4 && !water.v.foul.visible && !still, 'paused commute');
  byId('pauseBtn').click();
  draw();
  check(bytes === activeBytes, 'commuter resume');
  arrays.clear();
  const toggle = on => {
    site.burn = water.slick = site.b.storm = on ? 1 : 0;
  };
  toggle(true);
  draw();
  const batches = T.effects();
  if (batches.some(m => !m)) throw Error('Missing effect batch');
  for (const m of batches) for (const a of [m.instanceMatrix, m.instanceColor]) if (a) arrays.add(a.array.buffer);
  const expected = batches.reduce((sum, m) => sum + m.count * (16 + (m.instanceColor ? 3 : 0)) * 4, 0);
  const frame = on => {
    toggle(on);
    bytes = 0;
    draw();
    check(
      batches.every(m => m.visible === on && m.count > 0 === on),
      'pool visibility',
    );
    check(bytes === (on ? expected : 0), 'effect upload');
    return bytes;
  };
  const uploads = [frame(true), frame(false), frame(false), frame(true), frame(false)];
  const gfx = byId('gfxBtn'),
    memory = [];
  for (let i = 0; i < 5; i++) {
    T.select(site);
    T.showSelLinks();
    draw();
    check(
      released(T.lines()[1], () => {
        T.select(null);
        T.showSelLinks();
      }),
      'selection ownership',
    );
    const shadow = T.shadow();
    let freed = 0;
    shadow.addEventListener('dispose', () => freed++);
    for (const tier of ['high', 'low', 'balanced']) {
      gfx.click();
      draw(2);
      check(gfx.textContent.endsWith(tier), 'quality sequence');
      if (i === 4) snap(tier);
      if (tier === 'low') check(!T.shadow() && freed === 1, 'shadow not released');
      if (tier === 'balanced') check(T.shadow() && T.shadow() !== shadow, 'shadow not rebuilt');
    }
    const { geometries, textures } = T.perf();
    memory.push([geometries, textures]);
  }
  check(new Set(memory.map(String)).size === 1, 'resource drift');
  return { issues, expected, uploads, memory, shots, deferred, moving, still };
}
