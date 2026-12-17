import { clock, frames, until } from './wait.mjs';
export default async function (p) {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  console.log(
    await p.evaluate(() => {
      const T = window.__tidefall,
        { st, S } = T;
      for (const k of Object.keys(st.res)) st.res[k] = 5000;
      for (const id of Object.keys(S.TECH)) st.tech[id] = true;
      let n = 0;
      for (const t of st.list)
        if (t.terrain !== 'sea' && t.elev <= 2 && !t.river && t.terrain !== 'lake' && S.nbrs(st, t).some(S.isWater)) {
          st.res.stone = 5000;
          st.res.steel = 500;
          if (S.work(st, 'levee', t)) n++;
        }
      const f = st.list.find(t => S.canPlace(st, 'farm', t).ok && t.elev <= 2);
      if (f) S.place(st, 'farm', f);
      st.warm = 40;
      st.sea = 2.3;
      T.cam.dist = 30;
      T.cam.phi = 0.75;
      return 'walls ' + n;
    }),
  );
  await clock(p, 1); // the sea finds its level behind the walls
  console.log(
    await p.evaluate(() => {
      const { st, S } = window.__tidefall;
      return (
        'dry below sea: ' +
        st.list.filter(t => !t.flooded && t.terrain !== 'sea' && st.sea >= S.groundLevel(t)).length +
        ' flooded land ' +
        st.list.filter(t => t.flooded && t.terrain !== 'sea').length
      );
    }),
  );
  await p.screenshot({ path: 'i1.png' });
  await p.keyboard.press('c');
  await frames(p, 3);
  await p.screenshot({ path: 'i2.png' });
  await p.keyboard.press('c');
  // ship end to end
  console.log(
    await p.evaluate(() => {
      const T = window.__tidefall,
        { st, S } = T;
      st.pop = 30;
      const h = st.list.find(t => S.canPlace(st, 'pad', t).ok);
      const src = S.nbrs(st, h).find(n => n && S.canPlace(st, 'burner', n).ok);
      S.place(st, 'burner', src);
      S.place(st, 'pad', h);
      S.setPriority(st, 'pad', 3);
      return 'pad ' + !!st.pad;
    }),
  );
  await p.evaluate(() => {
    window.__s = 4;
  });
  await p.click('.spd[data-s="4"]');
  // until the ship is ready, putting away any card that comes up on the way
  const ready = await until(
    p,
    () => {
      const { st, S } = window.__tidefall;
      if (st.dilemma) S.resolveDilemma(st, S.EVENTS[st.dilemma.id].options.length - 1);
      return S.shipReady(st);
    },
    null,
    15000,
  );
  console.log(
    ready ? 'ship ready' : 'ship not ready',
    await p.evaluate(() => {
      const { st, S } = window.__tidefall;
      return S.readiness(st).toFixed(2) + ' ' + S.COMP_ORDER.map(c => S.compState(st, c)).join(' / ');
    }),
  );
  await p.screenshot({ path: 'i3.png' });
}
