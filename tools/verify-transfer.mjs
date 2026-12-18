// Run from the preview tree. MORGAN is stock dist/Tidefall.html, TARGET is the rehearsal dist/.
// Like shot.mjs, supply the CDN dependency from the installed Three r128. No live network.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch } from './shot.mjs';

const { MORGAN, TARGET } = process.env;
assert(MORGAN && TARGET, 'Set MORGAN=/path/to/stock/dist/Tidefall.html and TARGET=/path/to/transfer/dist');
const three = readFileSync(new URL('../node_modules/three/build/three.min.js', import.meta.url));
const cdn = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';
const key = 'tidefall-save-v13',
  url = 'https://transfer.invalid/game.html';
const errors = [],
  browser = await launch();

async function boot(file, save, output) {
  const html = readFileSync(file, 'utf8');
  if (output) {
    for (const name of ['ground', 'coast', 'kit', 'habitats', 'harbor', 'works', 'site-events', 'arrivals', 'journal', 'tape']) {
      const src = readFileSync(new URL('../src/' + name + '.js', import.meta.url), 'utf8');
      assert(html.includes(src), output + ' missing or stale ' + name);
    }
    assert(!html.includes('/*STUDIO*/'));
  }
  const page = await browser.newPage({ serviceWorkers: 'block' });
  let requests = 0;
  page.on('pageerror', e => errors.push(file + ' ' + e.message));
  page.on('console', m => {
    if (m.type() === 'error') errors.push(file + ' ' + m.text());
  });
  await page.route('**/*', r => {
    const u = r.request().url();
    if (u === url) return r.fulfill({ contentType: 'text/html', body: html });
    if (u === cdn) {
      requests++;
      return r.fulfill({ contentType: 'application/javascript', body: three });
    }
    if (u.startsWith('https://fonts.googleapis.com/css2?')) return r.fulfill({ contentType: 'text/css', body: '' });
    errors.push(file + ' unexpected request ' + u);
    return r.abort();
  });
  await page.addInitScript(
    ({ key, save }) => {
      window.TIDEFALL_CALM = true;
      window.TIDEFALL_SEED = 3645;
      if (save) localStorage.setItem(key, save);
    },
    { key, save },
  );
  await page.goto(url);
  await page.waitForFunction(() => window.__tidefall?.frames > 2);
  assert.equal(requests, output === 'index.html' ? 1 : 0);
  assert(await page.evaluate(() => window.THREE.REVISION === '128' && window.__tidefall.perf().tris > 0 && !window.studio));
  if (save) assert.equal(await page.getAttribute('#pauseBtn', 'aria-label'), 'Resume');
  return page;
}

const snapshot = () => {
  const { seed, map, t, res, bld, tech, list, dilemma } = window.__tidefall.st;
  const terrain = list.map(tile => [
    tile.i,
    tile.depth,
    tile.wither,
    tile.burn,
    tile.ctl,
    tile.escaped,
    tile.ash,
    tile.stand,
    tile.star,
    tile.feat,
    tile.ore,
    tile.find,
    !!tile.cache,
    window.__tidefall.S.reefIn(window.__tidefall.st, tile),
  ]);
  return {
    star: window.__tidefall.st.star,
    marks: window.__tidefall.st.marks,
    seed,
    map,
    t,
    res,
    terrain,
    dilemma,
    masonry: tech.masonry,
    sites: bld.map(b => [b.id, b.type, b.tile.i, b.level, !!b.wreck, !!b.found, b.fame || 0]),
  };
};

async function saveAndClose(page) {
  const state = await page.evaluate(snapshot);
  const raw = await page.evaluate(k => {
    window.__tidefall.save();
    return localStorage.getItem(k);
  }, key);
  assert(raw);
  await page.close();
  return { state, raw };
}

async function resume(page, t) {
  await page.click('#pauseBtn');
  await page.waitForFunction(start => window.__tidefall.st.t >= start + 0.5, t);
  await page.click('#pauseBtn');
}

try {
  const stock = await boot(MORGAN);
  await stock.click('#beginBtn');
  await stock.click('#mapGo');
  await stock.click('#pauseBtn');
  await stock.evaluate(() => {
    const T = window.__tidefall,
      { st, S } = T;
    T.settle();
    st.tech.masonry = true;
    st.res.stone = st.res.timber = 200;
    st.list.find(t => t.terrain === 'meadow' && !t.b).wither = 0.4;
    const tile = st.bld[0].tile;
    if (!S.upgrade(st, tile)) throw Error('Home upgrade failed');
    S.earnRenown(st, 'Transfer');
    if (!S.giveRenown(st, tile)) throw Error('Missing home renown');
    S.wreckTile(st, tile);
    if (!S.place(st, 'camp', st.list[49]) || !S.burnOff(st, st.list[36])) throw Error('Stock controlled burn failed');
    const ruin = st.list.find(t => t.find === 'ruin' && S.canPlace(st, 'habitat', t).ok);
    if (!ruin || !S.place(st, 'habitat', ruin) || !ruin.b.found) throw Error('Missing old foundations');
    if (!S.startEvent(st, 'wreck')) throw Error('No timed wreck');
    const drop = sea => st.list.some(t => !!t.flooded === sea && !t.b && !t.burn && !t.find && !t.wither && S.dropStar(st, t));
    if (!drop(true) || !drop(false)) throw Error('Need both kinds of impact');
    if (!S.startEvent(st, 'wildfire')) throw Error('Stock wildfire failed');
    st.list.find(t => !t.b && !t.river && !t.wither && t.terrain === 'meadow').ash = S.ASH.secs / 2;
  });
  const before = await saveAndClose(stock);
  assert.deepEqual(before.state.sites[0].slice(3), [2, true, false, 1]);
  assert(
    before.state.sites.some(site => site[5]),
    'No old foundation',
  );
  for (const kind of ['crater', 'sunk'])
    assert(
      before.state.terrain.some(t => t[8] === kind && t[9] === 'uranium'),
      kind,
    );
  assert(
    before.state.terrain.some(t => t[11] === 'wreck' && t[13] > 0),
    'No reef countdown',
  );
  assert(
    before.state.terrain.some(t => t[12]),
    'No buried cache',
  );
  assert(
    before.state.terrain.some(([, depth]) => depth > 1),
    'Stock fixture needs deep water',
  );
  assert(
    before.state.terrain.some(([, , wither]) => wither === 0.4),
    'Stock fixture needs partial withering',
  );
  assert.equal(before.state.dilemma.id, 'wildfire');
  assert(
    before.state.terrain.some(([, , , burn, ctl]) => burn > 0 && ctl),
    'Stock fixture needs a controlled burn',
  );
  assert(
    before.state.terrain.some(([, , , , , , ash]) => ash > 0),
    'Stock fixture needs ash',
  );
  const journal = JSON.parse(before.raw).notes.journal;
  assert(journal?.length, 'Expected a stock journal entry before transfer');
  for (const name of ['index.html', 'Tidefall.html']) {
    const page = await boot(join(TARGET, name), before.raw, name);
    assert.deepEqual(await page.evaluate(snapshot), before.state);
    assert(
      await page.evaluate(() => {
        const T = window.__tidefall;
        return T.census().pips === 1 && T.S.rebuild(T.st, T.st.bld[0].tile);
      }),
    );
    await resume(page, before.state.t);
    const after = await saveAndClose(page);
    assert.deepEqual(after.state.sites[0].slice(3, 5), [2, false]);
    assert.deepEqual(JSON.parse(after.raw).notes.journal.slice(0, journal.length), journal, name + ' dropped a journal entry');
    const back = await boot(MORGAN, after.raw);
    assert.deepEqual(await back.evaluate(snapshot), after.state);
    await resume(back, after.state.t);
    const returned = await saveAndClose(back);
    assert.deepEqual(JSON.parse(returned.raw).notes.journal.slice(0, journal.length), journal, 'stock lost a returned journal entry');
    assert.deepEqual(errors, []);
    console.log(name, 'passed Morgan save, repair, return and resume');
  }
} finally {
  await browser.close();
}
