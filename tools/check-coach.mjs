// Browser check: the first time research is possible, the research button pulses and a short note sits under it.
// Opening research puts it away for good; it never comes back, not even after a reload.
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.waitForTimeout(300);
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.waitForTimeout(600);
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
  await p.waitForTimeout(1200);
  expect(await shown(), 'the pulse and its note appear once research is possible');
  const place = await p.evaluate(() => {
    const b = document.getElementById('techBtn').getBoundingClientRect(),
      a = document.getElementById('coach').getBoundingClientRect();
    return {
      dx: Math.round(a.left - b.left),
      dy: Math.round(a.top - b.bottom),
      pulse: document.getElementById('techBtn').classList.contains('coached'),
    };
  });
  expect(Math.abs(place.dx) < 4 && place.dy >= 0 && place.dy < 30, `the note sits under the button (${JSON.stringify(place)})`);
  await p.screenshot({ path: 'coach-1.png' });
  await p.click('#coachGo');
  await p.waitForTimeout(400);
  expect(await p.evaluate(() => document.getElementById('techVeil').classList.contains('show')), 'its button opens research');
  await p.keyboard.press('Escape');
  await p.waitForTimeout(800);
  expect(!(await shown()), 'once research has been opened the note and pulse are gone');
  await p.reload();
  await p.waitForTimeout(2000);
  const begin = await p.$('#beginBtn');
  if (begin && (await begin.isVisible())) await begin.click();
  await p.waitForTimeout(1200);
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
