// Browser check: the research tree is a few staggered rows that scroll sideways, and nothing in it moves or is rebuilt when you point at a project.
import { frames, hud, until } from './wait.mjs';
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.evaluate(() => {
    const { st } = window.__tidefall;
    for (const id of ['carpentry', 'mining', 'masonry', 'charcoal']) st.tech[id] = true;
    st.res.know = 60;
  });
  await p.keyboard.press('r');
  await until(p, () => document.querySelector('#techNodes .tnode'));
  await frames(p, 2);
  const measure = () =>
    p.evaluate(() => {
      const sc = document.getElementById('techScroll'),
        nodes = [...document.querySelectorAll('#techNodes .tnode')],
        box = nodes.map(n => ({ x: n.offsetLeft, y: n.offsetTop, w: n.offsetWidth, h: n.offsetHeight }));
      const cols = {};
      for (const b of box) (cols[b.x] = cols[b.x] || []).push(b.y);
      const xs = Object.keys(cols)
        .map(Number)
        .sort((a, b) => a - b);
      let overlap = 0;
      for (let i = 0; i < box.length; i++)
        for (let j = i + 1; j < box.length; j++)
          if (
            box[i].x < box[j].x + box[j].w &&
            box[j].x < box[i].x + box[i].w &&
            box[i].y < box[j].y + box[j].h &&
            box[j].y < box[i].y + box[i].h
          )
            overlap++;
      const card = document.getElementById('techCard').getBoundingClientRect(),
        stagger = xs.slice(1).filter((x, i) => Math.min(...cols[x]) !== Math.min(...cols[xs[i]])).length;
      return {
        nodes: nodes.length,
        projects: Object.keys(window.__tidefall.S.TECH).length,
        columns: xs.length,
        tallest: Math.max(...xs.map(x => cols[x].length)),
        staggered: stagger,
        overlap,
        vscroll: sc.scrollHeight > sc.clientHeight + 1,
        wide: sc.scrollWidth > sc.clientWidth,
        inside: card.top >= 0 && card.bottom <= innerHeight,
        scrollH: sc.offsetHeight,
        cardH: Math.round(card.height),
        detailH: document.getElementById('techDetail').offsetHeight,
      };
    });
  const a = await measure();
  console.log(JSON.stringify(a));
  expect(
    a.nodes === a.projects && a.tallest <= 4 && a.columns >= 12,
    `no column is taller than four, and the tree runs sideways (${a.tallest} tall, ${a.columns} columns)`,
  );
  expect(a.staggered === a.columns - 1, `neighbouring columns sit at different heights (${a.staggered} of ${a.columns - 1})`);
  expect(
    a.overlap === 0 && !a.vscroll && a.wide && a.inside,
    `no cards overlap, nothing scrolls up and down, and the panel is inside the window (${JSON.stringify(a)})`,
  );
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
      const sc = document.getElementById('techScroll'),
        n = document.querySelector(`.tnode[data-k="${k}"]`);
      sc.scrollLeft = Math.max(0, n.offsetLeft - 300);
    }, k);
    await p.hover(`.tnode[data-k="${k}"]`);
    await frames(p, 2);
    const m = await measure();
    sizes.push(`${m.scrollH}/${m.cardH}/${m.detailH}`);
  }
  await p.evaluate(() => {
    const { st } = window.__tidefall;
    st.res.know = 5000;
    st.res.timber = 5000;
  });
  await until(p, () => document.querySelector('#techNodes .tnode.can'));
  await hud(p);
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
    document.getElementById('techScroll').scrollLeft = 99999;
  });
  await p.mouse.move(700, 80);
  await frames(p, 2);
  await p.screenshot({ path: 'tree-3.png' });
}
