// Exercise the real model constructors and graphics settings in a single context.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { mkdirSync, readFileSync } from 'node:fs';
import { launch } from './shot.mjs';
import '../src/sim.js';

const game = readFileSync('dist/Tidefall.html', 'utf8');
assert(!game.includes('window.studio') && !game.includes('Model study'), 'studio excluded from portable game');
const browser = await launch();
try {
  const page = await browser.newPage({ viewport: { width: 1120, height: 800 } });
  const errors = [];
  page.on('pageerror', e => {
    errors.push(e.message);
    console.error(e);
  });
  page.on('console', m => {
    if (m.type() === 'error' && !m.text().includes('net::ERR_')) errors.push(m.text());
  });
  await page.route('**fonts.g**', r => r.abort());
  await page.goto(pathToFileURL('dist/gallery.html') + '?still');
  const catalog = await page.evaluate(() => window.studio?.catalog);
  assert(catalog, errors.join('\n') || 'gallery boot');
  assert.equal(await page.getByText('The island could not load', { exact: true }).count(), 0, 'studio boot recognized');
  for (const [name, def] of Object.entries(Sim.DEFS)) assert.equal(catalog[name], def.top || Sim.MAXLVL);
  const out = process.env.SHOTS;
  if (out) mkdirSync(out, { recursive: true });
  const render = async (name, level, state, tier) => {
    const sample = await page.evaluate(
      ([name, level, state, tier]) => {
        const s = window.studio;
        s.show(name, level, state, tier);
        return {
          ...s.draw(0.08),
          subject: s.subject(),
          damaged: s.damaged(),
          harbor: s.harbor(),
          conditions: s.conditions(),
          decision: s.decision(),
        };
      },
      [name, level, state, tier],
    );
    assert(sample.triangles > 0 && sample.calls > 0, name + ' draws');
    assert.equal(sample.decision, Sim.EVENTS[state]?.decision ? state : undefined, name + ' decision ' + state);
    if (Sim.DEFS[name]) {
      const lost = state === 'meltdown' || (state === 'flood' && !Sim.atSea({ type: name, tile: {} }));
      assert.equal(sample.subject, lost ? undefined : name, name + ' ' + state);
      assert.equal(sample.damaged, state === 'wrecked', name + ' ' + state + ' rubble');
    }
    if (errors.length) throw Error(name + ' ' + errors.join('\n'));
    return sample;
  };
  let siteStates = 0,
    stages = 0,
    variants = 0;
  for (const [name, n] of Object.entries(catalog)) {
    if (process.env.MODELS && !process.env.MODELS.split(',').includes(name)) continue;
    let sample;
    for (let level = 1; level <= n; level++) {
      sample = await render(name, level, null, 'balanced');
      stages++;
      if (Sim.DEFS[name] && process.env.SITES) {
        for (const state of ['idle', ...(name === 'reactor' ? ['meltdown'] : ['wrecked', 'repaired']), 'flood', 'storm']) {
          const changed = await render(name, level, state, 'balanced');
          if (state === 'repaired') assert.equal(changed.subject, sample.subject, name + ' repair at ' + level);
          siteStates++;
        }
      }
      if (out) await page.screenshot({ path: out + '/' + name + '-' + level + '.png' });
    }
    if (process.env.VARIANTS)
      for (const state of sample.conditions.slice(1)) {
        await render(name, 1, state, 'balanced');
        variants++;
      }
  }
  for (const tier of ['low', 'balanced', 'high'])
    for (const [name, level, state] of [
      ['habitat', 3, 'idle'],
      ['factory', 2, 'wrecked'],
      ['turbine', 1, 'platform'],
      ['forest', 5, 'pollution'],
      ['pad', 1, 'nav'],
      ['herd', 1, 'storm'],
      ['river', 2, 'drought'],
      ['mine', 1, 'flood'],
    ])
      await render(name, level, state, tier);
  // The two shoal batches change population together without changing draw count.
  for (const tier of ['low', 'balanced']) {
    const field = await render('farm', 1, 'working', tier);
    const idle = await render('farm', 1, 'idle', tier);
    assert(idle.triangles > field.triangles, 'gate on closed farm');
    const land = await render('meadow', 1, 'healthy', tier);
    const spill = await render('meadow', 1, 'pollution', tier);
    const cleaning = await render('meadow', 1, 'cleanup', tier);
    const scar = await render('meadow', 1, 'treated scar', tier);
    assert(cleaning.calls > spill.calls && spill.calls > land.calls, 'cleanup and pollution batches');
    assert(scar.triangles > spill.triangles && scar.triangles < cleaning.triangles, 'cracks outlast cleanup');
    const full = await render('shoal', 1, null, tier);
    const thin = await render('shoal', 2, null, tier);
    assert.equal(full.calls, thin.calls, 'same batches for thinned shoal');
    assert(full.triangles > thin.triangles, 'a thinned shoal has fewer fish');
  }
  // Shortages douse the festival lanterns, then the upstairs lights, without
  // replacing the hall or splitting its lighting into separate submissions.
  const hall = [];
  for (const state of ['working', 'no fuel', 'no power', 'idle']) hall.push(await render('pub', 3, state, 'balanced'));
  assert(
    hall.every((sample, i) => !i || sample.triangles < hall[i - 1].triangles),
    'pub lamps follow each working tier',
  );
  assert(
    hall.slice(1, 3).every(sample => sample.calls === hall[0].calls),
    'pub lamps stay welded',
  );
  // An unpowered upgrade keeps the base lamps. A wreck hides the whole stop.
  for (const site of ['station', 'storehouse']) {
    const states = [];
    for (const state of ['working', 'no power', 'idle', 'wrecked', 'working']) states.push(await render(site, 3, state, 'balanced'));
    const [lit, fallback, idle, wreck, repair] = states;
    assert.equal(lit.calls, fallback.calls, site + ' lamps share one submission');
    assert(
      lit.triangles > fallback.triangles && fallback.triangles > idle.triangles && idle.triangles > wreck.triangles,
      site + ' outage and wreck',
    );
    assert.equal(repair.triangles, lit.triangles, site + ' rebuilt lamps');
  }
  // Laying track across a walled dock must keep the quay. Flooding removes
  // the site, while the boat rides the higher sea with its sail up again.
  const landing = await render('dock', 3, 'walled rail', 'balanced');
  assert.deepEqual(landing.harbor, { rail: true, wall: true });
  await render('dock', 3, 'flood', 'balanced');
  const fleet = [];
  for (const state of ['working', 'storm', 'wrecked', 'flood']) fleet.push(await render('boat', 3, state, 'balanced'));
  const [fishing, storm, damaged, afloat] = fleet;
  assert.equal(afloat.triangles, fishing.triangles, 'boat survives flood');
  assert(damaged.triangles < fishing.triangles, 'boat lost its mast');
  assert.equal(fishing.harbor.scale, 1, 'full size in stills');
  assert.equal((await render('boat', 3, 'depleted', 'low')).harbor.reefed, 1, 'lost shoal stops fishing');
  const services = [];
  for (const state of ['healthy', 'passengers', 'mixed']) services.push((await render('train', 1, state, 'low')).triangles);
  assert.equal(new Set(services).size, 3, 'distinct freight, passenger and mixed consists');
  assert.deepEqual(
    [fishing, storm, afloat].map(({ harbor }) => harbor.reefed),
    [0, 1, 0],
    'boat sail follows storm',
  );
  const repeated = [];
  for (let i = 0; i < 5; i++) {
    await render('habitat', 3, 'working', 'balanced');
    const { geometries, textures } = await render('habitat', 1, 'working', 'balanced');
    repeated.push([geometries, textures]);
  }
  console.log({ stages, variants, siteStates, repeated });
  assert.deepEqual(repeated.at(-1), repeated[1], 'stable after warm-up');
  assert.equal(await page.evaluate(() => localStorage.length), 0, 'no player storage writes');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
