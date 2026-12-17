// Run CHROME=/usr/bin/chromium NATIVE_GL=1 node tools/verify-vegetation.mjs after tools/preview.mjs.
// PREVIEW can point to a previous standalone build for matched captures. Instrument the disposable page only.
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch } from './shot.mjs';

const out = process.env.OUT || 'dist/vegetation',
  html = readFileSync(process.env.PREVIEW || 'preview.html', 'utf8').replace(
    'window.__tidefall = {',
    'window.__tidefall = { topY, rayPick: pick, drainEvents, decorate, loadGame, hold: () => speed = 0,',
  ),
  cases = [
    { seed: 3645, map: 'island', wood: 36, find: 132, home: 95, fire: 111, dying: 87, yaw: -1.68 },
    { seed: 505, map: 'ridge', wood: 39, find: 150, home: 84, fire: 140, dying: 216, yaw: -0.58 },
  ],
  stages = ['find', 'healthy', 'polluted', 'cleared', 'planted', 'thin', 'regrown', 'built', 'flooded'],
  errors = [];
mkdirSync(out, { recursive: true });
const browser = await launch();
try {
  // Use the same simulation and camera clock on every tier, including during replanting.
  for (const fixture of cases)
    for (const tier of ['balanced', 'high', 'low']) {
      const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
      page.on('pageerror', e => errors.push(e.message));
      page.on('console', m => {
        if (m.type() === 'error' && !/net::ERR_/.test(m.text())) errors.push(m.text());
      });
      await page.route('**/*', r => (r.request().isNavigationRequest() ? r.fulfill({ contentType: 'text/html', body: html }) : r.abort()));
      await page.addInitScript(seed => {
        window.TIDEFALL_SEED = seed;
        let clock = 0,
          rng = seed;
        const pending = [];
        Math.random = () => (rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0) / 4294967296;
        performance.now = () => clock;
        window.requestAnimationFrame = fn => pending.push(fn);
        window.step = n => {
          const view = document.getElementById('view'),
            gl = view.getContext('webgl2') || view.getContext('webgl'),
            pixel = new Uint8Array(4);
          while (n--) {
            clock += 100;
            pending.splice(0).forEach(fn => fn(clock));
            // Synchronous frame bursts on native GL sometimes leave transparent geometry in the capture.
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
          }
        };
      }, fixture.seed);
      await page.goto('https://fixture.invalid/preview.html');
      await page.evaluate(
        ({ seed, map, wood, find, home, fire, dying, yaw, tier }) => {
          const btn = document.getElementById('gfxBtn');
          for (let i = 0; i < 3 && !btn.textContent.endsWith(tier); i++) btn.click();
          if (!btn.textContent.endsWith(tier)) throw Error('Missing ' + tier);
          document.getElementById('beginBtn').click();
          document.querySelector('#mapCards [data-m="' + map + '"]').click();
          document.getElementById('mapGo').click();
          const T = window.__tidefall,
            { S, cam } = T;
          T.hold();
          T.settle();
          if (T.st.seed !== seed || !T.st.list[find].find) throw Error('Wrong map or missing forest find');
          T.st.tech.replant = true;
          for (const k in T.st.res) T.st.res[k] = 5000;
          // Compare the actual vertices, palette and wind weights. Rebuilding replaces the
          // tile's geometry, leaving the old typed arrays intact for an exact comparison.
          const flora = t => t.v.decor.children.find(m => m.geometry?.attributes.aFlex)?.geometry.attributes,
            same = (a, b) =>
              a === b ||
              (!!a &&
                !!b &&
                ['position', 'color', 'aFlex'].every(k => {
                  const x = a[k].array,
                    y = b[k].array;
                  return x.length === y.length && x.every((v, i) => v === y[i]);
                }));
          let healthy;
          window.advance = stage => {
            const failures = [];
            const { st } = T,
              t = st.list[wood],
              target = st.list[stage === 'find' ? find : stage === 'built' ? home : wood];
            if (stage === 'polluted') t.poll = 0.94;
            if (stage === 'cleared') {
              t.poll = 0;
              if (!S.consume(st, t) || t.terrain !== 'meadow') throw Error('Felling failed');
            }
            if (stage === 'planted' && !S.plant(st, t)) throw Error('Planting failed');
            if (stage === 'thin') t.stand = 0.5;
            if (stage === 'regrown') t.stand = 1;
            if (stage === 'built') {
              if (!S.place(st, 'habitat', target)) throw Error('Home placement failed');
              // Skip to the last tick of an active fire and a stand dying of pollution.
              st.list[fire].burn = 0.25;
              Object.assign(st.list[dying], { poll: 0.95, stand: 0.0005 });
              S.tick(st, 0.25);
              if ([fire, dying].some(i => st.list[i].terrain !== 'barren')) throw Error('Expected two losses');
            }
            if (stage === 'flooded') {
              st.sea = 1.32;
              S.tick(st, 0.25);
              if (!t.flooded) throw Error('Forest did not flood');
            }
            T.drainEvents();
            cam.target.set(target.x, T.topY(target) + 0.2, target.z);
            Object.assign(cam, { theta: stage === 'find' ? -2.5 : yaw, phi: 0.95, dist: 6.5 });
            window.step(18);
            const plants = flora(target);
            if (stage === 'healthy') healthy = plants;
            if (stage === 'polluted' && same(healthy, plants)) failures.push('pollution invisible');
            if (stage === 'regrown' && !same(healthy, plants)) failures.push('regrowth moved trees');
            if (['healthy', 'planted', 'find'].includes(stage) && !plants) failures.push(stage + ' missing trees');
            if (['built', 'flooded'].includes(stage) && plants) failures.push(stage + ' retained trees');
            if (stage === 'find' && plants) {
              const p = plants.position;
              for (let i = 0; i < p.count; i++)
                if (p.getY(i) < 0.23 && Math.hypot(p.getX(i), p.getZ(i)) < 0.16) {
                  failures.push('plants through ' + target.find);
                  break;
                }
            }
            const [clientX, clientY] = T.screen(target);
            if (T.rayPick({ clientX, clientY }) !== target) throw Error('Missed tile ' + target.i);
            const uri = document.getElementById('view').toDataURL('image/webp', 0.94);
            if (stage === 'thin') {
              S.tick(st, 0.25); // crosses 50% without entering a new rounded growth stage
              window.step(6);
              if (st.list[wood].stand <= 0.5) throw Error('No regrowth');
            }
            const ids = new Set();
            for (const i of stage === 'built' ? [home, fire, dying] : [target.i])
              for (const t of [st.list[i], ...S.nbrs(st, st.list[i])]) if (t) ids.add(t.i);
            const old = [...ids].map(i => [i, flora(st.list[i])]);
            if (stage === 'planted') {
              const count = t => t.v.decor.children.length; // rigid stumps may be separate from the wind mesh
              T.save();
              if (!T.loadGame() || T.st.list[wood].stand !== st.list[wood].stand) throw Error('Save did not round-trip');
              if (count(st.list[wood]) !== count(T.st.list[wood])) failures.push('reloading changed stumps');
            } else for (const i of ids) T.decorate(st.list[i]);
            for (const [i, before] of old) if (!same(before, flora(T.st.list[i]))) failures.push(stage + ' stale vegetation on ' + i);
            return { failures, uri };
          };
        },
        { ...fixture, tier },
      );
      for (const stage of stages) {
        const { failures, uri } = await page.evaluate(stage => window.advance(stage), stage);
        writeFileSync(out + '/' + [fixture.seed, stage, tier].join('-') + '.webp', Buffer.from(uri.split(',')[1], 'base64'));
        errors.push(...failures.map(f => [fixture.seed, tier, f].join(' ')));
      }
      console.log(fixture.seed, tier, stages.length, 'views and ground picks');
      await page.close();
    }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
