// Browser check: the first time research is possible, the research button pulses and a short note sits beside it, covering
// none of the panels under the button.
// Opening research puts it away for good; it never comes back, not even after a reload.
import { hud, until } from './wait.mjs';
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  const shown = () =>
    p.evaluate(() => !document.getElementById('coach').hidden && document.getElementById('techBtn').classList.contains('coached'));
  expect(!(await shown()), 'no note before anything can be researched');
  await p.evaluate(() => {
    // research is possible once there is a lab to do the work and a project whose goods can be paid
    const { st, S } = window.__tidefall;
    for (const k of Object.keys(st.res)) st.res[k] = Math.max(st.res[k], 200);
    S.place(
      st,
      'lab',
      st.list.find(t => S.canPlace(st, 'lab', t).ok),
    );
  });
  await until(p, () => !document.getElementById('coach').hidden && document.getElementById('techBtn').classList.contains('coached'));
  expect(await shown(), 'the pulse and the note appear once research is possible');
  const place = await p.evaluate(() => {
    const b = document.getElementById('techBtn').getBoundingClientRect(),
      a = document.getElementById('coach').getBoundingClientRect();
    const col = document.getElementById('lefttop').getBoundingClientRect();
    return {
      dx: Math.round(a.left - b.right),
      dy: Math.round(a.top - b.top),
      clear: a.left >= col.right,
      on: a.left >= 0 && a.right <= innerWidth,
    };
  });
  expect(
    place.on && place.clear && place.dx >= 0 && place.dx < 30 && Math.abs(place.dy) < 12,
    `the note sits beside the button, clear of the panels under it (${JSON.stringify(place)})`,
  );
  await p.click('#coachGo');
  await until(p, () => document.getElementById('techVeil').classList.contains('show'));
  expect(await p.evaluate(() => document.getElementById('techVeil').classList.contains('show')), 'its button opens research');
  await p.keyboard.press('Escape');
  await hud(p);
  expect(!(await shown()), 'once research has been opened the note is gone');
  await p.reload();
  await p.waitForFunction(() => window.__tidefall && window.__tidefall.frames > 2);
  const begin = await p.$('#beginBtn');
  if (begin && (await begin.isVisible())) await begin.click();
  await hud(p, 3); // it would be back by now
  expect(!(await shown()), 'and it does not come back after a reload');
  // dev mode can bring it back on demand
  await p.keyboard.type('uganda');
  await p.waitForTimeout(300);
  await p.click('[data-dev="coach"]');
  await p.waitForTimeout(600);
  expect(await shown(), 'dev: the research note can be shown again from the dev panel');
  await p.click('#coachX');
  await p.waitForTimeout(400);
  expect(!(await shown()), 'dev: and put away again');
}
