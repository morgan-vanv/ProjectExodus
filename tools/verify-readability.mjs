// Compare two portable games. MORGAN is the separate matching Morgan build.
// CHROME=/usr/bin/chromium NATIVE_GL=1 MORGAN=../baseline/dist/Tidefall.html node tools/verify-readability.mjs
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch } from './shot.mjs';

const out = process.env.OUT || 'dist/readability';
mkdirSync(out, { recursive: true });
assert(process.env.MORGAN, 'Set MORGAN to the matching standalone Morgan build');
const builds = Object.entries({ morgan: process.env.MORGAN, preview: process.env.PREVIEW || 'preview.html' }).map(([name, file]) => [
  name,
  readFileSync(file, 'utf8').replace(
    'window.__tidefall = {',
    'window.__tidefall = { camera, topY, fits, marks3d: marks, drainEvents, badge: b=>views.get(b.id)?.badge, ' +
      'hovered:()=>hover?.i, resetPointer:()=>{hover=armed=null;},selection:()=>sel?.i, labels:()=>overlay, hold:()=>{ speed=0; camGo=null; },',
  ),
]);
const fixtures = [
  { seed: 3645, map: 'island', dock: 129, home: 148, around: [111, 130, 166], yaw: 3.69, angle: 3.36 },
  { seed: 505, map: 'ridge', dock: 176, home: 193, around: [192, 175, 158], yaw: 0.55, angle: -0.25 },
];
const browser = await launch(),
  failures = [];
try {
  for (const f of fixtures) {
    for (const touch of [false, true]) {
      const tier = touch ? 'low' : 'balanced',
        prefix = f.seed + '-' + tier;
      let reference;
      for (const [build, html] of builds) {
        const file = out + '/' + prefix + '-' + build,
          page = await browser.newPage(
            touch
              ? { viewport: { width: 915, height: 380 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true }
              : { viewport: { width: 1280, height: 720 } },
          );
        const fail = msg => failures.push(prefix + ' ' + build + ' ' + msg);
        page.on('pageerror', e => fail(e.message));
        page.on('console', m => {
          if (m.type() === 'error' && !/net::ERR_/.test(m.text())) fail(m.text());
        });
        await page.route('**/*', r =>
          r.request().isNavigationRequest() ? r.fulfill({ contentType: 'text/html', body: html }) : r.abort(),
        );
        await page.addInitScript(clock, f.seed);
        await page.goto('https://fixture.invalid/game.html');
        const { sheet, inventory, sha } = await page.evaluate(setup, { ...f, touch, tier });
        writeFileSync(file + '-tiles.webp', Buffer.from(sheet.split(',')[1], 'base64'));
        const report = { inventory, views: [], picks: [] };
        const shot = async name => {
          const { canvas, ...state } = await page.evaluate(name => window.viewState(name), name);
          report.views.push(state);
          if (canvas) writeFileSync(file + '-' + name + '-world.webp', Buffer.from(canvas.split(',')[1], 'base64'));
          await page.screenshot({ path: file + '-' + name + '.jpg', quality: 90, type: 'jpeg' });
        };
        await shot('island');
        for (const phase of ['empty', 'built']) {
          if (phase === 'built') await page.evaluate(() => window.populate());
          for (const angle of f.seed === 3645 ? ['play', 'close', 'oblique', 'cliff'] : ['play', 'close', 'oblique']) {
            const points = await page.evaluate(angle => window.aim(angle), angle);
            await shot(phase + '-' + angle);
            for (const [id, x, y] of points) {
              await page.evaluate(() => window.__tidefall.select(null));
              if (touch) await page.touchscreen.tap(x, y);
              else await page.mouse.click(x, y);
              const selected = await page.evaluate(() => window.__tidefall.selection());
              if (selected !== id) fail(phase + ' ' + angle + ' wanted ' + id + ' at ' + [x, y] + ', selected ' + selected);
              report.picks.push([id, x, y, selected]);
            }
            if (angle === 'close') await shot(phase + '-selected');
            await page.evaluate(() => window.__tidefall.select(null));
            if (!touch) await page.mouse.move(0, 0);
          }
          const [, x, y] = await page.evaluate(() => window.placeOverlay());
          await shot(phase + '-farm');
          if (touch) await page.touchscreen.tap(x, y);
          else await page.mouse.move(x, y);
          await page.evaluate(() => window.checkPlacement());
          await shot(phase + '-point');
          await page.evaluate(() => {
            window.__tidefall.setTool(null);
            window.__tidefall.resetPointer();
          });
        }
        await page.evaluate(() => window.damage());
        await shot('forecast');
        await page.evaluate(() => window.trade());
        await shot('course');
        const issues = await page.evaluate(() => window.issues);
        issues.forEach(fail);
        writeFileSync(file + '.json', JSON.stringify({ sha, ...report }, null, 2));
        if (reference) {
          try {
            assert.deepEqual(report, reference);
          } catch (e) {
            fail('Morgan mismatch ' + e.message.slice(0, 650));
          }
        } else reference = report;
        console.log(
          prefix,
          build,
          sha,
          report.views.length,
          'frames,',
          report.picks.length,
          'picks,',
          Object.keys(inventory).length,
          'tile examples',
        );
        await page.close();
      }
    }
  }
  assert.deepEqual(failures, []);
} finally {
  await browser.close();
}

function clock(seed) {
  window.TIDEFALL_SEED = seed;
  window.TIDEFALL_CALM = true;
  let now = 0,
    rng = seed;
  const pending = [];
  Math.random = () => (rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0) / 4294967296;
  performance.now = () => now;
  window.requestAnimationFrame = fn => pending.push(fn);
  window.step = (n = 1) => {
    const T = window.__tidefall;
    T.drainEvents();
    T.hold();
    // Finish each synthetic frame before a later camera or world can replace it.
    const view = document.getElementById('view'),
      gl = view.getContext('webgl2') || view.getContext('webgl'),
      pixel = new Uint8Array(4);
    while (n--) {
      now += 100;
      pending.splice(0).forEach(fn => fn(now));
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    }
  };
}

function setup({ seed, map, tier, touch, dock, home, around, yaw, angle }) {
  const issues = (window.issues = []),
    check = (ok, msg) => {
      if (!ok) issues.push(msg);
    };
  const gfx = document.getElementById('gfxBtn');
  for (let i = 0; i < 3 && !gfx.textContent.endsWith(tier); i++) gfx.click();
  check(gfx.textContent.endsWith(tier), 'wrong quality');
  check(document.body.classList.contains('phone') === touch, 'wrong phone mode');
  document.getElementById('beginBtn').click();
  document.querySelector('#mapCards [data-m="' + map + '"]').click();
  document.getElementById('mapGo').click();
  const T = window.__tidefall,
    { cam, camera, S, st, topY } = T,
    a = st.list[dock],
    b = st.list[home];
  check(st.seed === seed && S.hexDist(a, b) === 1 && topY(a) === topY(b), 'wrong map or shared edge');
  T.settle();
  for (const k in S.TECH) st.tech[k] = true;
  for (const k in st.res) st.res[k] = 5000;
  const groups = {};
  for (const t of st.list) {
    if (t.feat) st.events.push({ type: 'redraw', tile: t });
    const kind = t.find || (S.seaOil(t) ? 'offshore oil' : S.knownFeat(st, t)) || (t.river ? 'river' : t.terrain);
    if (!t.b && !groups[kind]) groups[kind] = t;
  }
  window.step(10);
  // Unlabelled crops at 25 for visual identification. Match the JSON keys to grid order after reviewing.
  const inventory = Object.fromEntries(Object.entries(groups).map(([kind, t]) => [kind, t.i]));
  let sheet;
  {
    const canvas = document.getElementById('view'),
      grid = document.createElement('canvas');
    grid.width = 5 * 140;
    grid.height = Math.ceil(Object.keys(groups).length / 5) * 240;
    const ctx = grid.getContext('2d');
    for (const turn of [0, 1])
      Object.values(groups).forEach((t, i) => {
        cam.target.set(t.x, topY(t) + 0.25, t.z);
        Object.assign(cam, { dist: 25, theta: 0.55 + turn * Math.PI, phi: turn ? 0.55 : 0.9 });
        window.step();
        const k = canvas.height / 720;
        ctx.drawImage(
          canvas,
          canvas.width / 2 - 70 * k,
          canvas.height / 2 - 60 * k,
          140 * k,
          120 * k,
          (i % 5) * 140,
          Math.floor(i / 5) * 120 + (turn * grid.height) / 2,
          140,
          120,
        );
      });
    sheet = grid.toDataURL('image/webp', 0.96);
    cam.target.set(0, 1.1, 0.8);
    Object.assign(cam, { dist: 56, theta: 0.55, phi: 0.9 });
  }
  window.aim = name => {
    cam.target.set((a.x + b.x) / 2, topY(a), (a.z + b.z) / 2);
    Object.assign(cam, {
      theta: name === 'oblique' ? angle : name === 'cliff' ? 0.55 : yaw,
      phi: name === 'oblique' ? 1.18 : 0.9,
      dist: name === 'play' ? 56 : 25,
    });
    window.step(2);
    // Project level ground, including two points 0.1 world units to either side of the common boundary.
    // In the default inland view of 3645, the taller terrace 149 covers the projected centre of 148.
    const cliff = name === 'cliff';
    return (cliff ? [1] : [0, 1, 0.44, 0.56]).map(u => {
      const p = new THREE.Vector3(a.x, topY(a), a.z).lerp(new THREE.Vector3(b.x, topY(b), b.z), u).project(camera);
      return [cliff ? 149 : u < 0.5 ? dock : home, Math.round(((1 + p.x) * innerWidth) / 2), Math.round(((1 - p.y) * innerHeight) / 2)];
    });
  };
  window.populate = () => {
    for (const [i, kind] of [
      [dock, 'dock'],
      [home, 'habitat'],
      [around[0], 'farm'],
      [around[1], 'lab'],
      [around[2], 'farm'],
    ]) {
      if (!S.place(st, kind, st.list[i])) throw Error('Cannot place ' + kind + ' on ' + i);
    }
    window.step(10);
  };
  window.placeOverlay = () => {
    const [point] = window.aim('close');
    T.setTool('farm');
    window.step(4);
    const legal = st.list.filter(t => (t.b?.type === 'farm' ? S.canUpgrade(st, t) : S.canPlace(st, 'farm', t)).ok);
    const labels = T.labels()
      .filter(o => !o.el.classList.contains('poor'))
      .map(o => o.t);
    check(legal.length === T.fits.size && legal.every(t => T.fits.has(t)), 'placement lighting differs from rules');
    check(legal.length === labels.length && legal.every(t => labels.includes(t)), 'farm labels differ from rules');
    check(
      [a, b].every(t => legal.includes(t) === !t.b),
      'invalid farm state at shared edge',
    );
    return point;
  };
  window.checkPlacement = () => {
    const ok = S.canPlace(st, 'farm', a),
      tip = document.getElementById('tip');
    check(
      T.hovered() === dock && tip.checkVisibility() && tip.textContent.includes(ok.ok ? 'Farm' : ok.why),
      'missing ' + (ok.ok ? 'legal' : 'blocked') + ' farm preview',
    );
  };
  function rings(kind, tiles) {
    const mesh = T.marks3d[kind].mesh;
    check(mesh.count === Math.min(96, tiles.length) && mesh.visible, kind + ' ring count');
    const m = new THREE.Matrix4();
    tiles.slice(0, 96).forEach((t, i) => {
      mesh.getMatrixAt(i, m);
      const p = new THREE.Vector3().setFromMatrixPosition(m);
      check(Math.hypot(p.x - t.x, p.z - t.z) < 0.001 && p.y > topY(t), kind + ' ring off tile ' + t.i);
    });
  }
  window.damage = () => {
    S.wreckTile(st, b);
    check(S.startEvent(st, 'storm'), 'forecast not started');
    window.aim('oblique');
    window.step(8);
    const badge = T.badge(b.b),
      surge = S.surgeTiles(st);
    check(b.b.status === 'wreck' && badge?.textContent === 'damaged' && badge.checkVisibility(), 'no damage indicator');
    // Reef 128 shelters the dock at 129 on Lone Island. Both Spine sites
    // remain exposed. Check membership and the actual rings on each map.
    const protectedDock = map === 'island';
    check(S.sheltered(st, a) === protectedDock && !S.sheltered(st, b), 'unexpected reef shelter');
    check(surge.includes(a) === !protectedDock && surge.includes(b), 'forecast does not match shelter');
    rings('surge', surge);
  };
  window.trade = () => {
    st.ev.pending = null;
    if (S.devEvent(st, 'traders')) throw Error('Missing traders');
    window.aim('play');
    const call = st.dilemma;
    rings(
      'course',
      call.course.map(i => st.list[i]),
    );
    rings(
      'dock',
      call.docks.map(i => st.list[i]),
    );
    check(!T.marks.surge, 'stale surge');
  };
  window.viewState = name => {
    window.step();
    const canvas = ['island', 'course'].includes(name) ? document.getElementById('view').toDataURL('image/webp', 0.94) : null;
    return {
      canvas,
      name,
      pose: camera.matrixWorld.toArray(),
      selection: T.selection() ?? null,
      sites: st.bld.map(k => [k.tile.i, k.type, k.status]),
      labels: T.labels().map(o => [o.t.i, o.el.textContent]),
      marks: ['course', 'dock', 'surge'].map(k => T.marks[k] || 0),
    };
  };
  return { sheet, inventory, sha: window.BUILD.sha };
}
