// Browser check: the trading ship's card lets you pick what to buy and what to pay with, and the trade goes through.
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.waitForTimeout(300);
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.waitForTimeout(400);
  await p.evaluate(() => {
    const { st } = window.__tidefall;
    for (const id of ['mining', 'smelting', 'masonry', 'charcoal']) st.tech[id] = true;
    st.pop = 20;
    for (const k of Object.keys(st.res)) st.res[k] = 200;
    st.res.steel = 0;
    st.dilemma = { id: 'traders', expires: st.t + 75, secs: 75, ti: -1 };
  });
  await p.waitForTimeout(900);
  const chips = await p.evaluate(() => ({
    want: [...document.querySelectorAll('[data-tw]')].map(b => b.dataset.tw),
    pay: document.querySelectorAll('[data-tp]').length,
  }));
  console.log(JSON.stringify(chips));
  expect(
    chips.want.includes('steel') && chips.want.includes('food') && !chips.want.includes('know') && chips.pay === chips.want.length,
    'the card offers every good you know, and not knowledge: ' + chips.want.join(','),
  );
  await p.click('[data-tw="steel"]');
  await p.waitForTimeout(250);
  await p.click('[data-tp="timber"]');
  await p.waitForTimeout(400);
  await p.screenshot({ path: 'trade-1.png' });
  const before = await p.evaluate(() => ({
    steel: window.__tidefall.st.res.steel,
    timber: window.__tidefall.st.res.timber,
    text: (document.querySelector('#card') || document.body).innerText.replace(/\n+/g, ' / ').slice(0, 400),
  }));
  console.log(before.text);
  const btn = await p.evaluate(() => {
    const b = [...document.querySelectorAll('#card button, .card button')].find(x => /^(trade|buy)/i.test(x.textContent.trim()));
    if (b) b.click();
    return b ? b.textContent.trim() : null;
  });
  await p.waitForTimeout(500);
  const after = await p.evaluate(() => ({ steel: window.__tidefall.st.res.steel, timber: window.__tidefall.st.res.timber }));
  console.log('button:', btn, JSON.stringify(before.steel), '->', JSON.stringify(after));
  expect(
    btn && after.steel > before.steel && after.timber < before.timber,
    `buying steel with timber goes through (${before.steel} to ${after.steel} steel, ${before.timber} to ${after.timber} timber)`,
  );
}
