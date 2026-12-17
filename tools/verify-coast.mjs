// Native coastal studies. Run CHROME=/usr/bin/chromium NATIVE_GL=1 node tools/verify-coast.mjs
// after tools/preview.mjs. Only the disposable page receives the camera and simulation clock controls.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch } from './shot.mjs';

const out = process.env.OUT || 'dist/coast';
mkdirSync(out, { recursive: true });
const html = readFileSync(process.env.PREVIEW || 'preview.html', 'utf8').replace(
  'window.__tidefall = {',
  `window.__tidefall = { camera, topY, rayPick: pick, drainEvents, markers: marks, site: id => views.get(id),
    seaY: () => water.position.y + water.scale.y / 2, shoreEdges: () => coastline, hold: () => speed = 0,`,
);
// Each cut makes a second outlet from a natural river. The home shares an edge with the shallows.
const cases = [
  { seed: 3645, map: 'island', cut: 49, home: 37, sea: 24, yaw: -1.2 },
  { seed: 505, map: 'ridge', cut: 38, home: 25, sea: 14, yaw: -0.3 },
];
const browser = await launch();
try {
  for (const fixture of cases) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => {
      if (m.type() === 'error' && !/net::ERR_/.test(m.text())) errors.push(m.text());
    });
    await page.route('**/*', r => (r.request().isNavigationRequest() ? r.fulfill({ contentType: 'text/html', body: html }) : r.abort()));
    await page.addInitScript(seed => {
      window.TIDEFALL_SEED = seed;
      let clock = 0,
        pending = [],
        rng = seed;
      Math.random = () => (rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0) / 4294967296;
      performance.now = () => clock;
      window.requestAnimationFrame = cb => pending.push(cb);
      window.step = n => {
        while (n--) {
          clock += 100;
          pending.splice(0).forEach(fn => fn(clock));
        }
      };
    }, fixture.seed);
    await page.goto('https://fixture.invalid/preview.html');
    await page.evaluate(({ seed, map, cut, home, sea, yaw }) => {
      document.getElementById('beginBtn').click();
      document.querySelector('#mapCards [data-m="' + map + '"]').click();
      document.getElementById('mapGo').click();
      const T = window.__tidefall,
        { st, S, cam, topY, camera, water } = T;
      T.hold(); // advance the rules by hand while letting all view transitions finish
      if (st.seed !== seed) throw Error('Wrong island');
      for (const k in S.TECH) st.tech[k] = true;
      for (const k in st.res) st.res[k] = 5000;
      const channel = st.list[cut],
        tile = st.list[home],
        ocean = st.list[sea];
      if (!S.work(st, 'channel', channel)) throw Error('Cannot dig branch');
      const fork = st.list[channel.from];
      T.drainEvents();
      window.step(5);
      const arms = S.nbrs(st, fork).filter(t => t?.river && water.linked(fork, t));
      if (arms.length < 3 || !arms.includes(channel)) throw Error('No three-way fork');
      for (const arm of arms) {
        if (!water.wet(fork, arm)) throw Error('Closed fork');
        // Sample either side of the mathematical bank, avoiding equality at exactly ±0.27.
        for (let i = -39.5; i < 40; i++)
          if (water.wet(fork, arm, i / 100) !== water.wet(arm, fork, -i / 100)) throw Error('Uneven fork ' + arm.i);
      }
      window.advance = stage => {
        if (stage === 'fork') {
          cam.target.set(fork.x, topY(fork), fork.z);
          Object.assign(cam, { theta: yaw, phi: 1.14, dist: 8 });
        } else if (stage === 'coast') {
          cam.target.set(tile.x, topY(tile), tile.z);
          Object.assign(cam, { theta: yaw, phi: 1.27, dist: 8.5 });
          if (!S.place(st, 'habitat', tile)) throw Error('Cannot build coastal home');
          window.homeId = tile.b.id;
        } else if (stage === 'forecast') {
          st.sea = 0.65;
          S.startEvent(st, 'storm');
        } else if (stage === 'surge') {
          // Keep the same forecast tiles. The rings over low rivers must rise with the water.
          st.ev.pending.t = 0.25;
          S.tick(st, 0.25);
          st.ev.active.t = S.EVENTS.storm.dur / 2 + 0.25;
          S.tick(st, 0.25);
        } else if (stage === 'receded') {
          st.ev.active.t = 0.25;
          S.tick(st, 0.25);
        } else {
          st.sea = 1.32;
          S.tick(st, 0.25);
        }
        T.drainEvents();
        window.step(28);
      };
      window.probe = stage => {
        if (stage === 'fork') return 0;
        const surge = stage === 'surge',
          flood = stage === 'flood',
          marked = stage === 'forecast' || surge,
          submerged = T.seaY() > topY(tile);
        if (tile.flooded !== flood || S.awash(st, tile) !== surge) throw Error('Wrong wet state: ' + stage);
        if (submerged !== (surge || flood)) throw Error('Incorrect water height at home ' + home);
        if (seed === 3645 && !flood) {
          const mouth = st.list[38].v.fresh,
            outlet = mouth?.outlet;
          if (!outlet || outlet.curtain.visible === surge) throw Error('River mouth did not follow the surge');
          if (!surge && Math.abs(topY(st.list[38]) + mouth.mesh.position.y - outlet.curtain.scale.y * outlet.drop - T.seaY()) > 1e-5)
            throw Error('Landing detached from water');
        }
        const site = T.site(window.homeId);
        if (flood ? site || tile.b || T.shore(tile).length : !site || site.g.position.y !== topY(tile))
          throw Error('Misplaced home or residual beach');
        const expected = marked ? S.surgeTiles(st).slice(0, 96) : [];
        const rings = T.markers.surge.mesh;
        if (rings.count !== expected.length || (marked && !expected.includes(tile))) throw Error('Stale surge overlay');
        expected.forEach((t, i) => {
          const p = rings.instanceMatrix.array,
            start = 16 * i + 12;
          if (Math.hypot(p[start] - t.x, p[start + 2] - t.z) > 1e-5 || p[start + 1] <= Math.max(topY(t), T.seaY()))
            throw Error(stage + ' ring ' + t.i + ' displaced or submerged at ' + p[start + 1] + ', sea ' + T.seaY());
        });
        // Probe the actual ground ray, including both bevels where the shore meets the seabed.
        let picks = 0;
        for (const [a, b] of [
          [tile, ocean],
          [ocean, tile],
        ]) {
          for (const r of [0, 0.8, 0.989]) {
            const p = cam.target.clone().set(a.x + ((b.x - a.x) * r) / 2, topY(a) - (r > 0.9 ? 0.03 : 0), a.z + ((b.z - a.z) * r) / 2);
            p.project(camera);
            const hit = T.rayPick({ clientX: ((1 + p.x) * innerWidth) / 2, clientY: ((1 - p.y) * innerHeight) / 2 });
            if (hit !== a) throw Error(stage + ' at ' + r + ' expected tile ' + a.i + ', got ' + hit?.i);
            picks++;
          }
        }
        return picks;
      };
    }, fixture);
    let picks = 0;
    for (const stage of ['fork', 'coast', 'forecast', 'surge', 'receded', 'flood']) {
      await page.evaluate(stage => window.advance(stage), stage);
      for (const tier of ['balanced', 'low', 'high']) {
        const sample = await page.evaluate(
          ([stage, tier]) => {
            const btn = document.getElementById('gfxBtn');
            for (let i = 0; i < 3 && !btn.textContent.endsWith(tier); i++) btn.click();
            if (!btn.textContent.endsWith(tier)) throw Error('Missing ' + tier);
            window.step(8);
            const canvas = document.getElementById('view'),
              ctx = Object.assign(document.createElement('canvas'), { width: 144, height: 90 }).getContext('2d');
            ctx.drawImage(canvas, 0, 0, 144, 90);
            const pixels = ctx.getImageData(0, 0, 144, 90).data;
            // A missing cliff or sea pass leaves transparent holes. Exclude sky at the top of the frame.
            let holes = 0;
            for (let i = 144 * 10 * 4 + 3; i < pixels.length; i += 4) if (!pixels[i]) holes++;
            return { picks: window.probe(stage), holes, uri: canvas.toDataURL('image/webp', 0.94) };
          },
          [stage, tier],
        );
        picks += sample.picks;
        const name = [fixture.seed, stage, tier].join('-');
        writeFileSync(out + '/' + name + '.webp', Buffer.from(sample.uri.split(',')[1], 'base64'));
        assert(sample.holes < 115, name + ': missing surface in ' + sample.holes + ' samples');
      }
      console.log(fixture.seed, stage, 'balanced, low, high');
    }
    console.log(picks, 'coastal ray picks');
    // The third tile at a corner can be either land or water. Both incident
    // edges must produce the same cross-section, even by a protected marsh.
    const joins = await page.evaluate(
      map => {
        const T = window.__tidefall;
        T.newGame(9817, map);
        T.settle();
        T.hold();
        const { st, S } = T;
        return [0.5, 1.25].map(level => {
          st.sea = level;
          S.tick(st, 0.25);
          T.drainEvents();
          window.step(12);
          const edges = T.shoreEdges(),
            ends = new Map();
          for (const { t, sea, rows } of edges) {
            if (t.flooded || !sea.flooded) throw Error('Stale coast on ' + map);
            for (const p of rows)
              if (!(p.high > p.low && p.low > p.bed && p.high < T.topY(t))) throw Error('Inverted shelf at ' + t.i + '/' + sea.i);
            for (const p of [rows[0], rows.at(-1)]) {
              const key = Math.round(1000 * p.a) + ',' + Math.round(1000 * p.b),
                other = ends.get(key);
              if (!other) ends.set(key, p);
              else {
                if (
                  p.beach !== other.beach ||
                  p.tip !== other.tip ||
                  ['x', 'z', 'high', 'low', 'bed'].some(k => Math.abs(p[k] - other[k]) > 1e-5)
                )
                  throw Error('Mismatched shore at ' + key);
                ends.delete(key);
              }
            }
          }
          if (!edges.length || ends.size) throw Error('Open contour on ' + map);
          return edges.length;
        });
      },
      fixture.map === 'island' ? 'archipelago' : 'crescent',
    );
    console.log('9817', fixture.map === 'island' ? 'archipelago' : 'crescent', joins, 'shore joins before and after flooding');
    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}
