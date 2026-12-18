// Browser check: what the game tells the player stays where it belongs, and is said once. The opening's Next line retires once
// a project is chosen; the ship panel speaks of seats only once there is a pad; a decision at a place waits on its tile, told once,
// and its pin goes when it is answered; a cluster is news the first time its kind forms, and shown on the island after that.
import { hud, until } from './wait.mjs';
export default async function (p, expect) {
  const shot = n => p.screenshot({ path: `notices-${n}.png` });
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

  // a decision at a place waits on its tile (#125): no card opens by itself; one News line with Show me says so; the pin over
  // the tile carries the event's name and drains as the window closes; Show me opens the tile's card with the choices
  const why = await p.evaluate(() => window.__tidefall.S.devEvent(window.__tidefall.st, 'fever'));
  expect(!why, `a fever can be brought on (${why})`);
  await until(p, () => [...document.querySelectorAll('.beacon.act:not(.out) b')].length);
  const pinned = await p.evaluate(() => [...document.querySelectorAll('.beacon.act:not(.out) b')].map(b => b.textContent));
  expect(
    pinned.some(w => /fever/i.test(w)),
    `the decision's pin names it (${pinned})`,
  );
  expect(await p.evaluate(() => document.getElementById('card').hidden), 'no card opens by itself for a decision at a place');
  const said = await p.evaluate(() => document.getElementById('toasts').innerText.replace(/\s+/g, ' '));
  expect(/fever/i.test(said) && /marked tile/i.test(said) && /show me/i.test(said), `News says it once, with Show me (${said})`);
  const left0 = await p.evaluate(() => +getComputedStyle(document.querySelector('.beacon.act')).getPropertyValue('--left'));
  await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    for (let i = 0; i < 20; i++) S.tick(st, 0.5);
  });
  await hud(p);
  const left1 = await p.evaluate(() => +getComputedStyle(document.querySelector('.beacon.act')).getPropertyValue('--left'));
  expect(left1 < left0, `the pin drains as the window closes (${left0} to ${left1})`);
  await p.evaluate(() => [...document.querySelectorAll('#toasts .toast.go')].find(e => /fever/i.test(e.innerText)).click());
  await until(p, () => !!document.querySelector('#insp .evt .opt'));
  const strip = await p.evaluate(() => document.querySelector('#insp .evt').innerText.replace(/\s+/g, ' '));
  expect(/to choose/.test(strip) && /Treat them/.test(strip), `the tile's card has the window and the choices (${strip.slice(0, 160)})`);
  await shot('tile-decision');
  await p.evaluate(() => document.querySelector('#insp .evt .opt[data-o="1"]').click());
  await hud(p);
  expect(await p.evaluate(() => !window.__tidefall.st.dilemma), 'a choice on the tile answers it');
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
