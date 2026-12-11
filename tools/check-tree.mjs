// Browser check: the research tree is one column per era with no lines between cards; a card says what it still needs,
// and nothing in it moves or is rebuilt when you point at a project.
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.waitForTimeout(300);
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.waitForTimeout(400);
  await p.evaluate(() => {
    const { st } = window.__tidefall;
    for (const id of ['carpentry', 'mining', 'masonry', 'charcoal']) st.tech[id] = true;
    st.res.know = 60;
  });
  await p.keyboard.press('r');
  await p.waitForTimeout(700);
  const measure = () =>
    p.evaluate(() => {
      const sc = document.getElementById('techScroll'),
        { S } = window.__tidefall,
        cols = [...document.querySelectorAll('#techNodes .tcol')],
        nodes = [...document.querySelectorAll('#techNodes .tnode')],
        box = nodes.map(n => {
          const r = n.getBoundingClientRect();
          return { x: r.left, y: r.top, w: r.width, h: r.height };
        });
      let overlap = 0;
      for (let i = 0; i < box.length; i++)
        for (let j = i + 1; j < box.length; j++)
          if (
            box[i].x < box[j].x + box[j].w - 0.5 &&
            box[j].x < box[i].x + box[i].w - 0.5 &&
            box[i].y < box[j].y + box[j].h - 0.5 &&
            box[j].y < box[i].y + box[i].h - 0.5
          )
            overlap++;
      const misplaced = cols.reduce((a, c, e) => a + [...c.querySelectorAll('.tnode')].filter(n => S.TECH[n.dataset.k].era !== e).length, 0);
      const card = document.getElementById('techCard').getBoundingClientRect();
      return {
        nodes: nodes.length,
        projects: Object.keys(S.TECH).length,
        columns: cols.length,
        eras: S.ERAS.length,
        misplaced,
        overlap,
        lines: document.querySelectorAll('#techLines').length,
        inside: card.top >= 0 && card.bottom <= innerHeight + 1,
        scrollH: sc.offsetHeight,
        cardH: Math.round(card.height),
        detailH: document.getElementById('techDetail').offsetHeight,
        needs: document.querySelector('.tnode[data-k="electronics"] .tneed') ? document.querySelector('.tnode[data-k="electronics"] .tneed').innerText : '',
      };
    });
  const a = await measure();
  console.log(JSON.stringify(a));
  expect(a.nodes === a.projects && a.columns === a.eras && a.misplaced === 0, `one column per era, every project in its own era (${JSON.stringify(a)})`);
  expect(a.overlap === 0 && a.lines === 0 && a.inside, `no cards overlap, no lines, and the panel is inside the window (${JSON.stringify(a)})`);
  expect(/needs/.test(a.needs), `a locked card names what it still needs (${a.needs})`);
  await p.screenshot({ path: 'tree-1.png' });
  // point at several projects: the panel, the tree and the detail keep their size, and no card is rebuilt
  await p.evaluate(() => {
    window.__first = document.querySelector('#techNodes .tnode');
    window.__built = 0;
    new MutationObserver(m => {
      for (const r of m) if (r.type === 'childList' && r.target.id === 'techNodes') window.__built++;
    }).observe(document.getElementById('techNodes'), { childList: true });
  });
  const sizes = [];
  for (const k of ['carpentry', 'smelting', 'electronics', 'rocketry', 'logistics', 'fusion']) {
    await p.evaluate(k => {
      document.querySelector(`.tnode[data-k="${k}"]`).scrollIntoView({ block: 'center', inline: 'center' });
    }, k);
    await p.hover(`.tnode[data-k="${k}"]`);
    await p.waitForTimeout(250);
    const m = await measure();
    sizes.push(`${m.scrollH}/${m.cardH}/${m.detailH}`);
  }
  await p.evaluate(() => {
    const { st } = window.__tidefall;
    st.res.know = 5000;
    st.res.timber = 5000;
  });
  await p.waitForTimeout(900);
  const same = await p.evaluate(() => ({
    kept: window.__first === document.querySelector('#techNodes .tnode'),
    rebuilt: window.__built,
    ready: document.querySelectorAll('#techNodes .tnode.can').length,
  }));
  console.log(sizes.join(' '), JSON.stringify(same));
  expect(new Set(sizes).size === 1, `nothing changes size when a project is pointed at (${[...new Set(sizes)].join(' ')})`);
  expect(
    same.kept && same.rebuilt === 0 && same.ready > 0,
    `cards are updated in place, not rebuilt, when stock changes (${JSON.stringify(same)})`,
  );
  await p.screenshot({ path: 'tree-2.png' });
  await p.evaluate(() => {
    const sc = document.getElementById('techScroll');
    sc.scrollLeft = 99999;
    sc.scrollTop = 99999;
  });
  await p.mouse.move(700, 80);
  await p.waitForTimeout(400);
  await p.screenshot({ path: 'tree-3.png' });
}
