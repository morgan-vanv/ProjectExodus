// Browser check: a site's card shows one big number, opens its sum on hover and its ground on a click, and has no priority control.
import { frames, until } from './wait.mjs';
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  const made = await p.evaluate(() => {
    const T = window.__tidefall,
      { st, S } = T;
    for (const k of Object.keys(st.res)) st.res[k] = 3000;
    const t = st.list.find(x => S.canPlace(st, 'farm', x).ok && S.nbrs(st, x).some(n => n && n.b && n.b.type === 'habitat'));
    if (!t) return null;
    S.place(st, 'farm', t);
    st.res.food = 20;
    S.recompute(st);
    for (let i = 0; i < 40; i++) S.tick(st, 0.25);
    T.pick(t);
    return t.i;
  });
  expect(made !== null, 'a farm could be placed beside a home');
  const card = await p.evaluate(() => {
    const el = document.getElementById('insp');
    return {
      text: el.innerText,
      big: (el.querySelector('.out .big') || {}).textContent || '',
      rm: !!el.querySelector('button.rm[data-a=raze]'),
    };
  });
  console.log(JSON.stringify(card));
  expect(/LEVEL\s*1/i.test(card.text), 'the level stands beside the number');
  expect(+card.big > 0, 'the card leads with what the site makes: ' + card.big);
  expect(card.rm && /Remove/.test(card.text), 'removing is a button called Remove');
  expect(!/Priority|Staff first|Take it down|veteran/i.test(card.text), 'no priority, no old wording on the card');
  expect(!/Height \d/.test(card.text), 'the ground is not on the card until asked for');
  await p.hover('#insp .out');
  await until(p, () => getComputedStyle(document.getElementById('sumtip')).display !== 'none');
  const sum = await p.evaluate(() => {
    const el = document.getElementById('sumtip');
    return { on: getComputedStyle(el).display !== 'none', text: el.innerText };
  });
  expect(sum.on && /a minute/.test(sum.text), 'pointing at the number shows how it adds up: ' + sum.text.slice(0, 80));
  await p.screenshot({ path: 'card-1.png' });
  await p.click('#insp [data-a=ground]');
  await until(p, () => /Height \d/.test(document.getElementById('insp').innerText));
  const g = await p.evaluate(() => document.getElementById('insp').innerText);
  expect(/Height \d/.test(g), 'clicking Ground opens the tile under the site');
  // with the pointer resting on the card, the upgrade button still follows what the colony can afford
  await p.evaluate(() => {
    // a second level needs Masonry and is built in stone: have both, so that timber is all that is wanting
    const { st } = window.__tidefall;
    st.tech.masonry = true;
    st.res.stone = 400;
    st.res.timber = 0;
  });
  await p.hover('#insp h2');
  await until(p, () => document.querySelector('#insp .build.up.no'));
  const poor = await p.evaluate(() => document.querySelector('#insp .build.up').classList.contains('no'));
  await p.evaluate(() => (window.__tidefall.st.res.timber = 400));
  await until(p, () => !document.querySelector('#insp .build.up.no'));
  const rich = await p.evaluate(() => document.querySelector('#insp .build.up').classList.contains('no'));
  expect(poor && !rich, `the upgrade button unlocks the moment it can be paid for, pointer on the card or not (${poor}, ${rich})`);
  const store = await p.evaluate(() => {
    const T = window.__tidefall,
      { st, S } = T;
    st.res.timber = 500;
    const t = st.list.find(x => S.canPlace(st, 'storehouse', x).ok);
    S.place(st, 'storehouse', t);
    S.recompute(st);
    T.pick(t);
    return document.querySelector('#insp .out .big').textContent;
  });
  expect(+store > 0, 'a new storehouse says how much room it adds: ' + store);
  await frames(p, 2);
  await p.screenshot({ path: 'card-3.png' });
  await p.evaluate(() => window.__tidefall.st.events.push({ type: 'researched', id: 'commons', unlocks: ['Pub'] }));
  // The ruin can already have opened this card for a different discovery.
  await until(p, () => document.querySelector('#done:not([hidden]) .un[data-t="pub"]'));
  expect(
    await p.evaluate(() => !document.getElementById('done').hidden && /Pub/.test(document.getElementById('done').innerText)),
    'finishing research shows a card saying what it gave',
  );
  await p.screenshot({ path: 'card-2.png' });
}
