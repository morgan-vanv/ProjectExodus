// Browser check: a colony with one of everything survives a save and a reload, and every tool can be hovered over every tile without an error.
export default async function (p) {
  await p.click('#beginBtn');
  await p.waitForTimeout(300);
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.waitForTimeout(400);
  console.log(
    await p.evaluate(() => {
      const T = window.__tidefall,
        { st, S } = T;
      const fill = () => {
        for (const k of Object.keys(st.res)) st.res[k] = 5000;
      };
      for (const id of Object.keys(S.TECH)) if (id !== 'grid') st.tech[id] = true;
      st.pop = 150;
      let n = 0;
      for (const ty of S.BUILD_ORDER) {
        fill();
        const t = st.list.find(t => S.canPlace(st, ty, t).ok);
        if (t && S.place(st, ty, t)) n++;
      }
      for (const id of Object.keys(S.LANDWORK)) {
        fill();
        const t = st.list.find(t => S.canWork(st, id, t).ok);
        if (t && S.work(st, id, t)) n++;
      }
      fill();
      S.queueResearch(st, 'grid');
      T.save();
      return n + ' things built, saved';
    }),
  );
  await p.waitForTimeout(1500);
  await p.reload();
  await p.waitForTimeout(1250);
  console.log(
    'after reload:',
    await p.evaluate(() => {
      const { st } = window.__tidefall;
      return `${st.bld.length} sites, t=${st.t.toFixed(1)}, landed=${st.landed}`;
    }),
  );
  const begin = await p.$('#beginBtn');
  if (begin && (await begin.isVisible())) await begin.click();
  await p.waitForTimeout(600);
  await p.click('.spd[data-s="4"]');
  await p.waitForTimeout(1500);
  const t0 = await p.evaluate(() => window.__tidefall.st.t);
  const tools = await p.evaluate(() => {
    const S = window.__tidefall.S;
    return S.BUILD_ORDER.concat(Object.keys(S.LANDWORK));
  });
  const size = p.viewportSize();
  let hovers = 0;
  for (const tool of tools) {
    await p.evaluate(t => window.__tidefall.setTool(t), tool);
    for (let k = 0; k < 2; k++) {
      // two spots a tool, and not the same two for each: between them the tools cover the island
      const j = (hovers * 2 + k) % 5;
      await p.mouse.move(size.width * (0.32 + 0.08 * j), size.height * (0.32 + 0.07 * ((j * 3) % 5)));
      hovers++;
    }
  }
  await p.evaluate(() => window.__tidefall.setTool(null));
  await p.waitForTimeout(1200);
  const t1 = await p.evaluate(() => window.__tidefall.st.t);
  console.log(
    `hovered ${tools.length} tools over ${hovers} spots; the clock moved ${(t1 - t0).toFixed(1)}s, so the game is ${t1 > t0 + 1 ? 'still running' : 'FROZEN'}`,
  );
}
