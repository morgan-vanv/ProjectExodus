// Browser check: the climate warnings, tide line and warming look from the ui-changes work.
import { frames, until } from './wait.mjs';
export default async function (p) {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    for (const k of Object.keys(st.res)) st.res[k] = 280;
    st.pop = 30;
    for (const t of st.list.filter(t => S.canPlace(st, 'habitat', t).ok && t.elev <= 2).slice(0, 3)) S.place(st, 'habitat', t);
    st.warm = 29.6;
  });
  await p.click('.spd[data-s="4"]');
  await until(p, () => (document.getElementById('climAlert') || {}).innerText); // past 30 degrees of warming, a warning
  await frames(p, 3);
  await p.screenshot({ path: 'climate-1.png' });
  const first = await p.evaluate(() => (document.getElementById('climAlert') || {}).innerText || '');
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
  await until(p, was => ((document.getElementById('climAlert') || {}).innerText || '') !== was, first);
  await frames(p, 3);
  await p.screenshot({ path: 'climate-2.png' });
  console.log('later alert:', await p.evaluate(() => (document.getElementById('climAlert') || {}).innerText || 'none'));
}
