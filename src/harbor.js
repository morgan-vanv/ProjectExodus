// Model coordinates run out to sea along +X. Even when rails share the tile,
// the outer bent belongs to the water's edge and never moves with the shed.
function dockPlan(t) {
  const ring = S.nbrs(st, t);
  // Leave room for the full upgrade envelope even before a platform is occupied.
  const open = n => n?.flooded && !n.platform && n.b?.type !== 'tidal';
  const sea = ring.find(n => open(n) && n.feat === 'shoal') || ring.find(open);
  const border = ring.indexOf(null);
  const blocked = !sea && border < 0 && ring.find(n => n.flooded);
  const target = sea || blocked;
  const turn = target ? Math.atan2(t.z - target.z, target.x - t.x) : border >= 0 ? (border * Math.PI) / 3 : 0;
  const top = topY(t);
  // A reclaimed bay can strand an old dock. Leave a slip on dry ground.
  const dry = !target && border < 0;
  let end = dry ? 0.7 : blocked ? 0.852 : 1.24;
  if (sea) {
    const { x, z } = edgeOf(t, sea),
      mx = t.x + x,
      mz = t.z + z;
    const shelf = shoreWidth(0.5, placeHash(mx, mz, 91), placeHash(mx, mz, 92) * 6.28, t.river && t.down === sea.i);
    // Keep an aisle between the ladder and a boat on the same shoal.
    end = Math.min(1.27, Math.max(1.24, HEX_IN + shelf + 0.16));
  }
  const wall = !!(target && t.levee),
    rail = !dry && !!t.rail;
  return { turn, rail, wall, dry, blocked: !!blocked, end, top, deck: wall ? S.WALL * H + 0.137 : 0.095 };
}

function jetty(g, plan, broken) {
  const { rail, wall, dry, end, top, deck } = plan;
  const { tar, pine, iron, linen, signal } = DIORAMA;
  const start = rail ? 0.65 : wall ? 0.685 : 0.13;
  const plank = i => [0xac7446, 0xbb8555, 0xa16d43, 0xb47f47][i % 4];
  // A straight stair climbs the intact cap. Beside a buffer there is only
  // room for a ship's ladder on the inner face of the wall.
  if (!rail) {
    const count = wall ? 9 : 4,
      step = (start + 0.14) / count;
    for (let i = 0; i < count; i++)
      part(g, 'box', plank(i), step - 0.004, 0.034, 0.263, -0.14 + (i + 0.5) * step, (deck * (i + 1)) / count - 0.017, 0);
    for (const s of [-1, 1]) {
      const z = s * 0.105;
      beam(g, pine, -0.14, -0.023, z, start, deck - 0.038, z, 0.044);
      if (wall) {
        for (const x of [-0.095, 0.29, 0.64]) {
          const y = (deck * (x + 0.14)) / (start + 0.14);
          part(g, 'box', pine, 0.031, y + 0.162, 0.031, x, (y + 0.162) / 2, s * 0.137);
        }
        beam(g, linen, -0.107, 0.2, s * 0.137, start, deck + 0.158, s * 0.137, 0.024);
      }
    }
  } else if (wall) {
    for (const s of [-1, 1]) part(g, 'box', iron, 0.027, deck + 0.12, 0.027, 0.666, (deck + 0.12) / 2, s * 0.086);
    for (let y = 0.08; y < deck; y += 0.09) part(g, 'box', signal, 0.025, 0.018, 0.18, 0.649, y, 0);
  }
  const span = end - start;
  if (span < 0.08) return;
  const count = Math.ceil(span / 0.088),
    pitch = span / count;
  for (let i = 0; i < count; i++) {
    const x = start + (i + 0.5) * pitch;
    if (broken && i === count - 2) continue;
    const board = part(g, 'box', plank(i), pitch - 0.004, 0.033, x > 0.913 ? 0.368 : 0.273, x, deck - 0.0165, 0);
    if (broken && i === count - 1) board.rotation.x = 0.37;
  }
  for (const s of [-1, 1]) {
    const z = s * 0.105;
    part(g, 'box', pine, span, 0.054, 0.045, (start + end) / 2, deck - 0.055, z);
    if (dry) continue;
    if (plan.blocked) {
      // The last inlet is occupied. Stop at the lip with two iron mooring bitts.
      part(g, 'cyl', tar, 0.032, 0.12, 0.032, end - 0.046, deck + 0.035, z);
      part(g, 'cyl', signal, 0.041, 0.025, 0.041, end - 0.046, deck + 0.092, z);
      continue;
    }
    const outer = end - 0.065,
      inner = 0.948;
    for (const x of [inner, outer]) {
      const bottom = BOT - top,
        high = deck + 0.048;
      part(g, 'box', tar, 0.07, high - bottom, 0.07, x, (bottom + high) / 2, s * 0.146);
      part(g, 'box', linen, 0.073, 0.016, 0.073, x, high, s * 0.146);
      if (s === 1) part(g, 'box', pine, 0.09, 0.055, 0.375, x, deck - 0.081, 0);
    }
    // Diagonal knees, then cross-bracing down the face on high shores.
    const foot = S.SEA0 * H - top - 0.075;
    beam(g, pine, inner, deck - 0.088, s * 0.151, outer, Math.max(foot, deck - 0.37), s * 0.151, 0.038);
    if (deck - foot > 0.6) beam(g, 0x925c38, outer, deck - 0.31, s * 0.15, inner, foot, s * 0.15, 0.04);
    part(g, 'box', iron, 0.02, deck - foot + 0.1, 0.02, end + 0.008, (deck + foot + 0.1) / 2, s * 0.071);
  }
  if (dry || plan.blocked) return;
  for (let y = deck - 0.094; y > S.SEA0 * H - top - 0.075; y -= 0.091) part(g, 'box', 0xc69a60, 0.023, 0.018, 0.154, end + 0.01, y, 0);
  if (!broken) {
    part(g, 'box', iron, 0.032, 0.222, 0.032, end - 0.065, deck + 0.15, 0.146);
    part(g, 'box', glow(0xffcf86), 0.059, 0.072, 0.059, end - 0.065, deck + 0.288, 0.146).castShadow = false;
    part(g, 'box', tar, 0.079, 0.02, 0.079, end - 0.065, deck + 0.332, 0.146);
  }
}

// The beach slopes beyond the hex lip. Use the built apron (including rock
// outcrops) to fit hulls to the low-water channel. Only refit after a change
// to the coast. Keep the berth fixed through waves, orbits and storms.
function harborBank(t, turn) {
  const c = Math.cos(turn),
    s = Math.sin(turn),
    geo = foreshore?.geometry,
    bank = [],
    pts = [];
  if (geo) {
    const p = geo.attributes.position,
      index = geo.index.array;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) - t.x,
        z = p.getZ(i) - t.z;
      if (x * x + z * z < 6) pts[i] = new THREE.Vector3(c * x - s * z, p.getY(i), s * x + c * z);
    }
    for (let i = 0; i < index.length; i += 3) {
      const a = pts[index[i]],
        b = pts[index[i + 1]],
        d = pts[index[i + 2]];
      if (a && b && d) bank.push(new THREE.Triangle(a, b, d));
    }
  }
  const box = new THREE.Box3();
  return (x, z, w, d) => {
    box.min.set(x - w, S.SEA0 * H - 0.075, z - d);
    box.max.set(x + w, S.SEA0 * H + 0.5, z + d);
    return !bank.some(face => box.intersectsTriangle(face));
  };
}

// A small working tender alongside the outer piles, with the painter
// running from the gunwale to the bollard. Neither joins the crane weld.
function tender(v) {
  const g = (v.tender = new THREE.Group());
  v.g.add(g);
  hull(g, 0, 0, 0, 0.145, 0.091, 0.334, 0, DIORAMA.patina);
  for (const z of [-0.088, 0, 0.082]) part(g, 'box', DIORAMA.cedar, 0.118, 0.012, 0.023, 0, 0.062, z);
  bake(g, []);
  v.painter = part(v.g, 'box', DIORAMA.linen, 0.009, 1, 0.009, 0, 0, 0);
  v.painter.castShadow = false;
}
function moorTender(v, wy) {
  const { tender: g, painter, dock } = v;
  if (g.userData.coast !== foreshore?.id || g.userData.berth === undefined) {
    g.userData.coast = foreshore?.id;
    const free = harborBank(v.b.tile, dock.turn);
    // On a shared shoal leave the middle lane open for the trawler.
    // A neighbour's platform can grow to the very edge of its own tile.
    const c = Math.cos(dock.turn),
      s = Math.sin(dock.turn);
    const sides = S.nbrs(st, v.b.tile)
      .filter(n => n && (n.platform || n.b?.type === 'tidal' || n.b?.type === 'dock'))
      .map(n => (n.x - v.b.tile.x) * s + (n.z - v.b.tile.z) * c);
    g.userData.berth = false;
    outer: for (const far of [false, true])
      for (const size of [1, 0.82, 0.68]) {
        const width = 0.078 * size,
          length = 0.196 * size;
        for (const x of far ? [1.31, 1.37] : [1.15, 1.18, 1.11, 1.298 - width])
          for (const gap of [0.21, 0.27, 0.33])
            for (const sign of [1, -1]) {
              const z = sign * (gap + length);
              if (sides.some(side => side * sign > 1) || (far && sides.length)) continue;
              if (!free(x, z, width + 0.014, length + 0.01)) continue;
              g.position.set(x, 0, z);
              g.scale.setScalar(size);
              g.rotation.y = sign > 0 ? Math.PI : 0;
              g.userData.berth = true;
              break outer;
            }
      }
  }
  g.visible = painter.visible = !!g.userData.berth;
  if (!g.visible) return;
  g.position.y = wy - dock.top + 0.018;
  const { x, y, z } = g.position,
    sign = Math.sign(z);
  const bow = z - sign * 0.16 * g.scale.x,
    gunwale = y + 0.056 * g.scale.x;
  _dir.set(dock.end - 0.065 - x, dock.deck + 0.048 - gunwale, sign * 0.146 - bow);
  painter.scale.y = _dir.length();
  painter.position.set(x, gunwale, bow).addScaledVector(_dir, 0.5);
  painter.quaternion.setFromUnitVectors(_up, _dir.normalize());
}

function fishingDock(v) {
  const g = v.g,
    plan = (v.dock = dockPlan(v.b.tile));
  const { rail, wall, deck, dry } = plan;
  jetty(g, plan, false);
  const { pine, cedar, iron, signal } = DIORAMA;
  if (!rail) {
    cottage(g, -0.32, 0, 0.37, 0.326, 0.217, Math.PI / 2, 0xb08a5a, 0x3f6f8a, false);
    for (let i = 0; i < v.b.level; i++) part(g, 'chamfer', i % 2 ? cedar : 0xcb9855, 0.123, 0.114, 0.12, -0.22 + i * 0.142, 0.057, -0.36);
  }
  if (dry || plan.blocked) return;
  tender(v);
  const x = wall || rail ? 0.79 : 0.556,
    z = -0.116,
    h = deck + 0.39 + v.b.level * 0.053;
  part(g, 'box', pine, 0.071, h - deck, 0.062, x, (h + deck) / 2, z);
  beam(g, cedar, x - 0.075, h - 0.042, z, x + 0.348, h + 0.064, z, 0.047);
  beam(g, pine, x, deck + 0.13, z, x + 0.205, h + 0.025, z, 0.032);
  part(g, 'drum', iron, 0.044, 0.059, 0.044, x + 0.31, h + 0.05, z).rotation.x = Math.PI / 2;
  // The crane is also the upgrade silhouette when a crossing displaces the shed.
  if (v.b.level >= 2) {
    part(g, 'drum', signal, 0.063, 0.107, 0.063, x, deck + 0.188, z).rotation.x = Math.PI / 2;
    part(g, 'box', iron, 0.107, 0.052, 0.093, x, h - 0.028, z);
  }
  if (v.b.level >= 3) {
    beam(g, iron, x, h, z, x, h + 0.16, z, 0.031);
    beam(g, iron, x, h + 0.16, z, x + 0.315, h + 0.062, z, 0.012);
    part(g, 'box', signal, 0.14, 0.07, 0.017, x - 0.07, h + 0.16, z);
  }
  cargoLift(v, x + 0.334, z, h + 0.05, deck + 0.22, true);
}

// Weld the cable and load last. Shorten only the cable as the winch winds in.
function cargoLift(v, x, z, high, low, fish) {
  const g = v.g,
    start = g.children.length;
  const { iron, signal, pine, linen } = DIORAMA;
  beam(g, iron, x, high, z, x, low, z, 0.01);
  if (fish) {
    part(g, 'drum', signal, 0.071, 0.117, 0.071, x, low - 0.056, z);
    part(g, 'cyl', pine, 0.074, 0.016, 0.074, x, low, z);
    part(g, 'drum', linen, 0.074, 0.025, 0.074, x, low - 0.061, z);
  } else {
    part(g, 'box', 0x8f8a78, 0.14, 0.12, 0.14, x, low - 0.06, z);
    for (const dx of [-0.04, 0.04]) part(g, 'box', signal, 0.019, 0.125, 0.145, x + dx, low - 0.06, z);
  }
  const count = g.children.slice(start).reduce((sum, m) => sum + flatGeo(m.geometry).pos.length / 3, 0);
  v.lift = { count, high, travel: high - low - 0.096, phase: 0 };
}
function windCable(p, lift) {
  for (let i = p.count - lift.count; i < p.count; i++) if (p.getY(i) < lift.high - 0.01) p.setY(i, p.getY(i) + lift.travel);
}

// The fishing fleet anchors on its own shoal. Outfit the same hull at each
// upgrade so neither the bow nor the stern grows into an adjoining pier.
function fishingBoat(v) {
  const { g, b } = v,
    { chalk, clay, patina, pine, tar, zinc, signal, iron, slate } = DIORAMA;
  const trawler = b.level >= 2,
    motor = b.level === 3;
  v.afloat = true;
  hull(g, 0, 0.036, 0, 0.295, 0.134, 0.71, Math.PI / 2, patina);
  part(g, 'chamfer', chalk, 0.17, 0.128, 0.17, -0.177, 0.187, 0);
  part(g, 'chamfer', clay, 0.206, 0.026, 0.203, -0.177, 0.259, 0);
  part(g, 'box', glow(0xffcf86), 0.02, 0.056, 0.118, -0.091, 0.209, 0).castShadow = false;
  for (const s of [-1, 1]) {
    part(g, 'box', slate, 0.11, 0.056, 0.012, -0.177, 0.208, s * 0.085);
    beam(g, tar, -0.064, 0.128, s * 0.125, 0.04, 0.73, 0, 0.008);
    for (const x of [-0.17, -0.05, 0.073]) part(g, 'puff', signal, 0.022, 0.038, 0.022, x, 0.105, s * 0.143);
    if (trawler) {
      // Outriggers, blocks and the two lines of the seine.
      beam(g, iron, -0.116, 0.13, s * 0.118, 0.048, 0.424, s * 0.254, 0.018);
      beam(g, chalk, 0.04, 0.683, 0, 0.048, 0.424, s * 0.254, 0.008);
      beam(g, tar, 0.048, 0.424, s * 0.254, -0.283, 0.13, s * 0.104, 0.008);
      part(g, 'cyl', signal, 0.023, 0.02, 0.023, 0.048, 0.424, s * 0.254).rotation.x = Math.PI / 2;
    }
  }
  part(g, 'cyl', pine, 0.016, 0.72, 0.016, 0.04, 0.47, 0);
  beam(g, pine, 0.04, 0.2, 0, 0.34, 0.22, 0.138, 0.014);
  part(g, 'box', clay, 0.09, 0.045, 0.01, 0.09, 0.8, 0);
  part(g, 'box', glow(0xffcf86), 0.03, 0.03, 0.03, 0.04, 0.85, 0).castShadow = false;
  if (motor) {
    part(g, 'cyl', tar, 0.039, 0.18, 0.039, -0.225, 0.344, 0);
    part(g, 'cyl', clay, 0.043, 0.071, 0.043, -0.225, 0.37, 0);
    part(g, 'box', zinc, 0.023, 0.135, 0.023, -0.142, 0.333, 0);
    part(g, 'box', chalk, 0.05, 0.023, 0.178, -0.142, 0.411, 0);
  }
  for (const s of [-1, 1]) beam(g, pine, -0.3, 0.12, s * 0.1, -0.3, 0.3, s * 0.1, 0.012);
  part(g, 'box', 0x60888a, 0.008, 0.13, 0.2, -0.3, 0.22, 0);
  for (let i = 0; i < 3; i++) part(g, 'puff', signal, 0.018, 0.018, 0.018, -0.3, 0.29, -0.07 + i * 0.07);
  // The jib is last in the opaque weld. Gather the canvas along the boom
  // when the crew stands down, including during a storm.
  part(g, 'jib', chalk, 0.3, 0.55, 0.3, 0.04, 0.21, 0);
  v.reef = true;
}

function wreckedBoat(g) {
  const { pine, tar, clay, linen, patina, signal } = DIORAMA;
  hull(g, 0, -0.042, 0, 0.295, 0.134, 0.71, Math.PI / 2, patina);
  part(g, 'box', linen, 0.155, 0.119, 0.17, -0.17, 0.056, 0);
  part(g, 'box', clay, 0.192, 0.023, 0.192, -0.14, 0.116, 0.02).rotation.x = 0.23;
  beam(g, pine, 0.04, 0, 0, 0.055, 0.223, 0.04, 0.027);
  beam(g, pine, -0.25, 0.047, -0.142, 0.28, 0.166, 0.03, 0.022);
  beam(g, tar, 0.055, 0.211, 0.04, 0.28, 0.166, 0.03, 0.01);
  part(g, 'jib', linen, 0.195, 0.109, 0.095, 0.053, 0.128, 0.044).rotation.x = -0.6;
  part(g, 'box', clay, 0.079, 0.034, 0.011, 0.24, 0.144, 0.033).rotation.z = 0.21;
  for (const x of [-0.16, -0.065, 0.03]) part(g, 'puff', signal, 0.024, 0.04, 0.024, x, 0.031, -0.144);
  g.rotation.x = 0.52;
}

// Share a single painted material. The target is created once, before the
// first draw, and destroyed with its parent weld.
const harborPaint = BUILDING_PAINT.clone();
harborPaint.onBeforeCompile = BUILDING_PAINT.onBeforeCompile;
harborPaint.morphTargets = true;
function harborTarget(g, pose) {
  const m = g.children.find(m => m.material === BUILDING_PAINT);
  const p = m.geometry.attributes.position.clone();
  pose(p);
  m.geometry.morphAttributes.position = [p];
  m.material = harborPaint;
  m.updateMorphTargets();
  return m.morphTargetInfluences;
}
function reefJib(p) {
  for (let i = p.count - GEO.jib.attributes.position.count; i < p.count; i++) {
    const x = p.getX(i);
    p.setY(i, 0.21 + 0.066 * (x - 0.04) + (p.getY(i) - 0.21) * 0.06);
    p.setZ(i, (x - 0.04) * 0.46 + p.getZ(i) * 0.05);
  }
}
