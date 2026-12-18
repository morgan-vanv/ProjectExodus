// CHROME=/usr/bin/chromium node tools/verify-frame-readback.mjs
// Repeat with NATIVE_GL=1 to probe driver-dependent WebGL canvas readback.
// CAPTURE_SYNC=flush or finish and CAPTURE_AA=0 isolate submission and
// multisampling issues. These switches apply only inside the test page.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { launch } from './shot.mjs';

const sync = process.env.CAPTURE_SYNC || 'none';
assert(['none', 'flush', 'finish'].includes(sync), 'CAPTURE_SYNC must be none, flush or finish');
const browser = await launch();
try {
  let html = readFileSync(process.env.PREVIEW || 'preview.html', 'utf8').replace(
    'window.__tidefall = {',
    'window.__tidefall = { hold() { speed = 0; camGo = null; }, gl: renderer.getContext(), topY,',
  );
  if (process.env.CAPTURE_AA === '0') html = html.replace('antialias: true, alpha: true', 'antialias: false, alpha: true');
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', r => (r.request().isNavigationRequest() ? r.fulfill({ contentType: 'text/html', body: html }) : r.abort()));
  await page.addInitScript(() => {
    window.TIDEFALL_SEED = 3645;
    window.TIDEFALL_CALM = true;
    let now = 0;
    const queue = [];
    performance.now = () => now;
    window.requestAnimationFrame = cb => queue.push(cb);
    window.step = dt => {
      now += dt;
      queue.splice(0).forEach(cb => cb(now));
    };
  });
  await page.goto('https://fixture.invalid/preview.html');
  const info = await page.evaluate(() => {
    document.getElementById('beginBtn').click();
    document.querySelector('#mapCards [data-m="island"]').click();
    document.getElementById('mapGo').click();
    const T = window.__tidefall;
    T.settle();
    T.hold();
    const t = T.st.list.find(t => t.feat === 'herd');
    T.cam.target.set(t.x, T.topY(t), t.z);
    T.cam.dist = 6;
    for (let i = 0; i < 10; i++) window.step(100);
    window.step(0);
    const gl = T.gl,
      ext = gl.getExtension('WEBGL_debug_renderer_info');
    return {
      gpu: ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : 'unknown',
      aa: gl.getContextAttributes().antialias,
      frames: T.frames,
    };
  });
  if (process.env.CAPTURE_AA === '0') assert.equal(info.aa, false);
  // Separate browser tasks exercise the actual capture sequence. Simulation,
  // camera and animation clocks are frozen while frames keep rendering.
  const frames = 24;
  for (let i = 0; i < frames; i++) {
    await page.evaluate(sync => {
      window.step(0);
      if (sync !== 'none') window.__tidefall.gl[sync]();
      (window.shots ??= []).push(document.getElementById('view').toDataURL('image/png'));
    }, sync);
  }
  const result = await page.evaluate(async () => {
    const c = document.createElement('canvas');
    const ctx = c.getContext('2d', { willReadFrequently: true });
    let first,
      worst = 0;
    for (const src of window.shots) {
      const image = new Image();
      image.src = src;
      await image.decode();
      c.width = image.width;
      c.height = image.height;
      ctx.drawImage(image, 0, 0);
      const pixels = ctx.getImageData(0, 0, c.width, c.height).data;
      first ??= pixels;
      let changed = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        for (let k = i; k < i + 4; k++) {
          if (Math.abs(pixels[k] - first[k]) < 32) continue;
          changed++;
          break;
        }
      }
      worst = Math.max(worst, changed);
    }
    let lit = 0;
    for (let i = 0; i < first.length; i += 4) if (first[i + 1] > 80 && first[i + 3] > 128) lit++;
    return { frames: window.__tidefall.frames, worst, pixels: c.width * c.height, lit };
  });
  console.log(info.gpu, { antialias: info.aa, sync, frames, worst: result.worst, pixels: result.pixels });
  assert.deepEqual(errors, []);
  assert.equal(result.frames - info.frames, frames);
  assert(result.lit > result.pixels * 0.05, 'blank or unusually dark canvas');
  // Ignore isolated edge pixels. Missing geometry affects entire regions.
  assert(result.worst < result.pixels * 0.005, 'large changes between identical WebGL canvas captures');
} finally {
  await browser.close();
}
