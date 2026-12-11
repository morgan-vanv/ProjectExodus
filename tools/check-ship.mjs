// Browser check: ship parts wait to be commissioned, upgrades show what they buy, boats only fit shoals,
// and a storehouse can stand on a coal seam.
export default async function (p) {
  const shot = n => p.screenshot({ path: `ship-${n}.png` });
  await p.click('#beginBtn');
  await p.waitForTimeout(300);
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.waitForTimeout(500);
  console.log(
    await p.evaluate(() => {
      const T = window.__tidefall,
        { st, S } = T,
        out = [];
      for (const k of Object.keys(st.res)) st.res[k] = 280;
      for (const id of Object.keys(S.TECH)) st.tech[id] = true;
      delete st.tech.grid;
      st.pop = 30;
      const pad = st.list.find(t => S.canPlace(st, 'pad', t).ok);
      S.place(st, 'pad', pad);
      const src = S.nbrs(st, pad).find(n => n && S.canPlace(st, 'burner', n).ok);
      S.place(st, 'burner', src);
      S.setPriority(st, 'pad', 3);
      const farm = st.list.find(t => S.canPlace(st, 'farm', t).ok);
      S.place(st, 'farm', farm);
      T.select(farm);
      const seam = st.list.find(t => t.feat === 'coal' && !t.b);
      out.push('storehouse on a seam: ' + !!S.place(st, 'storehouse', seam));
      out.push(
        'boat on open water: ' +
          S.canPlace(
            st,
            'boat',
            st.list.find(t => t.flooded && !t.feat),
          ).why,
      );
      return out.join(' | ');
    }),
  );
  await p.waitForTimeout(2500);
  await shot('hold');
  console.log(
    'before starting:',
    await p.evaluate(
      () =>
        document.getElementById('shipList').innerText.replace(/\n+/g, ' / ') + ' || ' + document.getElementById('shipWords').textContent,
    ),
  );
  await p.click('#shipList [data-c="hull"]');
  await p.waitForTimeout(3000);
  console.log(
    'hull started:',
    await p.evaluate(() => {
      const { st } = window.__tidefall;
      return JSON.stringify(st.ship.comp.hull.got) + ' others ' + JSON.stringify(st.ship.comp.life.got);
    }),
  );
  console.log('upgrade button:', (await p.evaluate(() => document.querySelector('#insp [data-a="up"]').innerText)).replace(/\n+/g, ' / '));
  await p.click('#insp [data-a="up"]');
  await p.waitForTimeout(350);
  await shot('upgrade');
}
