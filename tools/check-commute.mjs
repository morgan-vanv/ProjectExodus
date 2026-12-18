// Browser check: the placement overlay shows where a crew would have to travel, and a station draws and reports its line.
import { shows, until } from './wait.mjs';
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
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
    // the map is a different one every run: try starting points, nearest the habitat first, until one has a run of open ground beside it
    let A = null,
      path = [];
    for (const a of st.list.filter(open).sort((p, q) => d(p, hab.tile) - d(q, hab.tile))) {
      const run = [a];
      let x = a;
      for (let i = 0; i < 5; i++) {
        const n = S.nbrs(st, x)
          .filter(q => open(q) && !run.includes(q))
          .sort((p, q) => d(q, hab.tile) - d(p, hab.tile))[0];
        if (!n) break;
        run.push(n);
        x = n;
      }
      if (run.length >= 4) {
        A = a;
        path = run;
        break;
      }
    }
    const sa = S.place(st, 'station', A);
    let laid = 0;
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
  await shows(p, '#labels .floatf', /Rail line open: 2 stations/);
  const fx = await p.evaluate(() => [...document.querySelectorAll('#labels .floatf')].map(e => e.textContent));
  console.log('floaters:', fx.join(' | '));
  expect(
    fx.some(x => /Rail line open: 2 stations/.test(x)),
    'opening a line is announced on the map: ' + fx.join(' | '),
  );
  await p.screenshot({ path: 'commute-0.png' });
  await p.waitForFunction(() => document.querySelectorAll('#labels .lab .mw').length > 0, null, { timeout: 8000 }).catch(() => {});
  const chips = await p.evaluate(() => ({
    away: document.querySelectorAll('#labels .lab .mw').length, // tiles where the crew could live within reach: a bonus, marked on the tile
    all: document.querySelectorAll('#labels .lab').length,
  }));
  console.log(JSON.stringify(made), JSON.stringify(chips));
  expect(made.stations && made.line === 2, 'two stations joined by track are one line: ' + JSON.stringify(made));
  expect(
    chips.away > 0 && chips.away <= chips.all,
    `the overlay marks the tiles where a crew could live within reach (${chips.away} of ${chips.all})`,
  );
  await p.screenshot({ path: 'commute-1.png' });
  await p.evaluate(() => {
    const T = window.__tidefall;
    T.setTool(null);
    T.select(T.st.bld.find(b => b.type === 'station').tile);
  });
  const card = await p.evaluate(() => document.getElementById('insp').innerText);
  expect(/line of 2 stations/i.test(card), 'the station card reports its line: ' + card.slice(0, 160).replace(/\n+/g, ' / '));
  await p.screenshot({ path: 'commute-2.png' });
  // power: a lab with no source beside it wears a red badge; its card says what to do; tools that need power are marked
  await p.evaluate(() => {
    const T = window.__tidefall,
      { st, S } = T;
    for (const k of Object.keys(st.res)) st.res[k] = 3000;
    st.res.know = 0; // room for the lab's work: a lab with nowhere to put it stands idle for that reason first
    const spot = st.list.find(t => S.canPlace(st, 'lab', t).ok && !S.nbrs(st, t).some(n => n && n.b));
    S.place(st, 'lab', spot);
    T.select(spot);
  });
  await until(
    p,
    () =>
      [...document.querySelectorAll('#badges .badge.bad svg')].some(x => /power/.test(x.getAttribute('aria-label'))) &&
      /No power source beside it/.test(document.getElementById('insp').innerText),
  );
  const badge = await p.evaluate(() => ({
    off: [...document.querySelectorAll('#badges .badge.bad')].map(e =>
      [...e.querySelectorAll('svg')].map(x => x.getAttribute('aria-label')).join('+'),
    ),
    card: document.getElementById('insp').innerText,
  }));
  console.log(JSON.stringify(badge.off));
  expect(
    badge.off.some(x => /power/.test(x)) && /No power source beside it/.test(badge.card || ''),
    'an unpowered lab wears a badge and its card says what to do: ' + JSON.stringify(badge.off),
  );
  await p.screenshot({ path: 'commute-3.png' });
  await p.keyboard.press('Escape');
  await p.keyboard.press('t');
  await p.evaluate(() => window.__tidefall.showTool('lab'));
  await until(p, () => document.querySelector('#tools .tool .pw'));
  expect(
    (await p.evaluate(() => document.querySelectorAll('#tools .tool .pw').length)) >= 1,
    'tools that need power are marked in the tray',
  );
}
