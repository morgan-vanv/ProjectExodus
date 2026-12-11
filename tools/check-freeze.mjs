// Browser check: hovering a power source beside a site that needs power must not stop the game. (It froze the build of 10 December.)
export default async function (p) {
  await p.click('#beginBtn');
  await p.waitForTimeout(300);
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.waitForTimeout(400);
  const spot = await p.evaluate(() => {
    const T = window.__tidefall,
      { st, S } = T;
    for (const k of Object.keys(st.res)) st.res[k] = 290;
    st.tech.steam = true;
    st.tech.charcoal = true;
    st.pop = 20;
    const lab = st.list.find(
      t =>
        S.canPlace(st, 'lab', t).ok &&
        t.terrain === 'meadow' &&
        S.nbrs(st, t).some(n => n && S.canPlace(st, 'burner', n).ok && n.terrain === 'meadow'),
    );
    S.place(st, 'lab', lab);
    const n = S.nbrs(st, lab).find(n => n && S.canPlace(st, 'burner', n).ok && n.terrain === 'meadow');
    T.setTool('burner');
    return T.screen(n);
  });
  await p.click('.spd[data-s="2"]');
  await p.waitForTimeout(500);
  await p.mouse.move(spot[0] - 3, spot[1] - 3);
  await p.mouse.move(spot[0], spot[1]);
  await p.waitForTimeout(1200);
  console.log('tip:', await p.evaluate(() => document.getElementById('tip').innerText.replace(/\n+/g, ' / ').slice(0, 160)));
  const t0 = await p.evaluate(() => window.__tidefall.st.t);
  await p.waitForTimeout(2000);
  const t1 = await p.evaluate(() => window.__tidefall.st.t);
  console.log(`clock moved ${(t1 - t0).toFixed(1)}s after the hover: ${t1 > t0 + 1 ? 'running' : 'FROZEN'}`);
  await p.mouse.click(spot[0], spot[1]);
  await p.waitForTimeout(800);
  console.log('placed:', await p.evaluate(() => window.__tidefall.st.bld.map(b => b.type + ':' + b.status).join(' ')));
}
