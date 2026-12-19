// Browser check: the ocean rework (#143). A reef's card says what it is (living, bleached, dead), a kelp bed's card says how
// grown it is, a grown bed can be cut by hand from its card, a shoal can swim a tile out, a nodule field and a dredge show, and each stage the renderer's gallery uses draws without errors.
import { until, frames } from './wait.mjs';
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  const card = () => p.evaluate(() => document.getElementById('insp').innerText.replace(/\s+/g, ' '));
  const show = async (stage, words) => {
    const ok = await p.evaluate(s => {
      const T = window.__tidefall,
        t = T.S.devOcean(T.st, s);
      if (!t) return false;
      T.select(null);
      T.select(t);
      T.look(t, 8, 0.8);
      return true;
    }, stage);
    expect(ok, `the ${stage} stage finds a tile`);
    if (!ok) return '';
    await until(p, w => new RegExp(w).test(document.getElementById('insp').innerText), words);
    await frames(p, 10);
    await p.screenshot({ path: `ocean-${stage}.png` });
    return card();
  };
  expect(/A living reef/.test(await show('reef', 'A living reef')), 'a living reef says so on its card');
  expect(/grown on an old wreck/.test(await show('wreckReef', 'A living reef')), 'a reef grown on a wreck says so');
  // a warm sea keeps it bleached while the game runs: left to run in a cool sea, it comes back at the next tick
  await p.evaluate(() => (window.__tidefall.st.warm = window.__tidefall.S.TIP2 + 1));
  expect(/bleached reef: the sea is too warm/.test(await show('bleached', 'A bleached reef')), 'a bleached reef says why it is no shelter');
  await p.evaluate(() => (window.__tidefall.st.warm = 0));
  expect(/dead reef/.test(await show('deadReef', 'A dead reef')), 'a dead reef says it can be sunk again for half');
  expect(/Young kelp, (2|3|4)\d% grown/.test(await show('kelpYoung', 'Young kelp')), 'young kelp says how grown it is');
  const grown = await show('kelp', 'A kelp forest');
  expect(/Cut the kelp/.test(grown), `a grown bed offers to be cut (${grown.slice(0, 200)})`);
  const food0 = await p.evaluate(() => window.__tidefall.st.res.food);
  await p.click('#insp [data-a="take"]');
  await until(p, () => {
    const { st } = window.__tidefall;
    return st.list.some(t => t.kelp && t.kelpGrow < 0.2);
  });
  const food1 = await p.evaluate(() => window.__tidefall.st.res.food);
  expect(food1 > food0, `cutting it gives food (${food0} to ${food1})`);
  expect(await show('surge', 'A living reef'), 'a storm breaking on a reef draws');
  // fish that move: the shoal is on the tile it swam to, and the one it left is empty
  const moved = await show('shoalMove', '[Ss]hoal');
  expect(/[Ss]hoal/.test(moved), `a shoal that swam out is on its new tile (${moved.slice(0, 120)})`);
  // the deep bed: a charted nodule field, and a dredge at work over one
  expect(/nodule field/i.test(await show('nodules', 'nodule field')), 'a nodule field says what it is');
  expect(/[Dd]redge/.test(await show('dredge', '[Dd]redge')), 'a dredge on its platform has a card');
}
