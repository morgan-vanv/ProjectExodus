// Browser check: clusters show on the island and in the guide, placement says what would form one,
// and decision cards show scaled costs and their tone.
import { frames, until } from './wait.mjs';
export default async function (p) {
  const shot = n => p.screenshot({ path: `clu-${n}.png` });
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
  await shot('place');
  console.log(
    'placing the third lab:',
    (await p.evaluate(() => document.getElementById('tip').innerText)).replace(/\n+/g, ' / ').slice(0, 330),
  );
  console.log(
    'clusters:',
    await p.evaluate(() => window.__tidefall.st.clusters.map(c => c.name + ' of ' + c.tiles.length).join(', ')),
    '| labels:',
    await p.evaluate(() => [...document.querySelectorAll('.clab')].map(e => e.textContent).join(', ')),
  );
  await p.keyboard.press('Escape');
  await p.click('#guideBtn');
  await until(p, () => document.getElementById('guideVeil').classList.contains('show'));
  await shot('guide');
  await p.click('#guideClose');
  await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    st.ev.count = 3;
    st.dilemma = { id: 'castaways', expires: st.t + 50, ti: -1 };
  });
  await until(p, () => document.getElementById('card').innerText.trim());
  await frames(p, 3);
  await shot('card');
  console.log('card:', (await p.evaluate(() => document.getElementById('card').innerText)).replace(/\n+/g, ' / ').slice(0, 260));
}
