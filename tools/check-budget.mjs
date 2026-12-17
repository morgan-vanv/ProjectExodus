// Browser check: what a frame is allowed to cost in page work, on a grown colony. Counted, not timed, so it says the same
// on a slow machine: how often the browser is made to restyle and lay out the page a frame, and how often the build
// preview and a booster's "serving" line are worked out again when nothing has changed.
import { frames } from './wait.mjs';
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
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
    st.ev.next = 1e9; // no weather: the same scene every run
    window.__keep = setInterval(() => (st.ev.next = 1e9), 500);
  });
  // the words that float up from ninety sites built at once are the fixture's doing, not the game at rest
  await p.waitForFunction(() => !document.querySelector('#labels .floatf'), null, { timeout: 30000, polling: 500 }).catch(() => {});
  const cdp = await p.context().newCDPSession(p);
  await cdp.send('Performance.enable');
  const get = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
  // run until this many frames have been drawn, and say what the page did in them
  const span = async frames => {
    await p.evaluate(() => window.__tidefall.perf(true));
    const a = await get();
    // On native GL the frame sample can finish before the second HUD pass.
    await p.waitForFunction(n => window.__tidefall.frames >= n && window.__tidefall.huds >= 2, frames, { timeout: 60000, polling: 250 });
    const b = await get(),
      m = await p.evaluate(() => window.__tidefall.perf());
    return {
      styles: (b.RecalcStyleCount - a.RecalcStyleCount) / m.frames,
      layouts: (b.LayoutCount - a.LayoutCount) / m.frames,
      overlays: m.overlays || 0,
      serveds: m.serveds || 0,
      huds: m.huds,
      frames: m.frames,
    };
  };
  const idle = await span(12);
  expect(
    idle.styles < 12 && idle.layouts < 2.5,
    `watching the island: the page is restyled ${idle.styles.toFixed(1)} times a frame and laid out ${idle.layouts.toFixed(1)} (budget 12 and 2.5)`,
  );
  await p.evaluate(() => window.__tidefall.setTool('farm'));
  await p.mouse.move(700, 450);
  await frames(p, 5); // the tool's marks go up before the count starts
  const tool = await span(12);
  expect(
    tool.styles < 12 && tool.layouts < 2.5,
    `with a tool in hand: restyled ${tool.styles.toFixed(1)} times a frame, laid out ${tool.layouts.toFixed(1)}`,
  );
  expect(
    tool.huds >= 2 && tool.overlays <= 1,
    `the build preview is not worked out again while nothing changes (${tool.overlays} times in ${tool.huds} HUD passes)`,
  );
  // and is, at once, when something does
  await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    for (const key of Object.keys(st.res)) st.res[key] = 5000;
    S.place(
      st,
      'farm',
      st.list.find(t => S.canPlace(st, 'farm', t).ok),
    );
    window.__tidefall.perf(true);
  });
  await p.waitForFunction(() => (window.__tidefall.perf().overlays || 0) >= 1, null, { timeout: 20000, polling: 250 }).catch(() => {});
  expect((await p.evaluate(() => window.__tidefall.perf().overlays || 0)) >= 1, 'and it is worked out again as soon as something is built');
  await p.keyboard.press('Escape');
  await p.evaluate(() => {
    const T = window.__tidefall;
    T.select(
      (T.st.bld.find(x => x.type === 'pub') || T.st.bld.find(x => x.type === 'mill') || T.st.bld.find(x => x.type === 'sawmill')).tile,
    );
  });
  await p.waitForFunction(() => !document.querySelector('#labels .floatf'), null, { timeout: 30000, polling: 500 }).catch(() => {});
  const card = await span(12);
  expect(
    card.huds >= 2 && card.serveds <= 1,
    `a booster's card does not count who it serves on every pass (${card.serveds} times in ${card.huds} passes)`,
  );
  expect(
    card.styles < 12 && card.layouts < 3,
    `with a card open: restyled ${card.styles.toFixed(1)} times a frame, laid out ${card.layouts.toFixed(1)}`,
  );
}
