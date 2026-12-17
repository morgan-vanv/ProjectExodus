// Browser check: hovering a power source beside a site that needs power must not stop the game. (It froze the build of 10 December.)
import { clock, until } from './wait.mjs';
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  const spot = await p.evaluate(() => {
    const T = window.__tidefall,
      { st, S } = T;
    for (const k of Object.keys(st.res)) st.res[k] = 290;
    st.tech.steam = true;
    st.tech.charcoal = true;
    st.pop = 20;
    const lab = st.list.find(
      t =>
        S.canPlace(st, 'lab', t).ok &&
        t.terrain === 'meadow' &&
        S.nbrs(st, t).some(n => n && S.canPlace(st, 'burner', n).ok && n.terrain === 'meadow'),
    );
    S.place(st, 'lab', lab);
    const n = S.nbrs(st, lab).find(n => n && S.canPlace(st, 'burner', n).ok && n.terrain === 'meadow');
    T.setTool('burner');
    return T.screen(n);
  });
  await p.click('.spd[data-s="2"]');
  await p.mouse.move(spot[0] - 3, spot[1] - 3);
  await p.mouse.move(spot[0], spot[1]);
  await until(p, () => document.getElementById('tip').style.display !== 'none' && document.getElementById('tip').innerText.trim());
  console.log('tip:', await p.evaluate(() => document.getElementById('tip').innerText.replace(/\n+/g, ' / ').slice(0, 160)));
  expect(await clock(p, 2), 'the clock runs on while the tool is held over a tile');
  await p.mouse.click(spot[0], spot[1]);
  expect(await until(p, () => window.__tidefall.st.bld.some(b => b.type === 'burner')), 'and a click puts the burner down');
  console.log('placed:', await p.evaluate(() => window.__tidefall.st.bld.map(b => b.type + ':' + b.status).join(' ')));
}
