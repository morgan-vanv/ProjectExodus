// Browser check for the sea build: every map draws, boats/wells/rigs place and work, a spill shows, the score screen adds up.
export default async function (p) {
  const shot = n => p.screenshot({ path: `sea-${n}.png` });
  await p.click('#beginBtn');
  await p.waitForTimeout(300);
  for (const m of ['archipelago', 'crescent', 'ridge', 'island']) {
    await p.click(`#mapCards [data-m="${m}"]`);
    await p.click('#mapGo');
    await p.evaluate(() => window.__tidefall.settle());
    await p.waitForTimeout(700);
    await shot(m);
    if (m !== 'island') {
      await p.click('#menuBtn');
      await p.click('#newBtn');
      await p.waitForTimeout(300);
    }
  }
  console.log(
    await p.evaluate(() => {
      const T = window.__tidefall,
        { st, S } = T,
        out = [];
      for (const k of Object.keys(st.res)) st.res[k] = 280;
      for (const id of Object.keys(S.TECH)) st.tech[id] = true;
      st.events.push({ type: 'researched', id: 'drilling', unlocks: ['Oil well', 'Refinery'] });
      st.pop = 30;
      const put = (ty, pred) => {
        const t = st.list.find(t => S.canPlace(st, ty, t).ok && (!pred || pred(t)));
        out.push(ty + ' ' + !!(t && S.place(st, ty, t)));
        return t;
      };
      put('boat', t => t.feat === 'shoal');
      put('boat');
      {
        const o = st.list.find(t => t.flooded && t.feat === 'oil');
        if (o) {
          st.res.steel = st.res.stone = 3000;
          S.work(st, 'platform', o);
          st.res.steel = st.res.elec = 3000;
        }
      }
      put('rig');
      const w = put('well');
      const src = S.nbrs(st, w).find(n => n && S.canPlace(st, 'burner', n).ok);
      if (src) S.place(st, 'burner', src);
      const hab = st.list.find(t => S.canPlace(st, 'habitat', t).ok);
      S.place(st, 'habitat', hab);
      return out.join(' | ');
    }),
  );
  await p.waitForTimeout(3000);
  console.log(
    await p.evaluate(() => {
      const { st, S } = window.__tidefall;
      const rig = st.bld.find(b => b.type === 'rig');
      st.dilemma = { id: 'blowout', expires: st.t + 50, ti: rig.tile.i };
      S.resolveDilemma(st, 2);
      return (
        st.bld.map(b => b.type + ':' + b.status + ':' + b.out.toFixed(2)).join(' ') +
        ' | oil ' +
        st.res.oil.toFixed(0) +
        ' fishHealth ' +
        S.fishHealth(st).toFixed(2)
      );
    }),
  );
  await p.waitForTimeout(1500);
  await shot('built');
  await p.evaluate(() => window.__tidefall.setTool('boat'));
  await p.waitForTimeout(500);
  await shot('boat-tool');
  console.log(
    await p.evaluate(() => {
      const { st, S } = window.__tidefall;
      st.stats.starved = 2;
      st.stats.drowned = 1;
      st.t = 31 * 60;
      st.over = { win: true, saved: 40, vets: 12, left: 3, manifest: { growers: 20, builders: 20 } };
      window.__tidefall.showEnd();
      const r = S.score(st);
      return 'score ' + r.score + ' in ' + r.parts.length + ' parts, graph ' + !!document.querySelector('#endScore svg.graph');
    }),
  );
  await p.waitForTimeout(800);
  await shot('end');
  console.log(
    await p.evaluate(() => {
      const T = window.__tidefall,
        { st } = T;
      st.over = { win: false };
      T.showEnd();
      return 'loss shown';
    }),
  );
  await p.waitForTimeout(500);
  await shot('loss');
}
