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
console.log(`${ran} decision options run, ${fails} failures`);
process.exit(fails ? 1 : 0);
