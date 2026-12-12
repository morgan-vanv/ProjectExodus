// Runs every browser check in one headless Chrome, a few at a time, and exits non-zero if any fails.
//   npm run check                  all of them
//   npm run check -- tree card     only the checks whose names contain one of these words
//   LANES=3 npm run check          how many run side by side (default: one per processor core)
//   VERBOSE=1 npm run check        also print what each check reports as it goes
import fs from 'fs';
import os from 'os';
import { launch, run } from './shot.mjs';
const words = process.argv.slice(2),
  all = fs
    .readdirSync(new URL('.', import.meta.url))
    .filter(f => /^check-.*\.mjs$/.test(f) && (!words.length || words.some(w => f.includes(w))))
    .sort(),
  todo = all.slice(),
  bad = [],
  began = Date.now();
const say = console.log;
if (!process.env.VERBOSE) console.log = () => {}; // the checks narrate; that is for running one alone
const browser = await launch();
const one = async f => {
  const t = Date.now();
  let failed;
  try {
    failed = await Promise.race([run(browser, f), new Promise(r => setTimeout(() => r(['it did not finish in four minutes']), 240000))]);
  } catch (e) {
    failed = ['the check could not run: ' + e.message.split('\n')[0]];
  }
  say(`${failed.length ? 'FAIL' : 'ok  '} ${f.replace(/^check-|\.mjs$/g, '').padEnd(10)} ${((Date.now() - t) / 1000).toFixed(0)}s`);
  for (const l of failed.slice(0, 6)) say('     ' + l.slice(0, 200));
  return failed.length === 0;
};
const lane = async () => {
  while (todo.length) {
    const f = todo.shift();
    if (!(await one(f))) bad.push(f);
  }
};
await Promise.all(Array.from({ length: +(process.env.LANES || os.cpus().length) }, lane));
// a busy machine can make a check time out: a failure gets one more go, alone
for (const f of bad.splice(0)) {
  say(`again, alone: ${f}`);
  if (!(await one(f))) bad.push(f);
}
await browser.close();
say(
  `${bad.length ? `${bad.length} of ${all.length} checks failed` : `all ${all.length} checks passed`} in ${((Date.now() - began) / 1000).toFixed(0)}s`,
);
process.exit(bad.length ? 1 : 0);
