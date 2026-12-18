// Browser check: the run tape. Building, choosing and clicking go on the tape; the run file carries it; the tape plays the
// run back to the same fingerprint; and dev mode's replay steps through it, jumps to a time and lets go again.
import fs from 'fs';
import { until } from './wait.mjs';
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  // a site built with the mouse, as a player builds it
  const spot = await p.evaluate(() => {
    const { st, S, screen, setTool } = window.__tidefall;
    const seen = t => {
        const [x, y] = screen(t);
        return x > 120 && x < innerWidth - 360 && y > 120 && y < innerHeight - 220;
      },
      ty = S.BUILD_ORDER.find(ty => st.list.some(t => S.canPlace(st, ty, t).ok && seen(t))),
      t = st.list.find(t => S.canPlace(st, ty, t).ok && seen(t));
    setTool(ty);
    const [x, y] = screen(t);
    return { ty, i: t.i, x, y };
  });
  await until(p, () => window.Tape.R.st === window.__tidefall.st);
  await p.mouse.click(spot.x, spot.y);
  await until(p, i => !!window.__tidefall.st.list[i].b, spot.i);
  expect(await p.evaluate(i => !!window.__tidefall.st.list[i].b, spot.i), `tape: a ${spot.ty} built with the mouse`);
  // play on a while, with research chosen and a few more sites, so the tape has steps and fingerprints to check
  await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    for (const id of Object.keys(S.TECH)) if (S.queueResearch(st, id)) break;
  });
  await p.keyboard.press('3');
  await until(p, () => window.__tidefall.st.t > 75, undefined, 30000);
  await p.click('#menuBtn');
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#fileSaveBtn')]);
  const file = await dl.path(),
    body = JSON.parse(fs.readFileSync(file, 'utf8')),
    T = body.tape;
  expect(T && T.tidefallTape === 1 && typeof T.start === 'string' && T.endHash, 'tape: the run file carries a tape');
  expect(T && T.calm === true && T.build && T.build.sha === body.build.sha, 'tape: it names its build, and that the island was calm');
  const names = T ? T.acts.map(a => a[1]) : [];
  expect(names.includes('place') && names.includes('queueResearch'), `tape: building and research are on it (${names.join(', ')})`);
  expect(T && T.acts.some(a => a[1] === 'place' && a[3] && a[3].t === spot.i), 'tape: the site is on it by its tile');
  expect(T && T.checks.length >= 1, `tape: a fingerprint each game minute (${T && T.checks.length})`);
  const trail = T ? T.ui.map(u => u[2]) : [];
  expect(
    trail.includes(`tile ${spot.i} with ${spot.ty}`) && trail.includes('#menuBtn') && trail.includes('key 3'),
    `tape: the trail has the tile, the menu and the key (${trail.slice(-8).join(' | ')})`,
  );
  expect(T && T.ui.every(u => typeof u[1] === 'number'), 'tape: each trail line has its clock time, for a transcript');
  expect(fs.statSync(file).size < 400000, `tape: the file stays small (${fs.statSync(file).size} bytes)`);
  // the whole tape, played back with nothing drawn, ends where the run was when the file was made
  const out = await p.evaluate(text => {
    const r = window.Tape.replay(window.__tidefall.S, JSON.parse(text));
    return { drift: r.drift, end: r.end };
  }, JSON.stringify(T));
  expect(out.drift === null && out.end === T.endHash, `tape: it plays back to the same run (${JSON.stringify(out)} vs ${T.endHash})`);

  // dev mode's replay
  await p.keyboard.press('Escape');
  await p.keyboard.type('uganda');
  await until(p, () => document.getElementById('devPanel').classList.contains('show'));
  const own = await p.evaluate(() => window.__tidefall.st.t);
  await p.setInputFiles('#repFile', file);
  await until(p, () => !document.getElementById('repBox').hidden);
  expect(
    await p.evaluate(() => !document.getElementById('repBox').hidden && window.Tape.R.lock),
    'tape: a run file plays back in dev mode',
  );
  await p.click('[data-dev="rnext"]');
  await until(p, () => /action [1-9]/.test(document.getElementById('repNote').textContent));
  const note1 = await p.evaluate(() => document.getElementById('repNote').textContent);
  expect(/action [1-9]\d* of \d+ \(last: \w+/.test(note1), `tape: Next action steps to a call (${note1})`);
  // while it plays, the player's own calls change nothing
  const locked = await p.evaluate(() => {
    const { st, S } = window.__tidefall,
      ty = S.BUILD_ORDER.find(ty => st.list.some(t => S.canPlace(st, ty, t).ok)),
      t = ty && st.list.find(t => S.canPlace(st, ty, t).ok);
    return t ? S.place(st, ty, t) === null && !t.b : true;
  });
  expect(locked, 'tape: building during a replay does nothing');
  await p.fill('#repAt', '1:00');
  await p.click('[data-dev="rgo"]');
  await until(p, () => window.__tidefall.st.t >= 60);
  const at = await p.evaluate(() => ({ t: window.__tidefall.st.t, note: document.getElementById('repNote').textContent }));
  expect(at.t >= 60 && at.t < 62, `tape: Go jumps to a game time (${JSON.stringify(at)})`);
  await p.screenshot({ path: 'tape-replay.png' });
  await p.click('[data-dev="rstop"]');
  await until(p, () => document.getElementById('repBox').hidden);
  const back = await p.evaluate(() => ({
    lock: window.Tape.R.lock,
    t: window.__tidefall.st.t,
    taped: window.Tape.R.st === window.__tidefall.st,
  }));
  expect(!back.lock && back.t >= own - 1, `tape: Stop goes back to the player's own run (${JSON.stringify(back)}, was ${own})`);
  await until(p, () => window.Tape.R.st === window.__tidefall.st);
  expect(await p.evaluate(() => window.Tape.R.st === window.__tidefall.st), 'tape: and its own tape carries on');
}
