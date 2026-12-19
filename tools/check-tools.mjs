// Browser check: the climate tools. A pump on the island works, the warming panel names what cools, seeding the clouds spends
// propellant and holds the warming, the capture plant's card says what it needs, and the tree has the three projects.
import { clock, hud, until } from './wait.mjs';
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    for (const k of Object.keys(st.res)) st.res[k] = 280;
    for (const id of Object.keys(S.TECH)) st.tech[id] = true;
    st.pop = 90;
    for (const ty of ['habitat', 'habitat', 'habitat', 'burner', 'burner', 'pump', 'farm', 'farm']) {
      for (const k of Object.keys(st.res)) st.res[k] = 280;
      const t = st.list
        .filter(t => S.canPlace(st, ty, t).ok && t.terrain !== 'forest' && (ty !== 'pump' || S.nbrs(st, t).some(S.isWater)))
        .sort((a, b) => a.elev - b.elev)[0];
      if (t) {
        S.place(st, ty, t);
        if (ty === 'habitat') {
          S.upgrade(st, t);
          S.upgrade(st, t);
        }
      }
    }
    S.setPriority(st, 'pump', 3);
    st.warm = 24;
  });
  await p.click('.spd[data-s="4"]');
  await clock(p, 2); // the pump runs for a moment
  const cool = await p.evaluate(() => document.getElementById('coolChips').innerText.replace(/\n+/g, ' '));
  expect(/forest/i.test(cool), `the warming panel names what cools the world (${cool})`);
  const pump = await p.evaluate(() => window.__tidefall.st.bld.find(b => b.type === 'pump'));
  expect(pump && pump.status === 'ok' && pump.out > 0, `a pump by the water works (${pump && pump.status + ' ' + pump.out})`);
  const prop = await p.evaluate(() => window.__tidefall.st.res.propellant);
  await p.click('#warmBtn'); // seeding lives in the warming panel
  await p.click('#seedBtn');
  await hud(p);
  const seeded = await p.evaluate(() => ({ btn: document.getElementById('seedBtn').innerText, prop: window.__tidefall.st.res.propellant }));
  expect(
    /held for/.test(seeded.btn) && seeded.prop < prop,
    `seeding spends propellant and says how long the warming is held (${seeded.btn}, ${Math.round(prop)} to ${Math.round(seeded.prop)})`,
  );
  await p.keyboard.press('n');
  await p.evaluate(() => window.__tidefall.showTool('capture'));
  await p.hover('.tool[data-t="capture"]');
  await until(p, () => document.getElementById('toolCard').innerText.trim());
  const card = await p.evaluate(() => document.getElementById('toolCard').innerText.replace(/\n+/g, ' / '));
  expect(
    /Carbon capture/.test(card) && /power/i.test(card),
    `the capture plant's card says it cools and needs power (${card.slice(0, 140)})`,
  );
  await p.keyboard.press('Escape');
  await p.keyboard.press('r');
  await until(p, () => document.querySelector('#techNodes .tnode'));
  await p.evaluate(() => {
    const sc = document.getElementById('techScroll');
    sc.scrollLeft = sc.scrollWidth;
  });
  expect(
    await p.evaluate(() => ['pumps', 'capture', 'seeding'].every(id => document.querySelector(`#techNodes [data-k="${id}"]`))),
    'the tree has Pumps, Capture and Seeding',
  );
}
