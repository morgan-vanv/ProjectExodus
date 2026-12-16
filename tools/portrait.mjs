export const seed = 3645;
// Capture the same island and camera on any build. No simulation changes on disk.
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.waitForFunction(() => window.__tidefall.st.list.length > 0);
  await p.evaluate(() => {
    const t = window.__tidefall;
    t.look(t.st.list[t.st.home], 25, 0.96);
  });
  await p.waitForTimeout(1800);
  const info = await p.evaluate(() => {
    const t = window.__tidefall,
      c = document.querySelector('#view');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    return [t.st.seed, ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL), t.census()];
  });
  console.log(info);
  expect(info[0] === Number(process.env.ISLAND_SEED ?? seed), 'fixed island seed');
  await p.screenshot({ path: process.env.SHOT || 'island.png' });
}
