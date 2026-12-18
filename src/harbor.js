// Model coordinates run out to sea along +X. Even when rails share the tile,
// the outer bent belongs to the water's edge and never moves with the shed.
function dockPlan(t) {
  const ring = S.nbrs(st, t);
  const sea = ring.find(n => n?.flooded && n.feat === 'shoal') || ring.find(n => n?.flooded);
  const turn = sea ? Math.atan2(t.z - sea.z, sea.x - t.x) : 0;
  const top = topY(t);
  // A reclaimed bay can strand an old dock. Leave a slip on dry ground.
  const dry = !sea && !ring.includes(null);
  let end = dry ? 0.7 : 1.24;
  if (sea) {
    const { x, z } = edgeOf(t, sea),
      mx = t.x + x,
      mz = t.z + z;
    const shelf = shoreWidth(0.5, placeHash(mx, mz, 91), placeHash(mx, mz, 92) * 6.28, t.river && t.down === sea.i);
    // Keep an aisle between the ladder and a boat on the same shoal.
    end = Math.min(1.305, Math.max(1.24, HEX_IN + shelf + 0.16));
  }
  const wall = !!(sea && t.levee),
    rail = !!t.rail;
  return { turn, rail, wall, dry, end, top, deck: wall ? S.WALL * H + 0.137 : 0.095 };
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
  if (dry) return;
  for (let y = deck - 0.094; y > S.SEA0 * H - top - 0.075; y -= 0.091) part(g, 'box', 0xc69a60, 0.023, 0.018, 0.154, end + 0.01, y, 0);
  if (!broken) {
    part(g, 'box', iron, 0.032, 0.222, 0.032, end - 0.065, deck + 0.15, 0.146);
    part(g, 'box', glow(0xffcf86), 0.059, 0.072, 0.059, end - 0.065, deck + 0.288, 0.146).castShadow = false;
    part(g, 'box', tar, 0.079, 0.02, 0.079, end - 0.065, deck + 0.332, 0.146);
  }
}

function fishingDock(v) {
  const g = v.g,
    plan = (v.dock = dockPlan(v.b.tile));
  const { rail, wall, deck, dry } = plan;
  jetty(g, plan, false);
  const { pine, cedar, iron, signal, patina } = DIORAMA;
  if (!rail) {
    cottage(g, -0.32, 0, 0.37, 0.326, 0.217, Math.PI / 2, 0xb08a5a, 0x3f6f8a, false);
    for (const x of [0.16, 0.38]) part(g, 'box', pine, 0.043, 0.076, 0.21, x, 0.038, 0.342);
    hull(g, 0.27, 0.1, 0.342, 0.16, 0.082, 0.39, Math.PI / 2, patina);
    for (const x of [0.18, 0.28, 0.38]) part(g, 'box', pine, 0.023, 0.012, 0.115, x, 0.157, 0.342);
    for (let i = 0; i < v.b.level; i++) part(g, 'chamfer', i % 2 ? cedar : 0xcb9855, 0.123, 0.114, 0.12, -0.22 + i * 0.142, 0.057, -0.36);
  }
  if (dry) return;
  const x = wall || rail ? 0.79 : 0.556,
    z = -0.116,
    h = deck + 0.39 + v.b.level * 0.053;
  part(g, 'box', pine, 0.071, h - deck, 0.062, x, (h + deck) / 2, z);
  beam(g, cedar, x - 0.075, h - 0.042, z, x + 0.348, h + 0.064, z, 0.047);
  beam(g, pine, x, deck + 0.13, z, x + 0.205, h + 0.025, z, 0.032);
  part(g, 'drum', iron, 0.044, 0.059, 0.044, x + 0.31, h + 0.05, z).rotation.x = Math.PI / 2;
  beam(g, iron, x + 0.334, h + 0.05, z, x + 0.334, deck + 0.22, z, 0.01);
  part(g, 'drum', signal, 0.071, 0.117, 0.071, x + 0.334, deck + 0.164, z);
  part(g, 'cyl', pine, 0.074, 0.016, 0.074, x + 0.334, deck + 0.22, z);
}
