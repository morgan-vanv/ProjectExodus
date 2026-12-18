// Browser check: when a project finishes, a card in the news column says what each new thing is for, covers none of the
// panels on the left, and a click on one puts it in hand.
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.waitForTimeout(300);
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.waitForTimeout(500);
  const id = await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    for (const k of Object.keys(st.res)) st.res[k] = Math.max(st.res[k], 200);
    S.place(
      st,
      'lab',
      st.list.find(t => S.canPlace(st, 'lab', t).ok),
    );
    st.res.know = 0; // nothing banked: the project fills only from the lab
    const k = Object.keys(S.TECH).find(k => !S.whyNotResearch(st, k) && Object.values(S.DEFS).some(d => d.tech === k));
    S.startResearch(st, k);
    return k;
  });
  await p.waitForTimeout(600);
  const btn = await p.evaluate(() => document.getElementById('techBtn').innerText);
  expect(
    btn.toLowerCase().includes((await p.evaluate(k => window.__tidefall.S.TECH[k].name, id)).toLowerCase()),
    `the research button names the project in hand (${btn})`,
  );
  await p.evaluate(() => window.__tidefall.S.devFinish(window.__tidefall.st));
  await p.waitForTimeout(1500);
  const card = await p.evaluate(() => {
    const el = document.getElementById('done');
    const a = el.getBoundingClientRect(),
      over = [...document.querySelectorAll('#lefttop > *')]
        .filter(n => n.offsetParent)
        .map(n => n.getBoundingClientRect())
        .some(b => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom);
    return { shown: !el.hidden, over, text: el.innerText, items: [...el.querySelectorAll('.un')].map(b => b.dataset.t) };
  });
  console.log(id, JSON.stringify(card));
  expect(card.shown && card.items.length >= 1, `a card says what the project gave (${JSON.stringify(card)})`);
  expect(!card.over, 'the card covers none of the panels on the left');
  await p.screenshot({ path: 'done-1.png' });
  await p.click(`#done .un[data-t="${card.items[0]}"]`);
  await p.waitForTimeout(300);
  const held = await p.evaluate(() => ({
    on: window.__tidefall.tray.tool, // what is in hand, whether or not the tray shows it
    hidden: document.getElementById('done').hidden,
  }));
  expect(held.on === card.items[0] && held.hidden, `a click on one puts it in hand (${JSON.stringify(held)})`);
}
