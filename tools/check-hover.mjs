// Browser check: over a colony with one of everything, every tool can be held over the island without an error, and the
// game keeps running while it is. (That the same colony survives a reload is check-reload.)
import { buildAll } from './check-reload.mjs';
import { clock } from './wait.mjs';
export default async function (p, expect) {
  await buildAll(p);
  await p.click('.spd[data-s="4"]');
  const tools = await p.evaluate(() => {
    const S = window.__tidefall.S;
    return S.BUILD_ORDER.concat(Object.keys(S.LANDWORK));
  });
  const size = p.viewportSize();
  const t0 = await p.evaluate(() => window.__tidefall.st.t);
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
  const t1 = await p.evaluate(() => window.__tidefall.st.t);
  expect(t1 > t0, `the clock moved while ${tools.length} tools were held over ${hovers} spots (${t0.toFixed(1)} then ${t1.toFixed(1)})`);
  expect(await clock(p, 1), 'and it runs on after');
}
