// Browser check: the quieter screen. A ! over a site that is not working, with the problem and its fix on hover; an inspector
// that shows level, crew and output until you ask for details; a build bar and a world panel that fold away; a card when
// research finishes; and a trading ship that stops the clock and trades from two lists and a slider.
export default async function (p, expect) {
  const shot = n => p.screenshot({ path: `ui-${n}.png` });
  await p.click('#beginBtn');
  await p.waitForTimeout(300);
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.waitForTimeout(400);
  const setup = await p.evaluate(() => {
    const T = window.__tidefall,
      { st, S } = T;
    const fill = () => {
      for (const k of Object.keys(st.res)) st.res[k] = 300;
    };
    for (const id of ['carpentry', 'mining', 'masonry', 'charcoal']) st.tech[id] = true;
    st.landed = true;
    st.pop = 24;
    fill();
    const free = ty => st.list.find(t => S.canPlace(st, ty, t).ok && !S.nbrs(st, t).some(n => n && n.b));
    for (let k = 0; k < 3; k++) {
      fill();
      S.place(st, 'habitat', free('habitat'));
    }
    fill();
    const mine = S.place(st, 'mine', free('mine'));
    fill();
    const lab = S.place(st, 'lab', free('lab')); // no power beside it
    mine.tile.ore = 9; // about a minute of digging left
    st.res.ore = 0; // room in the store, so the crew digs
    S.recompute(st);
    T.settle();
    T.cam.target.set(mine.tile.x, 1, mine.tile.z);
    T.cam.dist = 30;
    return { mine: mine.tile.i, lab: lab.tile.i, labStatus: lab.status };
  });
  console.log('setup:', JSON.stringify(setup));
  await p.click('.spd[data-s="1"]');
  await p.waitForTimeout(1500);
  const badges = await p.evaluate(() => [...document.querySelectorAll('#badges .badge')].map(b => b.className + ':' + b.textContent));
  console.log('badges:', badges.join(' '));
  expect(badges.some(b => /bad/.test(b)), 'a red ! over the lab with no power');
  expect(badges.some(b => /warn/.test(b)), 'an amber ! over the mine that is running out');
  const barH = await p.evaluate(() => document.getElementById('tools').offsetHeight);
  console.log('build bar height:', barH);
  expect(barH < 80, `the build bar is slim (${barH}px)`);
  const topH = await p.evaluate(() => document.getElementById('stores').offsetHeight);
  expect(topH < 70, `the top bar is slim: one row, or two once there are many stocks (${topH}px)`);
  await shot('1-island');

  // point at the lab's !
  const labBadge = await p.evaluate(i => {
    const T = window.__tidefall,
      b = T.st.list[i].b;
    const el = document.querySelector(`#badges .badge[data-id="${b.id}"]`);
    if (!el) return null;
    const r = el.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  }, setup.lab);
  expect(!!labBadge, 'the lab has a badge');
  if (labBadge) {
    await p.mouse.move(labBadge[0], labBadge[1]);
    await p.waitForTimeout(300);
    const tip = await p.evaluate(() => getComputedStyle(document.getElementById('tip')).display + ' | ' + document.getElementById('tip').innerText);
    console.log('badge tip:', tip.replace(/\n+/g, ' / '));
    expect(/block/.test(tip) && /Fix/i.test(tip) && /power/i.test(tip), 'pointing at the ! says what is wrong and how to fix it');
    await shot('2-badge-tip');
  }

  // the inspector: a glance, a real button to take it down, details hidden until Tab
  await p.evaluate(i => {
    const T = window.__tidefall;
    T.select(T.st.list[i]);
  }, setup.mine);
  await p.waitForTimeout(300);
  const glance = await p.evaluate(() => ({
    text: document.getElementById('insp').innerText,
    dots: (document.querySelector('#insp h2 .lvl') || {}).textContent || '',
    crew: !!document.querySelector('#insp .glance .crew'),
    raze: !!document.querySelector('#insp button.raze'),
    det: !!document.querySelector('#insp .idet'),
    h: document.getElementById('insp').offsetHeight,
  }));
  console.log('glance:', glance.text.replace(/\n+/g, ' / '), glance.h + 'px');
  expect(/^[◆◇]+$/.test(glance.dots) && glance.crew && /\/min/.test(glance.text), `level as dots, crew and output at a glance (${glance.dots})`);
  expect(glance.h < 215, `the inspector is compact, even with a problem line (${glance.h}px)`);
  expect(glance.raze && !glance.det, 'take it down is a button, and the details start hidden');
  expect(/left/.test(glance.text) && /empty in/.test(glance.text), 'a mine says how much is left and when it empties');
  await shot('3-glance');
  await p.mouse.move(700, 450);
  await p.keyboard.press('Tab');
  await p.waitForTimeout(300);
  const open = await p.evaluate(() => ({ det: !!document.querySelector('#insp .idet'), h: document.getElementById('insp').offsetHeight }));
  expect(open.det && open.h > glance.h, `Tab shows the details (${glance.h}px to ${open.h}px)`);
  await shot('4-details');
  await p.keyboard.press('Tab');
  await p.keyboard.press('Escape');

  // fold the world panel, and it glows while the world warms
  await p.click('#tideFold');
  await p.evaluate(() => {
    const { st } = window.__tidefall;
    st.warmRate = 2;
  });
  await p.waitForTimeout(500);
  const fold = await p.evaluate(() => ({
    min: document.getElementById('lefttop').classList.contains('min'),
    h: document.getElementById('tide').offsetHeight,
    mini: document.getElementById('tideMini').innerText,
  }));
  console.log('folded world:', JSON.stringify(fold));
  expect(fold.min && fold.h < 50 && fold.mini.length > 0, 'the world panel folds to one line with a summary');
  // fold the build bar
  await p.keyboard.press('b');
  await p.waitForTimeout(200);
  const hid = await p.evaluate(() => ({
    hid: document.getElementById('bar').classList.contains('hid'),
    tab: document.getElementById('barTab').offsetHeight,
  }));
  expect(hid.hid && hid.tab > 0, 'B folds the build bar to a tab');
  await shot('5-folded');
  await p.click('#barTab');
  await p.click('#tideFold');
  await p.waitForTimeout(200);
  expect(await p.evaluate(() => !document.getElementById('bar').classList.contains('hid')), 'the tab brings the build bar back');

  // research finishes: a card says what it is for
  await p.evaluate(() => {
    const T = window.__tidefall;
    T.st.tech.smelting = true;
    T.st.events.push({ type: 'researched', id: 'smelting', unlocks: ['Smelter'] });
    T.settle();
  });
  await p.waitForTimeout(500);
  const pop = await p.evaluate(() => (document.getElementById('resPop').hidden ? '' : document.getElementById('resPop').innerText));
  console.log('research card:', pop.replace(/\n+/g, ' / '));
  expect(/Smelting/.test(pop) && /build/i.test(pop), 'finished research shows what it unlocks');
  await shot('6-research');
  await p.click('#resPop [data-r="go"]');
  await p.waitForTimeout(400);
  expect(await p.evaluate(() => window.__tidefall.st && document.querySelector('.tool.on[data-t="smelter"]') !== null), 'Show me picks up the new building');
  await p.keyboard.press('Escape');

  // a trading ship: the clock stops, and the trade is two lists and a slider
  await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    for (const k of Object.keys(st.res)) st.res[k] = 120;
    st.dilemma = { id: 'traders', expires: st.t + 30, secs: 30, ti: -1 };
    S.tradeHold(st);
  });
  await p.waitForTimeout(600);
  const t0 = await p.evaluate(() => window.__tidefall.st.t);
  await p.waitForTimeout(1500);
  const t1 = await p.evaluate(() => window.__tidefall.st.t);
  expect(t1 === t0, `time stands still while the traders wait (${t0} then ${t1})`);
  const goods = await p.evaluate(() => [...document.querySelectorAll('#tWant option')].map(o => o.value).filter(Boolean));
  console.log('tradeable:', goods.join(' '));
  const want = goods.find(r => r !== 'timber') || goods[1],
    pay = goods.includes('timber') ? 'timber' : goods.find(r => r !== want);
  await p.selectOption('#tWant', want);
  await p.waitForTimeout(150);
  await p.selectOption('#tPay', pay);
  await p.waitForTimeout(150);
  await p.evaluate(() => {
    const a = document.getElementById('tAmt');
    a.value = Math.max(1, Math.floor(+a.max / 2));
    a.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await p.waitForTimeout(200);
  await shot('7-trade');
  const before = await p.evaluate(w => window.__tidefall.st.res[w], want);
  const label = await p.evaluate(() => document.getElementById('tGo').innerText);
  await p.click('#tGo');
  await p.waitForTimeout(300);
  const after = await p.evaluate(w => window.__tidefall.st.res[w], want);
  console.log('trade:', label.replace(/\n+/g, ' / '), `${want} ${Math.floor(before)} -> ${Math.floor(after)}`);
  expect(after > before, 'the trade goes through');
  await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    S.resolveDilemma(st, S.EVENTS.traders.options.length - 1);
  });
  await p.waitForTimeout(800);
  const t2 = await p.evaluate(() => window.__tidefall.st.t);
  expect(t2 > t1, 'time runs again once the traders leave');
}
