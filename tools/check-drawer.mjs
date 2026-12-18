// Browser check: the colony drawer opens below the colony button, never over it, at every interface size.
import { frames, until } from './wait.mjs';
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  const gap = () =>
    p.evaluate(() => {
      const a = document.getElementById('colonyBtn').getBoundingClientRect(),
        b = document.getElementById('colony').getBoundingClientRect();
      return Math.round(b.top - a.bottom);
    });
  await p.click('#colonyBtn');
  await until(p, () => !document.getElementById('colony').hidden);
  await frames(p, 2);
  const g0 = await gap();
  console.log('normal', g0);
  await p.screenshot({ path: 'drawer-1.png' });
  expect(g0 >= 0, `the drawer starts below the colony button (gap ${g0}px)`);
  // every interface size
  for (let k = 0; k < 3; k++) {
    await p.evaluate(() => document.getElementById('sizeBtn').click());
    await frames(p, 2);
    const open = await p.evaluate(() => !document.getElementById('colony').hidden);
    if (!open) await p.click('#colonyBtn');
    await until(p, () => !document.getElementById('colony').hidden);
    await frames(p, 2);
    const g = await gap(),
      size = await p.evaluate(() => document.getElementById('sizeBtn').textContent);
    console.log(size, g);
    expect(g >= 0, `${size}: the drawer starts below the colony button (gap ${g}px)`);
  }
  await p.screenshot({ path: 'drawer-2.png' });
}
