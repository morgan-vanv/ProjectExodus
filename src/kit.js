// Shared model stock. Dimensions match box, cyl and gable so the same placement,
// welding and shadow code works for both the cut and the plain pieces.
const DIORAMA = Object.freeze({
  chalk: 0xf3e7c8,
  linen: 0xd7c6a1,
  sandstone: 0xc69869,
  slate: 0x425467,
  tar: 0x29323b,
  pine: 0x765039,
  cedar: 0xac633d,
  clay: 0xc54f35,
  copper: 0xd18548,
  patina: 0x388d87,
  iron: 0x596974,
  zinc: 0x94acb3,
  enamel: 0xe0ece6,
  signal: 0xe7a831,
  ember: 0xffbd62,
  ice: 0x96edf0,
});

// Stack convex rings in increasing y. Seen from above, the outline runs clockwise.
// Separate face vertices keep hard edges when the stock is welded or scaled.
function turnedStock(outline, levels) {
  const p = [],
    n = outline.length;
  const rings = levels.map(([y, radius]) => outline.map(([x, z]) => [x * radius, y, z * radius]));
  for (let k = 1; k < rings.length; k++) {
    const low = rings[k - 1],
      high = rings[k];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      p.push(low[i], high[i], high[j], low[i], high[j], low[j]);
    }
  }
  const bottom = rings[0],
    top = rings[rings.length - 1];
  for (let i = 1; i < n - 1; i++) p.push(bottom[0], bottom[i], bottom[i + 1], top[0], top[i + 1], top[i]);
  return stockFaces(p);
}
function stockFaces(points) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
  g.computeVertexNormals();
  return g;
}
function circleStock(count, levels) {
  const ring = Array.from({ length: count }, (_, i) => {
    const a = (i * Math.PI * 2) / count;
    return [Math.cos(a), Math.sin(a)];
  });
  return turnedStock(ring, levels);
}
Object.assign(GEO, {
  // A bunch of wheat tied near the base. The open foot sits inside its row.
  wheat: (() => {
    const rim = [[-1, 0], [0, -1], [1, 0], [0, 1]];
    const root = rim.map(([x, z]) => [x * 0.47, 0, z * 0.47]);
    const ears = rim.map(([x, z]) => [x, 0.69 + 0.1 * z, z]);
    const left = [-0.71, 0.93, 0.12], right = [0.52, 1, -0.19], fork = [0, 0.79, 0];
    const faces = [ears[1], left, fork, ears[1], fork, right, ears[3], right, fork, ears[3], fork, left];
    for (let i = 0; i < 4; i++) {
      const n = (i + 1) % 4;
      faces.push(root[i], ears[i], ears[n], root[i], ears[n], root[n], ears[i], i === 0 || i === 3 ? left : right, ears[n]);
    }
    return stockFaces(faces);
  })(),
  // A gently banked field with a broader yard behind the rows.
  field: turnedStock(
    [
      [-0.33, -0.63],
      [0.39, -0.65],
      [0.66, -0.32],
      [0.739, -0.025],
      [0.656, 0.353],
      [0.408, 0.668],
      [-0.342, 0.68],
      [-0.624, 0.386],
      [-0.734, -0.009],
      [-0.652, -0.34],
    ],
    [
      [-0.5, 1],
      [0.5, 0.945],
    ],
  ),
  chamfer: turnedStock(
    [
      [-0.43, -0.5],
      [0.43, -0.5],
      [0.5, -0.43],
      [0.5, 0.43],
      [0.43, 0.5],
      [-0.43, 0.5],
      [-0.5, 0.43],
      [-0.5, -0.43],
    ],
    [
      [-0.5, 1],
      [0.41, 1],
      [0.5, 0.9],
    ],
  ),
  drum: circleStock(10, [
    [-0.5, 0.9],
    [-0.43, 1],
    [0.43, 1],
    [0.5, 0.9],
  ]),
  hip: (() => {
    const a = [-0.5, 0, -0.5],
      b = [0.5, 0, -0.5],
      c = [0.5, 0, 0.5],
      d = [-0.5, 0, 0.5],
      e = [0, 1, -0.28],
      f = [0, 1, 0.28];
    return stockFaces([a, e, b, b, e, f, b, f, c, c, f, d, d, f, e, d, e, a, a, b, c, a, c, d]);
  })(),
});

// A dry-brushed edge and a little variation in each casting, paid for once
// at weld time. Coordinates are local so orbiting never changes the finish.
function stockFinish(piece, x, y, z) {
  const g = piece.geometry;
  if (g === GEO.wheat) return 0.51 + 0.78 * y;
  if (g === GEO.field) return (y < 0 ? 0.62 : 1) + 0.165 * Math.sin(x * 13 + z * 9);
  if (g !== GEO.chamfer && g !== GEO.drum && g !== GEO.hip) return 1;
  const mottling = Math.sin(37 * x + 14 * y + 21 * z + 12 * piece.position.x + 17 * piece.position.z);
  return 0.96 + 0.045 * mottling + (y >= 0.41 ? 0.075 : 0);
}
