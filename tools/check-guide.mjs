// Browser check: How to play is one window with five tabs, opened from the title screen, the menu and its own button.
// It says what the rules now are, in the rules' own figures, and nothing the game no longer has. A tick means one thing
// on every tab: you have this on your island now.
import { hud, until } from './wait.mjs';
export default async function (p, expect) {
  const S = await p.evaluate(() => {
    const { S } = window.__tidefall;
    return { near: S.NEAR, lift: S.LIFT, river: S.WATERED.river, pond: S.WATERED.pond, sea: S.SEASIDE, hub: 1 + S.HUB };
  });
  const body = () => p.evaluate(() => document.getElementById('guideBody').innerText.replace(/\s+/g, ' '));
  const tabs = () =>
    p.evaluate(() =>
      [...document.querySelectorAll('#guideBody .gtab')].map(b => b.textContent + (b.classList.contains('on') ? '*' : '')).join(),
    );
  const go = async t => {
    await p.click(`#guideBody .gtab[data-tab="${t}"]`); // the tab is drawn in the click's own handler
  };
  const count = sel => p.evaluate(sel => document.querySelectorAll(sel).length, sel);
  // from the title screen, before there is a colony
  await p.click('#howBtn');
  await until(p, () => document.getElementById('guideVeil').classList.contains('show'));
  expect((await tabs()) === 'Start here*,Placement,The world,Field guide,Words', 'five tabs, opening on the first: ' + (await tabs()));
  expect(
    (await p.evaluate(() => document.querySelector('#guideVeil h2').textContent)) === 'How to play' &&
      !(await p.evaluate(() => !!document.getElementById('helpVeil'))),
    'one window, called How to play',
  );
  const start = await body(),
    words = start.split(' ').length;
  expect(
    (await p.evaluate(() => [...document.querySelectorAll('#guideBody .gstart h3')].map(x => x.textContent).join())) ===
      'Placement matters,The world answers,Shape it, or leave' && words < 190,
    `Start here is one sentence and three steps, and short (${words} words)`,
  );
  expect(
    start.includes(`+${S.river + S.near}%`) && !(await count('#guideBody details')),
    "its picture carries the rules' own figure, and nothing is folded away",
  );
  await p.click('#guideBody .gstart [data-tab="world"]');
  expect(/The world\*/.test(await tabs()), 'a step on Start here leads to its tab');
  await go('place');
  const place = await body();
  expect(
    (await count('#guideBody .grow')) === 6 && (await count('#guideBody .grow .gtick.on')) === 0,
    'Placement is one sum and six lines, none ticked before there is a colony',
  );
  expect(
    place.includes(`river +${S.river}%`) &&
      place.includes(`+${S.near}% each`) &&
      place.includes(`+${S.lift}% a level`) &&
      place.includes(`×${S.hub}`) &&
      /Power is local/.test(place),
    'Placement gives the land, neighbours, catalysts and the storehouse in the figures the rules use',
  );
  await go('world');
  const world = await body();
  expect(
    /Tipping point, from \d+/.test(world) && /Answer one: shape it/i.test(world) && /Answer two: the ship/i.test(world),
    'The world says what you do, what it does back, and the two answers',
  );
  await go('guide');
  const rows = () => p.evaluate(() => [...document.querySelectorAll('#guideBody .gent')].filter(r => !r.hidden).length);
  const all = await rows();
  await p.fill('#pairQ', 'river'); // and the filter runs in the input's own handler
  const river = await rows(),
    guide = await body();
  expect(
    all >= 3 && river >= 1 && river < all && guide.includes(`River +${S.river}%`),
    `the field guide holds what can be built now, and filters (${river} of ${all})`,
  );
  const hits = async q => {
    await p.fill('#pairQ', q);
    return p.evaluate(() =>
      [...document.querySelectorAll('#guideBody .gent')]
        .filter(r => !r.hidden)
        .map(r => r.querySelector('h3').childNodes[1].textContent.trim()),
    );
  };
  const typo = await hits('habtat'),
    chip = await hits('sea rooms'),
    head = await hits('town'),
    none = await hits('zzzz');
  expect(
    typo.includes('Habitat') &&
      typo.length < all &&
      chip.includes('Habitat') &&
      head.includes('Habitat') &&
      !none.length &&
      !(await p.evaluate(() => document.getElementById('pairNone').hidden)),
    `the search forgives a slip and reads everything on the page: names, chips and headings (${JSON.stringify({ typo, chip, head, none })})`,
  );
  await p.fill('#pairQ', '');
  expect(
    !/\bchains?\b|Sawmills|Kelp forests|Reef building|\b33%|\+100%|cut down/i.test([start, place, world, guide].join(' ')),
    'nothing in it names a rule the game no longer has',
  );
  await p.click('#guideClose');
  // in a game: build a farm by a river and a sea wall, and the ticks follow
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.evaluate(() => {
    const { st, S } = window.__tidefall,
      nb = t => S.nbrs(st, t).filter(Boolean);
    for (const k in S.TECH) st.tech[k] = true;
    for (const k in st.res) st.res[k] = 9000;
    S.place(
      st,
      'farm',
      st.list.find(t => S.canPlace(st, 'farm', t).ok && nb(t).some(n => n.river && !n.flooded)),
    );
    const w = st.list.find(t => S.canWork(st, 'levee', t).ok);
    if (w) S.work(st, 'levee', w);
  });
  await hud(p);
  await p.click('#guideBtn');
  await until(p, () => document.getElementById('guideVeil').classList.contains('show'));
  expect(
    (await p.evaluate(() => document.getElementById('guideBtn').textContent.trim())) === 'How to play' &&
      /Field guide\*/.test(await tabs()),
    'its button is called How to play, and opens where it was left',
  );
  const farm = await p.evaluate(() => {
    const e = [...document.querySelectorAll('#guideBody .gent')].find(x => x.querySelector('h3').textContent.startsWith('Farm'));
    return {
      built: e.classList.contains('built'),
      lit: [...e.querySelectorAll('.gchip.on')].map(c => c.textContent.trim()).join(),
      dim: e.querySelectorAll('.gchip:not(.on)').length,
    };
  });
  expect(
    farm.built && /River/.test(farm.lit) && farm.dim > 0,
    'a farm built by a river is ticked, its river chip lit and the rest not: ' + JSON.stringify(farm),
  );
  await go('place');
  expect(
    await p.evaluate(() => document.querySelector('#guideBody .grow .gtick').classList.contains('on')),
    'Placement ticks the land once a site is getting it',
  );
  await go('world');
  expect((await count('#guideBody .gact.on')) >= 1, 'The world ticks a land work once it has been used');
}
