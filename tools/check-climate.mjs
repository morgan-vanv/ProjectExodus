// Browser check: the climate warnings, tide line and warming look from the ui-changes work.
export default async function (p) {
  await p.click('#beginBtn');
  await p.waitForTimeout(300);
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.waitForTimeout(500);
  await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    for (const k of Object.keys(st.res)) st.res[k] = 280;
    st.pop = 30;
    for (const t of st.list.filter(t => S.canPlace(st, 'habitat', t).ok && t.elev <= 2).slice(0, 3)) S.place(st, 'habitat', t);
    st.warm = 29.6;
  });
  await p.click('.spd[data-s="4"]');
  await p.waitForTimeout(5000);
  await p.screenshot({ path: 'climate-1.png' });
  console.log(
    'alert:',
    await p.evaluate(() => (document.getElementById('climAlert') || {}).innerText || 'none'),
    '| why:',
    await p.evaluate(() => (document.getElementById('heatWhy') || {}).textContent || 'none'),
  );
  await p.evaluate(() => {
    const { st } = window.__tidefall;
    st.warm = 66;
  });
  await p.waitForTimeout(6000);
  await p.screenshot({ path: 'climate-2.png' });
  console.log('later alert:', await p.evaluate(() => (document.getElementById('climAlert') || {}).innerText || 'none'));
}
