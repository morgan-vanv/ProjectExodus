// Runs every browser check, two at a time, and exits non-zero if any fails.   npm run check
import { spawn } from 'child_process';
import fs from 'fs';
const all = fs
    .readdirSync(new URL('.', import.meta.url))
    .filter(f => /^check-.*\.mjs$/.test(f))
    .sort(),
  todo = all.slice(),
  bad = [];
const one = f =>
  new Promise(done => {
    let out = '';
    const c = spawn('node', ['tools/shot.mjs', f], { timeout: 240000 });
    c.stdout.on('data', d => (out += d));
    c.stderr.on('data', d => (out += d));
    c.on('close', code => {
      console.log(`${code === 0 ? 'ok  ' : 'FAIL'} ${f}`);
      if (code !== 0) {
        bad.push(f);
        console.log(
          out
            .split('\n')
            .filter(l => /FAIL|Error/.test(l))
            .slice(0, 6)
            .map(l => '     ' + l.slice(0, 200))
            .join('\n'),
        );
      }
      done();
    });
  });
const lane = async () => {
  while (todo.length) await one(todo.shift());
};
await Promise.all([lane(), lane()]);
// headless Chrome drawing in software can time out when the machine is busy: give a failure one more go, alone
for (const f of bad.splice(0)) {
  console.log(`again, alone: ${f}`);
  await one(f);
}
console.log(bad.length ? `${bad.length} of ${all.length} checks failed` : `all ${all.length} checks passed`);
process.exit(bad.length ? 1 : 0);
