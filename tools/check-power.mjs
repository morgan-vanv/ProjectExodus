// Browser check: the power ladder as the player meets it. The Power tab offers the reactor with a card that says what it
// runs on and what it must have beside it, and the research tree runs through six eras. What each source makes is the rules
// test's (the power ladder block in smoke.js). Until 19 Dec this check placed the ladder on the island, but only the tidal mill
// ever fitted, and it asserted nothing.
import { until } from './wait.mjs';
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => {
    const T = window.__tidefall,
      { st, S } = T;
    T.settle();
    for (const id of Object.keys(S.TECH)) st.tech[id] = true;
    for (const k of Object.keys(st.res)) st.res[k] = 280;
  });
  await p.keyboard.press('p');
  await p.evaluate(() => window.__tidefall.showTool('reactor'));
  await p.hover('.tool[data-t="reactor"]');
  await until(p, () => /Reactor/.test(document.getElementById('toolCard').innerText));
  const tray = await p.evaluate(() => [...document.querySelectorAll('.tool .n')].map(x => x.textContent));
  expect(
    ['Reactor', 'Substation'].every(n => tray.includes(n)),
    `the Power tab offers a reactor and a substation (${tray.join(', ')})`,
  );
  const card = (await p.evaluate(() => document.getElementById('toolCard').innerText)).replace(/\n+/g, ' / ');
  expect(
    /uranium/.test(card) && /fresh water/.test(card),
    `the reactor's card says it burns uranium and needs fresh water (${card.slice(0, 160)})`,
  );
  await p.keyboard.press('Escape');
  await p.keyboard.press('r');
  await until(p, () => document.querySelectorAll('.tera').length);
  const eras = await p.evaluate(() => [...document.querySelectorAll('.tera')].map(x => x.textContent));
  expect(eras.length === 6 && eras[0] === 'Settlement' && eras[5] === 'Horizon', `the tree runs through six eras (${eras.join(' | ')})`);
}
