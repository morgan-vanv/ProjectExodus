// Browser check: the placement overlay shows where a crew would have to travel, and a station draws and reports its line.
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.waitForTimeout(300);
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.waitForTimeout(400);
  const made = await p.evaluate(() => {
    const T = window.__tidefall,
      { st, S } = T;
    for (const id of ['mining', 'smelting', 'charcoal', 'steam', 'masonry', 'rail']) st.tech[id] = true;
    st.pop = 40;
    const fill = () => {
      for (const k of Object.keys(st.res)) st.res[k] = 3000;
    };
    fill();
    const d = S.hexDist,
      hab = st.bld.find(b => b.type === 'habitat'),
      open = x => x && !x.b && !x.flooded && !x.river && !x.sapling && !x.feat && (x.terrain === 'meadow' || x.terrain === 'barren');
    const A = S.nbrs(st, hab.tile).find(open),
      sa = S.place(st, 'station', A);
    let x = A,
      laid = 0;
    const path = [A];
    for (let i = 0; i < 5; i++) {
      const n = S.nbrs(st, x)
        .filter(q => open(q) && !path.includes(q))
        .sort((a, b) => d(b, hab.tile) - d(a, hab.tile))[0];
      if (!n) break;
      path.push(n);
      x = n;
    }
    const B = path.pop();
    for (const q of path.slice(1)) {
      fill();
      if (S.canWork(st, 'rail', q).ok) {
        S.work(st, 'rail', q);
        laid++;
      }
    }
    fill();
    const sb = S.place(st, 'station', B);
    fill();
    T.setTool('farm');
    return { stations: !!(sa && sb), laid, line: S.lineOf(st, sa).length };
  });
  await p.waitForTimeout(1500);
  const chips = await p.evaluate(() => ({
    away: document.querySelectorAll('#labels .lab.far').length,
    all: document.querySelectorAll('#labels .lab').length,
  }));
  console.log(JSON.stringify(made), JSON.stringify(chips));
  expect(made.stations && made.line === 2, 'two stations joined by track are one line: ' + JSON.stringify(made));
  expect(
    chips.away > 5 && chips.away < chips.all,
    `the overlay marks the tiles where a crew would have to travel, and not the ones near homes (${chips.away} of ${chips.all})`,
  );
  await p.screenshot({ path: 'commute-1.png' });
  await p.evaluate(() => {
    const T = window.__tidefall;
    T.setTool(null);
    T.select(T.st.bld.find(b => b.type === 'station').tile);
  });
  await p.waitForTimeout(600);
  const card = await p.evaluate(() => document.getElementById('insp').innerText);
  expect(/line of 2 stations/i.test(card), 'the station card reports its line: ' + card.slice(0, 160).replace(/\n+/g, ' / '));
  await p.screenshot({ path: 'commute-2.png' });
}
