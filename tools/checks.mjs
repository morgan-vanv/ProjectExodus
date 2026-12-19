// Runs every browser check, a few at a time, and exits non-zero if any fails. Each lane has its own headless Chrome: Chrome
// draws in software through one graphics process per browser, so lanes sharing one browser took turns to draw.
//   npm run check                  all of them
//   npm run check -- tree card     only the checks whose names contain one of these words
//   npm run check:quick            the rules test and the eight checks of the quick tier: about a minute on four cores
//   LANES=3 npm run check          how many run side by side (default: one per processor core)
//   VERBOSE=1 npm run check        also print what each check reports as it goes
//   SHOTS=1 npm run check          also save the pictures the checks take, into shots/
import fs from 'fs';
import os from 'os';
import { launch, run } from './shot.mjs';
process.env.SKIP_SHOTS = '1'; // pictures only with SHOTS=1 (tools/shot.mjs)
// The quick tier: the checks that hold the parts of the game most often worked on, for running while working. The whole
// suite is for before a push.
const QUICK = ['budget', 'card', 'events', 'homes', 'most', 'tech', 'touch', 'tray'];
// The slow ones go first, so the last lane is not left running one long check alone.
const SLOW = ['events', 'dev', 'sound', 'hover', 'tape', 'walls'];
const args = process.argv.slice(2),
  quick = args.includes('--quick'),
  words = args.filter(a => !a.startsWith('--')),
  name = f => f.replace(/^check-|\.mjs$/g, ''),
  all = fs
    .readdirSync(new URL('.', import.meta.url))
    .filter(f => /^check-.*\.mjs$/.test(f) && (!words.length || words.some(w => f.includes(w))) && (!quick || QUICK.includes(name(f))))
    .sort((a, b) => SLOW.includes(name(b)) - SLOW.includes(name(a)) || a.localeCompare(b)),
  todo = all.slice(),
  bad = [],
  shaky = [], // failed side by side, passed alone: the run stays green, but these are named
  began = Date.now();
const say = console.log;
if (!process.env.VERBOSE) console.log = () => {}; // the checks narrate; that is for running one alone
const one = async (f, browser) => {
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
  const browser = await launch();
  while (todo.length) {
    const f = todo.shift();
    if (!(await one(f, browser))) bad.push(f);
  }
  await browser.close();
};
await Promise.all(Array.from({ length: +(process.env.LANES || os.cpus().length) }, lane));
// a busy machine can make a check time out: a failure gets one more go, alone
if (bad.length) {
  const browser = await launch();
  for (const f of bad.splice(0)) {
    say(`again, alone: ${f}`);
    if (!(await one(f, browser))) bad.push(f);
    else shaky.push(name(f));
  }
  await browser.close();
}
say(
  `${bad.length ? `${bad.length} of ${all.length} checks failed` : `all ${all.length} checks passed`} in ${((Date.now() - began) / 1000).toFixed(0)}s`,
);
// A check that passes only on its second go is shaky: say so where it is seen (an annotation on GitHub, and the run's summary)
if (shaky.length) {
  say(`passed only when run again alone: ${shaky.join(', ')}`);
  if (process.env.GITHUB_ACTIONS) {
    say(`::warning::passed only when run again alone: ${shaky.join(', ')}`);
    if (process.env.GITHUB_STEP_SUMMARY)
      fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, `Passed only when run again alone: ${shaky.join(', ')}\n`);
  }
}
process.exit(bad.length ? 1 : 0);
