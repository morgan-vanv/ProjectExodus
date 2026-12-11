// Browser check: substations within a cable's reach join into one network, and the cables are drawn.
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.waitForTimeout(300);
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.waitForTimeout(400);
  const out = await p.evaluate(() => {
    const T = window.__tidefall,
      { st, S } = T;
    const fill = () => {
      for (const k of Object.keys(st.res)) st.res[k] = 5000;
    };
    for (const id of ['electronics', 'substations', 'steam', 'charcoal']) st.tech[id] = true;
    st.pop = 60;
    fill();
    const ok = x => x && !x.b && S.canPlace(st, 'substation', x).ok,
      d = S.hexDist,
      R = S.CABLE.reach;
    let made = [];
    for (const A of st.list) {
      if (!ok(A)) continue;
      const B = st.list.find(x => ok(x) && d(x, A) >= 3 && d(x, A) <= R);
      if (!B) continue;
      const C = st.list.find(x => ok(x) && d(x, B) >= 3 && d(x, B) <= R && d(x, A) > R);
      if (!C) continue;
      for (const x of [A, B, C]) {
        fill();
        made.push(S.place(st, 'substation', x));
      }
      break;
    }
    fill();
    T.select && T.select(made[1].tile);
    return {
      n: made.length,
      grid: made.length ? S.gridOf(st, made[0]).length : 0,
      links: made.length ? S.stationLinks(st, made[1]).length : 0,
    };
  });
  await p.waitForTimeout(1200);
  console.log(JSON.stringify(out));
  expect(out.n === 3 && out.grid === 3 && out.links === 2, 'three substations in a line make one grid: ' + JSON.stringify(out));
  await p.screenshot({ path: 'network-1.png' });
}
