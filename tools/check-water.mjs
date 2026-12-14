// Browser check: fresh water is one water with one bank. A pond can be dug into any stretch of river and the river runs
// through it; a pond joins the rivers and level ponds beside it; and wherever two tiles of fresh water meet, both draw
// the same width of water across the edge they share, so their banks meet.
export default async function (p, expect) {
  await p.click('#beginBtn');
  await p.waitForTimeout(300);
  await p.click('#mapGo');
  await p.evaluate(() => window.__tidefall.settle());
  await p.waitForTimeout(400);
  const dug = await p.evaluate(() => {
    const T = window.__tidefall,
      { st, S } = T,
      nb = t => S.nbrs(st, t).filter(Boolean),
      can = t => S.canWork(st, 'pond', t).ok;
    for (const k in S.TECH) st.tech[k] = true;
    for (const k in st.res) st.res[k] = 1e6;
    const rivers = st.list.filter(t => t.river && !t.flooded && !t.b),
      refused = rivers.filter(t => !t.feat && !can(t)).length,
      // a stretch with river above and below it, a pond beside the river, a second pond beside the first, a channel off that
      mid = rivers.find(t => t.down >= 0 && st.list[t.down].river && nb(t).some(n => n.river && n.down === t.i)) || rivers[0],
      up = nb(mid).find(n => n.river && n.down === mid.i),
      below = st.list[mid.down],
      inRiver = S.work(st, 'pond', mid),
      side = rivers.flatMap(nb).find(n => !n.river && can(n) && n !== mid),
      beside = side && S.work(st, 'pond', side),
      next = side && nb(side).find(n => !n.river && can(n) && n.elev === side.elev),
      row = next && S.work(st, 'pond', next),
      cut = next && nb(next).find(n => S.canWork(st, 'channel', n).ok);
    if (cut) S.work(st, 'channel', cut);
    return {
      refused,
      inRiver,
      through: mid.terrain === 'lake' && (!up || up.down === mid.i) && (!below || !below.river || below.from === mid.i),
      beside,
      row,
    };
  });
  expect(dug.refused === 0, `a pond can be dug into any open stretch of river (${dug.refused} refused)`);
  expect(dug.inRiver && dug.through, 'a pond dug into a river has the river run in and on out of it: ' + JSON.stringify(dug));
  await p.waitForTimeout(600);
  const seen = await p.evaluate(() => {
    const T = window.__tidefall,
      { st, S, water } = T,
      fresh = t => t && !t.flooded && (t.river || t.terrain === 'lake'),
      out = { pairs: 0, joined: 0, shut: [], ragged: [], pondRiver: 0, apart: [] };
    for (const a of st.list.filter(fresh))
      for (const b of S.nbrs(st, a)) {
        if (!fresh(b) || b.i < a.i) continue;
        out.pairs++;
        const linked = water.linked(a, b);
        if (linked) out.joined++;
        if ((a.terrain === 'lake') !== (b.terrain === 'lake')) linked ? out.pondRiver++ : out.apart.push(a.i + '-' + b.i);
        if (water.wet(a, b) !== linked || water.wet(b, a) !== linked) out.shut.push(a.i + '-' + b.i);
        for (let k = -0.45; k <= 0.451; k += 0.05)
          if (water.wet(a, b, k) !== water.wet(b, a, -k)) out.ragged.push(a.i + '-' + b.i + '@' + k.toFixed(2));
      }
    return out;
  });
  expect(
    seen.joined > 0 && !seen.shut.length,
    'water crosses the edge between two tiles exactly where they are joined: ' + seen.shut.join(' '),
  );
  expect(!seen.ragged.length, 'two joined tiles draw the same width of water at the edge they share: ' + seen.ragged.slice(0, 6).join(' '));
  expect(seen.pondRiver > 0 && !seen.apart.length, 'a pond joins every river beside it: ' + seen.apart.join(' '));
}
