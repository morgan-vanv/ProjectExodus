// Browser check: typing "uganda" opens dev mode; building is free; the panel's buttons work.
import { frames, until } from './wait.mjs';
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  const shown = () => p.evaluate(() => document.getElementById('devPanel').classList.contains('show'));
  expect(!(await shown()), 'dev: the panel starts hidden');
  await p.keyboard.type('uganda');
  await until(p, () => document.getElementById('devPanel').classList.contains('show'));
  expect(await shown(), 'dev: typing uganda opens the panel');
  // dragging the grip out makes the panel, and its text, bigger
  const box = () =>
    p.evaluate(() => {
      const el = document.getElementById('devPanel');
      return { w: el.offsetWidth, f: parseFloat(getComputedStyle(el).fontSize) };
    });
  const b0 = await box();
  await p.screenshot({ path: 'dev-small.png' });
  const g = await p.locator('#devGrip').boundingBox();
  await p.mouse.move(g.x + 5, g.y + 5);
  await p.mouse.down();
  await p.mouse.move(g.x - 150, g.y - 40, { steps: 6 });
  await p.mouse.up();
  const b1 = await box();
  await p.screenshot({ path: 'dev-big.png' });
  expect(b1.w > b0.w + 100 && b1.f > b0.f, `dev: the grip makes the panel bigger (${JSON.stringify(b0)} to ${JSON.stringify(b1)})`);
  // the title bar drags it about, and it stays on screen
  const at = () => p.evaluate(() => document.getElementById('devPanel').getBoundingClientRect().toJSON());
  const r0 = await at();
  await p.mouse.move(r0.x + 120, r0.y + 20);
  await p.mouse.down();
  await p.mouse.move(r0.x - 400, r0.y + 30, { steps: 8 }); // a little way down: the panel is tall and starts at the top
  await p.mouse.up();
  const r1 = await at();
  expect(
    Math.abs(r1.x - (r0.x - 520)) < 3 && Math.abs(r1.y - (r0.y + 10)) < 3,
    `dev: dragging the title moves the panel (${r0.x},${r0.y} to ${r1.x},${r1.y})`,
  );
  await p.mouse.move(r1.x + 120, r1.y + 20);
  await p.mouse.down();
  await p.mouse.move(-2000, -2000, { steps: 4 });
  await p.mouse.up();
  const r2 = await at();
  expect(r2.x >= -1 && r2.y >= -1, `dev: it cannot be dragged off screen (${r2.x},${r2.y})`);
  await p.screenshot({ path: 'dev-moved.png' });
  // free build: with every store empty, a camp can still be placed
  const placed = await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    for (const k of Object.keys(st.res)) st.res[k] = 0;
    for (const x of st.list) x.find = null; // nothing lying about to be picked up: an old wreck beside the camp would pay timber
    const t = st.list.find(t => t.terrain === 'meadow' && S.canPlace(st, 'camp', t).ok);
    if (!t || !S.place(st, 'camp', t)) return null;
    return { i: t.i, timber: st.res.timber };
  });
  expect(placed && placed.timber === 0, `dev: building costs nothing (${JSON.stringify(placed)})`);
  await p.click('[data-dev="unlock"]');
  await p.click('[data-dev="fill"]');
  const after = await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    return { all: Object.keys(S.TECH).every(id => st.tech[id]), timber: st.res.timber, run: !!st.devRun };
  });
  expect(after.all && after.timber > 0 && after.run, `dev: unlock and fill work, and the run is marked (${JSON.stringify(after)})`);
  // stores always full: empty them, let the game run, and they are back
  await p.check('[data-dev="full"]');
  await p.evaluate(() => {
    const { st } = window.__tidefall;
    st.res.food = 0;
    st.res.timber = 0;
  });
  await p.click('#pauseBtn').catch(() => {});
  await p.evaluate(() => window.__tidefall.S.tick(window.__tidefall.st, 0.25));
  const kept = await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    return { food: st.res.food, cap: S.capOf(st, 'food'), timber: st.res.timber };
  });
  expect(kept.food >= kept.cap - 1 && kept.timber > 0, `dev: stores always full keeps them topped up (${JSON.stringify(kept)})`);
  // big stores: every cap is at least ten thousand, and fill reaches it
  await p.check('[data-dev="big"]');
  await p.click('[data-dev="fill"]');
  const big = await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    return { cap: S.capOf(st, 'steel'), steel: st.res.steel, food: st.res.food };
  });
  expect(
    big.cap >= 10000 && big.steel >= 10000 && big.food >= 10000,
    `dev: big stores hold 10k of each, and fill fills them (${JSON.stringify(big)})`,
  );
  await p.uncheck('[data-dev="big"]');
  await p.uncheck('[data-dev="full"]');
  await p.evaluate(() => {
    // a ship needs a dock to put in at
    const { st, S } = window.__tidefall;
    for (const k of Object.keys(st.res)) st.res[k] = Math.max(st.res[k], 500);
    S.place(
      st,
      'dock',
      st.list.find(t => S.canPlace(st, 'dock', t).ok),
    );
  });
  await p.selectOption('#devEvent', 'traders');
  await p.click('[data-dev="event"]');
  const ev = await p.evaluate(() => {
    const d = window.__tidefall.st.dilemma;
    return d && { id: d.id, secs: d.secs, form: !!document.getElementById('tWant') };
  });
  expect(ev && ev.id === 'traders' && ev.secs === 225, `dev: firing the trading ship brings it, for 225 seconds (${JSON.stringify(ev)})`);
  await frames(p, 3);
  await p.screenshot({ path: 'dev-2.png' });
  await p.evaluate(() => (window.__tidefall.st.dilemma = null));
  // named saves: two of them, a third that overwrites the first, then load the first back
  await p.fill('#devName', 'start');
  await p.click('[data-dev="save"]');
  const t0 = await p.evaluate(() => window.__tidefall.st.t);
  await p.click('[data-dev="skip"]');
  const t1 = await p.evaluate(() => window.__tidefall.st.t);
  expect(t1 > t0, `dev: skip moves time on (${t0} to ${t1})`);
  {
    // a starving colony: skipping five minutes never ends the run
    await p.evaluate(() => {
      const { st } = window.__tidefall;
      st.dilemma = null;
      st.res.food = 0;
      st.hunger = 1;
    });
    const s0 = await p.evaluate(() => window.__tidefall.st.t);
    await p.click('[data-dev="skip"]');
    const s1 = await p.evaluate(() => {
      const { st } = window.__tidefall;
      return { t: st.t, over: !!st.over, pop: st.pop, safe: !!(st.dev && st.dev.safe) };
    });
    expect(
      !s1.over && s1.pop >= 1 && !s1.safe && s1.t > s0,
      `dev: skipping with no food does not end the run (${JSON.stringify(s1)}, from ${s0})`,
    );
  }
  await p.fill('#devName', 'later');
  await p.keyboard.press('Enter');
  await p.fill('#devName', 'later');
  await p.click('[data-dev="save"]');
  const rows = await p.evaluate(() => [...document.querySelectorAll('.devSaveName')].map(x => x.firstChild.textContent));
  expect(rows.join() === 'later,start', `dev: two saves listed, the newest first, one name once (${rows.join()})`);
  await p.click('.devSave:nth-child(2) [data-dev="load"]');
  await until(p, t0 => Math.abs(window.__tidefall.st.t - t0) < 2, t0);
  const t2 = await p.evaluate(() => window.__tidefall.st.t);
  expect(Math.abs(t2 - t0) < 2, `dev: loading “start” goes back to it (${t0}, now ${t2})`);
  p.once('dialog', d => d.accept());
  await p.click('.devSave:nth-child(1) [data-dev="del"]');
  const left = await p.evaluate(() => document.querySelectorAll('.devSave').length);
  expect(left === 1, `dev: a save can be deleted (${left} left)`);
  await p.screenshot({ path: 'dev-saves.png' });
  await p.screenshot({ path: 'dev-1.png' });
  await p.keyboard.type('uganda');
  await until(p, () => !document.getElementById('devPanel').classList.contains('show'));
  expect(!(await shown()), 'dev: typing it again closes the panel');
  expect(await p.evaluate(() => !window.__tidefall.st.dev), 'dev: and building costs again');
}
