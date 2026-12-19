// Fresh games with normal resources and weather. Sample game time, not human play time.
// CHROME=/usr/bin/chromium NATIVE_GL=1 PREVIEW=preview.html node tools/verify-opening.mjs
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch } from './shot.mjs';

// SWEEP=1 continues the ordinary opening in the same world with developer stores and research.
const { PREVIEW = 'preview.html', OUT = 'dist/opening', TIERS = 'balanced' } = process.env;
const html = readFileSync(PREVIEW, 'utf8').replace(
  'window.__tidefall = {',
  'window.__tidefall = { loadGame, drainEvents, topY, fits, ray: pick, site: b => views.get(b.id), sail: () => animShip(time, 0.05), hold: () => {speed = 0; camGo = null;},',
);
mkdirSync(OUT, { recursive: true });
const browser = await launch();
try {
  for (const tier of TIERS.split(',')) {
    for (const [seed, map] of [
      [3645, 'island'],
      [505, 'ridge'],
      ...(process.env.SWEEP
        ? [
            [773, 'archipelago'],
            [865, 'crescent'],
          ]
        : []),
    ]) {
      if (process.env.SEEDS && !process.env.SEEDS.split(',').includes(String(seed))) continue;
      const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', m => {
        if (m.type() === 'error' && !/net::ERR_/.test(m.text())) errors.push(m.text());
      });
      await page.route('**/*', r => (r.request().isNavigationRequest() ? r.fulfill({ contentType: 'text/html', body: html }) : r.abort()));
      await page.addInitScript(clock, seed);
      await page.goto('https://fixture.invalid/game.html');
      const prefix = OUT + '/' + seed + '-' + tier;
      const save = (name, data) => writeFileSync(prefix + '-' + name + '.webp', Buffer.from(data.split(',')[1], 'base64'));
      const { home, x, y, start } = await page.evaluate(begin, { seed, map, tier });
      save('00', start);
      // Select the real tree in the canvas and use its inspector action.
      await page.mouse.click(x, y);
      await page.evaluate(() => {
        const take = document.querySelector('#insp [data-a="take"]');
        if (!take) throw Error(document.getElementById('insp').innerText.slice(0, 200));
        take.click();
        window.__tidefall.select(null);
        const T = window.__tidefall;
        T.setTool('habitat');
        window.step(4);
        const site = T.st.list[T.st.home];
        if (!T.S.canPlace(T.st, 'habitat', site).ok || !T.fits.has(site)) throw Error('No habitat footprint after felling');
      });
      await page.mouse.move(x, y);
      save('preview', await page.evaluate(() => window.shot()));
      await page.screenshot({ path: prefix + '-placement.jpg', quality: 90 });
      await page.mouse.click(x, y);
      await page.mouse.move(0, 0);
      const { shots, ...report } = await page.evaluate(play, { home, seed });
      for (const [name, data] of Object.entries(shots)) save(name, data);
      if (process.env.FIXTURES) {
        if (!process.env.SWEEP || process.env.SEEDS !== '3645') throw Error('Fixture export needs SWEEP=1 SEEDS=3645');
        mkdirSync(process.env.FIXTURES, { recursive: true });
        writeFileSync(process.env.FIXTURES + '/opening.json', await page.evaluate(() => window.openingSave));
        await page.exposeFunction('exportLateSave', raw => writeFileSync(process.env.FIXTURES + '/late.json', raw));
      }
      if (process.env.SWEEP) {
        await page.exposeFunction('stageShot', save);
        report.sweep = await page.evaluate(throughLaunch);
        console.log(seed, 'through launch', report.sweep);
      }
      assert.deepEqual(errors, []);
      writeFileSync(prefix + '.json', JSON.stringify(report, null, 2) + '\n');
      console.log(
        seed,
        tier,
        report.sha,
        report.upgrade ? 'upgrade at ' + report.upgrade + ' seconds,' : 'coastal route,',
        report.picks,
        'site picks,',
        report.moments.map(m => m.sites.length),
        'sites',
      );
      await page.close();
    }
  }
} finally {
  await browser.close();
}

function clock(seed) {
  window.TIDEFALL_SEED = seed;
  let now = 0,
    rng = seed;
  const queue = [];
  Math.random = () => (rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0) / 4294967296;
  performance.now = () => now;
  window.requestAnimationFrame = fn => queue.push(fn);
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
      queue.splice(0).forEach(fn => fn(now));
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
    }
  };
  window.shot = () => {
    window.step();
    return document.getElementById('view').toDataURL('image/webp', 0.95);
  };
}
function begin({ seed, map, tier }) {
  const button = document.getElementById('gfxBtn');
  for (let i = 0; i < 3 && !button.textContent.endsWith(tier); i++) button.click();
  if (!button.textContent.endsWith(tier)) throw Error('Unknown tier');
  document.getElementById('beginBtn').click();
  document.querySelector('#mapCards [data-m="' + map + '"]').click();
  document.getElementById('mapGo').click();
  const T = window.__tidefall,
    { cam, st, S } = T,
    home = st.list[st.home];
  if (st.t || st.landed || st.pop || st.bld.length || st.dev || Object.values(st.res).some(Boolean) || st.seed !== seed)
    throw Error('Expected a fresh island');
  if (S.consumable(st, home)?.kind !== 'forest') throw Error('No starting forest');
  window.aim = (tile, distance = 56) => {
    cam.target.set(tile.x, T.topY(tile), tile.z);
    // Higher cliffs cover four Spine sites from the default bearing in both builds.
    Object.assign(cam, { dist: distance, theta: seed === 505 ? 3.69 : 0.55, phi: 0.9 });
    window.step(3);
    // Look around a cliff rather than selecting through a nearer bank.
    if (map === 'archipelago' || map === 'crescent') {
      for (let i = 0; i < 6; i++) {
        const [x, y] = T.screen(tile);
        if (T.ray({ clientX: Math.round(x), clientY: Math.round(y) }) === tile) return;
        cam.theta += Math.PI / 3;
        window.step(2);
      }
      throw Error('No view of ' + tile.i);
    }
  };
  window.aim(home);
  window.step(10);
  const [x, y] = T.screen(home);
  return { home: home.i, x, y, start: window.shot() };
}

function play({ home, seed }) {
  const T = window.__tidefall,
    { S } = T,
    island = seed === 3645;
  const shots = {},
    moments = [],
    decisions = [];
  const check = (ok, why) => {
    if (!ok) throw Error(seed + ' at ' + T.st.t + 's ' + why);
  };
  let picks = 0;
  const pick = t => {
    const [x, y] = T.screen(t);
    check(T.ray({ clientX: Math.round(x), clientY: Math.round(y) }) === t, 'missed tile ' + t.i);
    picks++;
  };
  const verify = () => {
    for (const b of T.st.bld) {
      const v = T.site(b);
      check(v?.g.visible && v.g.parent && v.g.scale.x > 0 && v.level === b.level, 'missing ' + b.type + ' on ' + b.tile.i);
    }
  };
  function house(name) {
    const { st } = T,
      t = st.list[home];
    T.setTool(null);
    window.aim(t);
    window.step(8);
    check(st.stats.consumed === 1 && t.b?.type === 'habitat' && st.arrived && st.pop > 0, 'opening click failed');
    pick(t);
    verify();
    shots[name] = window.shot();
    T.setTool('farm');
    window.step(3);
    check(!T.fits.has(t) && !S.canPlace(st, 'farm', t).ok, 'occupied footprint offered as farm');
    T.setTool(null);
    return { pop: st.pop, timber: st.res.timber, food: st.res.food, home: t.b.id, tech: Object.keys(st.tech) };
  }
  const built = house('built');
  T.save();
  check(T.loadGame(), 'save failed');
  check(JSON.stringify(house('reload')) === JSON.stringify(built), 'starting save changed');

  const st = T.st,
    center = st.list[home];
  const record = () => {
    window.aim(center);
    window.step(12);
    verify();
    const time = st.t / 60;
    if (time === 5) window.openingSave = S.serialize(st, []);
    shots[time + 'm'] = window.shot();
    window.aim(center, 25);
    shots[time + 'm-close'] = window.shot();
    moments.push({
      time,
      pop: st.pop,
      food: Math.floor(st.res.food),
      warm: st.warm,
      sea: st.sea,
      tech: Object.keys(st.tech),
      sites: st.bld.map(b => [b.tile.i, b.type, b.level, b.status]),
    });
  };
  record();
  // Two real colonies, each powered by a wheel on a river. The second island
  // needs more farms to sustain growth after the first housing upgrade.
  // The broken coasts use their own landing routes without the quarry upgrade.
  const extra = {
    773: [136, 148, 36, 111, 153, 96, 117, 79, 135, 62, 131, 97, 49, 198, 172, 63, 148, 200, 115, 98, 167],
    865: [26, 36, 193, 48, 51, 63, 36, 81, 50, 25, 79, 97, 100, 82, 25, 112, 29, 111, 40, 132, 80],
  }[seed];
  let route = [
    [2, 'farm', island ? 65 : 112],
    [30, 'fell', island ? 95 : 114],
    [32, 'habitat', island ? 113 : 114],
    [40, 'pasture', island ? 78 : 133],
    [60, 'fell', island ? 36 : 78],
    [62, 'wheel', island ? 96 : 65],
    [80, 'fell', island ? 52 : 77],
    [83, 'lab', island ? 95 : 66],
    [85, 'masonry'],
    [120, 'fell', island ? 132 : 94],
    [130, 'camp', island ? 52 : 78],
    [156, 'fell', 111],
    [180, 'habitat', island ? 63 : 132],
    [215, 'fell', island ? 69 : 151],
    [233, 'farm', island ? 49 : 111],
    [331, 'fell', island ? 167 : 99],
    [340, 'dock', island ? 36 : 130],
    [371, 'fell', island ? 131 : 186],
    [380, 'storehouse', island ? 111 : 94],
    [500, 'fell', island ? 151 : 38],
    [700, 'fell', island ? 41 : 100],
  ];
  if (extra) {
    const jobs = ['pasture', 'habitat', 'farm', 'wheel', 'lab', 'camp', 'farm', 'dock', 'storehouse', 'habitat'];
    route = [[2, 'farm', extra[0]]];
    [35, 65, 95, 135, 170, 210, 255, 325, 400, 600].forEach((time, i) =>
      route.push([time, 'fell', extra[1 + 2 * i]], [time, jobs[i], extra[2 + 2 * i]]),
    );
  } else if (!island) route.push([700, 'farm', 151], [700, 'fell', 62], [700, 'pasture', 50], [960, 'sawmill', 95]);
  const build = (type, t) => {
    const legal = S.canPlace(st, type, t);
    check(legal.ok, type + ' ' + t.i + ' ' + legal.why);
    window.aim(t);
    T.setTool(type);
    window.step(3);
    check(T.fits.has(t), type + ' footprint missing on ' + t.i);
    pick(t);
    if (type === 'farm' && st.t === 2 && !extra) {
      check(
        S.nbrs(st, t).some(n => n?.river || n?.terrain === 'lake'),
        'first farm has no water neighbour',
      );
      shots['farm-preview'] = window.shot();
    }
    check(S.place(st, type, t), type + ' rejected');
    T.setTool(null);
    window.step(6);
    pick(t);
    verify();
    if (type === 'farm' && st.t === 2) shots['farm-built'] = window.shot();
  };
  let quarry, upgrade;
  while (st.t < 1800) {
    check(st.landed && !st.dev && !st.over, 'colony lost or developer mode enabled');
    if (st.dilemma) {
      const id = st.dilemma.id;
      const i = S.EVENTS[id].options.findIndex((_, i) => !S.whyNotDilemma(st, i));
      check(i >= 0 && S.resolveDilemma(st, i), 'could not resolve ' + id);
      decisions.push([st.t, id, i]);
    }
    while (route.length && route[0][0] === st.t) {
      const [, type, index] = route.shift();
      if (type === 'masonry') check(S.queueResearch(st, type), 'Masonry queue rejected');
      else if (type === 'fell') check(S.consume(st, st.list[index]), 'could not harvest ' + index);
      else build(type, st.list[index]);
    }
    if (!extra && !quarry && st.tech.masonry) {
      const t = st.list[island ? 98 : 96];
      if (S.canPlace(st, 'quarry', t).ok) {
        build('quarry', t);
        quarry = st.t;
      }
    }
    if (!extra && !upgrade && S.canUpgrade(st, center).ok) {
      window.aim(center);
      T.setTool('habitat');
      window.step(3);
      pick(center);
      check(T.fits.has(center) && S.upgrade(st, center), 'upgrade failed');
      upgrade = st.t;
      T.setTool(null);
      window.step(8);
      verify();
      shots.upgrade = window.shot();
    }
    S.tick(st, 0.25);
    if (st.events.length) T.drainEvents();
    // A passing merchant moves on the animation clock. Keep it moving between
    // sampled frames so an earlier call cannot leave course rings at minute 30.
    if (T.ship) for (let i = 0; i < 5; i++) T.sail();
    if (st.t === 300 || st.t === 900 || st.t === 1800) record();
  }
  check(!(T.marks.course && !T.ship), 'course without merchant');
  check((extra ? st.bld.length >= 8 : upgrade && quarry && center.b.level === 2) && !st.over && !route.length, 'unfinished colony');
  return { sha: window.BUILD.sha, shots, moments, decisions, upgrade, quarry, picks };
}

// A visual playthrough, not a balance test. No scene or save substitution.
// After 30 minutes use the game's test switches so both maps can show all phases.
async function throughLaunch() {
  const T = window.__tidefall,
    { S, st, cam } = T;
  const report = [];
  const must = (value, message) => {
    if (!value) throw Error(st.seed + ' at ' + st.t + ': ' + message);
  };
  const advance = seconds => {
    for (let i = 0; i < seconds * 4; i++) {
      if (st.dilemma) {
        const option = S.EVENTS[st.dilemma.id].options.findIndex((_, i) => !S.whyNotDilemma(st, i));
        if (option >= 0) S.resolveDilemma(st, option);
      }
      S.tick(st, 0.25);
      if (st.events.length) T.drainEvents();
      if (i % 40 === 0) window.step(2);
      must(!st.over, 'colony lost');
    }
    window.step(10);
  };
  const capture = async (name, t) => {
    report.push([name, t.i, st.t, st.bld.length, st.pop, Math.floor(st.warm), st.fx.storm || false]);
    for (const dist of [18, 25, 40, 56, 72, 92]) {
      window.aim(t, dist);
      await window.stageShot(name + '-' + dist, window.shot());
    }
    cam.theta += 2.15;
    cam.phi = 1.14;
    window.step(3);
    await window.stageShot(name + '-side', window.shot());
  };
  const center = st.list[st.home];
  const place = (type, near, high = false) => {
    const distance = t => Math.hypot(t.x - near.x, t.z - near.z) - (high ? t.elev * 4 : 0);
    const t = st.list.filter(t => S.canPlace(st, type, t).ok).sort((a, b) => distance(a) - distance(b))[0];
    must(t && S.place(st, type, t), type + ' placement');
    T.drainEvents();
    window.step(4);
    return t;
  };
  await capture('village', center);
  S.devMode(st, { full: true, big: true });
  S.devUnlock(st);
  S.devFill(st);
  const harbor = st.bld.find(b => b.type === 'dock')?.tile || place('dock', center);
  const boat = place('boat', harbor);
  place('tidal', boat);
  S.upgrade(st, harbor);
  advance(15);
  await capture('harbor', harbor);
  const pad = place('pad', center, true);
  S.setPriority(st, 'pad', 1);
  for (let i = 0; i < 5; i++) {
    const home = place('habitat', pad, true);
    S.upgrade(st, home);
    S.upgrade(st, home);
    place('turbine', pad, true);
  }
  for (const name of ['pasture', 'farm', 'mill', 'lab', 'storehouse', 'station', 'smelter', 'factory', 'cryo']) {
    if (st.list.some(t => S.canPlace(st, name, t).ok)) place(name, center);
  }
  advance(90);
  await capture('town', center);
  must(!S.devEvent(st, 'storm'), 'storm');
  advance(4);
  must(st.fx.storm, 'missing storm');
  await capture('storm', harbor);
  advance(70);
  // Exercise late warming on the same colony. The rules handle sea rise, losses and repairs.
  st.warm = 67;
  advance(45);
  await capture('warming', center);
  must(st.pad, 'pad lost');
  if (pad.b.wreck) must(S.rebuild(st, pad), 'rebuild');
  for (const id of S.COMP_ORDER) must(S.commission(st, id), 'commission ' + id);
  for (let n = 0; n < 120 && !S.shipReady(st); n++) {
    advance(5);
    if (pad.b?.wreck) S.rebuild(st, pad);
    if (n === 1) {
      if (window.exportLateSave) await window.exportLateSave(S.serialize(st, []));
      await capture('assembly', pad);
    }
  }
  must(S.shipReady(st), 'readiness ' + S.readiness(st) + ' ' + st.pad?.status);
  await capture('ready', pad);
  window.aim(pad);
  document.getElementById('boardBtn').click();
  document.getElementById('launchBtn').click();
  must(st.over?.win, 'launch');
  for (const n of [1, 7, 12, 30]) {
    window.step(n);
    await window.stageShot('ascent-' + n, window.shot());
  }
  window.step(50);
  must(document.getElementById('endVeil').classList.contains('show'), 'ending');
  return report;
}
