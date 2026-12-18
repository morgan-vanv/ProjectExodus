import { clock, frames, hud, shows, until } from './wait.mjs';
export default async function (p, expect) {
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
  // ship end to end: commission every part on the ship list, let the pad crew haul the last goods and assemble, then launch.
  // Each part starts with most of its goods and most of its assembly done, so the check waits seconds, not minutes.
  const pad = await p.evaluate(() => {
    const T = window.__tidefall,
      { st, S } = T;
    st.pop = 30;
    const h = st.list.find(t => S.canPlace(st, 'pad', t).ok);
    const src = S.nbrs(st, h).find(n => n && S.canPlace(st, 'burner', n).ok);
    S.place(st, 'burner', src);
    S.place(st, 'pad', h);
    S.setPriority(st, 'pad', 3);
    for (const c of S.COMP_ORDER) {
      const cs = st.ship.comp[c];
      for (const [r, q] of Object.entries(S.COMPONENTS[c].cost)) cs.got[r] = q - 2;
      cs.progress = 0.96;
    }
    return { pad: !!st.pad, states: S.COMP_ORDER.map(c => S.compState(st, c)) };
  });
  expect(
    pad.pad && pad.states.every(s => s === 'Paused'),
    'walls: the pad stands and every part waits to be started: ' + pad.states.join(' / '),
  );
  await hud(p);
  for (const c of await p.evaluate(() => window.__tidefall.S.COMP_ORDER)) await p.click(`#shipList [data-c="${c}"]`);
  await p.click('.spd[data-s="4"]');
  // until the ship is ready, putting away any card that comes up on the way
  await until(
    p,
    () => {
      const { st, S } = window.__tidefall;
      if (st.dilemma) S.resolveDilemma(st, S.EVENTS[st.dilemma.id].options.length - 1);
      return S.shipReady(st);
    },
    null,
    15000,
  );
  const ship = await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    return { ready: S.shipReady(st), readiness: S.readiness(st), states: S.COMP_ORDER.map(c => S.compState(st, c)) };
  });
  expect(
    ship.ready && ship.readiness > 0.999,
    `walls: the crew finishes the ship (${ship.readiness.toFixed(2)}: ${ship.states.join(' / ')})`,
  );
  await p.screenshot({ path: 'i3.png' });
  if (!ship.ready) return; // nothing to board
  await shows(p, '#boardBtn', /Board/, 3000);
  await p.click('#boardBtn');
  await p.click('#launchBtn');
  const over = await p.evaluate(() => window.__tidefall.st.over);
  expect(over && over.win && over.saved > 0, 'walls: the ship launches with people aboard: ' + JSON.stringify(over));
}
