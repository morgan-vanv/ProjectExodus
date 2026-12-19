// Browser check: events happen on the map. The camera makes sure a place can be seen and goes home after; a storm's reach
// is marked beforehand with Climate science; a cyclone leaves wrecks that are rebuilt from their card; an eclipse darkens
// the island; the trading ship sails its course and lies off a dock; a ruin says what it is.
import { cardSays, frames, shows, still, until } from './wait.mjs';
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  // Settlement can build on a ruin on some seeds. Inspect a real one before
  // construction and close its card before testing the camera.
  const findCard = await p.evaluate(() => {
    const { st, select } = window.__tidefall;
    const ruin = st.list.find(t => t.find === 'ruin');
    if (!ruin) throw new Error(`No ruin generated on island seed ${st.seed}`);
    select(ruin);
    const text = document.getElementById('insp').innerText.replace(/\s+/g, ' ');
    select(null);
    return text;
  });
  expect(
    /A ruin/.test(findCard) && /A home built here starts as a block/.test(findCard),
    `a ruin's tile says what it is and what it is for (${findCard.slice(0, 160)})`,
  );
  await p.evaluate(() => window.__tidefall.settle());
  await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    for (const k of Object.keys(S.TECH)) st.tech[k] = true;
    window.__rich = () => {
      for (const k of Object.keys(st.res)) st.res[k] = 9000;
      st.res.know = 0;
    };
    window.__rich();
    const low = st.list.filter(t => t.elev === 1 && S.canPlace(st, 'habitat', t).ok);
    S.place(st, 'habitat', low[0]);
    st.pop = 12;
    window.__home = low[0].i;
    for (const d of st.list.filter(t => S.canPlace(st, 'dock', t).ok).filter((t, k) => k % 4 === 0))
      (window.__rich(), S.place(st, 'dock', d));
  });
  const T = f => p.evaluate(f);
  // the director: a place off screen is brought into view, and the camera goes home after; a place in view moves nothing
  const far = await T(() => {
    const { st, cam, look } = window.__tidefall;
    const home = st.list[window.__home];
    look(home, 7, 0.95);
    const t = st.list
      .filter(x => !x.flooded)
      .sort((a, b) => Math.hypot(b.x - home.x, b.z - home.z) - Math.hypot(a.x - home.x, a.z - home.z))[0];
    window.__far = t.i;
    return { x: cam.target.x, z: cam.target.z };
  });
  await frames(p, 2); // the camera follows the new aim on the next frame
  expect(await T(() => !window.__tidefall.inView(window.__tidefall.st.list[window.__far])), 'the far tile starts out of view');
  await T(() => {
    const { st } = window.__tidefall;
    st.events.push({ type: 'note', kind: 'good', tile: st.list[window.__far], text: 'Something has happened over there.' });
  });
  await p.waitForFunction(() => window.__tidefall.inView(window.__tidefall.st.list[window.__far]), null, { timeout: 8000 }).catch(() => {});
  expect(
    await T(() => window.__tidefall.inView(window.__tidefall.st.list[window.__far])),
    'the camera brings a place that was off screen into view',
  );
  await p
    .waitForFunction(h => Math.hypot(window.__tidefall.cam.target.x - h.x, window.__tidefall.cam.target.z - h.z) < 0.3, far, {
      timeout: 20000,
    })
    .catch(() => {});
  await still(p); // let the glide come to rest
  const back = await T(() => ({ x: window.__tidefall.cam.target.x, z: window.__tidefall.cam.target.z }));
  expect(
    Math.hypot(back.x - far.x, back.z - far.z) < 0.3,
    `and goes back to where it was (${JSON.stringify(back)} from ${JSON.stringify(far)})`,
  );
  await T(() => {
    const { st } = window.__tidefall;
    st.events.push({ type: 'note', kind: 'good', tile: st.list[window.__home], text: 'Something has happened right here.' });
  });
  await frames(p, 10); // a glide would have begun by now
  const rest = await T(() => ({ x: window.__tidefall.cam.target.x, z: window.__tidefall.cam.target.z }));
  expect(Math.hypot(rest.x - back.x, rest.z - back.z) < 0.05, 'a place already in view moves nothing');
  // the pointer: one at a time, a pin over a tile in view, a labelled chevron at the edge for one out of view
  await T(() => {
    const { st, look } = window.__tidefall;
    look(st.list[window.__home], 7, 0.95);
    st.events.push({ type: 'forecast', id: 'eclipse', tile: st.list[window.__home] });
  });
  await shows(p, '.beacon:not(.out) b', /^Eclipse$/);
  let ptr = await T(() =>
    [...document.querySelectorAll('.beacon:not(.out)')].map(b => ({
      edge: b.classList.contains('edge'),
      word: b.querySelector('b').textContent,
    })),
  );
  expect(
    ptr.length === 1 && !ptr[0].edge && ptr[0].word === 'Eclipse',
    `over a tile in view the pointer is a pin (${JSON.stringify(ptr)})`,
  );
  await T(() => {
    const T = window.__tidefall;
    T.setTool('farm'); // a tool in hand: the camera stays, so the far tile stays out of view
    T.st.events.push({ type: 'forecast', id: 'cyclone', tile: T.st.list[window.__far] });
  });
  await shows(p, '.beacon.edge:not(.out) b', /^Cyclone$/);
  await frames(p, 3); // the old pin is let go on a frame of its own
  ptr = await T(() =>
    [...document.querySelectorAll('.beacon:not(.out)')].map(b => {
      const r = b.querySelector('i').getBoundingClientRect();
      return {
        edge: b.classList.contains('edge'),
        word: b.querySelector('b').textContent,
        x: Math.round(r.left),
        y: Math.round(r.top),
        w: innerWidth,
        h: innerHeight,
      };
    }),
  );
  expect(
    ptr.length === 1 && ptr[0].edge && ptr[0].word === 'Cyclone',
    `a new one takes the old one's place, and for a tile out of view it is a labelled chevron (${JSON.stringify(ptr)})`,
  );
  expect(
    ptr[0].x > 330 && ptr[0].y > 110 && ptr[0].y < ptr[0].h - 90,
    `which keeps clear of the left column, the top bar and the tray (${ptr[0].x}, ${ptr[0].y})`,
  );
  // Reuse the far pin before it can fade, even on a slow renderer.
  await T(() => {
    const { st } = window.__tidefall;
    st.events.push(
      { type: 'forecast', id: 'eclipse', tile: st.list[window.__home] },
      { type: 'forecast', id: 'cyclone', tile: st.list[window.__far] },
    );
  });
  await frames(p, 3);
  expect(
    await T(
      () =>
        document.querySelectorAll('.beacon:not(.out)').length === 1 &&
        document.querySelector('.beacon.edge:not(.out) b')?.textContent === 'Cyclone',
    ),
    'returning to a fading chevron retires the intervening pin',
  );
  await p.click('.beacon.edge b');
  await p.keyboard.press('Escape');
  await p.waitForFunction(() => window.__tidefall.inView(window.__tidefall.st.list[window.__far]), null, { timeout: 8000 }).catch(() => {});
  expect(await T(() => window.__tidefall.inView(window.__tidefall.st.list[window.__far])), 'clicking the chevron goes there');
  await T(() => window.__tidefall.look(window.__tidefall.st.list[window.__home], 7, 0.95));
  await frames(p, 2);
  // a storm: with Climate science its reach is marked while it is still coming; without, nothing is marked until it lands
  await T(() => {
    const { st, S } = window.__tidefall;
    st.tech.climate = false;
    S.startEvent(st, 'storm');
  });
  await frames(p, 5); // the marks are drawn on the next frame, if there are to be any
  expect((await T(() => window.__tidefall.marks.surge || 0)) === 0, 'without Climate science a coming storm marks nothing');
  await T(() => {
    const { st, S } = window.__tidefall;
    st.ev.pending = null;
    st.tech.climate = true;
    S.startEvent(st, 'storm');
  });
  await until(p, () => window.__tidefall.marks.surge > 0);
  const marked = await T(() => [
    window.__tidefall.marks.surge,
    window.__tidefall.S.surgeTiles(window.__tidefall.st).length,
    window.__tidefall.st.ev.pending.t,
  ]);
  expect(
    marked[0] > 0 && marked[0] === Math.min(96, marked[1]) && marked[2] > 30,
    `with it, the ground the surge will reach is ringed a minute ahead (${marked})`,
  );
  // A levee changes the footprint without changing sea level or site count.
  const protectedTile = await T(async () => {
    const { st, S } = window.__tidefall;
    const t = S.surgeTiles(st).find(t => !t.levee);
    if (!t) return false;
    const old = t.levee;
    try {
      t.levee = true;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
      const targets = S.surgeTiles(st);
      return !targets.includes(t) && window.__tidefall.marks.surge === Math.min(96, targets.length);
    } finally {
      t.levee = old;
    }
  });
  expect(protectedTile, 'a new levee immediately removes its tile from the surge warning');
  await T(() => (window.__tidefall.st.ev.pending.t = 0.05));
  await until(p, () => window.__tidefall.st.ev.active);
  await T(() => (window.__tidefall.st.ev.active.t = window.__tidefall.S.EVENTS.storm.dur / 2));
  const submerged = await until(p, () => {
    const { st, S } = window.__tidefall;
    const t = st.list[window.__home];
    return S.awash(st, t) && t.b.status === 'awash' && t.b.down;
  });
  expect(submerged, 'the surge stops work in the low home');
  expect(await cardSays(p, await T(() => window.__home), /Awash\. It will work again/), 'its card explains temporary flooding');
  await frames(p, 2);
  const badge = await T(() => [...document.querySelectorAll('#badges .badge')].map(e => e.innerText).join('|'));
  expect(!/awash/i.test(badge), `the water itself marks awash sites (${badge})`);
  // a cyclone: the home is wrecked; its card offers to rebuild it for half
  await T(() => {
    const { st, S, select } = window.__tidefall;
    st.ev.active = null;
    st.ev.then = null;
    st.surge = 0;
    S.wreckTile(st, st.list[window.__home]);
    select(st.list[window.__home]);
  });
  await cardSays(p, await T(() => window.__home), /Damaged\. It keeps its level/);
  await shows(p, '#badges .badge', /damaged/);
  const card = await T(() => document.getElementById('insp').innerText.replace(/\s+/g, ' '));
  expect(
    /Damaged\. It keeps its level/.test(card) && /Rebuild/.test(card) && !/A good home/.test(card),
    `a wreck's card says so and offers to rebuild (${card.slice(0, 200)})`,
  );
  expect(
    /damaged/.test(await T(() => [...document.querySelectorAll('#badges .badge')].map(e => e.innerText).join('|'))),
    'and it wears a damaged mark',
  );
  await T(() => window.__rich());
  await p.click('#insp [data-a="rebuild"]');
  await until(p, () => !window.__tidefall.st.list[window.__home].b.wreck);
  expect(await T(() => !window.__tidefall.st.list[window.__home].b.wreck), 'the button rebuilds it');
  // an eclipse darkens the island
  await T(() => window.__tidefall.S.devEvent(window.__tidefall.st, 'eclipse'));
  await p.waitForFunction(() => +document.getElementById('dark').style.opacity > 0.3, null, { timeout: 8000 }).catch(() => {});
  const dark = await T(() => +document.getElementById('dark').style.opacity);
  expect(dark > 0.3, `an eclipse darkens the island (${dark})`);
  await T(() => (window.__tidefall.st.ev.active = null));
  // the trading ship: it sails its course and lies off a dock while the trade is open, then goes
  const came = await T(() => {
    const { st, S } = window.__tidefall;
    let ok = false;
    for (let k = 0; k < 30 && !ok; k++) ok = S.startEvent(st, 'traders');
    return ok;
  });
  expect(came, 'a ship comes to a colony with docks');
  await until(p, () => window.__tidefall.ship);
  const s0 = await T(() => window.__tidefall.ship);
  expect(s0 && s0.state === 'in', `the ship is on the water, coming in (${JSON.stringify(s0)})`);
  await T(() => {
    for (let k = 0; k < 400; k++) window.__tidefall.st; // no-op: the ship moves in real time
  });
  await p.waitForFunction(() => window.__tidefall.ship && window.__tidefall.ship.state === 'lying', null, { timeout: 30000 });
  const m = await T(() => window.__tidefall.marks);
  expect(m.course > 2 && m.dock > 0, `its course and the docks it can reach are marked (${JSON.stringify(m)})`);
  expect(/put in at the marked dock/.test(await T(() => document.getElementById('card').innerText)), 'the trade is open');
  await T(() => window.__tidefall.S.resolveDilemma(window.__tidefall.st, 0));
  await until(p, () => !window.__tidefall.ship || window.__tidefall.ship.state === 'out');
  expect(await T(() => !window.__tidefall.ship || window.__tidefall.ship.state === 'out'), 'when the trade is done it sails on');
}
