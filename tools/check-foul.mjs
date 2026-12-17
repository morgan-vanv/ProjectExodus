// Browser check: sea oil appears on the right research, and fouled ground, fouled water and oil slicks each draw.
import { until } from './wait.mjs';
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  const before = await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    st.tech.drilling = true;
    return st.list.filter(t => S.seaOil(t)).map(t => !!(t.v && t.v.seep));
  });
  expect(before.length > 0 && before.every(x => !x), `sea oil is hidden before the research (${before.length} fields)`);
  await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    st.res.know = 5000;
    st.res.elec = 500;
    st.res.steel = 500;
    for (const id of ['smelting', 'electronics', 'rocketry', 'mining', 'masonry', 'charcoal', 'steam']) st.tech[id] = true;
    st.tech.survey = true;
    S.queueResearch(st, 'offshore');
    if (st.research) st.research.left = 0.5; // the headless browser runs the clock slowly; the check is about what is drawn, not how long the lab takes
  });
  await until(p, () => !!window.__tidefall.st.tech.offshore, null, 40000);
  await until(p, () => {
    const { st, S } = window.__tidefall;
    return st.list.filter(t => S.seaOil(t)).every(t => t.v && t.v.seep);
  });
  const after = await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    return st.list.filter(t => S.seaOil(t)).map(t => !!(t.v && t.v.seep));
  });
  expect(
    after.length > 0 && after.every(x => x),
    `sea oil is drawn once Offshore platforms is known (${after.filter(x => x).length} of ${after.length})`,
  );
  const seen = await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    const land = st.list.filter(t => !t.flooded && t.terrain === 'meadow' && !t.river)[8],
      sea = st.list.filter(t => t.terrain === 'sea' && !t.feat && S.nbrs(st, t).every(n => n && n.terrain === 'sea'))[5],
      sea2 = st.list.filter(t => t.terrain === 'sea' && !t.feat && S.nbrs(st, t).every(n => n && n.terrain === 'sea'))[40];
    land.poll = 0.8; // a plume as a working site would leave it: ground keeps what is laid on it
    for (const n of S.nbrs(st, land)) if (n && !n.flooded) n.poll = Math.max(n.poll, 0.4);
    sea.poll = 1;
    S.slick(st, sea2, 1.2, 0.5);
    for (let i = 0; i < 60; i++) {
      S.tick(st, 0.25);
      sea.poll = Math.max(sea.poll, 0.8);
    }
    window.__foul = [land.i, sea.i, sea2.i];
    return true;
  });
  await until(p, () => {
    const T = window.__tidefall,
      [a, b, c] = window.__foul.map(i => T.st.list[i]);
    return (
      a.v.foul.visible &&
      b.v.foul.visible &&
      c.slick > 0.06 &&
      T.oil > 0 &&
      T.S.nbrs(T.st, a).filter(n => n && n.v.foul.visible).length >= 2
    );
  });
  const drawn = await p.evaluate(() => {
    const { st } = window.__tidefall,
      [a, b, c] = window.__foul.map(i => st.list[i]);
    return {
      stain: a.v.foul.visible,
      murk: b.v.foul.visible,
      slick: c.slick > 0.06 && window.__tidefall.oil > 0, // the slick is one mesh for the whole sea: it has patches when there is oil
      spread: window.__tidefall.S.nbrs(st, a).filter(n => n && n.v.foul.visible).length,
    };
  });
  console.log(JSON.stringify(drawn));
  expect(drawn.stain && drawn.murk && drawn.slick, 'fouled ground, fouled water and an oil slick are each drawn');
  expect(drawn.spread >= 2, `the ground around a fouled tile is stained too (${drawn.spread} tiles)`);
  await p.screenshot({ path: 'foul-1.png' });
}
