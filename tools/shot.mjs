// Runs browser checks against dist/index.html in headless Chrome.
//   node tools/shot.mjs check-start.mjs     one check; exits non-zero if it fails
//   W and H set the window; TOUCH=1 makes it a phone. FULL=1 draws every pixel (for a capture to look at). CHROME is the path of a Chrome to use
//   in place of the one installed on this machine.
// A check is a module whose default export takes (page, expect). It fails if expect() is given something false,
// if the page throws, or if the game stops drawing frames. tools/checks.mjs runs them all in one browser.
import fs from 'fs';
import path from 'path';
import { pathToFileURL } from 'url';
import { chromium } from 'playwright-core';
const three = fs.readFileSync(new URL('../node_modules/three/build/three.min.js', import.meta.url), 'utf8');

export const launch = () =>
  chromium.launch({
    ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }),
    args: process.env.NATIVE_GL
      ? ['--use-gl=angle', '--use-angle=gl', '--ignore-gpu-blocklist']
      : ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });

// Every picture a check or a scene takes lands in shots/ at the top of the repo (ignored by git), not loose in the root.
// Kept here, in the one place every page is made, so a check just names its picture: p.screenshot({ path: 'tree-1.png' }).
export const SHOTS = path.join(process.cwd(), 'shots');

// One check on a fresh page with its own storage. Returns what failed, as a list of sentences. `given` is a module already
// loaded (a scene from tools/scenes.mjs); then `script` is only its name, for the island seed.
export async function run(browser, script, given) {
  // A phone is a finger for a pointer and a small dense screen: TOUCH=1 asks for one, and so does a check that exports `phone`
  const mod = given || (script ? await import('./' + script) : null),
    phone = process.env.TOUCH || (mod && mod.phone);
  const context = await browser.newContext({
      viewport:
        phone && !process.env.W ? { width: 915, height: 380 } : { width: +(process.env.W || 1440), height: +(process.env.H || 900) },
      ...(phone ? { hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : {}),
    }),
    page = await context.newPage();
  const snap = page.screenshot.bind(page);
  page.screenshot = (o = {}) => {
    // In a whole run (tools/checks.mjs) nobody looks at the pictures, and drawing one in software is not free: a picture saved
    // to a file is skipped unless SHOTS=1. A check that reads the pixels it gets back (no path) still gets them.
    if (o.path && process.env.SKIP_SHOTS && !process.env.SHOTS) return Promise.resolve(Buffer.alloc(0));
    fs.mkdirSync(SHOTS, { recursive: true });
    return snap(o.path && !path.isAbsolute(o.path) ? { ...o, path: path.join(SHOTS, o.path) } : o);
  };
  // Every check plays the same island each time it runs: its own, from its name, unless it or the caller names one. A
  // check that failed on a Tuesday can then be run again on a Tuesday's island.
  const named = [...(script || 'page')].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 99991, 7),
    seed = process.env.ISLAND_SEED ?? mod?.seed ?? named;
  // And nothing happens on it that the check did not ask for: no weather, ships or strikes of the game's own choosing,
  // which would open a card over a button or move the camera mid-check. A check brings events on itself (S.startEvent,
  // S.devEvent); one that wants the game's own asks for them with `export const weather = true`.
  if (!(mod && mod.weather)) await page.addInitScript(() => (window.TIDEFALL_CALM = true));
  if (seed !== undefined)
    await page.addInitScript(n => {
      window.TIDEFALL_SEED = n;
    }, Number(seed));
  const errors = [],
    failed = [];
  const expect = (ok, what) => {
    if (!ok) failed.push(what);
    return !!ok;
  };
  // Chrome drawing in software is slow, and the game's clock follows the frames: the checks ask for a sketch
  if (process.env.FULL !== '1') await page.addInitScript(() => (window.TIDEFALL_SKETCH = true));
  page.on('console', m => {
    if (m.type() === 'error' && !/net::ERR_/.test(m.text())) errors.push(m.text()); // blocked fonts are not the game's fault
  });
  page.on('pageerror', e => errors.push('PAGEERR ' + e.message));
  await page.route('**/three.min.js', r => r.fulfill({ body: three, contentType: 'application/javascript' }));
  await page.route('**fonts.g**', r => r.abort());
  const frames = () => page.evaluate(() => window.__tidefall.frames);
  try {
    await page.goto('file://' + process.cwd() + '/dist/index.html');
    await page.waitForFunction(() => window.__tidefall && window.__tidefall.frames > 2);
    if (mod) await mod.default(page, expect);
  } catch (e) {
    expect(false, 'the check threw: ' + e.message.split('\n')[0]);
  }
  try {
    const a = await frames();
    await page.waitForFunction(n => window.__tidefall.frames > n, a, { timeout: 5000 }).catch(() => {});
    const b = await frames();
    expect(b > a, `the game is still drawing frames (${a} then ${b})`);
  } catch (e) {
    expect(false, 'the page is gone: ' + e.message.split('\n')[0]);
  }
  for (const e of errors.slice(0, 10)) expect(false, 'page error: ' + e);
  await context.close().catch(() => {});
  return failed;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const script = process.argv[2],
    browser = await launch(),
    failed = await run(browser, script);
  for (const f of failed) console.log('FAIL ' + f);
  console.log(failed.length ? `${script}: ${failed.length} failed` : `${script || 'page'}: ok`);
  await browser.close();
  process.exit(failed.length ? 1 : 0);
}
