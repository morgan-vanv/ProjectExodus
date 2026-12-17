// Browser check: the research tree lays out left to right, shows state and cost, queues a chain, and scrolls.
import { frames, hud, until } from './wait.mjs';
export default async function (p) {
  const shot = n => p.screenshot({ path: `tech-${n}.png` });
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.keyboard.press('r');
  await until(p, () => document.querySelector('#techNodes .tnode'));
  await frames(p, 2);
  await shot('start');
  // mid game: some known, some affordable, some not
  await p.evaluate(() => {
    const { st } = window.__tidefall;
    for (const k of ['carpentry', 'charcoal', 'mining', 'steam', 'smelting', 'rotation']) st.tech[k] = true;
    Object.assign(st.res, { know: 95, steel: 25, timber: 120, fuel: 40, ore: 60 });
  });
  await hud(p);
  await p.click('.tnode[data-k="cryo"]');
  await until(p, () => window.__tidefall.st.queue.length > 0);
  console.log(
    'queued for Cryogenics:',
    await p.evaluate(() => {
      const { st } = window.__tidefall;
      return (st.research ? '[' + st.research.id + '] ' : '') + st.queue.join(' > ');
    }),
  );
  await p.hover('.tnode[data-k="cryo"]');
  await until(p, () => document.getElementById('techDetail').innerText.trim());
  await shot('queued');
  console.log('detail:', (await p.evaluate(() => document.getElementById('techDetail').innerText)).replace(/\n+/g, ' / ').slice(0, 330));
  await p.click('.tnode[data-k="propulsion"]');
  await frames(p, 2);
  console.log('after taking Propulsion off:', await p.evaluate(() => window.__tidefall.st.queue.join(' > ')));
  const sc = await p.evaluate(() => {
    const s = document.getElementById('techScroll');
    s.scrollLeft = 9999;
    return [s.scrollLeft, s.scrollWidth, s.clientWidth, s.scrollHeight, s.clientHeight];
  });
  console.log('scroll [left, width, view, height, viewH]:', sc.join(' '));
  await p.mouse.move(700, 880);
  await frames(p, 2);
  await shot('right');
  await p.evaluate(() => window.__tidefall.save());
  await p.reload();
  await p.waitForFunction(() => window.__tidefall && window.__tidefall.frames > 2);
  console.log('queue survives a reload:', await p.evaluate(() => window.__tidefall.st.queue.length > 0));
}
