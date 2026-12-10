// Rules smoke test: plays islands at random, exercises every decision option, and round-trips saves. Exits non-zero on any failure.
require('../src/sim.js');
const S = Sim;
let fails = 0;
const check = (ok, msg) => { if (!ok) { fails++; console.error('FAIL', msg); } };
for (let seed = 1; seed <= 10; seed++) {
  const st = S.create(seed, Object.keys(S.MAPS)[seed % 4]);
  for (let i = 0; i < 4000; i++) {
    S.tick(st, 0.25);
    if (st.dilemma) { const n = S.EVENTS[st.dilemma.id].options.length; S.resolveDilemma(st, Math.floor(Math.random() * n)) || S.resolveDilemma(st, n - 1); }
    st.events.length = 0;
  }
  check(S.deserialize(S.serialize(st)), `save round trip, seed ${seed}`);
}
let ran = 0;
for (const id of Object.keys(S.EVENTS)) {
  const E = S.EVENTS[id];
  if (!E.decision) continue;
  for (let i = 0; i < E.options.length; i++) {
    const st = S.create(5);
    for (const k in st.res) st.res[k] = 250;
    for (const t in S.TECH) st.tech[t] = true;
    st.pop = 30; st.warm = 30;
    const put = ty => { const t = st.list.find(t => S.canPlace(st, ty, t).ok); return t && S.place(st, ty, t); };
    for (const ty of ['habitat', 'habitat', 'lab', 'mine', 'quarry', 'burner', 'camp', 'smelter']) put(ty);
    const herd = st.list.find(t => t.feat === 'herd'); if (herd) S.place(st, 'pasture', herd);
    const sea = st.list.find(t => S.canPlace(st, 'boat', t).ok); if (sea) S.place(st, 'boat', sea); const oil = st.list.find(t => S.canPlace(st, 'rig', t).ok); if (oil) S.place(st, 'rig', oil);
    const wall = st.list.find(t => S.canWork(st, 'levee', t).ok && S.nbrs(st, t).some(S.isWater)); if (wall) S.work(st, 'levee', wall);
    const reach = st.list.find(t => t.river && !t.flooded); if (reach) reach.poll = 0.5;
    for (let k = 0; k < 20; k++) S.tick(st, 0.25);
    const t = E.setup ? E.setup(st) : null;
    if (E.setup && t === false) { check(false, `${id}: no place to happen on the test island`); break; }
    st.dilemma = { id, expires: st.t + 50, ti: t ? t.i : -1 };
    if (S.whyNotDilemma(st, i)) { check(false, `${id} option ${i}: ${S.whyNotDilemma(st, i)}`); continue; }
    S.resolveDilemma(st, i);
    for (let k = 0; k < 1400; k++) S.tick(st, 0.25);
    check(S.deserialize(S.serialize(st)), `${id} option ${i}: save round trip`);
    ran++;
  }
}
// a storehouse links what stands around it; felling by hand pays 60% of the stand
{
  const st = S.create(3);
  for (const k in st.res) st.res[k] = 500;
  for (const t in S.TECH) st.tech[t] = true;
  st.pop = 40;
  let spot = null;
  for (const h of st.list) {
    if (spot || !S.canPlace(st, 'storehouse', h).ok) continue;
    const ns = S.nbrs(st, h).filter(n => n && !n.b);
    for (const a of ns) for (const b of ns) if (!spot && a !== b && !S.nbrs(st, a).includes(b) && S.canPlace(st, 'mine', a).ok && S.canPlace(st, 'smelter', b).ok) spot = { h, a, b };
  }
  check(spot, 'hub: found a line of three tiles to test on');
  if (spot) {
    const { h, a, b } = spot;
    S.place(st, 'mine', a);
    const apart = S.effect(st, 'smelter', b, 1).val;
    const rip = S.ripple(st, 'storehouse', h, 1);
    S.place(st, 'storehouse', h);
    const l1 = S.effect(st, 'smelter', b, 1);
    S.upgrade(st, h); S.upgrade(st, h);
    const l3 = S.effect(st, 'smelter', b, 1);
    check(l1.val > apart * 1.15, `hub level 1 lifts a linked smelter (${apart.toFixed(3)} to ${l1.val.toFixed(3)})`);
    check(l3.val > l1.val, 'hub level 3 lifts it further');
    check(l3.links.some(l => l.i === a.i && l.via === h.i), 'the link to the mine is reported as passing through the storehouse');
    check(rip.some(r => r.i === b.i || r.i === a.i), 'placing the storehouse shows a gain on what it would link');
    console.log(`hub: smelter ${apart.toFixed(3)} apart, ${l1.val.toFixed(3)} linked at level 1, ${l3.val.toFixed(3)} at level 3`);
  }
  const f = st.list.find(t => t.terrain === 'forest' && !t.b && t.stand > 0.9), c = S.consumable(st, f), had = st.res.timber;
  check(c && c.kind === 'forest' && c.res.timber === Math.round(S.WOOD * f.stand * S.HAND), 'felling by hand offers 60% of the stand');
  check(S.consume(st, f) && f.terrain === 'meadow' && st.res.timber > had, 'felling by hand clears the stand and pays timber');
}
// nothing is hauled to the ship until a part is commissioned, and the research queue's next cost is left alone
{
  const st = S.create(2);
  for (const k in st.res) st.res[k] = 280;
  for (const t in S.TECH) if (t !== 'grid') st.tech[t] = true;
  st.pop = 30;
  const pad = st.list.find(t => S.canPlace(st, 'pad', t).ok); S.place(st, 'pad', pad);
  const src = S.nbrs(st, pad).find(n => n && S.canPlace(st, 'burner', n).ok); if (src) S.place(st, 'burner', src);
  S.setPriority(st, 'pad', 3);
  for (let k = 0; k < 400; k++) { S.tick(st, 0.25); st.res.food = 280; }
  check(S.COMP_ORDER.every(c => !Object.keys(st.ship.comp[c].got).length), 'ship: nothing hauled while every part is on hold');
  check(S.commission(st, 'hull') && st.ship.comp.hull.on, 'ship: the hull can be commissioned');
  delete st.tech.grid; st.queue = ['grid']; st.res.know = 0; st.res.steel = 280;
  for (let k = 0; k < 800; k++) { S.tick(st, 0.25); st.res.food = 280; }
  check((st.ship.comp.hull.got.steel || 0) > 50, `ship: the hull takes steel once commissioned (${Math.round(st.ship.comp.hull.got.steel || 0)})`);
  check(st.res.steel >= S.TECH.grid.cost.steel + st.keep.steel - 1, `ship: steel for the queued project is left alone (${Math.round(st.res.steel)} kept)`);
  const boatSea = st.list.find(t => t.flooded && !t.feat && !t.b), shoal = st.list.find(t => t.feat === 'shoal' && !t.b);
  check(!S.canPlace(st, 'boat', boatSea).ok && S.canPlace(st, 'boat', shoal).ok, 'boats go on shoals and nowhere else');
  const seam = st.list.find(t => t.feat === 'coal' && !t.b);
  check(seam && S.canPlace(st, 'storehouse', seam).ok && S.effect(st, 'storehouse', seam, 1).pips.some(p => /coal seam/.test(p.text)), 'a storehouse can stand on a coal seam, with a warning');
  const f = st.list.find(t => S.canPlace(st, 'farm', t).ok), e1 = S.effect(st, 'farm', f, 1).val, e2 = S.effect(st, 'farm', f, 2).val, e3 = S.effect(st, 'farm', f, 3).val;
  check(Math.abs(e2 / e1 - 2.5) < 0.01 && Math.abs(e3 / e1 - 4.5) < 0.01, `levels are worth 1, 2.5, 4.5 (${(e2 / e1).toFixed(2)}, ${(e3 / e1).toFixed(2)})`);
}
console.log(`${ran} decision options run, ${fails} failures`);
process.exit(fails ? 1 : 0);
