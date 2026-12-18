// Browser check: the build tray. Seven tabs of much the same size, each opened by a click or its first letter, never by
// pointing. It is open all the time on the tab in use, every row at once. A tool in hand keeps its button lit and its tab
// gold while another tab is open, and its card sits over its button (#105). With a tile picked out, what cannot go on it
// steps back, and Here lists what fits it from every tab. / searches every tab by name.
import { frames, hud, until } from './wait.mjs';
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    for (const k in S.TECH) st.tech[k] = true;
    for (const k in st.res) st.res[k] = 5000;
  });
  await hud(p, 1); // Wait for the tray to reflect the unlocked technologies.
  const see = () =>
    p.evaluate(() => ({
      tabs: [...document.querySelectorAll('.catb[data-cat]')].map(b => b.dataset.cat).join(),
      on: [...document.querySelectorAll('.catb.on')].map(b => b.dataset.cat || b.textContent).join(),
      held: [...document.querySelectorAll('.catb.held')].map(b => b.dataset.cat).join(),
      rows: [...document.querySelectorAll('.tsec .tname')].map(x => x.textContent).join(),
      tools: [...document.querySelectorAll('.tool')].map(b => b.dataset.t),
      h: Math.round(document.getElementById('tools').getBoundingClientRect().height),
      top: Math.round(document.getElementById('tools').getBoundingClientRect().top),
    }));
  const rest = await see();
  expect(rest.tabs === 'Food,Materials,Industry,Power,Town,Land,Nature', 'seven tabs: ' + rest.tabs);
  expect(
    rest.tabs.split(',').includes(rest.on) && rest.tools.length >= 6,
    `at rest the tray is open on a tab (${rest.on}, ${rest.tools.length} things)`,
  );
  const sizes = {};
  for (const c of rest.tabs.split(',')) {
    await p.click(`.catb[data-cat="${c}"]`);
    sizes[c] = (await see()).tools.length;
  }
  const counts = Object.values(sizes);
  expect(Math.min(...counts) >= 6 && Math.max(...counts) <= 11, `no tab is tiny and none is huge (${JSON.stringify(sizes)})`);
  const keys = await p.evaluate(() =>
    [...document.querySelectorAll('.catb[data-cat]')].map(b => b.dataset.cat[0] + b.querySelector('kbd').textContent).join(),
  );
  expect(keys === 'FF,MM,II,PP,TT,LL,NN', `every tab's key is its first letter (${keys})`);
  // pointing changes nothing: the way from a tab up to its buildings can cross the other tabs
  await p.click('.catb[data-cat="Materials"]');
  const open = await see();
  expect(
    open.rows === 'Wood,Stone and ore' && open.tools.length === 10,
    `a click opens every row of a tab (${open.rows}; ${open.tools.length} things)`,
  );
  expect(open.top > 0 && open.h < 260, `the open tray fits at the foot of the screen (${open.h} tall, top at ${open.top})`);
  await p.hover('.catb[data-cat="Power"]');
  await p.hover('.catb[data-cat="Nature"]');
  await p.hover('.tool[data-t="quarry"]');
  expect((await see()).on === 'Materials', 'pointing at other tabs on the way does not change the open one');
  // a tool in hand: its button lit, its tab gold while another is open, and its card over its button
  await p.click('.tool[data-t="sawmill"]');
  await p.mouse.move(700, 150);
  await frames(p, 2);
  const card = () =>
    p.evaluate(() => {
      const c = document.getElementById('toolCard').getBoundingClientRect(),
        b = document.querySelector('.tool.on')?.getBoundingClientRect();
      return {
        c: c.left + c.width / 2,
        bottom: c.bottom,
        b: b && b.left + b.width / 2,
        top: b && b.top,
        shown: !document.getElementById('toolCard').hidden,
      };
    });
  const c1 = await card();
  expect(
    c1.shown && c1.b && Math.abs(c1.c - c1.b) < 30 && c1.bottom <= (await see()).top + 1,
    `the card of the tool in hand sits over its button (${JSON.stringify(c1)})`,
  );
  await p.click('.catb[data-cat="Power"]');
  const other = await see();
  expect(
    other.on === 'Power' && other.held === 'Materials' && (await p.evaluate(() => window.__tidefall.tray.tool)) === 'sawmill',
    `with another tab open, one tab is open and the tool's own stays gold; the sawmill is still in hand (${other.on}, ${other.held})`,
  );
  await p.keyboard.press('Escape');
  await p.keyboard.press('n');
  await until(p, () => window.__tidefall.tray.tool === 'plant');
  expect((await see()).on === 'Nature', 'N opens Nature and takes its first thing in hand');
  await p.keyboard.press('Escape');
  // a tile picked out: what cannot go there steps back, in place, and Here lists what fits from every tab
  const at = await p.evaluate(() => {
    const T = window.__tidefall,
      t = T.st.list.find(t => t.terrain === 'meadow' && !t.b && !t.river && !t.feat && !t.herd);
    T.look(t, 12, 0.7);
    return t.i;
  });
  await frames(p, 2); // the camera takes its new aim on the next frame
  const xy = await p.evaluate(i => window.__tidefall.screen(window.__tidefall.st.list[i]), at);
  await p.mouse.click(xy[0], xy[1]);
  await p.click('.catb[data-cat="Food"]');
  await until(p, () => document.querySelector('.tool[data-t="farm"]'));
  const fit = await p.evaluate(() =>
    Object.fromEntries([...document.querySelectorAll('.tool')].map(b => [b.dataset.t, !b.classList.contains('nofit')])),
  );
  expect(
    fit.farm && !fit.pasture && !fit.boat,
    'with a meadow picked out, a farm fits and a pasture and a boat step back: ' + JSON.stringify(fit),
  );
  await p.click('.catb.here');
  const here = await see();
  expect(
    here.rows === 'Fits here' && here.tools.includes('farm') && here.tools.includes('habitat') && !here.tools.includes('boat'),
    'Here lists what fits the tile from every tab: ' + here.tools.join(', '),
  );
  await p.screenshot({ path: 'tray-here.png' });
  await p.keyboard.press('Escape');
  // / searches every tab; Enter takes the first in hand
  await p.mouse.move(700, 150);
  await p.keyboard.press('/');
  await until(p, () => document.activeElement && document.activeElement.id === 'traySearch');
  await p.keyboard.type('mi');
  const found = await see();
  expect(
    found.tools.includes('mine') && found.tools.includes('mill') && !found.tools.includes('farm'),
    'search finds by name: ' + found.tools.join(', '),
  );
  await p.screenshot({ path: 'tray-search.png' });
  await p.keyboard.press('Enter');
  await until(p, () => !document.getElementById('traySearch'));
  const took = await p.evaluate(() => window.__tidefall.tray.tool);
  expect(took === found.tools[0], `Enter takes the first found in hand and ends the search (${took})`);
  await p.keyboard.press('Escape');
  // the letters: a tab's letter takes its first thing in hand, and again steps on through every row
  await p.keyboard.press('t');
  const first = await p.evaluate(() => window.__tidefall.tray.tool);
  for (let i = 0; i < 7; i++) await p.keyboard.press('t');
  const later = await p.evaluate(() => window.__tidefall.tray.tool);
  expect(
    first === 'habitat' && later === 'hole',
    `a tab's letter takes its first thing in hand and steps through all its rows (${first}, then ${later})`,
  );
  await p.screenshot({ path: 'tray-held.png' });
}
