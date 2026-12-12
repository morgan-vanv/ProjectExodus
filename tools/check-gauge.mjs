// Browser check: the pacing gauge, the grouped controls, the ship tracker and interface scaling.
export default async function (p) {
  const size = p.viewportSize();
  const tag = process.env.TAG || `${size.width}`;
  await p.click('#beginBtn');
  await p.waitForTimeout(300);
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.waitForTimeout(500);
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
  await p.waitForTimeout(4000);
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
  console.log('early:', JSON.stringify(await read()));
  const chip = await p.$('#heatChips button');
  if (chip) {
    await p.hover('#tide');
    await chip.click();
    await p.waitForTimeout(400);
    await p.screenshot({ path: `gauge-${tag}-chip.png` });
  }
  await p.click('#menuBtn');
  await p.waitForTimeout(200);
  await p.screenshot({ path: `gauge-${tag}-menu.png` });
  console.log('menu open:', await p.evaluate(() => !document.getElementById('menu').hidden));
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
  console.log('menu shut:', await p.evaluate(() => document.getElementById('menu').hidden));
  await p.click('#pauseBtn');
  await p.waitForTimeout(200);
  console.log('paused:', await p.evaluate(() => document.getElementById('pauseBtn').className));
  await p.click('#pauseBtn');
  await p.evaluate(() => {
    const { st } = window.__tidefall;
    st.warm = 66;
    (st.done || st.tech || {}).rocketry = true;
  });
  await p.waitForTimeout(5000);
  await p.screenshot({ path: `gauge-${tag}-2.png` });
  console.log('late:', JSON.stringify(await read()));
}
