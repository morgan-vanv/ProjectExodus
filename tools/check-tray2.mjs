// Browser check: the tray's filters. Group chips on a crowded tab, remembered per tab; "Here" for the selected tile;
// and "/" to search every tab.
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
  expect(mc.join() === 'Wood*,Stone and ore', `groups: materials opens on its first group, and there is no All (${mc.join()})`);
  expect(m.join() === 'camp,sawmill,plantation,grove', `groups: Wood shows every wood building, each its own button (${m.join()})`);
  expect(!(await p.evaluate(() => !!document.querySelector('.tool .alt, .fly'))), 'no family slots: nothing folded away');
  // a tab remembers its group, across other tabs and a reload of the page's memory
  await p.hover('.catb[data-cat="Materials"]'); // the tray is folded at rest: pointing at a tab opens it
  await p.click('.subb[data-sub="Stone and ore"]');
  await p.waitForTimeout(150);
  const stone = await tools();
  expect(stone.join() === 'quarry,mine,crane,umine,bore,drill,dredge', `groups: Stone and ore (${stone.join()})`);
  // the groups are centred over the panel; the buildings start at its left edge, so each slot is in one place on every tab
  const lay = await p.evaluate(() => {
    const box = document.querySelector('.tpanel').getBoundingClientRect(),
      g = [...document.querySelectorAll('.subb[data-sub]')].map(b => b.getBoundingClientRect()),
      first = document.querySelector('.trow .tool').getBoundingClientRect();
    return {
      off: Math.round((g[0].left + g[g.length - 1].right) / 2 - (box.left + box.right) / 2),
      lead: Math.round(first.left - box.left),
    };
  });
  expect(Math.abs(lay.off) <= 3, `groups: centred over the panel (${JSON.stringify(lay)})`);
  expect(lay.lead < 30, `groups: buildings start at the left (${JSON.stringify(lay)})`);
  await p.keyboard.press('l');
  await p.keyboard.press('Escape');
  await p.keyboard.press('m');
  await p.keyboard.press('Escape');
  await p.waitForTimeout(150);
  expect((await chips()).includes('Stone and ore*'), `groups: coming back, the tab is still on Stone and ore (${(await chips()).join()})`);
  const kept = await p.evaluate(() => localStorage.getItem('tidefall-tray-groups'));
  expect(/Stone and ore/.test(kept || ''), `groups: the choice is kept for next time (${kept})`);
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
    await p.hover('.catb.on');
    await p.click('.subb[data-here]');
    await p.waitForTimeout(300);
    const h = await tools();
    console.log('here:', h.join());
    expect(
      h.includes('farm') && !h.includes('dock') && !h.includes('quarry') && h.includes('grove'),
      `here: a meadow shows what fits it, from every tab (${h.join()})`,
    );
    await p.screenshot({ path: 'tray2-here.png' });
  } else expect(false, 'here: no way to select a tile from the check');
}
