// A single section through a shore runs from the lip of the turf to
// low water. The two edges sharing a corner use the same bisector and
// world-space hash. Tuck it in at a headland and fill out a sheltered bay.
function coastEdges() {
  const edges = [];
  for (const t of st.list) {
    if (t.v.atSea) continue;
    const ring = S.nbrs(st, t);
    ring.forEach((sea, k) => {
      if (!sea?.v.atSea) return;
      const { x, z, ux, uz } = edgeOf(t, sea),
        mx = t.x + x,
        mz = t.z + z,
        mouth = t.river && t.down === sea.i,
        reach = placeHash(mx, mz, 91),
        phase = placeHash(mx, mz, 92) * 6.28,
        low = Math.max(S.SEA0 * H - 0.015, topY(sea) + 0.025),
        high = Math.min(topY(t) - 0.032, low + 0.21),
        rows = [];
      for (let j = 0; j <= 8; j++) {
        const u = j / 8,
          side = u < 0.5 ? -1 : 1,
          a = mx - uz * (u - 0.5),
          b = mz + ux * (u - 0.5),
          turn = ring[(k - side + 6) % 6]?.v.atSea ? side : -side,
          corner = Math.max(0, 1 - 4 * Math.min(u, 1 - u)),
          bay = turn !== side,
          tip = (bay ? 0.23 : 0.035) + placeHash(a, b, 93) * (bay ? 0.13 : 0.055),
          bend = Math.sin(Math.PI * u),
          scallop = 0.06 + 0.21 * reach + 0.075 * Math.sin(6 * u + phase) + 0.035 * Math.sin(13 * u + phase),
          width = mouth ? 0.025 : Math.max(0.024, scallop + 0.06 * bend),
          across = width * (1 - corner) + tip * corner * Math.sqrt(0.75),
          along = 0.5 * tip * corner * turn;
        rows.push({ a, b, x: a + ux * across - uz * along, z: b + uz * across + ux * along });
      }
      edges.push({ t, sea, rows, ux, uz, low, high, mouth });
    });
  }
  return edges;
}

// Pack the breaker distance, contact wash and broken sandbars into one
// mipmapped field. Stroke each contour as one path to avoid bright joins.
const coastCanvas = document.createElement('canvas');
coastCanvas.width = coastCanvas.height = 512;
const coast = new THREE.CanvasTexture(coastCanvas),
  coastSpan = 2 * (Math.sqrt(3) * NN + 2),
  surfClock = { value: 0 },
  surfDetail = { value: 1 },
  surfStorm = { value: 0 };
coast.flipY = false;
let coastDirty = true,
  coastline = [],
  coastY = 0;
function paintCoast(y) {
  const g = coastCanvas.getContext('2d'),
    n = coastCanvas.width;
  g.setTransform(n / coastSpan, 0, 0, n / coastSpan, n / 2, n / 2);
  g.globalCompositeOperation = 'copy';
  g.fillStyle = 'black';
  g.fillRect(-coastSpan / 2, -coastSpan / 2, coastSpan, coastSpan);
  g.globalCompositeOperation = 'lighter';
  g.lineJoin = g.lineCap = 'round';
  const breakers = new Path2D(),
    contact = new Path2D();
  for (const { rows, ux, uz, low, high, sea } of coastline) {
    const f = Math.max(0, Math.min(1, (high - y) / Math.max(0.001, high - low)));
    for (const [i, p] of rows.entries()) {
      const x = p.a + (p.x - p.a) * f,
        z = p.b + (p.z - p.b) * f;
      if (i) {
        breakers.lineTo(x, z);
        contact.lineTo(p.a, p.b);
      } else {
        breakers.moveTo(x, z);
        contact.moveTo(p.a, p.b);
      }
      if (i % 2 || S.depthOf(sea) !== 1) continue;
      const r = placeHash(p.a, p.b, 75),
        d = 0.23 + 0.54 * r;
      g.fillStyle = 'rgb(0,0,108)';
      g.beginPath();
      g.ellipse(p.x + ux * d, p.z + uz * d, 0.09 + 0.16 * r, 0.045 + 0.05 * r, Math.atan2(ux, -uz) + r - 0.5, 0, Math.PI * 2);
      g.fill();
    }
  }
  for (let i = 1; i <= 12; i++) {
    g.lineWidth = i * 0.123;
    g.strokeStyle = 'rgb(21,0,0)';
    g.stroke(breakers);
    if (i <= 6) {
      g.strokeStyle = 'rgb(0,42,0)';
      g.stroke(contact);
    }
  }
  coast.needsUpdate = true;
  coastY = y;
}
function paintSea(t) {
  surfClock.value = t;
  surfDetail.value = gfxAt;
  surfStorm.value = stormK;
  breeze.value = gfxAt === 0 || st.fx.calm ? 0 : st.fx.storm || st.fx.cyclone ? 2.4 : 1;
  // The little swell animates in the shader. Only move the contour when
  // a surge or a permanent rise shifts it by a fraction of a texel.
  const y = seaVis * H - 0.015;
  if (coastDirty) coastline = coastEdges();
  if (coastDirty || Math.abs(y - coastY) > 0.022) paintCoast(y);
  coastDirty = false;
}
