// Rules smoke test: plays islands at random, exercises every decision option, and round-trips saves. Exits non-zero on any failure.
require('../src/sim.js');
const S = Sim;
let fails = 0;
const check = (ok, msg) => { if (!ok) { fails++; console.error('FAIL', msg); } };
for (let seed = 1; seed <= 10; seed++) {
  const st = S.create(seed, Object.keys(S.MAPS)[seed % 4]); S.settle(st);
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
    const st = S.create(5); S.settle(st);
    for (const k in st.res) st.res[k] = 250;
    for (const t in S.TECH) st.tech[t] = true;
    st.pop = 30; st.warm = 30;
    const put = ty => { const t = st.list.find(t => S.canPlace(st, ty, t).ok); return t && S.place(st, ty, t); };
    for (const ty of ['habitat', 'habitat', 'lab', 'mine', 'quarry', 'burner', 'burner', 'camp', 'smelter', 'farm', 'farm']) put(ty);
    put('coalplant'); put('nuclear'); // one of the engines, grown into a nuclear plant
    for (const k in st.res) st.res[k] = 250;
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
  const st = S.create(3); S.settle(st);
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
// boats, seams, and the data behind clusters and neighbours
{
  const st = S.create(2); S.settle(st);
  for (const k in st.res) st.res[k] = 280;
  for (const t in S.TECH) st.tech[t] = true;
  st.pop = 30;
  const boatSea = st.list.find(t => t.flooded && !t.feat && !t.b), shoal = st.list.find(t => t.feat === 'shoal' && !t.b);
  check(!S.canPlace(st, 'boat', boatSea).ok && S.canPlace(st, 'boat', shoal).ok, 'boats go on shoals and nowhere else');
  const seam = st.list.find(t => t.feat === 'coal' && !t.b);
  check(seam && S.canPlace(st, 'storehouse', seam).ok && S.effect(st, 'storehouse', seam, 1).pips.some(p => /coal seam/.test(p.text)), 'a storehouse can stand on a coal seam, with a warning');
  const f = st.list.find(t => S.canPlace(st, 'farm', t).ok), e1 = S.effect(st, 'farm', f, 1).val, e2 = S.effect(st, 'farm', f, 2).val, e3 = S.effect(st, 'farm', f, 3).val;
  check(Math.abs(e2 / e1 - 2) < 0.01 && Math.abs(e3 / e1 - 3) < 0.01, `levels are worth 1, 2, 3 (${(e2 / e1).toFixed(2)}, ${(e3 / e1).toFixed(2)})`);
}
// growing a site is never worth less than its extra crews: level 2 and 3 give at least 2 and 3 times level 1 in the same spot
{
  const st = S.create(4); S.settle(st);
  for (const k in st.res) st.res[k] = 500;
  for (const t in S.TECH) st.tech[t] = true;
  st.pop = 60;
  const got = [];
  for (const ty of Object.keys(S.DEFS)) {
    const d = S.DEFS[ty];
    if (ty === 'storehouse' || !(d.out || S.SOURCES.includes(ty) || ty === 'habitat')) continue;
    // a refit is measured where its first site could stand; a site that must stand beside another, wherever the ground allows
    let root = ty; while (S.DEFS[root].from) root = S.DEFS[root].from;
    const fits = t => { const c = S.canPlace(st, root, t); return c.ok || /^Must stand beside/.test(c.why || ''); };
    const spots = st.list.filter(fits).map(t => [t, S.effect(st, ty, t, 1).potential]).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]);
    if (!spots.length) { check(false, `levels: nowhere to test a ${d.name}`); continue; }
    const [t, v1] = spots[0], v2 = S.effect(st, ty, t, 2).potential, v3 = S.effect(st, ty, t, 3).potential;
    check(v2 >= v1 * 1.95 && v3 >= v1 * 2.9, `levels: ${d.name} gives ${(v2 / v1).toFixed(2)} and ${(v3 / v1).toFixed(2)} times at levels 2 and 3`);
    got.push(ty);
  }
  console.log(`levels: ${got.length} kinds of site checked`);
}
// a project, and what it unlocks, may only cost goods that its own line of research can make
{
  const before = id => { const out = new Set(), visit = k => { out.add(k); S.TECH[k].pre.forEach(visit); }; visit(id); return out; };
  const makeable = (r, line) => !S.RES[r].tech || S.RES[r].tech.some(t => line.has(t));
  for (const id of Object.keys(S.TECH)) {
    const line = before(id), own = new Set(line); own.delete(id);
    for (const r of Object.keys(S.TECH[id].cost)) check(makeable(r, own), `research: ${S.TECH[id].name} costs ${r}, which nothing before it unlocks`);
    for (const [ty, d] of Object.entries(S.DEFS)) if (d.tech === id) for (const r of Object.keys(d.cost).concat(Object.keys(d.inp || {}))) check(makeable(r, line), `research: ${S.TECH[id].name} unlocks the ${d.name}, which needs ${r}`);
    for (const [k, L] of Object.entries(S.LANDWORK)) if (L.tech === id) for (const r of Object.keys(L.cost)) check(makeable(r, line), `research: ${S.TECH[id].name} unlocks ${L.name}, which needs ${r}`);
  }
  // the queue starts what it can, and does not wait behind a project that is short of goods
  const st = S.create(6); S.settle(st);
  st.res.know = 500; st.res.timber = 0;
  S.queueResearch(st, 'carpentry'); S.queueResearch(st, 'charcoal');
  check(st.research && st.research.id === 'charcoal' && st.queue[0] === 'carpentry', 'queue: skips a project it cannot pay for and starts the next');
  const blk = S.queueBlock(st);
  check(blk && blk.id === 'carpentry' && blk.short.includes('timber'), 'queue: says which project is waiting and on what');
}
// clusters: three touching sites of a family form one, five raise it, and members that do not touch still count as neighbours
{
  const st = S.create(3); S.settle(st);
  for (const k in st.res) st.res[k] = 900;
  for (const t in S.TECH) st.tech[t] = true;
  st.pop = 60;
  // a row of five that never touches itself except end to end, from the first start that allows one
  let chain = [];
  for (const start of st.list.filter(t => S.canPlace(st, 'lab', t).ok)) {
    chain = [start];
    while (chain.length < 5) { const nx = S.nbrs(st, chain[chain.length - 1]).find(n => n && S.canPlace(st, 'lab', n).ok && !chain.includes(n) && !chain.slice(0, -1).some(c => S.nbrs(st, c).includes(n))); if (!nx) break; chain.push(nx); }
    if (chain.length === 5) break;
  }
  check(chain.length === 5, 'clusters: found a row of five tiles for labs');
  const seen = [];
  for (const t of chain) { S.place(st, 'lab', t); S.tick(st, 0.25); for (const e of st.events) if (e.type === 'combo') seen.push(e.name); st.events.length = 0; }
  check(seen.join() === 'Campus,Academy', `clusters: a row of labs becomes a Campus at three and an Academy at five (${seen.join()})`);
  const two = S.effect(st, 'lab', chain[0], 1);
  check(two.pips.some(p => p.cluster) && two.val > 0.1 * (1 + 0.25 * S.ADJ) + 0.01, 'clusters: the end lab counts the labs it does not touch');
  check(st.bld.filter(b => b.type === 'lab').every(b => b.status !== 'unplugged' && b.status !== 'nopower'), 'clusters: campus labs need no power');
  check(S.deserialize(S.serialize(st)), 'clusters: save round trip');
  // every liked pair is in the table once, and every family member is a real site
  for (const f of Object.values(S.FAMILIES)) for (const ty of f.types) check(S.DEFS[ty], `clusters: ${ty} is a real site`);
  for (const [a, b] of S.PAIRS) check(S.DEFS[a] && S.DEFS[b], `neighbours: ${a} and ${b} are real sites`);
  // event costs grow with the colony
  const small = S.create(1), large = S.create(1); S.settle(small); S.settle(large); large.pop = 48;
  check(S.optCost(large, S.EVENTS.storm.options[0]).timber > S.optCost(small, S.EVENTS.storm.options[0]).timber, 'events: costs scale with the colony');
  for (const [id, E] of Object.entries(S.EVENTS)) if (E.decision) { const last = E.options[E.options.length - 1]; check(!last.need && !Object.keys(S.optCost(large, last)).length, `events: the last option of ${id} is always open`); }
}
// the zero start: nothing and nobody until a tree is felled and the first habitat stands; no ending but death
{
  const st = S.create(8);
  check(st.pop === 0 && st.res.timber === 0 && st.res.food === 0 && st.bld.length === 0, 'start: nothing and nobody');
  S.tick(st, 5); check(st.t === 0 && !st.over, 'start: the clock waits for the first habitat');
  const farm = st.list.find(t => t.terrain === 'meadow' && !t.flooded && !t.river && !t.feat); check(!S.canPlace(st, 'farm', farm).ok && !S.canPlace(st, 'habitat', farm).ok, 'start: nothing can be built with empty hands');
  const wood = st.list.find(t => S.consumable(st, t) && S.consumable(st, t).kind === 'forest'); S.consume(st, wood);
  check(st.res.timber >= S.DEFS.habitat.cost.timber, 'start: one felled forest pays for a habitat');
  check(!S.canPlace(st, 'farm', farm).ok, 'start: the habitat comes first');
  check(!!S.place(st, 'habitat', farm) && st.landed && st.pop === S.ARRIVE && st.res.food === S.RATIONS, 'start: the first habitat brings its people and their rations');
  S.tick(st, 1); check(st.t === 1, 'start: the clock runs once they land');
  st.pop = 120; st.house = 200; for (let i = 0; i < 400 && !st.over; i++) { st.res.food = 300; S.tick(st, 1); }
  check(!st.over, 'endless: a large, fed colony never ends the game by itself');
  console.log('start: zero start and endless play checked');
}
// lineages: a refit keeps the site and its level, a beside-build needs its neighbour, and big plants reach further
{
  const st = S.create(3); S.settle(st);
  for (const k in st.res) st.res[k] = 300;
  for (const t in S.TECH) if (t !== 'grid') st.tech[t] = true;
  st.pop = 60;
  for (const [ty, d] of Object.entries(S.DEFS)) {
    if (d.from) check(S.DEFS[d.from] && S.NEXT[d.from].includes(ty), `lineage: ${ty} refits a real site`);
    if (d.beside) for (const x of d.beside) check(S.DEFS[x], `lineage: ${ty} stands beside a real site`);
    check(!d.tech || S.TECH[d.tech], `lineage: ${ty} is unlocked by a real project`);
  }
  // camp to sawmill to mill, in place
  const spot = st.list.filter(t => S.canPlace(st, 'camp', t).ok).sort((a, b) => S.effect(st, 'camp', b, 1).val - S.effect(st, 'camp', a, 1).val)[0];
  const camp = S.place(st, 'camp', spot); S.upgrade(st, spot);
  const id = camp.id, v0 = S.effect(st, 'camp', spot, 2).val;
  check(!S.canPlace(st, 'sawmill', st.list.find(t => !t.b && !t.flooded && t.terrain === 'meadow')).ok, 'lineage: a sawmill needs a camp under it');
  check(!!S.place(st, 'sawmill', spot) && spot.b.id === id && spot.b.type === 'sawmill' && spot.b.level === 2, 'lineage: a camp refits into a sawmill on the same tile, keeping its level');
  const v1 = S.effect(st, 'sawmill', spot, 2).val;
  check(v1 > v0 * 1.5, `lineage: the sawmill cuts much more than the camp (${(v0 * 60).toFixed(1)} to ${(v1 * 60).toFixed(1)} a minute)`);
  check(st.stats.reached.sawmill && S.tierOfType('mill') === 3 && S.tierOfType('fusion') === 4, 'lineage: tiers are counted');
  // a plantation must stand beside the timber line
  const lone = st.list.find(t => S.DEFS.plantation.on.includes(t.terrain) && !t.b && !t.river && !t.feat && !S.nbrs(st, t).some(n => n && n.b));
  const near = S.nbrs(st, spot).find(n => n && !n.b && S.DEFS.plantation.on.includes(n.terrain) && !n.river && !n.feat);
  check(lone && !S.canPlace(st, 'plantation', lone).ok, 'lineage: a plantation alone is refused');
  check(!near || S.canPlace(st, 'plantation', near).ok, 'lineage: a plantation beside a sawmill is allowed');
  // a coal plant reaches two tiles; a steam engine only one
  const lone2 = t => !S.powerAt(st, t).length && !S.within(st, t, 3).some(n => n.b && S.SOURCES.includes(n.b.type));
  const site = st.list.find(t => S.canPlace(st, 'burner', t).ok && lone2(t) && S.within(st, t, 2).some(n => S.hexDist(n, t) === 2 && S.canPlace(st, 'lab', n).ok));
  check(!!site, 'power: found room to test reach');
  const eng = S.place(st, 'burner', site);
  const two = S.within(st, site, 2).find(n => S.hexDist(n, site) === 2 && S.canPlace(st, 'lab', n).ok);
  const lab = two && S.place(st, 'lab', two);
  check(lab && S.effect(st, 'lab', two, 1).unplugged, 'power: a steam engine does not reach two tiles');
  check(!!S.place(st, 'coalplant', site) && eng.type === 'coalplant' && !S.effect(st, 'lab', two, 1).unplugged, 'power: a coal plant does');
  st.res.fuel = 300; S.recompute(st); for (let k = 0; k < 20; k++) S.tick(st, 0.25);
  check(lab.out > 0 && st.power.supply >= 30, `power: the lab two tiles away runs (${st.power.supply.toFixed(0)} supply)`);
  // nuclear burns uranium, and a meltdown can happen
  st.res.uranium = 50; check(!!S.place(st, 'nuclear', site), 'power: a coal plant refits into a nuclear plant'); S.recompute(st);
  for (let k = 0; k < 40; k++) S.tick(st, 0.25);
  check(st.res.uranium < 50 && st.power.supply >= 90, `power: the nuclear plant burns uranium (${st.res.uranium.toFixed(2)} left, ${st.power.supply.toFixed(0)} supply)`);
  check(st.list.some(t => t.feat === 'uranium'), 'map: uranium seams are laid down');
  const sc = S.rating(st);
  check(sc.parts.some(p => p.label === 'Built up the lines' && p.pts > 0) && sc.score > 0, `score: building up the lines counts (${sc.score})`);
  console.log(`lineage: camp ${(v0 * 60).toFixed(1)} → sawmill ${(v1 * 60).toFixed(1)} timber a minute at level 2; score ${sc.score} ${sc.title}`);
}
// what each person adds to the warming: less in better homes, and less with enough clean power for them
{
  const st = S.create(4); S.settle(st);
  for (const k in st.res) st.res[k] = 300;
  for (const t in S.TECH) if (t !== 'grid') st.tech[t] = true;
  const home = st.bld.find(b => b.type === 'habitat'); st.pop = 6; S.recompute(st);
  const w0 = S.warming(st).people, r0 = home.rooms;
  check(S.place(st, 'apartments', home.tile) && home.type === 'apartments', 'homes: a habitat refits into apartments');
  S.recompute(st); const w1 = S.warming(st).people, r1 = home.rooms;
  check(r1 > r0 * 1.8 && w1 < w0 * 0.75, `homes: apartments hold more and their people warm less (rooms ${r0} to ${r1}, ${(w0 * 60).toFixed(3)} to ${(w1 * 60).toFixed(3)} a minute)`);
  for (const k in st.res) st.res[k] = 300;
  check(S.place(st, 'arcology', home.tile) && home.type === 'arcology', 'homes: apartments refit into an arcology');
  S.recompute(st); const w2 = S.warming(st).people;
  check(w2 < w1 * 0.6, `homes: an arcology's people warm less again (${(w2 * 60).toFixed(3)} a minute)`);
  // clean power per person: a wind turbine helps a little, a lot of clean power helps a lot, steam engines not at all
  const before = S.footprint(st).power;
  const eng = st.list.find(t => S.canPlace(st, 'burner', t).ok); S.place(st, 'burner', eng); st.pop = 6; S.recompute(st);
  check(Math.abs(S.footprint(st).power - before) < 1e-9, 'power: a steam engine does not cut the footprint');
  const site = st.list.find(t => S.canPlace(st, 'turbine', t).ok && t.elev >= 6) || st.list.find(t => S.canPlace(st, 'turbine', t).ok); S.place(st, 'turbine', site); S.recompute(st);
  const fpw = S.footprint(st);
  check(fpw.power < 1 && fpw.power >= 1 - S.CLEAN_CUT, `power: clean power cuts the footprint (${fpw.perHead.toFixed(2)} clean power a head, footprint ×${fpw.power.toFixed(2)})`);
  st.pop = 200; S.recompute(st);
  check(S.footprint(st).power > fpw.power, 'power: the same clean power spread over more people cuts less');
  console.log(`footprint: habitat ${(w0 * 60).toFixed(3)}, apartments ${(w1 * 60).toFixed(3)}, arcology ${(w2 * 60).toFixed(3)} warming a minute for 6 people`);
}
console.log(`${ran} decision options run, ${fails} failures`);
process.exit(fails ? 1 : 0);
