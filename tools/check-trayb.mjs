// Browser check: tray B, on a desk. At rest one slim bar: Build, then the tools used last. Build (or B) opens a sheet with
// every building at once, the tabs as columns; a tool taken from it joins the bar and the sheet closes. A selected tile's
// card lists what would do best there, and Everything that fits opens the sheet on that tile. / searches by name.
import { frames, until } from './wait.mjs';
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    for (const k of ['carpentry', 'mining', 'masonry', 'charcoal', 'steam', 'smelting', 'boats', 'commons']) st.tech[k] = true;
    for (const k in st.res) st.res[k] = 5000;
  });
  await frames(p, 3);
  const see = () =>
    p.evaluate(() => ({
      bar: [...document.querySelectorAll('.hotbar .tool[data-t]')].map(b => b.dataset.t),
      tabs: document.querySelectorAll('.catb').length,
      sheet: !!document.querySelector('.sheet'),
      cols: [...document.querySelectorAll('.scol .sname')].map(x => x.textContent.replace(/.$/, '')).join(),
      h: Math.round(document.getElementById('tools').getBoundingClientRect().height),
    }));
  const rest = await see();
  expect(rest.bar.length === 8 && !rest.tabs && !rest.sheet, `at rest, one bar of eight tools and no tabs (${rest.bar.join(', ')})`);
  expect(rest.h < 90, `the bar is slim (${rest.h} tall)`);
  await p.screenshot({ path: 'trayb-rest.png' });
  await p.keyboard.press('b');
  await until(p, () => document.querySelector('.sheet'));
  const open = await see();
  expect(open.cols.startsWith('Food,Materials,Industry,Power,Town'), 'B opens the sheet, the tabs as columns: ' + open.cols);
  await p.hover('.sheet .tool[data-t="smelter"]');
  await frames(p, 2);
  const card = await p.evaluate(() => {
    const c = document.getElementById('toolCard').getBoundingClientRect(),
      s = document.querySelector('.sheet').getBoundingClientRect();
    return { shown: !document.getElementById('toolCard').hidden, bottom: c.bottom, top: s.top };
  });
  expect(
    card.shown && card.bottom <= card.top + 1,
    `pointing at one shows its card above the sheet, not over it (${JSON.stringify(card)})`,
  );
  await p.screenshot({ path: 'trayb-sheet.png' });
  await p.click('.sheet .tool[data-t="smelter"]');
  await until(p, () => !document.querySelector('.sheet'));
  const took = await see();
  expect(
    (await p.evaluate(() => window.__tidefall.tray.tool)) === 'smelter' && took.bar.includes('smelter') && took.bar.length === 8,
    'a tool taken from the sheet is in hand, the sheet closes and the tool joins the bar: ' + took.bar.join(', '),
  );
  await p.keyboard.press('Escape');
  // a tile: its card lists what would do best there
  const at = await p.evaluate(() => {
    const T = window.__tidefall,
      free = t => t.terrain === 'meadow' && !t.b && !t.feat && !t.herd && !t.river,
      t = T.st.list.find(t => free(t) && T.S.nearRiver(T.st, t)) || T.st.list.find(free);
    T.look(t, 12, 0.7);
    return t.i;
  });
  await frames(p, 2); // the camera takes its new aim on the next frame
  const xy = await p.evaluate(i => window.__tidefall.screen(window.__tidefall.st.list[i]), at);
  await p.mouse.click(xy[0], xy[1]);
  await until(p, () => document.querySelector('#insp .bhere'));
  const best = await p.evaluate(() =>
    [...document.querySelectorAll('#insp .bh')].map(b => b.dataset.t + ' ' + b.innerText.replace(/\s+/g, ' ')),
  );
  expect(best.length >= 2 && best.some(x => x.startsWith('farm ')), 'a meadow lists what would do best there: ' + best.join(' | '));
  await p.screenshot({ path: 'trayb-here.png' });
  await p.click('#insp [data-a="bhall"]');
  await until(p, () => document.querySelector('.sheet'));
  const fit = await p.evaluate(() => ({
    farm: !document.querySelector('.sheet .tool[data-t="farm"]').classList.contains('miss'),
    boat: !document.querySelector('.sheet .tool[data-t="boat"]').classList.contains('miss'),
  }));
  expect(fit.farm && !fit.boat, 'Everything that fits opens the sheet with what cannot go there stepped back: ' + JSON.stringify(fit));
  await p.click('#insp .bh, .sheet .tool[data-t="farm"]');
  expect((await p.evaluate(() => window.__tidefall.tray.tool)) === 'farm', 'and a click takes it in hand');
  await p.keyboard.press('Escape');
  // / searches every column; Enter takes the first found
  await p.mouse.move(700, 150);
  await p.keyboard.press('/');
  await until(p, () => document.activeElement && document.activeElement.id === 'traySearch');
  await p.keyboard.type('quar');
  await p.keyboard.press('Enter');
  await until(p, () => !document.querySelector('.sheet'));
  expect((await p.evaluate(() => window.__tidefall.tray.tool)) === 'quarry', '/ then a name and Enter takes it in hand');
  await p.keyboard.press('Escape');
  await p.keyboard.press('t');
  expect((await p.evaluate(() => window.__tidefall.tray.tool)) === 'habitat', "a tab's letter still takes its first thing");
}
