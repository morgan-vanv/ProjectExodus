// Browser check: the pacing gauge, the grouped controls, the ship tracker and interface scaling.
import { clock, frames, shows, until } from './wait.mjs';
export default async function (p, expect) {
  const size = p.viewportSize();
  const tag = process.env.TAG || `${size.width}`;
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    for (const k of Object.keys(st.res)) st.res[k] = 280;
    st.pop = 30;
    for (const ty of ['habitat', 'habitat', 'burner', 'kiln', 'smelter', 'camp']) {
      const t = st.list.filter(t => S.canPlace(st, ty, t).ok).sort((a, b) => a.elev - b.elev)[0];
      if (t) S.place(st, ty, t);
    }
    st.warm = 22;
  });
  await p.click('.spd[data-s="4"]');
  await clock(p, 4); // a few seconds of the colony's smoke, so the gauge has a rate to show
  await p.screenshot({ path: `gauge-${tag}-1.png` });
  const read = () =>
    p.evaluate(() => {
      const g = id => (document.getElementById(id) || {}).innerText || '';
      const r = document.getElementById('tide').getBoundingClientRect();
      return {
        ui: getComputedStyle(document.documentElement).getPropertyValue('--ui'),
        name: g('tideName'),
        rate: g('tideRate'),
        lead: g('tideLead'),
        chips: g('heatChips').replace(/\n/g, ' '),
        sea: g('seaState'),
        seaLead: g('seaLead'),
        lit: [...document.querySelectorAll('#warmN i')].filter(i => i.style.background).length,
        marks: document.querySelectorAll('#marks span').length,
        gaugeW: Math.round(r.width),
        gaugeH: Math.round(r.height),
        ship: !document.getElementById('ship').hidden,
        cls: document.getElementById('tide').className,
      };
    });
  const early = await read();
  console.log('early:', JSON.stringify(early));
  expect(early.name && early.rate && early.lit > 0, `the gauge names the trend and lights its notches (${JSON.stringify(early)})`);
  const chip = await p.$('#heatChips button');
  if (chip) {
    await p.hover('#tide');
    await chip.click();
    await frames(p, 3);
    await p.screenshot({ path: `gauge-${tag}-chip.png` });
  }
  await p.click('#menuBtn');
  expect(await until(p, () => !document.getElementById('menu').hidden), 'the menu opens');
  await p.screenshot({ path: `gauge-${tag}-menu.png` });
  await p.click('#sizeBtn');
  console.log(
    'size:',
    await p.evaluate(
      () => document.getElementById('sizeBtn').textContent + ' ui=' + getComputedStyle(document.documentElement).getPropertyValue('--ui'),
    ),
  );
  await p.click('#sizeBtn');
  await p.click('#sizeBtn');
  await p.click('#sizeBtn');
  await p.mouse.click(size.width / 2, size.height / 2);
  expect(await until(p, () => document.getElementById('menu').hidden), 'a click elsewhere shuts the menu');
  expect(
    (await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--ui').trim())) === '1',
    'four turns of the size button come back round to the first size',
  );
  await p.click('#pauseBtn');
  expect(await until(p, () => /\bon\b/.test(document.getElementById('pauseBtn').className)), 'the pause button shows it is on');
  await p.click('#pauseBtn');
  await p.evaluate(() => {
    const { st } = window.__tidefall;
    st.warm = 66;
    (st.done || st.tech || {}).rocketry = true;
  });
  await shows(p, '#tideName', /Runaway/);
  await frames(p, 3);
  await p.screenshot({ path: `gauge-${tag}-2.png` });
  const late = await read();
  console.log('late:', JSON.stringify(late));
  expect(
    /Runaway/.test(late.name) && late.lit > early.lit,
    `past tipping the gauge says runaway and lights more notches (${JSON.stringify(late)})`,
  );
}
