// Browser check: what the game tells the player stays where it belongs, and is said once. The opening's Next line retires once
// a project is chosen; the ship panel speaks of seats only once there is a pad; a decision is its card, with no notice besides,
// and its pin goes when it is answered; a cluster is news the first time its kind forms, and shown on the island after that.
import { hud, until } from './wait.mjs';
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await until(p, () => /next/i.test(document.getElementById('advice').innerText));
  const next = await p.evaluate(() => document.getElementById('advice').innerText);
  expect(/next/i.test(next), `the opening has a next step (${next})`);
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
  await until(p, () => !document.getElementById('advice').innerText);
  expect(!(await p.evaluate(() => document.getElementById('advice').innerText)), 'once a project is known the next step retires');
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
  const said = await p.evaluate(() => document.getElementById('advice').innerText + ' | ' + document.getElementById('toasts').innerText);
  expect(!/decision is waiting/i.test(said), `nothing but the card says a decision is waiting (${said})`);
  await p.evaluate(() => window.__tidefall.S.resolveDilemma(window.__tidefall.st, 1));
  await hud(p);
  const gone = await until(p, () => !document.querySelector('.beacon:not(.out)'), null, 3000); // well inside the 20 s a pin used to stay
  expect(gone, 'the pin goes once the decision is answered');

  // a cluster: news the first time, then only on the island
  const news = () => p.evaluate(() => [...document.querySelectorAll('#toasts .toast.won')].map(e => e.innerText.replace(/\s+/g, ' ')));
  const combo = () =>
    p.evaluate(() => {
      const { st } = window.__tidefall,
        ts = st.bld.slice(0, 3).map(b => b.tile.i);
      st.events.push({ type: 'combo', name: 'Testworks', fam: 'test', tier: 1, perk: 'a test of the notices', tiles: ts });
    });
  await combo();
  await until(p, () => /Testworks/.test(document.getElementById('toasts').innerText));
  expect(
    (await news()).some(t => /Cluster of three/i.test(t) && /Testworks/.test(t)),
    'a new cluster is news',
  );
  await p.evaluate(() => {
    for (const e of [...document.querySelectorAll('#toasts .toast.won')]) e.remove();
  });
  await combo();
  await hud(p, 3);
  expect(!(await news()).some(t => /Testworks/.test(t)), 'the same cluster again is not news a second time');

  // a notice leads with its headline and keeps the rest small, with a mark for its kind
  await p.evaluate(() =>
    window.__tidefall.st.events.push({ type: 'note', kind: 'warn', text: 'A short headline. And the rest, for whoever wants it.' }),
  );
  await until(p, () => /A short headline/.test(document.getElementById('toasts').innerText));
  const parts = await p.evaluate(() => {
    const el = [...document.querySelectorAll('#toasts .toast')].find(e => /A short headline/.test(e.innerText));
    return {
      b: el.querySelector('.tt b')?.textContent,
      small: el.querySelector('.tt small')?.textContent,
      mark: !!el.querySelector('svg.ki'),
    };
  });
  expect(
    parts.b === 'A short headline.' && /the rest/.test(parts.small || '') && parts.mark,
    `headline, then the rest, with a mark (${JSON.stringify(parts)})`,
  );
}
