// Browser check: the trading ship's card lets you pick what to buy and what to pay with, and the trade goes through.
import { hud, shows, until } from './wait.mjs';
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.evaluate(() => {
    const { st } = window.__tidefall;
    for (const id of ['mining', 'smelting', 'masonry', 'charcoal']) st.tech[id] = true;
    st.pop = 20;
    for (const k of Object.keys(st.res)) st.res[k] = 200;
    st.res.steel = 0;
    st.dilemma = { id: 'traders', expires: st.t + 75, secs: 75, ti: -1 };
  });
  await until(p, () => document.querySelector('#tWant option'));
  const goods = await p.evaluate(() => ({
    want: [...document.querySelectorAll('#tWant option')].map(o => o.value).filter(Boolean),
    pay: [...document.querySelectorAll('#tPay option')].map(o => o.value).filter(Boolean).length,
  }));
  console.log(JSON.stringify(goods));
  expect(
    goods.want.includes('steel') && goods.want.includes('food') && !goods.want.includes('know') && goods.pay === goods.want.length,
    'the card offers every good you know, and not knowledge: ' + goods.want.join(','),
  );
  await p.selectOption('#tWant', 'steel');
  await p.selectOption('#tPay', 'timber');
  // type an amount, and it stays put while the game runs on
  await p.fill('#tQty', '7');
  await hud(p, 3); // the card is drawn afresh on these
  const typed = await p.evaluate(() => ({ v: document.getElementById('tQty').value, focus: document.activeElement.id }));
  expect(typed.v === '7' && typed.focus === 'tQty', `a typed amount survives the card refreshing (${JSON.stringify(typed)})`);
  await p.screenshot({ path: 'trade-1.png' });
  const before = await p.evaluate(() => ({
    steel: window.__tidefall.st.res.steel,
    timber: window.__tidefall.st.res.timber,
    text: (document.querySelector('#card') || document.body).innerText.replace(/\n+/g, ' / ').slice(0, 400),
  }));
  console.log(before.text);
  const leave0 = await p.evaluate(() => document.getElementById('tLeave').textContent);
  expect(leave0 === "Don't trade, let them leave", `before a trade, leaving says so (${leave0})`);
  const btn = await p.evaluate(() => {
    const b = [...document.querySelectorAll('#card button, .card button')].find(x => /^(trade|buy)/i.test(x.textContent.trim()));
    if (b) b.click();
    return b ? b.textContent.trim() : null;
  });
  await until(p, s => window.__tidefall.st.res.steel !== s, before.steel);
  const after = await p.evaluate(() => ({ steel: window.__tidefall.st.res.steel, timber: window.__tidefall.st.res.timber }));
  console.log('button:', btn, JSON.stringify(before.steel), '->', JSON.stringify(after));
  expect(
    btn && Math.round(after.steel - before.steel) === 7 && after.timber < before.timber,
    `buying steel with timber goes through (${before.steel} to ${after.steel} steel, ${before.timber} to ${after.timber} timber)`,
  );
  await shows(p, '#tLeave', /Done trading/);
  const leave1 = await p.evaluate(() => document.getElementById('tLeave').textContent);
  expect(leave1 === 'Done trading, let them leave', `after a trade, it says done (${leave1})`);
}
