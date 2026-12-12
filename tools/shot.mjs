// Runs browser checks against dist/index.html in headless Chrome.
//   node tools/shot.mjs check-start.mjs     one check; exits non-zero if it fails
//   W and H set the window. FULL=1 draws every pixel (for a capture to look at). CHROME is the path of a Chrome to use
//   in place of the one installed on this machine.
// A check is a module whose default export takes (page, expect). It fails if expect() is given something false,
// if the page throws, or if the game stops drawing frames. tools/checks.mjs runs them all in one browser.
import fs from 'fs';
import { pathToFileURL } from 'url';
import { chromium } from 'playwright-core';
const three = fs.readFileSync(new URL('../node_modules/three/build/three.min.js', import.meta.url), 'utf8');

export const launch = () =>
  chromium.launch({
    ...(process.env.CHROME ? { executablePath: process.env.CHROME } : { channel: 'chrome' }),
    args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });

// One check on a fresh page with its own storage. Returns what failed, as a list of sentences.
export async function run(browser, script) {
  const context = await browser.newContext({ viewport: { width: +(process.env.W || 1440), height: +(process.env.H || 900) } }),
    page = await context.newPage();
  const errors = [],
    failed = [];
  const expect = (ok, what) => {
    if (!ok) failed.push(what);
    return !!ok;
  };
  // Chrome drawing in software is slow, and the game's clock follows the frames: the checks ask for a sketch
  if (!process.env.FULL) await page.addInitScript(() => (window.TIDEFALL_SKETCH = true));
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
    if (script) await (await import('./' + script)).default(page, expect);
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
