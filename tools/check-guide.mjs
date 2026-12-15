// Browser check: How to play is one window with three tabs, opened from the title screen, the menu and its own button.
// It says what the rules now are, in the rules' own figures, and nothing the game no longer has.
export default async function (p, expect) {
  const S = await p.evaluate(() => {
    const { S } = window.__tidefall;
    return {
      near: S.NEAR,
      lift: S.LIFT,
      river: S.WATERED.river,
      pond: S.WATERED.pond,
      sea: S.SEASIDE,
      fams: Object.keys(S.FAMILIES).length,
      hub: 1 + S.HUB,
    };
  });
  const body = () => p.evaluate(() => document.getElementById('guideBody').innerText.replace(/\s+/g, ' '));
  const tabs = () =>
    p.evaluate(() =>
      [...document.querySelectorAll('#guideBody .gtab')].map(b => b.textContent + (b.classList.contains('on') ? '*' : '')).join(),
    );
  // from the title screen, before there is a colony
  await p.click('#howBtn');
  await p.waitForTimeout(200);
  expect((await tabs()) === 'Start here*,Placement,What goes with what', 'three tabs, opening on the first: ' + (await tabs()));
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
    start.includes(`+${S.river + S.near}%`) && !(await p.evaluate(() => !!document.querySelector('#guideBody details'))),
    "its picture carries the rules' own figure, and nothing is folded away",
  );
  await p.click('#guideBody .gstart [data-tab="place"]');
  await p.waitForTimeout(150);
  expect(/Placement\*/.test(await tabs()), 'its first step leads to Placement');
  await p.click('#guideBody .gtab[data-tab="start"]');
  await p.click('#guideBody .gtab[data-tab="place"]');
  await p.waitForTimeout(150);
  const place = await body();
  expect(
    /thins to \d+%/.test(place) && /unless a pasture stands beside it/.test(place) && /Power is local/.test(place),
    'Placement keeps what a site needs and what lasts, as the rules now have them',
  );
  expect(
    (await p.evaluate(() => document.querySelectorAll('#guideBody .ghow section svg').length)) === 5 &&
      (await p.evaluate(() => document.querySelectorAll('#guideBody .gfams section').length)) === S.fams,
    'Placement is five pictures, and every family of clusters under them',
  );
  expect(
    place.includes(`+${S.river}% for each tile of river`) &&
      place.includes(`+${S.pond}% for each pond`) &&
      place.includes(`${S.sea} more a level beside the sea`) &&
      place.includes(`+${S.lift}% for each of its levels`) &&
      place.includes(`×${S.hub}`),
    'Placement gives the land, the catalysts and the storehouse in the figures the rules use',
  );
  await p.click('#guideBody .gtab[data-tab="pairs"]');
  await p.waitForTimeout(150);
  const rows = () => p.evaluate(() => [...document.querySelectorAll('#guideBody .pairs > div')].filter(r => !r.hidden).length);
  const all = await rows();
  await p.fill('#pairQ', 'farm');
  await p.waitForTimeout(150);
  const farm = await rows();
  expect(
    all > 8 && farm > 1 && farm < all && (await body()).includes(`+${S.river}%`),
    `the list holds the land and the neighbours, and filters by building (${farm} of ${all})`,
  );
  const whole = [start, place, await body()].join(' ');
  expect(!/\bchains?\b|Sawmills|Kelp forests|Reef building|\b33%|\+100%/i.test(whole), 'nothing in it names a rule the game no longer has');
  await p.click('#guideClose');
  // in a game: its own button, and the menu, open the same window
  await p.click('#beginBtn');
  await p.waitForTimeout(300);
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.waitForTimeout(400);
  await p.click('#guideBtn');
  await p.waitForTimeout(200);
  expect(
    (await p.evaluate(() => document.getElementById('guideBtn').textContent.trim())) === 'How to play' &&
      /What goes with what\*/.test(await tabs()),
    'its button is called How to play, and opens where it was left',
  );
  expect(
    await p.evaluate(
      () =>
        document.querySelector('#guideVeil .card').getBoundingClientRect().bottom <= innerHeight + 1 ||
        document.querySelector('#guideVeil').scrollHeight > 0,
    ),
    'it fits or scrolls',
  );
}
