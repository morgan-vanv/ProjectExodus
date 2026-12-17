// Browser check: the map screen opens for every new colony, felling by hand works from the inspector,
// storehouse links draw, and a troubled site explains itself on hover.
import { frames, hud, until } from './wait.mjs';
export default async function (p) {
  const shot = n => p.screenshot({ path: `hub-${n}.png` });
  await p.click('#beginBtn');
  await shot('maps');
  await p.click('#mapCards [data-m="archipelago"]');
  await p.click('#mapRoll');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  console.log(
    'landed on',
    await p.evaluate(() => window.__tidefall.st.map),
    'veil open:',
    await p.evaluate(() => !!document.querySelector('.veil.show')),
  );
  // fell a stand by hand through the inspector
  const before = await p.evaluate(() => {
    const T = window.__tidefall,
      { st } = T;
    const f = st.list.find(t => t.terrain === 'forest' && !t.b && t.stand > 0.9);
    T.select(f);
    window.__f = f;
    return st.res.timber;
  });
  await until(p, () => document.querySelector('#insp [data-a="take"]'));
  await shot('fell');
  await p.click('#insp [data-a="take"]');
  await frames(p, 2);
  console.log(
    'felled by hand:',
    await p.evaluate(b => {
      const { st } = window.__tidefall;
      return `${b} to ${st.res.timber} timber, tile now ${window.__f.terrain}`;
    }, before),
  );
  // a hub: mine, storehouse, smelter in a line; then hover the smelter spot with the tool
  const pt = await p.evaluate(() => {
    const T = window.__tidefall,
      { st, S } = T;
    for (const k of Object.keys(st.res)) st.res[k] = 280;
    for (const id of Object.keys(S.TECH)) st.tech[id] = true;
    st.pop = 30;
    for (const h of st.list) {
      if (!S.canPlace(st, 'storehouse', h).ok) continue;
      const ns = S.nbrs(st, h).filter(n => n && !n.b);
      for (const a of ns)
        for (const b of ns)
          if (a !== b && !S.nbrs(st, a).includes(b) && S.canPlace(st, 'mine', a).ok && S.canPlace(st, 'smelter', b).ok) {
            S.place(st, 'mine', a);
            S.place(st, 'storehouse', h);
            T.setTool('smelter');
            return T.screen(b);
          }
    }
    return null;
  });
  await frames(p, 2);
  await p.mouse.move(pt[0], pt[1]);
  await p.mouse.move(pt[0] + 1, pt[1] + 1);
  await until(p, () => document.getElementById('tip').style.display !== 'none' && document.getElementById('tip').innerText.trim());
  await shot('link');
  console.log('tip:', (await p.evaluate(() => document.getElementById('tip').innerText)).replace(/\n/g, ' / ').slice(0, 260));
  // an electronics works with no vein mine explains itself on hover
  const fp = await p.evaluate(() => {
    const T = window.__tidefall,
      { st, S } = T;
    T.setTool(null);
    for (const m of st.bld.filter(b => b.type === 'mine')) S.demolish(st, m);
    for (const k of Object.keys(st.res)) st.res[k] = 3000; // the works is a landmark: it costs more than this check keeps
    const t = st.list.find(t => S.canPlace(st, 'factory', t).ok);
    S.place(st, 'factory', t);
    const src = S.nbrs(st, t).find(n => n && S.canPlace(st, 'burner', n).ok);
    S.place(st, 'burner', src);
    return T.screen(t);
  });
  await hud(p);
  await p.mouse.move(fp[0], fp[1]);
  await p.mouse.move(fp[0] + 1, fp[1] + 1);
  await frames(p, 3);
  await shot('badge');
  console.log(
    'works status:',
    await p.evaluate(() => {
      const { st } = window.__tidefall;
      const f = st.bld.find(b => b.type === 'factory');
      return f.status + ' tipShown=' + document.getElementById('tip').style.display;
    }),
  );
  console.log('trouble tip:', (await p.evaluate(() => document.getElementById('tip').innerText)).replace(/\n/g, ' / ').slice(0, 300));
  await p.click('#menuBtn');
  await p.click('#newBtn');
  await until(p, () => document.getElementById('mapVeil').classList.contains('show'));
  console.log(
    'New opens the map screen:',
    await p.evaluate(() => document.getElementById('mapVeil').classList.contains('show')),
    '| back label:',
    await p.evaluate(() => document.getElementById('mapBack').textContent),
  );
  await p.click('#mapBack');
  console.log('still the same colony:', await p.evaluate(() => window.__tidefall.st.map));
}
