// Browser check: the three pub tiers draw, name themselves and describe themselves without errors.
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
      for (const k of Object.keys(st.res)) st.res[k] = 3000;
    };
    for (const id of ['commons', 'masonry', 'guilds', 'apartments', 'construction', 'steam', 'charcoal']) st.tech[id] = true;
    st.pop = 60;
    fill();
    const r = [];
    for (let lv = 1; lv <= 3; lv++) {
      const t = st.list.find(
        x => S.canPlace(st, 'pub', x).ok && x.terrain === 'meadow' && !S.nbrs(st, x).some(n => n && n.b && n.b.type === 'pub'),
      );
      const b = S.place(st, 'pub', t);
      for (let i = 1; i < lv; i++) {
        fill();
        S.upgrade(st, t);
      }
      fill();
      const bn = S.nbrs(st, t).find(n => n && S.canPlace(st, 'burner', n).ok);
      if (bn) S.place(st, 'burner', bn);
      fill();
      r.push(S.nameOf(b) + ' L' + b.level);
    }
    return r.join(', ');
  });
  await p.waitForTimeout(1500);
  console.log(out);
  expect(out === 'Pub L1, Tavern L2, Festival hall L3', 'the three tiers build and name themselves: ' + out);
  await p.screenshot({ path: 'pub-1.png' });
}
