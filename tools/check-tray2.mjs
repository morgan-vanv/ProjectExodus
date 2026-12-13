// Browser check: the tray's filters. Group chips on a crowded tab, a family folded into one slot with its others a click
// away, "Here" for the selected tile, and "/" to search every tab.
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.waitForTimeout(300);
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.waitForTimeout(500);
  await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    for (const id of Object.keys(S.TECH)) st.tech[id] = true;
    for (const k of Object.keys(st.res)) st.res[k] = 280;
  });
  await p.waitForTimeout(700);
  const tools = () => p.evaluate(() => [...document.querySelectorAll('.trow .tool')].map(b => b.dataset.t));
  const chips = () =>
    p.evaluate(() => [...document.querySelectorAll('.subb')].map(b => b.textContent + (b.classList.contains('on') ? '*' : '')));
  await p.keyboard.press('m');
  await p.keyboard.press('Escape');
  await p.waitForTimeout(200);
  const m = await tools(),
    mc = await chips();
  console.log('materials:', m.join(), '| chips:', mc.join());
  expect(mc[0] === 'All*' && mc.includes('Wood') && mc.includes('Deep'), `groups: materials opens on All, with its groups (${mc.join()})`);
  expect(
    m.includes('grove') && !m.includes('camp') && !m.includes('plantation'),
    `families: the wood chain is one slot, showing the grove (${m.join()})`,
  );
  await p.click('.subb[data-sub="Wood"]');
  await p.waitForTimeout(150);
  const wood = await tools();
  expect(wood.join() === 'sawmill,grove' || wood.join() === 'grove,sawmill', `groups: Wood narrows the tab (${wood.join()})`);
  await p.screenshot({ path: 'tray2-wood.png' });
  await p.click('.tool[data-t="grove"] .alt');
  await p.waitForTimeout(150);
  const fly = await p.evaluate(() => [...document.querySelectorAll('.fly .tool')].map(b => b.dataset.t));
  expect(fly.join() === 'camp,plantation,grove', `families: the others open above the slot (${fly.join()})`);
  await p.screenshot({ path: 'tray2-fly.png' });
  await p.click('.fly .tool[data-t="camp"]');
  await p.waitForTimeout(150);
  const picked = await p.evaluate(() => ({
    on: (document.querySelector('.tool.on') || {}).dataset?.t,
    slot: [...document.querySelectorAll('.trow .tool')].map(b => b.dataset.t),
  }));
  expect(
    picked.on === 'camp' && picked.slot.includes('camp') && !picked.slot.includes('grove'),
    `families: picking one puts it in hand and in the slot (${JSON.stringify(picked)})`,
  );
  await p.keyboard.press('Escape');
  // another tab opens on All again
  await p.keyboard.press('l');
  await p.keyboard.press('Escape');
  await p.keyboard.press('m');
  await p.keyboard.press('Escape');
  await p.waitForTimeout(150);
  expect((await chips())[0] === 'All*', 'groups: coming back to a tab, it opens on All');
  // search
  await p.keyboard.press('/');
  await p.waitForTimeout(150);
  await p.keyboard.type('mill');
  await p.waitForTimeout(200);
  const found = await tools();
  console.log('search mill:', found.join());
  expect(
    found.includes('sawmill') && found.includes('mill') && found.includes('wheel') === false,
    `search: "mill" finds mills from every tab (${found.join()})`,
  );
  await p.screenshot({ path: 'tray2-search.png' });
  await p.keyboard.press('Escape');
  await p.waitForTimeout(150);
  expect(!(await p.evaluate(() => !!document.getElementById('traySearch'))), 'search: Escape closes it');
  // here: select an empty meadow tile and see only what fits it
  const ok = await p.evaluate(() => {
    const T = window.__tidefall,
      t = T.st.list.find(
        t =>
          t.terrain === 'meadow' &&
          !t.b &&
          !t.river &&
          !t.feat &&
          T.S.nbrs(T.st, t).every(n => n && !n.flooded && n.terrain !== 'sea' && n.terrain !== 'lake' && !n.river),
      );
    return T.selectTile ? (T.selectTile(t), true) : false;
  });
  if (ok) {
    await p.waitForTimeout(400);
    await p.click('.subb[data-here]');
    await p.waitForTimeout(300);
    const h = await tools();
    console.log('here:', h.join());
    expect(
      h.includes('farm') && !h.includes('dock') && !h.includes('quarry') && h.includes('camp') !== h.includes('grove'),
      `here: a meadow shows what fits it, from every tab (${h.join()})`,
    );
    await p.screenshot({ path: 'tray2-here.png' });
  } else expect(false, 'here: no way to select a tile from the check');
}
