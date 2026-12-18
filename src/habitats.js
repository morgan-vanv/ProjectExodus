// Homes. Opaque pieces are welded by the site or upgrade owner.
const HABITATS = (() => {
  // Small architectural parts use flat painted faces where the back is always
  // against the wall. They weld into the same batches as the volumes and lamps.
  GEO.sash = new THREE.PlaneGeometry(1, 1);
  const HOUSE = {
    timber: 0x654333,
    brick: 0xa3533a,
    stone: 0x877b6c,
    blue: 0x367982,
    terra: [0xb04630, 0xcf5738, 0xdf6843],
    russet: [0x893d32, 0xa94934, 0xbd523a],
    fired: [0x953930, 0xb54635, 0xca5444],
    clay: [0xb5572f, 0xd6703c, 0xe58a51],
  };
  const { chalk, linen, pine, tar, slate, patina, enamel, ember, signal } = DIORAMA;

  // The same kiln and paint follow a plot through its upgrades. Roofs stay
  // in the village's red family, so housing still reads at island scale.
  const roofs = [HOUSE.terra, HOUSE.clay, HOUSE.fired],
    paint = [HOUSE.blue, 0x568052, 0x487299, patina],
    plaster = [chalk, 0xe9c395, 0xf0dcb4, 0xf3cc9e];
  const finish = tile => ({
    roof: roofs[Math.floor(hash(tile, 164) * roofs.length)],
    trim: paint[Math.floor(hash(tile, 165) * paint.length)],
    render: Math.floor(hash(tile, 166) * plaster.length),
  });

  // The local +z side is the entrance. Turns are about the local vertical, so
  // the same painted pane fits the street front, gable or rear of a turned house.
  function wallPanel(put, colour, w, h, x, y, z, side = 0) {
    const pane = put('sash', colour, w, h, 1, x, y, z);
    pane.rotateY((side * Math.PI) / 2);
    return pane;
  }
  function windowAt(put, x, y, z, side, width, height, split = false, blind = false) {
    const dx = [0, 1, 0, -1][side],
      dz = [1, 0, -1, 0][side],
      drawn = blind ? height * 0.43 : 0;
    // Leave a dark recess when the lit insert switches off.
    wallPanel(put, tar, width + 0.022, height + 0.025, x + dx * 0.003, y, z + dz * 0.003, side);
    wallPanel(put, glow(ember), width, height - drawn, x + dx * 0.007, y - drawn / 2, z + dz * 0.007, side).castShadow = false;
    if (split) wallPanel(put, HOUSE.timber, 0.011, height - drawn, x + dx * 0.01, y - drawn / 2, z + dz * 0.01, side);
    // A partly drawn blind breaks up ranks of identical lamps while leaving
    // the occupancy/power cue visible. The blind joins the opaque batch.
    if (blind) wallPanel(put, linen, width, drawn, x + dx * 0.007, y + (height - drawn) / 2, z + dz * 0.007, side);
  }

  // Lay overlapping courses over a plaster gable. Each successive lip catches
  // light on its cut edge. A continuous cap tile closes the ridge.
  function tiledRoof(put, w, d, y, rise, colours, wall = chalk) {
    const run = w / 2 + 0.041,
      pitch = Math.atan2(rise, run),
      course = Math.hypot(run, rise) / 3;
    put('gable', wall, w, (rise * w) / (2 * run), d, 0, y + (rise * 0.041) / run - 0.009, 0);
    put('box', HOUSE.timber, w + 0.019, 0.033, d + 0.018, 0, y + 0.011, 0);
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const t = (i + 0.5) / 3;
        put('box', colours[i], course + 0.019, 0.025, d + 0.082, s * run * (1 - t), y + t * rise + 0.005 * i, 0).rotateZ(-s * pitch);
      }
    }
    put('box', colours[2], 0.05, 0.035, d + 0.092, 0, y + rise + 0.012, 0);
  }
  function chimney(put, x, y, z) {
    put('chamfer', HOUSE.brick, 0.082, 0.204, 0.087, x, y - 0.102, z);
    put('box', 0xdeb78f, 0.096, 0.021, 0.102, x, y - 0.029, z);
    put('box', HOUSE.timber, 0.104, 0.029, 0.11, x, y - 0.005, z);
    put('box', tar, 0.057, 0.008, 0.061, x, y + 0.011, z);
  }
  function gardenTree(g, x, z, scale) {
    part(g, 'box', pine, 0.034, 0.22 * scale, 0.034, x, 0.11 * scale, z);
    part(g, 'puff', 0x42783d, 0.124 * scale, 0.15 * scale, 0.116 * scale, x, 0.234 * scale, z).rotation.z = 0.35;
    part(g, 'puff', 0x8eb746, 0.104 * scale, 0.12 * scale, 0.105 * scale, x - 0.042, 0.296 * scale, z + 0.024);
    part(g, 'puff', 0x699c3b, 0.095 * scale, 0.112 * scale, 0.105 * scale, x + 0.057, 0.269 * scale, z + 0.035);
  }

  function homeYard(g, tile) {
    const put = seat(g, 0, 0, 0);
    // A low yard with the lane continuing between the last two garden plots.
    put('cyl', 0xbda27b, 0.686, 0.014, 0.67, 0, 0.007, 0).castShadow = false;
    for (let i = 0; i < 6; i++) {
      const z = 0.197 + i * 0.119,
        x = -0.07 + 0.2 * (i / 5) ** 2;
      const p = put('box', i % 2 ? 0xd6c39c : 0xc5ae87, 0.158, 0.016, 0.106, x, 0.019, z);
      p.rotation.y = (hash(tile, 158 + i) - 0.5) * 0.3 + 0.08 * i;
      p.castShadow = false;
    }
  }
  function homestead(g, tile) {
    const main = seat(g, -0.18, -0.135, 0),
      wing = seat(g, 0.263, -0.144, Math.PI / 2),
      { roof, trim: shutters, render } = finish(tile);
    main('chamfer', HOUSE.stone, 0.571, 0.073, 0.54, 0, 0.043, 0);
    main('chamfer', plaster[render], 0.528, 0.301, 0.498, 0, 0.218, 0);
    tiledRoof(main, 0.528, 0.498, 0.337, 0.255, roof, plaster[render]);
    chimney(main, -0.11, 0.682, hash(tile, 162) < 0.5 ? -0.113 : 0.12);
    // The lintel and projecting stoop shelter a painted front door.
    main('box', HOUSE.timber, 0.142, 0.215, 0.03, 0.094, 0.17, 0.249);
    main('box', shutters, 0.102, 0.187, 0.015, 0.094, 0.157, 0.267);
    main('box', linen, 0.18, 0.036, 0.092, 0.094, 0.047, 0.288);
    main('box', HOUSE.russet[1], 0.192, 0.022, 0.097, 0.094, 0.284, 0.28).rotateX(0.23);
    main('puff', signal, 0.012, 0.012, 0.012, 0.125, 0.154, 0.278);
    windowAt(main, -0.124, 0.215, 0.249, 0, 0.095, 0.105, true);
    for (const s of [-1, 1]) {
      main('box', shutters, 0.031, 0.134, 0.017, -0.124 + s * 0.073, 0.215, 0.255);
      windowAt(main, -0.264, 0.21, s * 0.104, 3, 0.085, 0.099, true);
      windowAt(main, s * 0.125, 0.21, -0.249, 2, 0.092, 0.106, true, s === (render % 2 ? 1 : -1));
      wallPanel(main, shutters, 0.044, 0.126, s * 0.212, 0.21, -0.254, 2);
    }
    windowAt(main, 0, 0.423, 0.249, 0, 0.061, 0.063);
    main('box', pine, 0.183, 0.031, 0.05, -0.124, 0.14, 0.268);
    for (let i = 0; i < 4; i++) main('puff', i % 2 ? 0xe36b41 : 0x8dbd48, 0.025, 0.021, 0.021, -0.189 + 0.042 * i, 0.163, 0.277);
    // The kitchen's ridge meets the main house below its eaves.
    wing('chamfer', HOUSE.stone, 0.4, 0.066, 0.41, 0, 0.041, 0);
    wing('chamfer', 0xf1d8ab, 0.366, 0.229, 0.375, 0, 0.17, 0);
    tiledRoof(wing, 0.366, 0.375, 0.256, 0.152, HOUSE.russet, 0xf1d8ab);
    windowAt(wing, 0, 0.161, 0.1875, 0, 0.139, 0.09, true);
    for (const s of [-1, 1]) wallPanel(wing, shutters, 0.053, 0.113, s * 0.112, 0.161, 0.193);
    for (const s of [-1, 1]) windowAt(wing, s * 0.183, 0.161, 0, s === 1 ? 1 : 3, 0.136, 0.088, true);
    // A rain barrel, cut herb beds, pickets, and fruit tree frame the lane.
    part(g, 'drum', pine, 0.069, 0.144, 0.069, 0.525, 0.081, 0.014);
    part(g, 'cyl', 0x52899b, 0.054, 0.009, 0.054, 0.525, 0.155, 0.014);
    // One bed is in flower or fruit. Leave the other in leaf.
    const blooms = hash(tile, 167) < 0.5 ? 0xe95c36 : 0xffdf92;
    for (const x of [0.22, 0.392]) {
      part(g, 'box', 0x6b4932, 0.139, 0.037, 0.345, x, 0.029, 0.283);
      for (let j = 0; j < 4; j++) {
        const plant = part(g, 'puff', (j + (x > 0.3)) % 2 ? 0x739d31 : 0x9fcf42, 0.073, 0.058, 0.059, x, 0.071, 0.159 + j * 0.081);
        plant.rotation.y = j * 1.2;
        if (x > 0.3 && j !== render) part(g, 'puff', blooms, 0.029, 0.026, 0.029, x - 0.018, 0.122, 0.16 + j * 0.081);
      }
    }
    for (let i = 0; i <= 5; i++) part(g, 'box', 0xbf8b54, 0.034, 0.123, 0.03, 0.112 + i * 0.077, 0.069, 0.478);
    part(g, 'box', 0x93613e, 0.431, 0.024, 0.024, 0.306, 0.092, 0.465);
    gardenTree(g, -0.411, 0.327, 0.86 + hash(tile, 168) * 0.41);
    for (let i = 0; i < 4; i++) part(g, 'puff', i % 2 ? 0x628c39 : 0x78a143, 0.086, 0.105, 0.081, -0.434 + i * 0.08, 0.074, 0.482);
  }

  function terrace(g, x, z, yaw, count, roof, render) {
    const put = seat(g, x, z, yaw),
      w = 0.31,
      d = count * 0.273;
    put('chamfer', HOUSE.stone, w + 0.044, 0.067, d + 0.026, 0, 0.039, 0);
    // Slightly different renders and doors divide the party walls, even from
    // the rear where only a sliver of each house is visible between neighbours.
    for (let j = 0; j < count; j++) {
      const z0 = 0.273 * (j - (count - 1) / 2),
        colour = (j + render) % plaster.length;
      put('box', plaster[colour], w, 0.378, 0.273, 0, 0.247, z0);
      put('box', [HOUSE.blue, HOUSE.brick, 0x4d7252, pine][colour], 0.024, 0.149, 0.082, w / 2, 0.143, z0 - 0.066);
      put('box', linen, 0.073, 0.032, 0.109, w / 2 + 0.025, 0.047, z0 - 0.066);
      windowAt(put, w / 2, 0.161, z0 + 0.055, 1, 0.075, 0.08);
      windowAt(put, w / 2, 0.334, z0, 1, 0.142, 0.09, true);
      windowAt(put, -w / 2, 0.338, z0, 3, 0.109, 0.086, true, colour === 1);
      windowAt(put, -w / 2, 0.161, z0, 3, 0.085, 0.08, false, colour === 2);
      if (colour % 2 === 0) chimney(put, -0.066, 0.668, z0 - 0.04);
      else if (count === 4) {
        // Paired dormers on the street side break up the long run of tile.
        put('box', plaster[colour], 0.11, 0.106, 0.133, -0.116, 0.509, z0);
        windowAt(put, -0.171, 0.516, z0, 3, 0.076, 0.052);
        put('hip', roof[0], 0.166, 0.057, 0.179, -0.111, 0.557, z0).rotateY(Math.PI / 2);
      }
    }
    put('box', HOUSE.timber, w + 0.027, 0.023, d + 0.014, 0, 0.242, 0);
    tiledRoof(put, w, d, 0.427, 0.169, roof);
    for (const s of [-1, 1]) {
      const side = s > 0 ? 0 : 2;
      windowAt(put, 0, 0.334, (s * d) / 2, side, 0.124, 0.096, true);
      windowAt(put, 0, 0.16, (s * d) / 2, side, 0.095, 0.081);
      put('box', patina, 0.168, 0.019, 0.042, 0, 0.268, s * (d / 2 + 0.012));
    }
  }
  function squareLamp(g, x, z) {
    part(g, 'box', tar, 0.019, 0.243, 0.019, x, 0.142, z);
    part(g, 'box', glow(ember), 0.046, 0.064, 0.046, x, 0.277, z).castShadow = false;
    part(g, 'roof', slate, 0.056, 0.038, 0.056, x, 0.315, z).rotation.y = Math.PI / 4;
  }
  function block(g, tile) {
    const { roof, trim, render } = finish(tile);
    terrace(g, -0.337, -0.006, 0, 4, roof, render);
    terrace(g, 0.337, -0.103, Math.PI, 3, HOUSE.russet, (render + 1) % plaster.length);
    // A communal well and laundry line in the passage.
    part(g, 'drum', HOUSE.stone, 0.09, 0.103, 0.09, 0.006, 0.069, 0.03);
    part(g, 'cyl', 0x467e92, 0.068, 0.01, 0.068, 0.006, 0.122, 0.03);
    for (const s of [-1, 1]) part(g, 'box', pine, 0.019, 0.171, 0.019, 0.006 + s * 0.075, 0.17, 0.03);
    part(g, 'hip', HOUSE.terra[1], 0.243, 0.08, 0.178, 0.006, 0.246, 0.03);
    beam(g, HOUSE.timber, -0.18, 0.283, -0.327, 0.18, 0.283, -0.327, 0.009);
    [enamel, trim, linen, roof[2]].forEach((c, i) => {
      const height = 0.065 + hash(tile, 171 + i) * 0.055;
      part(g, 'box', c, 0.064, height, 0.011, -0.122 + i * 0.082, 0.283 - height / 2, -0.322).rotation.x = -0.12;
    });
    gardenTree(g, 0.338, 0.448, 0.94);
    squareLamp(g, 0.102, 0.352);
  }
  function tower(g, tile) {
    const put = seat(g, -0.127, -0.107, 0),
      { roof, trim, render } = finish(tile),
      base = 0.184,
      floor = 0.164,
      top = base + 6 * floor;
    part(g, 'cyl', 0xb7a98e, 0.663, 0.024, 0.651, 0, 0.017, 0);
    put('chamfer', HOUSE.stone, 0.589, base, 0.59, 0, base / 2 + 0.014, 0);
    put('box', tar, 0.156, 0.134, 0.03, 0, 0.098, 0.296);
    windowAt(put, 0, 0.107, 0.311, 0, 0.113, 0.089, true);
    put('box', patina, 0.277, 0.021, 0.133, 0, 0.185, 0.34).rotateX(0.088);
    put('chamfer', plaster[render], 0.53, 6 * floor + 0.027, 0.53, 0, base + 3 * floor, 0);
    // Repeated inset bays above a stone lobby. Each balcony wraps the corner.
    for (let f = 0; f < 6; f++) {
      const y = base + floor * f;
      put('box', f % 2 ? 0xd5bfa3 : HOUSE.brick, 0.552, 0.024, 0.552, 0, y + 0.014, 0);
      for (let side = 0; side < 4; side++) {
        const dx = [0, 1, 0, -1][side],
          dz = [1, 0, -1, 0][side];
        for (const offset of [-0.108, 0.108]) {
          const blind = hash(tile, 184 + f * 8 + side * 2 + (offset > 0)) < 0.3;
          windowAt(put, 0.265 * dx + dz * offset, y + 0.09, 0.265 * dz + dx * offset, side, 0.13, 0.08, true, blind);
        }
      }
      if (f % 2 === 0) {
        put('box', HOUSE.russet[1], 0.5, 0.024, 0.107, 0.012, y + 0.017, 0.296);
        put('box', 0xbc623f, 0.492, 0.042, 0.016, 0.012, y + 0.052, 0.34);
        put('box', HOUSE.russet[1], 0.102, 0.026, 0.29, 0.291, y + 0.017, 0.201);
        put('box', 0xbc623f, 0.016, 0.042, 0.29, 0.333, y + 0.052, 0.201);
        // Residents fill the balcony rail with planters, away from the lamps.
        const x = hash(tile, 176 + f) < 0.5 ? -0.137 : 0.14;
        put('box', trim, 0.158, 0.049, 0.066, x, y + 0.057, 0.36);
        for (const s of [-1, 1]) put('puff', s < 0 ? 0x749d32 : 0xa0bc45, 0.05, 0.042, 0.042, x + s * 0.036, y + 0.095, 0.363);
      }
    }
    // Stepped parapet, recessed rooftop floor and a small copper cistern.
    put('chamfer', HOUSE.timber, 0.591, 0.05, 0.591, 0, top - 0.007, 0);
    put('hip', roof[1], 0.625, 0.109, 0.626, 0, top + 0.016, 0);
    put('chamfer', linen, 0.348, 0.141, 0.39, 0, top + 0.126, 0);
    windowAt(put, 0, top + 0.137, 0.195, 0, 0.157, 0.053, true);
    for (const s of [-1, 1]) windowAt(put, s * 0.174, top + 0.137, 0, s === 1 ? 1 : 3, 0.157, 0.053, true);
    put('hip', roof[2], 0.427, 0.154, 0.484, 0, top + 0.19, 0);
    put('box', 0xf79055, 0.048, 0.024, 0.282, 0, top + 0.338, 0);
    put('drum', patina, 0.062, 0.157, 0.062, 0.211, top + 0.146, -0.179);
    put('box', tar, 0.014, 0.233, 0.014, -0.2, top + 0.18, -0.19);
    put('box', roof[2], 0.112, 0.049, 0.011, -0.147, top + 0.263, -0.19);
    // A small striped shop awning faces the square.
    const shop = seat(g, 0.423, 0.006, 0);
    shop('chamfer', 0xe6bd89, 0.267, 0.304, 0.547, 0, 0.177, 0);
    tiledRoof(shop, 0.267, 0.547, 0.305, 0.134, HOUSE.russet, linen);
    windowAt(shop, 0, 0.162, 0.274, 0, 0.16, 0.116, true);
    for (const s of [-1, 1]) {
      windowAt(shop, 0.1335, 0.162, 0.123 * s, 1, 0.146, 0.113, true);
      windowAt(shop, -0.1335, 0.162, 0.123 * s, 3, 0.146, 0.113, true);
    }
    for (let i = 0; i < 5; i++) shop('box', i % 2 ? chalk : trim, 0.055, 0.021, 0.126, (i - 2) * 0.055, 0.25, 0.321).rotateX(0.24);
    transformer(g, -0.475, 0.345);
    gardenTree(g, 0.213, 0.441, 1);
    gardenTree(g, 0.343, -0.439, 0.91);
    squareLamp(g, -0.241, 0.382);
  }
  const homes = [homestead, block, tower];
  return { homeYard, homes };
})();
