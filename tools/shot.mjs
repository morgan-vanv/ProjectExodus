// Runs one browser check against dist/index.html in headless Chrome and exits non-zero if it fails.
//   node tools/shot.mjs check-start.mjs        (W and H set the window; PLAYWRIGHT and CHROME override the paths below)
// A check is a module whose default export takes (page, expect). It fails if expect() is given something false,
// if the page throws, or if the game stops drawing frames.
import fs from 'fs';
const { chromium } = await import(process.env.PLAYWRIGHT || '/opt/npm-tools/node_modules/playwright/index.mjs');
const three = fs.readFileSync(new URL('../node_modules/three/build/three.min.js', import.meta.url), 'utf8');
const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome',
  args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
const page = await browser.newPage({ viewport: { width: +(process.env.W || 1440), height: +(process.env.H || 900) } });
const errors = [],
  failed = [];
const expect = (ok, what) => {
  if (!ok) {
    failed.push(what);
    console.log('FAIL ' + what);
  }
  return !!ok;
};
page.on('console', m => {
  if (m.type() === 'error' && !/net::ERR_/.test(m.text())) errors.push(m.text());
}); // blocked fonts are not the game's fault
page.on('pageerror', e => errors.push('PAGEERR ' + e.message));
await page.route('**/three.min.js', r => r.fulfill({ body: three, contentType: 'application/javascript' }));
await page.route('**fonts.g**', r => r.abort());
await page.goto('file://' + process.cwd() + '/dist/index.html');
await page.waitForTimeout(1500);
const script = process.argv[2];
try {
  if (script) await (await import('./' + script)).default(page, expect);
} catch (e) {
  expect(false, 'the check threw: ' + e.message.split('\n')[0]);
}
try {
  const a = await page.evaluate(() => window.__tidefall.frames);
  await page.waitForTimeout(1200);
  const b = await page.evaluate(() => window.__tidefall.frames);
  expect(b > a, `the game is still drawing frames (${a} then ${b})`);
} catch (e) {
  expect(false, 'the page is gone: ' + e.message.split('\n')[0]);
}
for (const e of errors.slice(0, 10)) expect(false, 'page error: ' + e);
console.log(failed.length ? `${script}: ${failed.length} failed` : `${script || 'page'}: ok`);
await browser.close();
process.exit(failed.length ? 1 : 0);
