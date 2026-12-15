// Browser check: warming, the sea and research are three buttons of one size down the left; warming and the sea open
// the old panels; the ship is bottom right; a change since a button was opened puts a dot on it.
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.waitForTimeout(300);
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.waitForTimeout(800);
  const R = id => p.evaluate(id => document.getElementById(id).getBoundingClientRect().toJSON(), id);
  const warm = await R('warmBtn'),
    sea = await R('seaBtn'),
    tech = await R('techBtn'),
    ship = await R('ship'),
    vw = p.viewportSize();
  expect(
    [sea, tech].every(
      r => Math.abs(r.width - warm.width) < 1 && Math.abs(r.height - warm.height) < 1 && Math.abs(r.left - warm.left) < 1,
    ) &&
      warm.bottom <= sea.top &&
      sea.bottom <= tech.top,
    `warming, the sea and research are one column of buttons the same size (${JSON.stringify({ warm, sea, tech })})`,
  );
  expect(ship.right > vw.width - 40 && ship.bottom > vw.height - 60, `the ship panel is bottom right (${JSON.stringify(ship)})`);
  const hidden = id => p.evaluate(id => document.getElementById(id).hidden, id);
  expect((await hidden('tide')) && (await hidden('seaPop')), 'both popovers start closed');
  expect(!(await p.evaluate(() => !document.querySelector('#warmBtn .dot').hidden)), 'no dot at the start of a run');
  await p.screenshot({ path: 'clim-1.png' });
  await p.click('#warmBtn');
  await p.waitForTimeout(200);
  expect(!(await hidden('tide')) && (await hidden('seaPop')), 'Warming opens the world panel');
  await p.screenshot({ path: 'clim-2.png' });
  await p.click('#seaBtn');
  await p.waitForTimeout(200);
  expect((await hidden('tide')) && !(await hidden('seaPop')), 'the sea button opens the sea panel, and closes the other');
  await p.mouse.click(vw.width / 2, vw.height / 2);
  await p.waitForTimeout(200);
  expect((await hidden('tide')) && (await hidden('seaPop')), 'a click elsewhere closes it');
  // warming jumps: the warming button gets its dot, and opening it clears it
  await p.evaluate(() => {
    const { st } = window.__tidefall;
    st.warm = 45;
    st.warmRate = 3;
  });
  await p.waitForTimeout(1500);
  const dot = () => p.evaluate(() => !document.querySelector('#warmBtn .dot').hidden);
  const cls = await p.evaluate(() => document.getElementById('warmBtn').className);
  expect(await dot(), `a change puts a dot on the warming button (${cls})`);
  expect(/\bs2\b/.test(cls), `and it shows the world is past tipping (${cls})`);
  await p.screenshot({ path: 'clim-3.png' });
  await p.click('#warmBtn');
  await p.waitForTimeout(200);
  expect(!(await dot()), 'opening it clears the dot');
}
