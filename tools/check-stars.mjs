// Browser check: falling stars and uranium. A star seen coming (Deep survey) puts a draining pin on its tile and a strip
// on the tile's card; with a launch pad the card offers Nudge it, which rings the tiles it can be brought down on, and a
// click on one moves it there. Once down, the crater's card says it holds uranium.
import { frames, hud, until } from './wait.mjs';
export default async function (p, expect) {
  const shot = n => p.screenshot({ path: `stars-${n}.png` });
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  // a colony that knows the sky and has a pad and propellant, and a star a little over a minute off
  const aim = await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    for (const id of Object.keys(S.TECH)) st.tech[id] = true;
    for (const k of Object.keys(st.res)) st.res[k] = 3000;
    st.res.know = 0;
    const pad = st.list.find(t => S.canPlace(st, 'pad', t).ok);
    S.place(st, 'pad', pad);
    const land = st.list.find(
      t =>
        !t.b &&
        !t.flooded &&
        t.terrain === 'meadow' &&
        S.starTile(st, t) &&
        st.list.filter(n => S.hexDist(n, t) === 2 && S.starTile(st, n) && !n.flooded).length >= 3,
    );
    st.star.ti = land.i;
    st.star.next = S.STAR.lead - 1;
    st.star.steer = false;
    window.__star = land;
    return land.i;
  });
  await frames(p, 3);
  expect(await p.evaluate(() => !!window.__tidefall.S.starComing(window.__tidefall.st)), 'the star is seen coming');
  await until(p, () => [...document.querySelectorAll('.beacon.act')].length > 0);
  expect(await p.evaluate(() => document.querySelectorAll('.beacon.act').length >= 1), 'its tile wears a draining pin');
  await p.evaluate(() => window.__tidefall.select(window.__star));
  await until(p, () => /Seen coming/i.test(document.getElementById('insp').innerText));
  const card = await p.evaluate(() => document.getElementById('insp').innerText.replace(/\s+/g, ' '));
  expect(
    /until it lands/.test(card) && /Nudge it/.test(card),
    `the tile's card says when it lands, and offers a nudge (${card.slice(0, 200)})`,
  );
  await shot('coming');
  await p.evaluate(() => document.querySelector('#insp [data-nudge]').click());
  await frames(p, 2);
  const to = await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    const t = st.list.find(n => S.hexDist(n, window.__star) === 2 && S.canNudge(st, n).ok && !n.flooded);
    window.__to = t;
    return t ? window.__tidefall.screen(t) : null;
  });
  expect(!!to, 'there is a tile to bring it down on instead');
  await p.mouse.click(to[0], to[1]);
  await until(p, () => window.__tidefall.st.star.ti === (window.__to && window.__to.i));
  const moved = await p.evaluate(() => ({
    ti: window.__tidefall.st.star.ti,
    to: window.__to.i,
    prop: window.__tidefall.st.res.propellant,
  }));
  expect(moved.ti === moved.to && moved.prop < 3000, `a click on a ringed tile nudges it there, for propellant (${JSON.stringify(moved)})`);
  // let it land: the crater says it holds uranium
  await p.evaluate(() => {
    const { st } = window.__tidefall;
    st.star.next = 0.1;
  });
  await until(p, () => !!window.__to.star);
  await p.evaluate(() => window.__tidefall.select(window.__to));
  await until(p, () => /fallen star/i.test(document.getElementById('insp').innerText));
  const crater = await p.evaluate(() => document.getElementById('insp').innerText.replace(/\s+/g, ' '));
  expect(/uranium/i.test(crater) && /crater/i.test(crater), `the crater's card says it holds uranium (${crater.slice(0, 160)})`);
  await hud(p);
  await shot('crater');
}
