// CHROME=/usr/bin/chromium NATIVE_GL=1 node tools/verify-honors.mjs after npm run gallery.
// Exercise the shared model builders at every eligible stage, then play the
// discovery, assignment, repair and restore paths through the standalone game.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch } from './shot.mjs';

const out = process.env.OUT || 'dist/honors';
mkdirSync(out, { recursive: true });
const save = (name, uri) => writeFileSync(out + '/' + name + '.webp', Buffer.from(uri.split(',')[1], 'base64'));
const browser = await launch();
const errors = [];
async function open(html, seed, motion = 'no-preference') {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 }, reducedMotion: motion });
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', e => {
    if (e.type() === 'error' && !e.text().includes('net::ERR_')) errors.push(e.text());
  });
  await page.route('**/*', r => (r.request().isNavigationRequest() ? r.fulfill({ contentType: 'text/html', body: html }) : r.abort()));
  await page.addInitScript(clock, seed);
  await page.goto('https://fixture.invalid/site.html?still');
  return page;
}

try {
  const gallery = readFileSync('dist/gallery.html', 'utf8').replace('window.studio = {', 'window.studio = { views:()=>views, S,');
  const page = await open(gallery, 3645);
  for (const [tier, maximum] of [
    ['low', false],
    ['balanced', 'middle'],
    ['high', true],
  ]) {
    const { rows, image } = await page.evaluate(
      ({ tier, maximum }) => {
        const s = window.studio;
        const entries = Object.keys(s.S.DEFS).filter(type => s.S.famed({ type }));
        const sheet = document.createElement('canvas');
        sheet.width = 6 * 208;
        sheet.height = Math.ceil(entries.length / 6) * 218;
        const ctx = sheet.getContext('2d');
        const rows = [];
        document.getElementById('zoom').value = 12;
        for (const [i, type] of entries.entries()) {
          const level = maximum === 'middle' ? Math.min(2, s.catalog[type]) : maximum ? s.catalog[type] : 1;
          s.show(type, level, null, tier);
          const v = s.views().get(1);
          if (v.honor) throw Error('Unmarked honor ' + type);
          v.b.fame = 1;
          s.draw(0.08);
          const { mast, flag } = v.honor;
          if (mast.parent !== v.g || !mast.visible || !flag.visible) throw Error('Missing pennant ' + type);
          const x = 208 * (i % 6),
            y = 218 * Math.floor(i / 6);
          ctx.drawImage(document.getElementById('view'), 465, type === 'turbine' ? 45 : 127, 350, 350, x, y, 208, 208);
          ctx.fillStyle = 'white';
          ctx.font = '13px sans-serif';
          ctx.fillText(type, x + 8, y + 201);
          rows.push(type);
          v.b.fame = 0;
          s.draw(0.08);
          if (v.honor || mast.parent) throw Error('Stranded pennant ' + type);
        }
        return { rows, image: sheet.toDataURL('image/webp', 0.97) };
      },
      { tier, maximum },
    );
    save('sites-' + tier, image);
    console.log(tier, rows.length, 'site types');
  }
  await page.close();

  const game = readFileSync(process.env.PREVIEW || 'dist/Tidefall.html', 'utf8').replace(
    'window.__tidefall = {',
    'window.__tidefall = { drainEvents, topY, startGiving, loadGame, ray:pick, discoveries, sites:()=>views, ' +
      'eligible:()=>hazardMeshes.renown, hold:()=>{speed=0;camGo=null;},',
  );
  for (const fixture of [
    { seed: 3645, map: 'island', motion: 'no-preference' },
    { seed: 505, map: 'ridge', motion: 'reduce' },
  ]) {
    const gamePage = await open(game, fixture.seed, fixture.motion);
    const { images, result } = await gamePage.evaluate(play, fixture);
    for (const [name, uri] of Object.entries(images)) save(fixture.seed + '-' + name, uri);
    console.log(fixture.seed, result);
    await gamePage.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}

function clock(seed) {
  window.TIDEFALL_SEED = seed;
  let ms = 0;
  const frames = [];
  performance.now = () => ms;
  window.requestAnimationFrame = fn => frames.push(fn);
  window.step = n => {
    while (n--) {
      ms += 100;
      frames.splice(0).forEach(fn => fn(ms));
      const c = document.getElementById('view');
      const gl = c.getContext('webgl2') || c.getContext('webgl');
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    }
  };
}

function play({ map, seed }) {
  document.getElementById('beginBtn').click();
  document.querySelector('#mapCards [data-m="' + map + '"]').click();
  document.getElementById('mapGo').click();
  const T = window.__tidefall,
    { S, cam } = T;
  T.settle();
  const { st } = T;
  const check = (ok, why) => {
    if (!ok) throw Error(seed + ' ' + why);
  };
  check(st.seed === seed, 'wrong game');
  const images = {};
  const snapshot = name => {
    images[name] = document.getElementById('view').toDataURL('image/webp', 0.97);
  };
  T.hold();
  for (const k of Object.keys(st.res)) st.res[k] = 300;
  const farm = st.list.find(t => S.canPlace(st, 'farm', t).ok);
  farm.cache = true;
  cam.target.set(farm.x, T.topY(farm) + 0.43, farm.z);
  Object.assign(cam, { theta: 0.55, phi: 0.9, dist: 9 });
  step(10);
  check(!T.discoveries.size, 'cache visible before discovery');
  const marks = st.marks || 0;
  check(S.place(st, 'farm', farm), 'place');
  T.drainEvents();
  check(T.discoveries.size === 1 && !farm.cache && st.marks === marks + 1, 'cache reveal');
  for (const n of [2, 6, 4, 4]) {
    step(n);
    snapshot('reveal-' + Object.keys(images).length);
  }
  step(3);
  check(!T.discoveries.size, 'discovery over two seconds');
  T.startGiving();
  step(2);
  const count = st.bld.filter(b => S.canRenown(st, b.tile).ok).length;
  check(T.eligible()?.count === count && count > 0, 'eligibility count');
  snapshot('choosing');
  check(S.giveRenown(st, farm), 'give mark');
  T.drainEvents();
  T.setTool(null);
  step(9);
  check(!T.eligible().visible, 'choice brackets persisted');
  const site = () => T.sites().get(farm.b.id);
  check(site().honor?.mast.visible, 'missing flag');
  snapshot('honor');
  const [clientX, clientY] = T.screen(farm);
  check(T.ray({ clientX, clientY }) === farm, 'tile pick');
  farm.b.wreck = true;
  step(2);
  check(!site().honor.mast.visible, 'wreck shows flag');
  farm.b.wreck = false;
  step(8);
  check(site().honor.mast.visible, 'repair');
  cam.dist = 56;
  step(3);
  snapshot('play');
  const id = farm.b.id;
  const memory = [];
  for (let i = 0; i < 5; i++) {
    T.save();
    check(T.loadGame(), 'restore');
    T.hold();
    step(10);
    check(!T.discoveries.size && T.sites().get(id)?.honor?.mast.visible, 'restore mark');
    const { geometries, textures } = T.perf();
    memory.push([geometries, textures]);
  }
  check(
    memory.slice(1).every(([g, t]) => g <= memory[1][0] && t <= memory[1][1]),
    'resources grew',
  );
  return { images, result: { count, memory } };
}
