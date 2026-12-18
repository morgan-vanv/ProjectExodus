// CHROME=/usr/bin/chromium NATIVE_GL=1 node tools/verify-decisions.mjs
// Narrow with EVENTS=spill,levee TIERS=balanced SEEDS=3645. BASELINE=1 captures the corresponding old views.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch } from './shot.mjs';

const {
  PREVIEW = 'preview.html',
  OUT = 'dist/decisions',
  EVENTS = 'spill,levee,blight,blowout,core,landslide,richvein,fever,castaways,scholars,wreck,whales,traders',
  TIERS = 'balanced,low,high,reduced',
  SEEDS = '3645,505',
} = process.env;
const baseline = process.env.BASELINE === '1',
  html = readFileSync(PREVIEW, 'utf8').replace(
    'window.__tidefall = {',
    'window.__tidefall = { drainEvents, SAVE_KEY, scene, camera, renderer, topY, rayPick: pick, loadGame, ' +
      'hold: () => { speed = 0; camGo = null; }, pins: () => beacons,',
  );
const fixtures = [
  {
    seed: 3645,
    map: 'island',
    river: 51,
    sites: {
      habitat: [219, 232],
      lab: [233],
      farm: [122, 141],
      burner: [55],
      reactor: [71],
      mine: [119],
      levee: [87],
      platform: [143],
      rig: [143],
      dock: [207],
    },
  },
  {
    seed: 505,
    map: 'ridge',
    river: 37,
    sites: {
      habitat: [187, 203],
      lab: [204],
      farm: [139, 158],
      burner: [176],
      reactor: [39],
      mine: [137],
      levee: [140],
      platform: [143],
      rig: [143],
      dock: [121],
    },
  },
];
mkdirSync(OUT, { recursive: true });
const browser = await launch(),
  failures = [];
try {
  for (const f of fixtures) {
    if (!SEEDS.split(',').includes(String(f.seed))) continue;
    for (const mode of TIERS.split(',')) {
      const reduced = mode === 'reduced',
        tier = reduced ? 'low' : mode,
        label = f.seed + '-' + mode;
      const p = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: reduced ? 'reduce' : 'no-preference' });
      p.on('pageerror', e => failures.push(label + ' ' + e.message));
      p.on('console', m => {
        if (m.type() === 'error' && !/net::ERR_/.test(m.text())) failures.push(label + ' ' + m.text());
      });
      await p.route('**/*', r => (r.request().isNavigationRequest() ? r.fulfill({ contentType: 'text/html', body: html }) : r.abort()));
      await p.addInitScript(clock, f.seed);
      await p.exposeFunction('withPin', id =>
        p.screenshot({ path: OUT + '/' + label + '-' + id + '-hud.jpg', quality: 94 }).then(() => {}),
      );
      await p.goto('https://fixture.invalid/game.html');
      const { shots, ...report } = await p.evaluate(study, { ...f, tier, reduced, baseline, ids: EVENTS.split(',') });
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
        report.options,
        'choices,',
        report.loads,
        'reloads,',
        report.issues.length,
        'failures',
      );
      await p.close();
    }
  }
  assert.deepEqual(failures, []);
} finally {
  await browser.close();
}

function clock(seed) {
  window.TIDEFALL_SEED = seed;
  const frames = [];
  let now = 0,
    rng = seed;
  Math.random = () => (rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0) / 4294967296;
  performance.now = () => now;
  requestAnimationFrame = fn => frames.push(fn);
  window.step = (n = 1) => {
    while (n--) {
      now += 100;
      frames.splice(0).forEach(fn => fn(now));
    }
  };
}

async function study({ seed, map, sites, river, tier, reduced, baseline, ids }) {
  const $ = id => document.getElementById(id);
  $('beginBtn').click();
  document.querySelector('#mapCards [data-m="' + map + '"]').click();
  $('mapGo').click();
  const T = window.__tidefall,
    { S, cam, renderer, scene, camera } = T,
    gl = renderer.getContext(),
    shots = {},
    counts = {},
    issues = [],
    memory = {};
  const check = (ok, msg) => {
    if (!ok && !issues.includes(msg)) issues.push(msg);
  };
  let picks = 0,
    options = 0,
    loads = 0;
  T.hold();
  for (let i = 0; i < 3 && !$('gfxBtn').textContent.endsWith(tier); i++) $('gfxBtn').click();
  check($('gfxBtn').textContent.endsWith(tier) && T.st.seed === seed, 'wrong tier or island');
  const fund = () => {
    for (const k in T.st.res) T.st.res[k] = 5000;
  };
  fund();
  for (const k in S.TECH) T.st.tech[k] = true;
  for (const [kind, indices] of Object.entries(sites)) {
    for (const i of indices) {
      const t = T.st.list[i];
      if (!(kind === 'levee' || kind === 'platform' ? S.work(T.st, kind, t) : S.place(T.st, kind, t)))
        throw Error(kind + ' blocked on ' + i);
    }
  }
  delete T.st.tech.carpentry; // a project the visiting scholars can teach
  T.st.list[river].poll = 0.33;
  S.lodge(T.st);
  S.tick(T.st, 0.25);
  T.drainEvents();
  window.step(8);
  const stock = S.serialize(T.st);
  const load = raw => {
    localStorage.setItem(T.SAVE_KEY, raw);
    if (!T.loadGame()) throw Error('restore failed');
    loads++;
    T.hold();
  };
  function focus(t, dist = 56) {
    T.hold();
    cam.target.set(t.x, T.topY(t) + 0.25, t.z);
    Object.assign(cam, { dist, theta: 0.55, phi: dist === 56 ? 0.9 : 0.7 });
  }
  function hitAt(t, offset = 0) {
    const pos = new THREE.Vector3(t.x - offset * 0.5, T.topY(t), t.z - (offset * Math.sqrt(3)) / 2).project(camera);
    return T.rayPick({ clientX: ((1 + pos.x) * innerWidth) / 2, clientY: ((1 - pos.y) * innerHeight) / 2 });
  }
  function pick(t, turned = false) {
    const hit = hitAt(t);
    // The near cliff hides the seabed center in both baseline wreck views. Verify the visible
    // obstruction, then turn seaward and require a direct center hit at the same distance.
    if (!turned && T.st.dilemma?.id === 'wreck' && hit && hit.i === { 62: 63, 34: 35 }[t.i]) {
      // A strip of the seaward edge remains clickable without turning the camera.
      check(hitAt(t, 0.81) === t, 'exposed wreck edge ' + t.i + ' did not pick');
      picks++;
      cam.theta += Math.PI;
      window.step(2);
      pick(t, true);
      cam.theta -= Math.PI;
      window.step(2);
      return;
    }
    check(hit === t, 'pick ' + t.i + ' hit ' + hit?.i);
    picks++;
  }
  // Watch private resources independently of unrelated geometry, such as a new status badge after opening the sluice.
  const allocated = new Set();
  function watch(resource) {
    if (!resource || allocated.has(resource)) return;
    allocated.add(resource);
    resource.addEventListener('dispose', () => allocated.delete(resource));
  }
  function effect(id, ti) {
    const groups = [];
    scene.traverse(o => {
      if (o.name === 'island-decision') groups.push(o);
    });
    const g = groups[0];
    if (!baseline) {
      if (id && id !== 'traders')
        check(groups.length === 1 && g.visible && g.userData.id === id && g.userData.ti === ti, id + ' cue count or target ' + ti);
      else check(!groups.length, 'lingering cue for ' + g?.userData.id);
    }
    g?.traverse(m => {
      if (m.userData.baked) watch(m.geometry);
      if (m.material?.userData.decision) watch(m.material);
    });
    if (!g) check(!allocated.size, 'orphan decision buffers or materials ' + allocated.size);
    return g;
  }
  // Compare actual canvas readbacks with and without the physical cue. DOM pins are never part of this image.
  function capture(name, g) {
    const pixels = () => {
      const w = Math.min(gl.drawingBufferWidth, cam.dist === 56 ? 136 : 640),
        h = Math.min(w, gl.drawingBufferHeight),
        data = new Uint8Array(w * h * 4);
      renderer.render(scene, camera);
      gl.readPixels((gl.drawingBufferWidth - w) / 2, (gl.drawingBufferHeight - h) / 2, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data);
      return data;
    };
    if (g) {
      g.visible = false;
      const bare = pixels(),
        calls = renderer.info.render.calls;
      g.visible = true;
      const lit = pixels();
      let changed = 0;
      for (let i = 0; i < lit.length; i += 4)
        if (Math.abs(lit[i] - bare[i]) + Math.abs(lit[i + 1] - bare[i + 1]) + Math.abs(lit[i + 2] - bare[i + 2]) > 30) changed++;
      check(changed > 20, name + ' only ' + changed + ' changed pixels');
      counts[name] = { changed, draws: renderer.info.render.calls - calls };
    } else pixels();
    shots[name] = $('view').toDataURL('image/webp', 0.95);
  }
  // A second call can supersede a decision before the earlier one expires. No pin or model should be duplicated.
  function replace(id) {
    const err = S.devEvent(T.st, id);
    if (err) throw Error(id + ' ' + err);
    T.drainEvents();
    window.step(7);
    const { ti } = T.st.dilemma;
    const pins = T.pins().filter(b => b.el.matches('.beacon.act:not(.out)'));
    check(pins.length === 1 && pins[0].t === T.st.list[ti], id + ' replacement pin');
    effect(id, ti);
    return T.st.list[ti];
  }
  function alternate(id, label) {
    const t = replace(id);
    for (const dist of [56, 8]) {
      focus(t, dist);
      window.step(2);
      pick(t);
      capture(id + '-' + label + '-' + dist + '-' + t.i, effect(id, t.i));
    }
  }
  for (const id of ids) {
    load(stock);
    const err = S.devEvent(T.st, id);
    if (err) throw Error(id + ' ' + err);
    T.drainEvents();
    const { ti } = T.st.dilemma,
      t = T.st.list[ti],
      E = S.EVENTS[id];
    focus(t);
    window.step(9);
    pick(t);
    const pin = () => T.pins().filter(b => b.el.matches('.beacon.act:not(.out)'));
    if (!E.trade) {
      check(pin().length === 1 && pin()[0].hold && pin()[0].t === t && pin()[0].word === E.name, id + ' held pin');
      check($('card').hidden, id + ' card opened');
    }
    capture(id + '-play-' + ti, effect(id, ti));
    if (tier === 'balanced') await window.withPin(id);
    focus(t, 8);
    if (id === 'wreck') cam.theta += Math.PI;
    window.step(3);
    pick(t);
    capture(id + '-close-' + ti, effect(id, ti));
    if (baseline) continue;
    for (let i = 0; i < 6; i++) S.tick(T.st, 0.25);
    window.step(4);
    if (!E.trade) {
      const left = +pin()[0]?.el.style.getPropertyValue('--left');
      check(left < 1 && Math.abs(left - S.dilemmaLeft(T.st) / T.st.dilemma.secs) < 0.001, id + ' pin did not drain');
    }
    fund();
    const open = S.serialize(T.st);
    if (tier === 'balanced') {
      if (['blight', 'core', 'blowout', 'fever', 'richvein', 'landslide'].includes(id)) {
        S.demolish(T.st, t.b);
        T.drainEvents();
        window.step(2);
        check(T.st.dilemma?.id === id, id + ' unexpectedly closed after demolition');
        effect(null);
        if (id === 'landslide') {
          for (const type of ['quarry', 'pit']) {
            const next = T.st.list.filter(x => S.canPlace(T.st, type, x).ok).sort((a, b) => b.z - a.z)[0];
            if (!S.place(T.st, type, next)) throw Error(type + ' fixture blocked');
            alternate(id, type);
            S.demolish(T.st, next.b);
          }
        }
      }
      if (id === 'castaways' || id === 'scholars') {
        // The shore nearest the colony can be an occupied site. Both maps land beside a reactor here.
        S.demolish(T.st, t.b);
        alternate(id, 'shore');
      }
      replace(id === 'spill' ? 'levee' : 'spill');
    }
    T.st.dilemma.ti = -1;
    window.step();
    effect(null);
    // Full option replay on Balanced. Exercise the timeout and first option on all quality tiers.
    for (let i = 0; i <= E.options.length; i++) {
      if (tier !== 'balanced' && i && i < E.options.length) continue;
      load(open);
      const d = T.st.dilemma;
      check(d?.id === id && d.ti === ti, id + ' save did not restore the target');
      focus(T.st.list[ti]);
      window.step(4);
      const g = effect(id, ti);
      if (E.trade) check(T.ship?.state === 'lying', 'no trader at anchor on restore');
      if (i === 0 && tier === 'balanced') capture(id + '-restore-' + ti, g);
      pick(T.st.list[ti]);
      if (i < E.options.length) {
        check(S.resolveDilemma(T.st, i), id + ' option ' + i + ' ' + (T.st.dilemma ? S.whyNotDilemma(T.st, i) : ''));
        options++;
      } else {
        d.expires = T.st.t + 0.25;
        S.tick(T.st, 0.25);
      }
      T.drainEvents();
      window.step(7);
      if (E.trade) check(T.ship?.state === 'out', 'merchant still at anchor');
      check(!T.st.dilemma && !pin().length && !T.pins().some(b => b.t === T.st.list[ti] && b.hold), id + ' did not retire ' + i);
      effect(null);
    }
    if (tier === 'balanced') {
      const samples = (memory[id] = []);
      for (let n = 0; n < 5; n++) {
        load(open);
        focus(T.st.list[ti]);
        window.step(2);
        effect(id, ti);
        const { geometries, textures } = renderer.info.memory;
        samples.push([geometries, textures]);
      }
      check(samples.at(-1)[0] <= samples[0][0] && samples.at(-1)[1] <= samples[0][1], id + ' resource growth ' + samples);
      T.st.dilemma = null;
      window.step();
      effect(null);
    }
    check(gl.getError() === gl.NO_ERROR, id + ' WebGL error');
  }
  return { shots, counts, picks, options, loads, memory, issues };
}
