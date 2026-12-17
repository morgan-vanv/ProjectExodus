// Browser check: the hidden live score window opens on the backquote key, and the end screen draws the table and the graph.
import { until } from './wait.mjs';
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    let r = 7;
    const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647,
      pick = a => a[Math.floor(rnd() * a.length)];
    for (const id of ['mining', 'smelting', 'charcoal', 'steam', 'masonry', 'electronics', 'drilling']) st.tech[id] = true;
    for (let i = 0; i < 60 * 14 * 4; i++) {
      S.tick(st, 0.25);
      st.events.length = 0;
      if (st.dilemma) S.resolveDilemma(st, 0);
      if (st.pop < 12 + i / 60) st.pop += 0.5;
      if (i % 8 === 0) {
        for (const k in st.res) st.res[k] = Math.max(st.res[k], 120 + i / 20);
        const ty = pick(['farm', 'camp', 'habitat', 'mine', 'smelter', 'kiln', 'burner', 'quarry', 'lab', 'factory', 'storehouse']),
          c = st.list.filter(t => S.canPlace(st, ty, t).ok);
        if (c.length) S.place(st, ty, pick(c));
      }
    }
  });
  await p.keyboard.press('Backquote');
  await until(
    p,
    () =>
      document.querySelector('#scoreDebug').classList.contains('show') &&
      document.querySelectorAll('#scoreDebug tr').length > 6 &&
      document.querySelector('#scoreDebug svg'),
  );
  const live = await p.evaluate(() => {
    const el = document.querySelector('#scoreDebug');
    return {
      shown: el.classList.contains('show'),
      rows: el.querySelectorAll('.score tr').length,
      graph: !!el.querySelector('svg.graph polyline'),
      notes: window.__tidefall.st.hist.length,
    };
  });
  console.log(JSON.stringify(live));
  expect(live.shown && live.rows > 6 && live.graph && live.notes > 20, 'the hidden live score window shows a table and a graph');
  await p.screenshot({ path: 'score-1.png' });
  await p.keyboard.press('Backquote');
  await until(p, () => !document.querySelector('#scoreDebug').classList.contains('show'));
  expect(await p.evaluate(() => !document.querySelector('#scoreDebug').classList.contains('show')), 'the same key closes it');
  await p.evaluate(() => {
    const T = window.__tidefall;
    T.st.over = { win: false };
    T.showEnd();
  });
  await until(p, () => document.querySelector('#endScore svg.graph polyline'));
  const end = await p.evaluate(() => ({
    graph: !!document.querySelector('#endScore svg.graph polyline'),
    rows: document.querySelectorAll('#endScore .score tr').length,
    total: (document.querySelector('#endScore tr.total .num') || {}).textContent,
  }));
  console.log(JSON.stringify(end));
  expect(end.graph && end.rows > 6 && end.total, 'the end screen shows the score table and the graph');
  await p.screenshot({ path: 'score-2.png' });
}
