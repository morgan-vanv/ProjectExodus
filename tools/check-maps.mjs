// Browser check: every map can be chosen from the title screen and starts a colony on its own island, drawn without errors.
// (Boats, wells and rigs are the rules test's; the end screens are check-score's. Until 19 Dec this check also built those
// here, asserting nothing about them.)
import { frames } from './wait.mjs';
export default async function (p, expect) {
  await p.click('#beginBtn');
  const seen = [];
  for (const m of ['archipelago', 'crescent', 'ridge', 'island']) {
    await p.click(`#mapCards [data-m="${m}"]`);
    await p.click('#mapGo');
    await p.evaluate(() => window.__tidefall.settle());
    await frames(p, 2);
    const got = await p.evaluate(() => {
      const { st } = window.__tidefall;
      return { map: st.map, land: st.list.filter(t => !t.flooded).length, sea: st.list.filter(t => t.flooded).length };
    });
    expect(got.map === m && got.land > 20 && got.sea > 20, `the ${m} map starts its own island (${JSON.stringify(got)})`);
    seen.push(got.land);
    if (m !== 'island') {
      await p.click('#menuBtn');
      await p.click('#newBtn');
    }
  }
  expect(new Set(seen).size > 1, `the maps are different islands (${seen.join(', ')} land tiles)`);
}
