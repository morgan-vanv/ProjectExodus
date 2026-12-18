// Ground: every tile of the island, drawn as two instanced meshes. One is the bodies (soil and rock, with their layers
// down the sides); the other is the lids (the painted top of each tile, a little wider than its body, so grass overhangs
// cut earth). Both are a single draw call however many tiles there are.
//
// A kind of ground is one entry in KINDS: the colour of its top, the colour of the earth under it, and a function that
// paints its top. Each kind is painted four times from different seeds into one sheet (the atlas), and a tile shows one
// of the four, turned one of six ways. To add or restyle a kind of ground, edit its entry here and nothing else.
// A third mesh lays a strip of sand along each edge of a tile that touches water.
//
// The view tells Ground where each tile is (place), what it is (paint), and how it is lit (tint, glow), then calls
// flush once a frame. Only what changed is sent to the graphics card.
const Ground = (() => {
  const CELL = 256, // one painted top, in pixels
    GRID = 8, // the sheet is GRID × GRID tops: a power of two, so it can be mip-mapped everywhere
    VARIANTS = 4,
    PAD = 0.02, // a top is drawn a little inside its cell, so neighbours on the sheet never bleed in
    LID = 0.11, // how thick a lid is
    LID_R = 1.03, // a lid is wider than
    BODY_R = 0.986, // its body
    VIVID = 1.21, // how far every colour of the ground is pushed from grey: 1 is as painted
    SHORE_IN = 0.56; // how far in from the tile's edge the sand of a shore reaches: this share of the way to the middle is left

  // Push a colour away from its own grey. The paintings are made in soft colours and then all of them are pushed by the
  // same amount, so the palette can be turned up or down in one place.
  const grey = (r, g, b) => 0.299 * r + 0.587 * g + 0.114 * b;
  const vivid = (r, g, b) => {
    const l = grey(r, g, b),
      f = c => Math.max(0, Math.min(255, l + (c - l) * VIVID));
    return [f(r), f(g), f(b)];
  };
  const vividHex = h => {
    const [r, g, b] = vivid((h >> 16) & 255, (h >> 8) & 255, h & 255);
    return (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b);
  };

  // ---- painting ----
  // Everything is drawn with a seeded random number, so a kind looks the same on every machine and every run.
  function brush(g, seed) {
    let s = seed | 0;
    const r = () => ((s = (s * 1664525 + 1013904223) | 0), ((s >>> 8) & 0xffff) / 65536),
      Z = CELL;
    const B = {
      r,
      Z,
      // a soft-edged patch of colour with a wobbly outline
      blob(x, y, rad, col, a = 1, pts = 10) {
        g.globalAlpha = a;
        g.fillStyle = col;
        g.beginPath();
        for (let i = 0; i <= pts; i++) {
          const an = (i / pts) * 6.2832,
            rr = rad * (0.72 + 0.56 * r());
          g[i ? 'lineTo' : 'moveTo'](x + Math.cos(an) * rr, y + Math.sin(an) * rr);
        }
        g.closePath();
        g.fill();
        g.globalAlpha = 1;
      },
      patches(n, lo, hi, cols, a, pts) {
        for (let i = 0; i < n; i++) B.blob(r() * Z, r() * Z, lo + r() * (hi - lo), cols[i % cols.length], a, pts);
      },
      // Drag a loaded brush across the grain. The shorter strokes on the
      // sunlit side break up the silhouette of each swathe at close range.
      swathes(shadow, leaf, light) {
        const angle = r() * Math.PI;
        for (let i = 0; i < 8; i++) {
          g.save();
          g.translate(r() * Z, r() * Z);
          g.rotate(angle + r() * 0.6);
          g.scale(1.5, 0.65);
          const w = 18 + r() * 31;
          B.blob(0, 5, w, shadow, 0.34, 14);
          B.blob(0, -4, w * 0.87, leaf, 0.5, 13);
          for (let j = 0; j < 9; j++)
            B.blob((r() - 0.5) * w * 1.7, -w * (0.4 + r() * 0.7), 2 + r() * 6, light, 0.35, 5);
          g.restore();
        }
      },
      dot(x, y, rad, col) {
        g.fillStyle = col;
        g.beginPath();
        g.arc(x, y, rad, 0, 6.2832);
        g.fill();
      },
      // a few blades of grass, fanned out from one root. They point any way: a tile's top may be turned any of six ways
      tuft(x, y, col, h = 6, w = 2) {
        const a = r() * 6.2832;
        g.strokeStyle = col;
        g.lineWidth = w;
        g.lineCap = 'round';
        g.beginPath();
        for (const d of [-0.55, 0, 0.55]) {
          const len = h * (0.7 + 0.6 * r());
          g.moveTo(x, y);
          g.lineTo(x + Math.cos(a + d) * len, y + Math.sin(a + d) * len);
        }
        g.stroke();
      },
      tufts(n, col, h, w) {
        for (let i = 0; i < n; i++) B.tuft(r() * Z, r() * Z, col, h, w);
      },
      // a stone: its shadow, itself, and the light on its top
      stone(x, y, q, dark, mid, light) {
        g.fillStyle = dark;
        g.beginPath();
        g.ellipse(x + 1, y + q * 0.45, q * 1.05, q * 0.7, 0, 0, 6.2832);
        g.fill();
        g.fillStyle = mid;
        g.beginPath();
        g.ellipse(x, y, q, q * 0.72, 0, 0, 6.2832);
        g.fill();
        g.fillStyle = light;
        g.beginPath();
        g.ellipse(x - q * 0.2, y - q * 0.22, q * 0.55, q * 0.32, 0, 0, 6.2832);
        g.fill();
      },
      stones(n, lo, hi, dark, mid, light) {
        for (let i = 0; i < n; i++) B.stone(r() * Z, r() * Z, lo + r() * (hi - lo), dark, mid, light);
      },
      // a wandering line: a crack, a root, a ripple
      line(x, y, a, step, turns, col, w, bend, alpha = 1) {
        g.strokeStyle = col;
        g.lineWidth = w;
        g.lineCap = g.lineJoin = 'round';
        g.globalAlpha = alpha;
        g.beginPath();
        g.moveTo(x, y);
        for (let k = 0; k < turns; k++) {
          a += (r() - 0.5) * bend;
          x += Math.cos(a) * step;
          y += Math.sin(a) * step;
          g.lineTo(x, y);
        }
        g.stroke();
        g.globalAlpha = 1;
      },
      // a cluster of small flowers
      flowers(n, cols) {
        for (let i = 0; i < n; i++) {
          const x = r() * Z,
            y = r() * Z,
            col = cols[(r() * cols.length) | 0];
          for (let k = 0; k < 3 + ((r() * 4) | 0); k++) B.dot(x + (r() - 0.5) * 16, y + (r() - 0.5) * 16, 1.6 + r() * 1.2, col);
        }
      },
    };
    return B;
  }

  const KINDS = {
    meadow: {
      top: 0x89b66a,
      soil: 0x9b7150,
      lip: '#73995a',
      paint(g, B) {
        B.patches(16, 19, 66, ['#b5ce72', '#5b9771', '#92bd6a'], 0.46);
        B.swathes('#30775b', '#8eca56', '#e6ea85');
        B.patches(5, 10, 20, ['#73995a'], 0.5); // clover
        B.tufts(70, '#6c9148', 6, 2);
        B.tufts(26, '#a3c574', 5, 1.6);
        B.flowers(5, ['#f1e6a8', '#f4f1ea', '#f1e6a8', '#e9b9c9']);
        B.stones(4, 2.5, 4.5, '#6b8a4c', '#a9a48c', '#c9c5ae');
      },
    },
    // a meadow dying of pollution: the same grass, yellowing, then mostly straw with the earth showing
    wilt1: {
      top: 0x9aa65a,
      soil: 0x9b7150,
      lip: '#8a9750',
      paint(g, B) {
        B.patches(12, 22, 52, ['#a3b064', '#8e9c52', '#9dab5c'], 0.6);
        B.swathes('#847440', '#c8ad50', '#e7ce76');
        B.patches(8, 10, 22, ['#b9ae66', '#c2b36c'], 0.5); // straw
        B.tufts(60, '#869148', 6, 2);
        B.tufts(20, '#b3b56c', 5, 1.6);
        B.stones(4, 2.5, 4.5, '#7c8a4c', '#a9a48c', '#c9c5ae');
      },
    },
    wilt2: {
      top: 0xb0a665,
      soil: 0x8a704a,
      lip: '#9c9156',
      paint(g, B) {
        B.patches(12, 22, 52, ['#b8ad6c', '#a59a5a', '#b2a764'], 0.6);
        B.swathes('#945334', '#d29154', '#f5c98d');
        B.patches(7, 10, 24, ['#c6aa72', '#b39862'], 0.55); // bare earth coming through
        B.tufts(34, '#9a9550', 5, 2);
        for (let i = 0; i < 10; i++) B.line(B.r() * B.Z, B.r() * B.Z, B.r() * 6.3, 11, 3, '#9d8352', 1.4, 1.6, 0.6); // the first cracks
        B.stones(4, 2.5, 4.5, '#8a8450', '#a9a48c', '#c9c5ae');
      },
    },
    forest: {
      top: 0x568567,
      soil: 0x84634e,
      lip: '#3f7254',
      paint(g, B) {
        B.patches(14, 20, 58, ['#749651', '#406c54', '#70934e'], 0.5);
        B.swathes('#144944', '#367a55', '#99b95a');
        B.patches(5, 12, 24, ['#6b5a3c'], 0.35); // bare earth under the trees
        for (let i = 0; i < 90; i++) B.line(B.r() * B.Z, B.r() * B.Z, B.r() * 6.3, 5, 1, i % 2 ? '#7d6a45' : '#6e5a3a', 1.6, 0); // needles
        B.tufts(40, '#3f6537', 6, 2);
        for (let i = 0; i < 9; i++) {
          // ferns
          const x = B.r() * B.Z,
            y = B.r() * B.Z;
          for (let k = 0; k < 6; k++) B.line(x, y, k * 1.05 + B.r(), 4.5, 2, '#7fae62', 1.5, 0.5);
        }
        for (let i = 0; i < 3; i++) B.line(B.r() * B.Z, B.r() * B.Z, B.r() * 6.3, 13, 5, '#4a3a28', 2.6, 0.9, 0.7); // roots
        for (let i = 0; i < 5; i++) {
          const x = B.r() * B.Z,
            y = B.r() * B.Z;
          B.dot(x, y, 2.6, '#c8553d');
          B.dot(x - 0.8, y - 0.8, 0.8, '#f4ead8');
        }
      },
    },
    hill: {
      top: 0xb1a278,
      soil: 0xa48369,
      lip: '#9f8b69',
      paint(g, B) {
        B.patches(15, 21, 63, ['#c9b685', '#95876d', '#9ca26f'], 0.58);
        B.swathes('#735e59', '#b99c76', '#efcf9f');
        for (let i = 0; i < 8; i++) B.line(B.r() * B.Z, B.r() * B.Z, B.r() * 6.3, 20, 7, '#857753', 2, 0.5, 0.75); // layers of rock showing through
        for (let i = 0; i < 70; i++) B.dot(B.r() * B.Z, B.r() * B.Z, 0.8 + B.r(), i % 2 ? '#8a7c58' : '#bcae84'); // gravel
        B.stones(12, 2.5, 6, '#847458', '#ac9e85', '#cfbd9d');
        B.tufts(24, '#b9a865', 5, 1.6); // dry grass
        B.patches(9, 5, 18, ['#a0ad73', '#89976c'], 0.56); // lichen
      },
    },
    barren: {
      top: 0xc0a56f,
      soil: 0xa48a5c,
      lip: '#a88d5b',
      paint(g, B) {
        B.patches(10, 22, 52, ['#cbb17c', '#b39862', '#c6aa72'], 0.6);
        for (let i = 0; i < 26; i++) B.line(B.r() * B.Z, B.r() * B.Z, B.r() * 6.3, 13, 4, '#9d8352', 1.6, 1.7, 0.8); // cracked earth
        for (let i = 0; i < 50; i++) B.dot(B.r() * B.Z, B.r() * B.Z, 0.8 + B.r(), '#a98f5d');
        B.stones(12, 2, 5, '#98804f', '#b7a47c', '#d9c9a2');
        B.tufts(10, '#a89a58', 5, 1.5);
        for (let i = 0; i < 4; i++) B.line(B.r() * B.Z, B.r() * B.Z, B.r() * 6.3, 5, 3, '#e6dcc0', 1.4, 1.2); // bleached twigs
      },
    },
    // ash after a fire (#126): grey and black over the old ground, charred stumps, and the first green coming through
    ash: {
      top: 0x6f6a62,
      soil: 0x5a4a3a,
      lip: '#5f5a52',
      paint(g, B) {
        B.patches(12, 22, 52, ['#77716a', '#5e5953', '#857e74'], 0.6);
        B.patches(8, 8, 18, ['#3b3632', '#2f2b28'], 0.55); // char
        for (let i = 0; i < 60; i++) B.dot(B.r() * B.Z, B.r() * B.Z, 0.6 + B.r(), '#c9c2b4'); // pale flecks of ash
        B.stones(8, 2, 4, '#2a2623', '#4a443e', '#6c655c');
        B.tufts(6, '#7fa255', 4, 1.2); // the first shoots
      },
    },
    peak: {
      top: 0x8e7f84,
      soil: 0x8b7780,
      lip: '#7d7078',
      paint(g, B) {
        B.patches(12, 20, 46, ['#9a8b8c', '#80737a', '#93858a'], 0.7, 6);
        for (let i = 0; i < 12; i++) B.line(B.r() * B.Z, B.r() * B.Z, B.r() * 6.3, 16, 5, '#6a6971', 1.8, 1.1, 0.8);
        B.stones(16, 3, 8, '#66656d', '#8f8e96', '#b3b2b8');
        B.patches(4, 8, 18, ['#eeeef0'], 0.8, 7); // old snow
        for (let i = 0; i < 60; i++) B.dot(B.r() * B.Z, B.r() * B.Z, 0.8 + B.r(), '#a4a3aa');
      },
    },
    marsh: {
      top: 0x6f8f5a,
      soil: 0x758563,
      lip: '#5e7d4c',
      paint(g, B) {
        B.patches(10, 22, 50, ['#7b9a64', '#628250', '#6a8a57'], 0.6);
        for (let i = 0; i < 6; i++) {
          // standing water: a dark rim, the pool, and the light on it
          const x = B.r() * B.Z,
            y = B.r() * B.Z,
            q = 12 + B.r() * 14;
          B.blob(x, y, q + 3, '#4d6b45', 0.9);
          B.blob(x, y, q, '#5c8f93', 1);
          B.blob(x - q * 0.2, y - q * 0.25, q * 0.4, '#8cbcbd', 0.7, 6);
        }
        B.tufts(60, '#4f7242', 8, 2);
        B.tufts(20, '#93ae6c', 7, 1.6);
        for (let i = 0; i < 9; i++) B.dot(B.r() * B.Z, B.r() * B.Z, 3.4, '#86b06a'); // lily pads
        for (let i = 0; i < 10; i++) B.dot(B.r() * B.Z, B.r() * B.Z, 1.6, '#6e4f33'); // cattails
      },
    },
    lakebed: {
      top: 0x6d6753,
      soil: 0x5f5a49,
      lip: '#5f5a49',
      paint(g, B) {
        B.patches(10, 22, 50, ['#787159', '#615c4a', '#6f6a55'], 0.6);
        for (let i = 0; i < 9; i++) B.line(B.r() * B.Z, B.r() * B.Z, 0.3, 18, 6, '#847d63', 1.6, 0.6, 0.6);
        B.stones(22, 2.5, 6, '#4f4b3c', '#8a856f', '#aaa58f');
        B.tufts(14, '#566b45', 7, 1.8);
      },
    },
  };
  // The sea floor, by how far it is from land: sand and shells in the shallows, dark rock in the deep.
  [
    [0x70bca5, '#a5d9b9', '#549b91', '#a5dac4', 14, 9],
    [0x4f8078, '#5a8b82', '#44746c', '#6f9d93', 8, 5],
    [0x27556e, '#375e7b', '#254a59', '#468292', 3, 2],
  ].forEach(([top, light, dark, pale, ripples, life], d) => {
    KINDS['sea' + (d + 1)] = {
      top,
      soil: top,
      lip: '#' + top.toString(16).padStart(6, '0'),
      paint(g, B) {
        B.patches(10, 22, 52, [light, dark], 0.55);
        for (let i = 0; i < ripples; i++) B.line(B.r() * B.Z, B.r() * B.Z, 0.2 + B.r() * 0.4, 16, 7, pale, 1.8, 0.7, 0.55); // ripples in the sand
        B.stones(4 + life, 2.5, 7, dark, light, pale);
        B.tufts(life * 2, dark, 9, 2.2); // weed
        for (let i = 0; i < life; i++) B.dot(B.r() * B.Z, B.r() * B.Z, 1.8, i % 2 ? '#e8dcc0' : '#d98f6a'); // shells
      },
    };
  });
  const ORDER = Object.keys(KINDS);

  let sheet = null; // the atlas, painted once and shared by every island
  function atlas(THREE) {
    if (sheet) return sheet;
    const c = document.createElement('canvas');
    c.width = c.height = CELL * GRID;
    const g = c.getContext('2d', { willReadFrequently: true });
    ORDER.forEach((name, k) => {
      const K = KINDS[name];
      for (let n = 0; n < VARIANTS; n++) {
        const i = k * VARIANTS + n,
          x = (i % GRID) * CELL,
          y = Math.floor(i / GRID) * CELL;
        g.save();
        g.beginPath();
        g.rect(x, y, CELL, CELL);
        g.clip();
        g.translate(x, y);
        g.fillStyle = '#' + K.top.toString(16).padStart(6, '0');
        g.fillRect(0, 0, CELL, CELL);
        K.paint(g, brush(g, 7919 * (k + 1) + 104729 * (n + 1)));
        // Damp low meadows give way to hay and lichen at altitude. The view
        // chooses from overlapping pairs, so the colour bands stay broken.
        if (name === 'hill' || name === 'meadow') {
          const low = n < 2,
            hill = name === 'hill',
            wash = brush(g, 19 * i + 41),
            pigment = hill ? (low ? '#849958' : '#a08d83') : low ? '#489c78' : '#cfd661';
          g.fillStyle = pigment;
          g.globalAlpha = n % 2 ? 0.13 : 0.25;
          g.fillRect(0, 0, CELL, CELL);
          g.globalAlpha = 1;
          wash.patches(8, 15, 42, [pigment], 0.22, 8);
        }
        // Broken washes of pigment tie the small marks together at map scale.
        const wash = brush(g, 371 * i + 2311);
        for (let j = 0; j < 18; j++) {
          const x = wash.r() * CELL,
            y = wash.r() * CELL;
          const warm = wash.r() > 0.5;
          for (let m = 0; m < 4; m++)
            wash.blob(x + wash.r() * 35, y + wash.r() * 16, 9 + wash.r() * 22, warm ? '#ffe8a0' : '#19354a', 0.055, 6);
        }
        // the strip along the bottom is never under the hexagon: the side of the lid takes its colour from here
        g.fillStyle = K.lip;
        g.fillRect(0, CELL - 14, CELL, 14);
        g.restore();
        const img = g.getImageData(x, y, CELL, CELL),
          d = img.data;
        for (let q = 0; q < d.length; q += 4) {
          // Same mix as vivid. ImageData already clamps to a byte, so avoid
          // allocating an RGB array and a channel function per painted texel.
          const l = grey(d[q], d[q + 1], d[q + 2]);
          d[q] = l + (d[q] - l) * VIVID;
          d[q + 1] = l + (d[q + 1] - l) * VIVID;
          d[q + 2] = l + (d[q + 2] - l) * VIVID;
        }
        g.putImageData(img, x, y);
      }
    });
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 4;
    return (sheet = t);
  }
  // Paint the whole circumference at once. The joints stagger from one bed to
  // the next, and the grain continues around the corners of the rock.
  let layers = null;
  function strata(THREE) {
    if (layers) return layers;
    const c = document.createElement('canvas'),
      w = (c.width = 512),
      h = (c.height = 128),
      g = c.getContext('2d'),
      B = brush(g, 4242);
    const beds = ['#b5b3bc', '#edd3b8', '#c3b5ad', '#e7d8c8', '#bac0ca', '#fae3c0', '#c7b6af', '#ded3c7'],
      levels = [0, 19, 25, 41, 66, 78, 84, 107, h];
    g.fillStyle = '#aea3a1';
    g.fillRect(0, 0, w, h);
    // Draw across the repeat boundaries, including the partial slabs at the bottom.
    const edge = (x, i) => {
      const p = (x * Math.PI * 2) / w;
      return levels[i] + 4 * Math.sin(3 * p) + 2.3 * Math.sin(7 * p) + 1.3 * Math.cos(14 * p + i * Math.PI / 2);
    };
    for (let i = 0; i < beds.length; i++) {
      const start = -B.r() * 56;
      for (let x = start; x < start + w; ) {
        let end = Math.min(x + 19 + B.r() * 55, start + w);
        if (start + w - end < 13) end = start + w;
        const cut = 2 + B.r() * 6,
          tint = B.r();
        for (const dx of [0, w]) {
          if (dx && x > 0) break;
          for (const dy of [0, -h, h]) {
            if ((dy < 0 && i < 7) || (dy > 0 && i)) continue;
            g.save();
            g.translate(dx, dy);
            g.beginPath();
            for (let j = 0; j <= 5; j++) {
              const u = x + ((end - x) * j) / 5;
              g.lineTo(u, edge(u, i));
            }
            g.lineTo(end - cut, edge(end, i + 1) + 5);
            g.lineTo(x - 8, edge(x, i + 1) + 5);
            g.closePath();
            g.fillStyle = beds[i];
            g.fill();
            g.fillStyle = tint < 0.5 ? 'rgba(54,55,78,0.22)' : 'rgba(255,246,218,0.22)';
            g.fill();
            const y = edge(x, i);
            g.beginPath();
            g.moveTo(x, y);
            g.lineTo(x + (end - x) * 0.64, edge(x + (end - x) * 0.64, i) + 1);
            g.lineTo(x + 3, y + 2.4);
            g.lineTo(x - cut * 0.6, edge(x, i + 1));
            g.fillStyle = 'rgba(56,52,64,0.47)';
            g.fill();
            g.restore();
          }
        }
        x = end;
      }
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return (layers = t);
  }

  // Recess the soil beneath the turf, then flare into an irregular stone
  // shelf. Only the shelf has extra vertices. The lid and seabed close the
  // ends, so this uses 48 triangles per column with no separate rock draws.
  function cliffGeometry(THREE) {
    const g = new THREE.BufferGeometry(),
      pos = [],
      uv = [],
      idx = [],
      slope = [0.023, 0.058, 0.034, 0.072, 0.027, 0.046],
      notch = [0.881, 0.962, 0.872, 0.95, 0.889, 0.937];
    const vertex = (u, r, drop) => {
      const a = Math.floor(u) * Math.PI / 3,
        b = a + Math.PI / 3,
        t = u % 1;
      pos.push((Math.sin(a) * (1 - t) + Math.sin(b) * t) * r, 0.5 - drop, (Math.cos(a) * (1 - t) + Math.cos(b) * t) * r);
      uv.push(u / 6, 1 - drop);
    };
    for (let j = 0; j <= 6; j++) {
      const i = j % 6,
        k = (i + 1) % 6,
        f = [0.31, 0.64, 0.42, 0.73, 0.27, 0.55][i];
      vertex(j, 0.965, 0);
      vertex(j, notch[i], slope[i]);
      vertex(j, i % 2 ? 0.974 : 0.997, slope[i] + 0.012);
      vertex(j, 0.995, 1);
      if (j === 6) break;
      const bed = notch[i] * (1 - f) + notch[k] * f;
      vertex(j + f, i % 2 ? 1.003 : bed + 0.016, slope[i] * (1 - f) + slope[k] * f + (i % 2 ? 0.018 : 0.007));
      const a = 5 * j,
        b = a + 5,
        m = a + 4;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
      idx.push(a + 1, a + 2, m, a + 1, m, b + 1, m, b + 2, b + 1);
      idx.push(a + 2, a + 3, m, m, a + 3, b + 3, m, b + 3, b + 2);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  // Sand for one edge of a tile: opaque along the edge, with a wandering line where it gives way to the ground. The line
  // is at the same place at both ends of the strip, so two strips side by side on one tile meet without a step.
  // The sand of a shore comes in six cuts. Four are a strip along an edge that touches water: an end that meets more
  // shore runs on at full depth, and an end that meets dry ground tapers away into the corner (bit 1: the end at u = 0
  // tapers; bit 2: the end at u = 1). The last two are a wrap: sand only at one end of an edge that touches no water, so
  // that where a beach carries on from one tile to the next the two meet along the edge they share and not at a point.
  const SAND_ENDS = [0, 1, 2, 3, 4, 5], // 4: a wrap at the u = 0 end; 5: a wrap at the u = 1 end
    SAND_TAPER = 0.5; // how much of the strip's length a taper or a wrap takes
  function sandCut(ends) {
    const c = document.createElement('canvas'),
      W = 256,
      Hh = 128;
    c.width = W;
    c.height = Hh;
    const g = c.getContext('2d'),
      B = brush(g, 9091 + ends),
      img = g.createImageData(W, Hh),
      d = img.data,
      wet = vivid(163, 142, 112),
      wash = vivid(196, 162, 119),
      shell = vivid(251, 233, 195),
      dry = vivid(231, 202, 149),
      dune = vivid(214, 183, 128),
      ease = k => (k >= 1 ? 1 : k <= 0 ? 0 : k * k * (3 - 2 * k));
    for (let x = 0; x < W; x++) {
      // Both halves of a wrap use the same profile, measured from their shared seaward tip.
      const u = x / (W - 1),
        w = ends === 5 ? 1 - u : u,
        taper =
          ends >= 4
            ? ease(1 - w / SAND_TAPER)
            : (ends & 1 ? ease(u / SAND_TAPER) : 1) * (ends & 2 ? ease((1 - u) / SAND_TAPER) : 1),
        t = w * 2 * Math.PI,
        bay = Math.sin(t / 2) ** 2,
        ripple = 0.022 * Math.sin(5 * t) + 0.014 * Math.sin(9 * t) + 0.009 * Math.sin(19 * t),
        // A dark, damp apron, then the broken ribbon of shells at the high-water mark.
        tide = (0.215 + 0.092 * bay + 0.045 * Math.sin(2 * t) + ripple * 0.54) * taper,
        foam = 0.027 + 0.018 * Math.sin(3 * t) + 0.012 * Math.sin(13 * t),
        edge = (0.74 + 0.095 * bay + 0.07 * Math.sin(2 * t) + 0.038 * Math.sin(3 * t) + ripple) * taper;
      for (let y = 0; y < Hh; y++) {
        const v = y / Hh,
          i = (y * W + x) * 4,
          grain = (B.r() - 0.5) * 13,
          delta = v - tide + grain * 0.001,
          bank = edge - v + grain * 0.002,
          a = ease((bank + 0.083) / 0.17) * Math.min(1, taper * 5),
          col = delta < -0.091 ? wet : delta < -foam ? wash : delta < foam ? shell : bank < 0.13 + ripple ? dune : dry;
        d[i] = col[0] + grain;
        d[i + 1] = col[1] + grain;
        d[i + 2] = col[2] + grain;
        d[i + 3] = a * 255;
      }
    }
    g.putImageData(img, 0, 0);
    // Small deposits rather than even confetti. Keep their shadows inside the painted beach.
    g.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 7; i++) {
      const x = 18 + B.r() * (W - 36),
        y = (0.3 + B.r() * 0.36) * Hh;
      for (let k = 0; k < 4; k++) {
        const px = x + B.r() * 24 - 12,
          py = y + B.r() * 10 - 5,
          r = 1 + 3 * B.r();
        B.blob(px, py + 1.5, r, '#815e47', 0.56, 6);
        B.blob(px, py, r, k === 0 ? '#9c8167' : '#fff2d1', 0.91, 6);
      }
    }
    return c;
  }

  // One sheet for all six profiles. Extrude the border texels into the
  // gutters to prevent neighbouring cuts bleeding together in the mip chain.
  let sand = null;
  function sandMaterial(THREE) {
    if (!sand) {
      const atlas = document.createElement('canvas');
      atlas.width = 1024;
      atlas.height = 512;
      const g = atlas.getContext('2d');
      for (const ends of SAND_ENDS) {
        const cut = sandCut(ends),
          x = (ends % 3) * 320 + 32,
          y = Math.floor(ends / 3) * 192 + 32;
        g.drawImage(cut, x, y);
        g.drawImage(cut, 0, 0, 1, 128, x - 32, y, 32, 128);
        g.drawImage(cut, 255, 0, 1, 128, x + 256, y, 32, 128);
        g.drawImage(atlas, x - 32, y, 320, 1, x - 32, y - 32, 320, 32);
        g.drawImage(atlas, x - 32, y + 127, 320, 1, x - 32, y + 128, 320, 32);
      }
      sand = new THREE.CanvasTexture(atlas);
      sand.flipY = false;
    }
    const m = new THREE.MeshStandardMaterial({ map: sand, transparent: true, depthWrite: false, roughness: 0.95 });
    m.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader
        .replace('void main() {', 'attribute vec2 aSand; varying vec4 vBeach; void main() {')
        .replace(
          '#include <uv_vertex>',
          `#include <uv_vertex>
          vec2 coast = instanceMatrix[3].xz + instanceMatrix[2].xz;
          vec2 shape = fract(vec2(dot(coast, vec2(0.31831, 0.75487)), dot(coast, vec2(0.6357, -0.3835)))) - 0.5;
          vBeach = vec4(uv, shape);
          vUv = aSand + uv * 0.25;`,
        );
      // Let the dunes widen or recede from edge to edge. Pin all four sides of the UV rectangle
      // so the next strip starts at the same tide line, with no new atlas cells or texture reads.
      sh.fragmentShader = sh.fragmentShader
        .replace('void main() {', 'varying vec4 vBeach; void main() {')
        .replace(
          '#include <map_fragment>',
          `vec2 arch = vBeach.xy * (1.0 - vBeach.xy);
          float warp = 1.55 * mix(vBeach.z, vBeach.w, vBeach.x) * arch.x * arch.y;
          ${THREE.ShaderChunk.map_fragment.replace('vUv', 'vUv + vec2(0.0, warp)')}`,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          '#include <roughnessmap_fragment>\n roughnessFactor *= mix(0.37,1.0,smoothstep(0.10,0.34,vBeach.y));',
        );
    };
    return m;
  }

  // A standard material that also reads, for each tile, a glow and (for lids) which painted top to show.
  function material(THREE, map, lid) {
    // Each pair of clipped corners straddles two neighbours. An uphill
    // neighbour shelters the rim, a downhill one exposes a warm cut edge.
    const ambient = lid
      ? `
      vec2 p = ( mat3(instanceMatrix) * position ).xz;
      vec3 axes = vec3(p.x, dot(p,vec2(0.5,0.8660254)), dot(p,vec2(-0.5,0.8660254)));
      vec3 side = step(vec3(0.0),axes);
      vec3 edge = smoothstep(vec3(0.683),vec3(0.811),abs(axes)) * mix(aFall, aRise, side);
      vShelter = min(1.0,dot(max(edge,vec3(0.0)),vec3(0.85)));
      vRim = min(1.0,dot(max(-edge,vec3(0.0)),vec3(0.85))) * step(0.0,position.y);
      // The two vertices of each clipped corner belong to different edges.
      // In world axes (after the random sixth-turn), the larger projection
      // identifies the facing edge. Level neighbours share a paint colour.
      vec3 reach = abs(axes);
      float radius = max(reach.x,max(reach.y,reach.z));
      vec3 facing = step(vec3(radius-0.02),reach);
      vec3 joins = mix(aJoinB,aJoinA,side);
      float pigment = dot(facing,joins);
      float joined = step(0.5,pigment);
      vGround = vec4(mod(floor(pigment/vec3(65536.,256.,1.)),256.)/255.,1.)
                * (joined * radius * step(0.0,position.y));
    `
      : `
      float h = length(vec3(instanceMatrix[1]));
      vShelter = 1.0-uv.y;
      vRim = h * vShelter;
    `;
    const m = new THREE.MeshStandardMaterial({ map, roughness: 0.95, metalness: 0, flatShading: true });
    // three.js shares a compiled program between materials whose settings match, and cannot see that the two
    // changes below differ: without a key of its own, the lids would be drawn with the bodies' program
    m.customProgramCacheKey = () => (lid ? 'ground-lid' : 'ground-body');
    m.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader
        .replace(
          'void main() {',
          `attribute vec3 aGlow;\nvarying vec3 vGlow; varying float vShelter, vRim;\n${lid ? 'attribute vec2 aCell; attribute vec3 aRise, aFall, aJoinA, aJoinB; varying vec4 vGround;\n' : ''}void main() {`,
        )
        .replace(
          '#include <uv_vertex>',
          '#include <uv_vertex>\n\tvGlow = aGlow;\n\t' +
            ambient +
            (lid
              ? `vUv = (vUv * ${(1 - 2 * PAD).toFixed(3)} + ${PAD.toFixed(3)}) * ${(1 / GRID).toFixed(6)} + aCell;`
              : 'vUv.y = (instanceMatrix[3].y + h * position.y) * 0.78;'), // a tall body shows more layers, not stretched ones
        );
      if (lid)
        sh.vertexShader = sh.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          // Only extend the painted shoulder. Keep the duplicated side-wall
          // vertices recessed, so an internal wall cannot win a depth sample.
          if (radius > 0.84 && joined > 0.5 && position.y > 0.0 && uv.y > 0.02) {
            transformed.y = 0.5;
            transformed.xz /= ${(0.965 * LID_R).toFixed(6)};
            // Fill the little triangular hole only when the third tile is
            // level too. Preserve the cut corners on cliffs and beaches.
            if (dot(step(vec3(0.78),reach),step(vec3(0.5),joins)) > 1.5)
              transformed.xz = floor(position.xz / vec2(0.8660254,0.5) + 0.5) * vec2(0.8660254,0.5) / ${LID_R};
          }`,
        );
      sh.fragmentShader = sh.fragmentShader
        .replace('void main() {', `varying vec3 vGlow; varying float vShelter, vRim;\n${lid ? 'varying vec4 vGround;' : ''}void main() {`)
        .replace(
          '#include <map_fragment>',
          '#include <map_fragment>' + (lid ? `
          // Let the painted flecks break through the shared wash. Apply
          // weather, pollution, and the player's highlight afterwards.
          // Multisample interpolation can extrapolate across a narrow triangle.
          // Keep the denominator inside the wash's support, even off the edge.
          vec3 soilWash = clamp(vGround.rgb / max(0.38, vGround.a), 0., 1.);
          float fringe = vGround.a + 0.21 * (diffuseColor.g - soilWash.g);
          diffuseColor.rgb = mix(diffuseColor.rgb, soilWash, 0.69 * smoothstep(0.49,0.88,fringe));` : ''),
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
          diffuseColor.rgb *= vec3(1.0) - vec3(0.42,0.32,0.20)*vShelter*vShelter*vShelter;
          ${
            lid
              ? 'diffuseColor.rgb *= vec3(1.0) + vec3(0.115,0.078,0.026)*vRim*vRim*vRim*vRim;'
              : 'diffuseColor.rgb *= mix(vec3(0.69,0.74,0.82),vec3(1.40,1.58,1.84),smoothstep(0.0,0.115,vRim));'
          }
        `,
        )
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += vGlow;');
    };
    return m;
  }

  // The rim slopes away from the flat, buildable surface. Clip the six
  // corners slightly, as on a cut wooden tile. The six bits in flat mirror
  // the shader's raised shoulders for the CPU ray test, in local edge order.
  const BEVEL = 0.058,
    DROP = 0.032;
  function lidGeometry(THREE, flat = 0) {
    const g = new THREE.BufferGeometry(),
      pos = [0, 0.5, 0],
      uv = [0.5, 0.5],
      idx = [];
    const ring = (r, y, lip, joined = 0) => {
      const first = pos.length / 3;
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        for (const side of [-1, 1]) {
          const b = a + (side * Math.PI) / 3,
            next = joined & (1 << i),
            prev = joined & (1 << ((i + 5) % 6)),
            level = side === 1 ? next : prev,
            radius = level ? 1 / LID_R : r,
            cut = next && prev ? 0 : 0.06,
            x = (Math.sin(a) * (1 - cut) + Math.sin(b) * cut) * radius,
            z = (Math.cos(a) * (1 - cut) + Math.cos(b) * cut) * radius;
          pos.push(x, level ? 0.5 : y, z);
          if (lip) uv.push(0.5, 0.015);
          else uv.push(0.5 + z * 0.49, 0.5 + x * 0.49);
        }
      }
      return first;
    };
    const top = ring(0.965 - BEVEL, 0.5, false),
      shoulder = ring(0.965, 0.5 - DROP / LID, false, flat),
      lip = ring(0.965, 0.5 - DROP / LID, true),
      bottom = ring(0.949, -0.54, true); // overlap the rock by 0.0024 even at a grazing angle
    for (let i = 0; i < 12; i++) {
      const j = (i + 1) % 12;
      idx.push(0, top + i, top + j);
      for (const [a, b] of [
        [top, shoulder],
        [lip, bottom],
      ])
        idx.push(a + i, b + i, a + j, b + i, b + j, a + j);
    }
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  function create(THREE, n) {
    const bodyGeo = cliffGeometry(THREE),
      lidGeo = lidGeometry(THREE);
    const attr = (geo, name, size) => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(n * size), size);
      geo.setAttribute(name, a);
      return a;
    };
    // A tile glows as a unit. Both meshes live and retire together, so they
    // can bind the same instance buffer and upload selection pulses only once.
    const glowAttr = attr(bodyGeo, 'aGlow', 3),
      cell = attr(lidGeo, 'aCell', 2);
    lidGeo.setAttribute('aGlow', glowAttr);
    // Tile centres lie on a staggered half-hex lattice. Cache heights only
    // when geometry moves, independent of day, weather and the shadow map.
    const rise = attr(lidGeo, 'aRise', 3),
      fall = attr(lidGeo, 'aFall', 3);
    const joinA = attr(lidGeo, 'aJoinA', 3),
      joinB = attr(lidGeo, 'aJoinB', 3),
      colours = new Uint32Array(n),
      heights = new Map(),
      indices = new Map(),
      keys = new Int32Array(n),
      turns = new Uint8Array(n),
      masks = new Uint8Array(n);
    const stride = 65536,
      // Clockwise from the edge between the +z and upper-right corners.
      steps = [stride + 1, 2, 1 - stride, -stride - 1, -2, stride - 1];
    function updateShelter() {
      for (let i = 0; i < n; i++) {
        const key = keys[i],
          h = heights.get(key);
        const shade = delta => Math.min(0.8, Math.max(-0.8, ((heights.get(key + delta) ?? h) - h) * 1.65));
        rise.setXYZ(i, shade(2), shade(stride + 1), shade(stride - 1));
        fall.setXYZ(i, shade(-2), shade(-stride - 1), shade(-stride + 1));
        // RGB24 fits exactly in an instanced float. Both sides compute the
        // same average, without sampling a second atlas or touching the HUD.
        const join = delta => {
          if (heights.get(key + delta) !== h) return 0;
          const a = colours[i],
            b = colours[indices.get(key + delta)];
          return (a & b) + (((a ^ b) & 0xfefefe) >>> 1);
        };
        joinA.setXYZ(i, join(2), join(stride + 1), join(stride - 1));
        joinB.setXYZ(i, join(-2), join(-stride - 1), join(-stride + 1));
        if (dirty.matrix) {
          masks[i] = 0;
          for (let j = 0; j < 6; j++)
            if (heights.get(key + steps[(turns[i] + j) % 6]) === h) masks[i] |= 1 << j;
        }
      }
      rise.needsUpdate = fall.needsUpdate = joinA.needsUpdate = joinB.needsUpdate = true;
    }
    const bodies = new THREE.InstancedMesh(bodyGeo, material(THREE, strata(THREE), false), n),
      lids = new THREE.InstancedMesh(lidGeo, material(THREE, atlas(THREE), true), n);
    // Reuse one ray-test mesh and at most 64 CPU shapes, never added to
    // the scene. InstancedMesh.raycast alone cannot see vertex displacement.
    const pickLids = [lidGeo],
      picker = new THREE.Mesh(lidGeo, lids.material);
    for (const m of [bodies, lids]) {
      m.castShadow = m.receiveShadow = true;
      m.frustumCulled = false; // the instances are spread over the whole island
    }
    // Shores: one strip of sand for each edge of a tile that touches water. The strip is the outer part of one sixth of
    // the hexagon, built facing +z and turned to face the water.
    const shoreGeo = new THREE.BufferGeometry();
    {
      const Ro = 0.965 * LID_R,
        Ri = Ro * SHORE_IN,
        sx = Math.sin(Math.PI / 6),
        cz = Math.cos(Math.PI / 6);
      // Meet at the midpoint of the lid's chamfer. Stopping at its ends leaves green triangular
      // gaps at every wet corner. Match the shoulder and the top exactly before crossing the turf.
      const Rb = Ro - BEVEL * LID_R,
        pos = [],
        uv = [],
        idx = [];
      for (const r of [Ro, Rb]) {
        for (const u of [0, 0.06, 0.94, 1]) {
          const mid = u === 0 || u === 1,
            x = mid ? (u - 0.5) * 0.97 : u - 0.5;
          pos.push(x * r, r === Ro ? -DROP : 0, cz * r * (mid ? 0.97 : 1));
          uv.push(u, (Ro - r) / (Ro - Ri));
        }
      }
      pos.push(-sx * Ri, 0, cz * Ri, sx * Ri, 0, cz * Ri);
      uv.push(0, 1, 1, 1);
      for (let j = 0; j < 3; j++) idx.push(j, j + 1, j + 5, j, j + 5, j + 4);
      idx.push(4, 5, 8, 5, 6, 9, 5, 9, 8, 6, 7, 9);
      shoreGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      shoreGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      shoreGeo.setIndex(idx);
      shoreGeo.computeVertexNormals();
    }
    // Each dry edge can carry two wraps, one from each neighbouring beach.
    // Across a tile, at most six wraps plus three alternating beach strips.
    const shores = new THREE.InstancedMesh(shoreGeo, sandMaterial(THREE), n * 9);
    const sandCell = new THREE.InstancedBufferAttribute(new Float32Array(n * 9 * 2), 2);
    shoreGeo.setAttribute('aSand', sandCell);
    shores.count = 0;
    shores.receiveShadow = true;
    shores.frustumCulled = false;
    shores.renderOrder = 1;
    const shoreOf = new Array(n).fill(null); // for each tile: where it is and which ways its sand faces
    const group = new THREE.Group();
    group.add(bodies, lids, shores);
    const M = new THREE.Matrix4(),
      Q = new THREE.Quaternion(),
      P = new THREE.Vector3(),
      SC = new THREE.Vector3(),
      UP = new THREE.Vector3(0, 1, 0),
      C = new THREE.Color(),
      soil = new Float32Array(n * 3), // the colour of each body before any tint
      seen = new Float32Array(n * 6), // the last tint and glow sent for each tile
      dirty = { matrix: false, color: false, glow: false, cell: false, shore: false };
    // Three r128 accepts a single contiguous update range and resets its
    // count to -1 after upload. Accumulate until then, even across flushes.
    function markTile(attribute, i) {
      const range = attribute.updateRange,
        size = attribute.itemSize,
        start = i * size;
      if (range.count === -1) {
        range.offset = start;
        range.count = size;
      } else {
        const end = Math.max(range.offset + range.count, start + size);
        range.offset = Math.min(range.offset, start);
        range.count = end - range.offset;
      }
    }
    seen.fill(-1);
    const white = new THREE.Color(1, 1, 1);
    for (let i = 0; i < n; i++) {
      bodies.setColorAt(i, white);
      lids.setColorAt(i, white);
    }
    return {
      group,
      meshes: [lids, bodies],
      // where a tile stands: its centre, the height of its top and of its foot, and which of six ways its top is turned
      place(i, x, z, top, bot, turn) {
        keys[i] = Math.round((x * 2) / Math.sqrt(3)) + stride * Math.round(z / 1.5);
        heights.set(keys[i], top);
        indices.set(keys[i], i);
        turns[i] = turn;
        const h = Math.max(0.02, top - LID - bot);
        Q.setFromAxisAngle(UP, (turn % 6) * (Math.PI / 3));
        M.compose(P.set(x, bot + h / 2, z), Q, SC.set(BODY_R, h, BODY_R));
        bodies.setMatrixAt(i, M);
        M.compose(P.set(x, top - LID / 2 + 0.002, z), Q, SC.set(LID_R, LID, LID_R));
        lids.setMatrixAt(i, M);
        dirty.matrix = true;
      },
      // what a tile is: its kind of ground, and which of the four paintings of it
      paint(i, kind, variant) {
        const k = ORDER.indexOf(KINDS[kind] ? kind : 'meadow'),
          at = k * VARIANTS + (variant % VARIANTS);
        cell.setXY(i, (at % GRID) / GRID, 1 - (Math.floor(at / GRID) + 1) / GRID);
        colours[i] = vividHex(KINDS[ORDER[k]].top);
        C.setHex(vividHex(KINDS[ORDER[k]].soil));
        soil[i * 3] = C.r;
        soil[i * 3 + 1] = C.g;
        soil[i * 3 + 2] = C.b;
        seen[i * 6] = -1; // its tint must be sent again
        markTile(cell, i);
        dirty.cell = true;
      },
      // how a tile is lit: a colour its top is multiplied by, and a glow added over it. Nothing is sent if neither changed.
      light(i, tint, glow) {
        const o = i * 6;
        if (Math.abs(seen[o] - tint.r) + Math.abs(seen[o + 1] - tint.g) + Math.abs(seen[o + 2] - tint.b) > 0.004 || seen[o] < 0) {
          seen[o] = tint.r;
          seen[o + 1] = tint.g;
          seen[o + 2] = tint.b;
          lids.setColorAt(i, tint);
          bodies.setColorAt(i, C.setRGB(soil[i * 3] * tint.r, soil[i * 3 + 1] * tint.g, soil[i * 3 + 2] * tint.b));
          markTile(bodies.instanceColor, i);
          markTile(lids.instanceColor, i);
          dirty.color = true;
        }
        if (Math.abs(seen[o + 3] - glow.r) + Math.abs(seen[o + 4] - glow.g) + Math.abs(seen[o + 5] - glow.b) > 0.002) {
          seen[o + 3] = glow.r;
          seen[o + 4] = glow.g;
          seen[o + 5] = glow.b;
          glowAttr.setXYZ(i, glow.r, glow.g, glow.b);
          markTile(glowAttr, i);
          dirty.glow = true;
        }
      },
      // which edges of a tile are shore: the tile's centre, the height of its top, and for each edge that touches water
      // the way it faces (an angle about the upright, 0 faces +z) and which of its ends taper. An empty list takes its sand away.
      shore(i, x, z, top, edges) {
        const was = shoreOf[i],
          sig = edges.map(e => e.yaw + ':' + e.ends).join();
        if (!edges.length && !was) return;
        if (was && was.top === top && was.sig === sig) return;
        shoreOf[i] = edges.length ? { x, z, top, edges, sig } : null;
        dirty.shore = true;
      },
      flush() {
        if (dirty.shore) {
          let k = 0;
          SC.set(1, 1, 1);
          for (const sh of shoreOf)
            if (sh)
              for (const e of sh.edges) {
                Q.setFromAxisAngle(UP, e.yaw);
                sandCell.setXY(k, ((e.ends % 3) * 320 + 32) / 1024, (Math.floor(e.ends / 3) * 192 + 32) / 512);
                shores.setMatrixAt(k++, M.compose(P.set(sh.x, sh.top + 0.006, sh.z), Q, SC));
              }
          shores.count = k;
          if (k) {
            shores.instanceMatrix.updateRange.count = k * 16;
            sandCell.updateRange.count = k * 2;
            shores.instanceMatrix.needsUpdate = sandCell.needsUpdate = true;
          }
        }
        if (dirty.matrix || dirty.cell) updateShelter();
        if (dirty.matrix) {
          bodies.instanceMatrix.needsUpdate = lids.instanceMatrix.needsUpdate = true;
        }
        if (dirty.color) bodies.instanceColor.needsUpdate = lids.instanceColor.needsUpdate = true;
        if (dirty.glow) glowAttr.needsUpdate = true;
        if (dirty.cell) cell.needsUpdate = true;
        dirty.matrix = dirty.color = dirty.glow = dirty.cell = dirty.shore = false;
      },
      // which tile a ray strikes first, or -1
      pick(ray) {
        if (dirty.matrix) updateShelter();
        const hits = ray.intersectObject(bodies, false);
        let nearest = hits[0]?.distance ?? Infinity,
          found = hits[0]?.instanceId ?? -1;
        for (let i = 0; i < n; i++) {
          const mask = masks[i];
          picker.geometry = pickLids[mask] ??= lidGeometry(THREE, mask);
          lids.getMatrixAt(i, M);
          picker.matrixWorld.multiplyMatrices(lids.matrixWorld, M);
          hits.length = 0;
          picker.raycast(ray, hits);
          for (const hit of hits)
            if (hit.distance < nearest) {
              nearest = hit.distance;
              found = i;
            }
        }
        return found;
      },
      dispose() {
        bodyGeo.dispose();
        lidGeo.dispose();
        shoreGeo.dispose();
        bodies.material.dispose();
        lids.material.dispose();
        shores.material.dispose();
        for (const m of [bodies, lids, shores]) m.dispose();
      },
    };
  }
  // the colour of a kind's top, for working out tints
  const top = kind => vividHex((KINDS[kind] || KINDS.meadow).top);
  return { create, top, KINDS, LID };
})();
