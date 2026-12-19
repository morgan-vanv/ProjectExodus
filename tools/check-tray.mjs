// Browser check: the build tray, its groups and letter keys, and the tool card. At the start only the first four tabs show;
// pointing at a tool shows its card, which goes when the pointer leaves; a tab's letter picks its first tool and again its
// next; Escape puts the tool down; once everything is researched all seven tabs show. (Until 19 Dec this check printed all
// this and asserted none of it.)
import { until } from './wait.mjs';
export default async function (p, expect) {
  const size = p.viewportSize();
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  const cats = () => p.evaluate(() => [...document.querySelectorAll('.catb')].map(b => b.textContent.replace(/[A-Z]$/, '')));
  const on = () => p.evaluate(() => (document.querySelector('.tool.on') || {}).dataset?.t);
  const card = () => p.evaluate(() => (document.getElementById('toolCard').hidden ? '' : document.getElementById('toolCard').innerText));
  const start = await cats();
  expect(
    ['Town', 'Food', 'Materials', 'Power'].every(c => start.includes(c)) && !start.includes('Industry'),
    `at the start the tray has its first four tabs (${start.join(' ')})`,
  );
  await p.hover('.catb[data-cat="Food"]'); // the tray is folded at rest: pointing at a tab opens it
  await p.hover('.tool[data-t="farm"]');
  await until(p, () => /Farm/.test(document.getElementById('toolCard').innerText) && !document.getElementById('toolCard').hidden);
  expect(/Farm/.test(await card()) && /river/.test(await card()), `pointing at the farm shows its card (${(await card()).slice(0, 80)})`);
  await p.mouse.move(size.width / 2, size.height / 3);
  await until(p, () => document.getElementById('toolCard').hidden);
  expect((await card()) === '', 'the card goes when the pointer leaves');
  await p.keyboard.press('t');
  await until(p, () => document.querySelector('.tool.on'));
  expect((await on()) === 'habitat', `T picks the habitat (${await on()})`);
  await p.keyboard.press('t');
  await until(p, () => (document.querySelector('.tool.on') || {}).dataset?.t !== 'habitat');
  const next = await on();
  expect(next && next !== 'habitat', `T again picks the next tool on the tab (${next})`);
  await p.keyboard.press('Escape');
  await until(p, () => !document.querySelector('.tool.on'));
  expect(!(await on()), 'Escape puts the tool down');
  await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    for (const k of Object.keys(st.res)) st.res[k] = 280;
    for (const id of Object.keys(S.TECH)) st.tech[id] = true;
  });
  await until(p, () => document.querySelectorAll('.catb').length >= 8);
  const all = await cats();
  expect(
    ['Town', 'Food', 'Materials', 'Power', 'Industry', 'Land', 'Nature'].every(c => all.includes(c)),
    `with everything researched all seven tabs show (${all.join(' ')})`,
  );
  const r = await p.evaluate(() => {
    const b = document.getElementById('tools').getBoundingClientRect();
    return { left: b.left, right: b.right, win: innerWidth };
  });
  expect(r.left >= 0 && r.right <= r.win, `the tray stays inside the window (${JSON.stringify(r)})`);
}
