// Browser check: the first time research is possible, an arrow points at the research button with a short note.
// Opening research puts it away for good; it never comes back, not even after a reload.
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.waitForTimeout(300);
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.waitForTimeout(600);
  const shown = () => p.evaluate(() => !document.getElementById('coach').hidden && !document.getElementById('coachArrow').hidden);
  expect(!(await shown()), 'no arrow before anything can be researched');
  await p.evaluate(() => {
    const { st } = window.__tidefall;
    st.res.know = 120;
  });
  await p.waitForTimeout(1200);
  expect(await shown(), 'the arrow and its note appear once research is possible');
  const place = await p.evaluate(() => {
    const b = document.getElementById('techBtn').getBoundingClientRect(),
      a = document.getElementById('coachArrow').getBoundingClientRect();
    return { dx: Math.round(a.left + a.width / 2 - (b.left + b.width / 2)), dy: Math.round(a.top - b.bottom) };
  });
  expect(Math.abs(place.dx) < 4 && place.dy >= 0 && place.dy < 30, `the arrow sits under the button (${JSON.stringify(place)})`);
  await p.screenshot({ path: 'coach-1.png' });
  await p.click('#coachGo');
  await p.waitForTimeout(400);
  expect(await p.evaluate(() => document.getElementById('techVeil').classList.contains('show')), 'its button opens research');
  await p.keyboard.press('Escape');
  await p.waitForTimeout(800);
  expect(!(await shown()), 'once research has been opened the arrow is gone');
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
  expect(await shown(), 'dev: the research arrow can be shown again from the dev panel');
  await p.click('#coachX');
  await p.waitForTimeout(400);
  expect(!(await shown()), 'dev: and put away again');
}
