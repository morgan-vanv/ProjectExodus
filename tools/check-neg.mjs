// Browser check: a stock that is going down glows red in the top bar, and stops when it holds again.
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.waitForTimeout(300);
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.waitForTimeout(600);
  const neg = () => p.evaluate(() => document.getElementById('st_timber').classList.contains('neg'));
  // timber falling fast: what the top bar reads is the colony's rate
  await p.evaluate(() => {
    const { st } = window.__tidefall;
    window.__keep = setInterval(() => (st.rates.timber = { made: 0, used: 0.5 }), 50);
  });
  // the colony works its rates out afresh every tick, so wait for a frame that reads ours
  await p.waitForFunction(() => document.getElementById('st_timber').classList.contains('neg'), null, { timeout: 6000 }).catch(() => {});
  expect(await neg(), 'a falling stock glows red');
  await p.screenshot({ path: 'neg-1.png', clip: { x: 300, y: 0, width: 840, height: 120 } });
  await p.evaluate(() => {
    const { st } = window.__tidefall;
    clearInterval(window.__keep);
    window.__keep = setInterval(() => (st.rates.timber = { made: 0.5, used: 0 }), 50);
  });
  await p.waitForFunction(() => !document.getElementById('st_timber').classList.contains('neg'), null, { timeout: 6000 }).catch(() => {});
  expect(!(await neg()), 'and stops once it is rising again');
  await p.evaluate(() => clearInterval(window.__keep));
}
