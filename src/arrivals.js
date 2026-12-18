// A decision belongs to a particular reach of coast. Stay on that tile or tie
// directly to its lip, even if a boat or a platform already uses the channel.
function arrivalWater(t) {
  // Prefer the camera-facing shore over a cove hidden behind the tile.
  return S.nbrs(st, t)
    .filter(n => n?.flooded)
    .sort((a, b) => (b.z - a.z) * 0.85 + (b.x - a.x) * 0.52);
}

function arrivalDecision(id, t, group) {
  if (id === 'castaways' || id === 'scholars') return landSkiff(group, t, id === 'scholars');
  if (id !== 'wreck' && id !== 'whales') return null;
  const water = new THREE.Group();
  group.add(water);
  const busy = t.b || t.platform;
  if (busy) {
    // A wreck may fall on a working site. Fit it parallel to the outer
    // edge of the same hex, away from the platform and any nearby shore.
    const sea = arrivalWater(t);
    const edge = sea.find(merchantWater) || sea[0];
    const a = edge ? Math.atan2(t.z - edge.z, edge.x - t.x) : 0;
    water.rotation.y = a;
    water.position.set(0.75 * Math.cos(a), 0, -0.75 * Math.sin(a));
    water.scale.set(0.397, 0.58, 0.62);
  } else {
    water.rotation.y = 1.35;
    // Show the broad side beyond the cliff lip. Keep the keel in the
    // marked hex and move back only if there is open water behind it.
    if (id === 'wreck') {
      const ns = S.nbrs(st, t);
      const i = ns.findIndex(n => n && !n.flooded && n.z > t.z && n.x > t.x);
      if (i >= 0 && merchantWater(ns[(i + 3) % 6])) {
        water.rotation.y = 2 * Math.PI / 3;
        water.position.set(-0.247, 0, -0.428);
      }
    }
  }
  const move = id === 'wreck' ? driftingHulk(water) : passingPod(water);
  return (time, wy) => {
    water.position.y = wy - topY(t);
    move(time);
  };
}

function landSkiff(group, t, scholars) {
  const P = DIORAMA,
    dock = t.b?.type === 'dock' ? dockPlan(t) : null;
  const sea = arrivalWater(t);
  const toward = n => Math.atan2(t.z - n.z, n.x - t.x);
  const jetty = sea.find(n => dock && toward(n) === dock.turn);
  const n = merchantWater(jetty) ? jetty : sea.find(merchantWater) || jetty || sea[0];
  const pier = dock && n === jetty && !dock.dry;
  const landing = new THREE.Group(),
    boat = new THREE.Group();
  group.add(landing);
  landing.add(boat);
  landing.rotation.y = n ? toward(n) : dock?.turn || 0;
  // A clear shelf supports the keel on two hauling skids. Where the bank
  // is steep, wooded or crossed by rail, lay alongside on a short painter.
  const up = !n || (!t.b && !t.rail && !t.river && !t.levee && !t.find && !t.feat && t.terrain === 'meadow');
  const tight = n && !merchantWater(n);
  const x = up ? 0.718 : tight ? 1.115 : pier ? dock.end + 0.254 : 1.39;
  const z = tight && !up ? 0.37 : 0;
  boat.position.set(x, 0.071, z);
  if (tight && !up) boat.scale.set(0.55, 0.77, 0.55);
  if (up) {
    for (const side of [-1, 1]) part(landing, 'box', P.pine, 0.362, 0.04, 0.066, x - 0.015, 0.02, side * 0.223);
  }
  hull(boat, 0, 0.052, 0, 0.334, 0.157, 0.862, 0, scholars ? 0x25468b : P.clay);
  for (const k of [-1, 0, 1]) part(boat, 'box', P.pine, 0.298, 0.023, 0.06, 0, 0.163, k * 0.21);
  part(boat, 'cyl', P.tar, 0.021, 0.821, 0.021, 0, 0.553, 0.107);
  if (scholars) {
    // Tarpaulin-covered chests, bound across the lid, and a violet streamer.
    for (const z of [-0.278, -0.064, 0.231]) {
      part(boat, 'chamfer', P.cedar, 0.22, 0.126, 0.157, 0, 0.233, z);
      part(boat, 'chamfer', P.chalk, 0.245, 0.071, 0.174, 0, 0.291, z);
      for (const side of [-1, 1]) part(boat, 'box', P.slate, 0.025, 0.143, 0.178, side * 0.066, 0.26, z);
    }
    beam(boat, P.pine, 0, 0.965, 0.11, 0, 0.92, -0.39, 0.025);
    part(boat, 'canvasPanel', 0xfa5ded, 0.54, 0.28, 0.21, 0, 0.813, -0.132).rotation.y = Math.PI / 2;
    part(boat, 'box', P.ember, 0.053, 0.23, 0.051, 0, 0.835, 0.062);
    part(boat, 'puff', P.ember, 0.05, 0.05, 0.05, 0, 0.998, 0.107);
  } else {
    // Partly lowered canvas and a pair of oars lashed across the stern.
    // Ease the boom out on reaches where the canvas would be edge-on.
    const heading = landing.rotation.y + Math.PI / 2 - 0.55,
      angle = Math.abs(Math.cos(heading - 0.27)) < 0.6 ? Math.PI / 2 + 0.72 : Math.PI / 2;
    beam(boat, P.pine, 0, 0.342, 0.107, 0.523 * Math.cos(angle - 0.27), 0.357, 0.107 - 0.523 * Math.sin(angle - 0.27), 0.023);
    part(boat, 'jib', 0xffedce, 0.486, 0.549, 0.29, 0, 0.348, 0.107).rotation.y = angle;
    part(boat, 'box', P.clay, 0.026, 0.084, 0.21, 0, 0.932, 0.022);
    for (const side of [-1, 1]) {
      beam(boat, P.cedar, side * 0.26, 0.213, -0.343, -side * 0.1, 0.208, 0.026, 0.021);
      part(boat, 'box', P.signal, 0.054, 0.021, 0.145, side * 0.265, 0.213, -0.349).rotation.y = side * 0.75;
    }
  }
  bake(boat, []);

  if (up) {
    bake(landing, []);
    return null;
  }
  const postX = pier ? dock.end - 0.05 : 0.825,
    postY = pier ? dock.deck : t.levee ? S.WALL * H + 0.034 : 0,
    postZ = pier ? 0.145 : 0.298;
  part(landing, 'cyl', P.pine, 0.037, 0.153, 0.037, postX, postY + 0.076, postZ);
  part(landing, 'cyl', P.linen, 0.041, 0.035, 0.041, postX, postY + 0.105, postZ);
  bake(landing, []);
  const painter = part(landing, 'box', P.chalk, 0.018, 1, 0.018, 0, 0, 0);
  return (time, wy) => {
    boat.position.y = wy - topY(t) + 0.019 * Math.sin(2.18 * time + t.i);
    boat.rotation.z = 0.046 * Math.sin(1.73 * time + t.i);
    _dir.set(x - postX, boat.position.y + 0.17 * boat.scale.y - postY - 0.106, z + 0.278 * boat.scale.z - postZ);
    painter.scale.y = _dir.length();
    painter.position.set(postX, postY + 0.106, postZ).addScaledVector(_dir, 0.5);
    painter.quaternion.setFromUnitVectors(_up, _dir.normalize());
  };
}

function driftingHulk(group) {
  const P = DIORAMA,
    wreck = new THREE.Group();
  group.add(wreck);
  hull(wreck, 0, 0, 0, 0.453, 0.284, 1.23, 0, 0x77332c);
  part(wreck, 'chamfer', P.linen, 0.318, 0.215, 0.27, 0, 0.25, -0.402);
  part(wreck, 'chamfer', P.tar, 0.358, 0.049, 0.302, 0, 0.374, -0.397).rotation.x = 0.113;
  for (const x of [-0.085, 0, 0.085]) part(wreck, 'box', P.tar, 0.052, 0.068, 0.01, x, 0.275, -0.539);
  for (const x of [-0.1, 0.087]) {
    part(wreck, 'box', P.cedar, 0.157, 0.169, 0.202, x, 0.244, -0.118);
    part(wreck, 'box', P.sandstone, 0.164, 0.177, 0.038, x, 0.244, -0.118);
  }
  beam(wreck, P.pine, 0, 0.144, 0.118, -0.19, 0.82, 0.123, 0.068);
  beam(wreck, P.sandstone, -0.21, 0.804, 0.127, -0.248, 0.914, 0.141, 0.028);
  beam(wreck, P.pine, -0.17, 0.78, 0.116, 0.389, -0.019, 0.412, 0.048);
  beam(wreck, P.cedar, -0.19, 0.757, 0.114, -0.16, 0.702, -0.39, 0.032);
  for (let i = 0; i < 4; i++) {
    const h = [0.36, 0.25, 0.32, 0.16][i];
    part(wreck, 'box', P.chalk, 0.024, h, 0.108, -0.181 + 0.27 * h, 0.72 - h * 0.42, 0.047 - 0.106 * i).rotation.z = 0.54;
  }
  beam(wreck, P.tar, -0.18, 0.163, -0.268, 0.027, 0.521, 0.104, 0.014);
  beam(wreck, P.pine, 0.018, 0.191, 0.294, 0.436, 0.127, 0.222, 0.038);
  part(wreck, 'jib', P.chalk, 0.38, 0.307, 0.273, 0.022, 0.195, 0.228).rotation.x = -0.32;
  bake(wreck, []);
  return time => {
    wreck.position.y = -0.028 + 0.018 * Math.sin(time * 1.7);
    wreck.rotation.set(0.363 + 0.039 * Math.sin(time * 1.4), 0, -0.669 + 0.049 * Math.sin(time * 1.9));
  };
}

// A tapering peduncle rises to two swept flukes. The other back stays in
// sight as the calf dips, and the spray follows the surfacing adult.
function passingPod(group) {
  const skin = 0x18294a,
    silver = 0x8aacc2;
  if (!GEO.whale) {
    GEO.whale = circleStock(10, [
      [-0.57, 0.038],
      [-0.39, 0.081],
      [-0.18, 0.135],
      [0.13, 0.192],
      [0.31, 0.168],
      [0.43, 0.112],
      [0.48, 0.04],
    ]);
    GEO.fluke = turnedStock(
      [
        [0, -0.047],
        [0.274, -0.119],
        [0.192, -0.019],
        [0.063, 0.059],
        [0, 0.046],
      ],
      [
        [-0.023, 0.8],
        [0, 1],
        [0.023, 0.75],
      ],
    );
  }
  const backs = [-1, 1].map(side => {
    const whale = new THREE.Group();
    group.add(whale);
    whale.position.set(side * 0.241, 0, -side * 0.12);
    whale.scale.setScalar(side > 0 ? 0.73 : 1);
    part(whale, 'whale', skin, 1, 1, 0.93, 0, 0, 0).rotation.x = Math.PI / 2;
    part(whale, 'whale', silver, 0.96, 0.93, 0.71, 0, -0.083, 0.025).rotation.x = Math.PI / 2;
    part(whale, 'cone', skin, 0.044, 0.148, 0.073, 0, 0.148, -0.101).rotation.x = -0.53;
    for (const sign of [-1, 1]) {
      part(whale, 'fluke', skin, 1, 1, 1, 0, 0.012, -0.56).rotation.z = sign < 0 ? Math.PI - 0.31 : 0.31;
      part(whale, 'ball', 0x344a65, 0.055, 0.035, 0.18, sign * 0.164, -0.048, 0.025).rotation.y = -0.58 * sign;
      part(whale, 'puff', 0xbcd3dc, 0.023, 0.013, 0.053, sign * 0.155, 0.058, 0.262);
    }
    bake(whale, []);
    return whale;
  });
  const spout = new THREE.Group();
  backs[0].add(spout);
  spout.position.set(0, 0.164, 0.188);
  for (let i = 0; i < 9; i++) {
    const x = 0.23 * Math.sin(i * 2.4),
      z = 0.184 * Math.cos(i * 2.4),
      y = 0.37 + 0.17 * Math.sin(i * 4.4);
    beam(spout, i % 2 ? 0xacdfef : 0xe6ffff, 0, 0, 0, x * 0.54, y * 0.8, z * 0.54, 0.027);
    part(spout, 'puff', 0xe6ffff, 0.039, 0.076, 0.039, x * 0.65, y * 0.88, z * 0.65);
    part(spout, 'puff', 0xb8ecf2, 0.027, 0.035, 0.027, x, y, z);
  }
  for (const m of spout.children) m.castShadow = false;
  bake(spout, []);
  const rings = backs.map(w => part(group, 'hoop', glow(0xafdee5), 1, 0.12, 1, w.position.x, 0.018, w.position.z));
  for (const ring of rings) ring.castShadow = false;
  return time => {
    const phase = 1.22 * time;
    for (let i = 0; i < 2; i++) {
      const f = 0.5 + 0.5 * Math.sin(phase + i * Math.PI),
        w = backs[i];
      w.position.y = -0.099 + 0.096 * f;
      w.rotation.x = 0.82 * f - 0.23;
      const width = 0.217 + 0.044 * f;
      rings[i].scale.set(width, 0.138, width * 1.63).multiplyScalar(w.scale.x);
    }
    const pulse = Math.max(0, -Math.sin(phase) * 1.41 - 0.42);
    spout.visible = pulse > 0.035;
    if (spout.visible) spout.scale.set(Math.sqrt(pulse), pulse, Math.sqrt(pulse));
  };
}
