// Run after node tools/preview.mjs with CHROME=/usr/bin/chromium NATIVE_GL=1.
// PREVIEW may point at a production build. PREFILTER=1 inspects water before removing the old island badge.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch } from './shot.mjs';

const out = process.env.OUT || 'dist/flood',
  failures = [];
mkdirSync(out, { recursive: true });
const html = readFileSync(process.env.PREVIEW || 'preview.html', 'utf8').replace(
  'window.__tidefall = {',
  `window.__tidefall = { H, topY, camera, rayPick: pick, drainEvents, loadGame, markers: marks, site: id => views.get(id),
    waterY: () => water.position.y + water.scale.y / 2, edges: () => coastline, foam: () => typeof surgeFoam === 'undefined' ? null : surgeFoam,
    sheet: () => typeof surgeWater === 'undefined' ? null : surgeWater, causesOf,
    pace: s => { speed = s; camGo = null; }, frozen: () => paused,`,
);
const browser = await launch();
try {
  for (const fixture of [
    { seed: 3645, map: 'island', wall: 129, open: 148, kiln: 130, shallows: 165, yaw: 3.36, river: 50, lake: 56, shoal: 43 },
    { seed: 505, map: 'ridge', wall: 176, open: 193, kiln: 140, shallows: 223, yaw: -0.25, river: 37, lake: 52, shoal: 26 },
  ]) {
    const label = fixture.seed;
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.on('pageerror', e => failures.push(label + ' ' + e.message));
    page.on('console', m => {
      if (m.type() === 'error' && !/net::ERR_/.test(m.text())) failures.push(label + ' ' + m.text());
    });
    await page.route('**/*', r => (r.request().isNavigationRequest() ? r.fulfill({ contentType: 'text/html', body: html }) : r.abort()));
    await page.addInitScript(seed => {
      let now = 0,
        rng = (window.TIDEFALL_SEED = seed);
      const frames = [];
      Math.random = () => (rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0) / 4294967296;
      performance.now = () => now;
      window.requestAnimationFrame = fn => frames.push(fn);
      window.step = (n = 1) => {
        const view = document.getElementById('view'),
          gl = view.getContext('webgl2') || view.getContext('webgl'),
          pixel = new Uint8Array(4);
        while (n--) {
          now += 100;
          frames.splice(0).forEach(fn => fn(now));
          // Present each synthetic step before changing tier or replacing the world.
          gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
        }
      };
    }, label);
    await page.exposeFunction('captureHUD', async stage => {
      await page.screenshot({ path: out + '/' + label + '-' + stage + '-hud.jpg', quality: 92 });
    });
    await page.goto('https://fixture.invalid/game.html');
    const { shots, issues, ...report } = await page.evaluate(study, {
      ...fixture,
      tiers: (process.env.TIERS || 'low,balanced,high').split(','),
      prefilter: process.env.PREFILTER === '1',
    });
    for (const [name, data] of Object.entries(shots))
      writeFileSync(out + '/' + label + '-' + name + '.webp', Buffer.from(data.split(',')[1], 'base64'));
    writeFileSync(out + '/' + label + '.json', JSON.stringify({ ...report, issues }, null, 2));
    console.log(label, Object.keys(shots).length, 'views,', report.picks, 'picks,', report.reloads, 'reloads,', issues.length, 'failures');
    failures.push(...issues.map(issue => label + ' ' + issue));
    await page.close();
  }
  assert.deepEqual(failures, []);
} finally {
  await browser.close();
}

async function study({ seed, map, wall, open, kiln, shallows, yaw, river, lake, shoal, tiers, prefilter }) {
  document.getElementById('beginBtn').click();
  document.querySelector('#mapCards [data-m="' + map + '"]').click();
  document.getElementById('mapGo').click();
  const T = window.__tidefall,
    { S, cam, H, topY } = T,
    tile = i => T.st.list[i],
    shots = {},
    measurements = {},
    issues = [],
    pause = document.getElementById('pauseBtn');
  T.settle();
  T.pace(0);
  for (const k in S.TECH) T.st.tech[k] = true;
  for (const k in T.st.res) T.st.res[k] = k === 'food' ? 25 : 100;
  T.st.ev.next = 1e9;
  const pair = [wall, open];
  if (T.st.seed !== seed || S.hexDist(...pair.map(tile)) !== 1 || tile(shallows).terrain !== 'sea') throw Error('Wrong fixture');
  for (const id of pair) if (!S.place(T.st, 'farm', tile(id))) throw Error('Farm blocked on ' + id);
  const farms = pair.map(i => tile(i).b.id);
  if (!S.work(T.st, 'levee', tile(wall))) throw Error('Cannot wall farm');
  let picks = 0,
    reloads = 0,
    name;
  const check = (ok, msg) => {
    if (!ok) issues.push(name + ' ' + msg);
  };
  const reload = () => {
    const sheet = T.sheet();
    let disposed = 0;
    if (sheet) for (const part of [sheet, sheet.geometry, sheet.material]) part.addEventListener('dispose', () => disposed++);
    T.save();
    if (!T.loadGame()) throw Error('Reload failed');
    check(!sheet || (disposed === 3 && !sheet.parent && sheet !== T.sheet()), 'old water retained on reload');
    reloads++;
  };
  const tick = () => S.tick(T.st, 0.25);
  const peak = () => {
    T.st.ev.pending.t = 0.25;
    tick();
    T.st.ev.active.t = S.EVENTS.storm.dur / 2 + 0.25;
    tick();
  };
  const recede = () => {
    T.st.ev.active.t = 0.25;
    tick();
  };
  const forecast = () => {
    if (!S.startEvent(T.st, 'storm')) throw Error('No forecast');
  };
  const raise = level => {
    T.st.sea = level;
    tick();
  };
  function inspect({ storm, awash, loss = 0, platform = false, turbine = false, land }) {
    const { st } = T,
      y = T.waterY(),
      dry = tile(wall),
      bare = tile(open);
    check(Math.abs(y - ((st.sea + st.surge) * H - 0.015)) < 0.017, 'water out of step with rules at ' + y.toFixed(3));
    const rings = T.markers.surge.mesh,
      expected = storm ? S.surgeTiles(st).slice(0, 96) : [];
    check(rings.count === expected.length, 'storm marker count');
    expected.forEach((t, i) => {
      const p = rings.instanceMatrix.array,
        j = 16 * i + 12;
      check(Math.hypot(p[j] - t.x, p[j + 2] - t.z) < 0.001 && p[j + 1] > Math.max(y, topY(t)), 'hidden or misplaced surge ring ' + t.i);
    });
    const wet = st.list.filter(t => S.awash(st, t)),
      foam = T.foam();
    check(
      (foam?.count ?? 0) === wet.length && (!wet.length || foam.visible),
      'actual surge count ' + foam?.count + ' expected ' + wet.length,
    );
    const sheet = T.sheet();
    check((sheet?.count ?? 0) === wet.length && !!sheet?.visible === !!wet.length, 'wrong standing water coverage');
    if (sheet && (!wet.length || T.frozen())) {
      const buffers = [sheet.instanceMatrix, sheet.geometry.attributes.aOpen, foam.instanceMatrix],
        versions = buffers.map(a => a.version);
      window.step();
      check(
        buffers.every((a, i) => a.version === versions[i]),
        'dry or paused water upload',
      );
    }
    if (sheet && wet.length) {
      check(sheet.parent && sheet.material.visible && sheet.material.opacity > 0, 'water invisible');
      wet.forEach((t, i) => {
        const a = sheet.instanceMatrix.array,
          j = i * 16 + 12,
          level = a[j + 1],
          ring = expected.indexOf(t);
        check(Math.hypot(a[j] - t.x, a[j + 2] - t.z) < 0.001, 'misplaced water ' + t.i);
        check(level > Math.max(topY(t), y) + 0.002 && level > topY(t) + 0.05, 'water too low ' + t.i);
        check(foam?.instanceMatrix.array[j + 1] > level, 'hidden foam ' + t.i);
        check(Math.abs(level - a[j - 7] - y) < 0.001, 'skirt separated from sea ' + t.i);
        // There must be no skirt or step through a shared wet edge.
        const mask = sheet.geometry.attributes.aOpen.getX(i);
        S.nbrs(st, t).forEach((n, e) => {
          const adjacent = wet.indexOf(n);
          check(!!(mask & (1 << e)) === adjacent < 0, 'wrong wet edge ' + t.i + '/' + e);
          if (adjacent >= 0) check(level === a[adjacent * 16 + 13], 'step between wet sites ' + t.i + '/' + n.i);
        });
        if (ring >= 0) check(rings.instanceMatrix.array[ring * 16 + 13] > level, 'submerged forecast ' + t.i);
      });
    }
    const liveBadges = st.bld.map(b => T.site(b.id)?.badge);
    for (const el of document.querySelectorAll('#badges .badge')) {
      check(liveBadges.includes(el), 'orphaned badge');
      if (!prefilter) check(!/awash/i.test(el.textContent), 'stale awash badge');
    }
    check(!storm || expected.includes(tile(storm)), 'missing forecast over ' + storm);
    check(!storm || !expected.includes(tile(storm === wall ? open : wall)), 'forecast crossed boundary');
    if (name.endsWith('-rise')) check(bare.v.tide.visible && !dry.v.tide.visible, 'rise warns on wrong side of wall');
    for (const [i, id] of pair.entries()) {
      const t = tile(id),
        { b, v } = t,
        site = T.site(farms[i]);
      const lost = loss === 2 || (loss === 1 && id === open),
        washed = id === awash;
      check(t.flooded === (lost && !(land && id === open)) && v.atSea === t.flooded, 'permanent flood mismatch ' + id);
      check(!!t.levee === (id === wall && loss < 2), 'wall mismatch ' + id);
      check(S.awash(st, t) === washed, 'wrong wash ' + id);
      if (lost) check(!site && (!b || (turbine && id === open)), 'stale farm ' + id);
      else {
        check(b?.type === 'farm' && site?.g.visible && Math.abs(site.g.position.y - topY(t)) < 1e-5, 'ungrounded or missing farm ' + id);
        check(
          b?.status === (washed ? 'awash' : 'ok') && b.down === washed && b.out > 0 === !washed && site?.on === !washed,
          'farm operation ' + id,
        );
        if (washed) {
          check(prefilter ? site?.badge?.textContent === 'awash' : !site?.badge, 'unexpected wash or crew badge ' + id);
          check(
            T.causesOf(b).some(c => c.text === 'Awash'),
            'lost hover explanation ' + id,
          );
        }
      }
      const protectedGround = !t.flooded && !washed && y > topY(t);
      check(v.cap?.visible === protectedGround, 'incorrect depth cap ' + id);
      if (protectedGround)
        check(v.cap.position.y > y && v.cap.material.depthWrite && !v.cap.material.colorWrite, 'unprotected surface ' + id);
      if (v.tide?.visible) check(!t.flooded && v.tide.position.y > y, 'tide marker under water ' + id);
      if (t.flooded) check(!T.shore(t).length && v.wet === 1 && !v.fresh, 'stale dry shore ' + id);
      if (!land) {
        // The two farms share a level edge. Test both bevel approaches with the actual terrain ray.
        const n = tile(pair[1 - i]);
        for (const r of [0, 0.44]) {
          const p = new THREE.Vector3(t.x, topY(t), t.z).lerp(new THREE.Vector3(n.x, topY(n), n.z), r).project(T.camera);
          const hit = T.rayPick({ clientX: ((1 + p.x) * innerWidth) / 2, clientY: ((1 - p.y) * innerHeight) / 2 });
          check(hit === t, 'terrain pick ' + id + ' hit ' + hit?.i);
          picks++;
        }
      }
    }
    const shore = T.edges().filter(e => pair.includes(e.t.i) || pair.includes(e.sea.i));
    check(
      shore.every(e => !e.t.flooded && e.sea.flooded),
      'stale shoreline',
    );
    if (loss === 1) {
      check(
        shore.some(e => e.t === dry && e.sea === bare),
        'missing wall shoreline',
      );
      // Probe the welded stone face after the neighboring site is lost.
      const p = new THREE.Vector3(dry.x, 3, dry.z).lerp(new THREE.Vector3(bare.x, 3, bare.z), 0.8 / Math.sqrt(3));
      const hits = new THREE.Raycaster(p, new THREE.Vector3(0, -1, 0)).intersectObjects(dry.v.region.meshes);
      check(
        hits.some(h => h.point.y >= S.floodLevel(dry) * H),
        'missing masonry at new wet edge',
      );
    }
    const deck = bare.v.deck;
    check(!!bare.platform === platform, 'wrong platform flag');
    check(!!(deck?.visible && deck.parent) === (platform && !turbine), 'missing or duplicate empty platform');
    if (platform && !turbine && deck) {
      const p = deck.getWorldPosition(new THREE.Vector3());
      check(
        Math.hypot(p.x - bare.x, p.z - bare.z) < 0.001 &&
          Math.abs(p.y - y - 0.02) < 0.003 &&
          !new THREE.Box3().setFromObject(deck).isEmpty(),
        'deck not following water',
      );
    }
    if (turbine) {
      const v = bare.b && T.site(bare.b.id);
      check(bare.b?.type === 'turbine' && v?.afloat && v.fixed && Math.abs(v.g.position.y - y - 0.02) < 0.003, 'turbine not on deck');
    }
    if (land)
      for (const t of [bare, tile(shallows)]) {
        const v = t.v;
        check(
          t.terrain === land &&
            !t.flooded &&
            !v.atSea &&
            v.wet === 0 &&
            !v.deck &&
            !v.fresh &&
            v.cap &&
            v.tide &&
            !v.cap.visible &&
            !v.foul.visible,
          'wet remnants ' + t.i,
        );
        const [clientX, clientY] = T.screen(t);
        check(T.rayPick({ clientX, clientY }) === t, 'reclaimed pick ' + t.i);
        picks++;
      }
    measurements[name] = {
      warm: st.warm,
      sea: st.sea,
      surge: st.surge,
      waterY: y,
      marked: rings.count,
      awash: wet.length,
      standing: sheet?.count ?? 0,
      sites: pair.map(i => tile(i).b?.status || null),
    };
  }
  function capture(stage, state = {}) {
    T.drainEvents();
    T.pace(0);
    const a = tile(state.land ? shallows : wall),
      b = tile(open);
    cam.target.set((a.x + b.x) / 2, (topY(a) + topY(b)) / 2 + 0.2, (a.z + b.z) / 2);
    Object.assign(cam, { theta: yaw, phi: state.land ? 0.68 : 0.99, dist: state.play ? 56 : state.land ? 10 : 7.6 });
    window.step(24);
    const btn = document.getElementById('gfxBtn');
    for (const tier of tiers) {
      name = tier + '-' + stage;
      for (let i = 0; i < 3 && !btn.textContent.endsWith(tier); i++) btn.click();
      check(btn.textContent.endsWith(tier), 'quality');
      window.step(3);
      inspect(state);
      shots[name] = document.getElementById('view').toDataURL('image/webp', 0.94);
    }
  }
  capture('start');
  // Use normal speed control and the game's own rising-water estimate for the first warning.
  T.st.warm = 56;
  T.pace(4);
  window.step(80);
  capture('rise');
  forecast();
  capture('forecast', { storm: open });
  peak();
  const wet = { storm: open, awash: open },
    crest = T.st.surge,
    edge = S.floodLevel(tile(open)) - T.st.sea;
  // Bracket the exact inclusive threshold between the live storm's quarter-second ticks.
  T.st.surge = edge - 0.0001;
  S.recompute(T.st);
  capture('below-play', { storm: open, play: true });
  T.st.surge = edge;
  S.recompute(T.st);
  capture('threshold', wet);
  capture('threshold-play', { ...wet, play: true });
  pause.click();
  reload();
  capture('threshold-reload', { ...wet, play: true });
  check(T.frozen() && T.st.sea + T.st.surge === S.floodLevel(tile(open)), 'not paused at equality');
  await window.captureHUD('threshold');
  T.select(tile(open));
  const panel = document.getElementById('insp');
  if (!panel.querySelector('.gnd')) panel.querySelector('[data-a="ground"]').click();
  check(panel.textContent.includes('Awash. It will work again when the water falls back.'), 'lost site explanation');
  check(panel.querySelector('.gnd')?.textContent.includes('Awash in the surge.'), 'lost ground explanation');
  T.select(null);

  if (!prefilter) {
    // Down sites have zero workers. Only the kiln's actual shortage and the farm's wreck call for action.
    T.st.res.timber = 100;
    if (!S.place(T.st, 'kiln', tile(kiln))) throw Error('Blocked kiln');
    T.st.res.timber = 0;
    S.wreckTile(T.st, tile(open));
    for (const phase of ['mixed', 'mixed-reload', 'repaired']) {
      name = phase;
      const fixed = phase === 'repaired';
      if (phase === 'mixed-reload') reload();
      if (fixed) {
        T.st.res.timber = 100;
        check(S.rebuild(T.st, tile(open)), 'rebuild rejected');
      }
      T.drainEvents();
      T.pace(0);
      Object.assign(cam, { theta: yaw, phi: 0.99, dist: 19 });
      cam.target.set(tile(open).x, topY(tile(open)), tile(open).z);
      window.step(3);
      const fire = T.site(tile(kiln).b.id)?.badge,
        field = T.site(tile(open).b.id)?.badge;
      check(T.frozen() && [open, kiln].every(i => S.awash(T.st, tile(i))), 'lost paused storm');
      check(tile(kiln).b.status === 'awash' && tile(open).b.status === (fixed ? 'awash' : 'wreck'), 'incorrect mixed state');
      if (fixed) check(!fire && !field, 'stale badges after repair and restock');
      else {
        check(field?.checkVisibility() && field.textContent === 'damaged', 'lost damaged badge');
        check(
          fire?.checkVisibility() &&
            !fire.textContent &&
            fire.querySelectorAll('svg').length === 1 &&
            fire.querySelector('svg')?.getAttribute('aria-label') === 'Timber',
          'missing or incorrect kiln badge',
        );
      }
      await window.captureHUD(phase);
    }
    S.demolish(T.st, tile(kiln).b);
  }
  pause.click();
  T.st.surge = crest;
  S.recompute(T.st);
  capture('surge', wet);
  pause.click();
  reload();
  capture('paused', { storm: open, awash: open });
  check(T.frozen() && T.st.surge > 0.49, 'paused state');
  pause.click();
  recede();
  capture('recession');
  // In both fixtures the sea takes the last bend and several adjacent
  // plots at once. Only the new mouth needs a different water surface.
  const reach = tile(river),
    mouth = tile(reach.down),
    bend = tile(mouth.down),
    upstream = reach.v.fresh,
    oldMouth = mouth.v.fresh,
    pond = tile(lake).v.fresh,
    school = tile(shoal).v.shoal;
  check(upstream && oldMouth && !oldMouth.outlet && bend.v.fresh && pond?.lake && school, 'missing river or shoal fixture');
  raise(1.35);
  const losses = T.st.events.filter(e => e.type === 'flood').map(e => e.tile);
  check(losses.includes(bend) && losses.length > 1, 'no multi-tile flood at river mouth');
  for (const t of [reach, tile(lake), tile(shoal)])
    check(
      S.nbrs(T.st, t).some(n => losses.includes(n)),
      'fixture misses the flood margin at ' + t.i,
    );
  capture('lost', { loss: 1 });
  check(!bend.v.fresh && !oldMouth.mesh.parent && mouth.v.fresh?.outlet?.curtain.parent, 'stale mouth after flood');
  check(T.water.wet(mouth, bend) && T.water.wet(mouth, reach) && T.water.wet(reach, mouth), 'broken river at new outlet');
  check(reach.v.fresh === upstream && tile(lake).v.fresh === pond, 'rebuilt disconnected water');
  check(tile(shoal).v.shoal === school, 'restarted an existing school on a bank change');
  reload();
  capture('restored', { loss: 1 });
  check(tile(mouth.i).v.fresh?.outlet?.curtain.parent && !tile(bend.i).v.fresh, 'new outlet lost on reload');
  T.st.res.steel = 5000;
  if (!S.work(T.st, 'platform', tile(open))) throw Error('Cannot add platform');
  capture('platform', { loss: 1, platform: true });
  reload();
  capture('platform-reload', { loss: 1, platform: true });
  // Island's wild reef now shelters the walled farm. Let the rules
  // bleach it before this second storm exercises the wall on its own.
  if (seed === 3645) {
    check(S.sheltered(T.st, tile(wall)), 'missing natural reef shelter');
    T.st.warm = S.TIP2 + 1;
  }
  raise(1.95);
  check(!S.sheltered(T.st, tile(wall)), 'wall still sheltered from overtopping');
  forecast();
  capture('wall-warning', { storm: wall, loss: 1, platform: true });
  peak();
  capture('overtopped', { storm: wall, awash: wall, loss: 1, platform: true });
  recede();
  capture('protected', { loss: 1, platform: true });
  raise(2.32);
  capture('wall-lost', { loss: 2, platform: true });
  reload();
  capture('wall-reload', { loss: 2, platform: true });
  for (const k in T.st.res) T.st.res[k] = 5000;
  if (!S.place(T.st, 'turbine', tile(open))) throw Error('Cannot fit turbine');
  capture('turbine', { loss: 2, platform: true, turbine: true });
  reload();
  capture('turbine-reload', { loss: 2, platform: true, turbine: true });
  const former = tile(open).b;
  S.demolish(T.st, former);
  capture('empty', { loss: 2, platform: true });
  check(!T.site(former.id), 'turbine after removal');
  if (!S.scrapPlatform(T.st, tile(open))) throw Error('Cannot remove deck');
  capture('scrapped', { loss: 2 });
  // Exercise both a lost field and sea converted to land for the first time.
  const patches = [tile(open), tile(shallows)];
  for (const t of patches) {
    if (!S.work(T.st, 'marsh', t)) throw Error('Cannot raise marsh ' + t.i);
    t.marsh = S.MARSH_GROW - 0.25;
  }
  tick();
  capture('marsh', { loss: 2, land: 'marsh' });
  for (const t of patches) {
    if (!S.work(T.st, 'reclaim', t)) throw Error('Cannot reclaim ' + t.i);
    t.settle = 0.25;
  }
  tick();
  capture('reclaimed', { loss: 2, land: 'meadow' });
  reload();
  capture('meadow-reload', { loss: 2, land: 'meadow' });
  return { shots, measurements, picks, reloads, issues };
}
