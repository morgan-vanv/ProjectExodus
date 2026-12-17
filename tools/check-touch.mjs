// Browser check, on a phone held on its side: the panels fit the screen, two fingers zoom and move the island, one finger
// turns it, and a tool can be put down without a right button.
export const phone = true;
import { hud, until } from './wait.mjs';
export default async function (p, expect) {
  await p.tap('#beginBtn');
  await p.tap('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  const fits = await p.evaluate(() =>
    ['warmBtn', 'seaBtn', 'ship', 'stores', 'ctl', 'bar'].filter(id => {
      const r = document.getElementById(id).getBoundingClientRect();
      return r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight;
    }),
  );
  expect(!fits.length, 'every panel is on the screen: ' + fits.join(', '));
  expect(
    await p.evaluate(() => document.body.classList.contains('phone') && document.getElementById('tide').hidden),
    'a phone is known for one, and the world panel starts closed',
  );
  const cdp = await p.context().newCDPSession(p),
    touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], i) => ({ x, y, id: i })) }),
    cam = () =>
      p.evaluate(() => {
        const c = window.__tidefall.cam;
        return { d: c.dist, x: c.target.x, z: c.target.z, th: c.theta };
      });
  const a = await cam();
  await touch('touchStart', [
    [400, 190],
    [500, 190],
  ]);
  for (let i = 1; i <= 8; i++)
    await touch('touchMove', [
      [400 - i * 10, 190],
      [500 + i * 10, 190],
    ]);
  await touch('touchEnd', []);
  const b = await cam();
  expect(b.d < a.d - 5 && b.th === a.th, `spreading two fingers zooms in and does not turn (${a.d} to ${b.d})`);
  await touch('touchStart', [
    [400, 190],
    [500, 190],
  ]);
  for (let i = 1; i <= 8; i++)
    await touch('touchMove', [
      [400 + i * 8, 190 + i * 5],
      [500 + i * 8, 190 + i * 5],
    ]);
  await touch('touchEnd', []);
  const c = await cam();
  expect(
    Math.hypot(c.x - b.x, c.z - b.z) > 0.5 && Math.abs(c.d - b.d) < 0.01 && c.th === b.th,
    'dragging two fingers moves the island and does nothing else',
  );
  await touch('touchStart', [[450, 190]]);
  for (let i = 1; i <= 8; i++) await touch('touchMove', [[450 + i * 10, 190]]);
  await touch('touchEnd', []);
  const d = await cam();
  expect(d.th !== c.th && Math.hypot(d.x - c.x, d.z - c.z) < 0.01, 'one finger turns the island and does not move it');
  // Chromium can swallow the first tap as a fling stop immediately after a fast swipe.
  // Separate the gestures so the tap reaches the button as a click.
  await p.waitForTimeout(420);
  await p.tap('.catb[data-cat="Town"]');
  await p.tap('.tool[data-t="habitat"]');
  await until(p, () => getComputedStyle(document.getElementById('cancelTool')).display !== 'none');
  expect(
    await p.evaluate(() => getComputedStyle(document.getElementById('cancelTool')).display !== 'none'),
    'with a tool in hand there is a button to put it down',
  );
  await p.tap('#cancelTool');
  expect(await p.evaluate(() => !document.querySelector('.tool.on')), 'and it puts the tool down');
  // the tray on a phone: a tab's rows are a strip of names, one row shown at a time
  await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    for (const k in S.TECH) st.tech[k] = true;
  });
  await hud(p);
  await p.tap('.catb[data-cat="Industry"]');
  await until(p, () => document.querySelectorAll('.trowb').length >= 3);
  const strip = () =>
    p.evaluate(() => {
      const r = document.getElementById('tools').getBoundingClientRect();
      return {
        names: [...document.querySelectorAll('.trowb')].map(b => b.textContent + (b.classList.contains('on') ? '*' : '')).join(),
        tools: [...document.querySelectorAll('.tool')].map(b => b.dataset.t).join(),
        fold: !!document.querySelector('.tfold'),
        fits: r.top >= 0 && r.left >= 0 && r.right <= innerWidth,
      };
    });
  const s1 = await strip();
  expect(
    s1.names === 'Fuel*,Works,Ship' && !s1.fold && s1.fits,
    'on a phone a tab shows its rows as a strip of names: ' + JSON.stringify(s1),
  );
  await p.tap('.trowb[data-row="1"]');
  await until(p, () =>
    [...document.querySelectorAll('.tool')]
      .map(b => b.dataset.t)
      .join()
      .startsWith('smelter,arc'),
  );
  const s2 = await strip();
  expect(s2.tools.startsWith('smelter,arc') && s2.fits, 'tapping a name shows that row: ' + s2.tools);
}
