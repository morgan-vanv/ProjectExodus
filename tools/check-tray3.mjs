// Browser check: the build tray. Seven tabs of much the same size, each opened by its first letter; at rest it is only its
// tabs; pointing at a tab opens every row of it at once, and it folds away when the pointer leaves the tray; a tool picked
// from it stays in hand with its tab lit; with a tile picked out, what cannot go on it steps back.
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.waitForTimeout(300);
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    for (const k in S.TECH) st.tech[k] = true;
    for (const k in st.res) st.res[k] = 5000;
  });
  await p.waitForTimeout(700);
  const see = () =>
    p.evaluate(() => ({
      tabs: [...document.querySelectorAll('.catb')].map(b => b.dataset.cat).join(),
      on: (document.querySelector('.catb.on') || {}).dataset?.cat,
      rows: [...document.querySelectorAll('.tsec .tname')].map(x => x.textContent).join(),
      tools: [...document.querySelectorAll('.tool')].map(b => b.dataset.t),
      h: Math.round(document.getElementById('tools').getBoundingClientRect().height),
      top: Math.round(document.getElementById('tools').getBoundingClientRect().top),
    }));
  const rest = await see();
  expect(rest.tabs === 'Food,Materials,Industry,Power,Town,Land,Nature', 'seven tabs: ' + rest.tabs);
  expect(
    !rest.tools.length && !rest.rows && !rest.on,
    `at rest the tray is only its tabs (${rest.tools.length} tools showing, ${rest.h} tall)`,
  );
  const sizes = await p.evaluate(() => {
    const out = {};
    for (const b of document.querySelectorAll('.catb')) {
      window.__tidefall.showTool; // each tab's count, from the tray itself
      b.dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
      out[b.dataset.cat] = document.querySelectorAll('.tool').length;
    }
    return out;
  });
  const counts = Object.values(sizes);
  expect(Math.min(...counts) >= 6 && Math.max(...counts) <= 11, `no tab is tiny and none is huge (${JSON.stringify(sizes)})`);
  const keys = await p.evaluate(() =>
    [...document.querySelectorAll('.catb')].map(b => b.dataset.cat[0] + b.querySelector('kbd').textContent).join(),
  );
  expect(keys === 'FF,MM,II,PP,TT,LL,NN', `every tab's key is its first letter (${keys})`);
  await p.mouse.move(700, 150);
  await p.waitForTimeout(600);
  await p.hover('.catb[data-cat="Materials"]');
  await p.waitForTimeout(250);
  const open = await see();
  expect(
    open.rows === 'Wood,Stone and ore' && open.tools.length === 10,
    `pointing at a tab opens every row of it (${open.rows}; ${open.tools.length} things)`,
  );
  expect(open.top > 0 && open.h < 260, `the opened tab fits above the bar (${open.h} tall, top at ${open.top})`);
  await p.hover('.tool[data-t="quarry"]');
  await p.waitForTimeout(500);
  expect((await see()).tools.length === 10, 'it stays open while the pointer is anywhere in the tray');
  await p.click('.tool[data-t="sawmill"]');
  await p.mouse.move(700, 150);
  await p.waitForTimeout(700);
  const picked = await see();
  expect(
    !picked.tools.length && picked.on === 'Materials' && picked.h < rest.h + 4,
    `when the pointer leaves, the tray folds to its tabs and the map has the room; the tool stays in hand, its tab lit (${picked.on}, ${picked.h} tall)`,
  );
  expect(await p.evaluate(() => window.__tidefall.tray.tool === 'sawmill'), 'the sawmill is still in hand');
  await p.keyboard.press('Escape');
  await p.click('.catb[data-cat="Land"]');
  await p.waitForTimeout(250);
  expect((await see()).rows === 'Ground,Water', 'a click opens a tab as pointing does');
  await p.mouse.move(700, 150);
  await p.waitForTimeout(700);
  expect(!(await see()).tools.length, 'and it folds away the same when the pointer leaves');
  await p.keyboard.press('n');
  await p.waitForTimeout(200);
  expect(await p.evaluate(() => window.__tidefall.tray.tool === 'plant'), 'N takes the first thing in Nature in hand');
  await p.keyboard.press('Escape');
  // a tile picked out: what cannot go there steps back, in place
  const at = await p.evaluate(() => {
    const T = window.__tidefall,
      t = T.st.list.find(t => t.terrain === 'meadow' && !t.b && !t.river && !t.feat && !t.herd);
    T.look(t, 12, 0.7);
    return t.i;
  });
  await p.waitForTimeout(500);
  const xy = await p.evaluate(i => window.__tidefall.screen(window.__tidefall.st.list[i]), at);
  await p.mouse.click(xy[0], xy[1]);
  await p.hover('.catb[data-cat="Food"]');
  await p.waitForTimeout(600);
  const fit = await p.evaluate(() =>
    Object.fromEntries([...document.querySelectorAll('.tool')].map(b => [b.dataset.t, !b.classList.contains('nofit')])),
  );
  expect(
    fit.farm && !fit.pasture && !fit.boat,
    'with a meadow picked out, a farm fits and a pasture and a boat step back: ' + JSON.stringify(fit),
  );
  // the letters: a tab's letter takes its first thing in hand, and again steps on through every row
  await p.keyboard.press('Escape');
  await p.mouse.move(700, 150);
  await p.keyboard.press('t');
  const first = await p.evaluate(() => window.__tidefall.tray.tool);
  for (let i = 0; i < 7; i++) await p.keyboard.press('t');
  const later = await p.evaluate(() => window.__tidefall.tray.tool);
  expect(
    first === 'habitat' && later === 'hole',
    `a tab's letter takes its first thing in hand and steps through all its rows (${first}, then ${later})`,
  );
}
