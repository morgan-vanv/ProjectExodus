// Browser check: a home shows one number in the build preview, its rooms (issue #54). What its people would add to the sites
// they can walk to still counts in the ranking, and the hover card says it.
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.waitForTimeout(300);
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.waitForTimeout(400);
  const made = await p.evaluate(() => {
    const T = window.__tidefall,
      { st, S } = T;
    for (const k of Object.keys(st.res)) st.res[k] = 3000;
    const nb = t => S.nbrs(st, t).filter(Boolean);
    // a camp with a forest beside it, to give a home's people somewhere to work
    const f = st.list.find(t => S.canPlace(st, 'camp', t).ok && nb(t).some(n => n.terrain === 'forest' && !n.b));
    S.place(st, 'camp', f);
    for (const k of Object.keys(st.res)) st.res[k] = 3000;
    // a tile beside it where a home's people would add to the camp
    const h = st.list.find(t => S.canPlace(st, 'habitat', t).ok && S.siteGain(st, 'habitat', t, 1).goods > 0.04);
    window.__home = h ? h.i : -1;
    if (h) T.look(h, 8, 0.95);
    T.setTool('habitat');
    return window.__home;
  });
  expect(made >= 0, 'a camp stands with a tile beside it where a home would staff it');
  await p.waitForFunction(() => document.querySelectorAll('#labels .lab').length > 0, null, { timeout: 8000 }).catch(() => {});
  await p.waitForTimeout(500);
  const labs = await p.evaluate(() => [...document.querySelectorAll('#labels .lab')].map(l => l.innerText.replace(/\s+/g, ' ').trim()));
  expect(
    labs.length > 0 && !labs.some(l => /▲/.test(l)),
    `no home tile shows a second number for what its people add (${labs.slice(0, 8).join(' | ')})`,
  );
  // the hover card on that tile says what its people add
  const at = await p.evaluate(() => window.__tidefall.screen(window.__tidefall.st.list[window.__home]));
  await p.mouse.move(at[0] - 3, at[1] - 3);
  await p.mouse.move(at[0], at[1]);
  await p.waitForFunction(() => /Its people/i.test(document.getElementById('tip').innerText), null, { timeout: 5000 }).catch(() => {});
  const tip = await p.evaluate(() => document.getElementById('tip').innerText.replace(/\s+/g, ' '));
  expect(
    /Its people add [\d.]+ goods a minute/i.test(tip) && /Staffs/i.test(tip),
    `the hover card says what its people add (${tip.slice(0, 260)})`,
  );
}
