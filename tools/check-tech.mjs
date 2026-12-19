// Browser check: the research tree lays out left to right, shows state and cost, queues a chain, and scrolls.
import { hud, until } from './wait.mjs';
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.keyboard.press('r');
  await until(p, () => document.querySelector('#techNodes .tnode'));
  // mid game: some known, some affordable, some not
  await p.evaluate(() => {
    const { st } = window.__tidefall;
    for (const k of ['carpentry', 'charcoal', 'mining', 'steam', 'smelting', 'rotation']) st.tech[k] = true;
    Object.assign(st.res, { know: 95, steel: 25, timber: 120, fuel: 40, ore: 60 });
  });
  await hud(p);
  await p.click('.tnode[data-k="cryo"]');
  await until(p, () => window.__tidefall.st.queue.length > 0);
  const chain = await p.evaluate(() => window.__tidefall.st.queue.slice());
  expect(
    chain.length > 2 && chain[chain.length - 1] === 'cryo',
    `clicking Cryogenics queues it after what it waits on (${chain.join(' > ')})`,
  );
  await p.hover('.tnode[data-k="cryo"]');
  await until(p, () => document.getElementById('techDetail').innerText.trim());
  const detail = (await p.evaluate(() => document.getElementById('techDetail').innerText)).replace(/\n+/g, ' / ');
  expect(
    /Cryogenics/.test(detail) && /Queued/.test(detail) && /COSTS/.test(detail),
    `its detail names it, its place in the queue and its cost (${detail.slice(0, 160)})`,
  );
  // a project with something queued behind it comes off with what waits on it
  const before = chain[chain.length - 2];
  await p.click(`.tnode[data-k="${before}"]`);
  await until(p, () => !window.__tidefall.st.queue.includes('cryo'));
  const after = await p.evaluate(() => window.__tidefall.st.queue.slice());
  expect(!after.includes(before) && !after.includes('cryo'), `taking ${before} off takes Cryogenics with it (${after.join(' > ')})`);
  const sc = await p.evaluate(() => {
    const s = document.getElementById('techScroll');
    s.scrollLeft = 9999;
    return [s.scrollLeft, s.scrollWidth, s.clientWidth, s.scrollHeight, s.clientHeight];
  });
  expect(sc[1] > sc[2] && sc[0] > 0 && sc[3] <= sc[4], `the tree scrolls sideways and not down (${sc.join(' ')})`);
  await p.evaluate(() => window.__tidefall.save());
  await p.reload();
  await p.waitForFunction(() => window.__tidefall && window.__tidefall.frames > 2);
  expect(await p.evaluate(n => window.__tidefall.st.queue.length === n, after.length), 'the queue survives a reload');
}
