// CHROME=/usr/bin/chromium NATIVE_GL=1 node tools/verify-clusters.mjs
// BASELINE=1 PREVIEW=old.html captures the old pulse sequence with matched poses, skipping new renderer assertions.
// Isolate real combo events in disposable game pages. Only these pages expose the renderer.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch } from './shot.mjs';

const { PREVIEW = 'preview.html', OUT = 'dist/clusters', TIERS = 'low,balanced,high' } = process.env;
const baseline = process.env.BASELINE === '1';
const html = readFileSync(PREVIEW, 'utf8').replace(
  'window.__tidefall = {',
  `window.__tidefall = { act, drainEvents, loadGame, topY, camera, renderer, scene, clusterLights: ${baseline ? 'new Set()' : 'clusterLights'}, rayPick: pick,
    rings: () => fxList.filter(f => f.kind === 'ring'), hold: () => { camGo = null; speed = 0; },`,
);
// Five touching homes, three separate streets linked by a storehouse, and two families around a second storehouse.
const maps = [
  {
    seed: 3645,
    map: 'island',
    homes: [219, 232, 233, 220, 234],
    hub: 151,
    groups: [
      [168, 185, 167, 184],
      [132, 113, 131, 114],
      [152, 170, 187, 202],
    ],
    crossroads: 84,
  },
  {
    seed: 505,
    map: 'ridge',
    homes: [187, 203, 204, 188, 171],
    hub: 116,
    groups: [
      [134, 153, 152, 171],
      [98, 81, 82, 66],
      [117, 136, 118, 100],
    ],
    crossroads: 207,
  },
];
mkdirSync(OUT, { recursive: true });
const browser = await launch(),
  failures = [];
try {
  for (const fixture of maps) {
    for (const mode of [...TIERS.split(','), 'reduced']) {
      const reduced = mode === 'reduced',
        tier = reduced ? 'low' : mode,
        label = fixture.seed + '-' + mode;
      const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: reduced ? 'reduce' : 'no-preference' });
      page.on('pageerror', e => failures.push(label + ' ' + e.message));
      page.on('console', m => {
        if (m.type() === 'error' && !/net::ERR_/.test(m.text())) failures.push(label + ' ' + m.text());
      });
      await page.route('**/*', r => (r.request().isNavigationRequest() ? r.fulfill({ contentType: 'text/html', body: html }) : r.abort()));
      await page.addInitScript(clock, fixture.seed);
      await page.exposeFunction('captureHud', async stage => {
        await page.screenshot({ path: OUT + '/' + label + '-' + stage + '-hud.jpg', quality: 92 });
      });
      await page.goto('https://fixture.invalid/game.html');
      const { shots, ...report } = await page.evaluate(study, { ...fixture, tier, reduced, baseline });
      for (const [name, data] of Object.entries(shots))
        writeFileSync(OUT + '/' + label + '-' + name + '.webp', Buffer.from(data.split(',')[1], 'base64'));
      writeFileSync(OUT + '/' + label + '.json', JSON.stringify(report, null, 2) + '\n');
      failures.push(...report.issues.map(x => label + ' ' + x));
      console.log(
        label,
        Object.keys(shots).length,
        'views,',
        report.picks,
        'picks,',
        report.sounds,
        'combo cues,',
        report.issues.length,
        'failures',
      );
      await page.close();
    }
  }
  assert.deepEqual(failures, []);
} finally {
  await browser.close();
}

function clock(seed) {
  window.TIDEFALL_SEED = seed;
  const pending = [];
  let now = 0,
    rng = seed;
  Math.random = () => (rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0) / 4294967296;
  performance.now = () => now;
  window.requestAnimationFrame = fn => pending.push(fn);
  window.step = (n = 1) => {
    while (n--) {
      now += 100;
      pending.splice(0).forEach(fn => fn(now));
    }
  };
}

async function study({ seed, map, homes, hub, groups, crossroads, tier, reduced, baseline }) {
  const $ = id => document.getElementById(id);
  $('beginBtn').click();
  document.querySelector('#mapCards [data-m="' + map + '"]').click();
  $('mapGo').click();
  const T = window.__tidefall,
    { S, cam, clusterLights: lights, renderer, scene, camera } = T,
    tile = i => T.st.list[i],
    gfx = $('gfxBtn'),
    gl = renderer.getContext(),
    shots = {},
    counts = {},
    issues = [],
    events = [],
    resources = new Map();
  const check = (ok, msg) => {
    if (!ok && !issues.includes(msg)) issues.push(msg);
  };
  for (let i = 0; i < 3 && !gfx.textContent.endsWith(tier); i++) gfx.click();
  check(gfx.textContent.endsWith(tier) && T.st.seed === seed, 'wrong tier or island');
  check(S.CLUSTER_AT.join() === '3,5', 'milestones changed');
  let sounds = 0,
    picks = 0;
  const play = Sound.play;
  Sound.play = (name, ...args) => {
    if (name === 'combo') sounds++;
    return play(name, ...args);
  };

  function focus(i, dist = 56) {
    const t = tile(i);
    T.hold();
    cam.target.set(t.x, T.topY(t) + 0.25, t.z);
    // Look back toward the Spine. From inland its two peaks occlude 188 and 171.
    const theta = seed === 505 && i === homes[1] ? 3.69 : 0.55;
    Object.assign(cam, { dist, theta, phi: dist === 56 ? 0.9 : 0.66 });
  }
  const prepare = i => {
    for (const k in T.st.res) T.st.res[k] = 5000;
    for (const k in S.TECH) T.st.tech[k] = true;
    focus(i);
    window.step(3);
  };
  const build = (i, type = 'habitat', feedback = false) => {
    const t = tile(i);
    const place = () => {
      const before = T.st.events.length;
      const b = S.place(T.st, type, t);
      if (!b) throw Error(type + ' blocked on ' + i);
      for (const e of T.st.events.slice(before)) if (e.type === 'combo') events.push({ ...e, tiles: [...e.tiles] });
      return b;
    };
    if (feedback) T.act(t, place);
    else place();
  };
  const inspect = (label, expected) => {
    const current = [...lights];
    check(sounds === events.length, label + ' combo sound count');
    if (baseline) return;
    check(current.length === expected.length, label + ' light count ' + current.length);
    const key = ids => [...ids].sort((a, b) => a - b).join();
    for (const ids of expected) {
      const light = current.find(l => key(l.tiles) === key(ids));
      check(!!light, label + ' missing members ' + key(ids));
      if (!light) continue;
      const { mesh, age } = light;
      check(mesh.parent && mesh.visible && age >= 0 && light.reduced === reduced, label + ' detached or wrong motion mode');
      const delays = mesh.geometry.attributes.aDelay.array;
      check(reduced ? delays.every(k => k === 0) : new Set(delays).size >= 3, label + ' wrong travel delays');
      if (!resources.has(mesh)) {
        resources.set(mesh, 0);
        for (const obj of [mesh.geometry, mesh.material])
          obj.addEventListener('dispose', () => resources.set(mesh, resources.get(mesh) + 1));
      }
    }
    for (const [mesh, n] of resources)
      if (!current.some(l => l.mesh === mesh)) check(!mesh.parent && n === 2, label + ' former light still allocated');
    if (!expected.length) check(!scene.getObjectByName('cluster light'), label + ' orphan light');
  };
  function pick(t, other = t) {
    const pos = t => new THREE.Vector3(t.x, T.topY(t), t.z);
    const p = pos(t).lerp(pos(other), 0.43).project(camera);
    const hit = T.rayPick({ clientX: ((1 + p.x) * innerWidth) / 2, clientY: ((1 - p.y) * innerHeight) / 2 });
    check(hit === t, 'pick ' + t.i + ' toward ' + other.i + ' hit ' + hit?.i);
    picks++;
  }
  // Render the identical pose with just these meshes hidden. Count the changed canvas pixels
  // and the extra draw calls instead of treating a live object in the scene as proof of visibility.
  const pixels = () => {
    const w = gl.drawingBufferWidth,
      h = gl.drawingBufferHeight,
      data = new Uint8Array(w * h * 4);
    renderer.render(scene, camera);
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data);
    return data;
  };
  function capture(name, measure = true) {
    if (measure && !baseline) {
      for (const l of lights) l.mesh.visible = false;
      const bare = pixels(),
        calls = renderer.info.render.calls;
      for (const l of lights) l.mesh.visible = true;
      const lit = pixels(),
        extra = renderer.info.render.calls - calls;
      let changed = 0,
        x = 0,
        y = 0;
      for (let i = 0; i < lit.length; i += 4)
        if (Math.abs(lit[i] - bare[i]) + Math.abs(lit[i + 1] - bare[i + 1]) + Math.abs(lit[i + 2] - bare[i + 2]) > 30) {
          const p = i / 4;
          x += p % gl.drawingBufferWidth;
          y += Math.floor(p / gl.drawingBufferWidth);
          changed++;
        }
      check(changed > 20 && extra === lights.size, name + ' changed ' + changed + ' pixels with ' + extra + ' draws');
      counts[name] = { changed, extra, center: [Math.round(x / changed), Math.round(y / changed)] };
    } else {
      // Synchronize the native drawing buffer for baseline and expired frames too.
      renderer.render(scene, camera);
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    }
    shots[name] = $('view').toDataURL('image/webp', 0.94);
  }

  // Use the placement action for the two milestones so ordinary placement rings cannot mask duplicates.
  prepare(homes[1]);
  for (let n = 1; n <= 5; n++) {
    const milestone = S.CLUSTER_AT.includes(n);
    if (n === 5) $('pauseBtn').click();
    build(homes[n - 1], 'habitat', true);
    T.hold();
    window.step();
    const ids = homes.slice(0, n),
      stage = 'homes-' + n;
    inspect(stage, milestone ? [ids] : []);
    if (!milestone) {
      window.step(18);
      continue;
    }
    const e = events.at(-1);
    check(e?.tier === S.CLUSTER_AT.indexOf(n) + 1 && e.fam === 'homes' && e.tiles.length === n, stage + ' rule event');
    const pulses = T.rings().filter(f => ids.some(i => Math.hypot(tile(i).x - f.m.position.x, tile(i).z - f.m.position.z) < 0.001));
    check(baseline ? pulses.length >= 2 * n : !pulses.length, stage + ' overlay pulse count ' + pulses.length);
    const light = [...lights][0],
      age = () => light?.mesh.material.uniforms.uAge.value;
    const start = age();
    capture(stage + '-start');
    if (n === 3) $('pauseBtn').click();
    window.step(6);
    if (!baseline) check(age() === start, stage + ' advanced while paused');
    $('pauseBtn').click();
    window.step(5);
    if (!baseline) check(reduced ? age() === start : age() > start, stage + ' unexpected clock');
    capture(stage + '-play');
    if (n === 5) await window.captureHud(stage);
    for (const i of ids) pick(tile(i));
    pick(tile(homes[0]), tile(homes[1]));
    pick(tile(homes[1]), tile(homes[0]));
    focus(homes[1], 16);
    window.step(4);
    capture(stage + '-close');
    S.recompute(T.st);
    T.drainEvents();
    focus(homes[1]);
    if (!reduced) {
      window.step(5);
      capture(stage + '-outline');
      if (!baseline) {
        const [x0, y0] = counts[stage + '-start'].center,
          [x1, y1] = counts[stage + '-outline'].center;
        check(Math.hypot(x1 - x0, y1 - y0) > 3, stage + ' light stayed in place');
      }
    }
    window.step(25);
    inspect(stage + ' expired', []);
    capture(stage + '-clear', false);
  }
  check(events.map(e => e.tier).join() === '1,2', 'extra milestones');
  if (!reduced) {
    // Remove three members, trigger both milestones in quick succession, then break the cluster mid-flight.
    for (const i of homes.slice(2)) S.demolish(T.st, tile(i).b);
    T.drainEvents();
    window.step(25);
    for (const i of homes.slice(2)) {
      build(i, 'habitat', true);
      window.step();
      if (i === homes[2]) {
        inspect('rapid formation', [homes.slice(0, 3)]);
        // The new third home occupies the old one's coordinates. No intervening frame.
        const prior = [...lights][0];
        S.demolish(T.st, tile(i).b);
        build(i, 'habitat', true);
        window.step();
        inspect('reformed', [homes.slice(0, 3)]);
        if (!baseline) check(!lights.has(prior), 'rebuilt group kept the first light');
      }
    }
    inspect('rapid promotion', [homes]);
    S.demolish(T.st, tile(homes[4]).b);
    T.drainEvents();
    window.step();
    inspect('interrupted', []);

    // Three Village events from one drain. A single placement then joins twelve homes, replacing all three lights.
    T.newGame(seed, map);
    prepare(hub);
    for (const i of groups.flat()) build(i);
    T.drainEvents();
    T.hold();
    window.step(4);
    inspect(
      'streets',
      groups.map(g => g.slice(0, 3)),
    );
    capture('streets');
    build(hub, 'storehouse', true);
    focus(hub, 24);
    window.step(8);
    inspect('merged', [groups.flat()]);
    check(events.at(-1).tier === 2 && events.at(-1).tiles.length === 12, 'missing merger event');
    capture('merged');
    pick(tile(hub));
    T.save();
    check(T.loadGame(), 'load failed');
    T.hold();
    window.step(3);
    inspect('reload', []);
    check(T.st.clusters.length === 1 && T.st.clusters[0].size === 12, 'merged town lost at reload');

    // Every other neighbour belongs to a different family. One real storehouse emits both combos.
    T.newGame(seed, map);
    prepare(crossroads);
    const ring = S.nbrs(T.st, tile(crossroads)).map(t => t.i);
    ring.forEach((i, k) => build(i, k % 2 ? 'farm' : 'habitat'));
    T.drainEvents();
    window.step(20);
    build(crossroads, 'storehouse', true);
    focus(crossroads, 19);
    window.step(7);
    inspect('simultaneous', [ring.filter((_, k) => !(k % 2)), ring.filter((_, k) => k % 2)]);
    check(
      events
        .slice(-2)
        .map(e => e.fam)
        .sort()
        .join() === 'fields,homes',
      'simultaneous families',
    );
    capture('simultaneous');
    await window.captureHud('simultaneous');
    T.newGame(seed, map);
    T.hold();
    window.step(3);
    inspect('reset', []);
  }
  return { shots, events, counts, picks, sounds, issues };
}
