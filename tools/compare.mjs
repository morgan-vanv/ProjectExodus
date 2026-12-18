// Matched, portable builds. The only clock and RNG overrides live in the
// ephemeral browser contexts. No edits to either game, no network assets.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
import { launch } from './shot.mjs';
const baseline = process.env.BASE || 'b4dbb710603145206f741cdc23917c95fed52e77',
  seed = Number(process.env.ISLAND_SEED || 3645),
  out = resolve(process.env.OUT || 'dist/comparison');
mkdirSync(out, { recursive: true });
const old = resolve(out, 'previous.html');
writeFileSync(old, execFileSync('git', ['show', baseline + ':preview.html'], { maxBuffer: 8e6 }));
const browser = await launch();
const log = [];
try {
  for (const [version, file] of [
    ['before', old],
    ['after', resolve('preview.html')],
  ]) {
    for (const fixture of (process.env.FIXTURES || 'island,settlement,colony').split(',')) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', m => {
        if (m.type() === 'error' && !m.text().includes('net::ERR_')) errors.push(m.text());
      });
      await page.route('**fonts.g**', r => r.abort());
      await page.addInitScript(seed => {
        window.TIDEFALL_SEED = seed;
        let clock = 0,
          pending = [],
          rng = seed;
        Math.random = () => (rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0) / 4294967296;
        performance.now = () => clock;
        window.requestAnimationFrame = cb => pending.push(cb);
        window.step = (count = 1) => {
          while (count--) {
            clock += 50;
            const batch = pending;
            pending = [];
            batch.forEach(fn => fn(clock));
          }
        };
      }, seed);
      await page.goto(pathToFileURL(file).href);
      await page.evaluate(({ fixture, settled }) => {
        const T = window.__tidefall;
        document.getElementById('beginBtn').click();
        document.getElementById('mapGo').click();
        const { st, S } = T;
        if (fixture !== 'island') {
          T.settle();
          for (const k in S.TECH) if (k !== 'grid') st.tech[k] = true;
          st.pop = 160;
          const fill = () => {
            for (const k in st.res) st.res[k] = 5000;
          };
          if (fixture === 'settlement') {
            if (st.seed !== 3645) throw Error('The settlement fixture needs seed 3645');
            S.devMode(st, true);
            S.devUnlock(st);
            st.dev.full = st.dev.big = true;
            st.pop = 28;
            for (const [i, type, level = 1] of [
              [65, 'habitat', 2],
              [83, 'habitat', 3],
              [63, 'farm'],
              [78, 'pasture'],
              [113, 'plantation'],
              [95, 'greenhouse'],
              [112, 'grove'],
              [49, 'farm', 3],
              [100, 'turbine', 3],
              [114, 'turbine', 3],
            ]) {
              const t = st.list[i];
              fill();
              if (!S.place(st, type, t)) throw Error(type + ' placement failed on ' + i);
              while (t.b.level < level) if (!S.upgrade(st, t)) throw Error(type + ' upgrade failed');
            }
          } else if (fixture === 'colony') {
            let r = 7;
            const rnd = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
            for (let i = 0; i < 700 && st.bld.length < 90; i++) {
              fill();
              const type = S.BUILD_ORDER[Math.floor(rnd() * S.BUILD_ORDER.length)],
                c = st.list.filter(t => S.canPlace(st, type, t).ok);
              if (c.length) S.place(st, type, c[Math.floor(rnd() * c.length)]);
            }
          } else throw Error('Unknown fixture ' + fixture);
          fill();
        }
        // Keep the historic 1.2 s camera for comparisons during construction.
        // At 3.2 s all simultaneous cluster lights have finished on either game.
        window.step(settled ? 64 : 24);
      }, { fixture, settled: process.env.SETTLED === '1' });
      for (const tier of (process.env.TIERS || 'balanced').split(',')) {
        for (const [zoom, distance] of [['normal', 56], ['close', 25], ...(fixture === 'settlement' ? [['detail', 9]] : [])]) {
          const { uri, ...meta } = await page.evaluate(
            ([tier, distance]) => {
              const t = window.__tidefall,
                button = document.getElementById('gfxBtn');
              for (let i = 0; i < 3 && !button.textContent.endsWith(tier); i++) button.click();
              if (!button.textContent.endsWith(tier)) throw Error('Unknown tier ' + tier);
              const home = t.st.list[t.st.home];
              t.cam.theta = 0.55;
              t.cam.target.set(distance === 56 ? 0 : home.x, 1.1, distance === 56 ? 0.8 : home.z);
              t.cam.phi = distance === 56 ? 0.9 : 0.96;
              t.cam.dist = distance;
              window.step(3);
              const c = document.getElementById('view'),
                gl = c.getContext('webgl2') || c.getContext('webgl'),
                ext = gl.getExtension('WEBGL_debug_renderer_info');
              const { calls, tris, geometries, textures } = t.perf();
              return {
                seed: t.st.seed,
                sites: t.st.bld.length,
                adapter: ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL),
                calls,
                tris,
                geometries,
                textures,
                uri: c.toDataURL('image/webp', 0.94),
              };
            },
            [tier, distance],
          );
          assert.equal(meta.seed, seed);
          assert.equal(meta.sites, { island: 0, settlement: 11, colony: 90 }[fixture]);
          assert.deepEqual(errors, []);
          const name = [version, fixture, tier, zoom].join('-');
          writeFileSync(resolve(out, name + '.webp'), Buffer.from(uri.split(',')[1], 'base64'));
          log.push({ name, ...meta });
          console.log(name, meta.calls, 'calls', meta.tris, 'triangles');
        }
      }
      await page.close();
    }
  }
  console.log(log[0].adapter);
  writeFileSync(resolve(out, 'samples.json'), JSON.stringify({ baseline, seed, log }, null, 2) + '\n');
} finally {
  await browser.close();
}
