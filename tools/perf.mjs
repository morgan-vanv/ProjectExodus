// Measure, not a check: frame cost for a grown colony. Reports draw calls, triangles, and where the script time goes.
export default async function (p) {
  await p.click('#beginBtn');
  await p.waitForTimeout(300);
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.waitForTimeout(300);
  const base = await p.evaluate(() => window.__tidefall.perf(true));
  console.log(
    `empty island: ${base.lo}-${base.hi} draw calls, ${base.seen} on show, ${base.tiles} tiles, ${base.tris} triangles, ${base.meshes} meshes`,
  );
  await p.evaluate(() => {
    const T = window.__tidefall,
      { st, S } = T;
    for (const id of Object.keys(S.TECH)) if (id !== 'grid') st.tech[id] = true;
    st.pop = 160;
    let r = 7;
    const rnd = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
    for (let k = 0; k < 700 && st.bld.length < 90; k++) {
      for (const key of Object.keys(st.res)) st.res[key] = 5000;
      const ty = S.BUILD_ORDER[Math.floor(rnd() * S.BUILD_ORDER.length)],
        c = st.list.filter(t => S.canPlace(st, ty, t).ok);
      if (c.length) S.place(st, ty, c[Math.floor(rnd() * c.length)]);
    }
    for (const key of Object.keys(st.res)) st.res[key] = 5000;
  });
  await p.click('.spd[data-s="4"]');
  await p.waitForTimeout(1500);
  await p.evaluate(() => window.__tidefall.perf(true));
  await p.waitForTimeout(6000);
  const m = await p.evaluate(() => ({
    ...window.__tidefall.perf(),
    sites: window.__tidefall.st.bld.length,
    dom: document.querySelectorAll('*').length,
  }));
  const per = (a, n) => (n ? a / n : 0).toFixed(2);
  console.log(
    `${m.sites} sites at 4x: ${m.lo} draw calls on a plain frame and ${m.hi} on a shadow frame; ${m.seen} meshes on show of which ${m.casters} cast shadows and ${m.tiles} are tiles; ${m.tris} triangles, ${m.meshes} meshes, ${m.dom} DOM nodes`,
  );
  console.log(
    `script per frame ${per(m.frame, m.frames)} ms over ${m.frames} frames | render call ${per(m.render, m.frames)} ms | one rules tick ${per(m.tick, m.ticks)} ms (${(m.ticks / Math.max(1, m.frames)).toFixed(1)} a frame) | one hud pass ${per(m.hud, m.huds)} ms`,
  );
  await p.evaluate(() => {
    window.__tidefall.setTool('farm');
    window.__tidefall.perf(true);
  });
  await p.mouse.move(700, 450);
  await p.waitForTimeout(4000);
  const t = await p.evaluate(() => window.__tidefall.perf());
  console.log(
    `with a tool in hand: script per frame ${per(t.frame, t.frames)} ms | one hud pass ${per(t.hud, t.huds)} ms | ${t.calls} draw calls`,
  );
}
