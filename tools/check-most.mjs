// Browser check: the build preview ranks by one thing, what the colony would make, and says so. A sawmill on the forest a
// camp is working is not one of the places that make the most; its tile shows what it would take, and the tip says why.
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.waitForTimeout(300);
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.waitForTimeout(400);
  const made = await p.evaluate(() => {
    const T = window.__tidefall,
      { st, S } = T;
    for (const id of ['carpentry', 'charcoal']) st.tech[id] = true;
    const fill = () => {
      for (const k of Object.keys(st.res)) st.res[k] = 3000;
    };
    const nb = t => S.nbrs(st, t).filter(Boolean);
    // a camp with one forest beside it, and open ground beside it too
    fill();
    const f = st.list.find(
      t =>
        S.canPlace(st, 'camp', t).ok &&
        nb(t).some(n => n.terrain === 'forest' && S.canPlace(st, 'sawmill', n).ok) &&
        nb(t).some(n => n.terrain === 'meadow' && S.canPlace(st, 'sawmill', n).ok),
    );
    if (!f) throw Error('No legal camp with adjoining forest and meadow sawmill sites');
    S.place(st, 'camp', f);
    st.pop = 20;
    fill();
    window.__wood = nb(f).find(n => n.terrain === 'forest' && !n.b && S.canPlace(st, 'sawmill', n).ok).i;
    window.__open = nb(f).find(n => n.terrain === 'meadow' && !n.b && !n.river && S.canPlace(st, 'sawmill', n).ok).i;
    T.look(f, 8, 0.95);
    T.setTool('sawmill');
    return [window.__wood, window.__open];
  });
  expect(made[0] >= 0 && made[1] >= 0, 'a camp stands between a forest and open ground');
  await p.waitForTimeout(1500);
  const g = await p.evaluate(() => {
    const { st, S } = window.__tidefall;
    const a = S.siteGain(st, 'sawmill', st.list[window.__wood], 1),
      b = S.siteGain(st, 'sawmill', st.list[window.__open], 1);
    return { wood: a.net, open: b.net, fells: a.rows.some(r => r.fells && r.n < 0) };
  });
  expect(
    g.open > g.wood && g.fells,
    `a sawmill on open ground makes the colony more than one on the camp's forest (${g.open.toFixed(2)} against ${g.wood.toFixed(2)})`,
  );
  const labs = await p.evaluate(() =>
    [...document.querySelectorAll('#labels .lab')].map(l => ({ cls: l.className, text: l.innerText.replace(/\s+/g, ' ') })),
  );
  const most = labs.filter(l => /\bbest\b/.test(l.cls));
  expect(
    most.length > 0 && most.every(l => /most/i.test(l.text)) && !labs.some(l => /★|best/i.test(l.text)),
    `the top tiles say "most", and nothing says "best" (${most.map(l => l.text).join(' | ')})`,
  );
  const neg = labs.filter(l => /\bneg\b/.test(l.cls));
  expect(
    neg.length > 0 && neg.every(l => /^−/.test(l.text)),
    `a tile that would cost the colony output says so without hovering (${neg.map(l => l.text).join(' | ')})`,
  );
  // the tip on the forest tile says what it takes, and what the measure leaves out
  const at = await p.evaluate(() => window.__tidefall.screen(window.__tidefall.st.list[window.__wood]));
  await p.mouse.move(at[0] - 3, at[1] - 3);
  await p.mouse.move(at[0], at[1]);
  await p.waitForFunction(() => /Takes/i.test(document.getElementById('tip').innerText), null, { timeout: 5000 }).catch(() => {});
  const tip = await p.evaluate(() => document.getElementById('tip').innerText.replace(/\s+/g, ' '));
  expect(
    /Adds/i.test(tip) && /Takes/i.test(tip) && /fells this forest/.test(tip) && /In all/i.test(tip),
    `the tip says what building there adds and what it takes away (${tip.slice(0, 260)})`,
  );
  expect(/Output only/.test(tip) && /Not pollution/.test(tip), 'and says what it does not count');
  await p.screenshot({ path: 'dist/most.png' });
}
