// Browser check: fire as a cycle (#126). A wildfire waits on its tile with Send every hand; forest beside a camp says it is
// tended and offers a controlled burn; a burn leaves ash, drawn as ash, whose card says what it is good for.
import { hud, until } from './wait.mjs';
export default async function (p, expect) {
  const shot = n => p.screenshot({ path: `fire-${n}.png` });
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  // a camp among forest
  const ok = await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    for (const k of Object.keys(st.res)) st.res[k] = 400;
    const nb = t => S.nbrs(st, t).filter(Boolean);
    const at = st.list.find(
      t =>
        S.canPlace(st, 'camp', t).ok &&
        t.terrain !== 'forest' &&
        nb(t).filter(n => n.terrain === 'forest' && !n.b && !n.flooded).length >= 2,
    );
    if (!at) return false;
    S.place(st, 'camp', at);
    window.__kept = nb(at).find(n => n.terrain === 'forest' && !n.b && !n.flooded);
    return true;
  });
  expect(ok, 'a camp stands among forest');
  await p.evaluate(() => window.__tidefall.select(window.__kept));
  await until(p, () => /Tended by the foresters camp/.test(document.getElementById('insp').innerText));
  const card = await p.evaluate(() => document.getElementById('insp').innerText.replace(/\s+/g, ' '));
  expect(
    /Tended by the foresters camp/.test(card) && /Controlled burn/.test(card),
    `tended forest says so and offers a controlled burn (${card.slice(0, 200)})`,
  );
  await shot('tended');
  await p.evaluate(() => document.querySelector('#insp [data-a="burn"]').click());
  await hud(p);
  expect(await p.evaluate(() => window.__kept.burn > 0 && window.__kept.ctl), 'the controlled burn is lit');
  await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    for (let i = 0; i < 30; i++) S.tick(st, 0.5);
  });
  await hud(p);
  await p.evaluate(() => window.__tidefall.select(window.__kept));
  await until(p, () => /Fresh ash/.test(document.getElementById('insp').innerText));
  const ashCard = await p.evaluate(() => document.getElementById('insp').innerText.replace(/\s+/g, ' '));
  expect(/makes double/.test(ashCard), `ash says what it is good for (${ashCard.slice(0, 200)})`);
  expect(await p.evaluate(() => window.__kept.v && window.__kept.v.kind === 'ash'), 'ash is drawn as ash');
  await shot('ash');
  // a wildfire: no card; its tile's card offers to send every hand
  const why = await p.evaluate(() => window.__tidefall.S.devEvent(window.__tidefall.st, 'wildfire'));
  expect(!why, `a wildfire can be brought on (${why})`);
  await hud(p);
  expect(await p.evaluate(() => document.getElementById('card').hidden), 'no card opens for the wildfire');
  await p.evaluate(() => {
    const { st, select } = window.__tidefall;
    select(st.list[st.dilemma.ti]);
  });
  await until(p, () => /Send every hand/.test(document.getElementById('insp').innerText));
  const fire = await p.evaluate(() => document.querySelector('#insp .evt').innerText.replace(/\s+/g, ' '));
  expect(/Send every hand/.test(fire) && /Let it burn/.test(fire), `the burning tile has the choices (${fire.slice(0, 200)})`);
  await shot('wildfire');
}
