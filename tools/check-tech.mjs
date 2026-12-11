// Browser check: the research tree lays out left to right, shows state and cost, queues a chain, and scrolls.
export default async function (p) {
  const shot = n => p.screenshot({ path: `tech-${n}.png` });
  await p.click('#beginBtn');
  await p.waitForTimeout(300);
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.waitForTimeout(500);
  await p.keyboard.press('r');
  await p.waitForTimeout(400);
  await shot('start');
  // mid game: some known, some affordable, some not
  await p.evaluate(() => {
    const { st } = window.__tidefall;
    for (const k of ['carpentry', 'charcoal', 'mining', 'steam', 'smelting', 'rotation']) st.tech[k] = true;
    Object.assign(st.res, { know: 95, steel: 25, timber: 120, fuel: 40, ore: 60 });
  });
  await p.waitForTimeout(500);
  await p.click('.tnode[data-k="cryo"]');
  await p.waitForTimeout(400);
  console.log(
    'queued for Cryogenics:',
    await p.evaluate(() => {
      const { st } = window.__tidefall;
      return (st.research ? '[' + st.research.id + '] ' : '') + st.queue.join(' > ');
    }),
  );
  await p.hover('.tnode[data-k="cryo"]');
  await p.waitForTimeout(300);
  await shot('queued');
  console.log('detail:', (await p.evaluate(() => document.getElementById('techDetail').innerText)).replace(/\n+/g, ' / ').slice(0, 330));
  await p.click('.tnode[data-k="propulsion"]');
  await p.waitForTimeout(300);
  console.log('after taking Propulsion off:', await p.evaluate(() => window.__tidefall.st.queue.join(' > ')));
  const sc = await p.evaluate(() => {
    const s = document.getElementById('techScroll');
    s.scrollLeft = 9999;
    return [s.scrollLeft, s.scrollWidth, s.clientWidth, s.scrollHeight, s.clientHeight];
  });
  console.log('scroll [left, width, view, height, viewH]:', sc.join(' '));
  await p.mouse.move(700, 880);
  await p.waitForTimeout(300);
  await shot('right');
  await p.evaluate(() => window.__tidefall.save());
  await p.reload();
  await p.waitForTimeout(1000);
  console.log('queue survives a reload:', await p.evaluate(() => window.__tidefall.st.queue.length > 0));
}
