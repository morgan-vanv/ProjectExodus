// Browser check: in a narrow window the build tray stays inside its own column: its tabs and search never run under
// the ship panel or off the screen.
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.waitForTimeout(300);
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    for (const id of Object.keys(S.TECH)) st.tech[id] = true;
  });
  await p.waitForTimeout(600);
  for (const w of [1440, 1200, 1100, 1040, 960, 860]) {
    await p.setViewportSize({ width: w, height: 760 });
    await p.waitForTimeout(500);
    const r = await p.evaluate(() => {
      const box = id => document.getElementById(id).getBoundingClientRect();
      const bar = box('tools'),
        ship = box('ship'),
        srch = document.querySelector('[data-search]').getBoundingClientRect(),
        cats = [...document.querySelectorAll('.catb')].map(b => b.getBoundingClientRect());
      const hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
      return {
        overShip: !document.getElementById('ship').hidden && (hit(bar, ship) || cats.some(c => hit(c, ship)) || hit(srch, ship)),
        outside: cats.some(c => c.right > innerWidth || c.left < 0) || srch.right > innerWidth,
        spill: cats.some(c => c.right > bar.right + 1 || c.left < bar.left - 1) || srch.right > bar.right + 1,
      };
    });
    console.log(w, JSON.stringify(r));
    expect(!r.overShip && !r.outside && !r.spill, `at ${w}px the tray stays in its column (${JSON.stringify(r)})`);
    if (w === 1040) await p.screenshot({ path: 'narrow-1040.png' });
  }
}
