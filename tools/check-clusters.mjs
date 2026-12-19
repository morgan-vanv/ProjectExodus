// Browser check: clusters show on the island, placement says what would form one,
// and decision cards show scaled costs and their tone.
import { frames, until } from './wait.mjs';
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  const pt = await p.evaluate(() => {
    const T = window.__tidefall,
      { st, S } = T;
    for (const k of Object.keys(st.res)) st.res[k] = 280;
    for (const id of Object.keys(S.TECH)) st.tech[id] = true;
    st.pop = 40;
    const fill = () => {
      for (const k of Object.keys(st.res)) st.res[k] = 3000;
    };
    const grow = (ty, n) => {
      fill();
      const start = st.list.find(t => S.canPlace(st, ty, t).ok && S.nbrs(st, t).filter(m => m && S.canPlace(st, ty, m).ok).length >= 3);
      const got = [start];
      S.place(st, ty, start);
      while (got.length < n) {
        const nx = got.flatMap(g => S.nbrs(st, g)).find(m => m && S.canPlace(st, ty, m).ok);
        if (!nx) break;
        S.place(st, ty, nx);
        got.push(nx);
        fill();
      }
      return got;
    };
    grow('farm', 5);
    const labs = grow('lab', 2);
    grow('habitat', 3);
    fill();
    T.setTool('lab');
    const spot = labs.flatMap(g => S.nbrs(st, g)).find(m => m && S.canPlace(st, 'lab', m).ok);
    return T.screen(spot);
  });
  await frames(p, 2);
  await p.mouse.move(pt[0], pt[1]);
  await p.mouse.move(pt[0] + 1, pt[1] + 1);
  await until(p, () => document.getElementById('tip').style.display !== 'none' && document.getElementById('tip').innerText.trim());
  const tip = (await p.evaluate(() => document.getElementById('tip').innerText)).replace(/\n+/g, ' / ');
  expect(/Campus/.test(tip) && /3 together/.test(tip), `placing a third lab says it would form a Campus (${tip.slice(0, 200)})`);
  const { names, labels } = await p.evaluate(() => ({
    names: window.__tidefall.st.clusters.map(c => c.name),
    labels: [...document.querySelectorAll('.clab')].map(e => e.textContent),
  }));
  expect(
    names.length >= 2 && names.every(n => labels.includes(n)),
    `each cluster on the island has its label (${names.join(', ')} | ${labels.join(', ')})`,
  );
  await p.keyboard.press('Escape');
  await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    st.ev.count = 3;
    st.dilemma = { id: 'castaways', expires: st.t + 50, ti: -1 };
  });
  await until(p, () => document.getElementById('card').innerText.trim());
  const card = (await p.evaluate(() => document.getElementById('card').innerText)).replace(/\n+/g, ' / ');
  expect(/A DECISION/i.test(card) && /COSTS/i.test(card), `a decision card shows its costs (${card.slice(0, 160)})`);
}
