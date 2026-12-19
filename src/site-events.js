// Local coordinates match each working model. None of these parts belong to
// its production lights or wreckage. The site can keep working during a choice.
const decisionSites = {
  blight: ['farm'],
  blowout: ['rig'],
  core: ['reactor'],
  landslide: ['mine', 'pit', 'quarry'],
  richvein: ['mine'],
  fever: ['habitat'],
};

function blighted(tile) {
  const d = st.dilemma;
  return !!(d && d.id === 'blight' && tile.i === d.ti && !tile.flooded && !tile.b?.wreck);
}

// Keep the row lengths, seed and head positions with the underlying field.
const cropRows = [1.18, 1.28, 1.23, 1.07, 0.78];
const mouldAt = (row, x) => Math.abs(x + 0.17 - 0.045 * row) < 0.105 + row * 0.118;
function sickRows(g, t) {
  for (let row = 0; row < cropRows.length; row++) {
    const z = -0.166 + row * 0.172,
      len = cropRows[row],
      count = Math.floor(len / 0.097);
    for (let k = 0; k < count; k++) {
      const x = ((k + 0.5) / count - 0.5) * len;
      if (!mouldAt(row, x)) continue;
      const r = hash(t, 530 + row * 20 + k),
        h = 0.129 + 0.066 * r;
      part(g, 'box', 0x574c53, 0.106, 0.043, 0.14, x, 0.082, z);
      // Bent stems with pale powder on the hanging heads.
      beam(g, 0x716369, x, 0.083, z, x - 0.045, h + 0.045, z, 0.034);
      part(g, 'puff', r > 0.43 ? 0xb6b0b7 : 0x928e99, 0.079, 0.045, 0.079, x, h, z).rotation.z = -0.58;
      part(g, 'spray', 0xeee5db, 0.042, 0.107, 0.04, x + 0.04, h - 0.007, z).rotation.z = -2.61;
    }
  }
  bake(g, []);
}

// A single pulse travelling along a seam. The shared glow material stays
// constant. Only the fleck changes size, including on the Low tier.
function vein(g) {
  for (let i = 0; i < 8; i++) {
    const x = -0.48 + 0.077 * i,
      y = 0.355 + 0.12 * Math.sin(0.43 * i) + i * 0.014;
    // Continue the rock face down to the shaft. Leave dark fractures
    // between the nuggets so the sunlit seam reads against the mine.
    const crown = i % 3 === 1 ? 0.135 : i % 2 ? 0.095 : 0.064;
    part(g, 'rock', 0x4b3431, 0.137, 0.183, 0.183, x, y - 0.071, -0.122);
    part(g, 'rock', i % 2 ? 0xf89b32 : 0xffc447, 0.099, crown, 0.154, x, y + 0.049, -0.082).rotation.z = 0.53;
    part(g, 'chamfer', glow(0xfff18e), 0.071, 0.054, 0.118, x, y + crown, -0.019).rotation.z = i % 2 ? 0.48 : -0.34;
  }
  bake(g, []);
  const gem = part(g, 'puff', glow(0xffffef), 1, 1, 1, 0, 0, 0);
  return time => {
    const u = (time * 0.48 + 0.36) % 1;
    gem.position.set(-0.48 + 0.54 * u, 0.528 + 0.12 * Math.sin(3 * u) + 0.098 * u, -0.024);
    const r = 0.118 * Math.sin(Math.PI * u) ** 2;
    gem.scale.set(r, r * 1.48, r);
  };
}

function rockfall(g, t) {
  const x = t.b.type === 'mine' ? -0.18 : 0.18;
  // Leave the headframe and buildings standing. Split slabs climb the
  // existing face and fan out into smaller fragments at its foot.
  for (let i = 0; i < 3; i++) {
    const cut = seat(g, x + (i - 1) * 0.151, -0.062 + i * 0.036, (i - 1) * 0.32);
    const h = [0.53, 0.69, 0.49][i];
    cut('chamfer', 0x543833, 0.145, h, 0.227, 0, h / 2, 0).rotateZ((1 - i) * 0.25);
    cut('chamfer', 0xe09964, 0.134, 0.061, 0.215, 0, h + 0.014, 0).rotateZ((1 - i) * 0.25);
  }
  for (let i = 0; i < 18; i++) {
    const u = i / 18,
      r = 0.17 - 0.098 * u,
      a = i * 2.4;
    const stone = part(
      g,
      'chamfer',
      [0xb36743, 0x874939, 0xe19665][i % 3],
      2 * r,
      1.47 * r,
      1.89 * r,
      x + (0.13 + 0.222 * u) * Math.cos(a),
      0.398 - 0.31 * u + 0.052 * Math.sin(a),
      0.052 + 0.52 * u,
    );
    stone.rotation.set(a, 0.42 * a, 0.67);
  }
  bake(g, []);
}

function feverLamp(g) {
  // Hood, bail and glass above the paved path. The reflected pool has no
  // light source in the world shader and cannot brighten neighbouring homes.
  const put = seat(g, 0.103, 0.528, 0);
  put('chamfer', 0x503330, 0.048, 0.843, 0.05, 0.04, 0.43, -0.204);
  put('box', 0x503330, 0.051, 0.049, 0.265, 0.02, 0.842, -0.095).rotation.y = -0.194;
  put('cyl', 0x252637, 0.098, 0.061, 0.098, 0, 0.478, 0);
  put('cyl', glow(0xff9217), 0.117, 0.225, 0.117, 0, 0.614, 0);
  put('cyl', glow(0xfff4a0), 0.122, 0.132, 0.122, 0, 0.603, 0);
  put('roof', 0x803c26, 0.212, 0.129, 0.212, 0, 0.788, 0).rotation.y = Math.PI / 4;
  bake(g, []);
  const bloom = new THREE.MeshBasicMaterial({
    color: 0xffab28,
    transparent: true,
    opacity: 0.29,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  bloom.userData.decision = true;
  const halo = put('ball', bloom, 0.24, 0.26, 0.24, 0, 0.611, 0);
  for (let i = 0; i < 3; i++) put('cyl', bloom, 0.36 - i * 0.08, 0.008, 0.266 - i * 0.052, 0, 0.033 + i * 0.006, 0.016);
  return time => halo.scale.setScalar(0.26 + 0.037 * Math.sin(3 * time));
}

// Ballistic drops at the head of the derrick. Steam expands from the hot
// containment seam instead of coming from the normal cooling tower outlet.
function vent(g, oil) {
  const x = oil ? 0.16 : -0.2,
    z = 0.12;
  // Near-black metallic oil loses its highlights against a dark sea.
  // Paint a broken reflection up the column where the jet fans out.
  const crude = 0x241d32;
  if (oil) {
    part(g, 'cyl', crude, 0.068, 1.31, 0.068, x, 1.136, z);
    part(g, 'spray', crude, 0.178, 0.69, 0.178, x, 1.574, z).rotation.z = Math.PI;
    for (const a of [0.53, 3.67]) {
      const dx = Math.cos(a), dz = Math.sin(a);
      beam(g, 0x9387ad, x + dx * 0.065, 1.044, z + dz * 0.065, x + dx * 0.066, 1.412, z + dz * 0.066, 0.018);
      beam(g, 0x675f84, x + dx * 0.064, 1.472, z + dz * 0.064, x + dx * 0.154, 1.833, z + dz * 0.154, 0.026);
    }
  } else {
    for (const [y, r, h, c] of [
      [0.392, 0.236, 0.092, 0xd12712],
      [0.424, 0.239, 0.046, 0xff5d1a],
      [0.476, 0.215, 0.027, 0xffd794],
    ])
      part(g, 'cyl', glow(c), r, h, r, x, y, z);
  }
  bake(g, []);
  const drops = new THREE.InstancedMesh(oil ? GEO.puff : GEO.ball, mat(oil ? crude : 0xe4f5f6), oil ? 12 : 8);
  drops.frustumCulled = false;
  g.add(drops);
  const m = new THREE.Object3D();
  let previous;
  return time => {
    if (previous === time) return;
    previous = time;
    for (let i = 0; i < drops.count; i++) {
      const u = (time * (oil ? 1.06 : 0.67) + i * 0.618) % 1,
        a = i * 2.4;
      if (oil) {
        const r = 0.105 * (1 - 0.51 * u),
          spread = u * (0.39 + (i % 3) * 0.107);
        m.position.set(x + spread * Math.cos(a), 1.69 + (1.57 + (i % 4) * 0.29) * u - 2.88 * u * u, z + spread * Math.sin(a));
        m.scale.set(r, r * (1 + 3 * Math.abs(u - 0.37)), r);
      } else {
        const r = (0.092 + 0.28 * u) * Math.min(1, (1 - u) * 3.5);
        m.position.set(x - 0.14 - 0.56 * u * u + 0.084 * Math.cos(a), 0.465 + 1.7 * u, z + 0.154 * Math.sin(a));
        m.scale.set(r, r * 1.28, r);
      }
      m.updateMatrix();
      drops.setMatrixAt(i, m.matrix);
    }
    drops.instanceMatrix.needsUpdate = true;
  };
}

function siteDecision(id, t, g) {
  switch (id) {
    case 'blight':
      return sickRows(g, t);
    case 'landslide':
      return rockfall(g, t);
    case 'richvein':
      return vein(g);
    case 'fever':
      return feverLamp(g);
    case 'blowout':
    case 'core':
      return vent(g, id === 'blowout');
  }
}
