// Two live map layouts at every tier. Inspect the real instanced positions in a
// temporary copy of the production build. Save only local comparison sheets.
import { review } from './ocean-review.mjs';

await review(
  'dist/ocean-b/frames',
  `
  y: () => seaHeight(time),
  breakers: () => reefSurf?.userData.slots.map(s => s.t.i) || [],
  splinters: t => stars.some(m => m.t === t && m.shattered && m.splash && m.mesh.children.length > 17),
  kelp: () => ({growth: [...kelpMesh.geometry.attributes.aGrowth.array.slice(0,kelpMesh.count)],
    chips: kelpChips?.count || 0, events: kelpDrifts.size}),
  plume(t) {
    const v = views.get(t.b.id), mesh = v.silt?.mesh;
    if (!mesh?.visible) return null;
    const attr = mesh.geometry.attributes.load;
    return {version:attr.version, values:Array.from(attr.array).filter((_,i)=>i%7===0),
      bottom: Math.abs(v.dragHead.getWorldPosition(new THREE.Vector3()).y-topY(t))};
  },
  maxSurge() { seaVis = st.sea + st.surge; },
  deckY: t => views.get(t.b?.id)?.g.position.y + DECK_TOP,
  fish(tile) {
    const shoal = fishBatch.userData.slots.find(s => s.t === tile);
    if (!shoal) return [];
    const poses = fishBatch.children[0].instanceMatrix.array;
    return Array.from({ length: shoal.count }, (_, i) => {
      const at = (i + shoal.start)*16;
      return [poses[at+12], poses[at+14]];
    });
  },
`,
  run,
);

function run({ map, tier }) {
  const failures = [],
    records = [],
    check = (ok, msg) => {
      if (!ok) failures.push(msg);
    },
    btn = id => document.getElementById(id),
    gfx = btn('gfxBtn');
  for (let i = 0; i < 3 && !gfx.textContent.endsWith(tier); i++) gfx.click();
  check(gfx.textContent.endsWith(tier), 'tier');
  btn('beginBtn').click();
  document.querySelector('#mapCards [data-m="' + map + '"]').click();
  btn('mapGo').click();
  const T = window.__tidefall,
    { S, cam } = T;
  T.settle();
  step(6);
  let time = 4;
  const advance = seconds => {
    T.seek((time += seconds));
    step();
  };
  advance(0);
  const view = btn('view'),
    sheet = document.createElement('canvas'),
    ctx = sheet.getContext('2d');
  const w = 388,
    h = 280;
  sheet.width = 4 * w;
  sheet.height = 6 * h;
  // Face the coast from the water so the projected tile isn't obscured by cliffs.
  function outside(t) {
    let x = 0,
      z = 0;
    for (const n of S.nbrs(T.st, t))
      if (n && !n.flooded) {
        x += (t.x - n.x) * n.elev;
        z += (t.z - n.z) * n.elev;
      }
    return Math.hypot(x, z) > 0.01 ? Math.atan2(x, z) : 0.55;
  }
  function capture(t, label, dist = 10, yaw = outside(t), tilt = 0.65) {
    cam.target.set(t.x, t.b?.type === 'dredge' ? T.deckY(t) : S.depthOf(t) > 1 ? T.topY(t) : T.y(), t.z);
    Object.assign(cam, { dist, theta: yaw, phi: tilt });
    step(2);
    const box = view.getBoundingClientRect(),
      k = view.height / 720,
      pick = T.rayPick({ clientX: box.x + box.width / 2, clientY: box.y + box.height / 2 })?.i;
    const col = records.length % 4,
      row = Math.floor(records.length / 4);
    ctx.drawImage(view, (view.width - w * k) / 2, (view.height - h * k) / 2, w * k, h * k, col * w, row * h, w, h);
    records.push({ label, i: t.i, pick, calls: T.perf().calls });
    check(t.i === pick, label + ' pick ' + pick + ' vs ' + t.i);
  }
  const stage = (name, tile) => {
    const t = S.devOcean(T.st, name, tile);
    if (!t) throw Error('No stage ' + name + ' on ' + map);
    // Let the dev hook's temporary ring clear for clean comparison shots.
    step(10);
    return t;
  };
  const to = stage('shoalMove'),
    from = to.v.crossing.route[0];
  const progress = () => {
    const body = T.fish(to);
    check(body.length >= 3 && T.fish(from).length === 0, 'one visible school');
    const dx = to.x - from.x,
      dz = to.z - from.z;
    return body.reduce((sum, [x, z]) => sum + (x - from.x) * dx + (z - from.z) * dz, 0) / body.length / (dx * dx + dz * dz);
  };
  capture(from, 'depart', 16);
  check(progress() < 0.29, 'departure');
  advance(1.2);
  capture(to, 'swim', 16);
  check(Math.abs(progress() - 0.5) < 0.29, 'crossing');
  const hold = T.fish(to);
  step(3);
  check(JSON.stringify(hold) === JSON.stringify(T.fish(to)), 'paused school');
  T.save();
  advance(1.3);
  capture(to, 'arrive', 16);
  check(!to.v.crossing && progress() > 0.71, 'arrival');
  // Chained moves in one frame, a cooling reversal followed by a foul move.
  S.moveShoal(T.st, to, from, 'back');
  S.moveShoal(T.st, from, to, 'foul');
  step();
  advance(2.4);
  check(progress() < 0.29, 'intermediate stop');
  advance(2.5);
  check(progress() > 0.71 && !to.v.crossing, 'return');
  // Harvest a moving school and replace it with a reef while still paused.
  S.moveShoal(T.st, to, from, 'back');
  step();
  for (const id in S.TECH) T.st.tech[id] = true;
  for (const key in T.st.res) T.st.res[key] = 5000;
  check(S.consume(T.st, from) && S.work(T.st, 'reef', from), 'harvest and reseed');
  step();
  check(!from.v.crossing && from.v.shoal, 'stationary replacement reef');
  check(T.loadGame(), 'restore crossing save');
  const restored = T.st.list[to.i];
  capture(restored, 'reload', 16);
  check(!restored.v.crossing && T.fish(restored).length > 0, 'resume at destination');
  const wreck = stage('wreck');
  capture(wreck, 'wreck');
  // A wreck can appear *after* a target is selected. Directly choosing a
  // wreck with dropStar would correctly be refused by the rules.
  Object.assign(T.st.star, { ti: wreck.i, next: 0.1, steer: false });
  S.tick(T.st, 0.25);
  step();
  advance(1.2);
  advance(0.18);
  capture(wreck, 'breakup');
  check(!wreck.v.hulk && !wreck.find && T.splinters(wreck), 'breakup');
  advance(2);
  const ribs = stage('wreckReef');
  capture(ribs, 'wreckReef');
  check(ribs.wreckReef && ribs.v.shoal, 'wreck reef');
  const surge = stage('surge');
  T.maxSurge();
  advance(1);
  capture(surge, 'surge', 14);
  check(T.breakers().includes(surge.i), 'surf');
  T.st.surge = 0;
  T.maxSurge();
  const reef = stage('reef');
  capture(reef, 'reef');
  const pale = stage('bleached');
  capture(pale, 'bleached');
  const rubble = stage('deadReef');
  capture(rubble, 'deadReef');
  check(reef.v.shoal && pale.v.shoal && !rubble.v.shoal, 'reef fish');
  check(!T.breakers().length, 'calm');
  T.st.surge = S.SURGE;
  step();
  const sorted = a =>
    a
      .slice()
      .sort((a, b) => a - b)
      .join(',');
  check(
    sorted(T.breakers()) === sorted(T.st.list.filter(t => S.reefState(T.st, t) === 'living').map(t => t.i)),
    'only living reefs break waves',
  );
  T.st.surge = 0;
  capture(reef, 'play', 56);
  const bed = stage('kelp');
  capture(bed, 'kelp');
  const young = stage('kelpYoung');
  capture(young, 'kelpYoung');
  const stub = stage('kelpCut');
  capture(stub, 'kelpCut');
  const roots = () => T.st.list.filter(t => t.terrain === 'sea' && S.kelpOf(t) > 0);
  check(sorted(T.kelp().growth) === sorted(roots().map(t => Math.fround(S.kelpOf(t)))), 'kelp growth');
  check(S.consume(T.st, bed), 'cut');
  step();
  advance(0.34);
  capture(bed, 'harvest');
  check(T.kelp().chips > 0, 'cut fragments');
  advance(2);
  check(!T.kelp().chips && !T.kelp().events, 'fragment cleanup');

  const field = stage('nodules'),
    st = T.st;
  const redraw = t => {
    st.events.push({ type: 'redraw', tile: t });
    step();
  };
  delete st.tech.survey;
  redraw(field);
  capture(field, 'before survey');
  check(!field.v.nodules, 'secret field');
  st.tech.survey = true;
  redraw(field);
  capture(field, 'nodules');
  const count = field.v.nodules;
  field.ore = S.NODULES.ore / 2;
  capture(field, 'half');
  check(count > field.v.nodules && field.v.nodules > 0, 'thinning field');
  field.feat = null;
  field.ore = 0;
  st.events.push({ type: 'spent', tile: field });
  capture(field, 'spent');
  check(!field.v.nodules, 'spent field');

  const d = stage('dredge', field);
  const expectSilt = () => {
    const plume = T.plume(d),
      cells = S.plumeOf(st, 'dredge', d, d.b.level);
    check(
      plume &&
        cells.length === plume.values.length &&
        cells.every(({ t, c }, i) => Math.abs(plume.values[i] - (t.flooded ? c * d.b.out : 0)) < 0.00001),
      'plume footprint',
    );
    check(plume && plume.bottom < 0.01, 'bed contact');
    step();
    check(plume && T.plume(d)?.version === plume.version, 'paused plume');
  };
  step(5);
  capture(d, 'dredge', 12, 0.55, 0.92);
  expectSilt();
  d.b.level = 2;
  step(5);
  capture(d, 'upgrade', 17, -0.9, 0.92);
  expectSilt();
  d.b.level = 3;
  step(5);
  capture(d, 'silt', 24);
  expectSilt();
  d.b.out = 0.35;
  step();
  expectSilt();
  d.b.out = 0;
  capture(d, 'idle', 24);
  check(!T.plume(d), 'idle plume');
  check(records.length === 24, 'sheet size');

  // Verify the production events too. The dev dredge alone only has output
  // until the first rules tick, so give this one power and room for ore.
  T.newGame(st.seed, map);
  T.settle();
  step();
  const live = T.st;
  for (const id in S.TECH) live.tech[id] = true;
  for (const key in live.res) live.res[key] = 5000;
  live.pop = 200;
  live.res.ore = 0;
  const spot = live.list.find(t => S.OCEAN_STAGES.dredge.fits(live, t) && S.nbrs(live, t).filter(S.openShallow).length >= 2);
  const [kelp, power] = S.nbrs(live, spot).filter(S.openShallow);
  stage('dredge', spot);
  stage('kelp', kelp);
  delete kelp.kelpGrow; // old save
  check(S.work(live, 'platform', power) && S.place(live, 'turbine', power), 'turbine');
  step();
  check(T.kelp().growth.includes(1), 'mature legacy plant');
  S.tick(live, 0.25);
  check(
    live.events.some(e => e.type === 'kelpDied' && e.tile === kelp && e.dredge),
    'smothered',
  );
  step();
  advance(0.27);
  check(T.plume(spot) && T.kelp().chips > 0 && !kelp.kelp, 'silt and fragments');
  advance(2);
  const parent = live.list.find(t => S.openShallow(t) && S.hexDist(t, spot) > 2 && S.nbrs(live, t).some(S.openShallow));
  stage('kelp', parent);
  parent.kelpSeed = S.KELP.seed;
  S.tick(live, 0.25);
  check(
    live.events.some(e => e.type === 'kelpSpread' && e.from === parent),
    'seeded',
  );
  step();
  advance(0.94);
  check(T.kelp().chips > 0, 'seeds in transit');
  advance(2);
  check(!T.kelp().events && !T.kelp().chips, 'seed cleanup');
  return { records, failures, sheet: sheet.toDataURL('image/webp', 0.97) };
}
