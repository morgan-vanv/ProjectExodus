// Browser check, on a phone held on its side: the panels fit the screen, two fingers zoom and move the island, one finger
// turns it, and a tool can be put down without a right button. A finger has no hover, so its first tap on a tile or a
// project shows the card a pointer would, and the second tap on the same one acts (#73).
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
  // The playtest menu grew beyond the bottom of a landscape phone at the two larger sizes.
  const clipped = await p.evaluate(() => {
    const menu = document.getElementById('menu'),
      button = document.getElementById('menuBtn'),
      size = document.getElementById('sizeBtn'),
      missed = [];
    button.click();
    for (let i = 0; i < 4; i++) {
      menu.scrollTop = menu.scrollHeight;
      const label = document.getElementById('buildTag').getBoundingClientRect();
      if (label.bottom > innerHeight || label.bottom > menu.getBoundingClientRect().bottom) missed.push(size.textContent);
      menu.scrollTop = 0;
      size.click();
    }
    button.click();
    return missed;
  });
  expect(!clipped.length, 'the bottom of the menu is reachable at every size: ' + clipped.join(', '));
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
  // First tap previews, second tap builds. A farm, on the open tile nearest the middle of the screen that is clear of the panels.
  await p.tap('#cancelTool').catch(() => {});
  await p.evaluate(() => window.__tidefall.setTool('farm'));
  const spot = await p.evaluate(() => {
    const T = window.__tidefall,
      free = el => !el || el === document.querySelector('canvas');
    let best = null;
    for (const t of T.st.list) {
      if (!T.S.canPlace(T.st, 'farm', t).ok) continue;
      const [x, y] = T.screen(t);
      if (x < 40 || y < 40 || x > innerWidth - 40 || y > innerHeight - 40 || !free(document.elementFromPoint(x, y))) continue;
      const d = Math.hypot(x - innerWidth / 2, y - innerHeight / 2);
      if (!best || d < best.d) best = { i: T.st.list.indexOf(t), x, y, d };
    }
    return best;
  });
  expect(!!spot, 'there is an open tile on the screen to farm');
  if (!spot) return;
  const tapAt = async (x, y) => {
    await touch('touchStart', [[x, y]]);
    await touch('touchEnd', []);
  };
  const farmed = () => p.evaluate(i => !!window.__tidefall.st.list[i].b, spot.i);
  await p.waitForTimeout(420); // apart from the last gesture, as above
  await tapAt(spot.x, spot.y);
  await until(p, () => getComputedStyle(document.getElementById('tip')).display !== 'none');
  const first = await p.evaluate(() => ({
    tip: getComputedStyle(document.getElementById('tip')).display !== 'none',
    text: document.getElementById('tip').innerText.replace(/\s+/g, ' ').slice(0, 80),
  }));
  expect(
    first.tip && /Farm/.test(first.text) && !(await farmed()),
    'the first tap on a tile shows its card and builds nothing: ' + first.text,
  );
  await p.waitForTimeout(420); // two taps this close would be a double tap
  await tapAt(spot.x, spot.y);
  await until(p, i => !!window.__tidefall.st.list[i].b, spot.i);
  expect(await farmed(), 'the second tap on the same tile builds there');
  // Research: the first tap on a project shows it beside the tree; the second takes it up.
  await p.evaluate(() => {
    const { st } = window.__tidefall;
    window.__tidefall.setTool(null);
    st.tech.cryo = false;
    st.research = null;
    st.queue.length = 0;
  });
  await p.keyboard.press('r');
  await until(p, () => document.querySelector('#techNodes .tnode[data-k="cryo"]'));
  await p.waitForTimeout(420);
  await p.tap('.tnode[data-k="cryo"]');
  await until(p, () => /Cryogenics/.test(document.getElementById('techDetail').innerText));
  const r1 = await p.evaluate(() => {
    const { st } = window.__tidefall;
    return { shown: /Cryogenics/.test(document.getElementById('techDetail').innerText), taken: !!st.research || st.queue.length > 0 };
  });
  expect(r1.shown && !r1.taken, 'the first tap on a project shows it and takes nothing up: ' + JSON.stringify(r1));
  await p.waitForTimeout(420);
  await p.tap('.tnode[data-k="cryo"]');
  await until(p, () => {
    const { st } = window.__tidefall;
    return (st.research && st.research.id === 'cryo') || st.queue.includes('cryo');
  });
  expect(
    await p.evaluate(() => {
      const { st } = window.__tidefall;
      return (st.research && st.research.id === 'cryo') || st.queue.includes('cryo');
    }),
    'the second tap on it takes it up',
  );
}
