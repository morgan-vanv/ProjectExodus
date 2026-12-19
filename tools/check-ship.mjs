// Browser check: ship parts wait to be commissioned and only a started part takes in goods; an upgrade button shows what it
// buys. (Where a boat or a storehouse may stand is the rules test's.)
import { clock, hud } from './wait.mjs';
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.evaluate(() => {
    const T = window.__tidefall,
      { st, S } = T;
    for (const k of Object.keys(st.res)) st.res[k] = 280;
    for (const id of Object.keys(S.TECH)) st.tech[id] = true;
    delete st.tech.grid;
    st.pop = 30;
    const pad = st.list.find(t => S.canPlace(st, 'pad', t).ok);
    S.place(st, 'pad', pad);
    const src = S.nbrs(st, pad).find(n => n && S.canPlace(st, 'burner', n).ok);
    S.place(st, 'burner', src);
    S.setPriority(st, 'pad', 3);
    const farm = st.list.find(t => S.canPlace(st, 'farm', t).ok);
    S.place(st, 'farm', farm);
    T.select(farm);
  });
  await hud(p);
  const list = (await p.evaluate(() => document.getElementById('shipList').innerText)).replace(/\n+/g, ' / ');
  expect(
    (list.match(/On hold/g) || []).length === 5 && (list.match(/START/g) || []).length === 5,
    `five parts wait on hold, each with a Start (${list.slice(0, 160)})`,
  );
  await p.click('#shipList [data-c="hull"]');
  await clock(p, 1.5); // the hull takes in its first goods
  const got = await p.evaluate(() => {
    const { st } = window.__tidefall;
    return { hull: Object.values(st.ship.comp.hull.got).reduce((a, b) => a + b, 0), life: Object.keys(st.ship.comp.life.got).length };
  });
  expect(got.hull > 0 && got.life === 0, `the started hull takes in goods and the others wait (${JSON.stringify(got)})`);
  const up = (await p.evaluate(() => document.querySelector('#insp [data-a="up"]').innerText)).replace(/\n+/g, ' / ');
  expect(/Upgrade to level 2/.test(up) && /→/.test(up), `the upgrade button says what level 2 would make (${up})`);
}
