// Browser check: the placement overlay shows, on every tile, what a site would make there and why.
import { frames, until } from './wait.mjs';
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.evaluate(() => {
    const T = window.__tidefall,
      { st, S } = T;
    const fill = () => {
      for (const k of Object.keys(st.res)) st.res[k] = 3000;
    };
    for (const id of ['mining', 'smelting', 'charcoal', 'steam', 'masonry', 'carpentry', 'electronics']) st.tech[id] = true;
    st.pop = 60;
    fill();
    const put = (ty, pick) => {
      fill();
      const c = st.list.filter(t => S.canPlace(st, ty, t).ok);
      const t = (pick && pick(c)) || c[0];
      return t && S.place(st, ty, t);
    };
    const mine = put('mine', c => c.find(t => S.nbrs(st, t).filter(n => n && n.terrain === 'meadow' && !n.b).length >= 3));
    const near = t => S.nbrs(st, mine.tile).includes(t);
    put('storehouse', c => c.find(t => near(t) && t.terrain === 'meadow'));
    put('kiln', c => c.find(t => !near(t) && S.nbrs(st, t).some(n => n && n.b && n.b.type === 'storehouse')));
    put('pit');
    put('farm');
    put('farm', c => c.find(t => S.nbrs(st, t).some(n => n && n.b && n.b.type === 'farm')));
    fill();
    T.setTool('smelter');
  });
  await until(p, () => document.querySelectorAll('#labels .lab').length > 0);
  await frames(p, 3);
  const labs = await p.evaluate(() =>
    [...document.querySelectorAll('#labels .lab')].map(l => ({
      cls: l.className.replace('lab ', '').trim(),
      text: l.innerText.replace(/\n+/g, ' '),
    })),
  );
  const rich = labs.filter(l => /rich/.test(l.cls));
  console.log(
    `${labs.length} tiles marked, ${rich.length} with reasons; best: ${labs
      .filter(l => /best/.test(l.cls))
      .map(l => l.text)
      .join(' | ')}`,
  );
  expect(
    labs.length > 20 && rich.length > 0 && labs.some(l => /best/.test(l.cls)),
    `the overlay marks tiles, gives reasons and picks a best (${labs.length}, ${rich.length})`,
  );
  console.log(
    'sample:',
    rich
      .slice(0, 6)
      .map(l => l.text)
      .join(' | '),
  );
  await p.screenshot({ path: 'overlay-1.png' });
  await p.evaluate(() => window.__tidefall.setTool('farm'));
  await frames(p, 5);
  await p.screenshot({ path: 'overlay-2.png' });
  console.log(
    'farm sample:',
    (
      await p.evaluate(() => [...document.querySelectorAll('#labels .lab.rich')].slice(0, 5).map(l => l.innerText.replace(/\n+/g, ' ')))
    ).join(' | '),
  );
}
