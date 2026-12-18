// Browser check: remnants and renown (#134). A wreck's card says what it needs, then offers Salvage once a dock is near;
// a mark of renown shows as a Status chip, which opens giving: sites that can take it are labelled, and a click gives it.
import { frames, hud, until } from './wait.mjs';
export default async function (p, expect) {
  const shot = n => p.screenshot({ path: `remnants-${n}.png` });
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  // a wreck in the shallows: nothing near it yet
  await p.evaluate(() => {
    const { st, select } = window.__tidefall;
    for (const k of Object.keys(st.res)) st.res[k] = 300;
    window.__wreck = st.list.find(t => t.find === 'wreck');
    select(window.__wreck);
  });
  await until(p, () => /A wreck/.test(document.getElementById('insp').innerText));
  const lone = await p.evaluate(() => document.getElementById('insp').innerText.replace(/\s+/g, ' '));
  expect(
    /Needs a fishing dock or boat/.test(lone) && !/Salvage/.test(lone.replace(/salvage it/i, '')),
    `a wreck says what it needs (${lone.slice(0, 220)})`,
  );
  // a dock within reach: its card offers both choices
  const docked = await p.evaluate(() => {
    const { st, S, select } = window.__tidefall;
    const w = window.__wreck,
      at = st.list.find(t => S.hexDist(t, w) <= S.WRECK.reach && S.canPlace(st, 'dock', t).ok);
    if (!at) return false;
    S.place(st, 'dock', at);
    select(null);
    select(w);
    return true;
  });
  expect(docked, 'a dock goes down within reach of the wreck');
  await until(p, () => document.querySelector('#insp [data-a="salvage"]'));
  const card = await p.evaluate(() => document.getElementById('insp').innerText.replace(/\s+/g, ' '));
  expect(
    /Salvage/.test(card) && /Leave it to the sea/.test(card),
    `with a dock near, the wreck offers salvage or a reef (${card.slice(0, 220)})`,
  );
  await shot('wreck');
  const timber = await p.evaluate(() => (window.__tidefall.st.res.timber = 0));
  await p.evaluate(() => document.querySelector('#insp [data-a="salvage"]').click());
  await hud(p);
  expect(await p.evaluate(t0 => !window.__wreck.find && window.__tidefall.st.res.timber > t0, timber), 'salvage breaks it up for timber');
  // a mark of renown: a chip in Status, which opens giving
  const farm = await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    const at = st.list.find(t => S.canPlace(st, 'farm', t).ok && !t.cache);
    S.place(st, 'farm', at);
    S.earnRenown(st, 'A test');
    window.__farm = at;
    return at.i;
  });
  await hud(p);
  await until(p, () => document.querySelector('#alerts [data-go="g"]'));
  expect(await p.evaluate(() => !!document.querySelector('#alerts [data-go="g"]')), 'a mark to give shows in Status');
  await p.evaluate(() => document.querySelector('#alerts [data-go="g"]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })));
  await until(p, () => [...document.querySelectorAll('#labels .lab')].some(l => l.textContent.includes('★')));
  const labels = await p.evaluate(() => [...document.querySelectorAll('#labels .lab')].filter(l => l.textContent.includes('★')).length);
  expect(labels >= 2, `giving labels every site that can take it (${labels})`);
  await shot('giving');
  const pt = await p.evaluate(() => window.__tidefall.screen(window.__farm));
  await frames(p, 2);
  await p.mouse.click(pt[0], pt[1]);
  await until(p, () => window.__farm.b && window.__farm.b.fame === 1);
  const done = await p.evaluate(() => ({ fame: window.__farm.b.fame, marks: window.__tidefall.st.marks, farm: window.__farm.i }));
  expect(done.fame === 1 && done.marks === 0, `a click gives the mark to that site (${JSON.stringify(done)}, farm ${farm})`);
  await hud(p);
  expect(
    await p.evaluate(() => ![...document.querySelectorAll('#labels .lab')].some(l => l.textContent.includes('★'))),
    'with no mark left, giving ends',
  );
  await p.evaluate(() => window.__tidefall.select(window.__farm));
  await until(p, () => /Renowned/.test(document.getElementById('insp').innerText));
  const site = await p.evaluate(() => document.getElementById('insp').innerText.replace(/\s+/g, ' '));
  expect(/counts twice/.test(site), `the site's card says what renown does (${site.slice(0, 160)})`);
}
