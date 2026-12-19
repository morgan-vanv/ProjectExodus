// The observatory is a white split shell on a brick drum. Its shutter, lens,
// ribs and barrel turn on one bearing. The glazed library stays on the ground.
GEO.observatory = new THREE.SphereGeometry(1, 18, 7, Math.PI / 2 + 0.2, Math.PI * 2 - 0.4, 0, Math.PI / 2);
function observatory(v) {
  const { g } = v,
    p = DIORAMA,
    x = -0.105,
    z = 0.02;
  part(g, 'drum', p.slate, 0.434, 0.075, 0.434, x, 0.039, z);
  part(g, 'drum', 0xbf7650, 0.36, 0.305, 0.36, x, 0.214, z);
  part(g, 'drum', p.chalk, 0.39, 0.046, 0.39, x, 0.367, z);
  part(g, 'cyl', p.patina, 0.377, 0.036, 0.377, x, 0.408, z);
  // Recesses remain dark when the crew leaves.
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5,
      c = Math.cos(a),
      s = Math.sin(a);
    const windowPart = (material, w, h, r) => {
      const pane = part(g, 'box', material, w, h, 0.02, x + r * s, 0.227, z + r * c);
      pane.rotation.y = a;
      return pane;
    };
    windowPart(p.tar, 0.108, 0.151, 0.346);
    windowPart(glow(p.ember), 0.076, 0.116, 0.359).castShadow = false;
    windowPart(p.cedar, 0.012, 0.13, 0.372);
  }
  const turret = (v.azimuth = new THREE.Group());
  g.add(turret);
  turret.position.set(x, 0.43, z);
  part(turret, 'dome', p.tar, 0.317, 0.319, 0.317, 0, 0, 0);
  part(turret, 'observatory', p.enamel, 0.351, 0.351, 0.351, 0, 0, 0);
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const arch = k => [sign * 0.072 * Math.cos(k), 0.352 * Math.sin(k), 0.346 * Math.cos(k)];
      beam(turret, p.zinc, ...arch((i * Math.PI) / 10), ...arch(((i + 1) * Math.PI) / 10), 0.017);
    }
  }
  function optic(col, r, len, h) {
    const tube = part(turret, 'cyl', col, r, len, r, 0, h * 0.6, h * 0.8);
    tube.rotation.x = Math.atan2(0.8, 0.6);
  }
  optic(p.slate, 0.054, 0.36, 0.35);
  optic(p.copper, 0.068, 0.058, 0.534);
  optic(0x175361, 0.056, 0.013, 0.568);
  optic(p.ice, 0.028, 0.007, 0.577);
  bake(turret, [], true);
  const put = seat(g, 0.376, -0.095, 0);
  put('chamfer', p.linen, 0.29, 0.25, 0.46, 0, 0.125, 0);
  put('hip', p.patina, 0.37, 0.139, 0.53, 0, 0.25, 0);
  put('box', p.pine, 0.11, 0.19, 0.023, 0, 0.097, 0.227);
  put('box', p.chalk, 0.19, 0.027, 0.084, 0, 0.213, 0.25);
  for (const offset of [-0.13, 0, 0.13]) put('box', glow(p.ember), 0.022, 0.101, 0.065, 0.146, 0.146, offset).castShadow = false;
  for (let i = 0; i < 3; i++) put('chamfer', i === 1 ? p.sandstone : p.linen, 0.16, 0.026, 0.064, 0.01 * i, 0.012, 0.29 + i * 0.088);
  for (let i = 0; i < 4; i++) {
    const a = i * 0.3 + 0.04,
      y = 0.07 + (i % 2) * 0.034;
    part(g, 'rock', i % 2 ? 0x628535 : 0x86aa44, 0.094, y, 0.086, -0.57 * Math.cos(a), y * 0.78, -0.48 * Math.sin(a));
    part(g, 'puff', i % 2 ? 0xf2c85b : 0xffebcd, 0.026, 0.022, 0.029, -0.57 * Math.cos(a), y * 1.73, -0.48 * Math.sin(a));
  }
}

// North-light assembly hall. Keep the clerestory panes on one glow material so
// the existing power and damage logic can switch the whole factory together.
function electronicsWorks(v) {
  const g = v.g,
    p = DIORAMA;
  const block = (color, w, h, d, x, y, z) => part(g, 'box', color, w, h, d, x, y, z);
  const glass = glow(0x7fe0d8);
  part(g, 'chamfer', p.slate, 0.96, 0.068, 0.77, 0, 0.034, 0);
  part(g, 'chamfer', p.enamel, 0.82, 0.28, 0.53, 0, 0.2, -0.045);
  block(p.patina, 0.826, 0.05, 0.536, 0, 0.12, -0.045);
  for (let i = 0; i < 3; i++) {
    const x = -0.27 + i * 0.27;
    block(p.tar, 0.26, 0.1, 0.51, x, 0.365, -0.045);
    block(p.patina, 0.28, 0.025, 0.56, x, 0.422, -0.045).rotation.z = 0.34;
    block(glass, 0.013, 0.078, 0.45, x + 0.134, 0.417, -0.045).castShadow = false;
    for (const z of [-0.19, -0.045, 0.1]) block(p.iron, 0.018, 0.09, 0.014, x + 0.137, 0.418, z);
  }
  for (let i = 0; i < 4; i++) {
    const x = -0.31 + i * 0.124;
    block(p.tar, 0.119, 0.118, 0.022, x, 0.237, 0.223);
    block(glass, 0.094, 0.084, 0.016, x, 0.237, 0.239).castShadow = false;
    block(p.zinc, 0.012, 0.09, 0.012, x, 0.237, 0.249);
  }
  block(p.slate, 0.238, 0.223, 0.028, 0.241, 0.173, 0.226);
  for (let i = 0; i < 5; i++) block(p.zinc, 0.19, 0.023, 0.018, 0.241, 0.098 + 0.032 * i, 0.247);
  block(p.signal, 0.285, 0.021, 0.12, 0.241, 0.296, 0.263);
  for (const x of [0.122, 0.361]) block(p.signal, 0.022, 0.082, 0.022, x, 0.107, 0.301);
  for (let i = 0; i < 3; i++) {
    block(0x297452, 0.136, 0.019, 0.09, -0.21, 0.084 + i * 0.023, 0.314);
    block(p.signal, 0.088, 0.01, 0.012, -0.21, 0.084 + i * 0.023, 0.36);
  }
  // A service tower carries the scanning dish on an independent bearing.
  part(g, 'drum', p.slate, 0.105, 0.45, 0.105, -0.38, 0.293, -0.29);
  part(g, 'drum', p.zinc, 0.112, 0.04, 0.112, -0.38, 0.512, -0.29);
  const head = (v.azimuth = new THREE.Group());
  head.position.set(-0.38, 0.536, -0.29);
  g.add(head);
  part(head, 'cyl', p.iron, 0.025, 0.129, 0.025, 0, 0.058, 0);
  part(head, 'dome', p.enamel, 0.148, 0.048, 0.148, 0, 0.147, 0).rotation.x = Math.PI + 0.76;
  beam(head, p.copper, 0, 0.146, 0, 0, 0.226, 0.078, 0.012);
  part(head, 'puff', p.signal, 0.023, 0.023, 0.023, 0, 0.226, 0.078);
  bake(head, [], true);
}

// The sheave and spokes share the production-driven spin used by the mills.
function shaftWorks(v) {
  const g = v.g,
    p = DIORAMA;
  part(g, 'chamfer', p.slate, 0.94, 0.09, 0.77, 0, 0.045, 0);
  for (let i = 0; i < 5; i++) {
    const x = -0.36 + 0.085 * i;
    part(g, 'rock', i % 2 ? p.iron : 0x837668, 0.157, 0.19 + 0.08 * Math.sin(i * 0.8), 0.244, x, 0.196, -0.143);
  }
  part(g, 'box', 0x1b1718, 0.244, 0.204, 0.052, -0.188, 0.195, 0.105);
  for (const x of [-0.32, -0.056]) {
    part(g, 'box', p.cedar, 0.045, 0.267, 0.078, x, 0.221, 0.128);
    part(g, 'box', p.tar, 0.055, 0.04, 0.084, x, 0.136, 0.128);
    for (const z of [-0.09, 0.026]) beam(g, p.pine, x, 0.342, 0.13, x, 0.434, z, 0.034);
  }
  part(g, 'box', p.sandstone, 0.355, 0.046, 0.096, -0.188, 0.342, 0.138);
  part(g, 'box', glow(p.ember), 0.048, 0.045, 0.031, -0.188, 0.296, 0.181).castShadow = false;
  for (let i = 0; i < 5; i++) part(g, 'box', p.pine, 0.226, 0.018, 0.027, -0.188, 0.1, 0.158 + i * 0.053);
  for (const x of [-0.252, -0.124]) part(g, 'box', p.zinc, 0.014, 0.014, 0.264, x, 0.115, 0.256);
  for (const x of [-0.252, -0.124])
    for (const z of [0.245, 0.336]) part(g, 'cyl', p.tar, 0.029, 0.025, 0.029, x, 0.149, z).rotation.z = Math.PI / 2;
  part(g, 'chamfer', p.iron, 0.192, 0.081, 0.156, -0.188, 0.205, 0.29);
  for (let i = 0; i < 4; i++)
    part(g, 'rock', i % 2 ? p.copper : p.clay, 0.045, 0.037, 0.046, -0.225 + 0.076 * (i % 2), 0.247, 0.26 + 0.055 * Math.floor(i / 2));
  for (const z of [-0.105, 0.17]) {
    for (const side of [-1, 1]) {
      beam(g, p.signal, 0.214 + side * 0.171, 0.09, z, 0.214 + side * 0.052, 0.777, 0.035 + (z - 0.035) * 0.4, 0.038);
      beam(g, p.cedar, 0.214 + side * 0.165, 0.13, z, 0.214 - side * 0.107, 0.438, 0.035 + (z - 0.035) * 0.7, 0.019);
    }
    beam(g, p.iron, 0.086, 0.438, 0.035 + (z - 0.035) * 0.7, 0.342, 0.438, 0.035 + (z - 0.035) * 0.7, 0.028);
  }
  part(g, 'box', p.slate, 0.268, 0.057, 0.208, 0.214, 0.745, 0.035);
  const sheave = (v.spin = new THREE.Group());
  g.add(sheave);
  sheave.position.set(0.214, 0.794, 0.16);
  part(sheave, 'cyl', p.tar, 0.124, 0.042, 0.124, 0, 0, 0).rotation.x = Math.PI / 2;
  for (let i = 0; i < 4; i++) part(sheave, 'box', p.signal, 0.219, 0.018, 0.014, 0, 0, 0.024).rotation.z = (i * Math.PI) / 4;
  part(sheave, 'cyl', p.zinc, 0.034, 0.065, 0.034, 0, 0, 0.008).rotation.x = Math.PI / 2;
  bake(sheave, [], true);
  for (const x of [0.095, 0.333]) beam(g, p.tar, x, 0.79, 0.16, x, 0.102, 0.16, 0.011);
  for (let i = 0; i < 6; i++)
    part(g, 'rock', i % 2 ? p.iron : p.sandstone, 0.077, 0.085, 0.08, 0.04 + i * 0.062, 0.129, -0.273 + 0.021 * (i % 2));
}

function furnaceWorks(v) {
  const g = v.g,
    p = DIORAMA;
  // a blast furnace of brick: a round stack that narrows upward, banded with iron, a glowing mouth, a ramp for
  // charging it, a tall chimney, slag tipped beside it and the day's ingots stacked by the door
  part(g, 'chamfer', 0x77736d, 0.82, 0.05, 0.7, 0, 0.025, 0);
  part(g, 'drum', 0x8a5a44, 0.27, 0.3, 0.27, -0.12, 0.2, 0);
  part(g, 'drum', 0x9c6a4c, 0.22, 0.26, 0.22, -0.12, 0.48, 0);
  part(g, 'drum', 0x8a5a44, 0.16, 0.14, 0.16, -0.12, 0.68, 0);
  for (const y of [0.34, 0.6]) part(g, 'cyl', 0x3f3a36, y < 0.5 ? 0.275 : 0.225, 0.025, y < 0.5 ? 0.275 : 0.225, -0.12, y, 0);
  part(g, 'box', glow(0xff8a3a), 0.16, 0.1, 0.02, -0.12, 0.13, 0.265).castShadow = false; // the mouth
  part(g, 'box', glow(0xffb44a), 0.2, 0.012, 0.16, -0.12, 0.056, 0.36).castShadow = false; // the run of hot metal
  beam(g, 0x6b4a2e, -0.62, 0.05, -0.2, -0.2, 0.7, -0.08, 0.05); // the charging ramp
  part(g, 'box', 0x7a4a38, 0.13, 0.95, 0.13, 0.26, 0.5, -0.18); // chimney
  part(g, 'box', 0x5d3a2c, 0.16, 0.04, 0.16, 0.26, 0.99, -0.18);
  for (let i = 0; i < 3; i++) part(g, 'rock', 0x4a433c, 0.1 - i * 0.02, 0.07, 0.09, 0.34 - i * 0.07, 0.07 + i * 0.03, 0.26); // slag
  for (let i = 0; i < 5; i++)
    part(g, 'box', 0xd98a5f, 0.11, 0.035, 0.05, 0.1 + (i % 2) * 0.03, 0.07 + Math.floor(i / 2) * 0.04, 0.38 - (i % 2) * 0.06); // ingots, the colour of ore
  addSmoke(v, g, 0.26, 1.02, -0.18);

  // A flue links the blast furnace and stack. The iron rails cradle the hot run.
  beam(g, p.iron, -0.12, 0.69, 0, 0.26, 0.69, -0.18, 0.093);
  for (const x of [-0.225, -0.015]) part(g, 'box', p.tar, 0.025, 0.069, 0.187, x, 0.065, 0.358);
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI) / 4;
    part(g, 'box', p.sandstone, 0.069, 0.046, 0.041, -0.12 + 0.115 * Math.cos(a), 0.123 + 0.111 * Math.sin(a), 0.263).rotation.z =
      a + Math.PI / 2;
  }
  for (const y of [0.32, 0.62, 0.88]) part(g, 'box', p.tar, 0.142, 0.023, 0.142, 0.26, y, -0.18);
  for (const y of [0.443, 0.501, 0.559]) part(g, 'box', p.copper, 0.042, 0.018, 0.22, 0.101, y, 0.015);
  part(g, 'box', p.tar, 0.112, 0.016, 0.112, 0.26, 1.01, -0.18);
}

// A site can be staffed while its ore is gone or its last input is reserved.
function siteWorking(b) {
  if (!(b.out > 0) || b.down || b.wreck || b.gone || b.storm > 0 || b.status === 'spent' || b.status === 'nothing') return false;
  // Power warnings take precedence over an empty deposit in the inspector.
  const d = DEFS[b.type];
  if (b.type === 'boat' && b.tile.feat !== 'shoal') return false;
  if (d.drains && !(b.tile.ore > 0)) return false;
  if (d.inp) for (const key in d.inp) if (S.spare(st, key) <= 1e-6) return false;
  return true;
}

// Leave the southwest edge free for level marks. The stripes sit outside
// field rows and still read on a raised, shadowed or scarred plot.
const hazardStock = {};
let hazardMeshes = {};
const hazardPose = new THREE.Matrix4();
function hazardGeometry(kind) {
  const g = new THREE.Group();
  if (kind === 'renown') {
    // Six gilt corner brackets leave the edge clear for placement lines.
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * i / 3;
      const put = seat(g, 0.902 * Math.sin(a), 0.902 * Math.cos(a), a);
      for (const side of [-1, 1])
        put('box', HONOR_GOLD, 0.215, 0.043, 0.065, side * 0.084, 0, -0.05).rotateY(side * Math.PI / 6);
    }
  } else if (kind === 'pollution') {
    for (const a of [0, Math.PI / 3, Math.PI]) {
      const put = seat(g, Math.cos(a) * 0.77, Math.sin(a) * 0.77, Math.PI / 2 - a);
      put('box', 0x3a3037, 0.458, 0.019, 0.098, 0, 0, 0);
      for (let i = -1; i <= 1; i++) put('box', 0xffbf48, 0.059, 0.01, 0.097, i * 0.128, 0.011, 0).rotateY(0.41);
    }
  } else if (kind === 'idle') {
    // A shuttered gate, with two pale battens visible above the lintel at play zoom.
    const put = seat(g, -0.378, -0.655, 0.524);
    put('box', DIORAMA.tar, 0.337, 0.156, 0.082, 0, 0.109, 0);
    put('box', DIORAMA.pine, 0.363, 0.031, 0.089, 0, 0.189, 0);
    for (const side of [-1, 1]) {
      put('box', DIORAMA.cedar, 0.039, 0.224, 0.094, side * 0.165, 0.087, 0);
      put('box', DIORAMA.linen, 0.057, 0.158, 0.102, side * 0.064, 0.13, 0);
    }
  } else if (kind === 'railCleanup') {
    // Keep warning boards flat in the two gaps between radial tracks.
    for (const side of [-1, 1]) {
      const put = seat(g, 0, side * 0.64, 0);
      put('box', 0x237867, 0.32, 0.014, 0.156, 0, 0, 0);
      for (const x of [-0.094, 0, 0.094]) put('box', 0xe0ffdc, 0.04, 0.01, 0.142, x, 0.009, 0).rotateY(0.32);
    }
  } else {
    for (const sign of [-1, 1]) {
      const put = seat(g, sign * 0.18, sign * 0.55, 0.32);
      for (const x of [-0.166, 0.166]) put('box', DIORAMA.pine, 0.04, 0.32, 0.05, x, 0.105, 0);
      put('box', 0x237867, 0.432, 0.119, 0.056, 0, 0.18, 0);
      for (const x of [-0.116, 0, 0.116]) put('box', 0xe0ffdc, 0.045, 0.123, 0.061, x, 0.18, 0).rotateZ(-0.32);
    }
  }
  bake(g, []);
  return g.children[0].geometry;
}
function hazardAt(kind, index, t, y) {
  // On protected plots the outer bands and gate must clear the coping.
  if (t.levee && (kind === 'idle' || kind === 'pollution')) y = Math.max(y, topY(t) + S.WALL * H + 0.048);
  let mesh = hazardMeshes[kind];
  if (!mesh) {
    const geo = (hazardStock[kind] ??= hazardGeometry(kind));
    mesh = hazardMeshes[kind] = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true }), st.list.length);
    mesh.frustumCulled = false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.name = kind;
    world.add(mesh);
  }
  // Update only changed slots, including those displaced when a site clears.
  const a = mesh.instanceMatrix.array,
    k = index * 16 + 12;
  if (a[k] !== Math.fround(t.x) || a[k + 2] !== Math.fround(t.z) || a[k + 1] !== Math.fround(y)) {
    mesh.setMatrixAt(index, hazardPose.makeTranslation(t.x, y, t.z));
    mesh.instanceMatrix.needsUpdate = true;
  }
}
function finishHazards(kind, count) {
  const mesh = hazardMeshes[kind];
  if (mesh) {
    mesh.visible = count > 0;
    mesh.count = count;
  }
}

// Equipment is welded with each level's fittings. The pads occupy the
// service corners, leaving the main building and the plot edge visible.
function workshopBay(g, type, high) {
  const p = DIORAMA;
  const x = high ? 0.51 : -0.51,
    z = high ? -0.38 : 0.38;
  const put = seat(g, x, z, high ? Math.PI : 0);
  put('box', p.iron, 0.253, 0.044, 0.234, 0, 0.022, 0);
  if (type === 'well' || type === 'refinery' || type === 'still' || type === 'greenhouse') {
    // Additional storage. A fill line and the valve cap distinguish liquids.
    const fuel = type === 'well' || type === 'refinery',
      h = high ? 0.41 : 0.265;
    put('hex', fuel ? p.tar : p.patina, 0.124, h, 0.124, 0, 0.04 + h / 2, 0);
    put('hex', fuel ? p.signal : p.chalk, 0.128, 0.041, 0.128, 0, h - 0.023, 0);
    put('cone', p.zinc, 0.124, 0.073, 0.124, 0, h + 0.076, 0);
    put('hex', p.copper, 0.044, 0.059, 0.044, 0, h + 0.111, 0);
    beam(g, p.copper, x, 0.098, z, x * 0.49, 0.098, z * 0.55, 0.037);
  } else if (['mine', 'pit', 'quarry', 'drill'].includes(type)) {
    // A loaded hopper on trestles. The cargo follows the site's product.
    const ore = { mine: 0x85b5b8, pit: 0x332d3a, quarry: 0xe0ccaa, drill: 0xc28f60 }[type];
    const h = high ? 0.387 : 0.244;
    for (const sign of [-1, 1]) put('box', p.pine, 0.043, h, 0.137, sign * 0.085, h / 2, 0);
    put('hip', p.slate, 0.241, 0.136, 0.21, 0, h, 0).rotateX(Math.PI);
    put('box', p.signal, 0.251, 0.041, 0.218, 0, h, 0);
    for (const sign of [-1, 1]) put('puff', ore, 0.075, sign < 0 ? 0.084 : 0.056, 0.101, sign * 0.056, h + 0.017, 0);
    put('box', p.iron, 0.25, 0.037, 0.074, 0.179, h - 0.104, 0).rotateZ(-0.21);
  } else if (type === 'sawmill' || type === 'crane' || type === 'camp') {
    // Covered timber racks or a second pallet of strapped cargo.
    const h = high ? 0.332 : 0.207;
    for (let i = 0; i < (high ? 5 : 3); i++) put('box', i % 2 ? p.sandstone : p.cedar, 0.238, 0.056, 0.201, 0, 0.071 + i * 0.059, 0);
    for (const sign of [-1, 1]) put('box', p.tar, 0.023, h, 0.209, sign * 0.069, 0.04 + h / 2, 0);
    if (type !== 'crane') put('gable', 0x456846, 0.279, 0.102, 0.251, 0, h + 0.04, 0);
  } else if (type === 'factory') {
    // Electronics works extend the same stepped, north-lit workshop roof.
    const h = high ? 0.45 : 0.261;
    put('chamfer', p.slate, 0.234, h, 0.212, 0, h / 2, 0);
    put('box', p.patina, 0.238, 0.079, 0.218, 0, h - 0.055, 0);
    put('box', p.ice, 0.178, 0.043, 0.018, 0, h - 0.053, 0.106);
    put('box', p.tar, 0.27, 0.032, 0.25, 0, h + 0.022, 0).rotateX(0.24);
  } else {
    // A lined flue on the two hot metal shops.
    const h = high ? 0.71 : 0.455;
    put('hex', type === 'arc' ? p.iron : 0x8b4730, 0.092, h, 0.092, 0, h / 2, 0);
    put('hex', p.linen, 0.095, 0.046, 0.095, 0, h - 0.101, 0);
    put('hex', p.slate, 0.109, 0.044, 0.109, 0, h, 0);
    put('hex', p.tar, 0.07, 0.011, 0.07, 0, h + 0.026, 0);
    put('box', p.iron, 0.216, 0.093, 0.098, 0.155, 0.134, 0);
  }
}

function treeNursery(g, high) {
  const x = high ? 0.553 : -0.553;
  const put = seat(g, x, -0.424, 0);
  put('box', DIORAMA.pine, 0.195, 0.15, 0.196, 0, 0.077, 0);
  put('box', DIORAMA.sandstone, 0.211, 0.038, 0.211, 0, 0.151, 0);
  for (const side of [-1, 1]) {
    const h = high ? 0.34 : 0.212;
    put('cone', side > 0 ? 0x80bc4e : 0x4c904d, 0.08, h, 0.08, 0.041 * side, 0.16 + h / 2, 0.036 * side);
  }
}

// The copper head feeds a condenser through a sloped neck. Both valves
// stay attached when the status lamp goes dark.
function distillery(g) {
  const p = DIORAMA;
  part(g, 'chamfer', p.slate, 0.881, 0.056, 0.675, 0, 0.028, 0);
  part(g, 'drum', 0x547d42, 0.226, 0.36, 0.226, -0.167, 0.231, -0.029);
  for (const y of [0.102, 0.351]) part(g, 'hex', p.linen, 0.252, 0.036, 0.252, -0.167, y, -0.029);
  part(g, 'dome', p.copper, 0.221, 0.156, 0.221, -0.167, 0.388, -0.029);
  part(g, 'hex', p.copper, 0.058, 0.144, 0.058, -0.167, 0.559, -0.029);
  beam(g, p.copper, -0.167, 0.609, -0.029, 0.252, 0.506, 0.062, 0.045);
  beam(g, p.copper, 0.252, 0.506, 0.062, 0.252, 0.31, 0.062, 0.044);
  part(g, 'drum', p.patina, 0.134, 0.301, 0.134, 0.252, 0.197, 0.062);
  for (const y of [0.113, 0.219, 0.307]) part(g, 'cyl', p.copper, 0.14, 0.032, 0.14, 0.252, y, 0.062);
  part(g, 'box', p.tar, 0.148, 0.165, 0.071, -0.167, 0.144, 0.208);
  part(g, 'box', glow(p.ember), 0.111, 0.081, 0.016, -0.167, 0.142, 0.249);
  for (const dx of [-0.029, 0.029]) part(g, 'box', p.tar, 0.012, 0.104, 0.012, dx - 0.167, 0.141, 0.257);
  for (const x of [-0.29, -0.145, 0]) part(g, 'box', p.sandstone, 0.129, 0.122, 0.142, x, 0.113, -0.257);
}

// Retain one identifying remnant in the existing rubble weld.
function brokenSite(g, type) {
  const { chalk, clay, cedar, iron, slate, patina, zinc, signal, pine, linen } = DIORAMA;
  if (type === 'habitat') {
    part(g, 'box', chalk, 0.394, 0.235, 0.085, 0, 0.114, -0.24);
    part(g, 'box', clay, 0.113, 0.37, 0.114, -0.14, 0.185, -0.217).rotation.z = -0.12;
    part(g, 'box', 0xcf5533, 0.47, 0.058, 0.34, 0.09, 0.179, -0.047).rotation.set(0.52, 0.13, 0.16);
  } else if (type === 'farm' || type === 'pasture') {
    for (const x of [-0.22, 0.22]) part(g, 'box', cedar, 0.052, 0.26, 0.052, x, 0.115, 0.365).rotation.z = x;
    beam(g, chalk, -0.23, 0.213, 0.365, 0.241, 0.067, 0.365, 0.038);
    part(g, 'cyl', chalk, 0.119, 0.34, 0.119, 0, 0.136, -0.252).rotation.z = 1.39;
    part(g, 'cone', patina, 0.147, 0.155, 0.147, -0.226, 0.18, -0.252).rotation.z = 1.39;
  } else if (type === 'pump') {
    beam(g, patina, 0.18, 0.023, -0.115, 0.18, 0.217, -0.115, 0.13);
    beam(g, patina, 0.18, 0.217, -0.115, -0.213, 0.095, -0.28, 0.12);
    part(g, 'cyl', clay, 0.083, 0.028, 0.083, 0.18, 0.226, -0.115);
  } else if (type === 'turbine' || type === 'mill' || type === 'wheel') {
    // A toppled rotor lies across the yard. One sail hangs from a broken spar.
    const wind = type === 'turbine';
    beam(g, wind ? chalk : pine, -0.34, 0.051, -0.25, 0.012, 0.209, 0.06, 0.077);
    part(g, 'hex', wind ? clay : slate, 0.085, 0.071, 0.085, 0.012, 0.232, 0.06);
    const arms = wind ? 3 : 4;
    for (let i = 0; i < arms; i++) {
      const put = seat(g, 0.012, 0.06, (i * 2 * Math.PI) / arms + 0.31);
      put('box', wind ? chalk : pine, 0.054, 0.035, 0.37, 0, 0.198, 0.195).rotateX(0.29);
      put(
        'box',
        wind ? clay : type === 'wheel' ? cedar : chalk,
        wind ? 0.064 : 0.115,
        0.043,
        wind ? 0.062 : 0.192,
        0,
        0.159,
        0.326,
      ).rotateX(0.29);
    }
  } else if (type === 'plantation' || type === 'camp' || type === 'grove' || type === 'sawmill') {
    for (let i = 0; i < 3; i++) {
      const put = seat(g, -0.24 + 0.163 * i, -0.21 + i * 0.087, 0.52 + i * 0.32);
      put('hex', pine, 0.065, 0.445, 0.065, 0, 0.098, 0).rotateX(1.41);
      put('hex', linen, 0.059, 0.018, 0.059, 0, 0.133, 0.219).rotateX(1.41);
    }
    part(g, 'gable', type === 'sawmill' ? clay : 0x456846, 0.372, 0.129, 0.307, 0.217, 0.131, 0.164).rotation.set(0.29, 0.36, -0.34);
  } else if (type === 'crane' || type === 'bore' || type === 'drill' || type === 'mine' || type === 'pit' || type === 'quarry') {
    // Bent headframe and an identifiable piece of the cargo.
    const frame = type === 'pit' || type === 'quarry' ? cedar : signal;
    for (const z of [-0.087, 0.087]) {
      beam(g, frame, -0.409, 0.095, z, 0.219, 0.258, z + 0.15, 0.043);
      beam(g, iron, 0.219, 0.258, z + 0.15, 0.38, 0.061, z + 0.15, 0.034);
    }
    for (let i = 0; i < 4; i++)
      beam(
        g,
        frame,
        -0.407 + i * 0.148,
        0.096 + i * 0.038,
        -0.087 + i * 0.037,
        -0.327 + i * 0.148,
        0.122 + i * 0.038,
        0.108 + i * 0.037,
        0.023,
      );
    part(g, 'box', type === 'pit' ? DIORAMA.tar : type === 'quarry' ? chalk : iron, 0.218, 0.15, 0.166, 0.184, 0.148, -0.182).rotation.z =
      -0.53;
  } else if (type === 'factory' || type === 'greenhouse' || type === 'pub' || type === 'capture' || type === 'dam') {
    const tint = type === 'pub' ? clay : type === 'dam' ? zinc : patina;
    for (const sign of [-1, 1]) {
      const put = seat(g, 0.192 * sign, 0.087 * sign, 0.41 * sign);
      put('box', slate, 0.323, 0.237, 0.09, 0, 0.133, 0).rotateZ(sign * 0.26);
      put('box', tint, 0.342, 0.053, 0.267, -sign * 0.017, 0.246, 0.044).rotateZ(sign * 0.26);
      for (const x of [-0.06, 0.06])
        put('box', type === 'pub' ? linen : 0x89b6ba, 0.08, 0.082, 0.101, x, 0.181 + x * sign * 0.25, 0).rotateZ(sign * 0.26);
    }
  } else if (
    type === 'still' ||
    type === 'well' ||
    type === 'refinery' ||
    type === 'cryo' ||
    type === 'treat' ||
    type === 'lab' ||
    type === 'reactor'
  ) {
    const tint = type === 'still' ? DIORAMA.copper : type === 'well' ? DIORAMA.tar : type === 'treat' ? patina : chalk;
    part(g, 'hex', slate, 0.173, 0.23, 0.173, -0.191, 0.123, -0.125).rotation.x = -0.209;
    part(g, 'dome', tint, 0.19, 0.153, 0.19, -0.191, 0.212, -0.15).rotation.z = -0.553;
    const tank = seat(g, 0.171, 0.159, 0.349);
    tank('hex', tint, 0.102, 0.451, 0.102, 0, 0.136, 0).rotateZ(1.38);
    for (const x of [-0.14, 0.14]) tank('hex', iron, 0.108, 0.037, 0.108, x, 0.136 - x * 0.193, 0).rotateZ(1.38);
  } else if (type === 'pad' || type === 'fusion' || type === 'hole' || type === 'substation' || type === 'kiln') {
    part(g, 'hex', slate, 0.223, 0.172, 0.223, 0, 0.086, 0);
    part(g, 'hex', DIORAMA.tar, 0.187, 0.06, 0.187, 0, 0.181, 0);
    for (const x of [-0.236, 0.236]) {
      beam(g, type === 'kiln' ? pine : iron, x, 0.051, -0.192, x * 0.65, 0.313, -0.046, 0.058);
      beam(g, type === 'kiln' ? cedar : DIORAMA.copper, x * 0.65, 0.313, -0.046, x * 1.46, 0.061, 0.285, 0.039);
    }
  } else if (FAMILY[type] === 'industry' || FAMILY[type] === 'power') {
    part(g, 'cyl', iron, 0.134, 0.26, 0.134, -0.172, 0.125, -0.194);
    part(g, 'cyl', slate, 0.093, 0.269, 0.093, -0.172, 0.126, -0.194);
    const stack = seat(g, 0.127, 0.063, 0.52);
    stack('cyl', zinc, 0.094, 0.487, 0.094, 0, 0.159, 0).rotateZ(1.29);
    for (const x of [-0.14, 0.14]) stack('cyl', signal, 0.099, 0.054, 0.099, x, 0.159 - x * 0.29, 0).rotateZ(1.29);
  }
}

// One folded, forked cloth across every profession. Dark binding separates it
// from light roofs and the wheat. The flag is shared, including across reloads.
const HONOR_GOLD = 0xffce47;
const honorCloth = (() => {
  const faces = [], colors = [];
  const gold = new THREE.Color(HONOR_GOLD), hem = new THREE.Color(DIORAMA.tar);
  const panels = [gold, gold.clone().multiplyScalar(0.88), gold];
  const triangle = (a, b, c, color) => {
    faces.push(a, b, c);
    for (let i = 0; i < 3; i++) colors.push(color.r, color.g, color.b);
  };
  const rows = [[0, 0, 0], [0.17, -0.024, 0.055], [0.31, 0.012, 0.014], [0.47, -0.018, -0.029]];
  const at = (i, y) => [rows[i][0], rows[i][1] + y, rows[i][2]];
  for (const side of [-1, 1]) {
    const top = i => at(i, side * 0.152), outer = i => at(i, side * 0.18);
    for (let i = 0; i < 3; i++) {
      triangle(top(i), outer(i), outer(i + 1), hem);
      triangle(top(i), outer(i + 1), top(i + 1), hem);
      triangle(at(i, 0), top(i), top(i + 1), panels[i]);
      if (i < 2) triangle(at(i, 0), top(i + 1), at(i + 1, 0), panels[i]);
    }
  }
  const geo = stockFaces(faces);
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
})();

// Local X, Z, masthead and optional foot. Leave vents and blades clear.
const honorSeats = {
  boat: [0.04, 0, 1.28, 0.78],
  rig: [-0.22, -0.16, 1.46, 0.45],
  dock: [-0.32, 0, 1.08],
  turbine: [0, -0.06, 2.2, 1.18],
  farm: [0.23, -0.43, 1.06],
  camp: [-0.26, -0.14, 0.93],
  wheel: [0, -0.58, 0.98],
  tidal: [-0.08, -0.03, 1.23, 0.44],
  dam: [0.38, 0, 1.18],
  bore: [0, 0, 1.66],
  kiln: [0.34, -0.29, 0.89],
  burner: [-0.19, 0.07, 1.02],
  smelter: [-0.22, 0.16, 1.34],
  reactor: [-0.23, 0.18, 1.22],
  oilplant: [-0.33, 0.04, 1.11],
  refinery: [0.13, 0.3, 1.22],
  umine: [-0.19, -0.1, 1.17],
};
function honorPost(v) {
  const { type, level, tile } = v.b;
  const { pine, tar, iron, copper, patina, chalk } = DIORAMA;
  const mast = new THREE.Group();
  const marine = v.dock || v.afloat || type === 'tidal';
  const rural = FAMILY[type] === 'food' || type === 'farm' || type === 'pasture';
  // Root the post at a ridge, crane, upper machinery deck or service yard.
  const homes = [[-0.18, -0.06, 1.1], [-0.337, -0.07, 1.17], [-0.11, -0.11, 1.94]];
  let [x, z, top, foot = 0] = type === 'habitat' ? homes[level - 1]
    : v.dock?.rail ? [0.79, -0.116, v.dock.deck + 1.18, v.dock.deck]
    : honorSeats[type] || (rural ? [-0.21, -0.22, 1.07] : [-0.22, -0.18, 1.18]);
  if (tile.platform && tile.flooded && type !== 'rig') {
    foot += 0.455;
    top += 0.455;
  }
  mast.position.set(x, top, z);
  const height = top - foot;
  part(mast, 'cyl', rural || marine ? pine : iron, 0.022, height, 0.022, 0, -height / 2, 0);
  part(mast, 'puff', HONOR_GOLD, 0.044, 0.06, 0.044, 0, 0.03, 0);
  if (type === 'habitat') {
    // A copper cupola cap below the pennant.
    part(mast, 'drum', chalk, 0.091, 0.098, 0.091, 0, -0.451, 0);
    part(mast, 'cone', patina, 0.12, 0.08, 0.12, 0, -0.366, 0);
  } else if (marine) {
    part(mast, 'box', pine, 0.25, 0.023, 0.028, 0, -0.37, 0);
    for (const s of [-1, 1]) beam(mast, chalk, 0, -0.225, 0, s * 0.113, -0.37, 0, 0.01);
  } else if (DEFS[type].source) {
    for (let i = 0; i < 3; i++) part(mast, 'cyl', chalk, 0.054, 0.024, 0.054, 0, -0.425 - 0.044 * i, 0);
  } else if (rural) {
    for (const s of [-1, 1]) part(mast, 'box', pine, 0.192, 0.04, 0.027, 0, -0.421, 0).rotation.z = s * 0.56;
  } else {
    part(mast, 'drum', tar, 0.074, 0.103, 0.074, 0, -0.45, 0);
    for (const y of [-0.4, -0.49]) part(mast, 'cyl', copper, 0.082, 0.026, 0.082, 0, y, 0);
  }
  bake(mast, []);
  const flag = honorCloth.clone();
  mast.add(flag);
  v.g.add(mast);
  return { mast, flag, level, top, foot };
}

function showHonor(v, size) {
  if (v.honor && (!v.b.fame || v.honor.level !== v.b.level)) {
    disposeBaked(v.honor.mast);
    v.g.remove(v.honor.mast);
    v.honor = null;
  }
  if (!v.b.fame) return;
  const { mast, flag, top, foot } = (v.honor ??= honorPost(v));
  mast.visible = !v.wrecked;
  // Keep the broad face readable around an orbit and on compact railway sites.
  const scale = 1 / size;
  const extension = Math.max(1, scale * 0.72);
  mast.scale.set(extension, extension, extension);
  mast.position.y = foot + (top - foot) * extension;
  flag.scale.setScalar(scale / extension);
  flag.position.y = -0.18 * scale / extension;
  flag.rotation.y = cam.theta - v.g.rotation.y;
  flag.rotation.z = eventMotion.matches || st.fx.calm ? 0 : 0.065 * Math.sin(time * 4 + v.b.tile.i);
}

// Nothing is attached to a hidden tile. A discovery owns its lid hinge,
// two welded meshes and short-lived fade materials until dismissal or reload.
const discoveries = new Set();
// Fade from the lit interior to clear air instead of lighting the whole tile.
const cacheGlow = (() => {
  const mesh = GEO.dome.clone();
  const vertices = mesh.attributes.position;
  const colors = [];
  for (let i = 0; i < vertices.count; i++) {
    const heat = (1 - vertices.getY(i)) ** 2;
    colors.push(heat, heat, heat);
  }
  mesh.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return mesh;
})();
function uncoverCache(t) {
  const { pine, cedar, iron, linen } = DIORAMA;
  const root = new THREE.Group(), chest = new THREE.Group(), lid = new THREE.Group();
  root.position.set(t.x, Math.max(topY(t), seaVis * H), t.z);
  root.rotation.y = cam.theta + 0.24;
  world.add(root);
  root.add(chest);
  part(chest, 'box', pine, 0.47, 0.24, 0.34, 0, 0.12, 0);
  for (let i = 0; i < 3; i++)
    part(chest, 'box', i === 1 ? 0xb77239 : cedar, 0.48, 0.067, 0.35, 0, 0.044 + i * 0.074, 0);
  part(lid, 'chamfer', cedar, 0.51, 0.07, 0.37, 0, 0.035, 0.185);
  for (const x of [-0.176, 0.176]) {
    part(chest, 'box', iron, 0.042, 0.251, 0.361, x, 0.125, 0);
    part(lid, 'box', iron, 0.042, 0.078, 0.376, x, 0.035, 0.185);
  }
  part(chest, 'box', HONOR_GOLD, 0.077, 0.084, 0.023, 0, 0.194, 0.18);
  part(chest, 'box', 0xffeb95, 0.442, 0.023, 0.31, 0, 0.241, 0);
  part(lid, 'box', linen, 0.38, 0.016, 0.28, 0, 0, 0.185);
  const wood = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true });
  for (const group of [chest, lid]) {
    bake(group, []);
    group.children[0].material = wood;
    group.children[0].castShadow = false;
    group.children[0].renderOrder = 4;
  }
  lid.position.set(0, 0.251, -0.185);
  chest.add(lid);
  const light = new THREE.MeshBasicMaterial({
    color: 0xffbb46, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
  });
  const halo = new THREE.Mesh(cacheGlow, light);
  halo.scale.set(0.26, 0.47, 0.18);
  halo.position.y = 0.25;
  chest.add(halo);
  halo.renderOrder = 5;
  const still = eventMotion.matches;
  const clods = Array.from({ length: still ? 0 : 8 }, (_, i) => {
    const m = part(root, 'puff', i % 2 ? pine : 0x965839, 1, 1, 1, 0, 0, 0);
    m.castShadow = false;
    return m;
  });
  const start = performance.now();
  discoveries.add({
    root, wood, light,
    animate(now) {
      const k = Math.max(0, now - start) / 1780;
      if (k >= 1) return false;
      const lift = still ? 1 : 1 - Math.max(0, 1 - k * 3.3) ** 3;
      const open = still ? 1 : Math.max(0, Math.min(1, (k - 0.28) * 4));
      chest.position.set(0, lift * (t.b ? 0.99 : 0.65) - 0.12, t.b ? 0.51 : 0);
      chest.scale.setScalar(0.35 + 0.65 * lift);
      lid.rotation.x = -1.86 * open * open * (3 - 2 * open);
      wood.opacity = Math.min(1, k * 12, (1 - k) * 4);
      light.opacity = wood.opacity * open * 0.64;
      for (let i = 0; i < clods.length; i++) {
        const m = clods[i], u = Math.min(1, k * (2.5 + 0.35 * (i % 3))), a = i * 2.4;
        m.visible = u < 1;
        m.position.set(Math.cos(a) * u * 0.62, u * (1 - u) * (1.5 + 0.3 * (i % 3)), Math.sin(a) * u * 0.56);
        m.scale.setScalar(0.079 * (1 - u));
        m.rotation.x = 7 * u;
      }
      return true;
    },
  });
}
function refreshDiscoveries(now) {
  for (const f of discoveries) {
    if (now !== null && f.animate(now)) continue;
    world.remove(f.root);
    disposeBaked(f.root);
    f.wood.dispose();
    f.light.dispose();
    discoveries.delete(f);
  }
}
