// Browser check: crossing a threshold of warming puts its warning up top, with the threshold's own words, and the next one
// waits its turn behind it; a click lets it go. (Until 19 Dec this check asserted nothing, and its first warning never came:
// it waited for one at 29.6, under the tipping point at 30.)
import { until } from './wait.mjs';
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  const alert = () => p.evaluate(() => (document.getElementById('climAlert').hidden ? '' : document.getElementById('climAlert').innerText));
  await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    for (const k of Object.keys(st.res)) st.res[k] = 280;
    st.pop = 30;
    for (const t of st.list.filter(t => S.canPlace(st, 'habitat', t).ok && t.elev <= 2).slice(0, 3)) S.place(st, 'habitat', t);
    st.warm = 30.5;
  });
  await until(p, () => !document.getElementById('climAlert').hidden);
  const tip = await alert();
  expect(
    /tipping point/i.test(tip) && /warming itself/.test(tip),
    `past 30 the tipping point is announced in its own words (${tip.slice(0, 80)})`,
  );
  await p.evaluate(() => (window.__tidefall.st.warm = 61));
  await p.click('#climAlert');
  await until(p, () => /no return/i.test(document.getElementById('climAlert').innerText) && !document.getElementById('climAlert').hidden);
  const next = await alert();
  expect(/no return/i.test(next), `past 60, once the first is let go, No return follows (${next.slice(0, 80)})`);
}
