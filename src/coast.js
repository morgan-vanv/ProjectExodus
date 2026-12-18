// The forecast ring names every tile at risk. Broken crests inside that
// ring appear only while the simulation actually suspends work on a tile.
const crestGeometry = (() => {
  const positions = [];
  for (let edge = 0; edge < 6; edge++) {
    const a = edge * Math.PI / 3, c = Math.cos(a), s = Math.sin(a);
    const point = (x, r) => [c * r - s * x, 0, s * r + c * x];
    const crest = (offset, radius, width, depth) => {
      let last;
      for (let i = 0; i <= 6; i++) {
        const u = i / 6, x = offset + width * (u - 0.5);
        const r = radius + 0.032 * Math.sin(3 * Math.PI * u) - x * x * 0.35;
        const pair = [point(x, r), point(x, r - depth * Math.sin(Math.PI * u))];
        if (last) {
          if (i > 1) positions.push(...last[0], ...last[1], ...pair[0]);
          if (i < 6) positions.push(...pair[0], ...last[1], ...pair[1]);
        }
        last = pair;
      }
    };
    crest(0, 0.69, 0.59, 0.067);
    if (edge % 2) crest(-0.068, 0.55, 0.31, 0.039);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return geo;
})();
// At the exact flood threshold the animated sea still sits below the turf.
// Give the whole surge one shallow head of water, even on a paused first frame.
// Keep the ocean, the pick surface and the actual foundation heights unchanged.
const surgeLevel = seaY => Math.max(seaY + 0.018, (st.sea + st.surge) * H + 0.095);
let surgeWater, surgeFoam;
function standingWater() {
  // Full pointy hexes meet at the axial half-steps. Drop a skirt to the
  // sea on exposed edges only. A wall between two wet plots would leave
  // a dark line through the transparent top when viewed at a low angle.
  const r = Math.sqrt(0.75),
    rim = [[r, 0.5], [r, -0.5], [0, -1], [-r, -0.5], [-r, 0.5], [0, 1]],
    geo = new THREE.BufferGeometry(),
    positions = [], bits = [], indices = [];
  for (let i = 0; i < 6; i++) {
    const [x, z] = rim[i], [u, v] = rim[(i + 1) % 6], a = positions.length / 3;
    positions.push(0, 0, 0, x, 0, z, u, 0, v, x, -1, z, u, -1, v);
    for (let j = 0; j < 5; j++) bits.push(1 << i);
    indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2, a + 3, a + 4, a + 2);
  }
  geo.setIndex(indices);
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('aEdge', new THREE.Float32BufferAttribute(bits, 1));
  geo.setAttribute('aOpen', new THREE.InstancedBufferAttribute(new Uint8Array(st.list.length), 1));
  const mat = sheet(0x258bad, 0.68);
  mat.onBeforeCompile = sh => {
    sh.uniforms.uTime = surfClock;
    const vary = 'varying vec3 vSurge;\n';
    sh.vertexShader = vary + 'attribute float aEdge, aOpen;\n' + sh.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       transformed.y *= mod(floor(aOpen / aEdge), 2.0);
       vSurge = vec3(instanceMatrix[3].xz + position.xz, transformed.y);`,
    );
    // Crossed ripples in world space continue across all the sites.
    sh.fragmentShader = vary + 'uniform float uTime;\n' + sh.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
       float crossWave = sin(dot(vSurge.xy, vec2(-5.3, 2.2)) - 1.19 * uTime);
       float front = sin(dot(vSurge.xy, vec2(6.2, 10.8)) + 1.8 * uTime + 0.85 * crossWave);
       float glint = smoothstep(0.87, 1.0, front) * smoothstep(-0.5, 0.8, crossWave);
       float shallow = 1.0 + vSurge.z;
       diffuseColor.rgb *= 1.0 + 0.09 * front + 0.35 * vSurge.z;
       diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.76, 1.0, 0.98), glint * 0.66 * shallow);
       diffuseColor.a *= shallow;`,
    );
  };
  const mesh = new THREE.InstancedMesh(geo, mat, st.list.length);
  mesh.name = 'storm water';
  mesh.userData.baked = true; // this batch owns its geometry and edge masks
  mesh.userData.tiles = [];
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  mesh.renderOrder = 2.5; // over the sea, under the foam, stains and planning overlays
  world.add(mesh);
  return mesh;
}
function finishSurge(count, y, seaY) {
  const data = surgeWater.userData, tiles = data.tiles;
  if (tiles.length !== count) {
    tiles.length = count;
    data.changed = true;
  }
  if (data.changed && count) {
    const open = surgeWater.geometry.attributes.aOpen;
    tiles.forEach((t, i) => {
      let edges = 0;
      S.nbrs(st, t).forEach((n, edge) => {
        if (!n || !S.awash(st, n)) edges |= 1 << edge;
      });
      open.setX(i, edges);
    });
    open.updateRange.count = count;
    open.needsUpdate = true;
  }
  // During a pause neither a stationary sheet nor frozen crests need an upload.
  if (data.changed || data.y !== y || data.seaY !== seaY) syncEffect(surgeWater, count);
  if (data.changed || data.y !== y || data.time !== time) syncEffect(surgeFoam, count);
  data.changed = false;
  data.time = time;
  data.y = y;
  data.seaY = seaY;
}
const crestPose = new THREE.Matrix4();
function drawCrest(t, index, y, seaY) {
  if (!surgeFoam) {
    surgeWater = standingWater();
    const mat = new THREE.MeshBasicMaterial({ color: 0xe1fffa, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    surgeFoam = new THREE.InstancedMesh(crestGeometry, mat, st.list.length);
    surgeFoam.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    surgeFoam.frustumCulled = false;
    surgeFoam.renderOrder = 3;
    world.add(surgeFoam);
  }
  const data = surgeWater.userData;
  if (data.tiles[index] !== t) {
    data.tiles[index] = t;
    data.changed = true;
  }
  crestPose.makeScale(1, y - seaY, 1).setPosition(t.x, y, t.z);
  surgeWater.setMatrixAt(index, crestPose);
  const scale = 0.97 + 0.053 * Math.sin(time * 2.6 + t.i);
  crestPose.makeScale(scale, 1, scale).setPosition(t.x, y + 0.038, t.z);
  surgeFoam.setMatrixAt(index, crestPose);
}

function shoreWidth(u, reach, phase, mouth) {
  const scallop = 0.06 + 0.21 * reach + 0.075 * Math.sin(6 * u + phase) + 0.035 * Math.sin(13 * u + phase);
  return mouth ? 0.025 : Math.max(0.024, scallop + 0.06 * Math.sin(Math.PI * u));
}

// A single section through a shore runs from the lip of the turf to
// low water. The two edges sharing a corner use the same bisector and
// world-space hash. Tuck it in at a headland and fill out a sheltered bay.
function coastEdges() {
  const sandAt = (tile, low) => topY(tile) - low < 0.34 && SANDY.includes(tile.terrain) && !tile.river,
    edges = [],
    steps = [0, 0.06, 0.2, 0.36, 0.5, 0.64, 0.8, 0.94, 1];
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
        rows = [];
      for (const u of steps) {
        const side = u < 0.5 ? -1 : 1,
          a = mx - uz * (u - 0.5),
          b = mz + ux * (u - 0.5),
          third = ring[(k - side + 6) % 6],
          turn = third?.v.atSea ? side : -side,
          corner = Math.max(0, 1 - 4 * Math.min(u, 1 - u)),
          end = corner === 1 ? third : null,
          floor = end?.v.atSea ? Math.max(topY(end), topY(sea)) : topY(sea),
          lip = end && !end.v.atSea ? Math.min(topY(end), topY(t)) : topY(t),
          low = Math.min(lip - 0.05, Math.max(S.SEA0 * H - 0.015, floor + 0.025)),
          high = Math.min(lip - 0.026, low + 0.195 + placeHash(a, b, 70) * 0.066),
          bay = turn !== side,
          tip = (bay ? 0.23 : 0.035) + placeHash(a, b, 93) * (bay ? 0.13 : 0.055),
          width = shoreWidth(u, reach, phase, mouth),
          across = width * (1 - corner) + tip * corner * Math.sqrt(0.75),
          along = 0.5 * tip * corner * turn;
        // Choose one section for both sides of a sand/rock junction.
        const beach = sandAt(t, low) || !!(end && !end.v.atSea && sandAt(end, low));
        rows.push({
          a,
          b,
          low,
          high,
          beach,
          bed: Math.min(low - 0.04, floor - 0.04),
          tip: corner === 1 && !bay,
          x: a + ux * across - uz * along,
          z: b + uz * across + ux * along,
        });
      }
      edges.push({ t, sea, rows, ux, uz, mouth });
    });
  }
  return edges;
}

// Damp rock and sand catch a low glint above the current waterline. Break
// up the high-water stain in world space so it crosses the tile boundaries.
const shelfPaint = PAINT.clone(),
  waterHeight = { value: 0 };
shelfPaint.onBeforeCompile = sh => {
  sh.uniforms.uWaterHeight = waterHeight;
  const varyings = 'varying vec3 vShelf, vSlope;\n';
  sh.vertexShader =
    varyings +
    sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vShelf = position; vSlope = normalMatrix * normal;');
  sh.fragmentShader =
    varyings +
    'uniform float uWaterHeight;\n' +
    sh.fragmentShader
      .replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      float grain = sin(dot(vShelf.xz, vec2(35.7, 17.9))) + 0.63 * sin(dot(vShelf.xz, vec2(-12.4, 51.8)));
      float rise = vShelf.y - uWaterHeight + 0.009 * grain;
      float damp = 1.0 - smoothstep(0.034, 0.054, rise);
      diffuseColor.rgb *= 1.0 + 0.046 * grain - vec3(0.33, 0.23, 0.11) * damp;
      diffuseColor.rgb += 0.055 * smoothstep(-0.4, 0.5, grain) * (1.0 - smoothstep(0.0, 0.008, abs(rise - 0.059)));
    `,
      )
      .replace(
        '#include <normal_fragment_begin>',
        `
      #include <normal_fragment_begin>
      // Soften the lit faces on sand, retaining the chisel cuts on slate.
      normal = normalize(mix(normal, vSlope, 0.53 * smoothstep(0.11, 0.24, vColor.r - vColor.b)));
    `,
      )
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor *= 1.0 - 0.61 * damp;');
};

// The exposed apron, cut stone and submerged skirt share one draw. Keep the
// terrace and its CPU pick surface unchanged. Only the outside of the lip
// descends to the beach. Every submerged toe ends below its neighbour's bed.
let foreshore;
function buildForeshore(edges) {
  if (foreshore?.parent === world) {
    world.remove(foreshore);
    foreshore.geometry.dispose();
  }
  foreshore = null;
  if (!edges.length) return;
  const positions = [],
    colours = [],
    indices = [],
    c = new THREE.Color(),
    vertex = (x, y, z, colour, shade = 1) => {
      positions.push(x, y, z);
      c.setHex(colour);
      colours.push(c.r * shade, c.g * shade, c.b * shade);
      return positions.length / 3 - 1;
    };
  // A sloping cap above a broken pentagonal skirt. Sink each base into the
  // sediment, including the little splinters lying just below the surface.
  function slab(x, z, angle, w, d, bed, top, colour) {
    const a = Math.cos(angle),
      b = Math.sin(angle),
      first = positions.length / 3;
    for (let j = 0; j < 5; j++) {
      const phi = (j * 2 * Math.PI) / 5,
        u = Math.cos(phi) * w,
        v = Math.sin(phi) * d,
        facet = 0.86 + 0.32 * placeHash(x, z, 90 + j),
        dx = (a * u - b * v) * facet,
        dz = (b * u + a * v) * facet;
      const foot = 1.16 + Math.min(1.25, (0.38 * (top - bed)) / w);
      vertex(x + foot * dx, bed, z + foot * dz, 0x3c4545);
      vertex(x + 0.76 * dx + w * 0.07, top + 0.18 * u - 0.22 * v, z + 0.76 * dz, colour);
      const i = first + 2 * j,
        next = first + 2 * ((j + 1) % 5);
      indices.push(i, i + 1, next, next, i + 1, next + 1);
      if (j > 0 && j < 4) indices.push(first + 1, next + 1, i + 1);
    }
  }
  for (const { t, rows, ux, uz, mouth } of edges) {
    const middle = rows[4],
      r = salt => placeHash(rows[4].a, rows[4].b, salt);
    let last;
    for (const p of rows) {
      const { a, b, x, z, low, high, beach, bed } = p,
        dx = x - a,
        dz = z - b,
        width = Math.hypot(dx, dz),
        nx = dx / width,
        nz = dz / width,
        grain = placeHash(a, b, 107),
        section = positions.length / 3,
        inset = beach ? (p.tip ? 0.037 : 0.0056) : 0.082,
        ledge = beach ? 0.46 : 0.42 + 0.24 * grain,
        toe = 0.11 + grain * 0.09;
      vertex(a - inset * nx, high, b - inset * nz, beach ? 0xb99770 : 0x574d49, 0.95 + 0.09 * grain);
      vertex(
        a + ledge * dx,
        low + (high - low) * (beach ? 0.32 : 0.49 + 0.24 * grain),
        b + ledge * dz,
        beach ? 0xe0b879 : 0x9e9180,
        0.8 + 0.26 * grain,
      );
      vertex(x, low, z, beach ? 0xb38c63 : 0x717769, 0.83 + 0.28 * grain);
      vertex(x + toe * nx, bed, z + toe * nz, beach ? 0xceb47b : 0x677a68);
      if (last !== undefined)
        for (let j = 0; j < 3; j++) {
          const i = last + j,
            k = section + j;
          indices.push(i, k, i + 1, i + 1, k, k + 1);
        }
      last = section;
    }
    if (mouth || middle.low - middle.bed < 0.08 || r(121) < (middle.beach ? 0.63 : 0.18)) continue;
    const p = rows[2 + Math.floor(r(125) * 5)],
      angle = Math.atan2(ux, -uz) + 0.64 * (r(132) - 0.5),
      size = (middle.beach ? 0.072 : 0.129) * (0.76 + 0.64 * r(142)),
      colour = r(134) > 0.45 ? 0x978879 : 0x78817a;
    for (let i = 0; i < 4; i++) {
      const k = [1, 0.71, 0.42, 0.29][i],
        along = (i % 2 ? 1 : -1) * i * size * (0.52 + r(150 + i) * 0.42),
        across = size * (i * 0.52 - 0.4 + r(160 + i) * 0.55),
        top = Math.min(topY(t) - 0.044, p.low + size * (1.08 * k - 0.34));
      slab(
        p.x + ux * across - uz * along,
        p.z + uz * across + ux * along,
        angle + 0.44 * r(170 + i),
        size * k * 1.46,
        size * k * 0.86,
        middle.bed,
        top,
        i % 2 ? colour : 0xb2a18c,
      );
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  foreshore = new THREE.Mesh(geo, shelfPaint);
  foreshore.name = 'foreshore';
  foreshore.receiveShadow = true;
  foreshore.userData.baked = true;
  world.add(foreshore);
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
  for (const { rows, ux, uz, sea } of coastline) {
    for (const [i, p] of rows.entries()) {
      const f = Math.max(0, Math.min(1, (p.high - y) / Math.max(0.001, p.high - p.low))),
        x = p.a + (p.x - p.a) * f,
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
  waterHeight.value = y;
  if (coastDirty) {
    coastline = coastEdges();
    buildForeshore(coastline);
  }
  if (coastDirty || Math.abs(y - coastY) > 0.022) paintCoast(y);
  coastDirty = false;
}
