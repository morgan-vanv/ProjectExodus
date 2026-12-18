// Browser check: what the game tells the player stays where it belongs. The ship panel speaks of seats only once there is a
// pad; a decision's pin goes when the decision is answered; nothing points at a decision card that is already in view.
import { hud, until } from './wait.mjs';
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    st.tech.rocketry = true;
    for (const k of Object.keys(st.res)) st.res[k] = 400;
    for (let i = 0; i < 3; i++)
      S.place(
        st,
        'habitat',
        st.list.find(t => S.canPlace(st, 'habitat', t).ok),
      );
  });
  await until(p, () => !document.getElementById('ship').hidden);
  const before = await p.evaluate(() => document.getElementById('shipGoal').innerText);
  expect(!/seats/.test(before), `no seats before there is a pad (${before})`);
  await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    for (const k of Object.keys(S.TECH)) st.tech[k] = true;
    S.place(
      st,
      'pad',
      st.list.find(t => S.canPlace(st, 'pad', t).ok),
    );
  });
  await until(p, () => /seats/.test(document.getElementById('shipGoal').innerText));
  const after = await p.evaluate(() => document.getElementById('shipGoal').innerText);
  expect(/seats/.test(after), `the seats once the pad stands (${after})`);

  // a decision at a place: its pin is up while it waits, and gone soon after it is answered
  const why = await p.evaluate(() => window.__tidefall.S.devEvent(window.__tidefall.st, 'fever'));
  expect(!why, `a fever can be brought on (${why})`);
  await until(p, () => !document.getElementById('card').hidden && [...document.querySelectorAll('.beacon:not(.out) b')].length);
  const pinned = await p.evaluate(() => [...document.querySelectorAll('.beacon:not(.out) b')].map(b => b.textContent));
  expect(pinned.length > 0, `the decision has a pin (${pinned})`);
  const advice = await p.evaluate(() => document.getElementById('advice').innerText);
  expect(!/decision is waiting/i.test(advice), `the guidance does not point at the card (${advice})`);
  await p.evaluate(() => window.__tidefall.S.resolveDilemma(window.__tidefall.st, 1));
  await hud(p);
  const gone = await until(p, () => !document.querySelector('.beacon:not(.out)'), null, 3000); // well inside the 20 s a pin used to stay
  expect(gone, 'the pin goes once the decision is answered');
}
