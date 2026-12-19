// CHROME=/usr/bin/chromium NATIVE_GL=1 PREVIEW=preview.html node tools/verify-recovery.mjs
// Accelerated test. Force the treasury, tech, population, crew caps, storm and contamination.
// Use the game's charges, spill, repairs, demolition, cleanup resolution and save format.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch } from './shot.mjs';

const { PREVIEW = 'preview.html', OUT = 'dist/recovery', TIERS = 'low,balanced' } = process.env;
mkdirSync(OUT, { recursive: true });
const html = readFileSync(PREVIEW, 'utf8').replace(
  'window.__tidefall = {',
  `window.__tidefall = { topY, H, ray:pick, drainEvents, loadGame, markers:marks, site:id=>views.get(id),
    pips:()=>pipMesh, world:()=>world, waterY:()=>water.position.y+water.scale.y/2,
    hazards:()=>typeof hazardMeshes==='undefined'?null:hazardMeshes,
    fumes:()=>Object.values(plumes).filter(m=>m.parent===world).reduce((n,m)=>n+m.count,0),
    hold:()=>{ speed=0;camGo=null; }, paused:()=>paused,`,
);
const browser = await launch(),
  failures = [];
try {
  for (const fixture of [
    { seed: 3645, map: 'island', sites: [148, 129, 130, 111], yaw: 3.36 },
    { seed: 505, map: 'ridge', sites: [100, 101, 84, 102], yaw: 0.62 },
  ]) {
    const { seed } = fixture;
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
    page.on('pageerror', e => failures.push(e.message));
    page.on('console', m => {
      if (m.type() === 'error' && !/net::ERR_/.test(m.text())) failures.push(m.text());
    });
    await page.route('**/*', r => (r.request().isNavigationRequest() ? r.fulfill({ contentType: 'text/html', body: html }) : r.abort()));
    await page.addInitScript(clock, seed);
    await page.goto('https://fixture.invalid/game.html');
    // Keep scenario and inspect together in the disposable page. Each stop can
    // then capture both the raw WebGL scene and the HUD with real status badges.
    await page.evaluate(setup, fixture);
    const measurements = [];
    for (let cycle = 1; cycle <= 5; cycle++) {
      const phases = ['pollute', 'wreck', 'repair', 'remove', 'clean', 'finish', 'replace', 'reload'];
      if (cycle === 1) {
        phases.unshift('init', 'wet', 'reclaim', 'idle');
        phases.splice(phases.indexOf('finish'), 0, 'cleanReload');
      }
      for (const phase of phases) {
        const sample = cycle === 1 || phase === 'reload';
        const { data, report } = await page.evaluate(args => window.visit(args), { phase, cycle, tiers: TIERS.split(','), sample });
        for (const [tier, uri] of Object.entries(data))
          writeFileSync(OUT + '/' + seed + '-' + tier + '-' + cycle + '-' + phase + '.webp', Buffer.from(uri.split(',')[1], 'base64'));
        if (sample && ['idle', 'wreck', 'repair', 'clean'].includes(phase))
          await page.screenshot({ path: OUT + '/' + seed + '-' + phase + '-hud.jpg', quality: 92 });
        measurements.push(report);
      }
    }
    const report = await page.evaluate(() => window.results);
    writeFileSync(OUT + '/' + seed + '.json', JSON.stringify({ ...report, measurements }, null, 2) + '\n');
    console.log(
      seed,
      report.sha,
      report.captures,
      'renders',
      report.picks,
      'picks',
      report.reloads,
      'reloads',
      report.memory,
      report.issues.length,
      'issues',
    );
    failures.push(...report.issues.map(i => seed + ' ' + i));
    await page.close();
  }
  assert.deepEqual(failures, []);
} finally {
  await browser.close();
}

function clock(seed) {
  window.TIDEFALL_SEED = seed;
  let now = 0,
    rng = seed;
  const frames = [];
  Math.random = () => (rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0) / 4294967296;
  performance.now = () => now;
  window.requestAnimationFrame = fn => frames.push(fn);
  window.step = n => {
    const c = document.getElementById('view'),
      gl = c.getContext('webgl2') || c.getContext('webgl'),
      pixel = new Uint8Array(4);
    while (n--) {
      now += 100;
      frames.splice(0).forEach(fn => fn(now));
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    }
  };
}

function setup(fixture) {
  const { seed, map, yaw } = fixture;
  document.getElementById('beginBtn').click();
  document.querySelector('#mapCards [data-m="' + map + '"]').click();
  document.getElementById('mapGo').click();
  const T = window.__tidefall,
    { S, cam } = T;
  if (T.st.seed !== seed) throw Error('Wrong island');
  const result = (window.results = { sha: window.BUILD.sha, issues: [], memory: [], picks: 0, captures: 0, reloads: 0 });
  const actions = scenario(T, fixture);
  let label;
  const check = (ok, why) => {
    if (!ok) result.issues.push(label + ' ' + why);
  };
  const tier = name => {
    const btn = document.getElementById('gfxBtn');
    for (let i = 0; i < 3 && !btn.textContent.endsWith(name); i++) btn.click();
    check(btn.textContent.endsWith(name), 'unknown tier');
  };
  const instances = (kind, mesh, expected) => {
    const left = new Set(expected);
    check((mesh?.count ?? 0) === left.size, kind + ' count ' + mesh?.count + ' vs ' + left.size);
    if (!mesh?.count) return;
    check(mesh.visible && T.world().getObjectById(mesh.id) === mesh, kind + ' hidden or detached');
    const m = new THREE.Matrix4(),
      p = new THREE.Vector3();
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, m);
      p.setFromMatrixPosition(m).applyMatrix4(mesh.matrixWorld);
      const t = expected.find(t => Math.hypot(t.x - p.x, t.z - p.z) < 0.001);
      check(t && left.delete(t) && p.y > Math.max(T.topY(t), T.waterY()), kind + ' missing or submerged ' + (t?.i ?? i));
      if (t?.levee && (kind === 'idle' || kind === 'pollution'))
        check(p.y > T.topY(t) + S.WALL * T.H + 0.033, kind + ' covered by wall');
    }
  };
  const inspect = phase => {
    const { st } = T,
      hazards = T.hazards();
    const polluted = st.list.filter(
      t => !t.flooded && !t.river && !['lake', 'sea'].includes(t.terrain) && (t.poll > 0.08 || t.scar || t.waste),
    );
    const cleaning = st.list.filter(t => !t.flooded && t.heal > 0);
    instances('pollution', hazards?.pollution, polluted);
    instances('cleanup', hazards?.cleanup, cleaning.filter(t => !t.rail));
    instances('railCleanup', hazards?.railCleanup, cleaning.filter(t => t.rail));
    const surge = st.ev.pending?.id === 'storm' ? S.surgeTiles(st).slice(0, 96) : [];
    instances('forecast', T.markers.surge?.mesh, surge);
    const marks = T.pips();
    check(marks.count === st.bld.reduce((n, b) => n + b.level, 0), 'wrong level marks');
    if (seed === 505 && phase === 'init') {
      const farm = st.list[101], slot = T.site(farm.b.id).pipStart;
      for (let k = 0; k < farm.b.level; k++)
        check(marks.instanceMatrix.array[16 * (slot + k) + 13] > T.topY(farm) + S.WALL * T.H + 0.058, 'buried farm mark');
    }
    const empty = ['remove', 'clean', 'cleanReload', 'finish'].includes(phase);
    if (empty || phase === 'wreck') check(!T.fumes(), 'lingering chimney or storm cloud');
    const sites = actions.plots();
    instances('idle', hazards?.idle, phase === 'idle' ? sites.slice(1) : []);
    sites.forEach((t, i) => {
      const [clientX, clientY] = T.screen(t);
      check(T.ray({ clientX, clientY }) === t, 'wrong pick ' + t.i);
      result.picks++;
      if (empty) {
        check(!t.b, 'uncleared plot ' + t.i);
        return;
      }
      const b = t.b,
        v = T.site(b.id);
      check(
        v?.g.visible && v.g.parent && v.kind === actions.kinds[i] && v.level === actions.levels[i] && v.b === b,
        'missing model ' + t.i,
      );
      if (!v) return;
      const badge = v.badge?.getBoundingClientRect();
      const shown = v.badge?.checkVisibility() && badge.left > 0 && badge.top > 0 && badge.right < innerWidth && badge.bottom < innerHeight;
      if (phase === 'wreck') {
        check(b.wreck && b.status === 'wreck' && b.out === 0 && v.rubble?.visible && v.rubble.children.length > 0, 'wreck missing ' + t.i);
        check(
          v.g.children.every(c => c === v.rubble || !c.visible),
          'live parts over rubble ' + t.i,
        );
        check(shown && v.badge.textContent === 'damaged', 'missing wreck badge ' + t.i);
      } else {
        check(!b.wreck && !v.rubble?.visible && v.extras.visible && !v.badge?.textContent.includes('damaged'), 'stale wreck ' + t.i);
        if (phase === 'idle') check(b.status === (i ? 'idle' : 'storm') && b.out === 0 && shown, 'idle marker ' + t.i);
        else check(b.status === 'ok' && b.out > 0, 'not operating ' + t.i);
      }
    });
    if (empty || phase === 'replace' || phase === 'reload')
      for (const id of actions.history.at(-1)) check(!T.site(id), 'stale model ' + id);
    const liveBadges = st.bld.map(b => T.site(b.id)?.badge).filter(Boolean);
    check(
      [...document.querySelectorAll('#badges .badge')].every(el => liveBadges.includes(el)),
      'orphan badge',
    );
    return {
      polluted: polluted.length,
      cleaning: cleaning.length,
      surge: surge.length,
      plots: sites.map(t => [t.i, t.b?.status, t.poll, !!t.scar, t.heal || 0]),
    };
  };
  window.visit = ({ phase, cycle, tiers, sample }) => {
    label = cycle + ' ' + phase;
    const pause = document.getElementById('pauseBtn');
    if (phase === 'wreck') pause.click();
    if (phase === 'reload' || phase === 'cleanReload') {
      T.save();
      if (!T.loadGame()) throw Error('Cannot restore ' + label);
      result.reloads++;
      if (phase === 'cleanReload')
        check(
          actions.plots().every(t => t.heal === S.HEAL_TIME),
          'cleanup lost at reload',
        );
    } else actions[phase]();
    T.drainEvents();
    T.hold();
    const focus = actions.plots()[1];
    cam.target.set(focus.x, T.topY(focus) + 0.4, focus.z);
    Object.assign(cam, { theta: yaw, phi: 0.66, dist: 14 });
    const frozen = phase === 'wreck' || phase === 'repair';
    check(T.paused() === frozen, 'pause changed');
    tier(tiers[0]);
    window.step(frozen ? 2 : phase === 'remove' ? 25 : 9);
    const report = { phase, cycle, ...inspect(phase) },
      data = {};
    if (sample) {
      // Leave Low on screen for the HUD capture.
      for (const quality of [...tiers].reverse()) {
        label = cycle + ' ' + phase + ' ' + quality;
        tier(quality);
        window.step(2);
        inspect(phase);
        data[quality] = document.getElementById('view').toDataURL('image/webp', 0.95);
        result.captures++;
      }
    }
    if (phase === 'repair') pause.click();
    if (phase === 'reload') {
      const { geometries, textures } = T.perf();
      const history = result.memory;
      history.push([geometries, textures]);
      if (cycle > 2) check(geometries <= history[1][0] && textures <= history[1][1], 'resource growth');
    }
    return { report, data };
  };
  function scenario(T, { sites, seed }) {
    const { S } = T,
      kinds = ['habitat', 'farm', 'kiln', 'pump'],
      levels = [2, 2, 1, 2];
    const plots = () => sites.map(i => T.st.list[i]);
    const history = [];
    const check = (ok, why) => {
      if (!ok) throw Error(seed + ' at ' + T.st.t + ' ' + why);
    };
    const stock = () => {
      for (const k in T.st.res) T.st.res[k] = k === 'food' ? 45 : k === 'fuel' ? 30 : 1000;
    };
    const second = () => {
      for (let i = 0; i < 4; i++) S.tick(T.st, 0.25);
    };
    let caps = [];
    const replace = () => {
      stock();
      plots().forEach((t, i) => {
        check(S.place(T.st, kinds[i], t), 'place ' + t.i);
        if (levels[i] === 2) check(S.upgrade(T.st, t), 'upgrade ' + t.i);
      });
      caps = plots().map(t => t.b.cap);
      second();
    };
    const init = () => {
      const { st } = T;
      T.settle();
      st.pop = 16;
      st.ev.next = 1e9;
      for (const k in S.TECH) st.tech[k] = true;
      stock();
      const turbine = st.list[seed === 3645 ? 67 : 49];
      check(S.place(st, 'turbine', turbine) && S.upgrade(st, turbine), 'power supply');
      replace();
      check(S.work(st, 'levee', plots()[1]), 'wall on farm');
    };
    const shore = () => T.st.list[seed === 3645 ? 128 : 85];
    const wet = () => {
      check(shore().flooded, 'expected open water');
      shore().poll = 0.6;
    };
    const reclaim = () => {
      const { st } = T,
        t = shore();
      stock();
      check(S.work(st, 'marsh', t), 'raise marsh');
      t.marsh = S.MARSH_GROW - 0.25;
      S.tick(st, 0.25);
      check(S.work(st, 'reclaim', t), 'reclaim shore');
      t.settle = 0.25;
      S.tick(st, 0.25);
      check(!t.flooded && t.terrain === 'meadow' && t.poll <= 0.08, 'dirty reclamation');
    };
    const idle = () => {
      for (const t of plots().slice(1)) t.b.cap = 0;
      plots()[0].b.storm = 15;
      S.recompute(T.st);
      second();
    };
    const pollute = () => {
      plots().forEach((t, i) => {
        t.b.cap = caps[i];
        t.b.storm = 0;
        t.poll = i === 2 ? 0.48 : 0.3;
      });
      S.recompute(T.st);
      if (!history.length) second();
      if (!T.st.ev.pending) check(S.startEvent(T.st, 'storm'), 'forecast');
    };
    const wreck = () => {
      for (const t of plots()) S.wreckTile(T.st, t);
      history.push(plots().map(t => t.b.id));
    };
    const paid = (cost, action, label) => {
      const before = { ...T.st.res };
      check(action(), label);
      for (const k in before) check(Math.abs(before[k] - T.st.res[k] - (cost[k] || 0)) < 1e-6, 'incorrect ' + label + ' ' + k);
    };
    const repair = () => {
      stock();
      plots().forEach((t, i) => {
        const cost = S.rebuildCost(t.b);
        paid(cost, () => S.rebuild(T.st, t), 'rebuild ' + t.i);
        check(t.b.id === history.at(-1)[i] && t.b.level === levels[i] && !S.canRebuild(T.st, t).ok, 'site changed ' + t.i);
      });
    };
    const remove = () => {
      for (const t of plots()) S.demolish(T.st, t.b);
      second();
      check(plots()[2].scar, 'spill did not scar kiln');
    };
    const clean = () => {
      stock();
      if (!plots()[0].rail) {
        check(S.place(T.st, 'station', T.st.list[seed === 3645 ? 166 : 117]), 'start line');
        check(S.work(T.st, 'rail', plots()[0]), 'rail on vacated plot');
        stock();
      }
      T.st.res.fuel = 1000;
      plots().forEach((t, i) => {
        const cost = S.workCost(T.st, 'remediate', t);
        paid(cost, () => S.work(T.st, 'remediate', t), 'remediate ' + t.i);
        check(
          t.heal === S.HEAL_TIME && !S.canPlace(T.st, kinds[i], t).ok && !S.canWork(T.st, 'remediate', t).ok,
          'site still buildable ' + t.i,
        );
      });
    };
    const finish = () => {
      T.st.res.fuel = 30;
      // Advance just the cleanup timers to their final second. The real tick resolves them.
      for (const t of plots()) t.heal = 1;
      second();
      plots().forEach((t, i) => {
        check(
          !!t.scar === (i === 2) && !t.heal && t.poll === (t.scar ? S.POLLUTE.scarFloor : 0),
          'incomplete recovery ' + t.i + ' ' + [t.scar, t.poll, t.heal],
        );
      });
    };
    return { init, wet, reclaim, idle, pollute, wreck, repair, remove, clean, finish, replace, plots, levels, kinds, history };
  }
}
