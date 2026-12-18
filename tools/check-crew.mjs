// Browser check: a few sites without a crew wear a badge each; once five or more are without one, they fold into one
// alert that opens Colony, and the badges go (#106).
import { until, frames } from './wait.mjs';
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  const badges = () => p.evaluate(() => document.querySelectorAll('#badges .badge').length);
  const alert = () => p.evaluate(() => document.getElementById('alerts').textContent);
  await frames(p, 30);
  const b0 = await badges();
  // farms with their crew set to none: nobody works them
  const farms = n =>
    p.evaluate(n => {
      const { st, S } = window.__tidefall;
      for (const k of Object.keys(st.res)) st.res[k] = 140;
      st.res.food = 20; // room in the store: a full one idles its crews on purpose, and says so differently
      let done = 0;
      for (const t of st.list) {
        if (done >= n) break;
        if (!S.canPlace(st, 'farm', t).ok) continue;
        const b = S.place(st, 'farm', t) && t.b;
        if (b) {
          b.cap = 0;
          done++;
        }
      }
      return done;
    }, n);
  expect((await farms(2)) === 2, 'crew: two farms placed');
  await until(p, n => document.querySelectorAll('#badges .badge').length >= n, b0 + 2);
  const b2 = await badges();
  expect(b2 >= b0 + 2, `crew: two sites without a crew wear a badge each (${b0} to ${b2})`);
  expect(!/have no crew/.test(await alert()), 'crew: no colony alert for two');
  expect((await farms(4)) === 4, 'crew: four more farms placed');
  await until(p, () => /sites have no crew/.test(document.getElementById('alerts').textContent));
  await frames(p, 30);
  const b6 = await badges(),
    al = await alert();
  expect(/\d+ sites have no crew/.test(al), `crew: six sites without a crew make one alert (${al})`);
  expect(b6 < b2, `crew: and their badges fold away (${b2} to ${b6})`);
  await p.screenshot({ path: 'crew-fold.png' });
  // the alert is redrawn as its count moves, so it is pressed where it stands rather than waited on to hold still
  await p.dispatchEvent('#alerts [data-go="c"]', 'pointerdown');
  await until(p, () => !document.getElementById('colony').hidden);
  expect(await p.evaluate(() => !document.getElementById('colony').hidden), 'crew: the alert opens Colony');
}
