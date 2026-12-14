// Browser check: the build tray. Six tabs; at rest it shows one row of the tab in use; pointing at a tab opens every row
// of it at once, each with its name, and it folds away again; a click holds it open and Escape lets it go; picking a tool
// makes its row the one shown at rest; with a tile picked out, what cannot go on it steps back.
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
      sea: document.querySelectorAll('.tsea').length,
      h: Math.round(document.getElementById('tools').getBoundingClientRect().height),
      top: Math.round(document.getElementById('tools').getBoundingClientRect().top),
    }));
  const rest = await see();
  expect(rest.tabs === 'Resources,Industry,Town,Logistics,Land,Ship', 'six tabs: ' + rest.tabs);
  expect(
    rest.on === 'Town' && !rest.rows && rest.tools.join() === 'habitat,pub,lab',
    'at rest the tray shows one row of the tab in use: ' + rest.tools.join(),
  );
  await p.hover('.catb[data-cat="Resources"]');
  await p.waitForTimeout(250);
  const open = await see();
  expect(
    open.rows === 'Food,Wood,Stone and ore,Fuel' && open.tools.length === 22,
    `pointing at a tab opens every row of it (${open.rows}; ${open.tools.length} things)`,
  );
  expect(open.sea === 2 && open.on === 'Town', 'the sea is marked off in the rows that have both, and the tab in use has not changed');
  expect(open.top > 0 && open.h < 340, `the opened tab fits above the bar (${open.h} tall, top at ${open.top})`);
  await p.click('.tool[data-t="sawmill"]');
  await p.mouse.move(700, 150);
  await p.waitForTimeout(600);
  const picked = await see();
  expect(
    !picked.rows && picked.on === 'Resources' && picked.tools.join() === 'camp,sawmill,plantation,grove',
    'a tool picked from an opened tab leaves its row showing at rest: ' + picked.tools.join(),
  );
  await p.keyboard.press('Escape');
  await p.click('.catb[data-cat="Land"]');
  await p.mouse.move(700, 150);
  await p.waitForTimeout(600);
  const pinned = await see();
  expect(pinned.rows === 'Ground,Water,Nature,Clean-up', 'a click holds a tab open after the pointer has left: ' + pinned.rows);
  await p.keyboard.press('Escape');
  await p.waitForTimeout(200);
  expect(!(await see()).rows, 'Escape lets it go');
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
  await p.hover('.catb[data-cat="Resources"]');
  await p.waitForTimeout(600);
  const fit = await p.evaluate(() =>
    Object.fromEntries([...document.querySelectorAll('.tool')].map(b => [b.dataset.t, !b.classList.contains('nofit')])),
  );
  expect(
    fit.farm && !fit.boat && !fit.reef && !fit.mine,
    'with a meadow picked out, a farm fits and a boat, a reef and a mine step back: ' + JSON.stringify(fit),
  );
  // the letters: a tab's letter opens it on its first thing, and again steps on through every row
  await p.keyboard.press('Escape');
  await p.mouse.move(700, 150);
  await p.keyboard.press('g');
  const first = await p.evaluate(() => (document.querySelector('.tool.on') || {}).dataset?.t);
  for (let i = 0; i < 10; i++) await p.keyboard.press('g');
  const later = await p.evaluate(() => (document.querySelector('.tool.on') || {}).dataset?.t);
  expect(first === 'wheel' && later === 'hole', `a tab's letter opens it and steps through all its rows (${first}, then ${later})`);
}
