// Cycle the real settings control on a live WebGL context. Shader compile
// errors are collected by shot.mjs even when a failed draw leaves a blank canvas.
export const seed = 3645;
export default async function (page, expect) {
  await page.click('#beginBtn');
  await page.click('#mapGo');
  for (const tier of ['high', 'low', 'balanced']) {
    const start = await page.evaluate(() => {
      document.querySelector('#gfxBtn').click();
      return window.__tidefall.frames;
    });
    await page.waitForFunction(n => window.__tidefall.frames >= n + 5, start);
    const data = await page.evaluate(() => ({
      label: document.querySelector('#gfxBtn').textContent,
      width: document.querySelector('#view').width,
      calls: window.__tidefall.perf().calls,
    }));
    expect(data.label.endsWith(tier) && data.width > 0 && data.calls > 0, tier + ' renders after switching');
    if (process.env.CAPTURE_TIERS) await page.screenshot({ path: tier + '.png' });
  }
}
