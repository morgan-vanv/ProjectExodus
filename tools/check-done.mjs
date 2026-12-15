// Browser check: when a project finishes, a small card under the research button says what each new thing is for, and a
// click on one puts it in hand. Labs make knowledge only into a project; the button shows how far it has come.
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
  const btn = await p.evaluate(() => document.getElementById('sKnow').textContent);
  expect(/^\d+\/\d+$/.test(btn.replace(/\s/g, '')), `the research button shows how far the project has come (${btn})`);
  await p.evaluate(() => {
    const { st } = window.__tidefall;
    st.research.got = st.research.need - 0.001;
    st.res.know = 1;
  });
  await p.waitForTimeout(1500);
  const card = await p.evaluate(() => {
    const el = document.getElementById('done');
    return { shown: !el.hidden, text: el.innerText, items: [...el.querySelectorAll('.un')].map(b => b.dataset.t) };
  });
  console.log(id, JSON.stringify(card));
  expect(card.shown && card.items.length >= 1, `a card says what the project gave (${JSON.stringify(card)})`);
  await p.screenshot({ path: 'done-1.png' });
  await p.click(`#done .un[data-t="${card.items[0]}"]`);
  await p.waitForTimeout(300);
  const held = await p.evaluate(() => ({
    on: (document.querySelector('.tool.on') || {}).dataset?.t,
    hidden: document.getElementById('done').hidden,
  }));
  expect(held.on === card.items[0] && held.hidden, `a click on one puts it in hand (${JSON.stringify(held)})`);
}
