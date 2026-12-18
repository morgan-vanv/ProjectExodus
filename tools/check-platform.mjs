// Browser check: offshore platforms carry an oil rig, a wind turbine or a substation, and draw without errors.
import { frames, until } from './wait.mjs';
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  const out = await p.evaluate(() => {
    const T = window.__tidefall,
      { st, S } = T;
    const fill = () => {
      for (const k of Object.keys(st.res)) st.res[k] = 3000;
    };
    for (const id of ['drilling', 'electronics', 'offshore', 'wind', 'substations', 'mining', 'survey']) st.tech[id] = true;
    st.pop = 60;
    fill();
    const r = [];
    const shore = st.list.filter(
      t => t.flooded && t.terrain === 'sea' && !t.feat && S.nbrs(st, t).some(n => n && !n.flooded && n.terrain === 'meadow'),
    );
    const a = shore[0],
      b = S.nbrs(st, a).find(n => n && n.flooded && n.terrain === 'sea' && !n.feat),
      c = shore.find(t => t !== a && t !== b && !S.nbrs(st, a).includes(t));
    for (const t of [a, b, c]) {
      fill();
      r.push('platform ' + S.work(st, 'platform', t).ok);
    }
    fill();
    r.push('turbine ' + !!S.place(st, 'turbine', b));
    fill();
    r.push('substation ' + !!S.place(st, 'substation', a));
    const oil = st.list.find(t => t.flooded && t.feat === 'oil');
    if (oil) {
      fill();
      S.work(st, 'platform', oil);
      fill();
      r.push('rig ' + !!S.place(st, 'rig', oil));
    }
    fill();
    T.setTool('turbine');
    return r.join(', ');
  });
  console.log(out);
  expect(
    !/false|undefined/.test(out.replace(/platform undefined/g, '')) && /turbine true, substation true/.test(out),
    'platforms take a turbine and a substation: ' + out,
  );
  await until(p, () => document.querySelectorAll('#labels .lab').length > 0);
  await frames(p, 3);
  console.log('turbine tool marks', await p.evaluate(() => document.querySelectorAll('#labels .lab').length), 'tiles');
  await p.screenshot({ path: 'platform-1.png' });
  await p.evaluate(() => window.__tidefall.setTool('platform'));
  await frames(p, 5);
  await p.screenshot({ path: 'platform-2.png' });
}
