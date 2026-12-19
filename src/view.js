(function () {
  const S = Sim,
    $ = id => document.getElementById(id);
  const { DEFS, RES, TECH, EVENTS, COMPONENTS, COMP_ORDER } = S;
  // giving a mark of renown (#134): declared first, since putting a tool down ends it
  let giving = false,
    giveAt = 0,
    giveCache = [],
    nudging = false; // picking where a falling star should land instead, from the launch pad

  const H = 0.42,
    BOT = -1.6,
    SAVE_KEY = 'tidefall-save-v13',
    TAPE_KEY = 'tidefall-tape-v1',
    BEST_KEY = 'tidefall-best-v3',
    MAP_KEY = 'tidefall-map',
    NN = S.R + S.SEA,
    WIDE = (NN + 0.8) / 7.8;
  const ICON = {
    habitat: 'M4 11 12 4l8 7v9H4Z M10 20v-5h4v5',
    farm: 'M3 8h18M3 12h18M3 16h18M3 20h18',
    camp: 'M12 3l7 11H5Z M12 14v7',
    pasture: 'M3 9v10M9 9v10M15 9v10M21 9v10M3 12h18M3 16h18',
    dock: 'M3 10h14v4H3ZM7 14v6M13 14v6M2 21c2-2 4-2 6 0s4 2 6 0 4-2 6 0',
    wheel: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16ZM12 4v16M4 12h16M6.3 6.3l11.4 11.4M17.7 6.3 6.3 17.7',
    mine: 'M3 19 9 8l4 6 3-4 5 9Z',
    drill: 'M3 21h18M8 21l2-14h4l2 14M9 13h6M12 7V2M9 4h6M12 21v2',
    pit: 'M3 20h18M6 20 12 6l6 14M9 13h6M12 6V3',
    kiln: 'M5 20V12a7 7 0 0 1 14 0v8ZM10 20v-4h4v4M12 5V2',
    arc: 'M4 20V10h16v10ZM13 3 9 11h4l-2 6',
    smelter: 'M4 20V11l5 3v-3l5 3V5h4v15Z',
    factory: 'M7 7h10v10H7ZM10 10h4v4h-4ZM9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4',
    burner: 'M13 2 5 14h6l-1 8 8-12h-6Z',
    turbine: 'M12 12v9M12 12V3M12 12l8 4M12 12l-8 4',
    storehouse: 'M3 10 12 4l9 6v10H3Z M8 20v-6h8v6M8 17h8',
    station: 'M2 20h20M5 20v-9h14v9M3 11l9-6 9 6M9 20v-5h6v5M12 8v0M5 23h2M10 23h4M17 23h2',
    lab: 'M9 3h6M10 3v6L5 19a1 1 0 0 0 1 2h12a1 1 0 0 0 1-2L14 9V3',
    refinery: 'M4 20V9h5v11M11 20V5h4v15M17 20V12h3v8M3 20h18M13 2v3',
    still: 'M7 20V10a5 5 0 0 1 10 0v10ZM12 5V2M17 12h3v6',
    pad: 'M12 2c3 3 4 7 4 11H8c0-4 1-8 4-11Z M8 13l-3 5h4M16 13l3 5h-4M12 17v5',
    plant: 'M12 21v-9M12 12c0-4-3-6-7-6 0 4 3 6 7 6ZM12 14c0-3 2-5 6-5 0 3-2 5-6 5Z',
    treat: 'M3 20h18M5 20V11h6v9M13 20v-6h6v6M8 11V6M6 6h4M16 14V9M14 9h4M7 15h2M15 17h2',
    remediate: 'M3 20h18M6 20l3-7 3 4 2-3 4 6M12 3v5M9.500 5.500 12 8l2.500-2.500',
    irrigate: 'M3 20h18M12 3c3 4 5 6.500 5 9a5 5 0 0 1-10 0c0-2.500 2-5 5-9ZM7 20v-2M17 20v-2',
    pond: 'M3 15c0-3 4-5 9-5s9 2 9 5-4 5-9 5-9-2-9-5ZM7 15c1.500-1 3-1 4.500 0M13 16c1.500-1 3-1 4.500 0',
    capture: 'M4 20h16M7 20V9h10v11M9 9V5h6v4M10 13h4M10 16h4M12 5V2',
    hole: 'M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6M3 14c3 4 15 2 18-4M3 14c1-4 13-8 18-4',
    pump: 'M3 20h18M6 20v-7h6v7M12 16h5v-6M17 10h3M9 13V9M7 9h4',
    seed: 'M7 15a4 4 0 0 1 .500-8 5 5 0 0 1 9.500 1A3.500 3.500 0 0 1 17 15ZM9 18v2M12 18v3M15 18v2',
    tidal: 'M3 19c2-2 4-2 6 0s4 2 6 0 4-2 6 0M12 14a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 6v8M8 10h8',
    dam: 'M3 20h18M7 20L9 5h6l2 15M3 9c2-1.500 3-1.500 5 0M10 13h4M10 16.500h4',
    oilplant: 'M3 20h18M5 20V10h8v10M15 20V4h4v16M7 14h4M17 4c0-1.500 1.500-1.500 1.500-3',
    reactor: 'M4 20h16M6 20c0-7 2-8 2-14h8c0 6 2 7 2 14M9 6V4h6v2M12 11a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z',
    umine: 'M3 20h18M6 20l6-14 6 14M12 12a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3ZM12 6V3',
    reef: 'M3 19c2-2 4-2 6 0s4 2 6 0 4-2 6 0M8 15V9M8 9L6 7M8 11l2-2M15 15V7M15 10l2-2M15 12l-2-1.500',
    greenhouse: 'M3 20h18M5 20v-8l7-6 7 6v8M5 12h14M12 6v14M8.500 12v8M15.500 12v8',
    plantation:
      'M3 20h18M6 20v-5M6 15l-2.500-1M6 13l2.500-1.500M6 15V9M12 20v-7M12 13l-2.500-1.500M12 11l2.500-1.500M12 13V6M18 20v-5M18 15l-2.500-1M18 13l2.500-1.500M18 15V9',
    grove: 'M3 20h18M8 20v-6M8 14a3.500 3.500 0 1 1 0-7 3.500 3.500 0 0 1 0 7ZM16 20v-4M16 16a3 3 0 1 1 0-6 3 3 0 0 1 0 6ZM12 4v2M11 5h2',
    fusion:
      'M4 20h16M12 17a6 6 0 1 0 0-12 6 6 0 0 0 0 12ZM12 13.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5ZM12 3v2M12 17v3M5 11H3M21 11h-2',
    pub: 'M3 20h18M5 20V9l7-5 7 5v11M9 20v-5h6v5M9 11h6M16 4v3',
    sawmill:
      'M3 20h18M5 20v-7l7-4 7 4v7M12 17a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM12 11v6M9 14h6M9.900 11.900l4.200 4.200M14.100 11.900l-4.200 4.200',
    kelp: 'M3 20c2-2 4-2 6 0s4 2 6 0 4-2 6 0M8 17c-2-3 2-5 0-8s2-4 0-6M15 17c2-3-2-5 0-8s-1-3 0-5',
    platform: 'M3 21c2-1.500 4-1.500 6 0s4 1.500 6 0 4-1.500 6 0M4 10h16v3H4zM7 13v6M17 13v6M12 13v6M9 10V6h6v4',
    substation: 'M4 20h16M8 20V9h8v11M6 9h12M9 9V5M15 9V5M7 5h4M13 5h4M12 12l-1.500 3h3L12 18',
    reclaim: 'M3 19h18M5 19v-4h14v4M8 15v-3h8v3M12 4v6M9 7l3 3 3-3',
    rail: 'M7 3v18M17 3v18M5 6h14M5 11h14M5 16h14',
    tunnel: 'M3 20h18M5 20v-7a7 7 0 0 1 14 0v7M9 20v-6a3 3 0 0 1 6 0v6',
    crane: 'M6 21V4M3 21h6M6 4h14M6 4l5 4M17 4v7M15.500 11h3v3h-3ZM6 9l4-5',
    mill: 'M12 21V10M8 21h8M12 10 5 4M12 10l7-6M12 10l-7 5M12 10l7 5M9.500 21l1-6h3l1 6',
    quarry: 'M3 20h18M5 20v-5h5v-4h5V7h4v13',
    bore: 'M12 2v20M8 22l4-14 4 14M9 16h6M10 12h4',
    cryo: 'M6 20V8a3 3 0 0 1 6 0v12ZM14 20v-8a2.5 2.5 0 0 1 5 0v8ZM3 20h18M9 2v3',
    marsh: 'M3 20c2-2 4-2 6 0s4 2 6 0 4-2 6 0M7 17V8M12 17V5M17 17V9M6 8h2M11 5h2M16 9h2',
    levee: 'M3 20h18M5 20l3-9h8l3 9M2 14c2-1.5 3-1.5 4 0',
    boat: 'M3 15h18l-3 5H6ZM12 15V3M12 4l6 8h-6M2 22c2-1 3-1 5 0s3 1 5 0 3-1 5 0 3 1 5 0',
    well: 'M4 20h16M8 20l3-11 3 11M5 9l13-3M5 9v4M18 6v2',
    rig: 'M5 13h14M7 13v7M17 13v7M9 13V6h6v7M12 6V2M2 22c2-1 3-1 5 0s3 1 5 0 3-1 5 0 3 1 5 0',
    dredge: 'M4 13h12M6 13v7M14 13v7M8 13V7l9-4M17 3v9M15 12h4M2 22c2-1 3-1 5 0s3 1 5 0 3-1 5 0 3 1 5 0',
    fill: 'M3 20h18M5 16h14M8 12h8M12 3v6M9 6l3 3 3-3',
    channel: 'M9 3c0 5 6 7 6 12s-2 6-2 6M4 3c0 6 5 8 5 12s-1 6-1 6',
    unriver: 'M9 3c0 4 6 6 6 10M4 3c0 5 5 7 5 10M3 17h18M5 21h14M12 13v4M9 15l3 2 3-2',
    level: 'M3 20h18M4 16l5-9 3 5 2-3 6 7M12 2v4M10 4l2 2 2-2',
  };
  const TERRAIN = {
    meadow: 'Meadow',
    forest: 'Forest',
    hill: 'Hills',
    peak: 'Peak',
    barren: 'Parched ground',
    sea: 'Open sea',
    lake: 'Pond',
    marsh: 'Marsh',
  };
  const FEAT = {
    herd: 'A herd grazes here',
    vein: 'An ore vein',
    shoal: 'A shoal of fish',
    coal: 'A coal seam',
    helium: 'A helium pocket',
    uranium: 'Uranium from a fallen star',
    oil: 'Oil',
    nodules: 'A nodule field on the deep bed',
  };
  const COLOR = {
    meadow: 0x86ab5c,
    forest: 0x557f49,
    hill: 0xa3956c,
    peak: 0x8b8a91,
    barren: 0xc0a56f,
    sea: 0x3f6f78,
    lake: 0x6d6753,
    marsh: 0x6f8f5a,
  };
  const RCOL = {
    food: '#a6d382',
    timber: '#d0a079',
    ore: '#d98a5f', // rust: ore is the red rock, stone the pale one
    steel: '#9fc2d6',
    elec: '#7fe0d8',
    fuel: '#f0b040',
    know: '#c9a3f5',
    stone: '#cfcabb',
    helium: '#bfe8ff',
    uranium: '#b6f06a',
    propellant: '#f58fb0',
    oil: '#8f8496',
  };
  const LW = S.LANDWORK;
  // One picture for every stock, drawn the same way as the building icons. Wherever a stock is named in a small space
  // (a cost, the top bar, a badge over a site) its picture stands in for the word, and the word is on hover.
  const RICON = {
    food: 'M12 21V4M12 7.500 9.500 5M12 7.500 14.500 5M12 11 8.500 8M12 11l3.500-3M12 14.500 8.500 11.500M12 14.500l3.500-3M12 18l-3.500-3M12 18l3.500-3',
    timber:
      'M7.500 13a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7ZM16.500 13a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7ZM12 5a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7ZM7.500 16.500h.010M16.500 16.500h.010M12 8.500h.010',
    stone: 'M4 18l2-8 6-4 6 3 2 9ZM6 10l6 3 6-4M12 13v5',
    ore: 'M3 18 6 9l6-5 6 4 3 8-4 4H6ZM6 9l5 4 7-5M11 13l-1 7M15 16h.010',
    steel: 'M4 5h16v3H4ZM4 16h16v3H4ZM10 8v8M14 8v8',
    elec: 'M8 8h8v8H8ZM10 3v5M14 3v5M10 16v5M14 16v5M3 10h5M3 14h5M16 10h5M16 14h5',
    oil: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11ZM9.500 15a2.500 2.500 0 0 0 2.500 2.500',
    fuel: 'M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3-1-5 1-9Z',
    helium: 'M12 3a6 6 0 0 1 6 6c0 4-3 7-6 8-3-1-6-4-6-8a6 6 0 0 1 6-6ZM12 17v4M10 21h4',
    uranium:
      'M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 3v7M4.200 16.500l6.100-3.500M19.800 16.500l-6.100-3.500',
    propellant: 'M8 8h8v12H8ZM10 8V4h4v4M8 13h8',
    know: 'M12 7v13M12 7c-2-2-5-2-8-2v13c3 0 6 0 8 2M12 7c2-2 5-2 8-2v13c-3 0-6 0-8 2',
    power: 'M13 2 5 14h6l-1 8 8-12h-6Z',
    people: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2 20c0-3.300 2.700-6 6-6s6 2.700 6 6M17 11a2.500 2.500 0 1 0 0-5M17 14c2.800 0 5 2.200 5 5',
  };
  const rico = (r, col) =>
    `<svg class="ri" viewBox="0 0 24 24" style="color:${col || RCOL[r] || 'currentColor'}" role="img" aria-label="${RES[r] ? RES[r].name : r}"><path d="${RICON[r]}"/></svg>`;
  const costHtml = c =>
    Object.entries(c)
      .map(([r, q]) => `<span class="cost" style="--c:${RCOL[r]}" title="${RES[r].name}">${rico(r)}${q}</span>`)
      .join(' ');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  // ---------- three ----------
  const canvas = $('view');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  // Graphics: how many pixels are drawn (the picture is scaled up to the window), whether shadows are cast, and the soft top and bottom edges.
  const GFX = [
    ['low', 1.3e6, false, false],
    ['balanced', 3.7e6, true, false],
    ['high', 9e6, true, true],
  ];
  // The browser checks draw in software, where pixels are dear: they ask for a sketch (a quarter of the pixels each way, no
  // shadows). Everything else, the layout and what is clicked included, is as the player has it.
  const SKETCH = !!window.TIDEFALL_SKETCH,
    CALM = !!window.TIDEFALL_CALM; // the browser checks: no events of the game's own choosing, only what a check brings on
  let gfxAt = 1;
  try {
    const k = localStorage.getItem('tidefall-gfx');
    if (k !== null && +k >= 0 && +k < GFX.length) gfxAt = +k;
  } catch (e) {
    /* no storage */
  }
  const pixelRatio = () => {
    const w = canvas.clientWidth || innerWidth,
      h = canvas.clientHeight || innerHeight,
      dpr = Math.min(2, window.devicePixelRatio || 1);
    if (SKETCH) return 0.25;
    return Math.max(0.5, Math.min(dpr, Math.sqrt(GFX[gfxAt][1] / Math.max(1, w * h))));
  };
  renderer.setPixelRatio(pixelRatio());
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.5, 320);
  const cam = { theta: 0.55, phi: 0.9, dist: 56, target: new THREE.Vector3(0, 1.1, 0.8) };
  function placeCam() {
    camera.position.set(
      cam.target.x + cam.dist * Math.sin(cam.phi) * Math.sin(cam.theta),
      cam.target.y + cam.dist * Math.cos(cam.phi),
      cam.target.z + cam.dist * Math.sin(cam.phi) * Math.cos(cam.theta),
    );
    camera.lookAt(cam.target);
  }
  // The key grazes the ridges from screen right in the opening view. The sky fills their
  // shaded faces and the sea bounces blue-green light up under the trees.
  const daylight = { sky: 0.53, key: 0.76 };
  const hemi = new THREE.HemisphereLight(0xdaefff, 0x506a7d, daylight.sky);
  const sun = new THREE.DirectionalLight(0xffe4bb, daylight.key);
  sun.position.set(22, 24, -7);
  scene.add(hemi, sun);
  // Keep the texel grid fixed in world space through orbit, pan and zoom. Cover the
  // outermost hex plus its corners, and leave room for high ground in light space.
  const extent = Math.ceil(Math.sqrt(3) * NN + 2);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -extent, right: extent, top: extent, bottom: -extent, near: 9, far: 54 });
  sun.shadow.camera.updateProjectionMatrix();
  // A small normal offset keeps steep faces clean without floating buildings above the ground.
  sun.shadow.bias = -0.00032;
  sun.shadow.normalBias = 0.012;

  // Fog is evaluated by the existing materials, in the main pass. Anchor its start to
  // the focal plane so pulling the camera out never washes out the whole island.
  scene.fog = new THREE.Fog(0xa7cfdb);
  const fair = { sky: new THREE.Color(0xdaefff), key: new THREE.Color(0xffe4bb), air: new THREE.Color(0xa7cfdb) },
    hot = { sky: new THREE.Color(0xffbb92), key: new THREE.Color(0xff925f), air: new THREE.Color(0xf1ad84) },
    twilight = { sky: new THREE.Color(0xbecfff), key: new THREE.Color(0x91baff), air: new THREE.Color(0x475784) },
    rain = { sky: new THREE.Color(0xb1caff), key: new THREE.Color(0xc5dcff), air: new THREE.Color(0x7794aa) };
  let heat = 0;
  function lightIsland(storm, flash) {
    hemi.color.copy(fair.sky).lerp(hot.sky, heat).lerp(rain.sky, storm);
    sun.color.copy(fair.key).lerp(hot.key, heat).lerp(rain.key, storm);
    // Cloud cover diffuses the key more strongly than the ambient skylight.
    hemi.intensity = daylight.sky * (1 - 0.2 * storm) + flash;
    sun.intensity = daylight.key * (1 - 0.78 * storm);
    scene.fog.color.copy(fair.air).lerp(hot.air, heat).lerp(rain.air, storm);
    if (darkK > 0.004) {
      hemi.color.lerp(twilight.sky, darkK);
      sun.color.lerp(twilight.key, darkK);
      scene.fog.color.lerp(twilight.air, darkK);
      // Keep the shaded slopes readable through the existing eclipse veil.
      hemi.intensity *= 1 + 0.35 * darkK;
      sun.intensity *= 1 - 0.35 * darkK;
    }
    scene.fog.near = Math.max(0, cam.dist - 2);
    scene.fog.far = cam.dist + 57 - 11 * heat - 17 * storm;
  }

  const mats = new Map();
  const mat = c => {
    let m = mats.get(c);
    if (!m) {
      m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, metalness: 0, flatShading: true });
      m.userData.plain = true;
      mats.set(c, m);
    }
    return m;
  };
  const PAINT = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0, flatShading: true, vertexColors: true }); // one material for every plain-coloured part, with the colour carried by the mesh
  // A lit thing: a window, a lamp, a hot mouth. There is one material for each colour, shared by everything lit in it,
  // so all the lit parts of a building weld into one piece. Nothing may change one of these for a single building.
  const glowMats = new Map();
  const glow = c => {
    if (!glowMats.has(c)) glowMats.set(c, new THREE.MeshBasicMaterial({ color: c }));
    return glowMats.get(c);
  };
  const lakeMat = new THREE.MeshStandardMaterial({ color: 0x4fa6d8, roughness: 0.3, metalness: 0, flatShading: true });
  const fallMat = new THREE.MeshBasicMaterial({ color: 0xcfeaf7, transparent: true, opacity: 0.8 });
  const streakMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 });
  const capMat = new THREE.MeshBasicMaterial({ colorWrite: false });
  // Three looks for three things. Fouled ground is a grey-brown stain, fouled water is a murky olive, and oil on the water is a black sheet with a sheen.
  const sheet = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false });
  // Scarred ground is cracked, and stays cracked: dark lines drawn once and laid flat on the tile.
  const tilePlane = new THREE.PlaneGeometry(1.5, 1.5);
  let scarInk = null;
  const crackMat = () => {
    if (!scarInk) {
      const c = document.createElement('canvas');
      c.width = c.height = 128;
      const g = c.getContext('2d');
      g.strokeStyle = 'rgba(14,10,8,.9)';
      g.lineCap = 'round';
      let seed = 7;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) % 1000) / 1000;
      for (let i = 0; i < 7; i++) {
        let a = rnd() * 6.28,
          x = 64 + Math.cos(a) * 8,
          y = 64 + Math.sin(a) * 8;
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(x, y);
        for (let k = 0; k < 5; k++) {
          a += (rnd() - 0.5) * 1.3;
          x += Math.cos(a) * 9;
          y += Math.sin(a) * 9;
          if (Math.hypot(x - 64, y - 64) > 50) break;
          g.lineTo(x, y);
          g.lineWidth = Math.max(1, g.lineWidth - 0.4);
        }
        g.stroke();
      }
      scarInk = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false });
    }
    return scarInk;
  };
  const FRESH = { water: 0x49b4c6, dry: 0x9c8a66, murk: new THREE.Color(0x6f6a2c), clear: 0.84, deep: 0.24 }; // pond and river are one water: its colour, how far the bed shows through, and how much darker it is far from a bank; // the sea's own blue-green, a little lighter and clearer
  // The sea carries a faint pattern of wave crests that drifts across it.
  // Moving water, without a picture of waves. Both patterns are sums of whole-number sine waves, so they tile with no seam.
  const RIVER_W = 0.5,
    RIVER_BED = Ground.top('sea2'); // the bed of a river is the floor of the shallows
  function ripple(size, terms, shade) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d'),
      img = g.createImageData(size, size);
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++) {
        let v = 0,
          slope = 0;
        for (const [kx, ky, ph, w] of terms) {
          const angle = ((kx * x + ky * y) / size) * Math.PI * 2 + ph;
          v += w * Math.sin(angle);
          slope += ky * w * Math.cos(angle);
        }
        const k = shade(v, slope),
          i = (y * size + x) * 4;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = k;
        img.data[i + 3] = 255;
      }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  }
  // One mipmapped painting shared by the water maps. Interference between two
  // moving scales makes crests break up without repainting and uploading four
  // canvases every eighth of a second.
  let swellTex = null,
    seaMats = [];
  const SEA_TONE = { base: 220, trough: 196, crest: 255 };
  function swell() {
    if (!swellTex)
      swellTex = ripple(
        256,
        [
          [3, 5, 1.1, 1],
          [-5, 3, 3.3, 0.9],
          [6, -2, 0.2, 0.8],
          [2, -6, 2.6, 0.7],
          [-4, -4, 4.9, 0.6],
          [1, 12, 1.2, 0.28],
        ],
        // Light the windward slope only. Leave broad, quiet troughs
        // so the seabed and fishing grounds stay readable at play distance.
        (v, slope) => (slope > 2 && Math.abs(v - 0.85) < 0.27 ? SEA_TONE.crest : Math.max(SEA_TONE.trough, SEA_TONE.base + 5 * v)),
      );
    return swellTex;
  }

  /*COAST*/
  // Extend Phong only on the upward ocean face. Keep the existing lighting,
  // fog, warming and transparent overlay order, including pollution above surf.
  function oceanSurface(shader) {
    shader.uniforms.uDead = deadSea;
    shader.uniforms.uMurk = seaMurk;
    shader.uniforms.uCoast = { value: coast };
    shader.uniforms.uTime = surfClock;
    shader.uniforms.uDetail = surfDetail;
    shader.uniforms.uStorm = surfStorm;
    shader.vertexShader =
      'varying vec2 vSea;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSea = (modelMatrix * vec4(position, 1.0)).xz;');
    // High uses the analytic gradient of three crossed waves for sun reflections.
    // Only the normal changes. The water line, pick surface and shore stay fixed.
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <normal_fragment_maps>',
      `#include <normal_fragment_maps>
      if (uDetail == 2 && !uDead) {
        vec3 phase = vec3(dot(vSea,vec2(2.7,4.9)),dot(vSea,vec2(-5.3,2.2)),dot(vSea,vec2(7.4,9.1)))
          + vec3(1.65,-1.19,2.36)*uTime;
        vec3 slope = cos(phase)*vec3(0.014,0.009,0.003);
        vec2 tilt = vec2(dot(slope,vec3(2.7,-5.3,7.4)),dot(slope,vec3(4.9,2.2,9.1)));
        normal = normalize(mat3(viewMatrix)*vec3(-tilt.x,1.0,-tilt.y));
      }`,
    );
    shader.fragmentShader =
      `
      varying vec2 vSea;
      uniform bool uDead;
      uniform vec4 uMurk;
      uniform sampler2D uCoast;
      uniform float uTime;
      uniform int uDetail;
      uniform float uStorm;
    ` +
      shader.fragmentShader.replace(
        '#include <envmap_fragment>',
        `
      #include <envmap_fragment>
      vec3 coast = texture2D(uCoast, vSea / ${coastSpan.toFixed(6)} + 0.5).rgb;
      float shore = max(coast.r, coast.g);
      // In Phong, the two diffuse terms already include the material colour.
      // Recover incident light so the white water cools and dims in a storm.
      vec3 lightTint = clamp((reflectedLight.directDiffuse + reflectedLight.indirectDiffuse)
        / max(diffuseColor.rgb, vec3(0.01)), 0.20, 1.15);
      if (uDead) {
        // A matte, marbled film anchored to the bed. Reuse the sea map at
        // two scales. No moving Phong highlights or breaking wave texture.
        float bloom = texture2D(map, vSea * vec2(0.075, 0.105)).r;
        float specks = texture2D(map, vSea.yx * vec2(0.19, 0.24)).r;
        float scum = smoothstep(0.856, 0.934, 0.7 * bloom + 0.3 * specks);
        vec3 film = mix(vec3(0.30,0.425,0.335), vec3(0.49,0.525,0.314), scum);
        outgoingLight = lightTint * (film + vec3(0.11,0.10,0.045) * shore);
        diffuseColor.a = 0.70 + 0.08 * scum;
      } else {
        outgoingLight += lightTint * vec3(0.15, 0.14, 0.053) * coast.b;
        // Low has no open-water glitter. Skip the breaker math beyond shore.
        if (uDetail > 0 || shore > 0.0) {
          // A travelling front folds into short pale fans. Break it into
          // separate arcs where the crests are out of phase, even on Low.
          float pulse = sin(dot(vSea, vec2(3.1, -2.8)) + 1.85 * uTime);
          float swell = sin(dot(vSea, vec2(6.2, 4.7)) + pulse - 1.25 * uTime);
          float wash = coast.r + 0.052 * pulse + 0.043 * swell;
          if (uDetail > 0) {
            float lace = texture2D(map, vSea * vec2(0.132, 0.215) + vec2(0.006, -0.017) * uTime).r;
            float glitter = smoothstep(0.91, 0.995, lace);
            float wave = sin(dot(vSea, vec2(2.7, 4.9)) + 1.65 * uTime);
            wash += 0.55 * (lace - 0.86);
            glitter *= smoothstep(0.15, 0.9, wave) * (1.0 - 0.72 * uStorm);
            float rim = 1.0 - abs(dot(normal, normalize(vViewPosition)));
            outgoingLight += lightTint * (vec3(0.035, 0.065, 0.075) * rim * rim + vec3(0.18, 0.17, 0.12) * glitter);
          }
          float edge = smoothstep(0.84, 0.99, wash) * (0.68 + 0.26 * swell);
          float fan = 1.0 - smoothstep(0.012, 0.068, abs(wash - 0.62 + 0.08 * uStorm));
          float foam = clamp(0.35 * coast.g + edge + fan * smoothstep(-0.3, 0.65, pulse + uStorm) * 0.67, 0.0, 1.0);
          outgoingLight += lightTint * (vec3(0.09, 0.24, 0.17) * shore);
          outgoingLight = mix(outgoingLight, lightTint * vec3(0.86, 0.99, 0.96), foam * 0.88);
          diffuseColor.a += foam * 0.27;
        }
        // Composite the common pollution layer once in straight alpha.
        // Its colour and coverage match the existing local murk material.
        if (uMurk.a > 0.0) {
          diffuseColor.a += (1.0 - diffuseColor.a) * uMurk.a;
          outgoingLight = mix(outgoingLight, uMurk.rgb, uMurk.a / diffuseColor.a);
        }
      }
    `,
      );
  }
  // Each freshwater map has its own UV transform for pond, stream or waterfall.
  const waterTex = {};
  // Surface and waterfall materials belong to one tile. Their textures and
  // the marsh material live across maps and must survive a tile rebuild.
  const freshMaterials = new Set();
  const SEA_SPAN = 26.2 / 3.5; // how far across the island one copy of the sea's picture reaches
  const waterOf = key => {
    if (!waterTex[key]) {
      swell();
      const t = new THREE.CanvasTexture(swellTex.image);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      if (key === 'pond') t.repeat.set(1.9 / SEA_SPAN, 1.9 / SEA_SPAN);
      else t.repeat.set(0.2, key === 'in' ? 1 : 0.2);
      waterTex[key] = t;
    }
    return waterTex[key];
  };
  const FLOW = { in: () => waterOf('in'), out: () => waterOf('out') };
  const STAIN_STEPS = 6,
    stainMat = [0.14, 0.26, 0.38, 0.5, 0.62, 0.74].map(o => sheet(0x3d342c, o)),
    murkMat = [0.14, 0.26, 0.38, 0.5, 0.62, 0.74].map(o => sheet(0x77742f, o));
  const seepMat = new THREE.MeshBasicMaterial({ color: 0x0d0b0f }),
    seepRing = [0, 1].map(() => new THREE.MeshBasicMaterial({ color: 0xffd58a, transparent: true, opacity: 0.8, depthWrite: false }));
  const SEEP_RING = new THREE.TorusGeometry(1, 0.035, 5, 28).rotateX(Math.PI / 2);
  const oilMat = new THREE.MeshStandardMaterial({ color: 0x16131a, roughness: 0.15, metalness: 0.6, flatShading: true });
  const GEO = {
    hex: new THREE.CylinderGeometry(0.965, 0.965, 1, 6),
    box: new THREE.BoxGeometry(1, 1, 1),
    cone: new THREE.ConeGeometry(1, 1, 6),
    // Downward-facing bases are hidden in the crop rows. The stems meet
    // the soil and enter the lowest crown, so neither end is exposed.
    spray: new THREE.ConeGeometry(1, 1, 6, 1, true),
    stem: new THREE.CylinderGeometry(1, 1, 1, 6, 1, true),
    roof: new THREE.ConeGeometry(1, 1, 4),
    ring: new THREE.TorusGeometry(1, 0.3, 6, 16).rotateX(Math.PI / 2), // a fat ring lying flat
    ball: new THREE.IcosahedronGeometry(1, 1),
    hoop: new THREE.TorusGeometry(1, 0.07, 6, 28).rotateX(Math.PI / 2), // a thin ring lying flat
    // a cooling tower: a unit high and a unit across at the foot, drawn in to a waist two thirds of the way up
    // and opening a little again at the lip
    tower: new THREE.LatheGeometry(
      Array.from({ length: 9 }, (_, i) => {
        const y = i / 8,
          k = (y - 0.68) / 0.68;
        return new THREE.Vector2(0.5 * Math.sqrt(0.3 + 0.7 * k * k), y);
      }),
      14,
    ),
    // a pitched roof: a ridge along z, eaves a unit apart, a unit high and a unit long
    gable: (() => {
      const A = [-0.5, 0, -0.5],
        B = [0.5, 0, -0.5],
        C = [0, 1, -0.5],
        D = [-0.5, 0, 0.5],
        E = [0.5, 0, 0.5],
        F = [0, 1, 0.5],
        g = new THREE.BufferGeometry();
      g.setAttribute(
        'position',
        new THREE.Float32BufferAttribute([D, E, F, B, A, C, A, D, F, A, F, C, E, B, C, E, C, F, A, B, E, A, E, D].flat(), 3),
      );
      g.computeVertexNormals();
      return g;
    })(),
    cyl: new THREE.CylinderGeometry(1, 1, 1, 8),
    rock: new THREE.DodecahedronGeometry(1, 0),
    dome: new THREE.SphereGeometry(1, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2),
    puff: new THREE.IcosahedronGeometry(1, 0),
  };
  /*KIT*/
  function part(parent, geo, material, sx, sy, sz, x, y, z) {
    const m = new THREE.Mesh(GEO[geo], typeof material === 'number' ? mat(material) : material);
    m.scale.set(sx, sy, sz);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }

  let world,
    water,
    st,
    // The interface's own notes on this game, kept beside the rules' state and saved with it: notices already shown (miles),
    // and whether its score went into the best runs (scored). The rules never read them.
    notes = { miles: {}, scored: false },
    ground = null, // every tile's body and painted top: see ground.js
    views = new Map(),
    seaVis = 0.5,
    seaPrev = 0.5,
    seaSpeed = 0;
  // climate warnings waiting to be shown, the one on screen, and the ground the sea will take soon (tile -> eta in seconds)
  let climQ = [],
    climCur = null,
    climT = 0,
    reach = new Map();
  const SEA0 = new THREE.Color(0x2f86a6),
    SEA1 = new THREE.Color(0x53cabb),
    deadSea = { value: false },
    seaMurk = { value: new THREE.Vector4() },
    PARCH = new THREE.Color(0xc4a265);
  const tideMat = [0.28, 0.5, 0.8].map(
    o => new THREE.MeshBasicMaterial({ color: 0x9be3ff, transparent: true, opacity: o, depthWrite: false }),
  );
  const RING = new THREE.RingGeometry(0.8, 0.95, 6, 1, Math.PI / 2);
  RING.rotateX(-Math.PI / 2);
  const FAMCOL = {
    fields: 0xcfe07a,
    homes: 0xf2b27a,
    learning: 0xc9a3f5,
    metal: 0xa9c4d8,
    fuel: 0xf0b040,
    power: 0xfff0a0,
    launch: 0x9fd8ff,
    restore: 0x9be08a,
    sea: 0x7fd0e8,
  };
  const cluMat = Object.fromEntries(
    Object.entries(FAMCOL).map(([k, c]) => [
      k,
      new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.7, depthWrite: false }),
    ]),
  );
  let cluSig = '',
    cluLabels = [];
  function syncClusters() {
    const sig = st.clusters.map(c => c.fam + c.tier + ':' + c.tiles.join('.')).join('|');
    if (sig === cluSig) return;
    cluSig = sig;
    for (const t of st.list) if (t.v && t.v.clu) t.v.clu.visible = false;
    for (const el of cluLabels) el.remove();
    cluLabels = st.clusters.map(c => {
      for (const i of c.tiles) {
        const t = st.list[i];
        if (!t.v.clu) {
          t.v.clu = new THREE.Mesh(RING, cluMat[c.fam]);
          t.v.clu.renderOrder = 4;
          world.add(t.v.clu);
        }
        t.v.clu.material = cluMat[c.fam];
        t.v.clu.visible = true;
        t.v.clu.position.set(t.x, 0, t.z);
      }
      const el = document.createElement('div');
      el.className = 'clab';
      el.style.setProperty('--c', '#' + FAMCOL[c.fam].toString(16).padStart(6, '0'));
      el.textContent = c.name;
      el.title = S.FAMILIES[c.fam].tiers
        .slice(0, c.tier)
        .map(x => x.perk)
        .join('; ');
      el.c = c;
      $('labels').appendChild(el);
      return el;
    });
  }
  let seed = Number.isInteger(window.TIDEFALL_SEED) ? window.TIDEFALL_SEED : (Date.now() % 100000) | 0,
    mapId = 'island';
  try {
    const m = localStorage.getItem(MAP_KEY);
    if (S.MAPS[m]) mapId = m;
  } catch (e) {
    /* no storage */
  }
  // ---------- choosing a map: every new colony starts here ----------
  let pickSeed = 0,
    pickMap = 'island';
  const MAPCOL = {
    sea: '#2c4f5a',
    meadow: '#a8c66c',
    forest: '#3b7046',
    hill: '#b08c5a',
    peak: '#8f8d96',
    lake: '#58b4e0',
    barren: '#c0a56f',
    marsh: '#6f8f5a',
  };
  function mapSvg(k) {
    const w = S.create(pickSeed, k);
    let h = '';
    for (const t of w.list) {
      let pts = '';
      for (let c = 0; c < 6; c++)
        pts += `${(t.x + Math.sin((c * Math.PI) / 3) * 0.98).toFixed(2)},${(t.z + Math.cos((c * Math.PI) / 3) * 0.98).toFixed(2)} `;
      h += `<polygon points="${pts}" fill="${t.river ? MAPCOL.lake : MAPCOL[t.terrain]}"/>`;
    }
    return `<svg viewBox="-17 -15 34 30" aria-hidden="true">${h}</svg>`;
  }
  function drawMaps() {
    $('mapCards').innerHTML = Object.keys(S.MAPS)
      .map(
        k =>
          `<button class="mapcard${k === pickMap ? ' on' : ''}" data-m="${k}">${mapSvg(k)}<b>${S.MAPS[k].name}</b><span>${S.MAPS[k].blurb}</span><span class="mapof"><i class="good">Plenty</i> ${S.MAPS[k].plenty}</span><span class="mapof"><i class="bad">Scarce</i> ${S.MAPS[k].scarce}</span></button>`,
      )
      .join('');
    $('mapGo').textContent = `Land on ${S.MAPS[pickMap].name === 'The Spine' ? 'the Spine' : 'the ' + S.MAPS[pickMap].name.toLowerCase()}`;
  }
  function openMaps(keepSeed) {
    pickSeed = keepSeed ? seed : ((seed * 7 + 13) % 99991) | 0;
    pickMap = mapId;
    $('mapBack').textContent = started && !st.over ? 'Back to this colony' : 'Back';
    drawMaps();
    veil('endVeil', false);
    veil('intro', false);
    veil('mapVeil', true);
  }
  $('mapCards').onclick = ev => {
    const b = ev.target.closest('[data-m]');
    if (!b) return;
    pickMap = b.dataset.m;
    snd('tick');
    for (const c of $('mapCards').children) c.classList.toggle('on', c.dataset.m === pickMap);
    $('mapGo').textContent = `Land on ${S.MAPS[pickMap].name === 'The Spine' ? 'the Spine' : 'the ' + S.MAPS[pickMap].name.toLowerCase()}`;
  };
  $('mapRoll').onclick = () => {
    pickSeed = ((pickSeed * 7 + 13) % 99991) | 0;
    drawMaps();
  };
  $('mapGo').onclick = () => {
    veil('mapVeil', false);
    newGame(pickSeed, pickMap);
    started = true;
    paused = false;
    syncCtl();
    snd('tick');
    Sound.startMusic();
  };
  $('mapBack').onclick = () => {
    veil('mapVeil', false);
    if (st.over) veil('endVeil', true);
    else if (!started) veil('intro', true);
  };
  let speed = 1,
    paused = true,
    started = false,
    tool = null,
    sel = null,
    hover = null,
    launching = null,
    acc = 0,
    saveAcc = 0,
    drawer = false;
  // The sea bed steps down with the depth of the water, so the shelf round the island is seen and not only priced.
  const BED_DROP = [0, 0, 1.3]; // how far below the shallows the bed of deep water lies, in levels: a step you can see
  const topY = t => (S.groundLevel(t) - BED_DROP[S.depthOf(t)]) * H;
  // Which way a tile of track runs: toward each neighbour it joins (more track, a station, a storehouse). Alone, it lies straight.
  // The sea floor shows through the water: pale sand in the shallows, then weed-green, then dark out deep.
  function railArms(t) {
    const arms = S.nbrs(st, t)
      .filter(n => n && !n.flooded && (n.rail || (n.b && (n.b.type === 'station' || n.b.type === 'storehouse'))))
      .map(n => ({ a: Math.atan2(n.x - t.x, n.z - t.z), len: Math.hypot(n.x - t.x, n.z - t.z) / 2 }));
    if (!arms.length) arms.push({ a: 0, len: 0.6 }, { a: Math.PI, len: 0.6 });
    else if (arms.length === 1) arms.push({ a: arms[0].a + Math.PI, len: 0.4 });
    return arms;
  }
  const store = (() => {
    try {
      localStorage.setItem('__t', '1');
      localStorage.removeItem('__t');
      return localStorage;
    } catch (e) {
      return null;
    }
  })();
  function save() {
    if (!store || !st || !started || rep) return;
    try {
      if (st.over) {
        store.removeItem(SAVE_KEY);
        store.removeItem(TAPE_KEY);
      } else {
        const raw = S.serialize(st, notes);
        store.setItem(SAVE_KEY, raw);
        const T = tapeNow();
        if (T) {
          T.savedHash = Tape.hash(raw);
          store.setItem(TAPE_KEY, JSON.stringify(T));
        }
      }
    } catch (e) {
      /* saving is a convenience only */
    }
  }
  // ---------- the run tape: every call that changed this run, so a playtest can be played back (src/tape.js) ----------
  // A run that takes the place of another (a new island, a file, a dev save) gets a fresh tape on the next frame; one that
  // comes back from the browser's save carries on the tape saved with it.
  let rep = null; // a tape being played back, in dev mode
  const tapeNow = () => (Tape.R.st === st ? Tape.R.tape : null);
  function tapeFollow() {
    if (rep || !st || Tape.R.st === st) return;
    Tape.record(S, st, { build: window.BUILD || null, calm: CALM });
  }
  function tapeResume(raw) {
    let T = null;
    try {
      T = JSON.parse(store.getItem(TAPE_KEY));
    } catch (e) {
      /* none kept */
    }
    Tape.resume(S, st, T, Tape.hash(raw));
    if (Tape.R.tape === T && T) T.ui.push([T.n, Math.round((Date.now() - T.wall0) / 100) / 10, 'reloaded']);
  }
  // What the player clicked and pressed, for lining a transcript up with the game. Never what they type into a box.
  function trailOf(el) {
    const x =
      el && el.closest && el.closest('[id],[data-a],[data-act],[data-k],[data-ty],[data-tab],[data-dev],[data-c],[data-o],button,a');
    if (!x || x === canvas) return null;
    const bits = [x.id ? '#' + x.id : x.tagName.toLowerCase()];
    for (const k of ['a', 'act', 'k', 'ty', 'tab', 'cat', 'dev', 'c', 'o', 'p', 'r'])
      if (x.dataset && x.dataset[k] != null) bits.push(k + '=' + x.dataset[k]);
    const words = (x.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 28);
    if (words && !x.id) bits.push('"' + words + '"');
    return bits.join(' ');
  }
  addEventListener(
    'click',
    ev => {
      const what = trailOf(ev.target);
      if (what) Tape.note(what);
    },
    true,
  );
  addEventListener(
    'keydown',
    ev => {
      if (ev.repeat || ev.target.closest('input, textarea, select')) return;
      Tape.note('key ' + (ev.ctrlKey || ev.metaKey ? 'ctrl+' : '') + ev.key);
    },
    true,
  );
  addEventListener('visibilitychange', () => Tape.note(document.hidden ? 'tab hidden' : 'tab shown'));

  function hash(t, n) {
    const x = Math.sin(t.q * 127.1 + t.r * 311.7 + n * 74.7) * 43758.5453;
    return x - Math.floor(x);
  }

  // Nine sizes and four stages of dieback. Only rebuild when a stage changes,
  // so rising pollution gradually strips more crowns even on fully grown land.
  const growthStage = t => Math.round(Math.max(0, Math.min(1, t.stand)) * 8),
    diebackStage = t => Math.max(0, Math.min(4, Math.ceil((t.poll - 0.5) * 8))),
    standQ = t => growthStage(t) * 5 + diebackStage(t),
    ashAge = t => 1 - t.ash / S.ASH.secs,
    ashStage = t => {
      const age = ashAge(t);
      return age < 0.4 ? 0 : age < 0.76 ? 1 : age < 0.92 ? 2 : 3;
    };
  // Plant geometry is welded directly into the tile. A fourth channel records
  // how freely each point can move, with zero at the root. The region copies
  // these bytes once, including on regrowth, and the GPU bends the branches.
  function foliage(d) {
    const positions = [],
      colors = [],
      flex = [],
      paint = new THREE.Color();
    function vertex(p, tint, weight) {
      positions.push(p[0], p[1], p[2]);
      paint.setHex(tint);
      const light = p[3] ?? 1;
      colors.push(paint.r * light, paint.g * light, paint.b * (0.24 + 0.76 * light));
      flex.push(Math.round(255 * Math.max(0, Math.min(1, p[1] * weight))));
    }
    function tri(a, b, c, tint, weight = 0.88) {
      vertex(a, tint, weight);
      vertex(b, tint, weight);
      vertex(c, tint, weight);
    }
    function twig(x, z, h, r, dx, dz, tint, y = 0, cut = 0) {
      // Taper the trunk as it bends into the canopy.
      const taper = cut && !y ? 0.2 : 0.52,
        ring = (a, high) => [
          x + high * dx + Math.sin(a) * r * (1 - taper * high),
          y + high * h,
          z + high * dz + Math.cos(a) * r * (1 - taper * high),
          0.68 + 0.42 * high,
        ];
      for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 0.4,
          b = (i + 1) * Math.PI * 0.4;
        tri(ring(a, 1), ring(a, 0), ring(b, 1), tint);
        tri(ring(b, 1), ring(a, 0), ring(b, 0), tint);
        if (cut) tri(ring(a, 1), ring(b, 1), [x + dx, y + h, z + dz], cut);
      }
    }
    function crown(x, y, z, r, h, turn, tint, pine = false) {
      // Deciduous crowns have a broad shoulder. Alternating long branch
      // tips give firs a broken skirt and a much sharper profile.
      const n = pine ? 8 : 6,
        top = [x + 0.24 * r * Math.cos(turn), y + h, z + 0.24 * r * Math.sin(turn), 1.23],
        base = [x, y - h * (pine ? 0.16 : 0.89), z, 0.58],
        ring = (i, upper) => {
          const a = turn + (i * 2 * Math.PI) / n + upper * 0.36,
            reach = r * (upper ? 0.69 : 1) * (pine && i % 2 ? 0.61 : 1) * (0.96 + 0.13 * Math.cos(3 * a)),
            rise = (pine ? (i % 2 ? 0.16 : -0.04 + 0.14 * Math.cos(a)) : 0.22 * Math.sin(2 * a)) + upper * 0.69;
          return [x + Math.sin(a) * reach, y + rise * h, z + Math.cos(a) * reach * (pine ? 1 : 0.9), 0.86 + 0.23 * upper];
        };
      for (let i = 0; i < n; i++) {
        const a = ring(i, 0),
          b = ring(i + 1, 0);
        tri(b, a, base, tint);
        if (pine) tri(a, b, top, tint);
        else {
          const c = ring(i, 1),
            e = ring(i + 1, 1);
          tri(c, a, e, tint);
          tri(e, a, b, tint);
          tri(c, e, top, tint);
        }
      }
    }
    function stalk(x, y, z, h, r, tint) {
      // Two crossing slivers keep short stems legible from every azimuth.
      for (let i = 0; i < 2; i++) {
        const u = i ? r : 0,
          v = i ? 0 : r;
        const a = [x - u, y, z - v],
          b = [x + u, y, z + v],
          c = [x + u * 0.6, y + h, z + v * 0.6],
          e = [x - u * 0.6, y + h, z - v * 0.6];
        tri(a, b, c, tint, 3.4);
        tri(c, e, a, tint, 3.4);
        tri(c, b, a, tint, 3.4);
        tri(a, e, c, tint, 3.4);
      }
    }
    function tuft(x, z, turn, h, tint, bloom, y = 0) {
      // A fan of folded blades under a small, upward-facing blossom.
      for (let j = 0; j < 4; j++) {
        const a = turn + j * 2.4,
          dx = Math.sin(a),
          dz = Math.cos(a),
          w = 0.135 * h,
          reach = h * (j % 2 ? 0.69 : 0.35),
          rise = h * (j % 2 ? 0.57 : 0.95),
          left = [x - dz * w, y, z + dx * w, 0.64],
          right = [x + dz * w, y, z - dx * w, 0.64],
          tip = [x + dx * reach, y + rise, z + dz * reach, 1.23];
        tri(left, right, tip, tint, 3.4);
        tri(right, left, tip, tint, 3.4);
      }
      if (!bloom) return;
      stalk(x, y, z, h, 0.037 * h, tint);
      const mid = [x, y + h, z, 0.85],
        petal = i => {
          const a = turn + (i * Math.PI) / 5,
            r = h * (i % 2 ? 0.19 : 0.33);
          return [x + Math.sin(a) * r, y + h * (1.06 + Math.cos(a) * 0.08), z + Math.cos(a) * r, 1.12];
        };
      for (let j = 0; j < 10; j++) tri(petal(j), petal(j + 1), mid, bloom, 3.4);
    }
    function reed(x, y, z, a, h, tint, head) {
      tuft(x, z, a, h * 0.7, tint, 0, y);
      stalk(x, y, z, h, 0.01, tint);
      if (head) stalk(x, y + h * 0.76, z, h * 0.26, 0.023, 0x86482d);
    }
    // A split slab with a pitched top. Rigid vertices share the same region
    // as the flexible stems, so wind only catches the plants growing around it.
    function slab(x, z, a, w, depth, h, stone, cap) {
      const c = Math.cos(a),
        s = Math.sin(a),
        rim = [
          [-1, -0.46],
          [-0.8, 0.72],
          [0.3, 1],
          [1, 0.4],
          [0.75, -0.85],
          [-0.42, -0.96],
        ],
        ring = (i, top) => {
          const [u, v] = rim[i % 6],
            l = w * (top ? u * 0.76 + 0.11 : u),
            r = depth * (top ? v * 0.66 - 0.06 : v);
          return [x + c * l - s * r, top ? h * (0.84 + 0.24 * u - 0.15 * v) : -0.024, z + s * l + c * r, top ? 1.08 : 0.56];
        };
      for (let i = 0; i < 6; i++) {
        const a = ring(i, true),
          b = ring(i + 1, true),
          base = ring(i, false),
          next = ring(i + 1, false);
        tri(a, base, next, stone, 0);
        tri(next, b, a, stone, 0);
        tri(a, b, [x, h * 0.96, z, 1.17], i < 2 ? cap : stone, 0);
      }
    }
    // The leaves make a single low mass, with folded ridges that catch the
    // light. Stressed plants flatten, leaving rusty seed heads above the straw.
    function rosette(x, z, turn, size, tint, dry) {
      for (let j = 0; j < 7; j++) {
        const a = turn + j * 2.4,
          r = size * (j % 2 ? 1 : 0.72),
          u = Math.cos(a) * r,
          v = Math.sin(a) * r,
          y = r * (j % 2 ? 0.5 : 0.91) * (1 - 0.32 * dry),
          root = [x, 0.002, z, 0.58],
          tip = [x + u, y, z + v, 1.22],
          leaf = k => [x + u * 0.53 - v * k, y * 0.83, z + v * 0.53 + u * k, k > 0 ? 0.92 : 1.05];
        tri(root, leaf(0.21), tip, tint, 3);
        tri(root, tip, leaf(-0.21), tint, 3);
      }
    }
    function finish(walled, grass) {
      if (!positions.length) return;
      // Prune the outer tips against the six wall planes. The inner posts
      // sit at 0.705, leaving room for storm sway up to the capstones.
      if (walled) {
        const limit = 0.63;
        for (let i = 0; i < positions.length; i += 3) {
          const x = Math.abs(positions[i]),
            z = Math.abs(positions[i + 2]),
            reach = Math.max(x, (x + Math.sqrt(3) * z) / 2);
          if (reach <= limit) continue;
          positions[i] *= limit / reach;
          positions[i + 2] *= limit / reach;
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
      geo.setAttribute('aFlex', new THREE.Uint8BufferAttribute(flex, 1, true));
      geo.computeVertexNormals();
      const mesh = new THREE.Mesh(geo, PAINT);
      mesh.userData.grass = grass;
      mesh.userData.baked = true;
      mesh.castShadow = mesh.receiveShadow = true;
      d.add(mesh);
    }
    return { twig, crown, tuft, reed, slab, rosette, finish };
  }

  const PINES = elev => (elev >= 5 ? 0.89 : elev >= 3 ? 0.55 : 0.14),
    NEEDLES = [
      [0x1d624c, 0x267b56, 0x449463],
      [0x245c53, 0x31786a, 0x52977d],
      [0x356d43, 0x508944, 0x70a951],
    ],
    LEAVES = [
      [0x528c3d, 0x78a744],
      [0x398551, 0x6eaa50],
      [0x669c44, 0x9cbf52],
      [0x307d51, 0x51a766],
      [0x7a9a3d, 0xbeae44],
    ];

  // Two uneven clumps and a pair of outriders. Return to the same planting
  // after a reload, a thinning or a change of graphics settings. Earlier
  // entries are the oldest trees, so a young stand has both clumps already.
  const GROVE = [
    [-0.21, -0.13, 1.18],
    [0.38, 0.21, 1.01],
    [-0.5, 0.24, 0.84],
    [0.07, -0.51, 0.92],
    [-0.03, 0.49, 0.83],
    [0.52, -0.22, 0.73],
    [-0.52, -0.39, 0.69],
    [0.29, 0.56, 0.59],
  ];
  function groveRoot(t, i, turn, clear) {
    if (t.rail) {
      // Track ends at face centres, including the axis of an isolated line.
      // The four oblique corners leave room for the ballast on every route.
      const x = t.levee ? 0.56 : 0.61;
      return [i === 0 || i === 3 ? x : -x, (i % 2 ? -x : x) / Math.sqrt(3)];
    }
    if (clear) {
      const angle = turn + (((i * 3) % 8) * Math.PI) / 4,
        r = t.levee ? 0.56 : 0.65;
      return [Math.cos(angle) * r, Math.sin(angle) * r];
    }
    const [u, v] = GROVE[i],
      c = Math.cos(turn) * (t.levee ? 0.84 : 1),
      s = Math.sin(turn) * (t.levee ? 0.84 : 1);
    return [u * c - v * s + 0.07 * (hash(t, i) - 0.5), u * s + v * c + 0.07 * (hash(t, i + 10) - 0.5)];
  }
  // Older saves could put a cache in find. Never alter the foliage over a buried cache.
  const remnant = t => t.find === 'ruin' || t.find === 'wreck';
  function trees(plants, t, g, feat) {
    const stage = diebackStage(t),
      turn = hash(t, 125) * Math.PI * 2,
      c = Math.cos(turn),
      s = Math.sin(turn),
      // A shared bias gives each grove a dominant species and leaf colour.
      pines = PINES(t.elev) + (hash(t, 87) - 0.5) * 0.64,
      leaf = Math.floor(hash(t, 88) * LEAVES.length),
      clear = remnant(t) || feat,
      // The opening camera looks down this row. A full canopy on the lip
      // of a bank can hide a whole village or hull one step downhill.
      below = S.nbrs(st, t).find(n => n && n.x < t.x && n.z < t.z),
      drop = below ? Math.min(2, t.elev - below.elev) * H : 0,
      // A line of slim aspens leaves room for trains even at junctions.
      scale = t.rail ? (t.levee ? 0.415 : 0.5) : clear ? 0.68 : 1,
      density = (t.rail ? 2 : 4) * (1 + g),
      count = Math.round(density),
      pale = stage > 1 ? [0x744736, 0xb76534, 0xd89841] : stage ? [0x736533, 0xa89538, 0xcbae4a] : null;
    for (let i = 0; i < (t.rail ? 4 : GROVE.length); i++) {
      const [x, z] = groveRoot(t, i, turn, clear),
        a = turn + i * 2.4;
      // Leave a window onto ruins and revealed deposits.
      if (clear && x * 0.5 + z * 0.86 > 0.2) continue;
      if (t.spring && Math.hypot(x - 0.3, z - 0.3) < 0.48) continue;
      if (i >= count) {
        if (!t.v.tended && !t.rail && g >= 0.25) plants.rosette(x, z, a, 0.135, stage ? 0xc09a41 : 0x8cb950, Math.min(2, stage));
        continue;
      }
      // The last tree in a thickening stand enters as a sapling. Keep
      // the same root, species and final silhouette as the mature grove.
      const growth = Math.min(1, density - i),
        height = GROVE[i][2] * (0.36 + 0.64 * g) * (0.89 + 0.24 * hash(t, i + 20)) * scale * growth,
        sight = 1.16 + 0.78 * (0.5 * x + 0.866 * z) - drop,
        size = drop > 0 && Math.abs(0.866 * x - 0.5 * z) < 0.58 ? Math.min(height, Math.max(0.3, sight)) : height,
        pine = !t.rail && hash(t, i + 70) < pines,
        choice = hash(t, i + 90),
        aspen = t.rail || (!pine && choice > 0.76),
        dx = Math.cos(a) * size,
        dz = Math.sin(a) * size,
        bark = aspen ? 0xc5af82 : 0x774631;
      // Branches emerge from the trunk, including on bare snags. Their
      // vertices share the canopy's bend weight at the same height.
      const bare = (i + Math.floor(turn)) % 4 < stage - 1,
        h = size * (bare ? 0.67 : pine ? 0.76 : aspen ? 0.61 : 0.54),
        lean = pine ? 0.045 : aspen ? 0.068 : 0.13,
        X = x + dx * lean,
        Z = z + dz * lean,
        wood = bare ? 0x655049 : bark;
      plants.twig(x, z, h, size * (aspen ? 0.044 : 0.064), dx * lean, dz * lean, wood, 0, bare ? 0xb9a688 : 0);
      if (bare || (!t.v.tended && !pine && !aspen && g > 0.26)) {
        for (const sign of [-1, 1]) {
          const low = 0.56 + sign * 0.13;
          plants.twig(
            x + dx * lean * low,
            z + dz * lean * low,
            (bare ? 0.198 : 0.244) * size,
            0.036 * size,
            -sign * dz * 0.2 + 0.055 * dx,
            sign * dx * 0.2 + 0.055 * dz,
            wood,
            low * h,
            bare ? 0x9c7964 : 0,
          );
        }
      }
      if (bare) continue;
      const k = size * (1 - 0.105 * stage);
      if (pine) {
        // The lowest, longest limbs sweep out almost horizontally. Stagger
        // the skirts and pull the leader up above the other two whorls.
        const color = pale || NEEDLES[Math.floor(choice * NEEDLES.length)];
        // Foresters trim the low boughs and leave a gap above the floor.
        for (let j = t.v.tended ? 1 : 0; j < 3; j++) {
          const y = 0.25 + j * 0.216;
          plants.crown(
            x + dx * lean * y,
            size * y,
            z + dz * lean * y,
            k * (0.346 - j * 0.066),
            size * (j === 2 ? 0.419 : 0.294),
            a + j * 1.7,
            color[j],
            true,
          );
        }
      } else if (aspen) {
        plants.crown(X, h, Z, k * 0.192, k * 0.426, a, pale ? pale[1] : 0x9fb745);
        plants.crown(X + dx * 0.085, h - 0.128 * size, Z + dz * 0.085, k * 0.14, k * 0.229, a + 0.6, pale ? pale[0] : 0x7e9d34);
      } else {
        const color = pale || LEAVES[i % 3 ? leaf : Math.floor(choice * LEAVES.length)];
        plants.crown(X, h + 0.075 * size, Z, 0.336 * k, 0.224 * k, a, color[1]);
        if (g > 0.26 && !t.v.tended) {
          plants.crown(X + dz * 0.214, h - 0.075 * size, Z - dx * 0.214, 0.234 * k, 0.183 * k, a + 0.86, color[0]);
          plants.crown(X - dz * 0.207, h + 0.011 * size, Z + dx * 0.207, 0.247 * k, 0.171 * k, a - 0.72, color[0]);
        }
      }
    }
    if (clear || t.rail || t.spring || t.levee || t.v.tended || t.terrain !== 'forest') return;
    // A fork of fallen wood over a mat of dry fronds. Tended stands
    // retain their trunks and crowns, with the space below cleared out.
    for (const side of [-1, 1]) {
      const x = (0.48 * c + 0.415 * s) * side,
        z = (0.48 * s - 0.415 * c) * side,
        dry = Math.min(2, stage);
      if (g > 0.38) {
        const u = side * (0.64 * c + 0.77 * s),
          v = side * (0.64 * s - 0.77 * c);
        plants.twig(x - v * 0.15, z + u * 0.15, 0.051, 0.046, 0.34 * v, -0.34 * u, 0x865233, 0.04, 0xeac48a);
        plants.twig(x, z, 0.11, 0.029, 0.11 * u, 0.11 * v, 0x78462e, 0.06, 0xeac48a);
      }
      plants.rosette(x - side * 0.17 * c, z - side * 0.17 * s, turn, 0.221, dry ? 0xb76732 : 0xd69943, 1);
      plants.tuft(x - side * 0.153 * s, z + side * 0.153 * c, turn + 1.3, 0.191, dry ? 0xb45126 : 0xe9bd69);
    }
  }

  // The charcoal follows the same roots that held the stand. Construction
  // clears the stumps but leaves the painted ash visible around the plot.
  function burntGround(plants, t, feat) {
    if (t.b || t.river || t.sapling) return;
    const stage = t.v.ashStage,
      turn = hash(t, 125) * Math.PI * 2,
      clear = remnant(t) || feat;
    for (let i = 0; i < (t.rail ? 4 : 6); i++) {
      const [x, z] = groveRoot(t, i, turn, clear);
      if (clear && x * 0.5 + z * 0.86 > 0.2) continue;
      if (t.spring && Math.hypot(x - 0.3, z - 0.3) < 0.48) continue;
      const a = turn + i * 2.4,
        c = Math.cos(a),
        s = Math.sin(a),
        k = (t.rail ? 0.48 : clear ? 0.65 : 1) * GROVE[i][2],
        h = k * (0.18 + 0.27 * hash(t, i + 20)) * (1 - stage * 0.16);
      plants.twig(x, z, h, 0.093 * k, 0.05 * c, 0.05 * s, 0x211f25, 0, 0x585457);
      if (i % 2 === 0)
        plants.twig(x + 0.028 * c, z + 0.028 * s, h * 0.36, 0.039 * k, -0.12 * k * s, 0.12 * k * c, 0x27252a, h * 0.56, 0x716761);
      if (!stage) plants.slab(x, z, a, 0.21 * k, 0.15 * k, 0.025, 0x373335, 0xd6cdbd);
      if (stage >= 2 && !t.rail) {
        plants.tuft(x - 0.1 * s, z + 0.1 * c, a, k * (stage === 2 ? 0.17 : 0.29), 0xb7d654);
        if (stage === 3) plants.rosette(x + 0.09 * s, z - 0.09 * c, a, k * 0.19, 0x78b649, 0);
      }
    }
  }

  function groundCover(plants, t, feat) {
    if (t.b || t.rail || t.levee || t.river || t.v.worked || t.sapling) return;
    const hill = t.terrain === 'hill',
      reserved = remnant(t) || feat || t.spring,
      dry = t.v.kind === 'wilt2' ? 2 : t.v.kind === 'wilt1' ? 1 : 0;
    let turn = t.spring ? Math.PI * 1.25 : hash(t, 472) * 6.28; // away from spring at (+0.3, +0.3)
    if (hill) {
      // The outcrop sits uphill. Leave its downhill side for shrubs.
      let best = 0;
      for (const n of S.nbrs(st, t)) {
        if (!n || n.flooded) continue;
        const score = hash(n, 357) + (n.terrain === 'peak' ? 3 : Math.max(0, n.elev - t.elev));
        if (!t.spring && score > best) {
          best = score;
          turn = Math.atan2(n.z - t.z, n.x - t.x) + (hash(t, 374) - 0.5) * 0.63;
        }
      }
      const c = Math.cos(turn),
        s = Math.sin(turn),
        scale = reserved ? 0.64 : 0.67 + 0.42 * hash(t, 474),
        side = hash(t, 477) > 0.5 ? 1 : -1,
        radius = reserved ? 0.625 : 0.497,
        high = t.elev > 5 || best > 3,
        rock = high ? 0x867b79 : 0x98846f,
        lichen = high ? 0xc6b594 : 0x9da65c;
      // Fractures follow the contour. The largest block sits uphill and a
      // low fan of scree trails away from the split end.
      const block = (u, v, yaw, w, depth, h, stone, cap) => {
        const r = radius + v * scale,
          x = c * r - s * u * scale * side,
          z = s * r + c * u * scale * side;
        plants.slab(x, z, turn + yaw * side, w * scale, depth * scale, h * scale, stone, cap);
      };
      block(-0.08, 0.05, 1.36, 0.324, 0.196, (high ? 0.27 : 0.18) + 0.15 * hash(t, 478), rock, lichen);
      block(0.157, -0.094, 1.77, 0.228, 0.135, 0.152, 0xa79781, 0xcaba94);
      block(-0.31, -0.115, 1.28, 0.12, 0.09, 0.098, 0x716766, rock);
      if (hash(t, 479) > 0.45) block(0.398, -0.042, 1.86, 0.083, 0.07, 0.078, rock, 0xb8a482);
      const foot = radius - 0.188 * scale,
        along = side * 0.127 * scale;
      plants.rosette(c * foot + s * along, s * foot - c * along, turn, 0.215 * scale, 0x849448, 0);
      plants.tuft(c * foot - s * along, s * foot + c * along, turn, 0.16 * scale, 0xb0a955);
      if (!reserved) spill(plants, t, dry, turn);
      return;
    }

    // One curved swathe of flowers with a short, broken tail. Its roots
    // stay put when a neighbour is felled, and as the grass dies back.
    const c = Math.cos(turn),
      s = Math.sin(turn),
      spread = (hash(t, 311) < 0.5 ? -1 : 1) * (0.62 + hash(t, 312) * 0.46),
      scale = reserved ? 0.55 : 0.86 + hash(t, 314) * 0.27,
      radius = reserved ? 0.64 : 0.22 + hash(t, 313) * 0.12,
      bloom = [0xfff1cb, 0xffbc59, 0xd3adf3, 0xeea4a1][Math.floor(hash(t, 315) * 4)],
      tint = dry === 2 ? 0xbc8144 : dry ? 0xb5a549 : t.elev > 2 ? 0x75983f : 0x569349;
    for (let i = 0; i < (dry === 2 || reserved ? 2 : 4); i++) {
      const u = [-0.19, 0, 0.18, 0.43][i] * spread * scale,
        v = radius + [0.02, -0.08, -0.04, 0.08][i] * scale,
        x = c * v - s * u,
        z = s * v + c * u,
        a = turn + i * 2.4,
        h = [0.185, 0.24, 0.174, 0.12][i] * scale;
      plants.rosette(x, z, a, h, tint, dry);
      if (dry) {
        if (i < 2) plants.reed(x, 0, z, a, h * (1.3 - dry * 0.23), 0xb88e45, true);
      } else {
        if (i < 3) plants.tuft(x, z, a, h * (0.93 + 0.3 * hash(t, i + 329)), tint, bloom);
        if (i === 1 && !reserved) plants.tuft(x + c * 0.13 * scale, z + s * 0.13 * scale, a + 1, h * 0.87, tint, bloom);
      }
    }
    if (!reserved && dry < 2) spill(plants, t, dry);
  }

  // Weld the remaining static pieces by material before region batching.
  const flat = new Map(),
    _m4 = new THREE.Matrix4(),
    _n3 = new THREE.Matrix3(),
    _v = new THREE.Vector3();
  let shadowDirty = true;
  function flatGeo(g) {
    let f = flat.get(g);
    if (!f) {
      const n = g.index ? g.toNonIndexed() : g;
      f = { pos: n.attributes.position.array, nor: n.attributes.normal.array };
      flat.set(g, f);
    }
    return f;
  }
  // The model palette already distinguishes steel from plaster, timber and earth.
  // Carry its finish through the weld in one byte per vertex, keeping a single draw.
  const STEEL = new Set([DIORAMA.iron, DIORAMA.zinc, DIORAMA.copper, 0x8f979b, 0x6f7a80, 0xaab0b3, 0xb7c0c5, 0x3f4448, 0x6c7378, 0xcfd6d8]);
  const BUILDING_PAINT = PAINT.clone();
  BUILDING_PAINT.onBeforeCompile = shader => {
    shader.vertexShader =
      'attribute float aSteel; varying float vSteel;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vSteel = aSteel;');
    shader.fragmentShader =
      'varying float vSteel;\n' +
      shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, 0.47, vSteel);',
      );
  };

  // Only broad static parts shelter their neighbours. Measure in each part's
  // own axes so a rotated terrace casts no tint beyond its eaves.
  function buildingShelter(parts) {
    const blocks = [];
    for (const part of parts) {
      const { x, y, z } = part.scale;
      if (
        (part.geometry !== GEO.box && part.geometry !== GEO.chamfer && part.geometry !== GEO.gable && part.geometry !== GEO.hip) ||
        x * z < 0.045 ||
        y < 0.035
      )
        continue;
      part.updateMatrix();
      blocks.push({ part, inverse: part.matrix.clone().invert() });
    }
    const q = new THREE.Vector3();
    return (part, p, normal) => {
      // Fade cool contact colour up from the footing. Offset along the face
      // normal so the outside of a flush join stays bright.
      let shade = Math.max(0, 1 - Math.max(0, p.y) / 0.22) * 0.24 * (1 - Math.max(0, normal.y));
      for (const b of blocks) {
        if (part === b.part) continue;
        q.copy(p).addScaledVector(normal, 0.045).applyMatrix4(b.inverse);
        const size = b.part.scale;
        const dy =
          b.part.geometry === GEO.gable || b.part.geometry === GEO.hip ? Math.max(-q.y, q.y + 2 * Math.abs(q.x) - 1) : Math.abs(q.y) - 0.5;
        const gap = Math.max(0, (Math.abs(q.x) - 0.5) * size.x, dy * size.y, (Math.abs(q.z) - 0.5) * size.z);
        shade = Math.max(shade, 0.17 * (1 - gap / 0.075));
      }
      return shade;
    };
  }
  function bake(group, keep, building = false) {
    const by = new Map();
    for (const c of group.children)
      if (c.isMesh && c.visible && !keep.includes(c) && !c.material.transparent && c.children.length === 0 && !c.userData.baked) {
        const m0 = c.material.userData.plain ? PAINT : c.material,
          key = m0.uuid + (c.castShadow ? 's' : 'f');
        let a = by.get(key);
        if (!a) by.set(key, (a = { material: m0, cast: c.castShadow, list: [] }));
        a.list.push(c);
      }
    for (const { material, cast, list } of by.values()) {
      if (list.length < 2 && material !== PAINT) continue;
      if (list.length < 2 && list[0].material.userData.plain) continue;
      let total = 0;
      for (const c of list) total += flatGeo(c.geometry).pos.length;
      const pos = new Float32Array(total),
        nor = new Float32Array(total),
        col = material === PAINT ? new Float32Array(total) : null,
        steel = building && col ? new Uint8Array(total / 3) : null,
        shelter = steel ? buildingShelter(list) : null,
        point = steel ? new THREE.Vector3() : null;
      let o = 0;
      for (const c of list) {
        c.updateMatrix();
        _m4.copy(c.matrix);
        _n3.getNormalMatrix(_m4);
        const f = flatGeo(c.geometry);
        if (steel && STEEL.has(c.material.color.getHex())) steel.fill(255, o / 3, (o + f.pos.length) / 3);
        for (let k = 0; k < f.pos.length; k += 3) {
          _v.set(f.pos[k], f.pos[k + 1], f.pos[k + 2]).applyMatrix4(_m4);
          pos[o + k] = _v.x;
          pos[o + k + 1] = _v.y;
          pos[o + k + 2] = _v.z;
          _v.set(f.nor[k], f.nor[k + 1], f.nor[k + 2])
            .applyMatrix3(_n3)
            .normalize();
          nor[o + k] = _v.x;
          nor[o + k + 1] = _v.y;
          nor[o + k + 2] = _v.z;
          if (col) {
            const cc = c.material.color;
            const shade = shelter ? shelter(c, point.fromArray(pos, o + k), _v) : 0;
            const finish = steel ? stockFinish(c, f.pos[k], f.pos[k + 1], f.pos[k + 2]) : 1;
            col[o + k] = cc.r * finish * (1 - shade);
            col[o + k + 1] = cc.g * finish * (1 - 0.84 * shade);
            col[o + k + 2] = cc.b * finish * (1 - 0.6 * shade);
          }
        }
        o += f.pos.length;
        group.remove(c);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      if (steel) g.setAttribute('aSteel', new THREE.BufferAttribute(steel, 1, true));
      const m = new THREE.Mesh(g, steel ? BUILDING_PAINT : material);
      m.castShadow = cast;
      m.receiveShadow = true;
      m.userData.baked = true;
      group.add(m);
    }
  }
  // Which painted top a tile wears. The sea floor goes by how far it is from land, and a pond has the same bed as the shallows.
  // A pond that touches another pond is part of a lake: open water from edge to edge. One on its own is a round pool.
  const WILT = ['meadow', 'wilt1', 'wilt2']; // a meadow's ground as it withers: thirds of the way to bare
  function groundKind(t) {
    if (t.terrain === 'sea') return S.depthOf(t) > 1 ? 'sea3' : 'sea1'; // the water's colour is its depth: pale shallows, dark deep
    if (t.terrain === 'lake') return 'meadow'; // a pond is a pool in the grass, however many lie together
    if (t.terrain === 'meadow' && !t.flooded && t.ash > 0) return 'ash'; // a fire's ash, until it is spent
    if (t.terrain === 'meadow' && !t.flooded) return WILT[Math.min(WILT.length - 1, Math.floor((t.wither || 0) * WILT.length))]; // dying grass yellows on its way to bare
    return t.terrain;
  }
  // Which edges of a tile are shore: low ground beside the sea, or ground level with a lake or a marsh. Cliffs have none.
  const SANDY = ['meadow', 'forest', 'barren', 'hill'];
  // does tile t have sand along its edge with n?
  function sandy(t, n) {
    if (!t || !n || !t.v || t.flooded || t.river || !SANDY.includes(t.terrain)) return false;
    const top = topY(t),
      sea = n.terrain === 'sea' || n.flooded,
      still = n.terrain === 'marsh' && !n.flooded; // a marsh (a pond has its own bank)
    return (sea && top - st.sea * H < 0.75) || (still && Math.abs(top - topY(n)) < 0.3);
  }
  // A tile's sand, as edges: the way each faces and which cut of sand lies on it (see Ground's SAND_ENDS). An edge on the
  // water gets a strip whose ends run on at full depth where the beach carries on round the corner, on this tile's next
  // edge or on the tile that shares the corner, and taper away where it meets dry ground. Where the beach carries on to
  // the next tile, the edge the two tiles share gets a wrap of sand at its seaward end, so the beaches meet along it.
  function shoreOf(t) {
    if (t.flooded || t.river || !SANDY.includes(t.terrain)) return [];
    const ns = S.nbrs(st, t),
      out = [],
      face = n => Math.atan2(n.x - t.x, n.z - t.z),
      // which end of an edge's strip the corner shared with `other` is: a sixth of a turn on from the way it faces is u = 1
      endAt = (yaw, other) => ((((face(other) - yaw) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) < Math.PI ? 2 : 1);
    ns.forEach((n, k) => {
      if (!sandy(t, n)) return;
      const yaw = face(n);
      let ends = 0;
      for (const side of [ns[(k + 5) % 6], ns[(k + 1) % 6]]) {
        if (!side) ends = 3;
        else if (sandy(t, side))
          continue; // more of this tile's own beach
        else if (sandy(side, n))
          out.push({ yaw: +face(side).toFixed(4), ends: endAt(face(side), n) === 2 ? 5 : 4 }); // the next tile's beach: wrap round to meet it
        else ends |= endAt(yaw, side); // dry ground: the sand tapers away
      }
      out.push({ yaw: +yaw.toFixed(4), ends });
    });
    return out;
  }
  // ---- paths ----
  // Anything that runs across tiles (a river now; track and roads later) is drawn the same way: a smooth curve
  // through the tile, and a ribbon laid along it.
  //
  // A path enters and leaves a tile through the middle of an edge, heading straight across that edge, so the piece in
  // the next tile carries on in the same direction and the whole run winds without a corner. Both ends of the curve
  // pull toward the middle of the tile, so a path through a tile passes close to its middle whichever way it turns.
  const PATH_STEPS = 12;
  // The points of a curve from a to b. `from` and `to` are where it is pulled toward on the way: the middle of the tile
  // for a path that crosses it, or any other point for one that joins another path.
  function pathCurve(a, from, to, b) {
    const pts = [];
    for (let i = 0; i <= PATH_STEPS; i++) {
      const u = i / PATH_STEPS,
        v = 1 - u,
        k0 = v * v * v,
        k1 = 3 * v * v * u,
        k2 = 3 * v * u * u,
        k3 = u * u * u;
      pts.push({ x: k0 * a.x + k1 * from.x + k2 * to.x + k3 * b.x, z: k0 * a.z + k1 * from.z + k2 * to.z + k3 * b.z });
    }
    return pts;
  }
  // A ribbon along a curve. `across` is its cross-section: points [how far to the side, how high], joined in order, so
  // two points make a flat strip and more make a bank or a rail. `tint` gives each strip of the section its colour.
  // The ribbon's texture runs along it: v counts distance from the start, u goes across.
  function pathRibbon(pts, across, tint) {
    const buf = ribbonInto({ pos: [], uv: [], col: [] }, pts, across, tint),
      geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uv, 2));
    if (tint) geo.setAttribute('color', new THREE.Float32BufferAttribute(buf.col, 3));
    geo.computeVertexNormals();
    return geo;
  }
  // The same ribbon, added to the corners, picture places and colours of a shape that is being put together from
  // several pieces. A curve that ends where it began is joined there without a notch.
  function ribbonInto(buf, pts, across, tint) {
    const C = new THREE.Color(),
      n = pts.length,
      loop = n > 3 && Math.hypot(pts[0].x - pts[n - 1].x, pts[0].z - pts[n - 1].z) < 1e-6,
      side = pts.map((p, i) => {
        if (p.railNormal) return p.railNormal;
        const q = pts[loop && i === n - 1 ? 1 : Math.min(n - 1, i + 1)],
          o = pts[loop && i === 0 ? n - 2 : Math.max(0, i - 1)],
          dx = q.x - o.x,
          dz = q.z - o.z,
          L = Math.hypot(dx, dz) || 1;
        return { x: -dz / L, z: dx / L };
      }),
      // A river bank has a different section at each point. Roads and rails keep a fixed profile.
      cuts = pts.map((p, i) => (typeof across === 'function' ? across(p, side[i], loop) : across));
    let run = 0;
    const at = [0];
    for (let i = 1; i < n; i++) at.push((run += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z)));
    for (let i = 0; i < n - 1; i++)
      for (let k = 0; k < cuts[i].length - 1; k++) {
        const quad = [
          [i, k],
          [i + 1, k + 1],
          [i + 1, k],
          [i, k],
          [i, k + 1],
          [i + 1, k + 1],
        ]; // wound so that the top of the ribbon faces up
        if (tint) C.setHex(tint[k]);
        for (const [ii, kk] of quad) {
          const [w, h, color] = cuts[ii][kk];
          buf.pos.push(pts[ii].x + side[ii].x * w, h, pts[ii].z + side[ii].z * w);
          buf.uv.push(kk / (cuts[ii].length - 1), at[ii]);
          if (color !== undefined) C.setHex(color);
          if (tint || color !== undefined) buf.col.push(C.r, C.g, C.b);
        }
      }
    return buf;
  }
  const railStop = t => t.b && (t.b.type === 'station' || t.b.type === 'storehouse');
  const joinedTrack = (t, n) => n && !t.flooded && !n.flooded && ((t.rail && (n.rail || railStop(n))) || (n.rail && railStop(t)));
  // The higher lip owns the crossing. The low side carries the whole climb on an embankment,
  // leaving both the rock face and the upper tile intact. All heights below are local to t.
  const trackEnds = t =>
    S.nbrs(st, t)
      .filter(n => joinedTrack(t, n))
      .map(n => ({ x: (n.x - t.x) / 2, z: (n.z - t.z) / 2, rise: Math.max(0, topY(n) - topY(t)), n }));
  const TILE_MID = { x: 0, z: 0 };
  const SWITCH = 0.32,
    GAUGE = 0.13;
  const alongArm = (e, r) => ({ x: (e.x * r) / HEX_IN, z: (e.z * r) / HEX_IN });
  const trackStop = e => alongArm(e, -0.52);
  // Face the running line from the widest empty sector. A terminus runs past
  // the platform, so count its buffer as an exit on the far side.
  function trackSide(ends) {
    if (!ends.length) return { turn: 0, gap: Math.PI };
    const angles = ends.map(e => Math.atan2(e.x, e.z));
    if (angles.length === 1) angles.push(angles[0] + Math.PI);
    angles.sort((a, b) => a - b);
    let turn = 0,
      gap = 0;
    for (let i = 0; i < angles.length; i++) {
      const width = (angles[i + 1] ?? angles[0] + 2 * Math.PI) - angles[i],
        face = angles[i] + width / 2 + Math.PI;
      if (width > gap + 0.001 || (Math.abs(width - gap) < 0.001 && Math.cos(face) > Math.cos(turn))) {
        turn = face;
        gap = width;
      }
    }
    return { turn, gap };
  }
  function alignTrackside(v) {
    if (!v || (v.dock && !v.dock.dry)) return;
    const t = v.b.tile,
      { turn, gap } = trackSide(trackEnds(t));
    if (railStop(t)) {
      if (!v.extras) return;
      v.g.rotation.y = turn;
      // A compact halt still needs a round clock on a crowded island platform.
      const [w, l, z] = gap < 1.5 ? [0.32, 0.4, -0.438] : gap < 2.5 ? [0.61, 0.79, -0.205] : [1, 1, gap > 4 ? 0.096 : 0];
      v.extras.scale.set(w, w, l);
      v.extras.position.z = z;
      // A surviving through line may change direction while the stop is wrecked.
      if (v.rubble) {
        v.rubble.scale.copy(v.extras.scale);
        v.rubble.position.copy(v.extras.position);
      }
    } else if (t.rail) {
      // A building may legally share the running line. Keep the entire model
      // together on the verge, leaving its tile, pips and pick surface in place.
      const r = t.levee ? 0.49 : 0.555;
      v.verge = (t.levee ? 0.75 : 1) * (gap < 1.5 ? 0.145 : gap < 2.5 ? 0.285 : gap > 4 ? 0.45 : 0.36);
      v.g.position.x = t.x - r * Math.sin(turn);
      v.g.position.z = t.z - r * Math.cos(turn);
    }
  }
  // Tangent circular fillets avoid the pinch in a cubic pulled twice to the centre.
  // The terminal normals are exact, including where a branch meets the switch plate.
  function switchArc(a, b, tangent) {
    const p = alongArm(a, tangent),
      q = alongArm(b, tangent),
      dot = (a.x * b.x + a.z * b.z) / (HEX_IN * HEX_IN),
      side = (e, sign) => ({ x: (-sign * e.z) / HEX_IN, z: (sign * e.x) / HEX_IN });
    p.railNormal = side(a, -1);
    q.railNormal = side(b, 1);
    if (dot < -0.99) return [p, { x: 0, z: 0 }, q];
    const cx = (p.x + q.x) / (1 + dot),
      cz = (p.z + q.z) / (1 + dot),
      x = p.x - cx,
      z = p.z - cz,
      angle = Math.atan2(x * (q.z - cz) - z * (q.x - cx), x * (q.x - cx) + z * (q.z - cz)),
      count = Math.round(Math.abs(angle) * 5),
      pts = [p];
    for (let i = 1; i < count; i++) {
      const u = (angle * i) / count,
        c = Math.cos(u),
        s = Math.sin(u);
      pts.push({ x: cx + c * x - s * z, z: cz + s * x + c * z });
    }
    return pts.concat(q);
  }
  // Leave a level landing under the gate. A junction has one common flat frog,
  // with the entire climb on its approach so every movement shares the same rail.
  function grade(pts, a, b) {
    let length = 0;
    for (let i = 0; i < pts.length; i++) {
      if (i) length += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
      pts[i].s = length;
    }
    const slope = (e, d) => {
      if (!e?.rise) return 0;
      const u = Math.min(1, Math.max(0, (d - 0.15) / (Math.min(0.84, b ? length / 2 : length) - 0.15)));
      return e.rise * (1 - u + u * (1 - u) * (1 - 2 * u) * 0.67);
    };
    for (const p of pts) p.y = slope(a, p.s) + slope(b, length - p.s);
    return pts;
  }
  function approach(e, r) {
    const pts = [{ x: e.x, z: e.z }];
    if (e.rise) for (const f of [0, 0.2, 0.5, 0.8]) pts.push(alongArm(e, 0.716 + (r - 0.716) * f));
    return pts;
  }
  function trackCurve(a, b, yard = false) {
    const r = yard ? SWITCH : 0.49;
    if (!b) return grade([...approach(a, 0.04), alongArm(a, 0.04), trackStop(a)], a);
    const arc = switchArc(a, b, r);
    if (!yard) return grade([...approach(a, r), ...arc, ...approach(b, r).reverse()], a, b);
    const arm = e => grade([...approach(e, r), alongArm(e, r)], e);
    return [...arm(a), ...arc.slice(1, -1).map(p => ({ ...p, y: 0 })), ...arm(b).reverse()];
  }
  // A busy yard sets the points for the current train. When idle the
  // straightest route stays open, avoiding a web of every possible link.
  let routedSwitches = new Map();
  const turnScore = (a, b) => a.x * b.x + a.z * b.z;
  const opposite = (ends, e) => ends.filter(o => o !== e).sort((u, v) => turnScore(u, e) - turnScore(v, e))[0];
  // Lay each approach just once. Inside the plate only the diverging steel
  // continues. Adjacent exits are already joined on their common hex edge.
  function trackCurves(t, ends = trackEnds(t)) {
    if (!ends.length)
      return t.rail || t.b?.type === 'station'
        ? [
            grade([
              { x: -0.59, z: 0 },
              { x: 0.59, z: 0 },
            ]),
          ]
        : [];
    if (ends.length < 3) return [trackCurve(...ends)];
    const out = ends.map(e => grade([...approach(e, SWITCH), alongArm(e, SWITCH)], e));
    if (ends.length > 3) {
      const selected = routedSwitches.get(t);
      let pair = ends.filter(e => selected?.includes(e.n));
      if (pair.length !== 2) {
        const across = ends.find(e => ends.some(n => turnScore(e, n) < -0.7)) || ends[0];
        pair = [across, opposite(ends, across)];
      }
      return out.concat([grade(switchArc(...pair, SWITCH))]);
    }
    for (let i = 0; i < ends.length; i++)
      for (let j = i + 1; j < ends.length; j++) {
        const a = ends[i],
          b = ends[j];
        if (
          a.x * b.x + a.z * b.z > 0 &&
          a.n.rail &&
          b.n.rail &&
          ends.some(e => e !== a && e.x * a.x + e.z * a.z < 0) &&
          ends.some(e => e !== b && e.x * b.x + e.z * b.z < 0)
        )
          continue;
        out.push(grade(switchArc(a, b, SWITCH)));
      }
    return out;
  }
  // Spacing follows the surface, including the incline. Pitch the timbers with
  // the bed and stagger their stain, without another material or draw call.
  function sleepers(d, t, pts) {
    const spans = [];
    let length = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1],
        b = pts[i],
        dx = b.x - a.x,
        dz = b.z - a.z,
        dy = b.y - a.y,
        size = Math.hypot(dx, dz, dy);
      spans.push({ a, dx, dz, dy, start: length, size });
      length += size;
    }
    const count = Math.max(1, Math.round(length / 0.172));
    let j = 0;
    for (let i = 0; i < count; i++) {
      const s = (length * (i + 0.5)) / count;
      while (j + 1 < spans.length && s > spans[j + 1].start) j++;
      const { a, dx, dz, dy, start, size } = spans[j],
        f = (s - start) / size,
        color = [0x71432e, 0x89583b, 0x956749, 0x774935][Math.floor(hash(t, 810 + i) * 4)],
        tie = part(d, 'box', color, 0.426, 0.026, 0.063, a.x + dx * f, a.y + dy * f + 0.038, a.z + dz * f);
      tie.rotation.set(-Math.atan2(dy, Math.hypot(dx, dz)), Math.atan2(dx, dz), 0, 'YXZ');
    }
  }
  const steelRail = (w, h) => [
    [w - 0.019, h + 0.034],
    [w - 0.016, h + 0.065],
    [w + 0.016, h + 0.065],
    [w + 0.019, h + 0.034],
  ];
  function permanentWay(d, t, ends) {
    const yard = ends.length > 2,
      routes = trackCurves(t, ends);
    if (yard) {
      part(d, 'cyl', 0x575253, 0.442, 0.05, 0.442, 0, 0.008, 0);
      part(d, 'cyl', 0x997052, 0.407, 0.014, 0.407, 0, 0.039, 0);
      part(d, 'cyl', 0x4e4845, 0.353, 0.01, 0.353, 0, 0.05, 0);
    }
    // Coursed stone ribs carry the projecting shoulders of a raised bed.
    // Keep the sill flat through the last 0.15 units under a wall or portal.
    for (const e of ends) {
      if (!e.rise) continue;
      const a = Math.atan2(e.x, e.z);
      for (const side of [-1, 1]) {
        const x = side * 0.255;
        for (const r of [0.58, 0.76]) {
          const height = e.rise * (r === 0.76 ? 1 : yard ? 0.49 : 0.65),
            X = x * Math.cos(a) + r * Math.sin(a),
            Z = r * Math.cos(a) - x * Math.sin(a);
          part(d, 'box', 0x877763, 0.067, height + 0.04, 0.077, X, (height - 0.04) / 2, Z).rotation.y = a;
          part(d, 'box', 0xb2a389, 0.078, 0.026, 0.092, X, height - 0.013, Z).rotation.y = a;
        }
      }
    }
    const web = 0x39312c,
      head = 0xbcb4a1;
    for (const [i, pts] of routes.entries()) {
      const mesh = (profile, tint) => {
        const bed = new THREE.Mesh(pathRibbon(pts, profile, tint), PAINT);
        bed.castShadow = bed.receiveShadow = bed.userData.baked = true;
        d.add(bed);
      };
      if (!yard || i < ends.length) {
        mesh(
          p => [
            [-0.272, -0.045],
            [-0.247, p.y + 0.009],
            [-0.203, p.y + 0.032],
            [0.203, p.y + 0.032],
            [0.247, p.y + 0.009],
            [0.272, -0.045],
          ],
          [0x52473d, 0x857563, 0xa19683, 0x857563, 0x52473d],
        );
        sleepers(d, t, pts);
      }
      for (const w of [-GAUGE, GAUGE]) mesh(p => steelRail(w, p.y), [web, head, web]);
    }
    if (ends.length === 1 || (!ends.length && routes.length)) {
      const pts = routes[0];
      for (const p of ends.length ? [pts.at(-1)] : [pts[0], pts.at(-1)]) {
        const a = Math.atan2(p.x, p.z);
        const block = (color, x, y, z, w, h, l) =>
          (part(d, 'box', color, w, h, l, p.x + x * Math.cos(a) + z * Math.sin(a), y, p.z - x * Math.sin(a) + z * Math.cos(a)).rotation.y =
            a);
        block(0xb64128, 0, 0.145, 0, 0.408, 0.07, 0.056);
        for (const side of [-1, 1]) {
          block(0x383d43, side * GAUGE, 0.087, 0, 0.04, 0.158, 0.064);
          block(0xffdfa1, side * 0.092, 0.146, -0.03, 0.052, 0.053, 0.01);
        }
      }
    }
  }
  // ---- Fresh water: one water, one bank ----
  // Every tile of fresh water is drawn the same way. Its water is a handful of simple shapes: the course of each stream
  // through the tile, a round pool for a pond or a spring, a reach out to each edge the water crosses. The tile's water
  // is all of them run together, with the corners between them filled in, and one bank is laid round the outline of the
  // whole. So no bank ever lies across water: streams meet, fork and open into ponds with one unbroken shore.
  const POND = { r: 0.72, neck: 0.78 }; // how wide a pond is, and how wide the neck between two that lie together
  const SPRING = { r: 0.36, back: 0.14, mouth: 0.02 }; // a spring's pool: how wide, how far back from the middle of the tile, where its mouth is
  const SHORE = {
    cell: 0.07, // how finely the outline is worked out
    blend: 0.09, // how far two waters reach toward each other where they meet
    ease: 0.3, // the blending fades out over this distance from the edge of the tile, so two tiles always agree at the edge
    foot: 0.02, // the bank's inner face stands this far outside the water
    level: 0.12, // tiles within this much of each other's height share one surface; further apart, the upper falls into the lower
    bed: 0.012, // how high the bed, a river and a pond lie above the ground of the tile
    surface: 0.045,
    swell: 0.004, // all fresh water rises and falls together by this much
    fine: 0.004, // points of the outline nearer than this to a straight line are dropped
    flare: 0.45, // a stream opens out to a broader mouth over this share of its length
    corner: 0.3, // how far the water reaches from a corner where three waters meet
  };
  const HEX_IN = Math.sqrt(3) / 2, // from the middle of a tile to the middle of an edge
    HEX_SIDES = [0, 1, 2, 3, 4, 5].map(k => ({ x: Math.cos((k * Math.PI) / 3), z: Math.sin((k * Math.PI) / 3) }));
  // how far outside its tile a point is (below zero inside)
  const offTile = (x, z) => {
    let m = -9;
    for (const s of HEX_SIDES) m = Math.max(m, x * s.x + z * s.z);
    return m - HEX_IN;
  };
  const freshAt = n => !!n && !n.flooded && (n.river || n.terrain === 'lake');
  const levelWith = (a, b) => Math.abs(topY(a) - topY(b)) < SHORE.level;
  // Does water pass between two tiles that lie side by side? Between two stretches of river, only if one runs into the
  // other, so two rivers that pass each other stay two rivers. A pond joins every river beside it, falling to it or fed
  // by its fall where one lies higher, and every pond on its own level.
  function waterLinked(a, b) {
    if (!freshAt(a) || !freshAt(b)) return false;
    if (a.river && b.river) return a.down === b.i || b.down === a.i || a.from === b.i || b.from === a.i;
    return a.river || b.river || levelWith(a, b);
  }
  // the middle of the edge a tile shares with a neighbour, and the way to it
  const edgeOf = (t, n) => {
    const dx = n.x - t.x,
      dz = n.z - t.z,
      L = Math.hypot(dx, dz);
    return { x: dx / 2, z: dz / 2, ux: dx / L, uz: dz / L };
  };
  // How wide the water is where it crosses the edge between two tiles (half of it): a pond opens broadly to whatever
  // lies level with it, and anything else crosses as wide as a river. Both tiles ask, and get the same answer.
  const mouthOf = (a, b) => ((a.terrain === 'lake' || b.terrain === 'lake') && levelWith(a, b) ? POND.neck : RIVER_W) / 2 + SHORE.foot;
  // The shapes that make up a tile's water, and the streams among them (each a run of points, in the order the water
  // runs). A shape is a run of points and how far the water reaches from each: one point is a round pool.
  function waterPlan(t) {
    const ring = S.nbrs(st, t),
      MID = TILE_MID,
      half = RIVER_W / 2 + SHORE.foot,
      lake = t.terrain === 'lake',
      shapes = [],
      streams = [],
      // a stream is as wide as a river, and opens out toward either end where a broader mouth waits for it
      run = (pts, first, last) => {
        const n = pts.length - 1,
          ease = f => f * f * (3 - 2 * f),
          rs = pts.map(
            (_, i) =>
              half +
              ((first || half) - half) * ease(Math.max(0, 1 - i / n / SHORE.flare)) +
              ((last || half) - half) * ease(Math.max(0, 1 - (n - i) / n / SHORE.flare)),
          );
        streams.push(pts);
        shapes.push({ pts, rs });
      },
      open = ring.filter(n => waterLinked(t, n));
    // Where three waters meet on one level at a corner of the tile, the corner is water too: no scrap of bank is left standing in it.
    for (const a of open)
      for (const b of open) {
        const ea = edgeOf(t, a),
          eb = edgeOf(t, b);
        if (a.i < b.i && Math.hypot(ea.x - eb.x, ea.z - eb.z) < 1 && waterLinked(a, b) && levelWith(t, a) && levelWith(t, b))
          shapes.push({ pts: [{ x: (ea.x + eb.x) / 1.5, z: (ea.z + eb.z) / 1.5 }], rs: [SHORE.corner] });
      }
    if (lake) {
      // a pond: a round pool, not quite a circle, and a reach to every edge with fresh water beyond it
      shapes.push({ pts: [MID], rs: [POND.r], wob: hash(t, 3) * 6 });
      for (const n of open) shapes.push({ pts: [MID, edgeOf(t, n)], rs: [mouthOf(t, n), mouthOf(t, n)] });
      return { lake, shapes, streams };
    }
    // A river comes in from each tile that drains into this one and from the tile this stretch was dug from, and leaves
    // toward the tile it drains to, each stretch a curve from the middle of one edge to the middle of another, so the
    // river winds from tile to tile without a corner.
    const to = t.down >= 0 ? st.list[t.down] : null,
      ins = open.filter(n => n !== to && (n.down === t.i || t.from === n.i)),
      rest = open.filter(n => n !== to && !ins.includes(n)),
      out = to ? edgeOf(t, to) : null,
      wide = n => (freshAt(n) ? mouthOf(t, n) : half),
      // where the stream leaves from when nothing leads it on: a short reach past the middle, the way it was going
      end = e => out || { x: -e.ux * 0.2, z: -e.uz * 0.2 },
      lead = ins.length ? edgeOf(t, ins[0]) : null,
      // the main stream: the first water in, to the way out. With no water coming in it rises here, and leaves a spring.
      main = lead
        ? pathCurve(lead, MID, MID, end(lead))
        : out
          ? pathCurve({ x: out.ux * SPRING.mouth, z: out.uz * SPRING.mouth }, MID, { x: out.ux * 0.3, z: out.uz * 0.3 }, out)
          : null,
      pool = lead ? null : out ? { x: -out.ux * SPRING.back, z: -out.uz * SPRING.back } : MID;
    if (main) run(main, lead && wide(ins[0]), to && wide(to));
    if (pool) shapes.push({ pts: [pool], rs: [SPRING.r] });
    // every other stream in joins the main one a little way down it, coming alongside before it meets it
    const join = main ? main[Math.round(PATH_STEPS * 0.6)] : MID,
      before = main ? main[Math.round(PATH_STEPS * 0.6) - 2] : MID,
      fork = main ? main[Math.round(PATH_STEPS * 0.4)] : MID;
    for (const n of ins.slice(1)) {
      const e = edgeOf(t, n);
      run(pathCurve(e, { x: e.x * 0.35, z: e.z * 0.35 }, before, join), wide(n));
    }
    for (const n of rest) {
      const e = edgeOf(t, n);
      // a stretch dug off this one leaves the main stream near the middle; a pond beside the river is reached by an arm
      // from the nearest point of the stream
      let from = n.river ? fork : pool || MID,
        best = Infinity;
      if (!n.river)
        for (const p of main || []) {
          const dd = Math.hypot(p.x - e.x, p.z - e.z);
          if (dd < best) ((best = dd), (from = p));
        }
      run(
        n.river ? pathCurve(from, MID, { x: e.x * 0.35, z: e.z * 0.35 }, e) : pathCurve(from, from, { x: e.x * 0.5, z: e.z * 0.5 }, e),
        0,
        wide(n),
      );
    }
    return { lake, shapes, streams, to, out };
  }
  // how far outside one of those shapes a point is (below zero inside it)
  function shapeReach(s, x, z) {
    const p = s.pts,
      rs = s.rs;
    if (p.length === 1) {
      const dx = x - p[0].x,
        dz = z - p[0].z;
      return Math.hypot(dx, dz) - rs[0] * (s.wob === undefined ? 1 : 1 + 0.05 * Math.sin(Math.atan2(dz, dx) * 3 + s.wob));
    }
    let best = Infinity;
    for (let i = 0; i < p.length - 1; i++) {
      const ax = p[i].x,
        az = p[i].z,
        bx = p[i + 1].x - ax,
        bz = p[i + 1].z - az,
        f = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (bx * bx + bz * bz || 1))),
        dd = Math.hypot(x - ax - bx * f, z - az - bz * f) - (rs[i] + (rs[i + 1] - rs[i]) * f);
      if (dd < best) best = dd;
    }
    return best;
  }
  // How far outside the tile's water a point is: the nearest of its shapes, with the corners where two of them meet
  // rounded off. The rounding fades to nothing at the edge of the tile, where the water is exactly the one reach that
  // crosses there, so the tile beyond draws the same width and the two banks meet.
  function waterField(plan, t) {
    const phase = hash(t, 373) * Math.PI * 2,
      shapes = plan.shapes,
      d = new Array(shapes.length);
    return (x, z) => {
      let m = Infinity;
      for (let i = 0; i < shapes.length; i++) {
        d[i] = shapeReach(shapes[i], x, z);
        if (d[i] < m) m = d[i];
      }
      const inside = -offTile(x, z),
        k = SHORE.blend * Math.min(1, Math.max(0, inside / SHORE.ease));
      if (k >= 1e-3 && shapes.length > 1) {
        let sum = 0;
        for (let i = 0; i < shapes.length; i++) sum += Math.exp(-(d[i] - m) / k);
        m -= k * Math.log(sum);
      }
      // Bend the common field of the bed, bank and surface. Leave a full marching cell untouched
      // along every boundary, including its diagonal, so crossing widths and falls stay fixed.
      const f = Math.max(0, Math.min(1, (inside - 0.105) / 0.2));
      if (!f) return m;
      return m + f * f * (3 - 2 * f) * (0.044 * Math.sin(5 * x + 4 * z + phase) + 0.021 * Math.sin(10 * z - 8 * x - phase));
    };
  }
  // The part of a grid a field is below zero on. `piece` is given each cell's share of it (a whole cell, or what the
  // outline leaves of one, as corners in order), and `cut` each short length of the outline.
  function march(val, nx, nz, x0, z0, h, piece, cut) {
    // where the outline crosses the grid line between two points: the same whichever cell asks
    const cross = (ia, ja, ib, jb) => {
      if (ib < ia || jb < ja) [ia, ja, ib, jb] = [ib, jb, ia, ja];
      const a = val[ja * nx + ia],
        f = a / (a - val[jb * nx + ib]);
      return { x: x0 + (ia + (ib - ia) * f) * h, z: z0 + (ja + (jb - ja) * f) * h };
    };
    for (let j = 0; j < nz - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        const c = [
            [i, j],
            [i + 1, j],
            [i + 1, j + 1],
            [i, j + 1],
          ],
          inside = c.map(([a, b]) => val[b * nx + a] < 0),
          count = inside[0] + inside[1] + inside[2] + inside[3];
        if (!count) continue;
        if (count === 4) {
          piece(null, i, j);
          continue;
        }
        const ring = [],
          leaves = [];
        for (let q = 0; q < 4; q++) {
          const a = c[q],
            b = c[(q + 1) % 4];
          if (inside[q]) ring.push({ x: x0 + a[0] * h, z: z0 + a[1] * h });
          if (inside[q] !== inside[(q + 1) % 4]) {
            if (inside[q]) leaves.push(ring.length);
            ring.push(cross(a[0], a[1], b[0], b[1]));
          }
        }
        piece(ring, i, j);
        if (cut) for (const k of leaves) cut(ring[k], ring[(k + 1) % ring.length]);
      }
  }
  // drop the points of a line that add nothing to its shape
  function trimLine(pts, eps) {
    if (pts.length < 3) return pts;
    const keep = new Uint8Array(pts.length),
      todo = [[0, pts.length - 1]];
    keep[0] = keep[pts.length - 1] = 1;
    while (todo.length) {
      const [a, b] = todo.pop(),
        dx = pts[b].x - pts[a].x,
        dz = pts[b].z - pts[a].z,
        // A closed pond starts with a zero-length chord. Keep the most distant point before splitting it.
        L = Math.hypot(dx, dz);
      let worst = eps,
        at = -1;
      for (let i = a + 1; i < b; i++) {
        const off =
          L > 1e-9
            ? Math.abs((pts[i].x - pts[a].x) * dz - (pts[i].z - pts[a].z) * dx) / L
            : Math.hypot(pts[i].x - pts[a].x, pts[i].z - pts[a].z);
        if (off > worst) ((worst = off), (at = i));
      }
      if (at > 0) ((keep[at] = 1), todo.push([a, at], [at, b]));
    }
    return pts.filter((_, i) => keep[i]);
  }
  // The shore of a tile's water, worked out from its field: `banks` are the lines the bank follows (each with the side
  // the land is on), `water` the pieces of the surface, and `bed` the same ground in fewer, larger pieces.
  function waterShore(F) {
    const h = SHORE.cell,
      nx = 2 * Math.ceil((HEX_IN + 0.02) / h) + 1,
      nz = 2 * Math.ceil(1.02 / h) + 1,
      x0 = (-(nx - 1) / 2) * h,
      z0 = (-(nz - 1) / 2) * h,
      open = new Float32Array(nx * nz);
    for (let j = 0; j < nz; j++)
      for (let i = 0; i < nx; i++) {
        const x = x0 + i * h,
          z = z0 + j * h,
          v = F(x, z) || 1e-7; // never exactly on the line
        open[j * nx + i] = v;
      }
    // the surface, cell by cell, and the bed, with the whole cells of each row joined
    const water = [],
      bed = [],
      full = new Uint8Array(nx * nz),
      cells = (i, e, j) => {
        const xa = x0 + i * h,
          xb = x0 + (e + 1) * h,
          za = z0 + j * h;
        return [
          { x: xa, z: za },
          { x: xb, z: za },
          { x: xb, z: za + h },
          { x: xa, z: za + h },
        ];
      };
    // March the water first, then clip its polygons to the six exact tile
    // planes. Sampling max(water, hex) on the grid rounds off both sides
    // of each crossing, leaving a triangular bite beside each bank.
    const next = new Map(),
      key = p => p.x + ',' + p.z,
      begun = new Set();
    march(
      open,
      nx,
      nz,
      x0,
      z0,
      h,
      (ring, i, j) => {
        const nearEdge = offTile(x0 + (i + 0.5) * h, z0 + (j + 0.5) * h) > -h * Math.SQRT1_2;
        if (!ring && !nearEdge) {
          full[j * nx + i] = 1;
          return;
        }
        let poly = ring || cells(i, i, j);
        if (nearEdge) {
          for (const s of HEX_SIDES) {
            const dist = p => p.x * s.x + p.z * s.z - HEX_IN;
            if (poly.every(p => dist(p) <= 0)) continue;
            const clipped = [];
            let a = poly.at(-1),
              da = dist(a);
            for (const b of poly) {
              const db = dist(b);
              if (da * db < 0) {
                const f = da / (da - db);
                clipped.push({ x: a.x + f * (b.x - a.x), z: a.z + f * (b.z - a.z) });
              }
              if (db <= 0) clipped.push(b);
              a = b;
              da = db;
            }
            if (clipped.length < 3) return;
            poly = clipped;
          }
        }
        water.push(poly);
        bed.push(poly);
      },
      (a, b) => (next.set(key(a), [a, b]), begun.add(key(b))),
    );
    for (let j = 0; j < nz - 1; j++)
      for (let i = 0; i < nx - 1; i++) {
        if (!full[j * nx + i]) continue;
        let e = i;
        while (full[j * nx + e + 1]) water.push(cells(e, e++, j));
        water.push(cells(e, e, j));
        bed.push(cells(i, e, j));
        i = e;
      }
    // Join the short segments of the original, unclipped outline into banks.
    const lines = [],
      walk = k => {
        const line = [next.get(k)[0]];
        while (next.has(k)) {
          const [, b] = next.get(k);
          next.delete(k);
          line.push(b);
          k = key(b);
        }
        lines.push(line);
      };
    for (const k of [...next.keys()]) if (!begun.has(k)) walk(k); // lines with a loose end first, from that end
    for (const k of [...next.keys()]) if (next.has(k)) walk(k); // what is left are rings
    // keep only what lies on this tile, and note which side of each line the land is on
    const banks = [];
    for (const line of lines) {
      let piece = [];
      const done = () => {
        if (piece.length > 1) {
          const pts = trimLine(piece, SHORE.fine),
            i = pts.length >> 1,
            a = pts[i - 1] || pts[0],
            b = pts[i] === a ? pts[i + 1] : pts[i],
            L = Math.hypot(b.x - a.x, b.z - a.z) || 1,
            sx = -(b.z - a.z) / L,
            sz = (b.x - a.x) / L,
            mx = (a.x + b.x) / 2,
            mz = (a.z + b.z) / 2;
          banks.push({ pts, land: F(mx + sx * 0.03, mz + sz * 0.03) > F(mx - sx * 0.03, mz - sz * 0.03) ? 1 : -1 });
        }
        piece = [];
      };
      for (let i = 0; i < line.length - 1; i++) {
        const a = line[i],
          b = line[i + 1];
        let f0 = 0,
          f1 = 1;
        for (const s of HEX_SIDES) {
          const da = a.x * s.x + a.z * s.z - HEX_IN,
            db = b.x * s.x + b.z * s.z - HEX_IN;
          if (da > 0 && db > 0) f0 = 2;
          else if (da > 0) f0 = Math.max(f0, da / (da - db));
          else if (db > 0) f1 = Math.min(f1, da / (da - db));
        }
        if (f0 >= f1) {
          done();
          continue;
        }
        const at = f => (f === 0 ? a : f === 1 ? b : { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f });
        if (f0 > 0 || !piece.length) (done(), piece.push(at(f0)));
        piece.push(at(f1));
        if (f1 < 1) done();
      }
      done();
    }
    return { banks, water, bed };
  }
  // Where on a stream a point lies: how far along it, and how far to one side.
  function alongStream(pts, x, z) {
    let best = Infinity,
      run = 0,
      along = 0,
      aside = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const ax = pts[i].x,
        az = pts[i].z,
        bx = pts[i + 1].x - ax,
        bz = pts[i + 1].z - az,
        L = Math.hypot(bx, bz) || 1,
        f = Math.max(0, Math.min(1, ((x - ax) * bx + (z - az) * bz) / (L * L))),
        dx = x - ax - bx * f,
        dz = z - az - bz * f,
        dd = dx * dx + dz * dz;
      if (dd < best) ((best = dd), (along = run + f * L), (aside = (dx * bz - dz * bx) / L));
      run += L;
    }
    return { off: best, along, aside, length: run };
  }

  // A herd. Each animal walks to a new spot on its tile every so often, then puts its head down and grazes until it
  // is time to move again. They keep their own time, so the herd is never all walking or all still. A thinned herd
  // shows fewer animals.
  const HERD = { most: 6, least: 2, walk: 3.5 };
  const fleece = PAINT.clone();
  fleece.morphTargets = true;
  function animal(g, cow, k) {
    const leg = (x, z) => part(g, 'box', cow ? 0x4a3323 : 0x3d3936, 0.029 * k, 0.11 * k, 0.029 * k, x * k, 0.055 * k, z * k);
    if (cow) {
      part(g, 'box', 0x7a5236, 0.13 * k, 0.12 * k, 0.26 * k, 0, 0.17 * k, 0);
      part(g, 'box', 0xf2ede2, 0.137 * k, 0.076 * k, 0.1 * k, 0, 0.198 * k, -0.03 * k); // a white patch over its back
      (leg(-0.045, 0.09), leg(0.045, 0.09), leg(-0.045, -0.09), leg(0.045, -0.09));
      part(g, 'box', 0x4a3323, 0.016 * k, 0.11 * k, 0.018 * k, 0, 0.158 * k, -0.137 * k);
      part(g, 'box', 0x382824, 0.029 * k, 0.041 * k, 0.03 * k, 0, 0.107 * k, -0.14 * k); // tail tuft
    } else {
      // wool: three soft lumps, not a box
      part(g, 'puff', 0xf4efe4, 0.105 * k, 0.095 * k, 0.11 * k, 0, 0.18 * k, 0.05 * k);
      part(g, 'puff', 0xe9e2d3, 0.11 * k, 0.1 * k, 0.11 * k, 0, 0.175 * k, -0.05 * k);
      part(g, 'puff', 0xf4efe4, 0.07 * k, 0.06 * k, 0.07 * k, 0, 0.25 * k, 0);
      (leg(-0.04, 0.07), leg(0.04, 0.07), leg(-0.04, -0.07), leg(0.04, -0.07));
    }
    // the head and neck hang from a point at the shoulder, so the animal can put its head down
    const neck = new THREE.Group();
    neck.position.set(0, 0.2 * k, (cow ? 0.13 : 0.11) * k);
    g.add(neck);
    const dark = cow ? 0x7a5236 : 0x3d3936;
    part(neck, 'box', dark, (cow ? 0.07 : 0.055) * k, (cow ? 0.07 : 0.06) * k, (cow ? 0.11 : 0.09) * k, 0, 0.01 * k, 0.06 * k);
    part(neck, 'box', cow ? 0xe8c9b0 : dark, (cow ? 0.055 : 0.04) * k, 0.035 * k, 0.03 * k, 0, -0.005 * k, 0.12 * k); // muzzle
    for (const sx of [-1, 1])
      part(
        neck,
        'box',
        cow ? 0xf2ede2 : dark,
        0.035 * k,
        0.012 * k,
        0.02 * k,
        sx * (cow ? 0.05 : 0.04) * k,
        (cow ? 0.05 : 0.03) * k,
        0.03 * k,
      ); // horns or ears
    g.userData.neck = neck;
    // an animal is two pieces to draw, not fifteen: its body, and its head and neck
    bake(neck, []);
    bake(g, []);
    // Swing diagonal pairs of feet in opposition without four extra draw calls.
    const body = g.children.find(m => m.isMesh),
      stride = body.geometry.attributes.position.clone();
    for (let i = 0; i < stride.count; i++) {
      const z = stride.getZ(i);
      // The tail and tuft share the existing stride, pivoting just below the rump.
      if (cow && z < -0.12 * k && Math.abs(stride.getX(i)) < 0.02 * k) stride.setX(i, stride.getX(i) + 0.32 * (0.213 * k - stride.getY(i)));
      if (stride.getY(i) > 0.001) continue;
      stride.setZ(i, z + Math.sign(stride.getX(i) * z) * 0.038 * k);
    }
    body.geometry.morphAttributes.position = [stride];
    body.material = fleece;
    body.updateMorphTargets();
    g.userData.stride = body.morphTargetInfluences;
  }
  function graze(t, herd, time) {
    const n = HERD.least + Math.round((HERD.most - HERD.least) * Math.max(0, Math.min(1, t.stock ?? 1))),
      fenced = t.b?.type === 'pasture',
      pen = fenced && views.get(t.b.id),
      verge = t.v.herdVerge,
      scale = pen?.verge || verge?.scale || 1,
      dx = pen ? pen.g.position.x - t.x : verge?.x || 0,
      dz = pen ? pen.g.position.z - t.z : verge?.z || 0;
    const arrival = t.v.herdArrival;
    if (arrival != null && (fenced || eventMotion.matches || time - arrival > 2.7)) delete t.v.herdArrival;
    herd.forEach((g, i) => {
      g.visible = i < n;
      if (!g.visible) return;
      const every = 9 + hash(t, 40 + i) * 9,
        s = time / every + hash(t, 60 + i),
        age = (s % 1) * every,
        u = Math.min(1, age / HERD.walk),
        phase = Math.PI * (Math.floor(s) + u * u * (3 - 2 * u)),
        // Enter in staggered pairs from the perimeter of this meadow.
        // No route or source tile is recorded in the game.
        joining = t.v.herdArrival == null ? 1 : THREE.MathUtils.smoothstep(time - arrival - 0.13 * i, 0, 2),
        stride = joining < 1 ? Math.sin(joining * Math.PI) : Math.sin(u * Math.PI),
        step = Math.sin(time * 9 + i) * stride;
      if (fenced) {
        // Two ranks in front of the byre, clear of the trough, hay and open gate.
        const x = ((i % 3) - 1) * 0.358 + Math.cos(phase) * 0.035,
          z = (i < 3 ? -0.083 : 0.256) + Math.sin(phase) * 0.017;
        g.position.set(dx + x * scale, 0, dz + z * scale);
        g.rotation.y = (i % 2 ? 1 : -1) * Math.PI * 0.5 + Math.cos(phase) * 0.32;
      } else {
        // Travel within separate sectors. Turn before setting off in the opposite direction.
        const a = (i * Math.PI) / 3 + hash(t, 31) * 6.28 + Math.cos(phase) * 0.203,
          meadow = t.v.grazing,
          r = ((meadow ? 0.367 : 0.425) + 0.04 * Math.sin(phase) + (meadow ? 0.09 : 0.24) * (1 - joining)) * scale,
          turn = Math.min(1, Math.max(0, (age - HERD.walk - 3) / 1.5));
        g.position.set(dx + (meadow?.x || 0) + r * Math.sin(a), 0, dz + (meadow?.z || 0) + r * Math.cos(a));
        g.rotation.y = a - Math.PI / 2 + Math.PI * (Math.floor(s) + turn * turn * (3 - 2 * turn));
      }
      if (joining < 1) {
        const inward = Math.atan2(dx - g.position.x, dz - g.position.z);
        const turn = inward - g.rotation.y;
        g.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - joining ** 3);
      }
      const size = scale * (fenced ? 0.58 : 0.88),
        down = Math.min(1, Math.max(0, (age - HERD.walk) / 0.8), (every - age) / 0.7);
      g.scale.setScalar(size);
      g.position.y = Math.abs(step) * 0.009 * size;
      g.userData.stride[0] = step;
      g.userData.neck.rotation.y = joining * down * Math.sin(time * 1.6 + i) * 0.24;
      g.userData.neck.rotation.x = joining * down * (0.91 + Math.sin(time * 5 + i * 2) * 0.08);
    });
  }
  // A school of fish. The school swims a wandering path about its tile, never the same loop twice running, and each
  // fish follows the one ahead along that path, a little to one side, so the school strings out on a straight and
  // bunches on a turn. Now and then the whole school darts.
  // A dark spine against silver flanks reads through the surface even on Low.
  function shoalShape(draw) {
    const pos = [],
      col = [];
    function face(tint, a, b, c) {
      pos.push(...a, ...b, ...c);
      const rgb = new THREE.Color(tint).toArray();
      col.push(...rgb, ...rgb, ...rgb);
    }
    draw(face);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    return geo;
  }
  // An arched, swept wing catches the light even when banking away.
  // Dark primary tips and a split tail distinguish the gull from spray.
  function gullShape(face) {
    for (const s of [-1, 1]) {
      const back = [0, 0.04, 0.038],
        keel = [0, -0.031, 0.033],
        head = [0, 0.024, 0.146],
        cheek = [s * 0.024, 0.018, 0.108],
        crown = [0, 0.048, 0.097],
        neck = [s * 0.034, 0.014, 0.064],
        tail = [s * 0.042, 0.018, -0.139],
        elbow = [s * 0.16, 0.09, 0.054],
        wrist = [s * 0.224, 0.058, -0.019],
        edge = [s * 0.116, 0.043, -0.054],
        tip = [s * 0.303, 0.002, -0.111];
      face(0xfffaf0, back, neck, crown);
      face(0xfff5dd, crown, neck, cheek);
      face(0xfffdfa, cheek, crown, head);
      face(0x202939, [s * 0.022, 0.029, 0.106], [s * 0.017, 0.037, 0.11], [s * 0.019, 0.028, 0.12]);
      face(0xb2cbcd, cheek, neck, keel);
      face(0xfff4cc, head, cheek, keel);
      face(0xe5a341, [0, 0.014, 0.198], head, [s * 0.018, -0.001, 0.12]);
      face(0xfffbea, back, neck, tail);
      face(0xe0ecee, tail, neck, keel);
      face(0xaeccd1, tail, back, [0, 0.005, -0.107]);
      face(0xfffdfa, neck, elbow, edge);
      face(0xe5eef1, neck, [s * 0.136, 0.055, 0.045], elbow);
      face(0xa1b9c3, edge, [s * 0.136, 0.055, 0.045], elbow);
      face(0xdceaea, neck, edge, tail);
      face(0xbcd1d7, elbow, wrist, edge);
      face(0x233c4d, wrist, edge, tip);
    }
  }
  // Short broken arcs and suspended droplets share one rising and
  // falling crown. The blue gaps leave the school legible below it.
  function splashShape(face) {
    const at = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
    for (let i = 0; i < 9; i++) {
      const a = (i * Math.PI * 2) / 9,
        h = 0.075 + 0.038 * (i % 4);
      face(0xa4ebed, at(a, 0.143, 0), at(a + 0.26, 0.19, h * 0.54), at(a + 0.55, 0.212, 0));
      face(0xfffdf0, at(a, 0.143, 0), at(a, 0.208, 0.008), at(a + 0.26, 0.19, h * 0.54));
      if (i % 2) face(0xfffdf0, at(a, 0.223, h), at(a + 0.21, 0.213, h), at(a + 0.1, 0.24, h + 0.054));
    }
  }
  // One shared body and forked tail for all schools. Nose points along +z.
  function fishStock(face, tail) {
    for (const s of [-1, 1]) {
      if (tail) {
        const tip = [s * 0.068, 0.014, -0.092];
        face(0xffc85b, [0, 0, 0.02], tip, [0, 0, -0.052]);
        face(0x143548, [0, 0, 0.02], [s * 0.047, 0, -0.046], tip);
      } else {
        const nose = [0, 0, 0.155],
          root = [0, 0, -0.126],
          ridge = [0, 0.04, 0.029],
          fin = [s * 0.049, 0.03, 0.034],
          side = [s * 0.07, 0, 0.032],
          belly = [0, -0.04, 0.024];
        face(0x031b30, nose, ridge, fin);
        face(0x031b30, root, fin, ridge);
        face(0xfffacd, nose, fin, side);
        face(0xccffff, root, side, fin);
        face(0x155068, nose, side, belly);
        face(0x155068, root, belly, side);
        face(0x123344, side, [s * 0.086, 0, -0.036], [s * 0.03, 0, 0.024]);
      }
    }
  }
  const FISH = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }),
    fishBody = shoalShape(face => fishStock(face, false)),
    fishTail = shoalShape(face => fishStock(face, true)),
    gull = shoalShape(gullShape),
    fishSplash = shoalShape(splashShape),
    SCHOOL = { most: 8, least: 3, reach: 0.42, pace: 1.8, gap: 0.94, deep: 0.06 };
  function schoolAt(t, s, out) {
    // where the school's path is at time s: two slow turns of different lengths, so it does not repeat for minutes
    const a = t.q * 1.7 + t.r * 0.9;
    out.x = SCHOOL.reach * (0.72 * Math.sin(0.43 * s + a) + 0.28 * Math.sin(1.09 * s + 2 * a));
    out.z = SCHOOL.reach * (0.72 * Math.cos(0.37 * s + 1.3 * a) + 0.28 * Math.sin(0.83 * s + a));
    return out;
  }
  const _f0 = { x: 0, z: 0 },
    _f1 = { x: 0, z: 0 };
  // Tile-owned schools share body and tail batches. All circling gulls
  // cost one additional draw, all landing splashes at most one more.
  const schools = new Set(),
    fishPose = new THREE.Object3D(),
    tailPose = new THREE.Object3D(),
    fishMatrix = new THREE.Matrix4(),
    schoolBounds = new THREE.Sphere(new THREE.Vector3(), 0.92),
    schoolFrustum = new THREE.Frustum();
  let fishBatch;
  function createSchool(t) {
    const sizes = Array.from({ length: SCHOOL.most }, (_, i) => 0.8 + hash(t, i + 90) * 0.5);
    const shoal = { t, sizes, near: S.nbrs(st, t), phase: hash(t, 652), period: 11 + 5 * hash(t, 653) };
    schools.add(shoal);
    return shoal;
  }
  function freeFishBuffers() {
    if (!fishBatch) return;
    for (const m of fishBatch.children) m.dispose();
    if (fishBatch.parent) fishBatch.parent.remove(fishBatch);
    fishBatch = null;
  }
  function clearSchools() {
    schools.clear();
    freeFishBuffers();
  }
  // Docks fish every neighbouring shoal. A boat fishes only its own tile.
  // The rules' output already accounts for crew, storm, wreck and power.
  const workingDock = n => n?.b?.type === 'dock' && siteWorking(n.b);
  function gullsOver(shoal, health) {
    const b = shoal.t.b;
    if (!(b?.type === 'boat' && siteWorking(b)) && !shoal.near.some(workingDock)) return 0;
    return Math.floor(1.52 * health + shoal.phase);
  }
  function bankGulls(shoal, time, first, count, gulls) {
    const { t, phase } = shoal,
      direction = phase < 0.5 ? 1 : -1;
    for (let i = 0; i < count; i++) {
      const a = phase * 6.28 + direction * time * (1.65 + 0.29 * phase) + i * 2.61,
        r = 0.49 - 0.09 * i + 0.039 * Math.sin(a * 2),
        y = 1.28 + i * 0.22 + Math.sin(a * 2.0 + phase) * 0.107;
      fishPose.position.set(t.x + r * Math.sin(a), y, t.z + r * Math.cos(a));
      fishPose.rotation.set(0.092 * Math.sin(a * 2), a + (direction * Math.PI) / 2, -direction * (0.32 + 0.21 * Math.cos(a)), 'YXZ');
      fishPose.scale.setScalar(1 - 0.18 * i);
      fishPose.updateMatrix();
      gulls.setMatrixAt(first + i, fishPose.matrix);
    }
  }
  // One of the actual silver fish breaches. Skip complete cycles as
  // the ocean warms, keeping the arc and its landing in sync on pause.
  const LEAP = 0.68,
    SPRAY = 0.46;
  function jumpPhase(shoal, time, health) {
    const { t, period, phase } = shoal;
    const clock = time + phase * period,
      cycle = Math.floor(clock / period),
      age = clock % period;
    // Decide once. A fishing tick during flight must not truncate the arc.
    if (shoal.cycle !== cycle) {
      shoal.cycle = cycle;
      shoal.breach = t.stock >= 0.88 && hash(t, 655 + cycle) < health;
    }
    // A migrating school must wait for a fresh leap, even if it arrives
    // in the middle of the destination's splash window.
    if (shoal.trip || t.b || t.platform || eventMotion.matches) shoal.breach = false;
    return shoal.breach && age < LEAP + SPRAY ? age : -1;
  }
  const swimTime = (t, time) => time * SCHOOL.pace + Math.max(0, Math.sin(time * 0.21 + t.q)) ** 12 * 2.2;
  function landFish(t, time, age, index, splashes) {
    // Sample the trajectory at entry, so the crown stays put as the
    // fish continues on. Its rim sinks through the surface as it spreads.
    const u = (age - LEAP) / SPRAY,
      r = 0.32 + 0.68 * u;
    schoolAt(t, swimTime(t, time - age + LEAP) - SCHOOL.gap, _f0);
    fishPose.position.set(t.x + _f0.x, SCHOOL.deep + 0.018 - 0.09 * u ** 3, t.z + _f0.z);
    fishPose.rotation.set(0, t.i, 0);
    fishPose.scale.set(r, 4 * u * (1 - u), r);
    fishPose.updateMatrix();
    splashes.setMatrixAt(index, fishPose.matrix);
  }
  // Keep the trip on the destination view. The rules redraw both ends
  // immediately and may move the same school twice in one warming tick.
  // Rebuilding a world (including load) drops every trip.
  const SWIM_LEG = 2.4;
  function migrateSchool({ from, to }) {
    if (eventMotion.matches) return;
    const trip = from.v.crossing || { route: [from], born: time };
    from.v.crossing = null;
    trip.route.push(to);
    to.v.crossing = trip;
  }
  function drawSchools(time, wy) {
    if (!schools.size) {
      if (fishBatch?.visible) {
        fishBatch.visible = false;
        fishBatch.userData.slots.length = 0;
        for (const mesh of fishBatch.children) {
          mesh.visible = false;
          mesh.count = 0;
        }
      }
      return;
    }
    const required = schools.size * SCHOOL.most;
    if (!fishBatch || fishBatch.children[0].instanceMatrix.count < required) {
      freeFishBuffers();
      fishBatch = new THREE.Group();
      const capacity = THREE.MathUtils.ceilPowerOfTwo(schools.size);
      for (const [geo, name, slots] of [
        [fishBody, 'bodies', SCHOOL.most],
        [fishTail, 'tails', SCHOOL.most],
        [gull, 'gulls', 2],
        [fishSplash, 'fish-splashes', 1],
      ]) {
        const m = new THREE.InstancedMesh(geo, FISH, capacity * slots);
        m.name = name;
        m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        m.frustumCulled = false;
        fishBatch.add(m);
      }
      world.add(fishBatch);
    }
    camera.updateMatrixWorld();
    schoolFrustum.setFromProjectionMatrix(fishMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const slots = (fishBatch.userData.slots ??= []);
    let count = 0,
      group = 0,
      birds = 0,
      spray = 0,
      changed = false;
    const [bodies, tails, gulls, splashes] = fishBatch.children,
      health = S.fishHealth(st);
    for (const shoal of schools) {
      const { t } = shoal;
      let trip = t.v.crossing;
      if (trip && (t.reef || eventMotion.matches || time - trip.born >= (trip.route.length - 1) * SWIM_LEG)) trip = t.v.crossing = null;
      const flock = trip ? 0 : gullsOver(shoal, health);
      if (trip) {
        const leg = Math.floor((time - trip.born) / SWIM_LEG),
          a = trip.route[leg],
          b = trip.route[leg + 1];
        schoolBounds.center.set((a.x + b.x) / 2, wy, (a.z + b.z) / 2);
        schoolBounds.radius = 0.92 + Math.hypot(a.x - b.x, a.z - b.z) / 2;
      } else {
        schoolBounds.center.set(t.x, wy + (flock ? 0.73 : 0), t.z);
        schoolBounds.radius = flock ? 1.32 : 0.92;
      }
      if (!schoolFrustum.intersectsSphere(schoolBounds)) continue;
      const stock = Math.max(0, Math.min(1, t.stock ?? 1));
      const n = SCHOOL.least + Math.round((SCHOOL.most - SCHOOL.least) * stock),
        jump = trip ? -1 : jumpPhase(shoal, time, health);
      // A paused orbit can replace one visible school with another, or
      // repack the same school at a different offset after work on a tile.
      if (
        slots[group] !== shoal ||
        shoal.frame !== time ||
        shoal.trip !== trip ||
        shoal.start !== count ||
        shoal.count !== n ||
        shoal.jump !== jump ||
        shoal.flock !== flock ||
        shoal.birds !== birds ||
        shoal.spray !== spray
      ) {
        school(t, shoal.sizes, time, count, n, bodies, tails, jump);
        if (flock) bankGulls(shoal, eventMotion.matches ? 0 : time, birds, flock, gulls);
        if (jump >= LEAP) landFish(t, time, jump, spray, splashes);
        shoal.trip = trip;
        shoal.jump = jump;
        shoal.flock = flock;
        shoal.birds = birds;
        shoal.spray = spray;
        slots[group] = shoal;
        shoal.frame = time;
        shoal.start = count;
        shoal.count = n;
        changed = true;
      }
      group++;
      birds += flock;
      if (jump >= LEAP) spray++;
      count += n;
    }
    slots.length = group;
    fishBatch.visible = count > 0;
    fishBatch.position.y = wy - SCHOOL.deep;
    for (const mesh of fishBatch.children) {
      mesh.count = mesh === gulls ? birds : mesh === splashes ? spray : count;
      mesh.visible = mesh.count > 0;
      if (!changed || !mesh.visible) continue;
      mesh.instanceMatrix.updateRange.count = mesh.count * 16;
      mesh.instanceMatrix.needsUpdate = true;
    }
  }
  function blendPath(out, from, s, k) {
    const x = out.x,
      z = out.z;
    schoolAt(from, s, out);
    out.x += (x - out.x) * k;
    out.z += (z - out.z) * k;
  }
  function school(t, sizes, time, first, n, bodies, tails, jump) {
    const trip = t.v.crossing,
      progress = trip ? (time - trip.born) / SWIM_LEG : 0,
      leg = Math.floor(progress),
      a = trip && trip.route[leg],
      b = trip ? trip.route[leg + 1] : t,
      s0 = swimTime(b, time);
    for (let i = 0; i < n; i++) {
      let sz = sizes[i];
      const s = s0 - i * SCHOOL.gap, // each fish is this far behind the one ahead
        side = ((i % 3) - 1) * 0.128 + Math.sin(time * 0.9 + i * 2.1) * 0.025;
      schoolAt(b, s, _f0);
      schoolAt(b, s + 0.05, _f1);
      let x = b.x,
        z = b.z,
        vx = 0,
        vz = 0;
      if (trip) {
        // Stagger the tails. Blend the two circling paths and turn into
        // the current using the derivative of the moving school centre.
        const u = Math.max(0, Math.min(1, (progress - leg - i * 0.034) / 0.76)),
          k = u * u * (3 - 2 * u),
          speed = (6 * u * (1 - u) * 0.05) / (0.76 * SWIM_LEG * SCHOOL.pace),
          p = swimTime(a, time) - i * SCHOOL.gap;
        x += (a.x - b.x) * (1 - k);
        z += (a.z - b.z) * (1 - k);
        vx = (b.x - a.x) * speed;
        vz = (b.z - a.z) * speed;
        blendPath(_f0, a, p, k);
        blendPath(_f1, a, p + 0.05, k);
        sz = 0.8 + 0.5 * ((1 - k) * hash(a, i + 90) + k * hash(b, i + 90));
      }
      const dx = _f1.x - _f0.x + vx,
        dz = _f1.z - _f0.z + vz,
        L = Math.hypot(dx, dz) || 1;
      fishPose.position.set(_f0.x - (dz / L) * side, -0.02 * (i % 3), _f0.z + (dx / L) * side);
      // Leave the longest tail within the inscribed circle even on a tight turn.
      fishPose.position.clampLength(0, 0.57);
      fishPose.position.x += x;
      fishPose.position.z += z;
      const u = i === 1 && jump > 0 && jump < LEAP ? jump / LEAP : 0,
        lift = 4 * u * (1 - u),
        yaw = Math.atan2(dx, dz) + Math.sin(time * 7 + i * 1.7) * 0.12;
      fishPose.position.y += lift * 0.416;
      fishPose.rotation.set(-Math.sin(2 * Math.PI * u) * 0.96, yaw, lift * 0.66, 'YXZ');
      fishPose.scale.setScalar(sz);
      fishPose.updateMatrix();
      bodies.setMatrixAt(first + i, fishPose.matrix);

      // Apply the tail motion around its own pivot before following the body.
      tailPose.position.z = -0.117;
      tailPose.rotation.y = Math.sin(time * 9 + i * 1.3) * 0.5;
      tailPose.updateMatrix();
      tails.setMatrixAt(first + i, fishMatrix.multiplyMatrices(fishPose.matrix, tailPose.matrix));
    }
  }
  // Ore wears the colour of its icon.
  const ORE = { mid: 0xd98a5f, lit: glow(0xf6b890), dark: 0xa9603c };
  // A puddle: a flat shape with a wandering edge, different on every tile. Oil lies in these.
  const OIL_STAIN = new THREE.MeshStandardMaterial({ color: 0x4b3a27, roughness: 1 }),
    OIL_SHINE = new THREE.MeshBasicMaterial({ color: 0x887899 });
  function blob(t, seed, r) {
    const N = 22,
      p1 = hash(t, seed) * 6.28,
      p2 = hash(t, seed + 1) * 6.28,
      p3 = hash(t, seed + 2) * 6.28,
      pos = [0, 0, 0],
      idx = [];
    for (let i = 0; i < N; i++) {
      const a = (i / N) * 6.2832,
        // one long arm, a few bays, and a ripple: nothing like a circle
        rr =
          r *
          (0.72 +
            0.3 * Math.max(0, Math.cos(a - p1)) ** 3 +
            0.2 * Math.sin(2 * a + p2) +
            0.12 * Math.sin(3 * a + p3) +
            0.05 * Math.sin(5 * a + p1));
      pos.push(Math.cos(a) * rr * 1.25, 0, Math.sin(a) * rr * 0.85);
      idx.push(0, 1 + ((i + 1) % N), 1 + i);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    g.rotateY(p2);
    return g;
  }
  // ---- worked ground ----
  // Ground that has just been worked shows it: turned earth where it was raised or cut, with the spoil lying about;
  // little ditches of water where it was irrigated; a bare footprint and a few stones where a building stood. The mark
  // is only for the eye. It shrinks in steps as the grass comes back and is gone in two minutes; no rule knows of it,
  // and it is not saved. (Not to be confused with scarred ground, which is a rule about fouling.)
  const WORKED = { fill: 1, level: 1, irrigate: 1, site: 1 },
    WORKED_LEFT = [1, 0.8, 0.58, 0.36], // how much of the mark is left at each step
    WORKED_STEP = 30, // seconds a step lasts
    EARTH = new THREE.MeshStandardMaterial({ color: 0x8a6a48, roughness: 1 }),
    EARTH_DARK = new THREE.MeshStandardMaterial({ color: 0x6f5438, roughness: 1 }),
    DITCH = new THREE.MeshBasicMaterial({ color: 0x49b4c6 }),
    worked = new Set(), // the tiles that carry a mark now
    workedStep = t => Math.floor((time - t.v.worked.at) / WORKED_STEP);
  function markWorked(t, id) {
    t.v.worked = { id, at: time, step: 0 };
    worked.add(t);
  }
  function workedGround(d, t, plants) {
    const id = t.v.worked.id,
      k = WORKED_LEFT[(t.v.worked.step = workedStep(t))];
    if (!k) return;
    if (id === 'felled') {
      // Pale crosscuts and split wood weather away at the old roots.
      const turn = hash(t, 125) * Math.PI * 2;
      for (let i = 0; i < 4; i++) {
        const [x, z] = groveRoot(t, i, turn, false),
          a = turn + i * 2.4,
          dx = Math.cos(a),
          dz = Math.sin(a),
          r = (0.062 + 0.04 * hash(t, i + 80)) * k;
        plants.twig(x, z, r * (i % 2 ? 0.77 : 1.18), r, 0, 0, 0x763f24, 0, 0xffca78);
        plants.slab(x, z, a, 1.85 * r, 1.45 * r, 0.018 * k, 0x654b30, 0x915635);
        plants.slab(x + 0.14 * dx, z + 0.14 * dz, a + 1, r, 0.026 * k, 0.03 * k, 0x984e2c, 0xe6ae57);
        plants.tuft(x - 0.1 * dx, z - 0.1 * dz, a, 0.245 - 0.145 * k, 0x759a44);
      }
      return;
    }
    const lay = (seed, r, y, m, x = 0, z = 0) => {
      const g = new THREE.Mesh(blob(t, seed, r), m);
      g.position.set(x, y, z);
      g.castShadow = false;
      g.receiveShadow = true;
      g.userData.baked = true;
      d.add(g);
    };
    if (id === 'irrigate') {
      // three ditches across the tile, each a thin run of water in turned earth
      const a = hash(t, 90) * 3.14;
      for (let i = -1; i <= 1; i++) {
        const ox = Math.cos(a + 1.57) * i * 0.3,
          oz = Math.sin(a + 1.57) * i * 0.3,
          pts = [];
        for (let j = 0; j <= 8; j++) {
          const u = (j / 8 - 0.5) * (1.3 - Math.abs(i) * 0.35) * k,
            wob = 0.04 * Math.sin(j * 1.3 + i);
          pts.push({ x: ox + Math.cos(a) * u + Math.cos(a + 1.57) * wob, z: oz + Math.sin(a) * u + Math.sin(a + 1.57) * wob });
        }
        const e = new THREE.Mesh(
            pathRibbon(pts, [
              [-0.045, 0.012],
              [0.045, 0.012],
            ]),
            EARTH_DARK,
          ),
          w = new THREE.Mesh(
            pathRibbon(pts, [
              [-0.016, 0.02],
              [0.016, 0.02],
            ]),
            DITCH,
          );
        for (const m of [e, w]) {
          m.castShadow = false;
          m.userData.baked = true;
          d.add(m);
        }
      }
      return;
    }
    lay(95, (id === 'site' ? 0.62 : 0.7) * k, 0.008, EARTH);
    lay(96, 0.32 * k, 0.012, EARTH_DARK, 0.12 * k, -0.08 * k);
    for (let i = 0; i < 4; i++) {
      const a = hash(t, 100 + i) * 6.28,
        r = (0.25 + hash(t, 105 + i) * 0.38) * k;
      if (id === 'site')
        part(d, 'box', i % 2 ? 0xa39c8e : 0x8a8479, 0.09, 0.05, 0.06, Math.cos(a) * r, 0.03, Math.sin(a) * r).rotation.y = a; // stones left behind
      else part(d, 'cone', i % 2 ? 0x8a6a48 : 0x7a5c3e, 0.11 * k, 0.1 * k, 0.11 * k, Math.cos(a) * r, 0.05 * k, Math.sin(a) * r); // spoil
    }
  }
  // ---- what a tile shows of the tile beside it ----
  // Match the same discrete stages as the parent stand. The undergrowth
  // recedes when the canopy is worked thin or lost to pollution.
  const SPILLS = n => !n.flooded && n.terrain === 'forest' && growthStage(n) > 4 && diebackStage(n) < 3;
  function spill(plants, t, dry, uphill) {
    const hill = t.terrain === 'hill';
    for (const n of S.nbrs(st, t)) {
      if (!n) continue;
      const salt = (n.flooded || n.terrain === 'sea') && t.elev <= 2,
        close = !n.flooded && Math.abs(n.elev - t.elev) <= 1,
        wood = close && SPILLS(n),
        wet = close && t.elev <= n.elev && (freshAt(n) || n.terrain === 'marsh'),
        scree = !hill && close && n.terrain === 'hill' && !wet;
      if (!wood && !wet && !salt && !scree) continue;
      const a = Math.atan2(n.z - t.z, n.x - t.x),
        seed = 523 + Math.round(a * 10);
      if (hill && Math.cos(a - uphill) > 0.35) continue;
      if ((salt || scree) && hash(t, seed + 6) < 0.4) continue;
      // A clump at one end of the shared edge trails along the contour.
      // Keep even the outermost stems inside the bevel.
      const c = Math.cos(a),
        s = Math.sin(a),
        side = hash(t, seed) < 0.5 ? -1 : 1,
        start = 0.09 + hash(t, seed + 1) * 0.21,
        scale = (0.8 + hash(t, seed + 2) * 0.35) * (hill ? 0.82 : 1),
        tint = dry ? 0xae9141 : salt ? 0xc9b457 : wet ? 0x508b50 : scree ? 0x9aa541 : 0x74a746;
      for (let i = 0; i < 3; i++) {
        const u = (start - [0, 0.14, 0.32][i]) * side,
          v = [0.62, 0.56, 0.64][i] + hash(t, seed + 3 + i) * 0.04,
          x = c * v - s * u,
          z = s * v + c * u,
          h = scale * [0.21, 0.17, 0.13][i];
        if (dry || i === 2) plants.tuft(x, z, a, h * (dry ? 0.66 : 1), tint);
        else if (wood && (!i || !hill)) {
          const evergreen = hill || n.elev >= 3;
          plants.crown(x, h * 0.38, z, h * 0.84, h * 0.58, a + i, i ? tint : evergreen ? 0x448451 : 0x4c913f);
        } else if (wet && !i) plants.reed(x, 0, z, a, h * 1.32, tint, true);
        else plants.rosette(x, z, a + i, h, tint, 0);
      }
    }
  }
  // ---- the edge of the map ----
  // The sea does not stop at a line. A wide ring of mist lies over the last of it: clear toward the island, thick over
  // the edge of the board, and thinning away again beyond, so nothing ends anywhere you can point to.
  // The sea floor does not stop at the last tile either. Beyond the board it goes on in the same six-sided columns, but
  // each ring of them stands far lower than the last, and darker: the shelf the island sits on ends, and the floor
  // falls away in steps into the deep. These columns are scenery. They are no part of the game's ground, so they
  // cannot be pointed at, picked or built on.
  const SHELF = {
    falls: [2.6, 5.6, 8.4, 10.8, 12.8, 14.4], // a cliff first, then on down // how far below the sea floor each ring stands
    shade: [0.62, 0.84, 0.94, 1, 1, 1], // and how far toward the colour of the deep it has gone
    floor: 17, // where the columns stand, far below
    wall: 1.8, // how far out the unseen wall round the deep stands, in board radii: under the solid part of the mist
    deep: 0x071a26,
  };
  // Where a tile's column stands. The last ring of the board goes on down past the top of the first ring of the shelf, so
  // the cliff at the edge of the board is solid and nothing shows through under it.
  const footOf = t => (Math.max(Math.abs(t.q), Math.abs(t.r), Math.abs(t.q + t.r)) >= NN ? BOT - SHELF.falls[0] - 1 : BOT);
  function shelf() {
    const sea = st.list.filter(t => t.terrain === 'sea'),
      top = sea.length ? Math.min(...sea.map(topY)) : BOT + 1,
      near = new THREE.Color(Ground.top('sea3')),
      deep = new THREE.Color(SHELF.deep),
      C = new THREE.Color(),
      at = [];
    for (let k = 1; k <= SHELF.falls.length; k++) {
      const n = NN + k;
      for (let q = -n; q <= n; q++)
        for (let r = Math.max(-n, -q - n); r <= Math.min(n, -q + n); r++)
          if (Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)) === n) at.push({ q, r, k });
    }
    // The large seabed closes all six rings. Stop before the bottom cap.
    const column = GEO.hex.clone();
    column.setDrawRange(0, column.groups[2].start);
    const mesh = new THREE.InstancedMesh(column, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), at.length),
      M = new THREE.Matrix4(),
      P = new THREE.Vector3(),
      Q = new THREE.Quaternion(),
      Sc = new THREE.Vector3();
    at.forEach(({ q, r, k }, i) => {
      const rough = Math.sin(q * 127.1 + r * 311.7) * 43758.5453,
        jit = rough - Math.floor(rough), // no two columns quite level
        y = top - SHELF.falls[k - 1] - jit * 0.18 * k,
        h = y + SHELF.floor;
      M.compose(P.set(Math.sqrt(3) * (q + r / 2), y - h / 2, 1.5 * r), Q, Sc.set(1, h, 1));
      mesh.setMatrixAt(i, M);
      mesh.setColorAt(i, C.copy(near).lerp(deep, Math.min(1, SHELF.shade[k - 1] + (jit - 0.5) * 0.06)));
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    const g = new THREE.Group();
    g.add(mesh);
    // and under it all, the floor of the ocean
    const floor = part(
      g,
      'hex',
      new THREE.MeshBasicMaterial({ color: SHELF.deep }),
      14.1 * WIDE * SHELF.wall * 0.97,
      0.2,
      14.1 * WIDE * SHELF.wall * 0.97,
      0,
      -SHELF.floor,
      0,
    );
    floor.rotation.y = Math.PI / 6;
    floor.castShadow = false;
    // From far out and low down the eye gets under the edge of the sea and would see the columns side-on, all the way to
    // the floor. A wall round the deep, under the mist, stops that: it draws nothing itself and hides what is behind it, so
    // the sky shows there as it does everywhere else past the sea. From above nothing changes: the wall is outside the
    // columns and under the part of the mist that is already solid.
    const h = SHELF.floor + 2,
      wall = new THREE.Mesh(
        new THREE.CylinderGeometry(14.1 * WIDE * SHELF.wall, 14.1 * WIDE * SHELF.wall, h, 64, 1, true),
        new THREE.MeshBasicMaterial({ colorWrite: false }),
      );
    wall.position.y = MIST_Y - h / 2;
    wall.renderOrder = -1; // before everything it hides
    g.add(wall);
    return g;
  }
  const MIST_Y = 0.6; // the height the mist lies at
  const FAR_SEA = 2; // the sea runs on this many times past the board before the mist takes it
  function mistRing(R) {
    const c = document.createElement('canvas');
    c.width = c.height = 512;
    const g = c.getContext('2d'),
      OUT = 2.5, // how far the mist reaches, in board radii
      grad = g.createRadialGradient(256, 256, 0, 256, 256, 256),
      at = r => r / OUT;
    grad.addColorStop(0, 'rgba(20,30,44,0)');
    grad.addColorStop(at(0.95), 'rgba(20,30,44,0)');
    grad.addColorStop(at(1.25), 'rgba(16,24,36,0.7)');
    grad.addColorStop(at(1.55), 'rgba(12,17,26,1)');
    grad.addColorStop(at(2.05), 'rgba(11,15,23,1)');
    grad.addColorStop(at(2.45), 'rgba(11,15,23,0)');
    grad.addColorStop(1, 'rgba(11,15,23,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 512);
    const m = new THREE.Mesh(
      new THREE.CircleGeometry(R * OUT, 72),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: false }), // hidden by whatever stands in front of it
    );
    m.rotation.x = -Math.PI / 2;
    m.position.y = MIST_Y;
    m.renderOrder = 9;
    return m;
  }
  // ---- mountains ----
  // Peaks are pieces of one range, not hills standing side by side. Each peak tile is a few large flat faces, and it
  // is built to the very edge of its tile. The points along an edge are shared with the tile across it: where that
  // tile is a peak too they stand high, as a saddle, and the ridge runs on; where it is anything else they come down
  // to the ground. A point's height depends only on where it is in the world, so the two tiles always agree.
  const SUN = new THREE.Vector3(sun.position.x, 0, sun.position.z).normalize(), // where the light comes from, along the ground
    RANGE = {
      tall: 1.35, // a summit above its tile
      saddle: 0.62, // the middle of an edge shared with another peak, as a share of the summit
      knot: 0.4, // a corner where three peaks meet
      snow: H * 9.6, // the snow line is measured from sea level across the entire range
      rockLit: [0xbfa58c, 0xae9180], // faces toward the light: warm, like the hills below
      rockMid: [0x947f82, 0x817982],
      rockDark: [0x65748a, 0x536581], // faces away from it: cool
      snowLit: 0xfbf6e6,
      snowDark: 0xbee0f3,
    };
  const isPeak = n => !!n && n.terrain === 'peak' && !n.b && !n.flooded;
  // a number from 0 to 1 that depends only on a place in the world
  const placeHash = (x, z, n) => {
    const v = Math.sin(Math.round(x * 20) * 12.9898 + Math.round(z * 20) * 78.233 + n * 37.719) * 43758.5453;
    return v - Math.floor(v);
  };
  // Seat each vent in an actual shoulder of the surveyed mountain. Vents
  // placed at tile level disappear inside the rock on a shared ridge.
  function heliumVent(d, [x, y, z], size) {
    const put = (geo, color, w, h, depth, dy, dx = 0, dz = 0) =>
      part(d, geo, color, w * size, h * size, depth * size, x + dx * size, y + dy * size, z + dz * size);
    put('rock', 0x263f58, 0.207, 0.214, 0.189, -0.092);
    put('rock', 0x238699, 0.157, 0.087, 0.15, 0.078);
    put('cyl', 0x14283b, 0.098, 0.034, 0.096, 0.146);
    for (let i = 0; i < 3; i++) {
      const r = 0.094 - i * 0.019,
        dx = [0, 0.066, 0.023][i],
        dz = [0.023, -0.037, 0.012][i],
        dy = 0.236 + i * 0.178;
      put('puff', glow(0x58f2ff), r, r, r, dy, dx, dz).castShadow = false;
      put('puff', 0xffffff, r * 0.51, r * 0.48, r * 0.49, dy + r * 0.58, dx - r * 0.33, dz + r * 0.23);
    }
  }

  function range(d, t, helium) {
    const near = S.nbrs(st, t),
      some = near.find(Boolean),
      D = Math.hypot(some.x - t.x, some.z - t.z),
      turn = Math.atan2(some.z - t.z, some.x - t.x),
      top = topY(t),
      tall = (RANGE.tall + (t.elev - 7) * 0.43) * (0.87 + 0.25 * hash(t, 3)),
      // the six ways out of the tile, and the tile (if any) that lies each way
      ways = Array.from({ length: 6 }, (_, k) => {
        const a = turn + (k * Math.PI) / 3,
          x = Math.cos(a) * D,
          z = Math.sin(a) * D;
        return { x, z, n: near.find(n => n && Math.hypot(n.x - t.x - x, n.z - t.z - z) < 0.01) };
      }),
      // heights along the edge are measured from the higher of the tiles that share the point, so neither is left short
      shared = (x, z, tiles, share, seed) => {
        const base = Math.max(...tiles.map(topY));
        return base - top + RANGE.tall * share * (0.75 + 0.5 * placeHash(t.x + x, t.z + z, seed));
      },
      P = [],
      add = (x, y, z) => P.push([x, Math.max(0, y), z]) - 1;
    // A strike takes off the summit. Keep the shared ridge intact and
    // form a level seat for the scorched bowl between the six shoulders.
    const impact = t.star === 'crater',
      shelf = tall * 0.68,
      C = impact ? add(0, shelf, 0) : add((hash(t, 11) - 0.5) * 0.41, tall, (hash(t, 12) - 0.5) * 0.41);
    const mid = [],
      corner = [],
      inner = [],
      outer = [];
    for (let k = 0; k < 6; k++) {
      const w = ways[k],
        v = ways[(k + 1) % 6],
        up = isPeak(w.n);
      // the middle of the edge
      mid.push(add(w.x / 2, up ? shared(w.x / 2, w.z / 2, [t, w.n], RANGE.saddle, 1) : 0, w.z / 2));
      // the corner between this edge and the next: high only if every tile that meets there is a peak
      const cx = (w.x + v.x) / 3,
        cz = (w.z + v.z) / 3;
      const knot = isPeak(w.n) && isPeak(v.n);
      corner.push(add(cx, knot ? shared(cx, cz, [t, w.n, v.n], RANGE.knot, 2) : 0, cz));
      // a buttress between the summit and that corner: it breaks the long slope into two faces
      const q = 0.6 + hash(t, 60 + k) * 0.12,
        lean = (hash(t, 70 + k) - 0.5) * 0.12;
      outer.push(
        add(
          cx * q + cz * lean,
          tall *
            (knot
              ? 0.5 + hash(t, 80 + k) * 0.14
              : isPeak(w.n) || isPeak(v.n)
                ? 0.34 + hash(t, 80 + k) * 0.16
                : 0.2 + hash(t, 80 + k) * 0.2),
          cz * q - cx * lean,
        ),
      );
      // a shoulder part way out: on the ridge toward a peak, or on the open flank, where it is lower and rougher
      const r = impact ? 0.294 : 0.24 + hash(t, 30 + k) * 0.08,
        a = Math.atan2(w.z, w.x) + (hash(t, 40 + k) - 0.5) * 0.5;
      inner.push(
        add(
          Math.cos(a) * r * D,
          impact ? shelf : tall * (up ? 0.74 + hash(t, 50 + k) * 0.12 : 0.42 + hash(t, 50 + k) * 0.26),
          Math.sin(a) * r * D,
        ),
      );
    }
    const pos = [],
      col = [],
      Cc = new THREE.Color();
    // Clip across each crag instead of whitening whole faces. Uneven snow
    // tongues follow the same points down both sides of each ridge.
    const snowHeight = p => p[1] + top - RANGE.snow + (placeHash(p[0] + t.x, p[2] + t.z, 31) - 0.5) * 0.52;
    const facet = (i, j, k, n) => {
      const a = P[i],
        b = P[j],
        c = P[k];
      const nx = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]),
        ny = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]),
        nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
      const lit = ((nx * SUN.x + nz * SUN.z) * Math.sign(ny)) / (Math.hypot(nx, ny, nz) || 1),
        tone = (lit > 0.28 ? RANGE.rockLit : lit > -0.28 ? RANGE.rockMid : RANGE.rockDark)[hash(t, 200 + n) < 0.5 ? 0 : 1],
        vertices = ny < 0 ? [i, k, j] : [i, j, k],
        rock = [],
        snow = [];
      for (let m = 0; m < 3; m++) {
        const u = vertices[m],
          v = vertices[(m + 1) % 3],
          h = snowHeight(P[u]),
          h2 = snowHeight(P[v]);
        (h > 0 ? snow : rock).push(P[u]);
        if (Math.sign(h) * Math.sign(h2) < 0) {
          const q = h / (h - h2),
            edge = P[u].map((x, l) => x + (P[v][l] - x) * q);
          snow.push(edge);
          rock.push(edge);
        }
      }
      for (const poly of [rock, snow]) {
        Cc.setHex(poly === rock ? tone : lit < -0.2 ? RANGE.snowDark : RANGE.snowLit);
        for (let m = 2; m < poly.length; m++)
          for (const p of [poly[0], poly[m - 1], poly[m]]) {
            const v = poly === rock ? 0.78 + 0.32 * Math.min(1, p[1] / tall) : 1;
            pos.push(...p);
            col.push(Cc.r * v, Cc.g * v, Cc.b * (0.32 + 0.68 * v));
          }
      }
    };
    // Split each long slope along a few smaller planes. A shared edge
    // gets the same fold when built from either side, even across tiles.
    const folds = new Map();
    const split = (i, j) => {
      const key = Math.min(i, j) * 32 + Math.max(i, j);
      if (!folds.has(key)) {
        const a = P[i],
          b = P[j],
          x = (a[0] + b[0]) / 2,
          z = (a[2] + b[2]) / 2,
          crease = impact && a[1] === shelf && b[1] === shelf ? 0 : a[1] || b[1] ? (placeHash(x + t.x, z + t.z, 7) - 0.5) * 0.155 : 0;
        folds.set(key, add(x, (a[1] + b[1]) / 2 + crease, z));
      }
      return folds.get(key);
    };
    const face = (i, j, k, n) => {
      const a = split(i, j),
        b = split(j, k),
        c = split(k, i);
      facet(i, a, c, n);
      facet(a, j, b, n + 36);
      facet(c, b, k, n + 72);
      facet(a, b, c, n + 108);
    };
    for (let k = 0; k < 6; k++) {
      const j = (k + 1) % 6;
      face(C, inner[k], inner[j], k * 6);
      face(inner[k], outer[k], inner[j], k * 6 + 1);
      face(inner[k], mid[k], outer[k], k * 6 + 2);
      face(mid[k], corner[k], outer[k], k * 6 + 3);
      face(outer[k], corner[k], mid[j], k * 6 + 4);
      face(outer[k], mid[j], inner[j], k * 6 + 5);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, PAINT);
    m.castShadow = m.receiveShadow = true;
    m.userData.baked = true;
    d.add(m);
    if (helium) {
      heliumVent(d, P[C], 1.1);
      heliumVent(d, P[inner[1]], 0.76);
      heliumVent(d, P[inner[4]], 0.76);
    }
    return shelf;
  }

  // The crater survives exhaustion. The outer skirt sinks into the terrain,
  // so the ring joins the ground even across a faceted summit.
  function crater(d, t, y, visibleOre) {
    const barePeak = isPeak(t),
      size = barePeak ? 0.69 : 1,
      low = t.rail || t.b,
      rim = low ? 0.035 : 0.157,
      pos = [],
      col = [],
      tint = new THREE.Color(),
      n = 16,
      rings = [];
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * Math.PI) / n,
        stretch = size * (0.91 + hash(t, i + 342) * 0.15),
        h = rim * (0.7 + hash(t, i + 360) * 0.5),
        at = (r, lift) => [Math.cos(a) * stretch * r, y + lift, Math.sin(a) * stretch * r];
      rings.push([at(0, 0.014), at(0.29, 0.022), at(0.46, h), at(0.54, h * 0.92), at(0.77, barePeak ? -0.17 : -0.01)]);
    }
    function face(a, b, c, color) {
      pos.push(...a, ...b, ...c);
      tint.setHex(color);
      for (let i = 0; i < 3; i++) col.push(tint.r, tint.g, tint.b);
    }
    for (let i = 0; i < n; i++) {
      const a = rings[i],
        b = rings[(i + 1) % n],
        colors = i % 3 ? [0x362f36, 0x533c38, 0x995f42, 0x805134] : [0x42333a, 0x3f353a, 0xc38455, 0x624844];
      for (let j = 0; j < colors.length; j++) {
        face(a[j], b[j + 1], a[j + 1], colors[j]);
        if (j) face(a[j], b[j], b[j + 1], colors[j]);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.computeVertexNormals();
    const bowl = new THREE.Mesh(geo, PAINT);
    bowl.receiveShadow = true;
    bowl.userData.baked = true;
    d.add(bowl);
    starStones(d, t, y, size, visibleOre);
  }

  // A chip of luminous stone breaking out of a dark glass setting. Never
  // consult the hidden ore count to decide what to show.
  function starStones(d, t, y, size, visibleOre) {
    const start = d.children.length;
    for (let i = 0; i < 5; i++) {
      const a = i * 2.4 + hash(t, 128) * 6.28,
        r = size * (t.b && !t.rail ? 0.62 : i * 0.072),
        x = r * Math.cos(a),
        z = r * Math.sin(a),
        k = size * (t.b && !t.rail ? 0.083 : 0.148 - i * 0.015),
        h = k * (1.4 + hash(t, 517 + i));
      const lift = t.flooded ? 0.31 : 1;
      part(d, 'puff', visibleOre ? 0x446043 : 0x494957, k, h * lift, k, x, y + 0.02, z).rotation.y = a;
      if (visibleOre) part(d, 'puff', glow(0xb6f06a), k * 0.75, h * 0.58 * lift, k * 0.75, x, y + h * 0.69 * lift, z).rotation.y = a;
    }
    if (t.rail) offsetFind(d, start, t);
  }

  // A peak that is built on, or cleared again, stops or starts being part of the range: the peaks beside it are redrawn.
  function rangeAround(t) {
    if (t.terrain === 'peak') for (const n of S.nbrs(st, t)) if (n && n.v && n.terrain === 'peak') decorate(n);
  }
  // How grown a marsh looks: four steps from new to mature, or -1 while a filled one is drying out. A tile is redrawn
  // when this changes.
  const marshQ = t => (t.settle > 0 ? -1 : Math.min(3, Math.floor(((t.marsh || 0) / S.MARSH_GROW) * 3)));
  // the fresh water round a tile is drawn again when the tile changes: its shore depends on what lies beside it
  const reshore = t => {
    for (const n of S.nbrs(st, t)) if (n && n.v && freshAt(n)) decorate(n);
  };
  let marshWater = null; // made on first use: the water pictures are not painted until the sea is
  // The old village surrounds a narrow grassy lane. Keep its only gable
  // open through the middle so both faces read as a shell from above.
  const OLD_STONE = [0xb4a187, 0xeadbb6, 0xd9c39c, 0x96836a];
  const FOUND = {
    ruin(g, t) {
      const turn = 0.37 + (hash(t, 367) - 0.5) * 0.77;
      for (const s of [-1, 1]) {
        const x = s * (0.23 * Math.cos(turn) + 0.055 * Math.sin(turn)),
          z = s * (0.055 * Math.cos(turn) - 0.23 * Math.sin(turn)),
          put = seat(g, x, z, turn + s * 0.11),
          // Each wall winds down to a gap where the last stones fell.
          stone = (w, h, d, x, y, z, i) => put('chamfer', OLD_STONE[i], w, h, d, x, y + h / 2, z);
        stone(0.36, 0.02, 0.387, 0, 0.005, 0, 3);
        stone(0.35, 0.088, 0.078, 0, 0, -0.186, 0);
        stone(0.179, 0.074, 0.08, -s * 0.086, 0.088, -0.186, 2);
        stone(0.075, 0.177, 0.316, -s * 0.142, 0, -0.013, 2);
        stone(0.073, 0.074, 0.193, -s * 0.142, 0.177, 0.042, 1);
        stone(0.075, 0.117, 0.193, s * 0.142, 0, -0.054, 1);
        if (s < 0) {
          // Two broken jambs, lintel and a little of the terracotta coping.
          stone(0.083, 0.272, 0.09, -0.14, 0, 0.178, 2);
          stone(0.159, 0.272, 0.09, 0.099, 0, 0.178, 1);
          stone(0.17, 0.062, 0.1, 0.099, 0, 0.178, 0);
          stone(0.13, 0.062, 0.095, 0.077, 0.062, 0.178, 2);
          // The hearth and crumbling flue share the return wall.
          stone(0.13, 0.266, 0.145, -0.143, 0, -0.075, 0);
          put('box', 0x955f48, 0.079, 0.163, 0.086, -0.143, 0.343, -0.075);
          stone(0.093, 0.041, 0.1, -0.143, 0.421, -0.075, 2);
          put('box', 0x543c32, 0.054, 0.01, 0.063, -0.143, 0.462, -0.075);
          stone(0.375, 0.059, 0.099, 0, 0.272, 0.178, 0);
          put('gable', OLD_STONE[1], 0.363, 0.159, 0.087, 0, 0.33, 0.178);
          put('box', 0x9d553b, 0.236, 0.029, 0.115, -0.104, 0.404, 0.178).rotateZ(0.72);
          put('box', 0xb4714e, 0.118, 0.029, 0.111, 0.047, 0.457, 0.178).rotateZ(-0.72);
          for (let i = 0; i < 4; i++)
            put('rock', i % 2 ? 0x89a937 : 0x537735, 0.046, 0.046, 0.036, 0.159 - 0.022 * (i % 2), 0.344 - i * 0.06, 0.216);
        } else {
          stone(0.175, 0.105, 0.088, -0.095, 0, 0.18, 2);
          stone(0.129, 0.071, 0.099, 0.126, 0, 0.201, 0).rotateY(-0.53);
          stone(0.104, 0.072, 0.071, 0.051, 0.018, 0.102, 1).rotateZ(0.33);
        }
        for (let i = 0; i < 6; i++) {
          const dx = (i % 3) * 0.048 - 0.058,
            dz = i < 3 ? -0.081 : 0.282;
          put('spray', i % 2 ? 0xb3c948 : 0x839732, 0.052, 0.119 + (i % 3) * 0.025, 0.055, dx, 0.068, dz).rotateZ(0.42 - (i % 3) * 0.38);
        }
      }
    },
    wreck(g, t) {
      const p = DIORAMA,
        wreck = (t.v.hulk = new THREE.Group());
      g.add(wreck);
      // A dark waterlogged hold, the stern still afloat and the long
      // split mast pointing across the hull instead of a standing sail.
      hull(wreck, 0, 0, 0, 0.48, 0.32, 1.24, 0, 0x8b3d2e);
      part(wreck, 'chamfer', p.tar, 0.342, 0.035, 0.575, 0, 0.199, -0.014);
      for (let i = 0; i < 4; i++) {
        const z = -0.26 + i * 0.157;
        beam(wreck, p.cedar, -0.233, 0.214, z, 0.23 - (i % 2) * 0.247, 0.222, z, 0.037);
      }
      part(wreck, 'chamfer', p.linen, 0.345, 0.179, 0.277, 0, 0.256, -0.418);
      part(wreck, 'chamfer', p.tar, 0.383, 0.049, 0.303, 0, 0.361, -0.419).rotation.x = 0.15;
      for (const x of [-0.1, 0, 0.1]) part(wreck, 'box', p.slate, 0.067, 0.068, 0.018, x, 0.272, -0.556);
      beam(wreck, p.pine, 0, 0.167, 0.116, -0.143, 0.834, 0.123, 0.073);
      beam(wreck, p.sandstone, -0.15, 0.814, 0.127, -0.186, 0.927, 0.141, 0.032);
      beam(wreck, p.cedar, -0.13, 0.743, 0.114, -0.16, 0.665, -0.401, 0.044);
      beam(wreck, p.pine, -0.13, 0.775, 0.116, 0.357, 0.058, 0.412, 0.05);
      for (let i = 0; i < 4; i++) {
        const h = [0.32, 0.23, 0.31, 0.12][i];
        part(wreck, 'box', p.chalk, 0.026, h, 0.115, -0.14 + 0.27 * h, 0.732 - i * 0.017 - h * 0.42, 0.05 - 0.114 * i).rotation.z = 0.54;
      }
      bake(wreck, []);
      wreck.rotation.set(0.41, 1.26, -0.59, 'YXZ');
      floatWreck(t, seaHeight(time));
    },
  };
  // Set the long side across the bank, with the broken spar over the
  // open side of the channel. A narrow inlet can take a smaller hulk.
  function berthWreck(t, wreck) {
    let dx = 0,
      dz = 0;
    for (const n of S.nbrs(st, t))
      if (n && !n.flooded) {
        const rise = topY(n) - S.SEA0 * H + 0.4;
        dx += (t.x - n.x) * rise;
        dz += (t.z - n.z) * rise;
      }
    const across = Math.atan2(-dz, dx);
    const options = [0, 1, -1, 2, -2, 3].map(step => ({ yaw: across + (step * Math.PI) / 6 }));
    for (const size of [1, 0.9, 0.8, 0.7, 0.6]) {
      for (const option of options) {
        const { yaw } = option,
          c = Math.cos(yaw),
          s = Math.sin(yaw);
        for (const shift of [0.31, 0.24, 0.16, 0.08, 0]) {
          const w = 0.35 * size,
            d = 0.72 * size;
          if (
            HEX_SIDES.some(e => {
              const normal = e.x * c - e.z * s;
              return normal * shift + Math.abs(normal) * w + Math.abs(e.x * s + e.z * c) * d > HEX_IN;
            })
          )
            continue;
          // Most hulls fit across the inlet on the first bearing.
          option.free ??= harborBank(t, yaw);
          if (!option.free(shift, 0, w + 0.045, d + 0.045)) continue;
          // Keep the sheer side and the torn sail visible from the opening orbit.
          wreck.rotation.y = yaw + (0.523 * c - 0.853 * s > 0 ? Math.PI : 0);
          wreck.position.x = c * shift;
          wreck.position.z = -s * shift;
          wreck.scale.setScalar(size);
          return;
        }
      }
    }
  }
  // Sink and dissolve just before the simulation replaces the wreck
  // with fish. The queue survives a reload. Salvage removes it immediately.
  function floatWreck(t, wy) {
    const wreck = t.v.hulk,
      left = S.reefIn(st, t),
      fade = left === null ? 0 : 1 - THREE.MathUtils.smoothstep(left, 0, 2);
    if (!coastDirty && foreshore && wreck.userData.coast !== foreshore.id) {
      wreck.userData.coast = foreshore.id;
      berthWreck(t, wreck);
    }
    wreck.position.y = t.flooded ? wy - topY(t) - 0.1 - fade * 0.34 : 0;
    const m = wreck.children[0];
    if (fade > 0) {
      if (!wreck.userData.fade) {
        const ink = (wreck.userData.fade = PAINT.clone());
        ink.transparent = true;
        ink.depthWrite = false;
        m.geometry.addEventListener('dispose', () => ink.dispose());
      }
      m.material = wreck.userData.fade;
      m.material.opacity = 1 - fade;
      m.renderOrder = -1;
    } else if (m.material !== PAINT) {
      // A scheduled reef can lapse without replacing the hull. Restore
      // opaque depth writes too, or water draws over the exposed stern.
      m.material = PAINT;
      m.renderOrder = 0;
    }
  }
  // Keep finds available on their original tiles. Move their component
  // meshes together before the ordinary tile weld, clear of the loading gauge.
  function offsetFind(d, start, t) {
    const { turn, gap } = trackSide(trackEnds(t)),
      r = t.levee ? 0.53 : 0.61,
      // A village spans both sides of a lane. Fit its full footprint
      // between the rails and the shorter verge inside a wall.
      fit = t.find === 'ruin' ? (t.levee ? 0.39 : 0.53) : 1,
      k = fit * (gap < 1.5 ? 0.39 : gap < 2.5 ? 0.55 : 0.71);
    for (const m of d.children.slice(start)) {
      m.position.multiplyScalar(k);
      m.scale.multiplyScalar(k);
      m.position.x -= Math.sin(turn) * r;
      m.position.z -= Math.cos(turn) * r;
    }
  }
  // The same small displacement is applied in the colour and shadow passes.
  // Its phase follows the paused world clock, not the camera clock.
  const breeze = { value: 1 },
    parched = { value: 0 },
    leafPaint = PAINT.clone(),
    leafDepth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  leafPaint.onBeforeCompile = leafDepth.onBeforeCompile = shader => {
    shader.uniforms.uBreeze = breeze;
    shader.uniforms.uDry = parched;
    shader.uniforms.uTime = surfClock;
    shader.vertexShader =
      'attribute float aFlex, aGrass; uniform float uBreeze,uTime,uDry;\n' +
      shader.vertexShader
        .replace(
          '#include <color_vertex>',
          `#include <color_vertex>
        #ifdef USE_COLOR
          vColor.rgb = mix(vColor.rgb,vec3(0.84,0.56,0.19),uDry * min(aGrass * 8.0,0.72));
        #endif`,
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
      transformed.y -= uDry * aGrass * 0.52;
      if (uBreeze > 0.0 && aFlex > 0.0) {
        float front = dot(position.xz,vec2(0.95,0.57));
        float gust = 0.62 + 0.38*sin(front*0.74-uTime*1.45);
        float flutter = sin(front*3.2-uTime*3.8) + 0.4*sin(front*6.5-uTime*5.2);
        float sway = aFlex*uBreeze*(0.035*gust + 0.012*flutter);
        transformed.xz += vec2(sway,0.4*sway);
      }`,
        );
  };
  // Keep per-tile CPU geometry for edits, but submit the static painted pieces in
  // small regions. Animals, water and lights stay independent.
  const regions = new Map(),
    dirtyMargins = new Set(),
    dirtyRegions = new Set();
  function registerDecor(t) {
    const key = Math.floor(t.q / 4) + ',' + Math.floor(t.r / 4);
    let region = regions.get(key);
    if (!region) regions.set(key, (region = { groups: [], meshes: [] }));
    region.groups.push(t.v.decor);
    t.v.region = region;
  }
  function flushDecor() {
    // A flood or earthwork can already have repainted both sides. Only
    // finish outstanding margins once, before packing the region buffers.
    for (const t of dirtyMargins) decorate(t);
    for (const region of dirtyRegions) {
      for (const mesh of region.meshes) {
        world.remove(mesh);
        mesh.geometry.dispose();
      }
      region.meshes.length = 0;
      for (const cast of [false, true]) {
        const pieces = [];
        let size = 0;
        for (const group of region.groups)
          for (const m of group.children) {
            if (!m.userData.baked || m.material !== PAINT || m.castShadow !== cast) continue;
            m.visible = false;
            pieces.push(m);
            size += m.geometry.attributes.position.array.length;
          }
        if (!size) continue;
        const geo = new THREE.BufferGeometry();
        for (const name of ['position', 'normal', 'color']) {
          const data = new Float32Array(size);
          let offset = 0;
          for (const m of pieces) {
            const src = m.geometry.attributes[name].array;
            data.set(src, offset);
            if (name === 'position') {
              const p = m.parent.position;
              for (let i = offset; i < offset + src.length; i += 3) {
                data[i] += p.x;
                data[i + 1] += p.y;
                data[i + 2] += p.z;
              }
            }
            offset += src.length;
          }
          geo.setAttribute(name, new THREE.BufferAttribute(data, 3));
        }
        const moving = pieces.some(m => m.geometry.attributes.aFlex);
        if (moving) {
          const flex = new Uint8Array(size / 3),
            grass = new Uint8Array(size / 3);
          let start = 0;
          for (const m of pieces) {
            const { position, aFlex } = m.geometry.attributes;
            if (aFlex) flex.set(aFlex.array, start);
            // Preserve local heights so a dry spell can flatten just the
            // meadow grass, with no rebuild of the island or moving roots.
            if (m.userData.grass)
              for (let i = 0; i < position.count; i++) grass[start + i] = Math.round(255 * Math.max(0, Math.min(1, position.getY(i))));
            start += position.count;
          }
          geo.setAttribute('aFlex', new THREE.BufferAttribute(flex, 1, true));
          geo.setAttribute('aGrass', new THREE.BufferAttribute(grass, 1, true));
        }
        const mesh = new THREE.Mesh(geo, moving ? leafPaint : PAINT);
        if (moving) mesh.customDepthMaterial = leafDepth;
        mesh.receiveShadow = true;
        mesh.castShadow = cast;
        mesh.userData.baked = true;
        mesh.userData.region = true;
        region.meshes.push(mesh);
        world.add(mesh);
      }
    }
    dirtyRegions.clear();
  }
  const DECK_TOP = 0.455;
  function mountOnDeck(g) {
    for (const c of g.children) c.position.y += DECK_TOP;
    offshoreDeck(g);
  }
  function offshoreDeck(g) {
    for (const [x, z] of [
      [-0.34, -0.34],
      [0.34, -0.34],
      [-0.34, 0.34],
      [0.34, 0.34],
    ])
      part(g, 'cyl', 0x6c7378, 0.05, 1.0, 0.05, x, 0.0, z);
    part(g, 'box', 0xc9b037, 0.9, 0.07, 0.9, 0, 0.42, 0);
  }
  // Soften the underwater light out to the edge of the deposit. The
  // brighter core stays visible through the deep-water tint.
  const starLight = (() => {
    const m = sheet(0xb6f06a, 0.66);
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const ctx = c.getContext('2d');
    const ramp = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    ramp.addColorStop(0, '#fff');
    ramp.addColorStop(0.43, '#ffffffa0');
    ramp.addColorStop(1, '#ffffff00');
    ctx.fillStyle = ramp;
    ctx.fillRect(0, 0, 64, 64);
    m.map = new THREE.CanvasTexture(c);
    return m;
  })();
  // A single painted patch joins the regional seabed batch. Grow taller
  // in deep water, keeping the crowns below the school in the shallows.
  function coralGarden(d, t, bleached) {
    const pos = [],
      col = [],
      tint = new THREE.Color(),
      deep = S.depthOf(t) > 1,
      relief = deep ? 1.9 : 0.4,
      bed = Ground.top(deep ? 'sea3' : 'sea1');
    function face(a, b, c) {
      for (const [x, y, z, color, light = 1] of [a, b, c]) {
        pos.push(x, y, z);
        tint.setHex(color).multiplyScalar(light);
        col.push(tint.r, tint.g, tint.b);
      }
    }
    function disk(center, rim, outer) {
      for (let i = 0; i < rim.length; i++) {
        const j = (i + 1) % rim.length;
        face(center, rim[i], rim[j]);
        face(rim[i], outer[i], outer[j]);
        face(rim[i], outer[j], rim[j]);
      }
    }

    // Broken shell sand grades out to the local floor colour. Keep the
    // centre clear enough for the moving silhouettes to cross it.
    const sand = [0, 0.011, 0, bleached ? 0xa59179 : 0xdcd5a7],
      rim = [],
      outer = [];
    for (let i = 0; i < 14; i++) {
      const a = (i * Math.PI) / 7,
        r = 0.73 + hash(t, i + 141) * 0.113,
        x = r * Math.sin(a),
        z = r * Math.cos(a);
      rim.push([x * 0.61, 0.009, z * 0.61, bleached ? 0xc4b597 : 0xffedb2, 0.95 + 0.22 * hash(t, i + 160)]);
      outer.push([x, 0.006, z, bed]);
    }
    disk(sand, rim, outer);

    // Overlapping scalloped cups with a dark heart and a sunlit lip.
    function cup(x, z, r, h, color, lip) {
      // Keep the skeleton intact through bleaching. A darker foot and
      // exposed sand keep the white lips distinct through turbid water.
      if (bleached) {
        color = 0xb1a9ab;
        lip = 0xfffcf9;
      }
      const size = 0.86 + hash(t, 231 + x) * 0.24,
        foot = [],
        ring = [],
        heart = [x, h * relief * 0.65, z, color, bleached ? 0.61 : 1.22];
      for (let i = 0; i < 9; i++) {
        const a = (2 * i * Math.PI) / 9 + z * 3,
          lobe = size * (0.88 + 0.12 * Math.sin(a * 3) + 0.12 * hash(t, i + x * 110)),
          dx = Math.sin(a) * r * lobe,
          dz = Math.cos(a) * r * lobe;
        foot.push([x + dx * 1.12, 0.005, z + dz * 1.12, bleached ? 0x756b6c : 0x934325]);
        const k = i % 2 ? 0.82 : 1;
        ring.push([x + dx * k, h * relief * k, z + dz * k, i % 2 ? color : lip, i % 2 ? 1.3 : 1.45]);
      }
      disk(heart, ring, foot);
      if (r < 0.15) return;
      // Small raised polyps break the surface of the larger colonies.
      for (const i of [0, 3, 6]) {
        const p = ring[i],
          u = x + (p[0] - x) * 0.4,
          v = z + (p[2] - z) * 0.4,
          radius = 0.034 + 0.019 * hash(t, i + 9 * x),
          tip = [u, h * relief + 0.004, v, bleached ? 0xffffff : 0xffdb9a, 1.65],
          edge = a => [u + radius * Math.sin(a), h * relief * 0.67, v + radius * Math.cos(a), lip];
        for (let j = 0; j < 4; j++) face(tip, edge((j * Math.PI) / 2), edge(((j + 1) * Math.PI) / 2));
      }
    }
    cup(-0.43, -0.15, 0.232, 0.067, 0xe01918, 0xff7362);
    cup(-0.53, 0.087, 0.115, 0.051, 0xef3514, 0xff9528);
    cup(-0.26, -0.25, 0.119, 0.044, 0xe99710, 0xffd748);
    cup(0.37, -0.2, 0.176, 0.057, 0xd12555, 0xff83a5);
    cup(0.505, 0.014, 0.114, 0.07, 0xe01918, 0xff7362);
    cup(0.16, 0.424, 0.213, 0.06, 0xef3514, 0xff9528);
    cup(-0.028, 0.52, 0.123, 0.076, 0xe01918, 0xff7362);

    // A sea fan forks out of the far bank. Its tips stand highest at
    // the edge, away from the swimming lane.
    function branch(x0, z0, x1, z1, width, tip) {
      // Bend the outer forks down so the branches overlap cleanly.
      const edge = (x, z, w) => [
          x + w,
          ((z - 0.23) * 0.23 - x * x * 0.2) * relief,
          -z,
          bleached ? 0xfffbef : z > 0.52 ? 0xff973c : 0xcf2732,
          z * 2.6,
        ],
        a = edge(x0, z0, -width),
        b = edge(x0, z0, width),
        c = edge(x1, z1, tip),
        e = edge(x1, z1, -tip);
      face(a, b, c);
      face(a, c, e);
    }
    branch(0, 0.24, 0.018, 0.51, 0.042, 0.034);
    branch(0.018, 0.498, -0.051, 0.674, 0.037, 0.012);
    branch(0.014, 0.498, 0.05, 0.717, 0.035, 0.015);
    branch(0.025, 0.55, 0.093, 0.661, 0.033, 0.012);
    for (const s of [-1, 1]) {
      branch(0, 0.29, s * 0.196, 0.52, 0.043, 0.032);
      branch(s * 0.087, 0.41, s * 0.147, 0.648 - 0.032 * s, 0.027, 0.009);
      branch(s * 0.19, 0.49, s * 0.22, 0.606 + 0.027 * s, 0.036, 0.011);
      branch(s * 0.17, 0.475, s * 0.286, 0.547, 0.037, 0.011);
      branch(s * 0.113, 0.49, s * 0.075, 0.597, 0.022, 0.009);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.rotateY(hash(t, 188) * Math.PI * 2);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, PAINT);
    m.receiveShadow = true;
    m.userData.baked = true;
    d.add(m);
  }
  // A keel, a few transverse floors and the split ends of the frames.
  // Leave gaps for the coral to grow through. All timbers and rubble
  // below the waterline join the existing, non-shadowing seabed batch.
  function reefTimbers(d, t) {
    const put = seat(d, 0, 0, hash(t, 188) * Math.PI * 2);
    put('box', 0x472814, 0.09, 0.034, 1.04, 0, 0.028, 0).castShadow = false;
    for (let i = 0; i < 5; i++) {
      const z = (i - 2) * 0.194,
        w = 0.255 - z * z * 0.56;
      for (const side of [-1, 1]) {
        if ((i === 1 && side < 0) || (i === 4 && side > 0)) continue;
        const wood = i % 2 ? 0x582e1c : 0x6c3923,
          h = 0.047 + hash(t, 492 + side + 3 * i) * 0.021,
          rib = put('box', wood, w, 0.034, 0.07, side * w * 0.5, 0.041, z),
          end = put('box', wood, 0.107, 0.035, 0.073, side * (w + 0.043), h, z);
        rib.castShadow = end.castShadow = false;
        rib.rotateZ(((h - 0.061) * side) / w);
        end.rotateZ(side * 0.46);
        // A few pale barnacles clinging to the worn tips.
        if (i % 2 === 1 || (i === 0 && side === 1))
          put('puff', 0xd2bd8d, 0.036, 0.023, 0.042, side * (w + 0.056), h + 0.019, z - 0.018).castShadow = false;
      }
    }
  }
  function reefRubble(d, t) {
    // Fractured, low ledges with a couple of tufts in the cracks.
    const grey = [0x44414b, 0x716a69, 0x99958e, 0xb8b0a9];
    for (let i = 0; i < 13; i++) {
      const a = i * 2.4 + hash(t, 188) * Math.PI * 2,
        r = 0.135 + i * 0.037,
        x = Math.sin(a) * r,
        z = Math.cos(a) * r,
        size = 0.254 - 0.009 * i,
        shard = part(d, 'puff', grey[i % 4], size, 0.06 + 0.048 * hash(t, 370 + i), size * 0.74, x, 0.018, z);
      shard.rotateY(a + hash(t, 410 + i)).rotateX(0.3);
      shard.castShadow = false;
      if (i !== 7 && i !== 11) continue;
      for (let j = -1; j <= 1; j++) {
        const blade = part(d, 'spray', j ? 0x67812b : 0xc9bb42, 0.042, 0.14, 0.043, x + j * 0.062, 0.084, z);
        blade.rotateZ(j * -0.59);
        blade.castShadow = false;
      }
    }
  }
  // One breaking lip along the seaward rim of each living reef. Split the
  // white cap into tongues and leave the middle of the shoal uncovered.
  function breakerShape() {
    const pos = [],
      col = [],
      point = (a, r, y, rgba) => [r * Math.sin(a), y, r * Math.cos(a), rgba],
      water = [0.24, 0.75, 0.85, 0],
      foam = [1, 1, 0.97, 1],
      ice = [0.74, 1, 1, 0.96],
      face = (a, b, c) => {
        for (const [x, y, z, rgba] of [a, b, c]) {
          pos.push(x, y, z);
          col.push(...rgba);
        }
      };
    let last;
    for (let i = 0; i <= 18; i++) {
      const a = (i - 9) * 0.113,
        k = Math.max(0, 1 - a * a) * (0.79 + 0.21 * Math.sin(i * 1.6)),
        r = 0.686 + 0.023 * Math.sin(i * 4.25),
        h = 0.141 * k,
        row = [
          point(a, r + 0.166 * k, 0, water),
          point(a, r, h, ice),
          point(a, r - 0.074 * k, h * 0.8, foam),
          point(a, r - 0.242 * k, 0, water),
        ];
      if (last) {
        for (let j = 0; j < 3; j++) {
          if (j === 2 && i % 3 === 1) continue;
          face(last[j], row[j], row[j + 1]);
          face(last[j], row[j + 1], last[j + 1]);
        }
        if (i % 2 && k > 0.4)
          face(point(a, r - 0.08, h * 1.31, ice), point(a + 0.07, r - 0.07, h * 1.21, foam), point(a + 0.047, r - 0.11, h * 1.65, foam));
      }
      last = row;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
    return geo;
  }
  // Bias away from adjacent banks and toward the deep, then choose the
  // nearest open face. Re-evaluate after reclamation and flooding.
  function reefBearing(t, near) {
    let dx = 0,
      dz = 0;
    for (const n of near) {
      if (!n) continue;
      const w = !n.flooded ? -3 : S.depthOf(n) > 1 ? 1 : 0;
      dx += w * (n.x - t.x);
      dz += w * (n.z - t.z);
    }
    if (Math.hypot(dx, dz) < 0.01) {
      dx = t.x;
      dz = t.z;
    }
    let yaw = Math.atan2(dx, dz),
      best = -Infinity;
    for (const n of near) {
      if (!n?.flooded) continue;
      const x = n.x - t.x,
        z = n.z - t.z,
        score = dx * x + dz * z;
      if (score > best) {
        yaw = Math.atan2(x, z);
        best = score;
      }
    }
    return yaw;
  }
  let reefSurf;
  const surfPose = new THREE.Object3D();
  function drawBreakers(waves, wy) {
    if (!(st.surge > 0)) {
      if (reefSurf?.visible) {
        syncEffect(reefSurf, 0);
        reefSurf.userData.slots.length = 0;
      }
      return;
    }
    if (!reefSurf) {
      const foam = sheet(0xffffff, 1);
      foam.vertexColors = true;
      foam.side = THREE.DoubleSide;
      reefSurf = new THREE.InstancedMesh(breakerShape(), foam, st.list.length);
      reefSurf.name = 'reef breakers';
      reefSurf.userData.baked = true;
      reefSurf.userData.slots = [];
      reefSurf.frustumCulled = false;
      reefSurf.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      reefSurf.renderOrder = 2.8;
      world.add(reefSurf);
    }
    const data = reefSurf.userData,
      clock = eventMotion.matches ? 0 : waves;
    let count = 0,
      changed = false;
    reefSurf.material.opacity = 0.92 * Math.sqrt(Math.min(1, st.surge / S.SURGE));
    for (const shoal of schools) {
      const { t, near, phase } = shoal;
      if (S.reefState(st, t) !== 'living') continue;
      if (coastDirty || data.slots[count] !== shoal || data.clock !== clock || data.y !== wy || !reefSurf.visible) {
        const turn = clock * 3.4 + phase * Math.PI * 2,
          lift = 0.75 + 0.42 * Math.sin(turn),
          reach = 0.949 + 0.09 * Math.cos(turn);
        if (coastDirty || data.slots[count] !== shoal) shoal.bearing = reefBearing(t, near);
        surfPose.rotation.y = shoal.bearing;
        surfPose.position.set(t.x, wy + 0.012, t.z);
        surfPose.scale.set(1.05 - lift * 0.1, lift, reach);
        surfPose.updateMatrix();
        reefSurf.setMatrixAt(count, surfPose.matrix);
        data.slots[count] = shoal;
        changed = true;
      }
      count++;
    }
    if (changed || count !== reefSurf.count) syncEffect(reefSurf, count);
    data.slots.length = count;
    data.clock = clock;
    data.y = wy;
  }
  function waterSites(d, t, feat) {
    if (t.platform && !t.b) {
      // Empty decks use the same sea-relative origin as the installed turbine.
      const deck = (t.v.deck = new THREE.Group());
      offshoreDeck(deck);
      bake(deck, []);
      d.add(deck);
    }
    const reef = S.reefState(st, t);
    if (reef) {
      if (reef === 'dead') reefRubble(d, t);
      else coralGarden(d, t, reef === 'bleached');
      if (t.wreckReef) reefTimbers(d, t);
    }
    if (feat === 'shoal') t.v.shoal = createSchool(t);
    if (feat === 'oil') {
      // under water: a dark upwelling, bubbles, and two amber rings that widen and fade
      const g = new THREE.Group();
      d.add(g);
      t.v.seep = g;
      g.userData.rings = [];
      g.userData.born = time;
      part(g, 'cyl', seepMat, 0.2, 0.02, 0.2, 0, 0, 0).castShadow = false;
      for (let i = 0; i < 5; i++) {
        const a = i * 1.257 + hash(t, 6) * 3;
        part(g, 'rock', seepMat, 0.07, 0.05, 0.07, Math.cos(a) * 0.17, 0.02, Math.sin(a) * 0.17).castShadow = false;
      }
      // Oil stays legible between pulses. Bake the slick and its two
      // reflected crescents before adding the independent survey rings.
      for (const s of [-1, 1]) {
        const glint = part(g, 'dome', OIL_SHINE, 0.079, 0.012, 0.029, 0.065 * s, 0.031, -0.066 * s);
        glint.rotation.y = -0.51;
        glint.castShadow = false;
      }
      bake(g, []);
      for (let i = 0; i < 2; i++) {
        const r = new THREE.Mesh(SEEP_RING, seepRing[i]);
        r.castShadow = false;
        r.renderOrder = 4;
        g.add(r);
        g.userData.rings.push(r);
      }
    }
  }
  // A new marsh can turn an original sea cell into land during play.
  function landMasks(t) {
    const v = t.v;
    if (t.terrain === 'sea' || v.tide) return;
    const r = (v.tide = new THREE.Mesh(RING, tideMat[0]));
    r.position.set(t.x, topY(t) + 0.03, t.z);
    r.renderOrder = 4;
    r.visible = false;
    const c = (v.cap = new THREE.Mesh(GEO.hex, capMat));
    c.scale.set(1.04, 0.02, 1.04);
    c.position.set(t.x, 0, t.z);
    c.renderOrder = 1;
    c.visible = false;
    // Keep the three tile masks off the scene graph until first use.
    // Invisible children still have their matrices updated every frame.
  }
  function decorate(t) {
    dirtyMargins.delete(t);
    const walkKey = [t.terrain, t.elev, t.flooded, t.river, t.rail, t.levee].join('/');
    if (t.v.walkKey !== walkKey) {
      // Refresh the sightline after the player raises or lowers the bank.
      if (t.v.walkKey !== undefined)
        for (const n of S.nbrs(st, t)) if (n?.v && (n.terrain === 'forest' || n.sapling) && n.x > t.x && n.z > t.z) dirtyMargins.add(n);
      t.v.walkKey = walkKey;
      folkLand++;
    }
    t.v.pipLift = 0;
    t.v.wallFace = null;
    if (t.b?.type === 'dock') t.v.dockDirty = true;
    const occupied = !!t.platform || t.b?.type === 'tidal' || t.b?.type === 'dock';
    if (!!t.v.occupiedChannel !== occupied) {
      t.v.occupiedChannel = occupied;
      for (const n of S.nbrs(st, t)) if (n?.b?.type === 'dock' && n.v) n.v.dockDirty = true;
    }
    // Construction, fire and pollution can change a stand outside the HUD
    // growth pass. Carry that change across the edge even if the tile is
    // no longer forest or has just gone under water.
    const spills = SPILLS(t);
    if (t.v.spills !== undefined && t.v.spills !== spills)
      for (const n of S.nbrs(st, t))
        if (n && !n.flooded && !n.river && (n.terrain === 'meadow' || n.terrain === 'hill')) dirtyMargins.add(n);
    t.v.spills = spills;
    // Building, removing or drowning a camp changes its neighbours' floor.
    const camp = t.b?.type === 'camp' && !t.flooded;
    if (t.v.camp !== undefined && t.v.camp !== camp)
      for (const n of S.nbrs(st, t)) if (n?.v && n.terrain === 'forest' && n.v.tended !== S.tended(st, n)) dirtyMargins.add(n);
    t.v.camp = camp;
    t.v.tended = S.tended(st, t);
    dirtyRegions.add(t.v.region);
    shadowDirty = true;
    const d = t.v.decor;
    while (d.children.length) {
      const c = d.children[0];
      disposeBaked(c);
      d.remove(c);
    }
    if (t.v.shoal) schools.delete(t.v.shoal);
    t.v.shoal = null;
    t.v.hulk = null;
    t.v.herd = null;
    t.v.herdVerge = null;
    t.v.grazing = null;
    t.v.flow = null;
    if (t.v.fresh)
      for (const m of t.v.fresh.m) {
        m.dispose();
        freshMaterials.delete(m);
      }
    t.v.fresh = null;
    t.v.seep = null;
    const feat = S.knownFeat(st, t),
      wetT = (t.river || t.terrain === 'lake') && !t.flooded && t.terrain !== 'sea';
    if (
      t.v.worked?.id === 'felled' &&
      (t.terrain !== 'meadow' || t.flooded || t.b || t.river || feat || remnant(t) || t.spring || t.rail || t.levee)
    ) {
      t.v.worked = null;
      worked.delete(t);
    }
    t.v.kind = groundKind(t);
    t.v.ashStage = t.v.kind === 'ash' ? ashStage(t) : -1;
    const variant = Math.floor(hash(t, 41) * 4);
    const high = t.terrain === 'hill' ? t.elev > 5 : t.elev > 2;
    ground.paint(t.v.gi, t.v.kind, t.v.kind === 'meadow' || t.v.kind === 'hill' ? (variant % 2) + (high ? 2 : 0) : variant);
    ground.shore(t.v.gi, t.x, t.z, topY(t), shoreOf(t));
    for (const n of S.nbrs(st, t)) if (n && n.v && n.v.gi != null) ground.shore(n.v.gi, n.x, n.z, topY(n), shoreOf(n)); // their beaches end, or run on, at the corners they share with this tile
    landMasks(t);
    t.v.deck = null;
    if (!t.flooded) t.v.wet = 0;
    // Flooded terrain keeps its original kind. Water construction and
    // surveyed oil can still occupy it after all land decoration is gone.
    if (t.flooded || t.terrain === 'sea') waterSites(d, t, feat);
    if (feat === 'uranium' && (t.flooded || t.terrain === 'sea')) {
      starStones(d, t, 0, 1.12, true);
      const halo = new THREE.Mesh(tilePlane, starLight);
      d.add(halo);
      halo.position.y = 0.052;
      halo.rotation.x = -Math.PI / 2;
      halo.castShadow = false;
    }
    if (t.flooded && t.terrain !== 'sea') return;
    const plants = foliage(d);
    if (t.terrain === 'forest') {
      t.v.q = standQ(t);
      trees(plants, t, Math.max(0.05, growthStage(t) / 8), feat);
    } else if (t.terrain === 'peak') {
      if (t.b) {
        if (t.star === 'crater') {
          part(d, 'hex', 0x68656b, 0.84, 0.2, 0.84, 0, 0.1, 0);
          part(d, 'hex', 0x827970, 0.77, 0.13, 0.77, 0, 0.265, 0);
          t.v.pipLift = 0.2;
        } else part(d, 'dome', 0x7d7b84, 0.86, 0.4, 0.86, 0, 0, 0);
      } else {
        const shelf = range(d, t, feat === 'helium');
        if (t.star === 'crater') crater(d, t, shelf, feat === 'uranium');
      }
      if (t.b && feat === 'helium') {
        // A bore replaces the range with a low rock dome.
        for (const sign of [-1, 1]) heliumVent(d, [sign * 0.631, 0.204, sign * 0.288], 0.74);
      }
    } else if (t.terrain === 'barren' && !t.b && !t.rail) {
      const a = hash(t, 1) * 6.28,
        x = Math.cos(a) * 0.54,
        z = Math.sin(a) * 0.54;
      plants.twig(x, z, 0.38, 0.033, 0.047, -0.04, 0x836044);
      part(d, 'cyl', 0x966c4e, 0.016, 0.18, 0.016, x - 0.027, 0.237, z).rotation.z = 0.76;
      for (let i = 0; i < 5; i++) {
        const b = a + i * 2.4;
        plants.tuft(Math.sin(b) * 0.65, Math.cos(b) * 0.65, b, 0.14, 0xc2a15e);
      }
    } else if (t.terrain === 'marsh') {
      // A marsh is water first: a shallow sheet of it over the whole tile, wearing the sea's web of light, with low
      // green hummocks standing out of it and reeds on the hummocks. A new marsh is nearly bare water; it thickens as
      // it grows, and only a mature one flowers. One that has been filled is mud, with what is left of its reeds.
      t.v.q = marshQ(t);
      const dry = t.v.q < 0,
        age = dry ? 0.35 : t.v.q / 3;
      if (!marshWater)
        marshWater = new THREE.MeshPhongMaterial({
          color: 0x5fb59a,
          map: waterOf('pond'),
          transparent: true,
          opacity: 0.72,
          shininess: 80,
          specular: 0xbfe6f5,
          flatShading: true,
          depthWrite: false,
        });
      if (dry) part(d, 'cyl', 0xb7a585, 0.7, 0.04, 0.7, 0, 0.02, 0);
      else {
        const w = part(d, 'hex', marshWater, 0.95, 0.03, 0.95, 0, 0.045, 0);
        w.castShadow = false;
        w.renderOrder = 1;
      }
      const isles = 2 + Math.round(age * 4);
      for (let i = 0; i < isles; i++) {
        const a = i * 2.4 + hash(t, 2) * 6.28,
          r = i ? 0.3 + hash(t, i + 9) * 0.38 : 0.1,
          x = Math.cos(a) * r,
          z = Math.sin(a) * r,
          sz = (0.13 + hash(t, i + 14) * 0.1) * (0.6 + 0.4 * age);
        part(d, 'rock', dry ? 0x9c8f66 : i % 2 ? 0x6e9c48 : 0x87b257, sz * 1.3, 0.05, sz, x, 0.05, z).rotation.y = a;
        const reeds = Math.round((2 + hash(t, i + 20) * 3) * age);
        for (let k = 0; k < reeds; k++) {
          const b = hash(t, i * 7 + k) * 6.28,
            q = sz * 0.6 * hash(t, i * 5 + k + 30),
            h = (0.18 + hash(t, i * 3 + k + 40) * 0.25) * (0.5 + 0.5 * age);
          plants.reed(x + Math.cos(b) * q, 0.07, z + Math.sin(b) * q, b, h, dry ? 0xb3a273 : k % 2 ? 0x9db051 : 0x819843, k % 2 === 0);
        }
      }
      for (let i = 0; !dry && i < Math.round(1 + age * 3); i++) {
        const a = hash(t, i + 60) * 6.28,
          r = 0.25 + hash(t, i + 64) * 0.5;
        part(d, 'cyl', i % 2 ? 0x5f9d55 : 0x76b565, 0.07, 0.008, 0.07, Math.cos(a) * r, 0.066, Math.sin(a) * r).castShadow = false; // lily pads
        if (i < 2 && age === 1) part(d, 'puff', 0xf7d6e6, 0.03, 0.025, 0.03, Math.cos(a) * r, 0.085, Math.sin(a) * r).castShadow = false;
      }
    }
    if (wetT) {
      const lake = t.terrain === 'lake';
      // every tile of fresh water has its own colour: brown in a dry spell, murky when something upstream fouls it
      const wm = new THREE.MeshPhongMaterial({
        color: FRESH.water,
        transparent: true,
        opacity: FRESH.clear,
        vertexColors: true, // darker where the water is deep: see the shore
        shininess: 80,
        specular: 0x35606c,
        flatShading: true,
        depthWrite: false,
      });
      freshMaterials.add(wm);
      t.v.fresh = { m: [wm], lake, mesh: null };
      const loose = (geo, m, sx, sy, sz, x, y, z, yaw) => {
        const k = part(d, geo, m, sx, sy, sz, x, y, z);
        k.rotation.y = yaw || 0;
        k.castShadow = false;
        return k;
      };
      // The shore: one bank round all the tile's water, the bed under it and the surface over it (see "Fresh water").
      const plan = waterPlan(t),
        F = waterField(plan, t),
        shore = waterShore(F),
        grass = Ground.top(lake ? 'meadow' : t.v.kind), // the bank slopes up out of whatever the tile is
        solid = { pos: [], uv: [], col: [] },
        C = new THREE.Color(RIVER_BED);
      t.v.fresh.F = F;
      const margins = [];
      for (const b of shore.banks) {
        ribbonInto(solid, b.pts, (p, side, loop) => {
          const inside = -offTile(p.x, p.z),
            fade = Math.max(0, Math.min(1, inside / 0.25)),
            grain = Math.sin(14 * p.x + 11 * p.z + t.i) * fade,
            bar = Math.cos(8 * p.z - 6 * p.x - t.i) * fade,
            h = 0.084 + grain * 0.011,
            reach = 0.125 + 0.034 * bar + 0.013 * grain;
          // The shallow shelf broadens into gravel bars, then climbs into a broken turf shoulder.
          // Pin the sloping section to one height and width at both mouths.
          // On a round pool the bank must fit between the water and the nearest dry edge.
          const scale = lake && loop ? Math.min(1, inside / 0.24) : 1,
            outward = scale * b.land,
            strip = [
              [0, SHORE.bed, 0x51463e],
              [0.028 * outward, 0.057 + grain * 0.005, 0x8a775a],
              [(reach - 0.037) * outward, h - 0.012, bar > 0.3 ? 0xd5bd85 : 0xb09a72],
              [reach * outward, h, grain > 0.27 ? 0x9ca558 : grass],
              [(0.212 + 0.024 * grain) * outward, 0.001, grass],
            ];
          if (inside > 0.16) margins.push({ ...p, nx: side.x * b.land, nz: side.z * b.land });
          return b.land > 0 ? strip : strip.reverse();
        });
      }
      // Root rushes and shingle on the actual bank instead of scattering them over the tile.
      // Keep the waterway, mill site and mouth of every tributary open.
      for (let i = 0; i < (lake ? 6 : 4) && margins.length; i++) {
        const { x, z, nx, nz } = margins[Math.floor(hash(t, 374 + i) * margins.length)];
        for (let j = margins.length - 1; j >= 0; j--) if (Math.hypot(margins[j].x - x, margins[j].z - z) < 0.32) margins.splice(j, 1);
        if ((t.b && Math.hypot(x, z) < 0.53) || F(x + nx * 0.1, z + nz * 0.1) < 0.067) continue;
        const a = hash(t, 389 + i) * 6.28,
          size = 0.072 + hash(t, 401 + i) * 0.052;
        if (i % 2) {
          plants.reed(x + nx * 0.07, 0.057, z + nz * 0.07, a, size * 2.45, 0x6e994c, i === 1);
          plants.tuft(x + nx * 0.11 - nz * 0.052, z + nz * 0.11 + nx * 0.052, a, size * 1.44, 0x95b556, 0, 0.066);
        } else {
          part(d, 'puff', i ? 0x877b6e : 0x656768, size, size * 0.7, size * 0.82, x, 0.058, z).rotation.y = a;
          part(d, 'puff', 0xb7a88b, size * 0.72, size * 0.45, size * 0.63, x + nx * 0.049 - nz * size, 0.067, z + nz * 0.049 + nx * size);
          plants.tuft(x + nx * 0.13, z + nz * 0.13, a, size * 1.4, 0x789245, 0, 0.065);
        }
      }
      for (const ring of shore.bed)
        for (let i = 1; i < ring.length - 1; i++)
          for (const p of [ring[0], ring[i + 1], ring[i]]) {
            solid.pos.push(p.x, SHORE.bed, p.z);
            solid.uv.push(0, 0);
            solid.col.push(C.r, C.g, C.b);
          }
      // The surface. A river's carries the picture along each stream, the way the water runs; still water lies as the sea
      // does. Either is darker the further it is from a bank, so deep water looks deep and a pond and a river that meet
      // are one sheet of water.
      const top = { pos: [], uv: [], col: [] },
        streams = lake ? [] : plan.streams,
        SPAN = 1.5;
      for (const ring of shore.water) {
        let cx = 0,
          cz = 0;
        for (const p of ring) ((cx += p.x / ring.length), (cz += p.z / ring.length));
        const stream = streams.length
          ? streams[streams.map(s => alongStream(s, cx, cz).off).reduce((b, v, i, a) => (v < a[b] ? i : b), 0)]
          : null;
        for (let i = 1; i < ring.length - 1; i++)
          for (const p of [ring[0], ring[i + 1], ring[i]]) {
            const f = Math.max(0, Math.min(1, (-F(p.x, p.z) - 0.05) / 0.5)),
              shade = 1 - FRESH.deep * f * f * (3 - 2 * f);
            top.pos.push(p.x, 0, p.z);
            top.col.push(shade, shade, shade);
            if (stream) {
              // One full wave cycle per reach. At the shared edge use its
              // exact tangent, independent of either curve's tessellation.
              const s = alongStream(stream, p.x, p.z),
                end = s.along > s.length * 0.5,
                e = end ? stream.at(-1) : stream[0];
              if (Math.abs(p.x * e.x + p.z * e.z - HEX_IN * HEX_IN) < 1e-5) {
                const aside = ((p.x * e.z - p.z * e.x) * (end ? 1 : -1)) / HEX_IN;
                top.uv.push(0.5 + aside / RIVER_W, end ? 1 : 0);
              } else top.uv.push(0.5 + s.aside / RIVER_W, s.along / s.length);
            } else top.uv.push((t.x + p.x) / SPAN, (t.z + p.z) / SPAN);
          }
      }
      const mesh = (buf, m) => {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(buf.uv, 2));
        if (buf.col) g.setAttribute('color', new THREE.Float32BufferAttribute(buf.col, 3));
        g.computeVertexNormals();
        const k = new THREE.Mesh(g, m);
        k.userData.baked = true; // its shape is its own: it is not welded with the rest, and is thrown away with the tile
        d.add(k);
        return k;
      };
      const land = mesh(solid, PAINT);
      land.castShadow = land.receiveShadow = true;
      wm.map = lake ? waterOf('pond') : FLOW.in();
      const surface = mesh(top, wm);
      surface.castShadow = false;
      surface.renderOrder = 1;
      surface.position.y = SHORE.surface;
      t.v.fresh.mesh = surface;
      // Follow the full wet opening over the brink. Give each strand a
      // slightly different throw, then fold the sheet back into the pool.
      // Crest, curtain, broken foam and tail share one animated material.
      const fall = (e, drop, outlet = false) => {
        if (drop <= 0.1) return;
        let lo = 9,
          hi = -9;
        for (let k = -0.5; k <= 0.5; k += 0.02)
          if (F(e.x * 0.98 - e.uz * k, e.z * 0.98 + e.ux * k) < 0) ((lo = Math.min(lo, k)), (hi = Math.max(hi, k)));
        if (hi <= lo) return;
        const fm = wm.clone(),
          sheet = { pos: [], uv: [], col: [] },
          top = SHORE.surface,
          pool = top - drop,
          run = Math.min(0.135, Math.sqrt(drop) * 0.155),
          strands = 10;
        fm.map = FLOW.out();
        fm.side = THREE.DoubleSide;
        fm.emissive.setHex(FRESH.water).multiplyScalar(0.18);
        fm.userData.fall = true;
        freshMaterials.add(fm);
        t.v.fresh.m.push(fm);
        // a point across the mouth, downstream of the edge, above the tile
        const put = ([k, x, y, light]) => {
          sheet.pos.push(e.x + e.ux * x - e.uz * k, y, e.z + e.uz * x + e.ux * k);
          sheet.uv.push(4.5 * k, 1.6 * (y - x));
          sheet.col.push(light * light, light, 0.48 + 0.52 * light);
        };
        let prev;
        for (let i = 0; i <= strands; i++) {
          const u = i / strands,
            k = lo + (hi - lo) * u,
            edge = Math.abs(2 * u - 1),
            r = hash(t, 320 + i),
            reach = run * (0.94 - 0.35 * edge * edge + 0.18 * r),
            glint = hash(t, 350 + i),
            row = [
              [k, -0.055, top - 0.009, 0.83],
              [k, -0.012 + 0.018 * r, top + 0.008, 1.11 + glint * 0.17],
              [k, reach * 0.36, top - 0.024 - 0.035 * r, 0.82 + glint * 0.32],
              [k * 0.94, reach, pool + 0.025 + 0.04 * glint, 0.69 + glint * 0.4],
              [k, reach + 0.036, pool + 0.012 + 0.024 * r, 1.21 + glint * 0.17],
              [k * 0.98, reach + 0.055 + glint * 0.085, pool + 0.009, 0.91 + r * 0.3],
              [k * 0.95, reach + 0.125 + glint * 0.06, pool - 0.014, 0.76],
            ];
          if (prev)
            for (let j = 1; j < row.length; j++) for (const v of [prev[j - 1], row[j - 1], prev[j], prev[j], row[j - 1], row[j]]) put(v);
          prev = row;
        }
        const curtain = mesh(sheet, fm);
        curtain.renderOrder = 2;
        if (outlet) t.v.fresh.outlet = { curtain, drop };
      };
      for (const n of S.nbrs(st, t)) if (n !== plan.to && waterLinked(t, n)) fall(edgeOf(t, n), topY(t) - topY(n));
      if (plan.to) {
        const outlet = plan.to.terrain === 'sea' || plan.to.flooded;
        fall(plan.out, topY(t) - (outlet ? S.SEA0 * H - 0.015 - SHORE.surface : topY(plan.to)), outlet);
      }
      if (lake) {
        // lily pads on the pond
        for (let i = 0; i < 3; i++) {
          const a = hash(t, i + 2) * 6.28;
          loose('cyl', i % 2 ? 0x6fa860 : 0x7fb86c, 0.08, 0.008, 0.08, Math.cos(a) * 0.35, 0.052, Math.sin(a) * 0.35);
        }
      }
    }
    t.v.nodules = noduleCount(t, feat);
    if (t.v.nodules) noduleField(d, t, t.v.nodules);
    if ((t.rail || railStop(t)) && !t.flooded) {
      const ends = trackEnds(t);
      if (feat === 'herd') {
        const { turn, gap } = trackSide(ends);
        t.v.herdVerge = { x: -0.52 * Math.sin(turn), z: -0.52 * Math.cos(turn), scale: gap < 1.5 ? 0.14 : gap < 2.5 ? 0.28 : 0.37 };
      }
      t.v.trackKey = [t.i, topY(t), ...ends.flatMap(e => [e.n.i, e.rise])].join(',');
      permanentWay(d, t, ends);
      if (t.b) alignTrackside(views.get(t.b.id));
      if (t.terrain === 'peak')
        for (const arm of railArms(t).filter(a => a.len > 0.5)) {
          // a tunnel mouth where the track leaves the mountain: stone jambs, a lintel, and the dark behind them
          const g = new THREE.Group();
          g.rotation.y = arm.a;
          d.add(g);
          for (const x of [-0.27, 0.27]) part(g, 'box', 0x8f8a78, 0.08, 0.4, 0.14, x, 0.2, arm.len - 0.1);
          part(g, 'box', 0x8f8a78, 0.62, 0.09, 0.14, 0, 0.44, arm.len - 0.1);
          part(g, 'box', 0x15120f, 0.46, 0.38, 0.06, 0, 0.2, arm.len - 0.16);
        }
    }
    if (t.spring && !t.b && !t.flooded) {
      const start = d.children.length;
      part(d, 'cyl', 0x765f49, 0.253, 0.032, 0.23, 0.3, 0.016, 0.3).castShadow = false;
      part(d, 'cyl', 0x61e2e6, 0.216, 0.039, 0.197, 0.3, 0.02, 0.3).castShadow = false;
      part(d, 'cyl', 0x269fc7, 0.149, 0.043, 0.121, 0.312, 0.022, 0.295).castShadow = false;
      for (let i = 0; i < 6; i++) {
        const a = i * 0.62 + hash(t, 7) + 1.24;
        part(d, 'rock', i % 2 ? 0xb29e81 : 0xf1d7ac, 0.079, 0.061, 0.075, 0.3 + Math.cos(a) * 0.235, 0.045, 0.3 + Math.sin(a) * 0.21);
      }
      if (t.rail) {
        for (const m of d.children.slice(start)) {
          m.position.x -= 0.3;
          m.position.z -= 0.3;
        }
        offsetFind(d, start, t);
      }
    }
    if (t.levee) {
      // A sea wall stands along the edges that face the sea, so walls on neighbouring tiles join into one line along
      // the coast. With no sea beside it yet, it faces the lower ground the sea will come by. Each stretch is three
      // courses of stone block under a row of cap stones, with a post at either end.
      const hgt = S.WALL * H,
        open = S.nbrs(st, t).filter(n => n && !(n.levee && !n.flooded)),
        wet = open.filter(n => n.terrain === 'sea' || n.flooded),
        low = open.filter(n => S.groundLevel(n) < S.groundLevel(t)),
        faces = wet.length ? wet : low.length ? low : open;
      for (const n of faces) {
        const a = Math.atan2(n.x - t.x, n.z - t.z),
          ca = Math.cos(a),
          sa = Math.sin(a),
          // a block set out along the edge: x runs along it, z is how far out from the middle of the tile
          block = (c, sx, sy, sz, x, y, z) => (part(d, 'box', c, sx, sy, sz, x * ca + z * sa, y, -x * sa + z * ca).rotation.y = a),
          tone = k => [0xb3ada0, 0x9d978b, 0xa8a296, 0x8f897e][Math.floor(hash(t, k) * 4)];
        // The level marks occupy the face at 120 degrees. Only lift them
        // where the wall actually crosses their normal position.
        const underMarks = n.x < t.x && n.z > t.z;
        if (underMarks) t.v.pipLift = hgt + 0.033;
        if (joinedTrack(t, n)) {
          // A lift gate in paired guides. Flood removes the approach and reinstates a solid
          // wall on the wet face below. This opening is visual only, never a change to WALL.
          const sill = Math.max(0, topY(n) - topY(t)),
            steel = 0x354958,
            brass = 0xe2a741;
          if (underMarks) t.v.pipLift = sill + 0.58;
          for (const side of [-1, 1]) {
            for (let row = 0; row < 3; row++)
              block(tone(row + 5 * side), 0.194, hgt / 3 - 0.009, 0.175, side * 0.38, sill + ((row + 0.5) * hgt) / 3, 0.8);
            block(steel, 0.046, 0.56, 0.205, side * 0.27, sill + 0.28, 0.8);
            block(brass, 0.05, 0.053, 0.21, side * 0.27, sill + 0.36, 0.8);
            block(0x8a8479, 0.09, sill + hgt + 0.07, 0.19, side * 0.49, (sill + hgt + 0.07) / 2, 0.8);
            block(0xc2bcae, 0.24, 0.04, 0.21, side * 0.39, sill + hgt + 0.02, 0.8);
          }
          if (sill) block(0x887c6c, 0.94, sill, 0.15, 0, sill / 2, 0.8);
          block(steel, 0.56, 0.103, 0.15, 0, sill + 0.48, 0.8);
          block(brass, 0.48, 0.026, 0.164, 0, sill + 0.442, 0.8);
          block(0x627783, 0.64, 0.032, 0.2, 0, sill + 0.548, 0.8);
          continue;
        }
        // Save a real seaward panel broadside to the opening camera. Never
        // put a crack on an inland border, a railway opening or an absent wall.
        if (wet.includes(n) && (!t.v.wallFace || Math.abs(ca * 0.85 + sa * 0.52) > t.v.wallFace.facing))
          t.v.wallFace = { yaw: a, facing: Math.abs(ca * 0.85 + sa * 0.52) };
        for (let row = 0; row < 3; row++) {
          const cnt = 3 + (row % 2),
            w = 0.96 / cnt;
          for (let b = 0; b < cnt; b++)
            block(
              tone(row * 9 + b + Math.round(a * 10)),
              w - 0.015,
              hgt / 3 - 0.012,
              0.13,
              -0.48 + w * (b + 0.5),
              (hgt / 3) * (row + 0.5),
              0.8,
            );
        }
        // Pale coping above a dark tide gauge. The exposed ticks disappear
        // one by one as the water approaches the top of the wall.
        block(0xd7cfb4, 1.0, 0.035, 0.17, 0, hgt + 0.015, 0.8);
        block(0x214154, 0.096, hgt, 0.018, 0.28, hgt / 2, 0.871);
        for (const f of [0.25, 0.5, 0.75, 0.95])
          block(f > 0.9 ? 0xf7823d : 0xffe3ab, f === 0.5 ? 0.08 : 0.053, 0.022, 0.013, 0.266, f * hgt, 0.884);
        for (const sx of [-1, 1]) block(0x8a8479, 0.1, hgt + 0.07, 0.19, sx * 0.5, (hgt + 0.07) / 2, 0.8);
      }
    }
    if (feat === 'herd') {
      // a herd: sheep and a cow or two, each a group of its own so it can wander and graze (see graze)
      // Pull the wild grazing circle away from steep faces. Stay on the
      // actual meadow and leave fenced and rail-side pitches unchanged.
      if (!t.rail && !t.b && !t.levee) {
        let x = 0,
          z = 0;
        for (const n of S.nbrs(st, t))
          if (n && !n.flooded) {
            const weight = Math.max(0, topY(n) - topY(t) - 0.47);
            x += (t.x - n.x) * weight;
            z += (t.z - n.z) * weight;
          }
        const distance = Math.hypot(x, z);
        if (distance > 0.1) t.v.grazing = { x: (x * 0.205) / distance, z: (z * 0.205) / distance };
      }
      t.v.herd = [];
      for (let i = 0; i < HERD.most; i++) {
        const g = new THREE.Group(),
          cow = i % 3 === 1,
          k = i > 3 ? 0.65 : 1; // the last are this year's young
        d.add(g);
        animal(g, cow, k);
        t.v.herd.push(g);
      }
    }
    const deposits = d.children.length;
    if (feat === 'vein') {
      // ore: square-cut crystals the colour of its icon, standing out of dark rock
      const R = t.b ? 0.64 : 0,
        a0 = hash(t, 6) * 6.28,
        ox = Math.cos(a0) * R,
        oz = Math.sin(a0) * R,
        k = R ? 0.7 : 1;
      // Split host rock with cut copper faces. The square grain is
      // distinct from the layered black coal beds even in deep shadow.
      part(d, 'rock', 0x594947, 0.359 * k, 0.135 * k, 0.293 * k, ox, 0.054 * k, oz).rotation.y = a0;
      for (let i = 0; i < 5; i++) {
        const a = a0 + (i * Math.PI) / 2,
          r = i ? 0.202 * k : 0,
          x = ox + Math.cos(a) * r,
          z = oz + Math.sin(a) * r,
          w = (i ? 0.133 + 0.043 * hash(t, i + 50) : 0.224) * k,
          h = (i ? 0.141 + 0.126 * hash(t, i + 60) : 0.368) * k,
          crystal = part(d, 'chamfer', i % 2 ? ORE.dark : ORE.mid, w, h, w, x, 0.051 * k + h / 2, z);
        crystal.rotation.set(0.26, a, i ? -0.358 : 0.139);
        const cap = part(d, 'box', i === 1 || i === 4 ? ORE.mid : ORE.lit, w * 0.86, 0.029 * k, w * 0.86, x, crystal.position.y, z);
        cap.rotation.copy(crystal.rotation);
        cap.translateY(h * 0.49);
      }
    }
    if (feat === 'oil' && !t.flooded && t.terrain !== 'sea') {
      // on land: a black pool of no particular shape, the ground soaked dark around it, and a few drops flung clear
      const a0 = hash(t, 6) * 6.28,
        R = t.b ? 0.66 : 0,
        k = t.b ? 0.5 : 1,
        ox = Math.cos(a0) * R,
        oz = Math.sin(a0) * R,
        pool = (x, z, r, seed, y, m) => {
          const g = new THREE.Mesh(blob(t, seed, r), m);
          g.position.set(x, y, z);
          g.castShadow = false;
          g.userData.baked = true;
          d.add(g);
        };
      pool(ox, oz, 0.36 * k, 60, 0.006, OIL_STAIN);
      pool(ox, oz, 0.31 * k, 60, 0.014, oilMat);
      // A pair of broken reflections ties the seeps to offshore oil.
      for (const [x, z, w] of [
        [-0.061, -0.111, 0.116],
        [0.095, -0.016, 0.05],
        [-0.115, 0.108, 0.076],
      ]) {
        const glint = part(d, 'dome', OIL_SHINE, w * k, 0.009, 0.03 * k, ox + x * k, 0.017, oz + z * k);
        glint.rotation.y = -0.51;
        glint.castShadow = false;
      }
      for (let i = 0; i < 3; i++) {
        const a = a0 + 0.8 + i * 0.5,
          r = (0.44 + i * 0.07) * k;
        pool(ox + Math.cos(a) * r, oz + Math.sin(a) * r, (0.07 - i * 0.018) * k, 80 + i, 0.012, oilMat);
      }
    }
    if (feat === 'coal') {
      // Splintered anthracite. Parallel cuts expose a cold, blue-grey
      // edge along each bed above the loose black chips.
      const a = hash(t, 6) * 6.28,
        r = t.b ? 0.64 : 0,
        k = r ? 0.68 : 1,
        x = Math.cos(a) * r,
        z = Math.sin(a) * r;
      part(d, 'rock', 0x342f35, 0.384 * k, 0.088 * k, 0.317 * k, x, 0.032 * k, z).rotation.y = a;
      for (const i of [-1, 0, 1]) {
        const h = (i ? 0.139 + 0.127 * hash(t, 38 + i) : 0.327) * k,
          w = (i ? 0.292 : 0.501) * k,
          slab = part(
            d,
            'chamfer',
            i ? 0x20212c : 0x161927,
            w,
            h,
            0.163 * k,
            x + i * Math.sin(a) * 0.172 * k,
            h * 0.5 + 0.046 * k,
            z + i * Math.cos(a) * 0.172 * k,
          );
        slab.rotation.set(0, a, 0);
        slab.rotateZ(0.263).rotateX(-0.213);
        const edge = part(d, 'chamfer', i ? 0x48495e : 0x62718a, w * 0.88, 0.027 * k, 0.078 * k, 0, 0, 0);
        edge.position.copy(slab.position);
        edge.rotation.copy(slab.rotation);
        edge.translateY(h * 0.481).translateZ(0.039 * k);
      }
      for (let i = 0; i < 5; i++) {
        const turn = a + i * 2.4,
          size = (0.061 + hash(t, 30 + i) * 0.033) * k;
        part(d, 'rock', 0x292c3b, size, size, size, x + Math.cos(turn) * 0.27 * k, 0.056 * k, z + Math.sin(turn) * 0.27 * k).rotation.set(
          i,
          turn,
          2 * i,
        );
      }
    }
    if (t.rail && !t.b && ['vein', 'coal', 'oil'].includes(feat)) offsetFind(d, deposits, t);
    if (!t.flooded && !isPeak(t)) {
      if (t.star === 'crater') crater(d, t, t.terrain === 'peak' ? 0.33 : 0, feat === 'uranium');
      else if (feat === 'uranium') starStones(d, t, 0, 1, true); // reclaimed sea bed or legacy seam
    }
    if (t.sapling > 0) trees(plants, t, 0.08, feat); // planted, and not yet a forest
    if (t.v.kind === 'ash') burntGround(plants, t, feat);
    else if (t.terrain === 'hill' || t.terrain === 'meadow') groundCover(plants, t, feat);
    if (remnant(t) && !t.b && (!t.flooded || t.find === 'wreck')) {
      const start = d.children.length;
      FOUND[t.find](d, t);
      if (t.rail) offsetFind(d, start, t);
    }
    if (t.v.worked && !t.b && !t.river && t.terrain !== 'lake' && t.terrain !== 'marsh') workedGround(d, t, plants);
    plants.finish(t.levee && t.terrain === 'forest', t.terrain === 'meadow' && !t.river && !t.sapling && !t.ash);
    bake(d, (t.v.flow ? t.v.flow.m : []).concat(t.v.seep ? [t.v.seep] : []));
    shadowDirty = true;
  }
  // Ground that has been raised, cut or dug needs its column redrawn.
  function reshape(t) {
    coastDirty = true;
    const top = topY(t),
      v = t.v;
    ground.place(v.gi, t.x, t.z, top, footOf(t), v.turn);
    v.decor.position.y = top;
    if (t.b) {
      const bv = views.get(t.b.id);
      if (bv) bv.g.position.y = top;
    }
    decorate(t);
    for (const n of S.nbrs(st, t)) if (n && n.v) decorate(n);
  }

  // ---------- sound: the cues and the levels live in src/audio.js; the page only says when ----------
  // The living island: how much of each kind of sound-making thing is near the middle of the view, and on which side.
  // Nearer the middle counts for more; zoomed in, the circle is small and everything in it loud; zoomed out, the circle
  // takes in most of the island and all of it is quieter, as if heard from the air.
  function nearSounds() {
    const SRC = Sound.SOURCES,
      R = cam.dist * 0.25,
      close = 1 - (0.75 * (cam.dist - ZOOM.near)) / (ZOOM.far - ZOOM.near),
      rx = Math.cos(cam.theta),
      rz = -Math.sin(cam.theta),
      sum = {},
      side = {};
    const add = (k, w, dx) => {
      sum[k] = (sum[k] || 0) + w;
      side[k] = (side[k] || 0) + w * dx;
    };
    for (const t of st.list) {
      const ox = t.x - cam.target.x,
        oz = t.z - cam.target.z,
        d = Math.hypot(ox, oz);
      if (d >= R || t.flooded) continue;
      const w = (1 - d / R) * (1 - d / R),
        dx = (ox * rx + oz * rz) / R;
      if (t.b && SRC.sites[t.b.type]) add(SRC.sites[t.b.type], w, dx);
      else if (SRC.ground[t.terrain] && !(t.poll > 0.5)) add(SRC.ground[t.terrain], w, dx);
      if (t.terrain === 'sea') continue;
      if (t.river) add('river', w, dx);
      if (t.feat === 'herd' && t.stock > 0) add('herd', w, dx);
      if (S.nbrs(st, t).some(n => !n || n.terrain === 'sea' || n.flooded)) add('surf', w, dx);
    }
    const out = {};
    for (const k in sum) out[k] = [Math.min(1, sum[k] / Sound.NEAR[k].full) * close, Math.max(-1, Math.min(1, side[k] / sum[k]))];
    return out;
  }
  function snd(name, soft) {
    if (started) Sound.play(name, soft);
  }
  // Music begins on the title screen, a quiet Garden while the island is chosen. A browser plays nothing until the
  // player has touched the page, so it waits for the first touch or key.
  const music = () => Sound.startMusic();
  addEventListener('pointerdown', music);
  addEventListener('keydown', music);
  // The menu's sound row: on or off, and a slider for each bus. Moving a slider plays a tick on the bus it moves, so the
  // level can be heard while it is set.
  const SND_NAMES = { fx: 'Effects and UI', music: 'Music', amb: 'Ambience' };
  $('sndLevels').innerHTML =
    Sound.BUSES.map(
      b =>
        `<div class="sndRow"><span>${SND_NAMES[b]}</span><span class="sndCtl"><button class="busMute" data-mute="${b}" aria-label="Mute ${SND_NAMES[b]}"></button><input type="range" min="0" max="100" step="5" data-bus="${b}" aria-label="${SND_NAMES[b]} volume"></span></div>`,
    ).join('') +
    `<div class="sndRow"><span>Vibe</span><button id="vibeBtn" title="Which music plays. The world: it follows the warming, from Garden to Drift to Storm. Or keep one, to compare."></button></div>`;
  // the vibe: one music sketch or another, for playtests to compare (#80)
  const syncVibe = () => ($('vibeBtn').textContent = Sound.vibeName());
  $('vibeBtn').onclick = () => {
    const V = Sound.VIBES;
    Sound.setVibe(V[(V.indexOf(Sound.vibe()) + 1) % V.length]);
    syncVibe();
  };
  syncVibe();
  for (const r of $('sndLevels').querySelectorAll('input')) {
    r.value = Math.round(Sound.level(r.dataset.bus) * 100);
    r.oninput = () => Sound.setLevel(r.dataset.bus, r.value / 100);
    r.onchange = () => r.dataset.bus === 'fx' && snd('tick');
  }
  // each bus has its own mute beside its slider; it keeps the slider where it was, and is kept between visits
  const syncBus = b => {
    const m = $('sndLevels').querySelector(`[data-mute="${b}"]`),
      on = Sound.busOff(b);
    m.textContent = on ? '🔇' : '🔊';
    m.title = on ? `${SND_NAMES[b]} muted: click to hear it` : `Mute ${SND_NAMES[b].toLowerCase()}`;
    m.setAttribute('aria-pressed', on);
    m.closest('.sndRow').classList.toggle('busOff', on);
  };
  for (const m of $('sndLevels').querySelectorAll('[data-mute]')) {
    m.onclick = () => {
      const b = m.dataset.mute;
      Sound.setBusOff(b, !Sound.busOff(b));
      syncBus(b);
      if (b === 'fx' && !Sound.busOff(b)) snd('tick');
    };
    syncBus(m.dataset.mute);
  }
  function syncMute() {
    $('muteBtn').textContent = Sound.muted() ? 'Sound off' : 'Sound on';
    $('sndLevels').classList.toggle('off', Sound.muted());
  }
  $('muteBtn').onclick = () => {
    Sound.setMuted(!Sound.muted());
    syncMute();
    snd('tick');
  };
  syncMute();

  // ---- smoke and steam ----
  // What rises from a building says what it is doing. A chimney at work gives grey smoke; a cooling tower or a vent
  // gives white steam; a building on fouled ground gives black. A building that is not working gives nothing.
  // Every puff in the world of one kind is drawn together, as one mesh: a building only says where its smoke starts.
  const PLUME = {
    puffs: 7, // to a plume
    most: 90, // plumes of one kind at once
    life: 3.2, // seconds a puff lasts
    rise: 1.25,
    drift: 0.42, // how far the wind carries it by the time it is gone
    kinds: { smoke: [0x6a655f, 0.6], steam: [0xf4f6f6, 0.72], soot: [0x2a2624, 0.62], cloud: [0x3f454d, 0.88] },
    steam: ['reactor', 'cryo', 'treat', 'capture'], // the buildings that breathe steam
    foul: 0.5, // ground fouled past this makes a chimney smoke black
  };
  const plumes = {};
  function plumeMesh(kind) {
    if (plumes[kind] && plumes[kind].parent === world) return plumes[kind];
    const [color, opacity] = PLUME.kinds[kind],
      m = new THREE.InstancedMesh(
        GEO.puff,
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }),
        PLUME.most * PLUME.puffs,
      );
    m.frustumCulled = false; // its puffs are all over the island
    m.castShadow = false;
    m.renderOrder = 5;
    m.count = 0;
    world.add(m);
    return (plumes[kind] = m);
  }
  // The effect pools are sized for a disaster. Only send the live prefix to
  // WebGL, and skip empty pools entirely until another event needs them.
  function syncEffect(mesh, count) {
    mesh.count = count;
    mesh.visible = count > 0;
    if (!count) return;
    const { instanceMatrix, instanceColor } = mesh;
    instanceMatrix.updateRange.count = count * instanceMatrix.itemSize;
    instanceMatrix.needsUpdate = true;
    if (instanceColor) {
      instanceColor.updateRange.count = count * instanceColor.itemSize;
      instanceColor.needsUpdate = true;
    }
  }

  // One bed of folded ribbons shared by all planted tiles. Position.y is
  // relief in world units. aFrond.x carries a point from root (0) to float
  // (1). Each plant unfurls about its root (aFrond.zw). A growing
  // bed updates just one scalar per simulation tick in this same draw.
  const kelpUniforms = { surface: { value: 0 }, health: { value: 1 }, browning: { value: false }, clock: { value: 0 } },
    kelpPose = new THREE.Matrix4();
  let kelpMesh;
  function makeKelp() {
    const vertices = [],
      colors = [],
      frond = [],
      indices = [];
    const tint = new THREE.Color();
    let sparse;
    // Join five rows of three points across a ribbon (edge, rib, edge).
    // The fold keeps an edge-on plant visible as the camera turns.
    function ribbon(row) {
      let p = vertices.length / 3;
      for (let j = 0; j <= 4; j++) {
        row(j / 4, j);
        if (j) for (let k = p; k < p + 2; k++) indices.push(k - 3, k, k - 2, k - 2, k, k + 1);
        p += 3;
      }
    }
    // Start with two surviving plants at opposite ends of the patch.
    const plants = [
      [-0.32, -0.21, 0.38],
      [0.26, 0.24, 0.81],
      [-0.14, 0.27, 0.63],
      [0.21, -0.34, 0.38],
      [-0.44, 0.12, 0.62],
      [-0.04, -0.045, 0.29],
      [0.39, -0.08, 0.71],
    ];
    plants.forEach(([x, z, a], i) => {
      const vertex = (px, py, pz, height, color, light) => {
        vertices.push(px, py, pz);
        colors.push(...tint.setHex(color).multiplyScalar(light).toArray());
        frond.push(height, i, root, z);
      };
      // A curved stem rises to a small air bladder. The broad blades
      // spread from that joint, folding lengthwise along a lighter rib.
      const stem = u => x + (1 - u) * (0.12 * Math.sin(i + u * 5) - 0.13),
        root = stem(0);
      ribbon(u => {
        for (const side of [-1, 0, 1])
          vertex(stem(u) + (side ? -0.016 : 0.026), -0.012 + 0.045 * u, z + side * 0.027, u, 0x396733, side ? 0.82 : 1.17);
      });
      // Two submerged blades curve up the stem. Their tips follow the
      // same fraction of the water column as the stem in deep water.
      for (const side of [-1, 1]) {
        const u = side < 0 ? 0.25 : 0.5,
          base = stem(u) + 0.026,
          p = vertices.length / 3;
        vertex(base, -0.012 + 0.045 * u, z, u, 0x26693f, 0.8);
        vertex(base + 0.13, 0.004, z + side * 0.066, u + 0.18, 0x53903c, 1);
        vertex(base + 0.097, 0.014, z + side * 0.162, u + 0.09, 0x378043, 0.8);
        vertex(base + 0.21, 0.012, z + side * 0.118, u + 0.24, 0x7ca448, 1);
        vertex(base + 0.245, 0.003, z + side * 0.214, u + 0.28, 0x77ad48, 1);
        indices.push(p, p + 1, p + 2, p + 2, p + 1, p + 3, p + 2, p + 3, p + 4);
      }
      const blade = (angle, len, width, rise, color) => {
        const c = Math.cos(angle),
          s = Math.sin(angle);
        ribbon((u, j) => {
          const curl = Math.sin(u * Math.PI),
            twist = Math.sin(i + angle + 7 * u);
          for (const side of [-1, 0, 1]) {
            const cross = width * (0.5 * curl * twist + side * [0.24, 0.89, 1, 0.8, 0.08][j]),
              h = 0.029 + curl * (rise + 0.022 * (side * twist - Math.abs(side)) + 0.022 * twist) - 0.027 * u;
            vertex(x + c * len * u - s * cross, h, z + s * len * u + c * cross, 1, color, (side ? 0.85 : 1.14) * (0.72 + u * 0.39));
          }
        });
      };
      blade(a, 0.38 + 0.044 * (i % 3), 0.082, 0.058, i % 2 ? 0x81bc42 : 0x52a549);
      blade(a + 1.12, 0.3, 0.073, 0.067, 0x408039);
      blade(a + 3.84, 0.275, 0.069, 0.016, 0x326634);
      const p = vertices.length / 3;
      vertex(x, 0.091, z, 1, 0xd7d965, 1);
      for (let j = 0; j < 5; j++) {
        const theta = (2 * Math.PI * j) / 5;
        vertex(x + 0.047 * Math.cos(theta), 0.014, z + 0.047 * Math.sin(theta), 1, 0x8eaa42, 1);
        indices.push(p, p + 1 + ((j + 1) % 5), p + 1 + j);
      }
      if (i === 1) sparse = indices.length;
    });
    const geometry = new THREE.BufferGeometry();
    geometry.setIndex(indices);
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setAttribute('aFrond', new THREE.Float32BufferAttribute(frond, 4));
    geometry.setAttribute(
      'aGrowth',
      new THREE.InstancedBufferAttribute(new Float32Array(st.list.length), 1).setUsage(THREE.DynamicDrawUsage),
    );
    geometry.computeVertexNormals();
    const paint = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true });
    paint.onBeforeCompile = shader => {
      shader.uniforms.uSurface = kelpUniforms.surface;
      shader.uniforms.uHealth = kelpUniforms.health;
      shader.uniforms.uBrowning = kelpUniforms.browning;
      shader.uniforms.uClock = kelpUniforms.clock;
      shader.vertexShader =
        'attribute vec4 aFrond; attribute float aGrowth; uniform float uSurface, uHealth, uClock; uniform bool uBrowning;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          // Four short crowns survive the cut. The others join one at
          // a time as the older blades open and reach the surface.
          float start = max(0.0, (aFrond.y - 3.0) * 0.16);
          float growth = max(0.0, (aGrowth - start) / (1.0 - start));
          float spread = min(1.0, 1.64 * sqrt(growth) - 0.64 * growth);
          float along = aFrond.x * growth;
          vec3 bed = instanceMatrix[3].xyz;
          float phase = dot(bed.xz,vec2(1.17,0.72)) + aFrond.y * 0.552;
          float tide = sin(1.3 * uClock + phase - along * 0.86 - position.x * 2.8);
          transformed.xz = mix(aFrond.zw, position.xz, spread);
          transformed.xz += along * vec2(0.064 * tide, 0.036 * sin(0.86 * uClock + phase));
          transformed.y = spread * position.y + along * (uSurface - bed.y + tide * 0.019);
          // Pale spring tips keep the folded blades legible below water.
          float bud = (1.0 - growth) * aFrond.x;
          vColor += vec3(0.62,0.72,0.07) * bud * smoothstep(0.30,0.62,color.g);
          float brown = uBrowning ? mix(0.69,1.0,clamp(2.0-4.0*uHealth,0.0,1.0)) : 0.0;
          vColor = mix(vColor, vec3(0.85,0.48,0.23) * (0.09 + 0.81 * color.g), brown);`,
        );
    };
    const mesh = new THREE.InstancedMesh(geometry, paint, st.list.length);
    mesh.name = 'kelp';
    mesh.userData.sparse = sparse;
    mesh.userData.baked = true; // buildWorld retires the geometry, material and instance buffer together.
    world.add(mesh);
    return mesh;
  }
  // Pack in tile order. Planting, loss and raising the bed can move a slot.
  // The swell and changes to health never require an instance upload.
  function kelpAt(t, i, growth) {
    const mesh = (kelpMesh ??= makeKelp()),
      a = mesh.instanceMatrix.array,
      k = i * 16,
      bed = topY(t),
      attr = mesh.geometry.attributes.aGrowth;
    if (attr.array[i] !== Math.fround(growth)) {
      attr.array[i] = growth;
      attr.updateRange.count = i + 1;
      attr.needsUpdate = true;
    }
    if (a[k + 15] && a[k + 12] === Math.fround(t.x) && a[k + 13] === Math.fround(bed) && a[k + 14] === Math.fround(t.z)) return;
    mesh.setMatrixAt(i, kelpPose.makeRotationY(hash(t, 118) * Math.PI * 2).setPosition(t.x, bed, t.z));
    mesh.instanceMatrix.updateRange.count = k + 16;
    mesh.instanceMatrix.needsUpdate = true;
  }
  function finishKelp(count, wy, waves) {
    if (!kelpMesh) return;
    kelpMesh.count = count;
    kelpMesh.visible = count > 0;
    if (!count) return;
    const health = S.kelpHealth(st);
    kelpUniforms.surface.value = wy;
    kelpUniforms.clock.value = eventMotion.matches ? 0 : waves;
    kelpUniforms.health.value = health;
    // Compare before uploading. A value just under 0.5 rounds up in a float uniform.
    kelpUniforms.browning.value = health < 0.5;
    kelpMesh.geometry.setDrawRange(0, health < 0.25 ? kelpMesh.userData.sparse : kelpMesh.geometry.index.count);
  }

  // One batch for floating seeds, cut blades and fragments sinking through
  // the silt. Only the current effect per tile survives an overlapping loss.
  const kelpDrifts = new Map(),
    kelpChip = new THREE.Object3D(),
    kelpTint = new THREE.Color();
  let kelpChips, kelpDriftTime;
  function loosenKelp(e) {
    if (eventMotion.matches) return;
    const spread = e.type === 'kelpSpread',
      cut = e.type === 'kelpCut';
    kelpDriftTime = null;
    kelpDrifts.set(e.tile, { born: time, from: e.from, cut, dredge: e.dredge, life: spread ? 1.85 : cut ? 1.12 : 1.46 });
  }
  function driftKelp(wy) {
    if (!kelpDrifts.size && !kelpChips?.visible) return;
    if (eventMotion.matches) kelpDrifts.clear();
    else if (time === kelpDriftTime) return;
    kelpDriftTime = time;
    if (!kelpChips) {
      kelpChips = new THREE.InstancedMesh(GEO.puff, new THREE.MeshStandardMaterial({ flatShading: true }), 24 * 7);
      kelpChips.name = 'drifting kelp';
      // The first seeding frame has no visible flecks. Allocate instance
      // colours at full capacity before syncEffect reduces the live count.
      kelpChips.setColorAt(0, kelpTint);
      kelpChips.instanceColor.setUsage(THREE.DynamicDrawUsage);
      kelpChips.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      world.add(kelpChips);
    }
    let count = 0;
    for (const [t, drift] of kelpDrifts) {
      const { born, life, from, cut, dredge } = drift,
        age = (time - born) / life,
        alive = cut || !!from;
      if (age >= 1 || t.terrain !== 'sea' || !!t.kelp !== alive) {
        kelpDrifts.delete(t);
        continue;
      }
      if (count + 7 > kelpChips.instanceMatrix.count) continue;
      const depth = Math.max(0, wy - topY(t));
      for (let j = 0; j < 7; j++) {
        const u = Math.min(1, Math.max(0, age * 1.24 - j * 0.04)),
          arc = u * (1 - u) * 4,
          angle = j * 2.4 + t.i,
          r = from ? 0.24 * arc : 0.17 + 0.08 * (j % 3) + u * (cut ? 0.35 : 0.19),
          x = from ? from.x + (t.x - from.x) * u : t.x,
          z = from ? from.z + (t.z - from.z) * u : t.z,
          y = from ? 0.06 * arc - depth * u ** 6 : cut ? (0.19 + 0.1 * (j % 3)) * arc : 0.045 - depth * u * u,
          w = from ? 0.063 * arc : 0.082 * (1 - u * u),
          silt = dredge && j % 2;
        if (w <= 0) continue;
        kelpChip.position.set(x + r * Math.cos(angle), wy + y, z + r * Math.sin(angle));
        kelpChip.rotation.set(angle + u * 3, angle + u * 4, arc * 0.8);
        kelpChip.scale.set(w * (silt ? 1.36 : 2.2), w * (silt ? 0.84 : 0.33), w * 0.74);
        kelpChip.updateMatrix();
        kelpTint.setHex(alive ? (j % 2 ? 0xd7ed78 : 0x77c043) : silt ? 0xa66b42 : 0xb58232);
        kelpChips.setColorAt(count, kelpTint);
        kelpChips.setMatrixAt(count++, kelpChip.matrix);
      }
    }
    syncEffect(kelpChips, count);
  }

  // ---- oil on the water ----
  // A slick is black patches of no fixed shape lying on the sea, bigger and more of them the more oil there is, with a
  // thin sheen of colour moving over them. They turn and drift slowly, and where two tiles beside each other both
  // carry oil a patch lies across the edge between them, so a spill reads as one stain and not as tiles. All the
  // patches are one mesh, and all the sheen another.
  const SLICK = { show: 0.06, patches: 4, most: 60, oil: [0x0d0b0f, 0.78], sheen: [0x8a6fc0, 0.2] };
  let slickMesh = null;
  const slickShape = () => blob({ q: 3, r: 7 }, 1, 1); // one wandering outline, turned and sized differently each time
  function animSlick(time, wy) {
    const oiled = st.list.filter(t => (t.slick || 0) > SLICK.show && (t.flooded || t.terrain === 'sea'));
    if (!oiled.length && !slickMesh) return;
    if (!slickMesh || slickMesh.oil.parent !== world) {
      const make = ([color, opacity], order) => {
        const m = new THREE.InstancedMesh(
          slickShape(),
          new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false }),
          SLICK.most * (SLICK.patches + 6),
        );
        m.frustumCulled = false;
        m.castShadow = false;
        m.renderOrder = order;
        world.add(m);
        return m;
      };
      slickMesh = { oil: make(SLICK.oil, 3), sheen: make(SLICK.sheen, 4) };
    }
    let n = 0,
      ns = 0;
    const put = (mesh, i, x, z, y, turn, size) => {
      _pm.compose(_pp.set(x, y, z), _pq.setFromEuler(_slickTurn.set(0, turn, 0)), _ps.set(size, 1, size));
      mesh.setMatrixAt(i, _pm);
    };
    for (const t of oiled.slice(0, SLICK.most)) {
      const k = Math.min(1, t.slick),
        y = wy + 0.016;
      for (let i = 0; i < SLICK.patches; i++) {
        const a = hash(t, i + 9) * 6.28 + time * 0.04 * (i % 2 ? 1 : -1),
          r = i ? 0.2 + hash(t, i + 12) * 0.3 : 0,
          size = (0.22 + 0.5 * k) * (0.7 + hash(t, i + 15) * 0.5),
          x = t.x + Math.cos(a) * r,
          z = t.z + Math.sin(a) * r;
        put(slickMesh.oil, n++, x, z, y + i * 0.0015, a * 1.7 + time * 0.05, size);
        if (i < 2)
          put(
            slickMesh.sheen,
            ns++,
            x + Math.sin(time * 0.3 + i) * 0.06,
            z + Math.cos(time * 0.24 + i) * 0.06,
            y + 0.008,
            -a + time * 0.09,
            size * 0.55,
          );
      }
      // a patch across each edge shared with another oiled tile (each pair once)
      for (const o of S.nbrs(st, t))
        if (o && o.i > t.i && (o.slick || 0) > SLICK.show && (o.flooded || o.terrain === 'sea'))
          put(
            slickMesh.oil,
            n++,
            (t.x + o.x) / 2,
            (t.z + o.z) / 2,
            y + 0.007,
            hash(t, o.i % 50) * 6.28 + time * 0.03,
            0.3 + 0.35 * Math.min(k, o.slick),
          );
    }
    _pq.set(0, 0, 0, 1);
    syncEffect(slickMesh.oil, n);
    syncEffect(slickMesh.sheen, ns);
  }
  const _slickTurn = new THREE.Euler();
  // ---- fire ----
  // The first half of each wildfire tile's burn is visible as smoke.
  // It can start mid-decision, outlast the pin, or be loaded mid-burn.
  const FIRE = { each: 13, tones: [0xff6017, 0xff9724, 0xffeb78] },
    controlled = t => t.ctl && !t.escaped,
    fireColor = new THREE.Color(),
    burning = [],
    smouldering = [];
  let fireMesh = null;
  function animFire(time) {
    burning.length = smouldering.length = 0;
    for (const t of st.list) {
      if (t.flooded) continue;
      if (t.burn > 0) burning.push(t);
      else if (t.ash > 0 && t.terrain === 'meadow' && !t.b && ashAge(t) < 0.05) smouldering.push(t);
    }
    if (!burning.length) {
      if (fireMesh) syncEffect(fireMesh, 0);
      return;
    }
    if (eventMotion.matches) time = 0;
    if (!fireMesh || fireMesh.parent !== world) {
      fireMesh = new THREE.InstancedMesh(
        GEO.cone,
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.92, depthWrite: false }),
        FIRE.each * st.list.length,
      );
      fireMesh.setColorAt(0, new THREE.Color(0xffffff));
      fireMesh.frustumCulled = false;
      fireMesh.castShadow = false;
      fireMesh.renderOrder = 4;
      world.add(fireMesh);
    }
    let n = 0;
    for (const t of burning) {
      const low = controlled(t);
      if (!low && t.burn > 6) continue;
      for (let i = 0; i < FIRE.each; i++) {
        const a = i * 2.4 + hash(t, i) * 0.9,
          r = 0.14 + (low ? 0.59 : 0.52) * Math.sqrt((i + 0.5) / FIRE.each),
          lick = 0.5 + 0.5 * Math.sin(time * (7 + (i % 4) * 1.6) + i * 1.7 + t.i),
          core = i % 3 === 2,
          tall = (low ? 0.54 : 1.57) * (core ? 0.72 : 1) * (0.74 + 0.48 * lick),
          wide = (low ? 0.2 : 0.245) * (core ? 0.72 : 1) * (1.1 - 0.25 * lick);
        _pm.compose(
          _pp.set(t.x + Math.cos(a) * r, topY(t) + tall * (core ? 0.76 : 0.5), t.z + Math.sin(a) * r),
          _pq,
          _ps.set(wide, tall, wide),
        );
        fireMesh.setMatrixAt(n, _pm);
        fireMesh.setColorAt(n++, fireColor.setHex(FIRE.tones[i % 3]));
      }
    }
    syncEffect(fireMesh, n);
  }
  // ---- events on the map ----
  function waterDecision(id, t, group) {
    if (id === 'spill') {
      // Reuse the clipped surface and its stream coordinates. A wheel, dam or
      // bank still occludes the film. The colour travels with the existing flow.
      const surface = t.v.fresh.mesh,
        film = new THREE.ShaderMaterial({
          uniforms: { drift: { value: 0 } },
          transparent: true,
          depthWrite: false,
          vertexShader: `
            varying vec2 reach;
            void main() {
              reach = uv;
              gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
            }`,
          fragmentShader: `
            varying vec2 reach;
            uniform float drift;
            void main() {
              float y = reach.y + drift;
              float x = reach.x - .5 + .09*sin(13.*y) + .035*sin(24.*y+reach.x*5.);
              float eddy = cos(11.*y+2.*x) + .42*cos(26.*y-5.*x);
              float film = .34 + .155*eddy - abs(x) - .15*cos(18.*y+x*6.);
              if (film < 0.) discard;
              float fringe = .5 + .5*cos(12.*film+6.*y);
              vec3 hue = mix(vec3(.24,.84,.78),vec3(.98,.46,.71),fringe);
              vec3 oil = mix(vec3(.072,.043,.14),hue,smoothstep(.1,.94,cos(13.*film+3.*x)));
              gl_FragColor = vec4(oil,.96);
            }`,
        }),
        stain = new THREE.Mesh(surface.geometry.clone(), film);
      stain.userData.baked = film.userData.decision = true;
      stain.renderOrder = 2;
      group.add(stain);
      return () => {
        stain.position.y = surface.position.y + 0.006;
        film.uniforms.drift.value = eventMotion.matches ? 0 : surface.material.map?.offset.y || 0;
      };
    }
    if (id !== 'levee') return null;

    // Trace a split across the coping, then down the two faces of the same
    // masonry. The water starts below the cap, leaving its tide gauge clear.
    const face = new THREE.Group(),
      h = S.WALL * H,
      pos = [],
      col = [],
      cut = 0x162034,
      wet = [cut, 0x105272, 0x4cbadd, 0xc3faff, 0x288da2, cut],
      strip = (pts, tones) => {
        const colors = tones.map(tone => new THREE.Color(tone).toArray()),
          steps = tones.length - 1;
        for (let i = 1; i < pts.length; i++)
          for (let j = 0; j < steps; j++)
            for (const [p, q] of [
              [i - 1, j],
              [i, j],
              [i, j + 1],
              [i - 1, j],
              [i, j + 1],
              [i - 1, j + 1],
            ]) {
              const [x, y, z, w] = pts[p];
              pos.push(x + ((2 * q) / steps - 1) * w, y * h, z);
              col.push(...colors[q]);
            }
      };
    face.rotation.y = t.v.wallFace.yaw;
    group.add(face);
    const dx = t.b?.type === 'dock' ? -0.28 : -0.055;
    strip(
      [
        [dx, 1.073, 0.711, 0.04],
        [dx - 0.05, 1.073, 0.802, 0.048],
        [dx, 1.073, 0.889, 0.04],
      ],
      [cut, cut],
    );
    for (const side of [-1, 1]) {
      const z = 0.8 + 0.069 * side,
        lip = 0.8 + 0.089 * side;
      strip(
        [
          [dx, 1.074, lip, 0.04],
          [dx - 0.013, 0.99, lip, 0.04],
          [dx - 0.04, 0.86, z, 0.046],
          [dx + 0.05, 0.66, z, 0.07],
          [dx - 0.04, 0.52, z, 0.045],
          [dx, 0.08, z, 0.016],
        ],
        [cut, cut],
      );
      strip(
        [
          [dx + 0.05, 0.66, z, 0.05],
          [dx + 0.14, 0.72, z, 0.024],
          [dx + 0.195, 0.93, z, 0],
        ],
        [cut, cut],
      );
      strip(
        [
          [dx + 0.04, 0.72, z + side * 0.004, 0.049],
          [dx, 0.59, z + side * 0.01, 0.118],
          [dx - 0.025, 0.37, z + side * 0.012, 0.084],
          [dx - 0.029, 0.22, z + side * 0.014, 0.09],
          [dx - 0.037, 0.024, z + side * 0.035, 0.166],
        ],
        wet,
      );
    }
    const geo = new THREE.BufferGeometry(),
      mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }),
      seam = new THREE.Mesh(geo, mat);
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    seam.userData.baked = mat.userData.decision = true;
    face.add(seam);
    const drops = [-1, 1].map(() => part(face, 'puff', glow(0xd8ffff), 0.032, 0.06, 0.033, dx, 0, 0));
    for (const m of drops) m.castShadow = false;
    return time => {
      for (let i = 0; i < 2; i++) {
        const f = (time * 2.1 + i * 0.5) % 1;
        drops[i].position.set(dx + 0.025 - 0.063 * f, h * (0.64 - 0.56 * f * f), 0.8 + (i ? 1 : -1) * (0.085 + 0.07 * f));
      }
    };
  }

  // Read the live decision after rebuilding scenery. The target can disappear
  // before an answer, and restoring a save need not emit a decision event.
  let decisionView = null;
  function clearDecisionView() {
    if (!decisionView) return;
    const { group } = decisionView;
    world.remove(group);
    disposeBaked(group);
    const owned = new Set();
    group.traverse(m => {
      if (m.isInstancedMesh) m.dispose();
      if (m.material?.userData.decision) owned.add(m.material);
    });
    for (const material of owned) material.dispose();
    decisionView = null;
  }
  /*SITE_EVENTS*/
  /*ARRIVALS*/
  function syncDecisionView(t, time, wy) {
    if (!t) return clearDecisionView();
    const id = st.dilemma.id;
    let anchor,
      site,
      make = waterDecision;
    if (decisionSites[id]?.includes(t.b?.type) && !t.b.wreck && (!t.flooded || id === 'blowout')) {
      site = views.get(t.b.id);
      anchor = site?.g;
      make = siteDecision;
    } else if (id === 'castaways' || id === 'scholars' || id === 'whales') {
      const ns = S.nbrs(st, t);
      const landing = id === 'castaways' || id === 'scholars';
      if (
        landing
          ? !t.flooded && (t.b?.type === 'dock' || ns.some(n => n?.terrain === 'sea'))
          : t.terrain === 'sea' && t.flooded && !S.knownFeat(st, t) && !t.b
      ) {
        // A newly occupied berth or raised shore changes the mooring.
        anchor = [
          t.b?.id,
          t.rail,
          t.levee,
          t.platform,
          t.terrain,
          t.elev,
          S.knownFeat(st, t),
          t.find,
          t.river,
          ...ns.map(n => (n?.flooded ? (n.b || n.platform ? 2 : 1) : 0)),
        ].join();
        make = arrivalDecision;
      }
    } else if (!t.flooded) {
      if (id === 'spill' && t.river) anchor = t.v.fresh;
      if (id === 'levee' && t.levee) anchor = t.v.wallFace;
    }
    if (!anchor) return clearDecisionView();
    if (decisionView?.anchor !== anchor || decisionView.id !== id || decisionView.t !== t) {
      clearDecisionView();
      const group = new THREE.Group();
      group.name = 'island-decision';
      group.userData = { id, ti: t.i };
      group.position.set(t.x, topY(t), t.z);
      world.add(group);
      const animate = make(id, t, group);
      group.traverse(m => {
        m.castShadow = false;
      });
      decisionView = { group, id, t, anchor, animate };
    }
    if (site) {
      const { group } = decisionView;
      group.position.copy(anchor.position);
      group.quaternion.copy(anchor.quaternion);
      group.scale.copy(anchor.scale);
    }
    decisionView.animate?.(eventMotion.matches ? 0 : time, wy);
  }
  const eventMotion = matchMedia('(prefers-reduced-motion: reduce)');
  // Marks: rings on the tiles an event will reach or has to do with. One instanced mesh a colour, rebuilt only when the
  // list or a visible height changes.
  const MARK = { surge: 0x6ec3ff, cyclone: 0xe2664a, bloom: 0xb5533a, course: 0xe8e2cf, dock: 0xffcf86, nudge: 0xffd9a0 };
  const marks = {};
  function setMarks(kind, tiles) {
    // A surge can cover a river bed long before the tile floods permanently.
    // Quantize the moving surface so small ripples need no instance upload.
    const surface = Math.ceil(seaVis * H * 40) / 40,
      height = t => {
        if (kind === 'surge' && S.awash(st, t)) return surgeLevel(surface);
        return kind === 'surge' || t.flooded ? Math.max(topY(t), surface) : topY(t);
      },
      sig = tiles.map(t => t.i + ':' + height(t)).join();
    let m = marks[kind];
    if (m && m.sig === sig && m.mesh.parent === world) return;
    if (!m || m.mesh.parent !== world) {
      const mesh = new THREE.InstancedMesh(
        ringGeo,
        new THREE.MeshBasicMaterial({ color: MARK[kind], transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }),
        96,
      );
      mesh.renderOrder = 4;
      mesh.frustumCulled = false;
      world.add(mesh);
      m = marks[kind] = { mesh };
    }
    m.sig = sig;
    const M = new THREE.Matrix4(),
      q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, Math.PI / 6)),
      k = kind === 'course' ? 0.35 : 1;
    tiles
      .slice(0, 96)
      .forEach((t, i) => m.mesh.setMatrixAt(i, M.compose(new THREE.Vector3(t.x, height(t) + 0.07, t.z), q, new THREE.Vector3(k, k, k))));
    m.mesh.count = Math.min(96, tiles.length);
    m.mesh.instanceMatrix.needsUpdate = true;
  }
  let frontG = null,
    funnel = null,
    darkK = 0;
  const cloudMat = new THREE.MeshLambertMaterial({ color: 0x59626d, transparent: true, opacity: 0.34, depthWrite: false }),
    funnelMat = new THREE.MeshLambertMaterial({ color: 0x4a515a, transparent: true, opacity: 0.8 });
  function animEvents(time, dt) {
    const ev = st.ev || {},
      a = ev.active,
      p = ev.pending && ev.pending.fore ? ev.pending : null, // seen coming only with Climate science
      cur = a || p,
      id = cur ? cur.id : '';
    // a storm: a bank of cloud that comes over the island from one side and goes off the other, and the ground its surge reaches
    const storm = id === 'storm' ? cur : null;
    if (storm && storm.data) {
      if (!frontG || frontG.parent !== world) {
        frontG = new THREE.Group();
        for (let i = 0; i < 16; i++) {
          const m = new THREE.Mesh(GEO.ball, cloudMat);
          m.scale.set(2.6 + (i % 3) * 0.7, 1 + (i % 2) * 0.4, 2.2 + (i % 4) * 0.4);
          m.position.set(((i % 4) - 1.5) * 1.6 + (i % 3) * 0.3, (i % 3) * 0.5, (Math.floor(i / 4) - 1.5) * 6.5 + (i % 2) * 1.4);
          m.castShadow = false;
          frontG.add(m);
        }
        world.add(frontG);
      }
      const R = 13 * WIDE,
        k = a ? 1 - a.t / EVENTS.storm.dur : 0,
        d = -R - 5 + k * (2 * R + 10),
        ang = storm.data.ang;
      frontG.visible = true;
      frontG.position.set(Math.cos(ang) * d, 5.2, Math.sin(ang) * d);
      frontG.rotation.y = -ang;
      // Flood thresholds also depend on levees, pumps and mature marshes.
      // During a forecast keep membership exact. setMarks skips unchanged uploads.
      setMarks('surge', S.surgeTiles(st));
    } else {
      if (frontG) frontG.visible = false;
      setMarks('surge', []);
    }
    // a cyclone: a turning funnel on its line, and the line
    const cy = id === 'cyclone' && cur.data ? cur : null;
    if (cy) {
      if (!funnel || funnel.parent !== world) {
        funnel = new THREE.Group();
        for (let i = 0; i < 6; i++) {
          const m = new THREE.Mesh(GEO.cyl, funnelMat);
          m.scale.set(0.1 + i * 0.09, 0.5, 0.1 + i * 0.09);
          m.position.set(Math.sin(i * 1.3) * 0.05 * i, 0.25 + i * 0.48, Math.cos(i * 1.7) * 0.05 * i);
          m.castShadow = false;
          funnel.add(m);
        }
        world.add(funnel);
      }
      const path = cy.data.path.map(i => st.list[i]),
        f = a ? Math.min(path.length - 1, (1 - a.t / EVENTS.cyclone.dur) * path.length) : -1.5,
        i0 = Math.max(0, Math.floor(f)),
        i1 = Math.min(path.length - 1, i0 + 1),
        u = Math.max(0, f - i0),
        dx = path[1].x - path[0].x,
        dz = path[1].z - path[0].z;
      funnel.visible = true;
      if (f < 0)
        funnel.position.set(path[0].x + dx * f, 0.2, path[0].z + dz * f); // standing off the coast
      else funnel.position.set(path[i0].x + (path[i1].x - path[i0].x) * u, topY(path[i0]), path[i0].z + (path[i1].z - path[i0].z) * u);
      funnel.rotation.y = time * 7;
      setMarks('cyclone', path);
    } else {
      if (funnel) funnel.visible = false;
      setMarks('cyclone', []);
    }
    // Keep the original rings around the source. The broken red bands
    // below reach the full affected sea, including a global tide.
    const bloom = a && a.id === 'redtide' && a.ti >= 0 ? st.list[a.ti] : null;
    drawBloom(a?.id === 'redtide' && (bloom || a.ti < 0), bloom, time);
    // an eclipse: the light goes
    darkK += ((a && a.id === 'eclipse' ? 1 : 0) - darkK) * Math.min(1, dt * 0.8);
    {
      const op = darkK < 0.004 ? '' : (darkK * 0.62).toFixed(2),
        el = $('dark');
      if (el._op !== op) {
        el._op = op;
        el.style.display = op ? 'block' : 'none'; // off the page altogether when there is no eclipse: a full-screen layer is not free
        el.style.opacity = op || '0';
      }
    }
    animShip(time, dt);
    for (const m of stars) {
      if (m.sea) m.mesh.position.y = seaHeight(time);
      if (m.splash) {
        drawSpray(m, (time - m.born) / 0.88);
        continue;
      }
      const k = eventMotion.matches ? 1 : Math.min(1, (time - m.born) / 1.1);
      // With survey, fall from the point that was glowing above the target.
      m.mesh.children.forEach((rock, i) => {
        const u = 1 - k + 0.022 * i;
        rock.position.set(m.seen ? 0 : 7 * u, 0.18 + u * u * (m.seen ? 4.8 : 16), m.seen ? 0 : -5 * u);
      });
      if (k < 1) continue;
      snd('bad');
      decorate(m.t);
      for (const n of S.nbrs(st, m.t)) if (n) decorate(n);
      if (m.sea) {
        m.splash = true;
        m.born = time;
        m.mesh.clear();
        const ring = new THREE.Mesh(SEEP_RING, foamBright);
        m.mesh.add(ring);
        for (let j = 0; j < 16; j++)
          part(m.mesh, j < 5 ? 'cone' : 'puff', glow(j % 2 ? 0xc7f6ff : 0x81d6ef), 1, 1, 1, 0, 0, 0).castShadow = false;
        // Splinters travel with the impact spray. The redraw already
        // retired the actual hull, including its optional fade material.
        if (m.shattered)
          for (let j = 0; j < 6; j++)
            part(m.mesh, 'box', j % 2 ? DIORAMA.pine : DIORAMA.cedar, 0.06, 0.052, 0.24 + j * 0.028, 0, 0, 0).castShadow = false;
        drawSpray(m, 0);
      } else {
        m.hit = true;
        pulse(m.t, 0xffcf86);
        pulse(m.t, 0xff8a4a, 0.15);
        pulse(m.t, 0xffcf86, 0.3);
        world.remove(m.mesh);
      }
    }
    if (stars.length) stars = stars.filter(m => !m.hit);
  }
  const foamBright = sheet(0xddffff, 0.94),
    foamMid = sheet(0xddffff, 0.52),
    foamEnd = sheet(0xddffff, 0.23);
  // A widening foam ring and a burst of spray that falls back to sea level.
  function drawSpray(m, k) {
    if (k >= 1) {
      world.remove(m.mesh);
      m.hit = true;
      return;
    }
    const still = eventMotion.matches;
    m.mesh.children.forEach((drop, i) => {
      if (!i) {
        const r = still ? 0.73 : 0.25 + k * (2 - k);
        drop.scale.set(r, 1, r);
        drop.position.y = 0.047;
        drop.material = k < 0.55 ? foamBright : k < 0.82 ? foamMid : foamEnd;
        drop.renderOrder = 3;
        return;
      }
      const a = i * 2.4,
        u = still ? 0.18 : k * (1 + 0.09 * (i % 4)),
        arc = 4 * u * (1 - u);
      drop.visible = u < 1 && (!still || k < 0.64);
      if (!drop.visible) return;
      if (i <= 5) {
        // Keep the feet of the lifted sheets in the water.
        const h = (i === 1 ? 1.94 : 0.69 + (i % 3) * 0.37) * arc,
          w = (i === 1 ? 0.37 : 0.22) * (1 - u),
          r = i === 1 ? 0 : 0.21 + u * 0.14;
        drop.scale.set(w, h + 0.001, w);
        drop.position.set(Math.sin(a) * r, h * 0.43, Math.cos(a) * r);
        drop.rotation.set(0.3 * Math.cos(a), 0, -0.3 * Math.sin(a));
      } else if (i > 16) {
        const r = 0.16 + 0.77 * u;
        drop.rotation.set(a + 6 * u, 2 * a, 4 * u);
        drop.position.set(Math.sin(a) * r, (0.38 + (i % 4) * 0.17) * arc - 0.14 * u, Math.cos(a) * r);
      } else {
        const r = 0.16 + 0.9 * u,
          w = 0.103 * (1 - u);
        drop.position.set(Math.sin(a) * r, (0.81 + (i % 3) * 0.32) * arc, Math.cos(a) * r);
        drop.scale.set(w, w * 1.68, w);
      }
    });
  }
  let stars = [],
    skyLight = null,
    skyShift = null;
  // One camera-facing glint. State supplies the target even on mid-countdown
  // restore. Only a live nudge needs a short-lived interpolation.
  function showIncoming(fall, wy) {
    if (!fall) {
      if (skyLight) skyLight.visible = false;
      skyShift = null;
      return;
    }
    if (!skyLight) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 96;
      const c = canvas.getContext('2d'),
        halo = c.createRadialGradient(48, 48, 0, 48, 48, 48);
      halo.addColorStop(0, '#ffffff');
      halo.addColorStop(0.13, '#fff9ae');
      halo.addColorStop(0.26, '#ffaf454d');
      halo.addColorStop(1, '#ffad4200');
      c.fillStyle = halo;
      c.fillRect(0, 0, 96, 96);
      c.fillStyle = '#ffffcc';
      for (let i = 0; i < 4; i++) {
        c.beginPath();
        c.moveTo(44, 48);
        c.lineTo(48, i % 2 ? 22 : 7);
        c.lineTo(52, 48);
        c.fill();
        c.translate(48, 48);
        c.rotate(Math.PI / 2);
        c.translate(-48, -48);
      }
      skyLight = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), depthWrite: false }));
      skyLight.renderOrder = 5;
    }
    if (skyLight.parent !== world) world.add(skyLight);
    const t = fall.tile,
      strength = 1 - Math.min(1, fall.left / fall.secs);
    skyLight.visible = true;
    skyLight.scale.setScalar(1.55 + 1.13 * strength);
    skyLight.material.opacity = 0.64 + 0.36 * strength;
    skyLight.position.set(t.x, Math.max(wy, topY(t)) + 5, t.z);
    if (skyShift) {
      const u = eventMotion.matches ? 1 : Math.min(1, (time - skyShift.born) / 0.56);
      skyLight.position.lerp(skyShift.start, 1 - u * u * (3 - 2 * u));
      if (u === 1) skyShift = null;
    }
  }
  function meteorFx(t, sea, shattered) {
    const mesh = new THREE.Group();
    mesh.position.set(t.x, sea ? seaHeight(time) : topY(t), t.z);
    for (let i = 0; i < 9; i++) {
      const r = 0.29 - 0.029 * i;
      part(mesh, 'rock', glow(i < 2 ? 0xfff2b3 : i < 5 ? 0xffae44 : 0xdf5327), r, r, r, 0, 0, 0).castShadow = false;
    }
    world.add(mesh);
    stars.push({ t, mesh, sea, shattered, seen: skyLight?.visible, born: time });
  }
  // The trading ship: a hull and two masts that follow their course over the water. With a dock to call at it puts in
  // abreast of it and lies there while the trade is open; with none it sails by.
  const SHIP_SPEED = 1.5; // tiles a second
  let ship = null; // { g, course:[tiles], at: index it stops at or -1, pos, state: 'in'|'lying'|'out' }
  // One flared hull, with the stem along +Z. The fishing fleet turns it
  // a quarter turn so its existing heel and the direction of the boom agree.
  const hullLine = [
    [-0.34, -0.5],
    [0.34, -0.5],
    [0.48, -0.32],
    [0.5, 0.12],
    [0.37, 0.33],
    [0, 0.56],
    [-0.37, 0.33],
    [-0.5, 0.12],
    [-0.48, -0.32],
  ];
  GEO.keel = turnedStock(hullLine, [
    [-0.5, 0.61],
    [0.11, 0.97],
    [0.5, 1],
  ]);
  GEO.gunwale = turnedStock(hullLine, [
    [-0.5, 1],
    [0.5, 1],
  ]);
  function hull(g, x, y, z, w, h, l, turn, paint) {
    const put = seat(g, x, z, turn);
    put('keel', paint, w, h, l, 0, y, 0);
    put('gunwale', DIORAMA.chalk, w * 1.01, h * 0.13, l * 1.01, 0, y + h * 0.38, 0);
    put('gunwale', DIORAMA.pine, w * 1.04, h * 0.12, l * 1.02, 0, y + h * 0.54, 0);
    put('gunwale', 0xce995b, w * 0.85, h * 0.08, l * 0.9, 0, y + h * 0.62, 0);
  }
  // A billowed square sail in four sewn panels. Both faces read as canvas
  // from the back as well, without a separate double-sided draw.
  GEO.canvasPanel = (() => {
    const points = [];
    const point = (x, y) => [x * (1 - 0.18 * y), y, 0.18 * (1 - 4 * x * x) * (0.5 - y) + 0.14 * (1 - 4 * y * y)];
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 2; j++) {
        const x = i / 4 - 0.5,
          y = j / 2 - 0.5;
        const a = point(x, y),
          b = point(x + 0.25, y),
          c = point(x + 0.25, y + 0.5),
          d = point(x, y + 0.5);
        points.push(a, b, c, a, c, d, c, b, a, d, c, a);
      }
    return stockFaces(points);
  })();
  // A triangular jib bellying out between the mast and the end of the boom.
  GEO.jib = (() => {
    const luff = [0, 0, 0],
      peak = [0, 1, 0],
      clew = [1, 0.036, 0.46],
      belly = [0.31, 0.34, 0.47],
      foot = [0.5, 0.018, 0.36],
      edge = [0.5, 0.518, 0.33];
    const rim = [luff, foot, clew, edge, peak],
      faces = [];
    rim.forEach((a, i) => {
      const b = rim[(i + 1) % rim.length];
      faces.push(a, b, belly, b, a, belly);
    });
    return stockFaces(faces);
  })();
  // Four sails reef together as the brig comes to a stop. Only the cloth changes
  // shape, the yards, rigging and cargo stay in the same draw as the hull.
  const merchantPaint = PAINT.clone();
  merchantPaint.morphTargets = true;
  function shipModel() {
    const g = new THREE.Group(),
      P = DIORAMA,
      canvas = [];
    hull(g, 0, 0.038, 0, 0.36, 0.16, 0.98, 0, P.clay);
    part(g, 'chamfer', P.patina, 0.22, 0.115, 0.19, 0, 0.199, -0.315);
    part(g, 'chamfer', P.slate, 0.255, 0.025, 0.21, 0, 0.266, -0.315);
    for (const x of [-0.075, 0, 0.075]) part(g, 'box', P.ember, 0.045, 0.042, 0.01, x, 0.21, -0.411);
    for (const sign of [-1, 1]) {
      for (const z of [-0.362, -0.28]) part(g, 'box', P.ember, 0.01, 0.042, 0.052, sign * 0.11, 0.21, z);
      for (let k = 0; k < 3; k++) {
        const x = sign * 0.085,
          z = k * 0.128 - 0.103;
        part(g, 'chamfer', k === 1 ? P.signal : P.cedar, 0.095, 0.082, 0.11, x, 0.182, z);
        part(g, 'box', P.pine, 0.097, 0.085, 0.017, x, 0.182, z);
      }
      // Shrouds on the after side of each mast clear the bellying canvas.
      beam(g, P.tar, sign * 0.154, 0.14, -0.212, 0, 0.64, -0.19, 0.008);
      beam(g, P.tar, sign * 0.154, 0.14, -0.106, 0, 0.75, 0.11, 0.009);
      for (const z of [-0.21, 0.054]) {
        part(g, 'box', P.tar, 0.018, 0.089, 0.014, sign * 0.181, 0.119, z);
        part(g, 'cyl', P.sandstone, 0.023, 0.074, 0.023, sign * 0.188, 0.082, z);
      }
    }
    beam(g, P.pine, 0, 0.13, 0.29, 0, 0.23, 0.65, 0.026);
    beam(g, P.linen, 0, 0.23, 0.65, 0, 0.91, 0.11, 0.009);
    for (const [z, h, w] of [
      [0.11, 0.77, 0.45],
      [-0.19, 0.64, 0.35],
    ]) {
      part(g, 'cyl', P.pine, 0.014, h, 0.014, 0, 0.14 + h / 2, z);
      for (const [k, wide] of [
        [0.42, w],
        [0.79, w * 0.74],
      ]) {
        const y = 0.14 + h * k,
          tall = h * (k < 0.5 ? 0.385 : 0.27);
        part(g, 'box', P.pine, wide * 1.06, 0.018, 0.022, 0, y + tall / 2, z + 0.025);
        canvas.push({ wide, tall, y, z: z + 0.025, color: z < 0 && k > 0.5 ? P.clay : P.chalk });
      }
      part(g, 'box', P.signal, 0.014, 0.052, 0.145, 0, h + 0.116, z - 0.07);
    }
    // Append the four identical panels last. Bake preserves their vertex order.
    for (const c of canvas) part(g, 'canvasPanel', c.color, c.wide, c.tall, 0.3, 0, c.y, c.z);
    bake(g, []);
    const mesh = g.children[0],
      furled = mesh.geometry.attributes.position.clone(),
      count = GEO.canvasPanel.attributes.position.count;
    let i = furled.count - canvas.length * count;
    for (const c of canvas) {
      const yard = c.y + c.tall / 2;
      for (let j = 0; j < count; j++, i++)
        furled.setXYZ(i, furled.getX(i) * 0.95, yard + (furled.getY(i) - yard) * 0.16, c.z + (furled.getZ(i) - c.z) * 0.32);
    }
    mesh.geometry.morphAttributes.position = [furled];
    mesh.material = merchantPaint;
    mesh.updateMorphTargets();
    g.scale.setScalar(1.25);
    return g;
  }
  // The course is a set of marks sorted by angle. In the lagoon, consecutive
  // marks can be on opposite sides of a headland. Join them through free water
  // preferring marked tiles and keeping the selected port as the waypoint.
  const merchantWater = t => t && t.flooded && !t.b && !t.platform;
  function merchantPath(course, at, sailing, cut) {
    const marked = new Set(course);
    // If a rig or fishing boat occupies the berth, prefer a neighbouring
    // course mark over unmarked water the same distance away.
    const nearest = t => {
      if (merchantWater(t)) return t;
      let best = t,
        score = Infinity;
      for (const n of st.list) {
        if (!merchantWater(n)) continue;
        const d = S.hexDist(t, n) + (marked.has(n) ? 0 : 0.5);
        if (d < score) {
          best = n;
          score = d;
        }
      }
      return best;
    };
    const leg = (a, b, avoid) => {
      const q = [a],
        cost = new Map([[a, 0]]),
        prev = new Map();
      let end = a;
      while (q.length) {
        q.sort((x, y) => cost.get(y) - cost.get(x));
        const t = q.pop();
        if (S.hexDist(t, b) < S.hexDist(end, b)) end = t;
        if (end === b) break;
        for (const n of S.nbrs(st, t)) {
          if (!merchantWater(n)) continue;
          const price = cost.get(t) + (n === avoid ? 12 : marked.has(n) ? 1 : 3);
          if (price >= (cost.get(n) ?? Infinity)) continue;
          if (!cost.has(n)) q.push(n);
          cost.set(n, price);
          prev.set(n, t);
        }
      }
      const path = [];
      for (let t = end; t; t = prev.get(t)) path.push(t);
      return path;
    };
    // Keep the sailed part of the curve when construction closes a channel.
    // Only the remainder of the interrupted leg and the way out need a new path.
    const port = nearest(course[Math.max(0, at)]),
      tiles = sailing ? sailing.route.slice(0, cut) : leg(port, course[0]),
      join = target => tiles.push(...leg(tiles.at(-1), target, tiles.at(-2)).reverse().slice(1));
    let stop = sailing ? sailing.stop : tiles.length + 1;
    if (sailing && cut <= stop) {
      join(port);
      stop = tiles.length - 1;
    }
    if (!sailing || cut <= sailing.end - 2) join(course.at(-1));
    // Extend both ends out to sea. On a detour, only replace the remaining
    // departure cells, even if construction happens in the last two tiles.
    const extend = steps => {
      for (let k = 0; k < steps; k++) {
        const a = tiles[0],
          b = tiles[1] || { x: 0, z: 0 },
          water = S.nbrs(st, a),
          choices = S.DIRS.map(([dq, dr], i) => {
            const q = a.q + dq,
              r = a.r + dr;
            return water[i] || { q, r, x: Math.sqrt(3) * (q + r / 2), z: 1.5 * r, flooded: true };
          }).filter(merchantWater);
        const score = t => (t.x - a.x) * (a.x - b.x) + (t.z - a.z) * (a.z - b.z);
        tiles.unshift(choices.sort((x, y) => score(y) - score(x))[0] || a);
      }
    };
    if (!sailing) extend(2);
    tiles.reverse();
    extend(sailing ? Math.min(2, sailing.end + 1 - cut) : 2);
    tiles.reverse();
    const points = tiles.map(t => new THREE.Vector3(t.x, 0, t.z));
    return {
      curve: new THREE.CatmullRomCurve3(points, false, 'catmullrom'),
      route: tiles,
      cleared: -1,
      stop,
      end: points.length - 1,
    };
  }
  // Only an edit on the current span needs a narrow clearance test. Use
  // the actual tilted hull and gunwales, excluding the sails and rigging.
  function hullTouches(s, t) {
    const mesh = s.g.children[0],
      vertices = mesh.geometry.attributes.position;
    mesh.updateWorldMatrix(true, false);
    for (let i = 0; i < vertices.count; i++) {
      if (vertices.getY(i) > 0.15) continue;
      bow.fromBufferAttribute(vertices, i).applyMatrix4(mesh.matrixWorld);
      const x = Math.abs(bow.x - t.x),
        z = Math.abs(bow.z - t.z);
      if (x < Math.sqrt(3) / 2 && z + x / Math.sqrt(3) < 1) return true;
    }
    return false;
  }
  function checkChannel(s) {
    // A boat or platform can arrive without a change to the shoreline.
    // Check only the untravelled waypoints and the cell under the keel.
    const end = s.state === 'lying' ? s.stop : s.end;
    let cut = Math.floor(s.distance);
    if (cut === s.cleared) cut++;
    while (cut <= end && merchantWater(s.route[cut])) cut++;
    if (cut > end) return;
    // A tile closing astern must not pull the ship back onto a detour.
    // Only if built under its stern, ease it forward to the first clear pose.
    if (cut < s.distance && merchantWater(s.route[cut + 1])) {
      while (s.distance < cut + 1 && hullTouches(s, s.route[cut])) {
        s.distance = Math.min(cut + 1, s.distance + 1 / 32);
        steerMerchant(s, s.distance);
      }
      s.cleared = cut;
      return;
    }
    if (s.state === 'lying') {
      // Construction under an anchored ship moves it to the same free
      // mooring as a restored call. The sails remain furled.
      Object.assign(s, merchantPath(s.course, s.at));
      s.distance = s.stop;
    } else {
      if (paused && (cut > Math.ceil(s.distance) || !hullTouches(s, s.route[cut]))) return;
      const keep = cut > 0 && merchantWater(s.route[cut - 1]);
      Object.assign(s, merchantPath(s.course, s.at, keep && s, cut));
      if (keep && cut - s.distance >= 2) return;
      // A last-moment obstruction changes the span under the hull or the
      // tangent just ahead of it. Rejoin the detour at its nearest point.
      const lo = keep ? Math.max(0, cut - 2) : 0,
        hi = Math.min(keep ? cut + 3 : s.end, s.state === 'in' && s.at >= 0 ? s.stop : s.end);
      let best = Infinity;
      for (let i = lo * 32; i <= hi * 32; i++) {
        s.curve.getPoint(i / (32 * s.end), bow);
        const delta = bow.distanceToSquared(s.g.position);
        if (delta < best) {
          best = delta;
          s.distance = i / 32;
        }
      }
    }
    s.lastDistance = null;
  }
  // The wake shares a single strip buffer between voyages. The bow curls move
  // with the hull, but the two narrow arms astern follow its track through turns.
  const washRows = [
    // Distance behind the centre, spread, foam width, opacity
    [-0.56, 0.046, 0.006, 0],
    [-0.45, 0.117, 0.064, 0.96],
    [-0.34, 0.181, 0.092, 0.85],
    [-0.19, 0.245, 0.053, 0.65],
    [0.03, 0.32, 0.004, 0],
    [0.22, 0.218, 0.013, 0],
    [0.45, 0.25, 0.047, 0.65],
    [0.56, 0.25, 0.1, 0.88],
    [0.74, 0.302, 0.087, 0.7],
    [0.95, 0.37, 0.08, 0.55],
    [1.14, 0.435, 0.012, 0.19],
    [1.33, 0.49, 0.083, 0.43],
    [1.58, 0.56, 0.026, 0.24],
    [1.86, 0.66, 0.012, 0],
    [0.49, 0.057, 0.09, 0],
    [0.62, 0.085, 0.126, 0.49],
    [0.78, 0.105, 0.108, 0.34],
    [0.95, 0.123, 0.046, 0.17],
    [1.4, 0.14, 0.007, 0],
  ];
  let wakeMesh;
  function merchantWake() {
    if (!wakeMesh) {
      const geom = new THREE.BufferGeometry(),
        colors = [],
        indices = [];
      for (let i = 0; i < washRows.length; i++)
        for (let side = 0; side < 2; side++) {
          const k = 4 * i + 2 * side;
          // Leave the gaps between the bow wave, stern wake and centre froth open.
          if (i && (washRows[i - 1][3] || washRows[i][3])) indices.push(k - 4, k - 3, k, k, k - 3, k + 1);
          colors.push(0.58, 0.93, 0.91, washRows[i][3] * 0.26, 0.9, 1, 0.98, washRows[i][3]);
        }
      geom.setIndex(indices);
      geom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12 * washRows.length), 3).setUsage(THREE.DynamicDrawUsage));
      geom.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4));
      wakeMesh = new THREE.Mesh(
        geom,
        new THREE.MeshBasicMaterial({
          vertexColors: true,
          transparent: true,
          depthWrite: false,
          side: THREE.DoubleSide,
        }),
      );
      wakeMesh.frustumCulled = false;
      wakeMesh.renderOrder = 3;
    }
    wakeMesh.visible = false;
    return wakeMesh;
  }
  const heading = new THREE.Vector3(),
    bow = new THREE.Vector3(),
    stern = new THREE.Vector3();
  function steerMerchant(s, u) {
    const { curve, end, g } = s;
    curve.getPoint(u / end, g.position);
    curve.getPoint(Math.min(1, (u + 0.24) / end), bow);
    curve.getPoint(Math.max(0, (u - 0.24) / end), stern);
    heading.subVectors(bow, stern).normalize();
    g.rotation.y = Math.atan2(heading.x, heading.z);
  }
  function merchantPose(s, u, power) {
    const { curve, end, g, wake } = s;
    steerMerchant(s, u);
    g.children[0].morphTargetInfluences[0] = 1 - power;
    wake.visible = power > 0.01;
    if (!wake.visible) return;
    wake.material.opacity = power;
    // A long hull straddles a corner. Following the channel at each individual
    // foam sample folds the inside arm back over itself. Fit an arc behind the
    // keel to the recent track and keep its radius wider than the spread.
    const pos = wake.geometry.attributes.position,
      { x: hx, z: hz } = heading;
    curve.getPoint(Math.max(0, (u - 1.08) / end), stern);
    stern.sub(g.position);
    const bend = Math.max(-0.88, Math.min(0.88, (stern.x * hz - stern.z * hx) * 1.12));
    for (let i = 0; i < washRows.length; i++) {
      const [d, width, foam] = washRows[i],
        angle = Math.max(0, d - 0.46) * bend,
        sin = Math.sin(angle),
        cos = Math.cos(angle),
        back = angle ? 0.46 + sin / bend : d,
        offset = angle ? (1 - cos) / bend : 0,
        breakUp = 0.32 * Math.sin(14 * d - u * 8);
      for (let j = 0; j < 4; j++) {
        const x = (width + (j % 2 ? 0.5 : -0.5) * foam) * (j < 2 ? 1 : -1) + breakUp * foam,
          right = offset + x * cos,
          aft = back - x * sin;
        pos.setXYZ(i * 4 + j, g.position.x - hx * aft + hz * right, 0, g.position.z - hz * aft - hx * right);
      }
    }
    pos.needsUpdate = true;
  }
  function clearMerchant() {
    disposeBaked(ship.g);
    world.remove(ship.g, ship.wake);
    ship = null;
    setMarks('course', []);
    setMarks('dock', []);
  }
  function shipSail(course, at) {
    if (ship) clearMerchant();
    const tiles = course.map(i => st.list[i]),
      stop = at >= 0 ? course.indexOf(at) : -1;
    ship = {
      g: shipModel(),
      wake: merchantWake(),
      course: tiles,
      at: stop,
      pos: -2,
      state: 'in',
      ...merchantPath(tiles, stop),
      distance: 0,
      power: 1,
    };
    world.add(ship.g, ship.wake);
  }
  function shipLeave() {
    if (ship) ship.state = 'out';
  }
  function animShip(time, dt) {
    const d = st.dilemma && st.dilemma.id === 'traders' && st.dilemma.course ? st.dilemma : null;
    if (ship && ship.g.parent !== world) {
      ship = null;
      delete marks.course;
      delete marks.dock;
    }
    if (!ship && d) {
      shipSail(d.course, d.at);
      ship.distance = ship.stop;
      ship.power = 0;
      ship.state = 'lying';
    }
    if (!ship) return;
    const s = ship;
    if (s.state === 'lying' && !d) shipLeave();
    checkChannel(s);
    if (!paused && s.state !== 'lying') {
      const landing = s.state === 'in' && s.at >= 0;
      // Slow to a stop over the last tile and fill the sails gradually when casting off.
      s.power = landing ? Math.min(1, Math.sqrt(Math.max(0, s.stop - s.distance))) : Math.min(1, s.power + dt);
      s.distance += dt * SHIP_SPEED * s.power;
      if (landing && s.distance >= s.stop) {
        s.distance = s.stop;
        s.power = 0;
        s.state = 'lying';
      }
    }
    if (s.distance > s.end) {
      clearMerchant();
      return;
    }
    if (s.lastDistance !== s.distance) {
      // Preserve the rules' indices even where the ship uses an unmarked channel.
      const index = Math.max(0, s.at);
      s.pos =
        s.stop > 0 && s.distance <= s.stop
          ? -2 + ((index + 2) * s.distance) / s.stop
          : index + ((s.course.length + 1 - index) * (s.distance - s.stop)) / (s.end - s.stop);
      merchantPose(s, s.distance, s.power);
      s.lastDistance = s.distance;
    }
    const wy = seaHeight(time);
    if (s.wake.visible) s.wake.position.y = wy + 0.006;
    s.g.position.y = wy + 0.012 + Math.sin(time * 1.7) * 0.015;
    s.g.rotation.z = Math.sin(time * 1.3) * 0.04;
    // Keep the marker buffers in sync with tide and earthworks without
    // rebuilding signatures every frame while the merchant waits.
    if (d && !s.docks) s.docks = d.docks.map(i => st.list[i]);
    const surface = Math.ceil(seaVis * H * 40);
    if (s.surface !== surface || s.coast !== coastline || s.trade !== d) {
      s.surface = surface;
      s.coast = coastline;
      s.trade = d;
      setMarks('course', s.course);
      setMarks('dock', d ? s.docks : []);
    }
  }
  const seaHeight = t => seaVis * H - 0.015 + (st.fx.calm ? 0 : Math.sin(t * 1.3) * 0.012);
  // The reach in redTideAt is private to the rules. verify-weather checks
  // the rendered membership against it. A missing source has no local pin.
  const BLOOM_REACH = 4;
  let bloomMesh;
  // Colour in world coordinates so bands of algae cross the tile joins.
  // Only the affected hexes run this shader. The existing bloom rings sit above.
  function bloomLayer() {
    const water = new THREE.CircleGeometry(1, 6, Math.PI / 2).rotateX(-Math.PI / 2),
      mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.72, depthWrite: false }),
      mesh = new THREE.InstancedMesh(water, mat, st.list.length);
    mesh.userData.baked = true;
    mesh.userData.drift = { value: 0 };
    mesh.frustumCulled = false;
    mesh.renderOrder = 2.7;
    mat.onBeforeCompile = shader => {
      const vary = 'varying vec2 vBloom;\n';
      shader.uniforms.uDrift = mesh.userData.drift;
      shader.vertexShader =
        vary +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vBloom = position.xz + instanceMatrix[3].xz;');
      shader.fragmentShader =
        vary +
        'uniform float uDrift;\n' +
        shader.fragmentShader.replace(
          '#include <color_fragment>',
          `#include <color_fragment>
         vec2 p = vBloom;
         float bend = sin(1.5 * p.x + 0.8 * p.y + uDrift);
         float lace = sin(6.7 * p.x + 5.1 * p.y + 1.6 * bend) + 0.49 * cos(12.2 * p.x - 8.0 * p.y - uDrift);
         float tidePatch = cos(2.6 * p.x - 1.8 * p.y + 1.3 * bend + uDrift);
         float wave = sin(4.7 * p.y + 1.6 * p.x + 1.4 * bend - uDrift + 0.26 * lace);
         float bloom = wave + 0.56 * tidePatch + 0.42 * lace;
         diffuseColor.rgb = mix(vec3(0.64,0.04,0.16), vec3(0.97,0.35,0.22), smoothstep(0.5,1.8,bloom));
         diffuseColor.a *= 0.09 + 0.91 * smoothstep(0.13,1.05,bloom);`,
        );
    };
    world.add(mesh);
    return mesh;
  }
  function drawBloom(active, mouth, time) {
    if (!active) {
      if (bloomMesh) bloomMesh.visible = false;
      setMarks('bloom', []);
      return;
    }
    if (!bloomMesh || bloomMesh.parent !== world) bloomMesh = bloomLayer();
    const data = bloomMesh.userData;
    if (!bloomMesh.visible || data.mouth !== mouth || data.coast !== coastline) {
      data.mouth = mouth;
      data.coast = coastline;
      data.band = st.list.filter(t => (t.terrain === 'sea' || t.flooded) && (!mouth || S.hexDist(t, mouth) <= BLOOM_REACH));
      data.rings = mouth ? data.band.filter(t => S.hexDist(t, mouth) <= 2) : [];
      data.band.forEach((t, i) => bloomMesh.setMatrixAt(i, _pm.makeTranslation(t.x, 0, t.z)));
      syncEffect(bloomMesh, data.band.length);
    }
    data.drift.value = eventMotion.matches ? 0 : time * 0.23;
    bloomMesh.position.y = seaHeight(time) + 0.017;
    setMarks('bloom', data.rings);
  }

  // ---- storms ----
  // While a storm is on the island (a storm or a cyclone, or any building knocked out by weather) it rains: slanting streaks
  // over the whole board, the light goes down, and now and then lightning throws it up again for an instant. A building
  // the storm has put out of action has its own dark cloud over it.
  const RAIN = { drops: 420, reach: 13, top: 9, fall: 14, flashEvery: 6.5 };
  let rainMesh = null,
    splashMesh = null,
    stormK = 0; // 0 fair, 1 full storm: it comes on and clears over a second or two
  const stormOn = () => !!(st.fx && (st.fx.storm || st.fx.cyclone)) || st.bld.some(b => b.storm > 0);
  // Fine rain leaves expanding rings on standing water. Skip the dry
  // cells and narrower river channels so none of the rings touch turf.
  function rainRings(t) {
    if (!splashMesh || splashMesh.parent !== world) {
      splashMesh = new THREE.InstancedMesh(
        new THREE.RingGeometry(0.91, 1, 14).rotateX(-Math.PI / 2),
        new THREE.MeshBasicMaterial({ color: 0xe2faff, transparent: true, opacity: 0.48, depthWrite: false }),
        st.list.length,
      );
      splashMesh.userData.baked = true;
      splashMesh.frustumCulled = false;
      splashMesh.renderOrder = 3;
      world.add(splashMesh);
    }
    if (splashMesh.visible && splashMesh.userData.at === t && splashMesh.userData.coast === coastline) return;
    splashMesh.userData.at = t;
    splashMesh.userData.coast = coastline;
    let n = 0;
    for (const tile of st.list) {
      const lake = !tile.flooded && tile.terrain === 'lake';
      if (!lake && tile.terrain !== 'sea' && !tile.flooded) continue;
      const phase = t * 0.95 + hash(tile, 274),
        k = phase % 1,
        a = hash(tile, 277) * 6.28 + Math.floor(phase) * 2.4,
        y = lake ? topY(tile) + SHORE.surface + SHORE.swell : seaHeight(t);
      if (k >= 0.81) continue;
      _pm.compose(_pp.set(tile.x + Math.cos(a) * 0.28, y + 0.012, tile.z + Math.sin(a) * 0.28), _pq, _ps.setScalar(0.057 + 0.34 * k));
      splashMesh.setMatrixAt(n++, _pm);
    }
    syncEffect(splashMesh, n);
  }
  function animStorm(time, dt) {
    stormK += ((stormOn() ? 1 : 0) - stormK) * Math.min(1, dt * 1.5);
    const shower = !!st.fx.rains,
      flash = !paused && !eventMotion.matches && stormK > 0.5 && time % RAIN.flashEvery < 0.12 ? 1.6 : 0;
    lightIsland(Math.max(stormK, shower ? 0.36 : 0), flash);
    if (eventMotion.matches) time = 0;
    if (shower) rainRings(time);
    else if (splashMesh) splashMesh.visible = false;
    if (stormK < 0.02 && !shower) {
      if (rainMesh) rainMesh.visible = false;
      return;
    }
    if (!rainMesh || rainMesh.parent !== world) {
      rainMesh = new THREE.InstancedMesh(
        GEO.cone,
        new THREE.MeshBasicMaterial({ color: 0xcfe2ee, transparent: true, opacity: 0.5, depthWrite: false }),
        RAIN.drops,
      );
      rainMesh.frustumCulled = false;
      rainMesh.castShadow = false;
      rainMesh.renderOrder = 6;
      world.add(rainMesh);
    }
    const count = shower ? Math.floor(0.69 * RAIN.drops) : RAIN.drops;
    // A close camera passes through the rain volume. Fade near drops
    // before they can read as solid white rods over the settlement.
    const near = Math.min(1, cam.dist / 42);
    rainMesh.material.opacity = (shower ? 0.59 : 0.55 * stormK) * (0.55 + 0.45 * near);
    if (rainMesh.visible && rainMesh.userData.at === time && rainMesh.count === count) return;
    rainMesh.userData.at = time;
    _pq.setFromEuler(shower ? _rainLean : _stormLean);
    for (let i = 0; i < count; i++) {
      const h1 = Math.sin(i * 127.1) * 43758.5453,
        h2 = Math.sin(i * 311.7) * 43758.5453,
        a = (h1 - Math.floor(h1)) * 6.2832,
        r = Math.sqrt(h2 - Math.floor(h2)) * RAIN.reach,
        y = RAIN.top - ((time * RAIN.fall + i * 0.37) % RAIN.top);
      const lean = shower ? 0.086 : 0.18,
        length = (shower ? 0.23 : 0.32) * (0.65 + 0.7 * (h2 - Math.floor(h2))),
        width = shower ? 0.012 : 0.014;
      _pm.compose(_pp.set(Math.cos(a) * r + (RAIN.top - y) * lean, y, Math.sin(a) * r), _pq, _ps.set(width, length, width));
      rainMesh.setMatrixAt(i, _pm);
    }
    syncEffect(rainMesh, count);
    _pq.set(0, 0, 0, 1);
  }
  const _stormLean = new THREE.Euler(0, 0, -0.18),
    _rainLean = new THREE.Euler(0, 0, -0.086);
  function addSmoke(v, g, x, y, z) {
    v.smokeAt = [x, y, z];
  }
  const _pm = new THREE.Matrix4(),
    _pp = new THREE.Vector3(),
    _pq = new THREE.Quaternion(),
    _ps = new THREE.Vector3();
  // Broken, overlapping lobes in a leaning column. Reserve plume space
  // ahead of chimney smoke, especially where a new fire is spreading.
  function firePlume(t, n, time, ash) {
    const faint = ash || controlled(t),
      heavy = !faint && t.burn > 6,
      kind = faint ? 'smoke' : 'soot',
      mesh = plumeMesh(kind),
      count = faint ? 3 : heavy ? 14 : 9,
      scale = ash ? 1 - ashAge(t) / 0.05 : 1,
      foot = ash ? 0.13 : faint ? 0.28 : 0.56;
    for (let i = 0; i < count && n[kind] < PLUME.most * PLUME.puffs; i++) {
      const k = (time / PLUME.life + i / count + t.i * 0.137) % 1,
        sway = Math.sin(time * 1.3 + i * 2.1 + t.i) * 0.09 * k,
        offset = (i % 2 ? 1 : -1) * (faint ? 0.035 : 0.14),
        size = (0.21 + 0.4 * k) * (heavy ? 1 : faint ? 0.35 * scale : 0.69) * Math.min(1, k / 0.1, (1 - k) / 0.29);
      _pm.compose(
        _pp.set(
          t.x + offset + PLUME.drift * (faint ? 1 : 2.3) * k * k + sway,
          topY(t) + foot + (heavy ? 2.9 : faint ? 1.2 : 2.35) * k,
          t.z - offset + sway,
        ),
        _pq,
        _ps.set(size, size * 1.17, size),
      );
      mesh.setMatrixAt(n[kind]++, _pm);
    }
  }
  // set out every puff of every working building's plume
  function animPlumes(time) {
    const n = { smoke: 0, steam: 0, soot: 0, cloud: 0 };
    for (const t of burning) firePlume(t, n, eventMotion.matches ? 0 : time, false);
    for (const t of smouldering) firePlume(t, n, eventMotion.matches ? 0 : time, true);
    for (const v of views.values()) {
      const b = v.b;
      if (!v.smokeAt || v.dying || b.tile.b !== b || !siteWorking(b)) continue;
      const kind = PLUME.steam.includes(b.type) ? 'steam' : b.tile.poll > PLUME.foul ? 'soot' : 'smoke',
        mesh = plumeMesh(kind);
      if (n[kind] + PLUME.puffs > PLUME.most * PLUME.puffs) continue;
      // where the smoke starts, in the world: the building may be turned and grown
      const g = v.g,
        sc = g.scale.x,
        c = Math.cos(g.rotation.y),
        sn = Math.sin(g.rotation.y),
        [lx, ly, lz] = v.smokeAt,
        x0 = g.position.x + (lx * c + lz * sn) * sc,
        y0 = g.position.y + ly * sc,
        z0 = g.position.z + (-lx * sn + lz * c) * sc,
        big = kind === 'steam' ? 1.5 : 1;
      for (let i = 0; i < PLUME.puffs; i++) {
        const k = (time / PLUME.life + i / PLUME.puffs + b.id * 0.137) % 1,
          sway = Math.sin(time * 1.3 + i * 2.1 + b.id) * 0.05 * k, // it wanders a little as it climbs
          size = (0.05 + 0.17 * k) * big * Math.min(1, k / 0.08) * Math.min(1, (1 - k) / 0.3) * (0.4 + 0.6 * Math.min(1, b.out)); // swells, then thins away
        _pm.compose(_pp.set(x0 + PLUME.drift * k * k + sway, y0 + PLUME.rise * k * big, z0 + sway * 0.6), _pq, _ps.setScalar(size));
        mesh.setMatrixAt(n[kind]++, _pm);
      }
    }
    // a building the storm has put out of action has a dark cloud standing over it
    for (const v of views.values()) {
      if (!(v.b.storm > 0) || v.dying || v.b.gone || v.b.tile.b !== v.b || n.cloud >= (PLUME.most - 1) * PLUME.puffs) continue;
      const mesh = plumeMesh('cloud'),
        g = v.g;
      for (let i = 0; i < PLUME.puffs; i++) {
        const a = i * 0.9 + v.b.id,
          r = i ? 0.26 : 0,
          bob = Math.sin(time * 0.8 + i * 1.7 + v.b.id) * 0.03;
        _pm.compose(
          _pp.set(g.position.x + Math.cos(a) * r, g.position.y + 1.05 + bob + (i % 2) * 0.06, g.position.z + Math.sin(a) * r * 0.7),
          _pq,
          _ps.set(0.26, 0.15, 0.22),
        );
        mesh.setMatrixAt(n.cloud++, _pm);
      }
    }
    for (const kind of Object.keys(n)) {
      const mesh = plumes[kind];
      if (!mesh || mesh.parent !== world) continue;
      syncEffect(mesh, n[kind]);
    }
  }
  const GLASS = new THREE.MeshStandardMaterial({ color: 0xcfeee4, transparent: true, opacity: 0.42, roughness: 0.2, depthWrite: false });
  const COOLING = new THREE.MeshStandardMaterial({ color: 0xe3e7e7, roughness: 0.9, side: THREE.DoubleSide }); // a shell, seen from both sides
  const PYLON = { top: 1.22, arms: [0.84, 1.0, 1.16] }; // a transmission tower: its height, and where its cross-arms are
  // A straight bar between two points: a post, a brace, a rail.
  const _up = new THREE.Vector3(0, 1, 0),
    _dir = new THREE.Vector3();
  function beam(parent, c, x0, y0, z0, x1, y1, z1, thick) {
    _dir.set(x1 - x0, y1 - y0, z1 - z0);
    const len = _dir.length(),
      m = part(parent, 'box', c, thick, len, thick, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    m.quaternion.setFromUnitVectors(_up, _dir.normalize());
    return m;
  }
  // A small house: walls, a pitched roof with eaves, a door, lit windows, and a chimney if it has a hearth.
  // Parts set out about a point and turned with it: what a house, a row or a tower is built from.
  const seat = (g, x, z, yaw) => {
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    return (geo, col, sx, sy, sz, lx, y, lz) => {
      const m = part(g, geo, col, sx, sy, sz, x + lx * c + lz * s, y, z - lx * s + lz * c);
      m.rotation.y = yaw;
      return m;
    };
  };
  /*HABITATS*/
  function cottage(g, x, z, w, l, h, yaw, wall, roof, chimney) {
    const put = seat(g, x, z, yaw);
    put('chamfer', 0x8f8674, w + 0.03, 0.04, l + 0.03, 0, 0.02, 0); // footing
    put('chamfer', wall, w, h, l, 0, 0.04 + h / 2, 0);
    put('chamfer', DIORAMA.pine, w + 0.089, 0.026, l + 0.086, 0, 0.037 + h, 0);
    put('box', DIORAMA.cedar, 0.038, 0.036, l + 0.115, 0, 0.04 + h + w * 0.598, 0);
    put('gable', roof, w + 0.1, w * 0.62, l + 0.1, 0, 0.04 + h, 0);
    put('box', 0x6b4a2e, 0.07, h * 0.62, 0.02, w * 0.18, 0.04 + h * 0.31, l / 2 + 0.005); // door
    put('box', DIORAMA.slate, 0.09, 0.098, 0.015, -w * 0.22, 0.04 + h * 0.58, l / 2);
    put('box', DIORAMA.slate, 0.015, 0.098, 0.1, w / 2, 0.04 + h * 0.58, 0);
    put('box', glow(0xffcf86), 0.07, 0.07, 0.02, -w * 0.22, 0.04 + h * 0.58, l / 2 + 0.005);
    put('box', glow(0xffcf86), 0.02, 0.07, 0.08, w / 2 + 0.005, 0.04 + h * 0.58, 0);
    if (chimney) {
      put('box', 0x9a8f80, 0.07, w * 0.5, 0.07, -w * 0.24, 0.04 + h + w * 0.34, -l * 0.2);
      put('box', 0x6f675c, 0.09, 0.025, 0.09, -w * 0.24, 0.04 + h + w * 0.6, -l * 0.2);
    }
  }
  // A hayloft and sliding doors on the farm, an open byre in the paddock.
  // All parts are local to the site so a rotated or raised plot welds as one.
  function fieldSilo(g, x, z, h) {
    const { chalk, zinc, patina } = DIORAMA;
    part(g, 'drum', chalk, 0.115, h, 0.115, x, 0.012 + h / 2, z);
    for (const y of [0.079, h * 0.63, h - 0.013]) part(g, 'cyl', zinc, 0.119, 0.022, 0.119, x, y, z);
    part(g, 'cone', patina, 0.138, 0.117, 0.138, x, h + 0.06, z);
  }
  // Cut straw with a darker heart at either end of the roll.
  function hayRoll(g, x, y, z, tint) {
    part(g, 'hex', tint, 0.073, 0.113, 0.073, x, y, z).rotation.x = Math.PI / 2;
    part(g, 'box', 0xbe8737, 0.064, 0.057, 0.118, x, y, z).rotation.z = 0.25;
  }
  function fieldCupola(g, x, y, z) {
    const { chalk, slate, patina, signal } = DIORAMA;
    part(g, 'box', chalk, 0.16, 0.18, 0.16, x, y, z);
    for (const dy of [0.038, 0.074]) part(g, 'box', slate, 0.166, 0.019, 0.166, x, y + dy, z);
    part(g, 'cone', patina, 0.155, 0.115, 0.155, x, y + 0.143, z);
    part(g, 'cyl', signal, 0.022, 0.088, 0.022, x, y + 0.214, z);
  }
  function fieldBarn(g, x, z, byre) {
    const put = seat(g, x, z, 0),
      { slate, chalk, tar, linen, cedar } = DIORAMA,
      h = byre ? 0.22 : 0.29;
    put('chamfer', 0x8e7966, 0.374, 0.054, 0.331, 0, 0.041, 0);
    put('chamfer', 0xac412f, 0.35, h, 0.31, 0, 0.052 + h / 2, 0);
    put('gable', 0xb64a32, 0.351, 0.154, 0.312, 0, h + 0.035, 0);
    for (const side of [-1, 1]) {
      put('box', slate, 0.263, 0.032, 0.39, side * 0.1, h + 0.116, 0).rotateZ(-side * 0.665);
      for (const end of [-1, 1]) put('box', linen, 0.024, h, 0.022, side * 0.167, 0.05 + h / 2, end * 0.147);
      put('box', tar, 0.014, 0.068, 0.115, side * 0.175, h * 0.75, 0);
      for (const bar of [-1, 1]) put('box', cedar, 0.018, 0.073, 0.012, side * 0.18, h * 0.75, bar * 0.024);
    }
    put('box', 0x698397, 0.038, 0.028, 0.402, 0, h + 0.205, 0);
    put('box', chalk, 0.357, 0.023, 0.324, 0, h + 0.038, 0);
    put('box', tar, 0.071, 0.06, 0.017, 0, h + 0.095, 0.156);
    put('box', byre ? tar : 0x813428, 0.21, h - 0.014, 0.02, 0, 0.045 + h / 2, 0.157);
    for (const sign of [-1, 1]) {
      put('box', chalk, 0.022, h, 0.025, sign * 0.108, 0.048 + h / 2, 0.163);
      if (!byre) beam(g, chalk, x + sign * 0.09, 0.066, z + 0.173, x - sign * 0.09, h + 0.019, z + 0.173, 0.015);
    }
  }
  /*HARBOR*/
  /*WORKS*/
  const plotTurn = tile => (Math.floor(hash(tile, 7) * 6) * Math.PI) / 3;
  function model(b) {
    const g = new THREE.Group(),
      v = { g, b, born: 0, level: 0 };
    const ty = b.type;
    let turn = plotTurn(b.tile);
    if (ty === 'habitat') {
      HABITATS.homeYard(g, b.tile);
      // Old footings flank the new lane, even after a block becomes a tower.
      if (b.found) {
        for (const s of [-1, 1]) {
          for (let i = 0; i < 3; i++)
            part(g, 'chamfer', OLD_STONE[i], 0.117, 0.107 - i * 0.02, 0.096, s * (0.221 + i * 0.117), 0.05, 0.602 - i * 0.018);
          part(g, 'chamfer', OLD_STONE[1], 0.126, 0.068, 0.101, s * 0.263, 0.125, 0.592);
        }
      }
    } else if (ty === 'farm') {
      // Leave a service yard along the back. Seeded tufts keep their shape after a reload.
      v.blight = blighted(b.tile);
      const { pine, signal } = DIORAMA;
      part(g, 'field', 0xae7847, 1, 0.036, 1, 0, 0.016, 0);
      // Worn strips of lighter earth around the beds. Keep the west bay free for the second silo.
      for (const side of [-1, 1]) {
        part(g, 'box', 0xca9459, 0.037, 0.008, 0.229, side * 0.641, 0.032, 0.103).rotation.y = -side * 0.24;
        part(g, 'box', 0xc58d57, 0.298, 0.009, 0.034, side * 0.157, 0.033, 0.608).rotation.y = side * 0.019;
      }
      for (const [x, z] of [
        [-0.553, -0.274],
        [0.504, -0.382],
        [0.464, 0.461],
        [-0.342, 0.597],
      ]) {
        for (const sign of [-1, 1])
          part(g, 'spray', sign < 0 ? 0x668441 : 0x9fad49, 0.038, 0.136, 0.035, x + sign * 0.023, 0.077, z).rotation.z = -sign * 0.45;
      }
      if (b.level === 1) {
        hayRoll(g, -0.447, 0.101, -0.389, 0xf2d06b);
        hayRoll(g, -0.313, 0.101, -0.398, 0xd3ad4a);
      }
      for (let i = 0; i < 5; i++) {
        const z = -0.166 + i * 0.172,
          len = cropRows[i],
          grain = i === 1 || i === 2;
        part(g, 'box', grain ? 0xb78132 : 0x57762f, len, 0.045, 0.132, 0, 0.054, z);
        const count = Math.floor(len / 0.097);
        for (let k = 0; k < count; k++) {
          const x = ((k + 0.5) / count - 0.5) * len;
          if (v.blight && mouldAt(i, x)) continue;
          const r = hash(b.tile, 530 + i * 20 + k),
            h = (grain ? 0.13 : 0.098) * (0.7 + r * 0.56),
            lean = hash(b.tile, 660 + i * 20 + k) - 0.5,
            dz = z + 0.038 * (r - 0.5);
          if (grain) {
            part(g, 'wheat', r > 0.5 ? 0xffcf54 : 0xffdb71, 0.059, h + 0.085, 0.07, x, 0.067, dz).rotation.set(
              0.18 * lean,
              0.5 + lean * 1.2,
              lean * 0.42,
            );
          } else {
            // Paired leaves spread to either side of the drill.
            for (const sign of [-1, 1])
              part(g, 'spray', sign < 0 ? 0x7bac37 : 0xa0c946, 0.057, h, 0.041, x, 0.059 + h / 2, dz + sign * 0.023).rotation.set(
                sign * 0.42,
                lean,
                lean * 0.47,
              );
          }
        }
      }
      fieldBarn(g, 0.251, -0.436, false);
      fieldSilo(g, -0.136, -0.486, 0.457);
      if (b.level >= 2) fieldSilo(g, -0.405, -0.392, 0.61);
      if (b.level >= 3) fieldCupola(g, 0.251, 0.5, -0.436);
      part(g, 'box', pine, 0.022, 0.31, 0.022, -0.5, 0.156, 0.469);
      part(g, 'box', 0xb94b34, 0.183, 0.055, 0.039, -0.5, 0.229, 0.469).rotation.z = 0.12;
      part(g, 'cyl', signal, 0.044, 0.069, 0.044, -0.5, 0.294, 0.469);
      part(g, 'cyl', pine, 0.074, 0.016, 0.074, -0.5, 0.331, 0.469);
      part(g, 'cone', signal, 0.05, 0.056, 0.05, -0.5, 0.36, 0.469);
    } else if (ty === 'pasture') {
      // a paddock: a post-and-rail fence with a gate, a byre, a trough and hay. The herd on the tile is the stock.
      turn = 0;
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + Math.PI / 6,
          m = a + Math.PI / 6;
        part(g, 'box', 0x8a6238, 0.05, 0.22, 0.05, Math.cos(a) * 0.78, 0.11, Math.sin(a) * 0.78);
        if (i === 1) continue; // the gate is here
        for (const y of [0.09, 0.17])
          part(g, 'box', 0xa87440, 0.76, 0.025, 0.025, Math.cos(m) * 0.675, y, Math.sin(m) * 0.675).rotation.y = -m + Math.PI / 2;
      }
      {
        // Swing the two rails inwards around the actual corner post.
        const hinge = -Math.sqrt(3) * 0.39;
        for (const y of [0.07, 0.175]) beam(g, DIORAMA.cedar, hinge, y, 0.39, -0.236, y, 0.502, 0.029);
        beam(g, DIORAMA.linen, hinge, 0.07, 0.39, -0.236, 0.175, 0.502, 0.019);
        part(g, 'box', DIORAMA.pine, 0.029, 0.147, 0.029, -0.236, 0.12, 0.502);
      }
      fieldBarn(g, 0, -0.442, true);
      if (b.level >= 2) fieldCupola(g, 0, 0.43, -0.442);
      if (b.level >= 3) fieldSilo(g, 0.372, -0.373, 0.51);
      // Whitewashed post caps and clumps of ungrazed grass beyond the herd's track.
      for (let i = 0; i < 6; i++) {
        const a = ((i + 0.5) * Math.PI) / 3;
        part(g, 'box', DIORAMA.chalk, 0.054, 0.035, 0.054, Math.cos(a) * 0.78, 0.21, Math.sin(a) * 0.78);
        for (let k = 0; k < 3; k++)
          part(
            g,
            'spray',
            k === 1 ? 0x9aba47 : 0x679244,
            0.035,
            0.103 + 0.019 * k,
            0.036,
            Math.cos(a) * 0.661 + 0.032 * (k - 1),
            0.051,
            Math.sin(a) * 0.661,
          ).rotation.z = -0.39 * (k - 1);
      }
      part(g, 'box', 0x6b4a2e, 0.26, 0.05, 0.1, 0.36, 0.045, 0.1); // trough
      part(g, 'box', 0x49b4c6, 0.22, 0.01, 0.07, 0.36, 0.073, 0.1).castShadow = false;
      for (const x of [0.269, 0.451]) part(g, 'box', DIORAMA.iron, 0.019, 0.062, 0.109, x, 0.044, 0.1);
      hayRoll(g, -0.42, 0.07, -0.317, 0xd3ad4a);
      hayRoll(g, -0.29, 0.07, -0.317, 0xf2d06b);
      hayRoll(g, -0.36, 0.181, -0.317, 0xeec059);
    } else if (ty === 'dock') {
      fishingDock(v);
      turn = v.dock.turn;
    } else if (ty === 'camp') {
      // a foresters' camp: a log cabin with a green roof, felled trunks stacked by it, a chopping block with the axe
      // left in it, and a bed of seedlings for replanting
      cottage(g, -0.26, -0.14, 0.32, 0.3, 0.2, 0, 0x8a6238, 0x4f6b3a, true);
      for (const y of [0.1, 0.16, 0.22]) part(g, 'box', 0x6b4a2e, 0.325, 0.012, 0.305, -0.26, y, -0.14); // the logs of its walls
      for (let i = 0; i < 6; i++)
        part(
          g,
          'cyl',
          i % 2 ? 0xa87440 : 0x9a6a3a,
          0.055,
          0.55,
          0.055,
          0.3,
          0.055 + Math.floor(i / 3) * 0.1,
          0.1 + (i % 3) * 0.11 + Math.floor(i / 3) * 0.055,
        ).rotation.z = Math.PI / 2;
      part(g, 'cyl', 0x7a5a38, 0.06, 0.08, 0.06, -0.06, 0.04, 0.3); // the block
      beam(g, 0x8a6238, -0.06, 0.08, 0.3, 0.04, 0.2, 0.3, 0.014);
      part(g, 'box', 0x8f979b, 0.05, 0.04, 0.012, -0.05, 0.1, 0.3);
      for (const x of [0.152, 0.471]) {
        part(g, 'box', DIORAMA.pine, 0.039, 0.024, 0.409, x, 0.015, 0.231);
        part(g, 'box', DIORAMA.tar, 0.018, 0.018, 0.321, x, 0.208, 0.264);
      }
      part(g, 'box', 0x7a5c3e, 0.3, 0.02, 0.18, 0.245, 0.012, -0.36); // the seed bed
      for (let i = 0; i < 8; i++)
        part(g, 'cone', i % 2 ? 0x5fb35a : 0x6fbf5c, 0.025, 0.07, 0.025, 0.12 + (i % 4) * 0.08, 0.055, -0.41 + Math.floor(i / 4) * 0.1);
    } else if (ty === 'wheel') {
      // The wheel stands in the stream with its rim along the flow, so the water turns it; the mill house is on the bank
      // beside it, on the end of the axle. The stream runs toward the tile this one drains to.
      const to =
        b.tile.down >= 0
          ? st.list[b.tile.down]
          : S.nbrs(st, b.tile).find(n => n && (n.river || n.terrain === 'sea') && n.elev <= b.tile.elev);
      turn = to ? Math.atan2(-(to.z - b.tile.z), to.x - b.tile.x) : 0;
      cottage(g, 0, -0.58, 0.3, 0.28, 0.24, Math.PI, 0xe9dcc0, 0x94482f, true);
      for (let i = 0; i < 2; i++) part(g, 'rock', 0xe9e2d3, 0.05, 0.04, 0.04, 0.22, 0.04, -0.44 - i * 0.07); // sacks at the door
      v.spin = new THREE.Group();
      v.spin.position.set(0, 0.3, 0);
      g.add(v.spin);
      // two rims with spokes between the hub and each, and a paddle between the rims at every spoke
      for (const z of [-0.085, 0.085]) part(v.spin, 'ring', 0x8a6238, 0.3, 0.05, 0.3, 0, 0, z).rotation.x = Math.PI / 2;
      part(v.spin, 'cyl', 0x4a433c, 0.045, 0.24, 0.045, 0, 0, 0).rotation.x = Math.PI / 2;
      for (let i = 0; i < 8; i++) {
        const h = new THREE.Group();
        h.rotation.z = (i * Math.PI) / 4;
        part(h, 'box', 0x6b4a2e, 0.02, 0.3, 0.02, 0, 0.15, -0.085);
        part(h, 'box', 0x6b4a2e, 0.02, 0.3, 0.02, 0, 0.15, 0.085);
        part(h, 'box', 0x9a6a3a, 0.09, 0.025, 0.2, 0, 0.33, 0);
        v.spin.add(h);
      }
      part(g, 'box', 0x55524c, 0.04, 0.04, 0.6, 0, 0.3, -0.26);
    } else if (ty === 'drill') {
      // a deep drill: four legs over a turning string, an engine house, racks of spare pipe and a pit of slurry
      part(g, 'box', 0x77736d, 0.8, 0.12, 0.8, 0, 0.06, 0);
      for (let i = 0; i < 4; i++)
        part(g, 'cyl', 0xd0a23a, 0.022, 0.5, 0.022, -0.3, 0.145 + Math.floor(i / 2) * 0.045, 0.2 + (i % 2) * 0.05).rotation.z = Math.PI / 2; // spare pipe
      part(g, 'cyl', 0x4a4038, 0.12, 0.01, 0.1, -0.26, 0.125, -0.26).castShadow = false; // slurry
      for (const y of [0.4, 0.75])
        for (const [a, b2] of [
          [-1, 1],
          [1, -1],
        ])
          beam(g, 0x6f7a80, a * 0.16 * (1.3 - y), y, -0.16 * (1.3 - y), b2 * 0.16 * (1.1 - y), y + 0.2, -0.16 * (1.1 - y), 0.012);
      for (const [x, z] of [
        [-0.26, -0.26],
        [0.26, -0.26],
        [-0.26, 0.26],
        [0.26, 0.26],
      ]) {
        const l = part(g, 'box', 0x8f979b, 0.05, 1.0, 0.05, x * 0.75, 0.56, z * 0.75);
        l.rotation.z = -x * 0.5;
        l.rotation.x = z * 0.5;
      }
      part(g, 'box', 0x55524c, 0.2, 0.14, 0.2, 0, 1.06, 0);
      v.spin = new THREE.Group();
      v.spin.position.set(0, 0.5, 0);
      g.add(v.spin);
      part(v.spin, 'cyl', 0xd0a23a, 0.06, 0.9, 0.06, 0, 0, 0);
      part(v.spin, 'box', 0xd0a23a, 0.2, 0.05, 0.05, 0, -0.3, 0);
      bake(v.spin, [], true);
      part(g, 'box', 0x3b3632, 0.3, 0.2, 0.24, 0.3, 0.22, -0.28);
      part(g, 'box', glow(0xffe07a), 0.06, 0.06, 0.02, 0.3, 0.26, -0.155);
    } else if (ty === 'mine') {
      shaftWorks(v);
    } else if (ty === 'smelter') {
      furnaceWorks(v);
    } else if (ty === 'factory') {
      electronicsWorks(v);
    } else if (ty === 'kiln') {
      // charcoal burning: two mounds of turf over smouldering wood, the bigger one smoking, cordwood stacked ready
      // and the charcoal raked out in a black heap
      part(g, 'dome', 0x8a5a44, 0.34, 0.38, 0.34, -0.1, 0, -0.05);
      part(g, 'cyl', 0x6f8a4a, 0.4, 0.07, 0.4, -0.1, 0.035, -0.05); // turf banked round its foot
      part(g, 'box', glow(0xff8a3a), 0.11, 0.08, 0.02, -0.1, 0.09, 0.28).castShadow = false;
      part(g, 'dome', 0x7a4e3b, 0.2, 0.22, 0.2, 0.36, 0, -0.3);
      for (let i = 0; i < 6; i++)
        part(
          g,
          'cyl',
          i % 2 ? 0xa87440 : 0x9a6a3a,
          0.04,
          0.34,
          0.04,
          0.45,
          0.04 + Math.floor(i / 3) * 0.075,
          0.1 + (i % 3) * 0.085,
        ).rotation.x = Math.PI / 2; // cordwood
      for (let i = 0; i < 5; i++)
        part(
          g,
          'rock',
          i % 2 ? 0x17161c : 0x2b2a33,
          0.07,
          0.05,
          0.07,
          -0.42 + (i % 3) * 0.08,
          0.04 + (i > 2 ? 0.05 : 0),
          0.34 + (i % 2) * 0.07,
        ); // charcoal
      beam(g, 0x6b4a2e, -0.2, 0.02, 0.5, -0.05, 0.3, 0.42, 0.014); // a rake
      addSmoke(v, g, -0.1, 0.4, -0.05);
    } else if (ty === 'pit') {
      // a coal pit: a round shaft with a headframe over it, a winding house, and coal in black heaps all round
      part(g, 'box', 0x3a3632, 0.78, 0.1, 0.74, 0, 0.05, 0);
      part(g, 'cyl', 0x55524c, 0.13, 0.05, 0.13, 0.2, 0.12, 0.26);
      part(g, 'cyl', 0x0f0d0c, 0.1, 0.052, 0.1, 0.2, 0.121, 0.26).castShadow = false;
      for (const z of [0.16, 0.36]) {
        beam(g, 0x6b4a2e, 0.08, 0.1, z, 0.18, 0.8, 0.26, 0.04);
        beam(g, 0x6b4a2e, 0.32, 0.1, z, 0.22, 0.8, 0.26, 0.04);
      }
      beam(g, 0x6b4a2e, 0.1, 0.45, 0.26, 0.3, 0.45, 0.26, 0.022);
      part(g, 'cyl', 0x2f2b28, 0.09, 0.02, 0.09, 0.2, 0.82, 0.26).rotation.x = Math.PI / 2;
      beam(g, 0x2f2b28, 0.2, 0.78, 0.26, 0.2, 0.14, 0.26, 0.008);
      beam(g, 0x2f2b28, 0.2, 0.82, 0.26, -0.2, 0.3, 0.1, 0.008); // the rope to the winding house
      cottage(g, -0.24, 0.1, 0.24, 0.26, 0.18, Math.PI / 2, 0x8a5a44, 0x3a3531, false);
      for (let i = 0; i < 3; i++)
        part(
          g,
          'cone',
          i % 2 ? 0x25232a : 0x1b1a20,
          0.26 - i * 0.07,
          0.26 - i * 0.07,
          0.26 - i * 0.07,
          -0.26 + i * 0.26,
          0.22 - i * 0.03,
          -0.26 - (i % 2) * 0.06,
        );
      for (let i = 0; i < 4; i++) part(g, 'rock', 0x34333f, 0.045, 0.035, 0.045, -0.3 + i * 0.17, 0.12, -0.02 + (i % 2) * 0.05);
    } else if (ty === 'arc') {
      // an electric furnace: a steel shed with a saw-tooth roof, three carbon rods standing in a crucible that glows
      // blue-white, and a transformer with its insulators at the side
      part(g, 'box', 0x8f979b, 0.84, 0.05, 0.72, 0, 0.025, 0);
      part(g, 'box', 0xb7c0c5, 0.5, 0.3, 0.5, -0.14, 0.2, -0.04);
      for (const x of [-0.265, -0.015]) {
        const r = part(g, 'gable', 0x6f7a80, 0.25, 0.13, 0.52, x, 0.35, -0.04);
        r.scale.x = 0.25;
      }
      part(g, 'box', glow(0x7fe0d8), 0.3, 0.07, 0.02, -0.14, 0.2, 0.215).castShadow = false; // a strip of window
      part(g, 'cyl', 0x55524c, 0.16, 0.16, 0.16, 0.28, 0.13, 0.14); // the crucible
      part(g, 'cyl', glow(0xbdf4ff), 0.13, 0.02, 0.13, 0.28, 0.215, 0.14).castShadow = false;
      for (let i = 0; i < 3; i++)
        part(g, 'cyl', 0x2a2f33, 0.022, 0.36, 0.022, 0.28 + Math.cos(i * 2.09) * 0.06, 0.4, 0.14 + Math.sin(i * 2.09) * 0.06); // the rods
      part(g, 'box', 0x55524c, 0.2, 0.03, 0.2, 0.28, 0.59, 0.14);
      beam(g, 0x55524c, 0.28, 0.6, 0.14, 0.05, 0.42, 0.0, 0.03); // the arm that holds them
      part(g, 'box', 0x6f7a80, 0.18, 0.18, 0.16, 0.26, 0.14, -0.24); // transformer
      for (const x of [0.2, 0.26, 0.32]) {
        part(g, 'cyl', 0xd8dfea, 0.016, 0.1, 0.016, x, 0.28, -0.24);
        part(g, 'puff', glow(0x7fe0d8), 0.014, 0.014, 0.014, x, 0.34, -0.24).castShadow = false;
      }
    } else if (ty === 'plantation' || ty === 'grove') {
      // Trees grown as a crop. A plantation is pines of one age in straight rows on tilled strips, with the last row
      // felled to stumps, the trunks stacked and a tool shed. An engineered grove is taller, a bluer green, each tree
      // staked and watered by a pipe along its row, with an instrument post that glows.
      const big = ty === 'grove',
        rows = [-0.42, -0.14, 0.14, 0.42],
        tones = big ? [0x2f8a6a, 0x3fa580, 0x5fc49a] : [0x24663a, 0x2f7d40, 0x45994a];
      rows.forEach((z, r) => {
        const len = r === 0 || r === 3 ? 0.9 : 1.2;
        part(g, 'box', 0x7a5c3e, len, 0.02, 0.16, 0, 0.012, z).castShadow = false; // the tilled strip
        if (big) part(g, 'box', 0x49b4c6, len, 0.014, 0.014, 0, 0.03, z + 0.07).castShadow = false; // its water
        const n = Math.round(len / 0.27);
        for (let c = 0; c < n; c++) {
          const x = -len / 2 + 0.14 + c * ((len - 0.28) / Math.max(1, n - 1)),
            sz = (big ? 1.25 : 0.95) * (0.94 + ((r * 5 + c * 3) % 4) * 0.04);
          if (!big && r === 3) {
            // the row that has been cut
            part(g, 'cyl', 0x7a5a38, 0.04, 0.05, 0.04, x, 0.035, z);
            part(g, 'cyl', 0xd8b98a, 0.036, 0.006, 0.036, x, 0.063, z);
            continue;
          }
          part(g, 'stem', 0x6b4a2e, 0.028, 0.16 * sz, 0.028, x, 0.08 * sz, z);
          part(g, 'spray', tones[0], 0.15 * sz, 0.2 * sz, 0.15 * sz, x, 0.2 * sz, z);
          part(g, 'spray', tones[1], 0.115 * sz, 0.18 * sz, 0.115 * sz, x, 0.32 * sz, z).rotation.y = 0.5;
          part(g, 'spray', tones[2], 0.075 * sz, 0.17 * sz, 0.075 * sz, x, 0.44 * sz, z).rotation.y = 1;
          if (big) beam(g, 0xd9c7a3, x + 0.07, 0.01, z, x + 0.03, 0.2, z, 0.01); // a stake
        }
      });
      if (big) {
        part(g, 'cyl', 0x6f7a80, 0.012, 0.3, 0.012, 0.62, 0.15, 0.3);
        part(g, 'box', 0xdfe6e4, 0.06, 0.07, 0.05, 0.62, 0.3, 0.3);
        part(g, 'box', glow(0x9fe8c8), 0.035, 0.035, 0.02, 0.62, 0.31, 0.327).castShadow = false;
        part(g, 'cyl', 0x6f8a8f, 0.06, 0.14, 0.06, -0.62, 0.07, -0.3); // the water tank
      } else {
        for (let i = 0; i < 5; i++)
          part(
            g,
            'cyl',
            i % 2 ? 0xa87440 : 0x9a6a3a,
            0.045,
            0.42,
            0.045,
            0.18,
            0.05 + Math.floor(i / 3) * 0.08,
            0.529 + (i % 3) * 0.071 + Math.floor(i / 3) * 0.04,
          ).rotation.z = Math.PI / 2;
        cottage(g, -0.507, 0.296, 0.16, 0.18, 0.12, 0.4, 0x8a6238, 0x4f6b3a, false);
      }
    } else if (ty === 'fusion') {
      // a fusion plant: the ring of the machine itself, bound with magnet coils and glowing from inside, a column
      // through its middle, and the hall that feeds it
      part(g, 'box', 0x8f979b, 0.9, 0.05, 0.8, 0, 0.025, 0);
      part(g, 'ring', 0xdfe6e4, 0.33, 0.3, 0.33, -0.1, 0.24, 0);
      part(g, 'ring', glow(0xbfe8ff), 0.336, 0.09, 0.336, -0.1, 0.24, 0).castShadow = false; // the light at its waist
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4,
          c = part(g, 'box', 0xd98a5f, 0.04, 0.28, 0.24, -0.1 + Math.cos(a) * 0.33, 0.24, Math.sin(a) * 0.33); // copper coils
        c.rotation.y = -a;
      }
      part(g, 'cyl', 0x55524c, 0.1, 0.46, 0.1, -0.1, 0.28, 0);
      part(g, 'cyl', glow(0xbfe8ff), 0.055, 0.02, 0.055, -0.1, 0.52, 0).castShadow = false;
      part(g, 'box', 0xb7c0c5, 0.14, 0.26, 0.5, 0.39, 0.18, 0); // the hall
      part(g, 'box', 0x6f7a80, 0.16, 0.03, 0.52, 0.39, 0.32, 0);
      for (const z of [-0.16, 0, 0.16]) part(g, 'box', glow(0xbfe8ff), 0.02, 0.08, 0.07, 0.315, 0.2, z).castShadow = false;
      for (const z of [-0.12, 0.12]) beam(g, 0xaab0b3, 0.32, 0.3, z, 0.2, 0.3, z * 1.6, 0.03); // the lines that keep it cold
    } else if (ty === 'pub') {
      // an inn: a broad house with a pitched roof and dark timbers, a sign hung over the door, and benches outside
      cottage(g, 0, 0, 0.6, 0.46, 0.28, 0, 0xe9dcc0, 0x6f3f2a, true);
      for (const x of [-0.3, 0, 0.3]) part(g, 'box', 0x4a3524, 0.025, 0.28, 0.012, x, 0.18, 0.236); // timbers
      part(g, 'box', 0x4a3524, 0.62, 0.025, 0.012, 0, 0.3, 0.236);
      beam(g, 0x4a3524, 0.34, 0.34, 0.24, 0.34, 0.34, 0.4, 0.016); // the sign and its bracket
      part(g, 'box', 0xd9a441, 0.02, 0.1, 0.1, 0.34, 0.27, 0.36);
      part(g, 'box', 0x6f3f2a, 0.024, 0.04, 0.04, 0.34, 0.27, 0.36);
      part(g, 'box', 0x8a6238, 0.3, 0.02, 0.1, -0.2, 0.09, 0.42); // a table and two benches
      for (const z of [0.33, 0.51]) part(g, 'box', 0x6b4a2e, 0.3, 0.015, 0.05, -0.2, 0.055, z);
      for (const x of [-0.32, -0.08]) part(g, 'box', 0x6b4a2e, 0.02, 0.08, 0.1, x, 0.04, 0.42);
      const amber = glow(0xffcf86);
      part(g, 'box', amber, 0.03, 0.04, 0.03, -0.2, 0.12, 0.42); // a candle
      // Bake the lamps in service order. Shortages trim just the lit part of the
      // single weld, leaving the unlit lanterns and dormers on the building.
      v.lampTier = S.pubAt;
      v.lampEnds = [0];
      const finishTier = () => v.lampEnds.push(lampEnd(g, amber));
      finishTier();
      for (let i = 0; i < 3; i++)
        part(g, 'cyl', i === 2 ? 0x9a6a3a : 0x8a6238, 0.055, 0.11, 0.055, 0.4 + (i === 2 ? 0.045 : i * 0.1), i === 2 ? 0.165 : 0.055, -0.1); // barrels
      if (b.level >= 2) {
        for (const side of [-1, 1]) {
          const put = seat(g, 0.183 * side, 0.038, (side * Math.PI) / 2);
          put('box', 0xe3c69b, 0.196, 0.156, 0.194, 0, 0.485, 0);
          put('gable', 0x95492f, 0.238, 0.104, 0.248, 0, 0.563, 0);
          put('box', DIORAMA.slate, 0.142, 0.12, 0.015, 0, 0.485, 0.098);
          for (const x of [-0.032, 0.032]) put('box', amber, 0.052, 0.088, 0.018, x, 0.485, 0.102);
        }
        finishTier();
      }
      if (b.level >= 3) {
        for (const x of [-0.42, 0.42]) part(g, 'cyl', 0x4a3524, 0.025, 0.7, 0.025, x, 0.35, 0.36);
        part(g, 'box', 0xc9553a, 0.84, 0.05, 0.02, 0, 0.66, 0.36);
        for (const x of [-0.28, 0, 0.28]) {
          part(g, 'cyl', DIORAMA.cedar, 0.045, 0.025, 0.045, x, 0.626, 0.36);
          part(g, 'cyl', 0xad5839, 0.035, 0.081, 0.035, x, 0.574, 0.36);
          part(g, 'cyl', amber, 0.038, 0.066, 0.038, x, 0.574, 0.36);
        }
        part(g, 'cyl', 0x8a7350, 0.5, 0.03, 0.5, 0.05, 0.015, 0.3);
        finishTier();
      }
    } else if (ty === 'sawmill') {
      // a sawmill: an open shed on posts, a log on the bench under it running into the blade, planks stacked to one
      // side, logs waiting on the other and sawdust underfoot
      part(g, 'cyl', 0xd9c08a, 0.5, 0.012, 0.42, 0, 0.006, 0.05).castShadow = false; // sawdust
      for (const x of [-0.3, 0.3]) for (const z of [-0.22, 0.22]) part(g, 'box', 0x6b4a2e, 0.04, 0.34, 0.04, x, 0.17, z);
      part(g, 'gable', 0x824536, 0.769, 0.18, 0.582, 0, 0.34, 0);
      part(g, 'box', DIORAMA.copper, 0.044, 0.037, 0.61, 0, 0.51, 0);
      for (const side of [-1, 1]) {
        part(g, 'box', DIORAMA.pine, 0.782, 0.029, 0.036, 0, 0.344, side * 0.288);
        for (const dx of [-1, 1]) beam(g, DIORAMA.cedar, dx * 0.3, 0.168, side * 0.22, dx * 0.168, 0.357, side * 0.22, 0.031);
      }
      part(g, 'box', 0x8a6238, 0.5, 0.04, 0.14, 0.02, 0.12, 0.0); // the bench
      part(g, 'cyl', 0xa87440, 0.055, 0.36, 0.055, 0.1, 0.19, 0.0).rotation.z = Math.PI / 2; // the log on it
      for (let i = 0; i < 4; i++) part(g, 'box', i % 2 ? 0xe2c79a : 0xd0a079, 0.4, 0.025, 0.11, 0.08, 0.02 + i * 0.027, 0.42); // planks
      for (let i = 0; i < 3; i++)
        part(g, 'cyl', 0x9a6a3a, 0.05, 0.4, 0.05, -0.05, 0.05 + (i === 2 ? 0.085 : 0), -0.44 + (i === 2 ? 0.05 : i * 0.1)).rotation.z =
          Math.PI / 2; // logs
      v.spin = new THREE.Group();
      v.spin.position.set(-0.14, 0.2, 0.0);
      g.add(v.spin);
      part(v.spin, 'cyl', 0xcfd6d8, 0.13, 0.015, 0.13, 0, 0, 0).rotation.x = Math.PI / 2;
    } else if (ty === 'crane') {
      // a tower crane: a lattice mast on a footing, a cab that turns, a long lattice jib tied back to the head, a
      // short arm behind with the counterweight, and a load on the hook
      part(g, 'box', 0x77736d, 0.4, 0.08, 0.4, -0.2, 0.04, 0);
      const mast = [
        [-0.26, -0.06],
        [-0.14, -0.06],
        [-0.14, 0.06],
        [-0.26, 0.06],
      ];
      mast.forEach(([x, z], i) => {
        beam(g, 0xd0a23c, x, 0.08, z, x, 0.98, z, 0.022);
        const [nx, nz] = mast[(i + 1) % 4];
        for (let k = 0; k < 5; k++) beam(g, 0xb8862e, x, 0.08 + k * 0.18, z, nx, 0.26 + k * 0.18, nz, 0.012);
      });
      part(g, 'box', 0xe9dcc0, 0.16, 0.12, 0.14, -0.2, 1.04, 0); // the cab
      part(g, 'box', glow(0xbfe6f5), 0.02, 0.06, 0.1, -0.115, 1.05, 0).castShadow = false;
      for (const z of [-0.035, 0.035]) beam(g, 0xd0a23c, -0.2, 1.11, z, 0.62, 1.11, z, 0.02); // the jib
      beam(g, 0xd0a23c, -0.2, 1.19, 0, 0.62, 1.13, 0, 0.016);
      for (let k = 0; k < 6; k++)
        beam(g, 0xb8862e, -0.14 + k * 0.13, 1.11, k % 2 ? 0.035 : -0.035, -0.08 + k * 0.13, 1.18 - k * 0.008, 0, 0.01);
      beam(g, 0xd0a23c, -0.2, 1.11, 0, -0.52, 1.11, 0, 0.03); // the arm behind
      part(g, 'box', 0x55524c, 0.14, 0.12, 0.12, -0.5, 1.04, 0);
      beam(g, 0xd0a23c, -0.2, 1.11, 0, -0.2, 1.34, 0, 0.022); // the head, and the ties down to both arms
      beam(g, 0x2f2b28, -0.2, 1.34, 0, 0.4, 1.13, 0, 0.007);
      beam(g, 0x2f2b28, -0.2, 1.34, 0, -0.5, 1.12, 0, 0.007);
      part(g, 'box', 0x8a6238, 0.24, 0.16, 0.2, 0.3, 0.08, 0.3); // what it has set down
      cargoLift(v, 0.42, 0, 1.1, 0.62, false);
    } else if (ty === 'mill') {
      // a windmill: a stone tower that narrows as it rises, a timber gallery round it, a cap, and four sails of
      // cloth on spars that turn while it has a crew
      part(g, 'cyl', 0x9a968c, 0.3, 0.06, 0.3, 0, 0.03, 0);
      part(g, 'cyl', 0xe6dcc6, 0.26, 0.3, 0.26, 0, 0.2, 0);
      part(g, 'cyl', 0x8a6238, 0.31, 0.025, 0.31, 0, 0.36, 0); // the gallery
      for (let i = 0; i < 8; i++) part(g, 'box', 0x8a6238, 0.015, 0.07, 0.015, Math.cos(i * 0.785) * 0.3, 0.41, Math.sin(i * 0.785) * 0.3);
      part(g, 'cyl', 0xdccdb0, 0.21, 0.28, 0.21, 0, 0.5, 0);
      part(g, 'cone', 0x94482f, 0.25, 0.2, 0.25, 0, 0.74, 0);
      part(g, 'box', 0x6b4a2e, 0.1, 0.15, 0.03, 0, 0.13, 0.255);
      part(g, 'box', glow(0xffcf86), 0.06, 0.06, 0.02, 0, 0.5, 0.208).castShadow = false;
      for (let i = 0; i < 3; i++)
        part(
          g,
          'rock',
          i ? 0xe9e2d3 : 0xd9cfba,
          0.055,
          0.045,
          0.045,
          0.34 + (i % 2) * 0.08,
          0.04 + (i === 2 ? 0.06 : 0),
          0.18 + (i === 2 ? 0.02 : i * 0.02),
        ); // sacks of flour
      v.spin = new THREE.Group();
      v.spin.position.set(0, 0.6, 0.25);
      g.add(v.spin);
      part(v.spin, 'cyl', 0x4a433c, 0.035, 0.07, 0.035, 0, 0, -0.01).rotation.x = Math.PI / 2;
      for (let i = 0; i < 4; i++) {
        const h = new THREE.Group();
        h.rotation.z = (i * Math.PI) / 2;
        part(h, 'box', 0x6b4a2e, 0.018, 0.44, 0.018, 0, 0.22, 0); // spar
        part(h, 'box', 0xf2ede2, 0.085, 0.3, 0.008, 0.05, 0.27, 0.004); // cloth, to one side of it
        for (const y of [0.16, 0.27, 0.38]) part(h, 'box', 0x8a6238, 0.09, 0.01, 0.012, 0.05, y, 0);
        v.spin.add(h);
      }
    } else if (ty === 'substation') {
      // a transmission tower: four legs that lean in to a waist, a mast above it, three cross-arms with the wires
      // hung from their ends, and a small switch house at its foot
      const STEEL = 0x8f979b,
        legs = [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ],
        foot = 0.24,
        waist = 0.07,
        Hw = 0.78;
      part(g, 'box', 0x9a968c, 0.62, 0.04, 0.62, 0, 0.02, 0);
      legs.forEach(([lx, lz], i) => {
        beam(g, STEEL, lx * foot, 0.04, lz * foot, lx * waist, Hw, lz * waist, 0.028);
        beam(g, STEEL, lx * waist, Hw, lz * waist, lx * 0.04, PYLON.top, lz * 0.04, 0.022);
        // braces: each face is crossed twice on the way up
        const [nx, nz] = legs[(i + 1) % 4],
          on = (l, f) => [l[0] * (foot + (waist - foot) * f), 0.04 + (Hw - 0.04) * f, l[1] * (foot + (waist - foot) * f)];
        for (const [f0, f1] of [
          [0, 0.45],
          [0.45, 0.8],
        ]) {
          beam(g, 0x7d858a, ...on([lx, lz], f0), ...on([nx, nz], f1), 0.014);
          beam(g, 0x7d858a, ...on([nx, nz], f0), ...on([lx, lz], f1), 0.014);
        }
      });
      PYLON.arms.forEach((y, i) => {
        const w = 0.34 - i * 0.05;
        part(g, 'box', STEEL, w * 2, 0.035, 0.04, 0, y, 0);
        for (const sx of [-1, 1]) {
          beam(g, 0x7d858a, sx * w, y, 0, sx * 0.03, y + 0.1, 0, 0.012);
          part(g, 'cyl', 0x2a2f33, 0.014, 0.07, 0.014, sx * (w - 0.01), y - 0.045, 0); // insulator
        }
      });
      part(g, 'box', 0x55524c, 0.16, 0.14, 0.14, 0.2, 0.11, 0.2);
      part(g, 'gable', 0x3f4448, 0.19, 0.06, 0.17, 0.2, 0.18, 0.2);
      part(g, 'box', glow(0xffe07a), 0.04, 0.04, 0.02, 0.2, 0.12, 0.275);
    } else if (ty === 'greenhouse') {
      // industrial greenhouses: two long houses of glass on low walls, with the crop in rows inside under lamps, and
      // a water tank at the end
      const { patina, enamel, slate, zinc } = DIORAMA;
      part(g, 'chamfer', slate, 0.935, 0.065, 0.84, 0, 0.032, 0);
      for (const x of [-0.442, 0.442]) {
        part(g, 'box', patina, 0.03, 0.05, 0.745, x, 0.081, -0.012);
        part(g, 'box', zinc, 0.028, 0.213, 0.027, x, 0.152, -0.31);
      }
      for (const x of [-0.2, 0.2]) {
        part(g, 'box', 0xd8dcdc, 0.34, 0.07, 0.62, x, 0.075, -0.02);
        for (let i = 0; i < 3; i++) part(g, 'box', i % 2 ? 0x8fc24a : 0x6fae5a, 0.07, 0.05, 0.56, x - 0.1 + i * 0.1, 0.11, -0.02); // the crop
        part(g, 'box', glow(0xffd0e8), 0.02, 0.012, 0.56, x, 0.24, -0.02).castShadow = false; // grow lamps
        const walls = part(g, 'box', GLASS, 0.34, 0.14, 0.62, x, 0.18, -0.02),
          roof = part(g, 'gable', GLASS, 0.34, 0.1, 0.62, x, 0.25, -0.02);
        walls.castShadow = roof.castShadow = false;
        for (let i = 0; i < 5; i++) {
          const z = -0.33 + i * 0.155;
          part(g, 'box', 0xf5f7f7, 0.345, 0.012, 0.014, x, 0.25, z); // glazing bars
          for (const sx of [-1, 1]) part(g, 'box', 0xf5f7f7, 0.012, 0.14, 0.014, x + sx * 0.17, 0.18, z);
          for (const sx of [-1, 1]) beam(g, 0xf5f7f7, x + sx * 0.17, 0.25, z, x, 0.35, z, 0.012);
        }
        part(g, 'box', patina, 0.031, 0.022, 0.67, x, 0.35, -0.02);
        for (const sign of [-1, 1]) {
          part(g, 'box', patina, 0.022, 0.027, 0.663, x + sign * 0.17, 0.25, -0.02);
          part(g, 'box', enamel, 0.033, 0.153, 0.019, x + sign * 0.085, 0.184, 0.298);
          part(g, 'box', slate, 0.121, 0.012, 0.186, x + sign * 0.093, 0.311, -0.092).rotateZ(-sign * 0.21);
        }
        part(g, 'box', patina, 0.17, 0.122, 0.019, x, 0.166, 0.297);
        part(g, 'box', 0x85cbcd, 0.119, 0.063, 0.016, x, 0.179, 0.309);
        part(g, 'box', zinc, 0.185, 0.043, 0.092, x, 0.077, 0.346);
      }
      part(g, 'cyl', 0x6f8a8f, 0.07, 0.2, 0.07, 0, 0.14, 0.32);
      part(g, 'cyl', 0x49b4c6, 0.06, 0.01, 0.06, 0, 0.245, 0.32).castShadow = false;
    } else if (ty === 'tidal') {
      // a tide mill: a timber stage on piles, a paddle wheel under it that the tide turns, a hut on top and a lamp
      for (const x of [-0.26, 0.26]) for (const z of [-0.14, 0.14]) part(g, 'cyl', 0x5d4129, 0.035, 0.6, 0.035, x, 0.14, z);
      for (let i = 0; i < 6; i++) part(g, 'box', i % 2 ? 0xa87440 : 0x9a6a3a, 0.105, 0.03, 0.4, -0.27 + i * 0.108, 0.44, 0);
      for (const x of [-0.26, 0.26]) beam(g, 0x6b4a2e, x, 0.1, -0.14, x, 0.42, 0.14, 0.022);
      const deck = new THREE.Group(); // what stands on the stage
      deck.position.y = 0.42;
      g.add(deck);
      cottage(deck, -0.08, -0.03, 0.26, 0.22, 0.16, 0, 0xd9c7a3, 0x3f6f8a, false);
      for (const y of [0.55, 0.47]) part(g, 'box', 0x6b4a2e, 0.012, 0.012, 0.4, 0.3, y, 0); // a rail along the open side
      part(g, 'cyl', 0x4a433c, 0.01, 0.2, 0.01, 0.24, 0.56, 0.16);
      part(g, 'box', glow(0x9fd8ff), 0.035, 0.04, 0.035, 0.24, 0.67, 0.16).castShadow = false;
      v.spin = new THREE.Group();
      v.spin.position.set(0, 0.2, 0.26);
      g.add(v.spin);
      part(v.spin, 'cyl', 0x8a6238, 0.2, 0.03, 0.2, 0, 0, 0).rotation.x = Math.PI / 2;
      part(v.spin, 'cyl', 0x4a433c, 0.04, 0.12, 0.04, 0, 0, 0).rotation.x = Math.PI / 2;
      for (let i = 0; i < 8; i++) {
        const h = new THREE.Group();
        h.rotation.z = (i * Math.PI) / 4;
        part(h, 'box', 0x6b4a2e, 0.1, 0.04, 0.1, 0, 0.22, 0);
        v.spin.add(h);
      }
    } else if (ty === 'dam') {
      // a dam: a wall of concrete across the stream with buttresses on its face, three sluices with water coming
      // through them, a railed road along the top, and the power house at its foot. The wall lies across the stream
      // and its face, with the sluices and the power house, looks downstream.
      {
        const to =
          b.tile.down >= 0
            ? st.list[b.tile.down]
            : S.nbrs(st, b.tile).find(n => n && (n.river || n.terrain === 'sea') && n.elev <= b.tile.elev);
        turn = to ? Math.atan2(to.x - b.tile.x, to.z - b.tile.z) : 0;
      }
      part(g, 'box', 0xb9b3a6, 0.9, 0.5, 0.2, 0, 0.25, 0);
      for (const x of [-0.39, -0.13, 0.13, 0.39]) {
        part(g, 'box', 0xa8a296, 0.07, 0.2, 0.16, x, 0.1, 0.17); // buttresses: thick at the foot, stepping in
        part(g, 'box', 0xb0aa9e, 0.07, 0.16, 0.09, x, 0.28, 0.14);
        part(g, 'box', 0xb9b3a6, 0.07, 0.1, 0.04, x, 0.41, 0.115);
      }
      for (const x of [-0.26, 0, 0.26]) {
        part(g, 'box', 0x3f4448, 0.12, 0.1, 0.03, x, 0.3, 0.105);
        part(g, 'box', glow(0x9fd8ff), 0.09, 0.26, 0.02, x, 0.13, 0.13).castShadow = false; // the water falling from each
      }
      part(g, 'box', 0x9a948a, 0.94, 0.04, 0.26, 0, 0.52, 0);
      for (const z of [-0.12, 0.12]) part(g, 'box', 0x6f7a80, 0.94, 0.012, 0.012, 0, 0.58, z);
      for (let i = 0; i < 6; i++) for (const z of [-0.12, 0.12]) part(g, 'box', 0x6f7a80, 0.012, 0.05, 0.012, -0.45 + i * 0.18, 0.56, z);
      part(g, 'box', 0x8f979b, 0.14, 0.18, 0.14, 0.38, 0.63, 0); // the gate house
      part(g, 'box', glow(0xffe07a), 0.05, 0.05, 0.02, 0.38, 0.64, 0.075).castShadow = false;
      part(g, 'box', 0xb7c0c5, 0.3, 0.16, 0.16, -0.26, 0.08, 0.34); // the power house
      part(g, 'gable', 0x6f7a80, 0.32, 0.06, 0.18, -0.26, 0.16, 0.34);
      for (let i = 0; i < 3; i++) part(g, 'box', glow(0xffe07a), 0.04, 0.05, 0.02, -0.35 + i * 0.09, 0.09, 0.425).castShadow = false;
    } else if (ty === 'oilplant') {
      // an oil-fired power station: a long turbine hall, two tall stacks banded red and white, a wide fuel tank,
      // and the pipe that feeds it
      part(g, 'box', 0x8f979b, 0.88, 0.04, 0.76, 0, 0.02, 0);
      part(g, 'box', 0x5f5a56, 0.6, 0.32, 0.38, -0.1, 0.2, -0.08);
      part(g, 'box', 0x8f8496, 0.62, 0.05, 0.4, -0.1, 0.385, -0.08);
      for (let i = 0; i < 4; i++) part(g, 'box', glow(0xffe07a), 0.07, 0.1, 0.02, -0.31 + i * 0.14, 0.2, 0.115).castShadow = false; // the hall's windows
      for (const [x, h] of [
        [0.3, 1.0],
        [0.3, 0.8],
      ].map((q, i) => [q[0], q[1], i])) {
        const z = h === 1.0 ? -0.16 : 0.0;
        part(g, 'cyl', 0xd8d2c4, 0.06, h, 0.06, x, 0.04 + h / 2, z);
        for (const f of [0.62, 0.86]) part(g, 'cyl', 0xc9553a, 0.064, h * 0.09, 0.064, x, 0.04 + h * f, z);
      }
      part(g, 'cyl', 0x3f4448, 0.2, 0.2, 0.2, 0.2, 0.14, 0.3); // the tank
      part(g, 'cyl', 0x55524c, 0.21, 0.02, 0.21, 0.2, 0.25, 0.3);
      beam(g, 0x2a2f33, 0.0, 0.1, 0.3, -0.1, 0.1, 0.12, 0.03);
      addSmoke(v, g, 0.3, 1.06, -0.16);
    } else if (ty === 'reactor') {
      // a fission plant: a domed containment, a waisted cooling tower breathing steam, a turbine hall between them
      // and a fence round the lot
      part(g, 'box', 0x8f979b, 0.9, 0.05, 0.8, 0, 0.025, 0);
      part(g, 'cyl', 0xe9edee, 0.22, 0.34, 0.22, -0.2, 0.22, 0.12);
      part(g, 'dome', 0xe9edee, 0.22, 0.2, 0.22, -0.2, 0.39, 0.12);
      part(g, 'cyl', glow(0xb6f06a), 0.224, 0.025, 0.224, -0.2, 0.2, 0.12).castShadow = false;
      // the cooling tower: a tall curved shell standing on a ring of legs, open at the top, with a dark band where
      // the weather has marked it and a lip round the rim
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5;
        beam(
          g,
          0xb9bdbd,
          0.24 + Math.cos(a) * 0.25,
          0.05,
          -0.14 + Math.sin(a) * 0.25,
          0.24 + Math.cos(a + 0.3) * 0.235,
          0.14,
          -0.14 + Math.sin(a + 0.3) * 0.235,
          0.018,
        );
      }
      part(g, 'tower', COOLING, 0.5, 0.72, 0.5, 0.24, 0.13, -0.14);
      part(g, 'cyl', 0xc9cdcd, 0.172, 0.02, 0.172, 0.24, 0.85, -0.14); // the lip
      part(g, 'cyl', 0x2a2f33, 0.15, 0.022, 0.15, 0.24, 0.851, -0.14).castShadow = false; // and the dark inside it
      part(g, 'cyl', 0xa9adad, 0.143, 0.05, 0.143, 0.24, 0.6, -0.14); // a weathered band at the waist
      part(g, 'box', 0xb7c0c5, 0.3, 0.16, 0.2, 0.18, 0.13, 0.26); // turbine hall
      part(g, 'gable', 0x6f7a80, 0.32, 0.07, 0.22, 0.18, 0.21, 0.26);
      for (let i = 0; i < 3; i++) part(g, 'box', glow(0xffe07a), 0.05, 0.05, 0.02, 0.09 + i * 0.09, 0.14, 0.365).castShadow = false;
      beam(g, 0xaab0b3, -0.02, 0.12, 0.14, 0.06, 0.12, 0.22, 0.035);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3 + Math.PI / 6;
        part(g, 'box', 0x55524c, 0.015, 0.1, 0.015, Math.cos(a) * 0.46, 0.1, Math.sin(a) * 0.42); // fence posts
      }
      addSmoke(v, g, 0.24, 0.88, -0.14);
    } else if (ty === 'dredge') {
      turn = 0; // keep the pipe clear of the platform and level pips
      dredgeModel(v);
    } else if (ty === 'umine') {
      // a uranium mine: a concrete shaft house striped in warning yellow, a steel headframe, drums of ore that glow
      // through their lids, a vent, and a fence to keep people off
      part(g, 'chamfer', 0x77736d, 0.74, 0.06, 0.66, 0, 0.03, 0);
      part(g, 'chamfer', 0xb7b3a8, 0.36, 0.22, 0.3, -0.12, 0.17, -0.06);
      part(g, 'box', DIORAMA.tar, 0.4, 0.05, 0.34, -0.12, 0.295, -0.06);
      for (let i = 0; i < 3; i++) part(g, 'box', 0xffcf39, 0.066, 0.062, 0.347, -0.25 + i * 0.13, 0.295, -0.06);
      part(g, 'box', 0x2b2927, 0.12, 0.16, 0.02, -0.12, 0.14, 0.096);
      part(g, 'box', glow(0xb6f06a), 0.06, 0.05, 0.02, -0.24, 0.17, 0.096).castShadow = false;
      for (const z of [0.12, 0.28]) {
        beam(g, 0x6f7a80, 0.14, 0.06, z, 0.22, 0.72, 0.2, 0.03);
        beam(g, 0x6f7a80, 0.32, 0.06, z, 0.24, 0.72, 0.2, 0.03);
      }
      for (const h of [0.27, 0.49]) {
        part(g, 'box', DIORAMA.zinc, 0.146, 0.021, 0.14, 0.23, h, 0.2);
        beam(g, DIORAMA.iron, 0.19, h, 0.16, 0.27, h + 0.2, 0.18, 0.015);
      }
      part(g, 'cyl', 0x2b2927, 0.087, 0.042, 0.087, 0.23, 0.74, 0.2).rotation.x = Math.PI / 2;
      part(g, 'cyl', DIORAMA.signal, 0.051, 0.051, 0.051, 0.23, 0.74, 0.2).rotation.x = Math.PI / 2;
      beam(g, 0x2b2927, 0.23, 0.7, 0.2, 0.23, 0.08, 0.2, 0.007);
      for (let i = 0; i < 3; i++) {
        const x = -0.26 + (i % 2) * 0.1,
          z = 0.24 + (i === 2 ? 0.05 : 0),
          y = i === 2 ? 0.19 : 0.1;
        part(g, 'cyl', 0xe2c23a, 0.045, 0.09, 0.045, x + (i === 2 ? 0.05 : 0), y, z);
        part(g, 'cyl', glow(0xb6f06a), 0.03, 0.006, 0.03, x + (i === 2 ? 0.05 : 0), y + 0.047, z).castShadow = false;
      }
      part(g, 'cyl', 0x9aa0a3, 0.03, 0.3, 0.03, 0.02, 0.4, -0.16);
      for (let i = 0; i < 6; i++)
        part(g, 'box', 0x55524c, 0.012, 0.1, 0.012, Math.cos(i * 1.047 + 0.52) * 0.42, 0.11, Math.sin(i * 1.047 + 0.52) * 0.38);
      // Only a mountain needs the raised footing. The shared platform
      // pass lifts the shaft house once for an offshore mine.
      if (!b.tile.flooded && b.tile.terrain === 'peak') for (const c of g.children) c.position.y += 0.33;
    } else if (ty === 'burner') {
      // a steam engine: a brick engine house, a boiler lying beside it, a flywheel that turns while it runs, and a
      // chimney at the back
      part(g, 'box', 0x77736d, 0.8, 0.04, 0.68, 0, 0.02, 0);
      cottage(g, -0.18, -0.08, 0.36, 0.42, 0.26, 0, 0x9c5a44, 0x4b443f, false);
      part(g, 'box', 0xc9553a, 0.37, 0.03, 0.43, -0.18, 0.2, -0.08); // a red band round it
      part(g, 'cyl', 0x3a3531, 0.1, 0.4, 0.1, 0.2, 0.16, 0.14).rotation.x = Math.PI / 2; // the boiler
      for (const z of [0.0, 0.28]) part(g, 'cyl', 0xd0a23a, 0.103, 0.02, 0.103, 0.2, 0.16, z).rotation.x = Math.PI / 2; // brass bands
      part(g, 'box', glow(0xff8a3a), 0.08, 0.06, 0.02, 0.2, 0.13, 0.345).castShadow = false; // the firebox door
      part(g, 'box', 0x7a4a38, 0.11, 0.8, 0.11, 0.26, 0.44, -0.22);
      part(g, 'box', 0x5d3a2c, 0.14, 0.035, 0.14, 0.26, 0.85, -0.22);
      v.spin = new THREE.Group(); // the flywheel
      v.spin.position.set(0.04, 0.22, 0.3);
      g.add(v.spin);
      part(v.spin, 'cyl', 0x2a2420, 0.17, 0.03, 0.17, 0, 0, 0).rotation.x = Math.PI / 2;
      part(v.spin, 'cyl', 0x77736d, 0.13, 0.034, 0.13, 0, 0, 0).rotation.x = Math.PI / 2;
      for (let i = 0; i < 3; i++) part(v.spin, 'box', 0xc9553a, 0.3, 0.025, 0.04, 0, 0, 0).rotation.z = (i * Math.PI) / 3;
      addSmoke(v, g, 0.26, 0.88, -0.22);
    } else if (ty === 'refinery') {
      // a refinery: tall banded columns with a walkway round each, a tank on its side, pipes between them, and a
      // flare stack that burns off what is left
      part(g, 'box', 0x8f979b, 0.86, 0.04, 0.78, 0, 0.02, 0);
      [
        [-0.3, 0.14, 0.085, 0.86],
        [-0.12, 0.26, 0.07, 0.66],
      ].forEach(([x, z, r, h]) => {
        part(g, 'cyl', 0xc3cbd0, r, h, r, x, 0.04 + h / 2, z);
        part(g, 'dome', 0xaab0b3, r, r * 0.7, r, x, 0.04 + h, z);
        for (const f of [0.3, 0.6]) part(g, 'cyl', 0x6f7a80, r + 0.03, 0.015, r + 0.03, x, 0.04 + h * f, z); // walkways
        for (const f of [0.15, 0.45, 0.8]) part(g, 'cyl', 0x9aa0a3, r + 0.006, 0.02, r + 0.006, x, 0.04 + h * f, z); // bands
      });
      part(g, 'cyl', 0xaab0b3, 0.12, 0.42, 0.12, 0.16, 0.2, 0.3).rotation.z = Math.PI / 2; // the tank
      for (const x of [0.02, 0.3]) part(g, 'box', 0x55524c, 0.03, 0.09, 0.2, x, 0.065, 0.3);
      part(g, 'box', 0x5f5852, 0.34, 0.18, 0.26, 0.12, 0.13, -0.24); // pump house
      part(g, 'gable', 0x3f4448, 0.38, 0.08, 0.3, 0.12, 0.22, -0.24);
      beam(g, 0xc9553a, -0.3, 0.4, 0.14, -0.12, 0.4, 0.26, 0.025); // pipes, in red
      beam(g, 0xc9553a, -0.12, 0.3, 0.26, 0.1, 0.3, 0.3, 0.025);
      beam(g, 0xc9553a, 0.1, 0.3, 0.3, 0.1, 0.2, -0.12, 0.025);
      part(g, 'cyl', 0x3f3a36, 0.035, 1.1, 0.035, 0.38, 0.59, -0.26); // the flare
      for (const y of [0.4, 0.75]) beam(g, 0x55524c, 0.38, y, -0.26, 0.26, y - 0.3, -0.26, 0.012);
      v.flame = part(g, 'cone', glow(0xffb44a), 0.06, 0.2, 0.06, 0.38, 1.24, -0.26);
      addSmoke(v, g, 0.38, 1.3, -0.26);
    } else if (ty === 'still') {
      distillery(g);
    } else if (ty === 'turbine') {
      // a wind turbine: a tower that narrows upward, a housing at the top, and three long blades that come to a point
      turn = 0;
      part(g, 'drum', DIORAMA.slate, 0.145, 0.07, 0.145, 0, 0.035, 0);
      part(g, 'box', DIORAMA.iron, 0.044, 0.098, 0.029, 0, 0.114, 0.045);
      for (const y of [0.22, 0.29]) part(g, 'hex', DIORAMA.clay, 0.063, 0.046, 0.063, 0, y, 0);
      part(g, 'cyl', 0xeeeae0, 0.05, 0.6, 0.05, 0, 0.33, 0);
      part(g, 'cyl', 0xf5f2ea, 0.036, 0.56, 0.036, 0, 0.9, 0);
      part(g, 'box', 0xf5f2ea, 0.08, 0.08, 0.2, 0, 1.2, 0.0);
      part(g, 'box', 0xc9553a, 0.082, 0.02, 0.06, 0, 1.2, -0.08); // a red band at its tail
      v.spin = new THREE.Group();
      v.spin.position.set(0, 1.2, 0.12);
      g.add(v.spin);
      part(v.spin, 'puff', 0xeeeae0, 0.045, 0.045, 0.045, 0, 0, 0);
      for (let i = 0; i < 3; i++) {
        const h = new THREE.Group();
        h.rotation.z = i * 2.094;
        part(h, 'gable', 0xf5f2ea, 0.07, 0.56, 0.016, 0, 0.02, 0);
        v.spin.add(h);
      }
    } else if (ty === 'lab') {
      observatory(v);
    } else if (ty === 'boat') {
      fishingBoat(v);
    } else if (ty === 'rig') {
      // an oil rig: a deck on four legs, a derrick, quarters with lit windows, a landing circle, a rail round the
      // deck, and a boom with a flame at its end
      v.afloat = true;
      turn = 0;
      part(g, 'cyl', 0x3f4448, 0.16, 0.012, 0.16, 0.24, 0.462, -0.24).castShadow = false; // the landing circle
      part(g, 'cyl', 0xe2c95a, 0.12, 0.013, 0.12, 0.24, 0.463, -0.24).castShadow = false;
      part(g, 'cyl', 0x3f4448, 0.1, 0.014, 0.1, 0.24, 0.464, -0.24).castShadow = false;
      for (let i = 0; i < 3; i++) part(g, 'box', glow(0xffe07a), 0.05, 0.04, 0.02, -0.32 + i * 0.1, 0.58, -0.045).castShadow = false; // quarters' windows
      for (const [x0, z0, x1, z1] of [
        [-0.45, -0.45, 0.45, -0.45],
        [0.45, -0.45, 0.45, 0.45],
        [0.45, 0.45, -0.45, 0.45],
        [-0.45, 0.45, -0.45, -0.45],
      ])
        beam(g, 0x6c7378, x0, 0.52, z0, x1, 0.52, z1, 0.012); // the rail
      for (let k = 0; k < 3; k++) {
        const y = 0.6 + k * 0.22,
          w = 0.11 - k * 0.025;
        beam(g, 0x8f2f25, 0.16 - w, y, 0.12 - w, 0.16 + w, y + 0.2, 0.12 - w, 0.012); // braces up the derrick
        beam(g, 0x8f2f25, 0.16 + w, y, 0.12 + w, 0.16 - w, y + 0.2, 0.12 + w, 0.012);
      }
      for (const [x, z] of [
        [-0.34, -0.34],
        [0.34, -0.34],
        [-0.34, 0.34],
        [0.34, 0.34],
      ])
        part(g, 'cyl', 0x6c7378, 0.05, 1.0, 0.05, x, 0.0, z);
      part(g, 'box', 0xc9b037, 0.9, 0.07, 0.9, 0, 0.42, 0);
      part(g, 'box', 0x8f979b, 0.34, 0.2, 0.3, -0.22, 0.56, -0.2);
      for (let i = 0; i < 4; i++) {
        const a = i * 1.5708 + 0.785;
        const l = part(g, 'box', 0xb23b2e, 0.03, 0.8, 0.03, 0.16 + Math.cos(a) * 0.12, 0.85, 0.12 + Math.sin(a) * 0.12);
        l.rotation.z = Math.cos(a) * 0.13;
        l.rotation.x = -Math.sin(a) * 0.13;
      }
      const boom = part(g, 'box', 0x6c7378, 0.6, 0.03, 0.03, -0.5, 0.62, 0.3);
      boom.rotation.z = -0.5;
      v.flame = part(g, 'cone', glow(0xffb44a), 0.05, 0.2, 0.05, -0.76, 0.86, 0.3);
    } else if (ty === 'well') {
      // an oil well: a pump that nods on its post, the weights that balance it, the engine that drives it, and a
      // tank for what comes up
      part(g, 'chamfer', 0x55524c, 0.79, 0.06, 0.598, 0, 0.025, 0);
      for (const z of [-0.1, 0.1]) {
        beam(g, 0x8f979b, -0.1, 0.05, z, 0, 0.48, z * 0.3, 0.035); // the post: two legs each side, meeting at the top
        beam(g, 0x8f979b, 0.1, 0.05, z, 0, 0.48, z * 0.3, 0.035);
      }
      const arm = new THREE.Group();
      arm.position.set(0, 0.5, 0);
      g.add(arm);
      v.nod = arm;
      part(arm, 'box', 0xb23b2e, 0.66, 0.05, 0.06, 0, 0, 0);
      part(arm, 'box', 0x2b2927, 0.1, 0.2, 0.1, 0.33, -0.05, 0); // the head
      part(arm, 'box', 0x2b2927, 0.12, 0.12, 0.14, -0.3, -0.02, 0); // the weights
      part(arm, 'box', DIORAMA.signal, 0.108, 0.039, 0.11, 0.33, -0.069, 0);
      bake(arm, [], true);
      part(g, 'cyl', 0x2b2927, 0.02, 0.417, 0.02, 0.33, 0.245, 0); // the rod going down
      part(g, 'cyl', 0x6f7a80, 0.05, 0.06, 0.05, 0.33, 0.07, 0);
      part(g, 'box', 0x3f4448, 0.14, 0.12, 0.14, -0.24, 0.11, 0.12); // the engine
      part(g, 'cyl', 0x2b2927, 0.07, 0.02, 0.07, -0.24, 0.16, 0.2).rotation.x = Math.PI / 2;
      part(g, 'cyl', 0x3a3632, 0.11, 0.22, 0.11, -0.2, 0.16, -0.14); // the tank
      part(g, 'cyl', 0xb23b2e, 0.113, 0.03, 0.113, -0.2, 0.2, -0.14);
      beam(g, 0x2b2927, -0.09, 0.08, -0.14, 0.33, 0.08, -0.02, 0.02);
    } else if (ty === 'quarry') {
      // a quarry: the rock cut back in benches, a timber derrick with a block hanging from it, cut stone stacked
      // square and a cart on the way out
      part(g, 'box', 0x9a968c, 0.78, 0.12, 0.66, 0, 0.06, 0);
      part(g, 'box', 0xb0aca0, 0.56, 0.14, 0.46, 0.1, 0.19, -0.08);
      part(g, 'box', 0xc4c0b4, 0.32, 0.14, 0.28, 0.2, 0.33, -0.14);
      part(g, 'box', 0xd6d2c6, 0.14, 0.1, 0.14, 0.27, 0.45, -0.18);
      beam(g, 0x6b4a2e, -0.38, 0.12, -0.26, -0.38, 0.8, -0.26, 0.045); // the derrick's mast
      beam(g, 0x6b4a2e, -0.38, 0.76, -0.26, 0.0, 0.62, 0.06, 0.035); // and its jib
      beam(g, 0x8a6238, -0.38, 0.4, -0.26, -0.18, 0.12, -0.26, 0.025);
      beam(g, 0x2f2b28, 0.0, 0.62, 0.06, 0.0, 0.36, 0.06, 0.008);
      part(g, 'box', 0xdcd8cc, 0.12, 0.1, 0.12, 0.0, 0.31, 0.06); // the block in the sling
      for (let i = 0; i < 5; i++)
        part(g, 'box', i % 2 ? 0xdcd8cc : 0xcbc7ba, 0.11, 0.08, 0.11, -0.3 + (i % 3) * 0.12, 0.16 + Math.floor(i / 3) * 0.085, 0.24); // cut stone
      part(g, 'box', 0x8a6238, 0.18, 0.07, 0.12, 0.26, 0.19, 0.3); // a cart
      for (const x of [0.2, 0.32]) part(g, 'cyl', 0x4a433c, 0.035, 0.02, 0.035, x, 0.155, 0.365).rotation.x = Math.PI / 2;
    } else if (ty === 'bore') {
      // a deep bore: a tall derrick over the hole, a tank for the gas it brings up, and frost on the pipe
      turn = 0;
      const y0 = b.tile.terrain === 'peak' ? 0.36 : 0.083;
      part(g, 'chamfer', DIORAMA.slate, 0.834, 0.108, 0.612, 0.085, y0 - 0.016, 0);
      part(g, 'box', DIORAMA.signal, 0.851, 0.023, 0.046, 0.085, y0, 0.304);
      for (let k = 0; k < 4; k++) {
        const y = y0 + 0.05 + k * 0.2,
          w = 0.16 - k * 0.03;
        beam(g, 0x9c7226, -w, y, -w, w, y + 0.18, -w, 0.012);
        beam(g, 0x9c7226, w, y, w, -w, y + 0.18, w, 0.012);
      }
      part(g, 'cyl', glow(0xbfe8ff), 0.115, 0.02, 0.115, 0.36, y0 + 0.02, 0.12).castShadow = false;
      part(g, 'dome', 0xe9f0f1, 0.11, 0.08, 0.11, 0.36, y0 + 0.13, 0.12);
      for (let i = 0; i < 4; i++) {
        const a = i * 1.5708 + 0.785;
        const l = part(g, 'box', 0xb8862e, 0.035, 0.95, 0.035, Math.cos(a) * 0.17, y0 + 0.45, Math.sin(a) * 0.17);
        l.rotation.z = Math.cos(a) * 0.16;
        l.rotation.x = -Math.sin(a) * 0.16;
      }
      part(g, 'box', 0x55524c, 0.2, 0.05, 0.2, 0, y0 + 0.92, 0);
      part(g, 'cyl', 0xd8dde0, 0.025, 0.9, 0.025, 0, y0 + 0.42, 0);
      part(g, 'cyl', 0xe9f0f1, 0.11, 0.22, 0.11, 0.36, y0 + 0.02, 0.12);
      part(g, 'box', glow(0xbfe8ff), 0.06, 0.06, 0.06, 0, y0 + 1.0, 0);
    } else if (ty === 'treat') {
      // a treatment works: two round settling tanks, each with a bridge across it and a scraper arm, a pump house,
      // and the pipe the clean water leaves by
      part(g, 'box', 0x8f979b, 0.9, 0.05, 0.86, 0, 0.025, 0);
      for (const [x, z, a] of [
        [-0.2, -0.16, 0.5],
        [0.2, 0.2, 2.2],
      ]) {
        part(g, 'cyl', 0x9aa0a3, 0.27, 0.14, 0.27, x, 0.12, z);
        part(g, 'cyl', 0x3f8a96, 0.24, 0.01, 0.24, x, 0.192, z).castShadow = false; // the water in it
        part(g, 'cyl', 0x2f6b78, 0.1, 0.012, 0.1, x, 0.194, z).castShadow = false; // darker toward the middle
        beam(
          g,
          0x55524c,
          x - Math.cos(a) * 0.28,
          0.215,
          z - Math.sin(a) * 0.28,
          x + Math.cos(a) * 0.28,
          0.215,
          z + Math.sin(a) * 0.28,
          0.022,
        ); // the bridge
        part(g, 'cyl', 0x6f7a80, 0.03, 0.06, 0.03, x, 0.23, z);
      }
      cottage(g, 0.27, -0.28, 0.24, 0.22, 0.17, 0, 0xd9c9a3, 0x55606a, false);
      part(g, 'box', glow(0x9be08a), 0.05, 0.05, 0.02, 0.2, 0.15, -0.165).castShadow = false;
      beam(g, 0x6f8a8f, -0.2, 0.08, 0.1, -0.2, 0.08, 0.42, 0.04); // the outfall
      part(g, 'box', 0x49b4c6, 0.05, 0.012, 0.06, -0.2, 0.056, 0.44).castShadow = false;
    } else if (ty === 'hole') {
      // a miniature black hole: a dark ball that takes the light, held in the air over a steel cradle by three leaning
      // pylons, with a tilted ring of hot gold turning round it
      part(g, 'cyl', 0x55524c, 0.5, 0.06, 0.5, 0, 0.03, 0);
      part(g, 'cyl', 0x8f979b, 0.34, 0.05, 0.34, 0, 0.085, 0);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + 0.5;
        beam(g, 0xaab0b3, Math.cos(a) * 0.42, 0.06, Math.sin(a) * 0.42, Math.cos(a) * 0.24, 0.62, Math.sin(a) * 0.24, 0.03);
        part(g, 'box', glow(0xb9a3ff), 0.05, 0.05, 0.05, Math.cos(a) * 0.24, 0.63, Math.sin(a) * 0.24);
      }
      part(g, 'ball', 0x07060c, 0.18, 0.18, 0.18, 0, 0.45, 0);
      v.spin = new THREE.Group();
      v.spin.position.set(0, 0.45, 0);
      v.spin.rotation.z = 0.35;
      g.add(v.spin);
      part(v.spin, 'hoop', glow(0xffcf86), 0.28, 0.28, 0.28, 0, 0, 0);
      part(v.spin, 'hoop', glow(0xffe9b8), 0.22, 0.12, 0.22, 0, 0, 0);
      part(v.spin, 'hoop', glow(0xb9a3ff), 0.37, 0.2, 0.37, 0, 0, 0).rotation.x = 0.5;
    } else if (ty === 'capture') {
      // carbon capture: a wall of great fans drawing the air through, the tower that scrubs it, and the tank that
      // holds what is taken out
      part(g, 'box', 0x8f979b, 0.86, 0.05, 0.72, 0, 0.025, 0);
      part(g, 'box', 0xdfe6e4, 0.7, 0.34, 0.2, -0.04, 0.22, -0.06);
      for (const x of [-0.26, -0.04, 0.18]) {
        part(g, 'cyl', 0x3f4448, 0.1, 0.03, 0.1, x, 0.24, 0.045).rotation.x = Math.PI / 2; // a fan's mouth
        part(g, 'cyl', glow(0x9fe8c8), 0.035, 0.035, 0.035, x, 0.24, 0.05).rotation.x = Math.PI / 2;
        for (let i = 0; i < 3; i++) part(g, 'box', 0xaab0b3, 0.17, 0.02, 0.008, x, 0.24, 0.062).rotation.z = (i * Math.PI) / 3;
      }
      part(g, 'box', 0x6f7a80, 0.72, 0.03, 0.22, -0.04, 0.4, -0.06);
      part(g, 'cyl', 0xf1f4f5, 0.07, 0.6, 0.07, 0.36, 0.35, -0.22); // the scrubber
      for (const y of [0.3, 0.5]) part(g, 'cyl', 0x9fe8c8, 0.074, 0.02, 0.074, 0.36, y, -0.22);
      part(g, 'cyl', 0xaab0b3, 0.1, 0.4, 0.1, -0.1, 0.15, 0.26).rotation.z = Math.PI / 2; // the tank
      for (const x of [-0.24, 0.04]) part(g, 'box', 0x55524c, 0.03, 0.07, 0.16, x, 0.06, 0.26);
      beam(g, 0x7fbf9f, 0.12, 0.15, 0.26, 0.36, 0.15, 0.26, 0.025); // green pipes
      beam(g, 0x7fbf9f, 0.36, 0.15, 0.26, 0.36, 0.15, -0.14, 0.025);
    } else if (ty === 'pump') {
      // a sea pump: a pump house, a fat pipe that comes up out of the ground, turns over and runs out toward the
      // sea, a valve wheel on it, and the water leaving the end
      part(g, 'box', 0x8f979b, 0.6, 0.05, 0.56, 0, 0.025, 0);
      cottage(g, -0.12, -0.08, 0.3, 0.3, 0.2, 0, 0xcfd6d8, 0x3f6f78, false);
      part(g, 'cyl', 0x3f6f78, 0.06, 0.26, 0.06, 0.18, 0.18, -0.1);
      part(g, 'puff', 0x3f6f78, 0.065, 0.065, 0.065, 0.18, 0.31, -0.1);
      beam(g, 0x3f6f78, 0.18, 0.31, -0.1, 0.18, 0.2, 0.34, 0.11);
      part(g, 'cyl', 0x55524c, 0.068, 0.03, 0.068, 0.18, 0.2, -0.1);
      part(g, 'cyl', 0xb23b2e, 0.05, 0.012, 0.05, 0.27, 0.27, 0.1).rotation.z = Math.PI / 2; // the valve wheel
      part(g, 'box', glow(0x9fd8ff), 0.09, 0.012, 0.12, 0.18, 0.056, 0.42).castShadow = false; // the water leaving
      part(g, 'box', glow(0x9fd8ff), 0.08, 0.05, 0.02, -0.12, 0.16, 0.076).castShadow = false;
    } else if (ty === 'cryo') {
      // a propellant plant: tall white tanks ringed with frost, a ladder up each, a rack of pipes between them and
      // a vent stack that breathes
      part(g, 'box', 0x8f979b, 0.82, 0.05, 0.7, 0, 0.025, 0);
      for (const [x, z, h] of [
        [-0.26, -0.1, 0.5],
        [0.04, 0.16, 0.64],
        [0.3, -0.16, 0.42],
      ]) {
        part(g, 'cyl', 0xf1f4f5, 0.125, h, 0.125, x, 0.05 + h / 2, z);
        part(g, 'dome', 0xf1f4f5, 0.125, 0.11, 0.125, x, 0.05 + h, z);
        for (const f of [0.22, 0.5]) part(g, 'cyl', glow(0x9fd8ff), 0.129, 0.022, 0.129, x, 0.05 + h * f, z).castShadow = false; // frost
        part(g, 'cyl', 0xaab0b3, 0.135, 0.03, 0.135, x, 0.065, z);
        part(g, 'box', 0x55524c, 0.03, h, 0.012, x, 0.05 + h / 2, z + 0.128); // ladder
        part(g, 'cyl', 0x55524c, 0.012, 0.07, 0.012, x, 0.05 + h + 0.13, z); // a valve on top
      }
      beam(g, 0xaab0b3, -0.26, 0.36, -0.1, 0.04, 0.36, 0.16, 0.03);
      beam(g, 0xaab0b3, 0.04, 0.3, 0.16, 0.3, 0.3, -0.16, 0.03);
      part(g, 'box', 0xd0a23a, 0.2, 0.1, 0.14, -0.26, 0.1, 0.26); // the pump, in warning yellow
      part(g, 'box', 0x2a2f33, 0.2, 0.02, 0.14, -0.26, 0.16, 0.26);
      part(g, 'cyl', 0x6f7a80, 0.022, 0.5, 0.022, 0.36, 0.3, 0.26);
      addSmoke(v, g, 0.36, 0.56, 0.26);
    } else if (ty === 'pad') {
      turn = 0;
      // Keep the pad's clear approach on +Z. The umbilicals hinge away from
      // the stack before its broadest section reaches the upper platform.
      const p = DIORAMA;
      part(g, 'drum', p.slate, 0.823, 0.085, 0.823, 0, 0.043, 0);
      for (const [r, y, color] of [
        [0.48, 0.086, p.signal],
        [0.451, 0.092, p.iron],
        [0.289, 0.098, p.tar],
      ])
        part(g, 'cyl', color, r, 0.008, r, 0, y, 0).castShadow = false;
      part(g, 'box', p.tar, 0.29, 0.018, 0.55, 0, 0.099, 0.48);
      for (const sign of [-1, 1]) {
        part(g, 'box', p.zinc, 0.036, 0.035, 0.51, sign * 0.16, 0.114, 0.48);
        for (let k = 0; k < 5; k++) part(g, 'box', p.signal, 0.045, 0.009, 0.048, sign * 0.16, 0.135, 0.36 + k * 0.082);
        const x = -0.57,
          z = sign * 0.156;
        part(g, 'drum', p.linen, 0.121, 0.325, 0.121, x, 0.25, z);
        part(g, 'dome', p.enamel, 0.111, 0.071, 0.111, x, 0.406, z);
        for (const y of [0.18, 0.35]) part(g, 'cyl', p.patina, 0.127, 0.032, 0.127, x, y, z);
        beam(g, p.copper, x, 0.24, z, -0.36, 0.24, z, 0.02);
        beam(g, p.copper, -0.36, 0.24, z, -0.36, 0.095, z, 0.02);
        for (const lx of [0.398, 0.625]) beam(g, p.signal, lx, 0.082, sign * 0.104, lx, 1.62, sign * 0.104, 0.022);
      }
      for (let i = 0; i < 6; i++) {
        const y = 0.092 + i * 0.247;
        for (const side of [-1, 1]) {
          const z = side * 0.104;
          beam(g, p.copper, 0.398, y, z, 0.625, y + 0.247, z, 0.013);
          const x = side < 0 ? 0.398 : 0.625;
          beam(g, p.copper, x, y, -0.104, x, y + 0.247, 0.104, 0.013);
        }
        part(g, 'box', p.iron, 0.275, 0.023, 0.259, 0.511, y + 0.247, 0);
      }
      part(g, 'chamfer', p.linen, 0.194, 0.125, 0.16, 0.511, 1.649, 0);
      part(g, 'box', p.patina, 0.197, 0.045, 0.164, 0.511, 1.664, 0);
      beam(g, p.zinc, 0.575, 1.706, 0, 0.575, 1.946, 0, 0.012);
      part(g, 'puff', glow(0xff6342), 0.026, 0.029, 0.026, 0.575, 1.95, 0);
      const arms = (v.umbilical = new THREE.Group());
      arms.position.set(0.395, 0, -0.076);
      g.add(arms);
      for (const y of [0.59, 1.08]) {
        part(arms, 'box', p.signal, 0.232, 0.038, 0.082, -0.116, y, 0);
        beam(arms, p.slate, 0, y - 0.13, 0, -0.181, y, 0, 0.014);
        part(arms, 'box', p.iron, 0.027, 0.074, 0.095, -0.224, y, 0);
      }
      bake(arms, [], true);
      // The assembly lift follows delivered work. A paused job leaves it
      // parked at its last height, even if the rest of the island is running.
      for (const x of [0.425, 0.597]) beam(g, p.zinc, x, 0.087, 0.139, x, 1.58, 0.139, 0.023);
      const carriage = (v.carriage = new THREE.Group());
      g.add(carriage);
      part(carriage, 'box', p.signal, 0.235, 0.105, 0.092, 0.511, 0, 0.186);
      for (const x of [0.45, 0.51, 0.57]) part(carriage, 'box', p.tar, 0.025, 0.091, 0.01, x, 0, 0.234).rotation.z = -0.38;
      bake(carriage, [], true);
      // A cradle supports unfinished hulls even when propulsion comes last.
      for (const s of [-1, 1]) {
        beam(g, p.zinc, s * 0.285, 0.096, 0, s * 0.147, 0.291, 0, 0.028);
        part(g, 'box', p.signal, 0.092, 0.039, 0.11, s * 0.158, 0.281, 0);
      }
      // Every completed project owns a distinct welded subassembly. Components
      // can arrive in any order, so keep a narrow structural spine underneath.
      const r = (v.rocket = new THREE.Group());
      g.add(r);
      function module(parent) {
        const node = new THREE.Group();
        parent.add(node);
        return node;
      }
      const spine = (v.body = module(r)),
        modules = (v.modules = {});
      for (const key of COMP_ORDER) modules[key] = module(key === 'propulsion' || key === 'nav' ? r : spine);
      const { hull, fuel, propulsion, life, nav } = modules;
      part(spine, 'cyl', p.slate, 0.133, 1, 0.133, 0, 0.5, 0);
      for (const y of [0.044, 0.45, 0.906]) part(spine, 'cyl', p.zinc, 0.144, 0.048, 0.144, 0, y, 0);
      part(hull, 'drum', p.enamel, 0.171, 1, 0.171, 0, 0.5, 0);
      for (const y of [0.075, 0.61]) part(hull, 'drum', p.clay, 0.177, 0.051, 0.177, 0, y, 0);
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        part(hull, 'box', p.slate, 0.045, 0.103, 0.015, 0.17 * Math.sin(a), 0.531, 0.17 * Math.cos(a)).rotation.y = a;
      }
      for (const sign of [-1, 1]) {
        const z = sign * 0.205;
        part(fuel, 'drum', p.copper, 0.069, 0.56, 0.069, 0, 0.29, z);
        part(fuel, 'dome', p.enamel, 0.067, 0.109, 0.067, 0, 0.568, z);
        for (const y of [0.107, 0.471]) part(fuel, 'cyl', p.linen, 0.073, 0.037, 0.073, 0, y, z);
        part(propulsion, 'box', p.iron, 0.068, 0.051, 0.123, 0, 0.263, sign * 0.162);
        part(propulsion, 'cyl', p.tar, 0.063, 0.121, 0.063, 0, 0.24, z);
        part(propulsion, 'box', p.clay, 0.025, 0.184, 0.105, 0, 0.277, sign * 0.266).rotation.x = sign * -0.32;
      }
      part(propulsion, 'drum', p.iron, 0.174, 0.092, 0.174, 0, 0.258, 0);
      part(propulsion, 'cone', p.tar, 0.128, 0.2, 0.128, 0, 0.247, 0);
      part(propulsion, 'cyl', p.copper, 0.128, 0.033, 0.128, 0, 0.15, 0);
      part(life, 'drum', p.patina, 0.181, 0.188, 0.181, 0, 0.807, 0);
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5;
        part(life, 'box', p.ice, 0.055, 0.055, 0.018, 0.181 * Math.sin(a), 0.815, 0.181 * Math.cos(a)).rotation.y = a;
      }
      // The nose retains its profile as additional seats extend the cabin.
      part(nav, 'drum', p.slate, 0.17, 0.059, 0.17, 0, 0.022, 0);
      part(nav, 'drum', p.chalk, 0.175, 0.034, 0.175, 0, 0.059, 0);
      part(nav, 'cone', p.clay, 0.173, 0.357, 0.173, 0, 0.225, 0);
      part(nav, 'cone', p.enamel, 0.074, 0.152, 0.074, 0, 0.334, 0);
      for (const group of [spine, ...Object.values(modules)]) bake(group, [], true);
      // Eight seats to a ring. Keep the engine bells, windows and nose at
      // their original proportions as each new cabin goes in under the nose.
      v.cabins = [];
      for (let n = S.SHIP.baseSeats; n < S.SHIP.maxSeats; n += S.SHIP.seatStep) {
        const cabin = module(r);
        part(cabin, 'drum', p.chalk, 0.172, 0.083, 0.172, 0, 0.041, 0);
        part(cabin, 'drum', p.slate, 0.177, 0.058, 0.177, 0, 0.041, 0);
        for (let i = 0; i < S.SHIP.seatStep; i++) {
          const a = (i * 2 * Math.PI) / S.SHIP.seatStep;
          part(cabin, 'box', p.ice, 0.056, 0.032, 0.015, 0.175 * Math.sin(a), 0.041, 0.175 * Math.cos(a)).rotation.y = a;
        }
        bake(cabin, [], true);
        v.cabins.push(cabin);
      }
      const jet = (v.rflame = module(r));
      jet.position.y = 0.149;
      for (const [color, w, h] of [
        [0xff802f, 0.128, 0.81],
        [0xffe395, 0.137, 0.49],
        [0xfff5de, 0.143, 0.252],
      ]) {
        const cone = part(jet, 'cone', glow(color), w, h, w, 0, -h / 2, 0);
        cone.rotation.x = Math.PI;
        cone.castShadow = cone.receiveShadow = false;
      }
      for (const sign of [-1, 1]) {
        const nozzle = part(jet, 'cone', glow(0xffbe64), 0.056, 0.43, 0.056, 0, -0.19, 0.205 * sign);
        nozzle.rotation.x = Math.PI;
        nozzle.castShadow = nozzle.receiveShadow = false;
      }
      jet.visible = false;
    }
    if (b.tile.platform && b.tile.flooded && ty !== 'rig') {
      // standing on an offshore platform: lift the model onto a deck
      mountOnDeck(g);
      v.afloat = true;
      v.fixed = true;
    }
    {
      const keep = [];
      for (const x of Object.values(v)) {
        if (x && x.isObject3D) keep.push(x);
        else if (Array.isArray(x)) for (const y of x) if (y && y.isObject3D) keep.push(y);
      }
      // The hub is the only moving joint. Weld the rigid spokes and
      // blades in its local space, retaining their original plain paint.
      if (v.spin) {
        for (const spoke of v.spin.children.slice()) {
          if (!spoke.isGroup) continue;
          spoke.updateMatrix();
          for (const part of spoke.children.slice()) {
            part.applyMatrix4(spoke.matrix);
            v.spin.add(part);
          }
          v.spin.remove(spoke);
        }
        bake(v.spin, []);
      }
      bake(g, keep, true);
      if (v.reef) v.reef = harborTarget(g, reefJib);
      if (v.lift) v.lift.weight = harborTarget(g, p => windCable(p, v.lift));
      v.lit = g.children.filter(c => c.isMesh && glowMats.get(c.material.color.getHex()) === c.material); // what goes dark when it stops
      shadowDirty = true;
    } // weld the parts of the model that never move
    g.position.set(b.tile.x, topY(b.tile), b.tile.z);
    g.rotation.y = turn;
    g.scale.setScalar(0.01);
    world.add(g);
    return v;
  }
  // The tower lift travels with the material and labour the pad has actually
  // received. A stalled job, a pause and a reload all keep the same pose.
  function assembleRocket(v) {
    const ship = st.ship,
      work = S.readiness(st),
      rings = (ship.seats - S.SHIP.baseSeats) / S.SHIP.seatStep,
      pitch = 0.082;
    let installed = false;
    for (const key of COMP_ORDER) {
      const done = ship.comp[key].done;
      if (v.modules[key].visible !== done) shadowDirty = true;
      v.modules[key].visible = done;
      if (done) installed = true;
    }
    // Only the bare frame telescopes. Once a project is fitted, even if
    // navigation comes first, the frame supports its full finished profile.
    v.rocket.visible = !v.wrecked && (work > 0 || installed);
    v.body.position.y = 0.3;
    v.body.scale.y = installed ? 0.84 : 0.14 + 0.7 * Math.min(1, work * COMP_ORDER.length);
    const top = v.body.position.y + v.body.scale.y;
    for (let i = 0; i < v.cabins.length; i++) {
      const cabin = v.cabins[i];
      if (cabin.visible !== i < rings) shadowDirty = true;
      cabin.visible = i < rings;
      cabin.position.y = top + pitch * i;
    }
    v.modules.nav.position.y = top + pitch * rings;
    // Each delivery cycle lifts a load and returns for the next one.
    const delivered = rings + ship.ring / S.SHIP.seatCost,
      stroke = 0.5 - 0.5 * Math.cos(2 * Math.PI * (work * 40 + delivered));
    v.carriage.position.y = 0.17 + 0.91 * work + pitch * delivered + 0.38 * (1 - work) * stroke;
  }

  // ---- upgrades ----
  // Which family a building belongs to. A family shares what it gains at levels 2 and 3. Buildings whose own size tells
  // the story (a wheel), with custom upgrades (farms), or without room (a boat, a rig), are in none.
  const FAMILY = {};
  for (const [fam, types] of Object.entries({
    food: ['mill', 'camp', 'still', 'greenhouse', 'plantation', 'grove'],
    industry: ['smelter', 'arc', 'refinery', 'kiln', 'quarry', 'mine', 'pit', 'drill', 'umine', 'factory', 'sawmill', 'crane', 'well'],
    power: ['burner', 'oilplant', 'reactor', 'fusion', 'dam', 'substation'],
    science: ['hole', 'lab', 'cryo', 'capture', 'treat', 'pump', 'bore'],
  }))
    for (const ty of types) FAMILY[ty] = fam;
  const GROW_AT = [
    [-0.492, 0.368],
    [0.496, -0.368],
  ];
  const GROWS = {
    // food and timber: a thatched store, then a second with the harvest stacked by it
    food: [
      (g, x, z) => cottage(g, x, z, 0.2, 0.22, 0.14, 0.5, 0xc9b28a, 0xcdb26a, false),
      (g, x, z) => {
        cottage(g, x, z, 0.2, 0.22, 0.14, -0.4, 0xc9b28a, 0xcdb26a, false);
        for (let i = 0; i < 3; i++)
          part(g, 'rock', 0xe9e2d3, 0.05, 0.04, 0.04, x - 0.18 + (i % 2) * 0.07, 0.04 + (i === 2 ? 0.05 : 0), z + 0.12);
      },
    ],
    // power: a transformer, then another and a short mast to carry the line off
    power: [
      (g, x, z) => transformer(g, x, z),
      (g, x, z) => {
        transformer(g, x, z);
        beam(g, 0x8f979b, x - 0.2, 0, z, x - 0.2, 0.6, z, 0.022);
        part(g, 'box', 0x8f979b, 0.22, 0.02, 0.025, x - 0.2, 0.52, z);
        beam(g, 0x23282c, x - 0.2, 0.52, z, x, 0.26, z, 0.006);
      },
    ],
    // science: an annex with a lit window, then a dish on a mast
    science: [
      (g, x, z) => {
        part(g, 'box', 0xe3e9ea, 0.24, 0.16, 0.2, x, 0.08, z);
        part(g, 'box', 0x6f7a80, 0.26, 0.02, 0.22, x, 0.17, z);
        part(g, 'box', glow(0x7fe0d8), 0.16, 0.05, 0.02, x, 0.1, z + 0.101).castShadow = false;
      },
      (g, x, z) => {
        beam(g, 0x55524c, x, 0, z, x, 0.5, z, 0.02);
        const dish = part(g, 'dome', 0xf1f4f5, 0.11, 0.05, 0.11, x, 0.52, z);
        dish.rotation.x = Math.PI + 0.7;
        part(g, 'puff', glow(0xff6b5a), 0.016, 0.016, 0.016, x, 0.58, z).castShadow = false;
      },
    ],
  };
  function transformer(g, x, z) {
    part(g, 'box', 0x9a968c, 0.26, 0.03, 0.22, x, 0.015, z);
    part(g, 'box', 0x6f7a80, 0.2, 0.16, 0.16, x, 0.11, z);
    for (let i = 0; i < 4; i++) part(g, 'box', 0x55524c, 0.012, 0.13, 0.17, x - 0.075 + i * 0.05, 0.11, z); // cooling fins
    for (const dx of [-0.06, 0, 0.06]) {
      part(g, 'cyl', 0xd8dfea, 0.016, 0.08, 0.016, x + dx, 0.23, z);
      part(g, 'puff', glow(0xffe07a), 0.013, 0.013, 0.013, x + dx, 0.28, z).castShadow = false;
    }
  }
  // Lamps of one colour share a weld. Keep the lower-tier lights at its start.
  function lampEnd(g, light) {
    let count = 0;
    for (const mesh of g.children)
      if (mesh.material === light) {
        mesh.castShadow = false;
        count += flatGeo(mesh.geometry).pos.length / 3;
      }
    return count;
  }
  // Both stops face +Z. The platform ends 0.17 short of the track centre,
  // leaving the rail mesh and every train on the same path through the tile.
  function landing(g, freight) {
    const { pine, signal, chalk, linen, iron } = DIORAMA;
    part(g, 'chamfer', 0x837663, 0.94, 0.09, 0.25, 0, 0.045, -0.313);
    part(g, 'box', freight ? pine : linen, 0.96, 0.027, 0.266, 0, 0.0965, -0.303);
    part(g, 'box', freight ? iron : chalk, 0.96, 0.026, 0.028, 0, 0.098, -0.184);
    part(g, 'box', signal, 0.95, 0.005, 0.021, 0, 0.11, -0.207);
    for (const x of [-0.415, -0.14, 0.14, 0.415]) part(g, 'box', freight ? pine : 0xb3a186, 0.046, 0.087, 0.043, x, 0.044, -0.197);
    part(g, 'box', 0xa69883, 0.048, 0.073, 0.16, 0.5, 0.036, -0.31);
    part(g, 'box', 0xa69883, 0.048, 0.037, 0.16, 0.547, 0.018, -0.31);
  }
  // Damage leaves the platform in place. Keep the broken roof and fittings on
  // the platform side even if trains can still pass between neighbouring stops.
  function wreckedStop(g, freight) {
    const { tar, chalk, clay, cedar, slate, iron, signal, pine } = DIORAMA;
    landing(g, freight);
    part(g, 'chamfer', 0x776c5e, 0.59, 0.107, 0.234, 0, 0.054, -0.466);
    for (let i = 0; i < 6; i++) {
      const x = i * 0.113 - 0.282;
      part(g, 'rock', i % 2 ? 0x958775 : 0x625a52, 0.111, i % 3 ? 0.083 : 0.063, 0.09, x, 0.135, -0.412 - 0.05 * (i % 2)).rotation.y = i;
    }
    part(g, 'box', freight ? slate : clay, 0.284, 0.029, 0.198, -0.112, 0.218, -0.442).rotation.set(0.5, -0.18, -0.32);
    beam(g, pine, -0.315, 0.126, -0.27, 0.087, 0.254, -0.526, 0.039);
    beam(g, cedar, -0.062, 0.218, -0.505, 0.34, 0.129, -0.243, 0.032);
    if (freight) {
      // A fallen hoist and a strapped crate.
      beam(g, iron, 0.326, 0.118, -0.44, 0.124, 0.296, -0.349, 0.043);
      beam(g, signal, 0.132, 0.295, -0.349, -0.073, 0.138, -0.247, 0.037);
      part(g, 'box', cedar, 0.127, 0.117, 0.107, -0.35, 0.171, -0.286).rotation.y = 0.29;
      part(g, 'box', tar, 0.021, 0.123, 0.112, -0.35, 0.171, -0.286).rotation.y = 0.29;
    } else {
      // The clock has fallen face out against the stones.
      part(g, 'cyl', tar, 0.087, 0.042, 0.087, 0.123, 0.191, -0.298).rotation.x = 1.16;
      part(g, 'cyl', chalk, 0.071, 0.01, 0.071, 0.123, 0.201, -0.274).rotation.x = 1.16;
      beam(g, tar, 0.123, 0.205, -0.266, 0.09, 0.238, -0.281, 0.011);
      beam(g, tar, 0.123, 0.205, -0.266, 0.163, 0.22, -0.273, 0.011);
    }
  }
  function buildingRubble(g) {
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4,
        r = 0.12 + (i % 4) * 0.11;
      part(
        g,
        'rock',
        i % 2 ? 0x8f8674 : 0x6f675c,
        0.1 + (i % 3) * 0.04,
        0.07 + (i % 2) * 0.05,
        0.1,
        Math.cos(a) * r,
        0.05,
        Math.sin(a) * r,
      ).rotation.y = a;
    }
    for (let i = 0; i < 5; i++) {
      const m = part(
        g,
        'box',
        i % 2 ? 0x6b4a2e : 0xb5533a,
        0.34,
        0.03,
        0.05,
        Math.cos(i * 1.9) * 0.2,
        0.1 + i * 0.012,
        Math.sin(i * 1.9) * 0.2,
      );
      m.rotation.set(0.2 * (i % 3), i * 1.3, 0.25 - 0.12 * i);
    }
  }
  // The halt gains a covered waiting room, then a taller clock tower.
  function passengerStop(g, level) {
    const { tar, chalk, clay, copper, patina, cedar, linen, slate, signal } = DIORAMA,
      light = glow(0xffcf86),
      x = -0.135,
      terminal = level === 3,
      h = terminal ? 0.78 : level === 2 ? 0.48 : 0.38;
    landing(g, false);
    part(g, 'chamfer', 0x8e7966, 0.347, 0.135, 0.267, x, 0.067, -0.465);
    part(g, 'chamfer', chalk, 0.33, h - 0.12, 0.252, x, (h + 0.12) / 2, -0.465);
    part(g, 'box', cedar, 0.35, 0.025, 0.27, x, h - 0.01, -0.465);
    for (const side of [-1, 1]) {
      const dx = x + side * 0.135;
      part(g, 'box', 0xb36140, 0.032, h - 0.124, 0.266, dx, (h + 0.124) / 2, -0.465);
      part(g, 'box', slate, 0.081, 0.1, 0.015, x + side * 0.086, 0.228, -0.337);
      part(g, 'box', light, 0.056, 0.065, 0.018, x + side * 0.086, 0.232, -0.335);
      part(g, 'box', slate, 0.114, 0.091, 0.015, x + side * 0.07, 0.221, -0.591);
      part(g, 'box', light, 0.081, 0.059, 0.018, x + side * 0.07, 0.222, -0.594);
    }
    const groundFloor = lampEnd(g, light);
    part(g, 'box', patina, 0.076, 0.181, 0.017, x, 0.2, -0.331);
    part(g, 'box', slate, 0.222, 0.047, 0.025, x, 0.311, -0.325);
    part(g, 'box', chalk, 0.123, 0.012, 0.028, x, 0.311, -0.323);
    if (terminal) {
      part(g, 'box', clay, 0.352, 0.03, 0.278, x, 0.45, -0.465);
      part(g, 'chamfer', slate, 0.383, 0.045, 0.295, x, h, -0.465);
      part(g, 'hip', patina, 0.38, 0.19, 0.29, x, h + 0.02, -0.465);
      part(g, 'box', copper, 0.025, 0.022, 0.184, x, h + 0.207, -0.465);
      for (const side of [-1, 1]) {
        part(g, 'box', slate, 0.019, 0.142, 0.113, x + side * 0.163, 0.627, -0.465);
        part(g, 'box', light, 0.022, 0.107, 0.084, x + side * 0.166, 0.627, -0.465);
      }
    } else {
      part(g, 'gable', clay, 0.376, 0.169, 0.308, x, h, -0.465);
      part(g, 'box', copper, 0.041, 0.033, 0.336, x, h + 0.156, -0.465);
      for (const side of [-1, 1]) beam(g, linen, x, h + 0.154, -0.305, x + side * 0.193, h - 0.014, -0.306, 0.016);
    }
    // A rim and hands remain legible when the lamps go out.
    const cy = terminal ? 0.632 : h + 0.042,
      r = terminal ? 0.108 : 0.066;
    for (const side of terminal ? [-1, 1] : [1]) {
      const z = -0.465 + side * 0.192;
      part(g, 'cyl', tar, r, 0.052, r, x, cy, z - side * 0.04).rotation.x = Math.PI / 2;
      part(g, 'cyl', chalk, r * 0.82, 0.012, r * 0.82, x, cy, z - side * 0.011).rotation.x = Math.PI / 2;
      beam(g, tar, x, cy, z, x, cy + r * 0.63, z, 0.012);
      beam(g, tar, x, cy, z, x + side * r * 0.39, cy - r * 0.24, z, 0.012);
    }
    // Keep the strip at z = -0.245 free for waiting passengers.
    part(g, 'box', cedar, 0.204, 0.025, 0.061, 0.235, 0.166, -0.371);
    for (const dx of [0.155, 0.315]) part(g, 'box', tar, 0.02, 0.053, 0.043, dx, 0.135, -0.37);
    if (level > 1) {
      for (const dx of [0.093, 0.375]) {
        part(g, 'box', patina, 0.028, 0.335, 0.028, dx, 0.274, -0.331);
        beam(g, patina, dx, 0.347, -0.331, dx, 0.417, -0.219, 0.017);
      }
      part(g, 'box', chalk, 0.404, 0.032, 0.289, 0.235, 0.433, -0.339);
      part(g, 'gable', terminal ? patina : clay, 0.298, 0.083, 0.426, 0.235, 0.449, -0.339).rotation.y = Math.PI / 2;
      part(g, 'box', copper, 0.437, 0.022, 0.032, 0.235, 0.528, -0.339);
      part(g, 'box', light, 0.228, 0.016, 0.034, 0.235, 0.412, -0.236);
    }
    // Post lamp and semaphore beside the platform.
    part(g, 'box', tar, 0.027, 0.437, 0.027, -0.413, 0.325, -0.282);
    part(g, 'box', signal, 0.133, 0.037, 0.018, -0.455, 0.421, -0.261).rotation.z = -0.3;
    part(g, 'box', light, 0.052, 0.064, 0.052, -0.413, 0.502, -0.282);
    part(g, 'hip', tar, 0.079, 0.04, 0.079, -0.413, 0.534, -0.282);
    return groundFloor;
  }
  // A low timber store, then the hoist of a working warehouse and the lit
  // dispatch tower of a logistics hub. Keep the suspended load behind the edge.
  function freightStop(g, level) {
    const { tar, slate, pine, cedar, copper, signal, zinc, patina, sandstone, iron } = DIORAMA,
      light = glow(0xffcf86),
      h = level > 1 ? 0.43 : 0.34;
    landing(g, true);
    part(g, 'chamfer', 0x827569, 0.61, 0.123, 0.239, 0, 0.061, -0.467);
    part(g, 'chamfer', level > 1 ? iron : cedar, 0.58, h - 0.11, 0.226, 0, (h + 0.11) / 2, -0.467);
    part(g, 'gable', slate, 0.284, 0.133, 0.62, 0, h, -0.467).rotation.y = Math.PI / 2;
    part(g, 'box', zinc, 0.639, 0.024, 0.037, 0, h + 0.128, -0.467);
    part(g, 'box', pine, 0.62, 0.026, 0.271, 0, h - 0.008, -0.467);
    for (const dx of [-0.229, 0, 0.229]) {
      part(g, 'box', tar, 0.105, 0.081, 0.022, dx, h - 0.09, -0.579);
      part(g, 'box', light, 0.082, 0.046, 0.025, dx, h - 0.09, -0.581);
    }
    for (const side of [-1, 1]) {
      part(g, 'box', tar, 0.094, 0.073, 0.02, side * 0.209, h - 0.079, -0.351);
      part(g, 'box', light, 0.072, 0.042, 0.023, side * 0.209, h - 0.079, -0.348);
      part(g, 'box', pine, 0.106, h - 0.159, 0.023, side * 0.056, (h + 0.061) / 2, -0.349);
      beam(g, sandstone, side * 0.099, h - 0.061, -0.332, side * 0.012, 0.127, -0.332, 0.013);
      part(g, 'box', sandstone, 0.022, h - 0.117, 0.034, side * 0.122, (h + 0.1) / 2, -0.344);
    }
    const groundFloor = lampEnd(g, light);
    part(g, 'box', signal, 0.323, 0.021, 0.044, 0, h - 0.039, -0.334);
    for (let i = 0; i < (level === 1 ? 2 : 3); i++) {
      const x = -0.341 + (i % 2) * 0.121,
        y = i === 2 ? 0.27 : 0.164;
      part(g, 'box', i % 2 ? copper : sandstone, 0.114, 0.106, 0.107, x, y, -0.284);
      part(g, 'box', pine, 0.021, 0.11, 0.112, x, y, -0.284);
    }
    if (level === 1) {
      for (const x of [0.222, 0.349]) {
        part(g, 'cyl', pine, 0.056, 0.124, 0.056, x, 0.172, -0.278);
        part(g, 'cyl', iron, 0.058, 0.03, 0.058, x, 0.179, -0.278);
      }
    } else {
      part(g, 'box', tar, 0.097, 0.09, 0.112, 0.381, 0.154, -0.267);
      part(g, 'box', signal, 0.046, 0.552, 0.048, 0.381, 0.43, -0.267);
      part(g, 'box', signal, 0.356, 0.038, 0.044, 0.286, 0.633, -0.267);
      beam(g, signal, 0.381, 0.449, -0.267, 0.211, 0.629, -0.267, 0.027);
      part(g, 'box', tar, 0.092, 0.093, 0.075, 0.438, 0.635, -0.267);
      part(g, 'box', light, 0.043, 0.037, 0.079, 0.438, 0.635, -0.267);
      part(g, 'box', tar, 0.009, 0.364, 0.009, 0.131, 0.449, -0.267);
      part(g, 'box', sandstone, 0.103, 0.102, 0.094, 0.131, 0.223, -0.267);
      part(g, 'box', pine, 0.017, 0.106, 0.098, 0.131, 0.223, -0.267);
    }
    if (level === 3) {
      part(g, 'drum', zinc, 0.104, 0.492, 0.104, -0.139, 0.657, -0.467);
      part(g, 'cyl', patina, 0.156, 0.053, 0.156, -0.139, 0.769, -0.467);
      part(g, 'cyl', light, 0.122, 0.092, 0.122, -0.139, 0.837, -0.467);
      part(g, 'cone', slate, 0.16, 0.122, 0.16, -0.139, 0.937, -0.467);
      part(g, 'box', signal, 0.024, 0.123, 0.024, -0.139, 1.013, -0.467);
    }
    return groundFloor;
  }
  function setPips(v) {
    const n = v.b.level;
    v.level = n;
    v.pipStart = -1;
    if (v.extras) {
      disposeBaked(v.extras);
      v.g.remove(v.extras);
    }
    v.extras = new THREE.Group();
    v.g.add(v.extras);
    const stop = v.b.type === 'station' || v.b.type === 'storehouse';
    if (stop) {
      // Failed power leaves a working halt or store. Darken the electrified additions only.
      const build = v.b.type === 'station' ? passengerStop : freightStop,
        base = build(v.extras, n),
        full = lampEnd(v.extras, glow(0xffcf86));
      v.lampTier = v.b.type === 'station' ? S.stnTier : S.tierOfStore;
      v.lampEnds = [0, n === 1 ? full : base, full, full];
    } else if (v.b.type === 'pad') {
      // Upgrades add pressurised service tanks beside the approach. The
      // launch deck and the diameter of the vehicle stay fixed.
      const p = DIORAMA;
      for (let i = 0; i < n - 1; i++) {
        const s = i ? -1 : 1,
          x = 0.36 * s,
          z = 0.45 * s,
          h = i ? 0.42 : 0.29;
        part(v.extras, 'drum', p.iron, 0.142, 0.047, 0.142, x, 0.108, z);
        part(v.extras, 'drum', p.patina, 0.121, h, 0.121, x, 0.128 + h / 2, z);
        part(v.extras, 'dome', p.enamel, 0.118, 0.076, 0.118, x, 0.125 + h, z);
        for (const y of [0.17, 0.082 + h]) part(v.extras, 'cyl', p.signal, 0.124, 0.034, 0.124, x, y, z);
        beam(v.extras, p.copper, x, 0.22, z, x, 0.22, s * 0.265, 0.028);
        beam(v.extras, p.copper, x, 0.22, s * 0.265, x, 0.087, s * 0.265, 0.028);
      }
    } else if (v.b.type === 'habitat') {
      HABITATS.homes[Math.min(HABITATS.homes.length, n) - 1](v.extras, v.b.tile);
    } else if (v.b.type === 'dredge') {
      dredgeUpgrade(v.extras, n);
    } else if (v.b.type === 'umine') {
      // Crushing tanks sit on the slab. A generic annex would hang off
      // a marine platform or disappear into the terraced mountain.
      for (let i = 0; i < n - 1; i++) {
        const x = 0.235,
          z = -0.21 + i * 0.175,
          h = 0.36 + 0.16 * i;
        part(v.extras, 'drum', DIORAMA.zinc, 0.084, h, 0.084, x, 0.06 + h / 2, z);
        part(v.extras, 'drum', DIORAMA.signal, 0.088, 0.046, 0.088, x, h - 0.033, z);
        part(v.extras, 'dome', DIORAMA.slate, 0.079, 0.049, 0.079, x, h + 0.06, z);
      }
      if (!v.afloat && v.b.tile.terrain === 'peak') v.extras.position.y = 0.33;
    } else if (v.b.type === 'plantation' || v.b.type === 'grove') {
      for (let i = 1; i < n; i++) treeNursery(v.extras, i === 2);
    } else if (FAMILY[v.b.type] === 'industry' || ['greenhouse', 'camp', 'still'].includes(v.b.type)) {
      for (let i = 1; i < n; i++) workshopBay(v.extras, v.b.type, i === 2);
    } else if (v.b.type === 'turbine' && !v.afloat) {
      for (let i = 1; i < n; i++) {
        const x = i === 1 ? -0.315 : 0.315;
        transformer(v.extras, x, -0.154);
        beam(v.extras, DIORAMA.iron, x, 0.083, -0.154, 0, 0.083, 0, 0.04);
      }
    } else {
      // What a building gains as it is upgraded goes by its family, at two corners of its tile kept clear for it:
      // one thing at level 2, another at level 3.
      const grow = GROWS[FAMILY[v.b.type]];
      if (grow && n >= 2) grow[0](v.extras, GROW_AT[0][0], GROW_AT[0][1]);
      if (grow && n >= 3) grow[1](v.extras, GROW_AT[1][0], GROW_AT[1][1]);
    }
    if (v.fixed) v.extras.position.y = DECK_TOP;
    else if (v.b.type === 'bore' && v.b.tile.terrain === 'peak') v.extras.position.y = 0.29;
    if (stop || v.b.tile.rail) alignTrackside(v);
    bake(v.extras, [], true);
    // The stop's platform and lamps are replaced together on upgrade.
    const lamps = v.extras.children.filter(c => c.isMesh && glowMats.get(c.material.color.getHex()) === c.material);
    if (stop) {
      v.lit = lamps;
      v.on = undefined;
    } else if (!v.lampEnds && v.b.type !== 'habitat') {
      v.lit = v.lit.filter(m => m.parent === v.g).concat(lamps);
      v.on = undefined;
    }
    // a home's windows: lit when somebody lives there, and dark in a tower with no power
    v.windows = v.b.type === 'habitat' ? lamps : null;
    v.home = null;
    shadowDirty = true;
  }

  // Level marks sit on the tile or water, independent of a building's growth and turn.
  // Keep their slots packed in view order. An upgrade or removal shifts later sites.
  let pipMesh;
  const pipPose = new THREE.Object3D();
  pipPose.scale.set(0.11, 0.05, 0.11);
  function syncPips(wy, surgeY) {
    let count = 0,
      first = Infinity,
      end = 0;
    for (const v of views.values()) {
      if (v.dying) continue;
      const { x, z } = v.b.tile,
        surface = st.surge && S.awash(st, v.b.tile) ? surgeY : wy,
        height = v.afloat ? wy : Math.max(surface, v.g.position.y + (v.b.tile.v.pipLift || 0));
      if (v.pipStart !== count || v.pipY !== height) {
        v.pipStart = count;
        v.pipY = height;
        first = Math.min(first, count);
        for (let i = 0; i < v.level; i++) {
          const a = 2.1 + (i - (v.level - 1) / 2) * 0.3;
          pipPose.position.set(x + Math.cos(a) * 0.8, height + 0.04, z + Math.sin(a) * 0.8);
          pipPose.rotation.y = -a;
          pipPose.updateMatrix();
          pipMesh.setMatrixAt(count + i, pipPose.matrix);
        }
        end = count + v.level;
      }
      count += v.level;
    }
    pipMesh.count = count;
    pipMesh.visible = count > 0;
    if (end > first) {
      const attr = pipMesh.instanceMatrix;
      attr.updateRange.offset = first * 16;
      attr.updateRange.count = (end - first) * 16;
      attr.needsUpdate = true;
    }
  }

  function disposeBaked(root) {
    root.traverse(m => {
      if (m.userData.baked) m.geometry.dispose();
    });
  }
  let horizon = [],
    restoredSites;
  function buildWorld() {
    refreshDiscoveries(null);
    clearSchools();
    reefSurf = null;
    stars.length = 0;
    showIncoming(null);
    clearDecisionView();
    if (world) {
      for (const f of clusterLights) endClusterLight(f);
      scene.remove(world);
      disposeBaked(world);
      // Direct instance batches are map effects or people with private materials.
      // Ground, shoals and the horizon are nested and have their own owners.
      for (const m of world.children)
        if (m.isInstancedMesh) {
          m.dispose();
          m.material.dispose();
          if (m === slickMesh?.oil || m === slickMesh?.sheen) m.geometry.dispose();
        }
      // These objects own their materials. The shelf shares the hex geometry.
      for (const root of horizon)
        root.traverse(m => {
          if (!m.isMesh) return;
          if (m.geometry !== GEO.hex) m.geometry.dispose();
          if (m.isInstancedMesh) m.dispose();
          if (m.material.map) m.material.map.dispose();
          m.material.dispose();
        });
      world.clear();
    }
    kelpMesh = kelpChips = null;
    kelpDrifts.clear();
    regions.clear();
    dirtyMargins.clear();
    dirtyRegions.clear();
    for (const m of freshMaterials) m.dispose();
    freshMaterials.clear();
    world = new THREE.Group();
    scene.add(world);
    views.forEach(v => {
      if (v.badge) v.badge.remove();
    });
    views = new Map();
    // A returned colony is already built, including damage. A replay
    // restored at a checkpoint must not re-enact every placement at once.
    restoredSites = new Set(st.bld.map(b => b.id));
    pipMesh = new THREE.InstancedMesh(GEO.box, new THREE.MeshBasicMaterial({ color: 0xe8a33d }), st.list.length * S.MAXLVL);
    pipMesh.name = 'site levels';
    pipMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    world.add(pipMesh);
    if (ground) ground.dispose();
    ground = Ground.create(THREE, st.list.length);
    world.add(ground.group);
    let gi = 0;
    for (const t of st.list) {
      const top = topY(t);
      const decor = new THREE.Group();
      decor.position.set(t.x, top, t.z);
      // gi: which instance of the ground this tile is; turn: which of six ways its painted top faces
      t.v = { gi: gi++, turn: Math.floor(hash(t, 43) * 6), decor, wet: t.flooded ? 1 : 0, tint: new THREE.Color(1, 1, 1), kind: 'meadow' };
      ground.place(t.v.gi, t.x, t.z, top, footOf(t), t.v.turn);
      {
        const k = new THREE.Mesh(GEO.hex, stainMat[0]);
        k.scale.set(1.03, 0.004, 1.03);
        k.position.set(t.x, 0, t.z);
        k.renderOrder = 3; // always drawn over the sea, never sorted against it: its edge must not move with the camera
        k.visible = false;
        t.v.foul = k;
      }
      registerDecor(t);
      world.add(decor);
    }
    for (const t of st.list) {
      decorate(t);
    }
    for (const material of seaMats) material.dispose();
    water = new THREE.Mesh(
      GEO.hex,
      // the swell is on the surface only: the sides of the sea are plain, or the pattern would be dragged down them in stripes
      (seaMats = [null, swell(), swell()].map(
        map =>
          new THREE.MeshPhongMaterial({
            color: 0x2f86a6,
            map,
            transparent: true,
            opacity: map ? 0.62 : 0.8,
            shininess: 20,
            specular: 0x1c3a44,
            depthWrite: false,
            flatShading: true,
          }),
      )),
    );
    seaMats[1].onBeforeCompile = oceanSurface;
    water.receiveShadow = true;
    water.rotation.y = Math.PI / 6;
    water.renderOrder = 2;
    world.add(water);
    horizon = [mistRing(14.1 * WIDE), shelf()];
    world.add(...horizon);
    surgeFoam = surgeWater = null;
    hazardMeshes = {};
    seaPrev = st.sea;
    seaVis = st.sea + (st.surge || 0);
    darkK = st.ev.active?.id === 'eclipse' ? 1 : 0;
    stormK = stormOn() ? 1 : 0;
    seaSpeed = 0;
    sel = null;
    hover = null;
    launching = null;
    acc = 0;
    tool = null;
    sigTools = '';
    sigCol = '';
    sigCard = '';
    clearOverlay();
    for (const fx of fxList) if (fx.m) fx.m.material.dispose();
    fxList = [];
    worked.clear();
    lastNet = {};
    $('labels').innerHTML = '';
    cluSig = 'x';
    cluLabels = [];
    for (const el of [...$('toasts').querySelectorAll('.toast')]) el.remove(); // the research card stays in the column, hidden
    climQ = [];
    climCur = null;
    reach = new Map();
    $('climAlert').hidden = true;
    for (const id of ['endVeil', 'boardVeil', 'techVeil']) $(id).classList.remove('show');
  }
  function newGame(s, map) {
    seed = s;
    mapId = map || mapId;
    if (store)
      try {
        store.setItem(MAP_KEY, mapId);
      } catch (e) {
        /* fine */
      }
    repEnd();
    st = S.create(seed, mapId);
    notes = { miles: {}, scored: false };
    devSync();
    buildWorld();
    jrnReset();
    firstBorn = true;
    logLine('An untouched island. Nobody is here yet.');
    cat = 'Town';
    renderInsp();
    hud(true);
    save();
  }
  // the dev panel follows the run: a saved run in dev mode comes back with it on
  function devSync() {
    $('devPanel').classList.toggle('show', !!st.dev);
    $('devPanel').querySelector('[data-dev="free"]').checked = !!(st.dev && st.dev.free);
    $('devPanel').querySelector('[data-dev="full"]').checked = !!(st.dev && st.dev.full);
    $('devPanel').querySelector('[data-dev="big"]').checked = !!(st.dev && st.dev.big);
  }
  function loadGame() {
    const raw = store && store.getItem(SAVE_KEY),
      s = raw && S.deserialize(raw);
    if (!s || s.over) return false;
    st = s;
    tapeResume(raw);
    notes = S.savedNotes(raw);
    seed = st.seed;
    devSync();
    buildWorld();
    jrnReset();
    firstBorn = st.stats.born === 0;
    logLine('You return to the island.');
    renderInsp();
    hud(true);
    return true;
  }

  /*JOURNAL*/
  // ---------- the journal's lines, toasts ----------
  // What kind of thing each event of the rules is, for the journal's filters. Anything not named is the colony's.
  const KIND_OF = {
    world:
      'flood parched burned spread grown reseeded landwork early reopen seeded spill meltdown hot withered dieback herdSick herdGone fishedOut healed kelpDied shoalMoved poisoned tip silted reclaimed felled',
    research: 'researched',
    events: 'decision forecast weather meteor incoming wrecked rebuilt found renown mark sail resolved log note',
  };
  const kindOf = {};
  for (const k in KIND_OF) for (const ty of KIND_OF[k].split(' ')) kindOf[ty] = k;
  let evKind = null, // what kind of event is being told, while the rules' events are read
    evTone = '';
  function logLine(text, kind, tone) {
    journal(text, kind || evKind || 'colony', tone || evTone, evTile);
  }
  // an alert chip takes you to what it is about: a site, the colony drawer, research, or the right group in the tray
  $('alerts').onpointerdown = ev => {
    const b = ev.target.closest('[data-go]');
    if (!b) return;
    const go = b.dataset.go;
    snd('tick');
    if (go[0] === 't') {
      const t = st.list[+go.slice(1)];
      if (t) {
        cam.target.x = t.x;
        cam.target.z = t.z;
        setTool(null);
        sel = t;
        renderInsp();
        pulse(t, 0xffcf86);
      }
    } else if (go === 'c') toggleColony(true);
    else if (go === 'r') $('techBtn').click();
    else if (go[0] === 'k') catKey(go[1].toLowerCase());
    else if (go === 'g') startGiving();
  };
  // The stack holds three. When it is full the oldest plain notice goes first: one that says where something happened
  // (it carries 'Show me') stays while there is anything else to drop, so a burst cannot push it out before it is seen.
  function trimToasts(box) {
    const notes = () => [...box.children].filter(e => e.classList.contains('toast'));
    while (notes().length > NEWS_MAX) {
      const old = notes().slice(1).reverse();
      (old.find(e => !e.classList.contains('go')) || old[0]).remove();
    }
  }
  // News: a note in the top-right column stays about ten seconds, holds still while the pointer rests on it, and goes at once on
  // its ×. It is short because the journal keeps everything; a reward stays a little longer.
  const NEWS_MAX = 3,
    TOAST_SECS = 10,
    REWARD_SECS = 14;
  function linger(el, secs) {
    let left = (secs || TOAST_SECS) * 1000,
      from = performance.now(),
      timer = 0;
    const go = () => {
      el.classList.add('out');
      setTimeout(() => el.remove(), 600);
    };
    const run = () => {
      from = performance.now();
      timer = setTimeout(go, left);
    };
    el.addEventListener('pointerenter', () => {
      clearTimeout(timer);
      left = Math.max(1500, left - (performance.now() - from));
    });
    el.addEventListener('pointerleave', run);
    const x = document.createElement('button');
    x.className = 'tx';
    x.setAttribute('aria-label', 'Dismiss');
    x.title = 'Dismiss';
    x.textContent = '×';
    x.onclick = e => {
      e.stopPropagation();
      clearTimeout(timer);
      el.remove();
    };
    el.appendChild(x);
    run();
  }
  // What kind of news it is, as a small mark at its head: the world, the colony, research or an event. The journal uses the same.
  const KIND_ICON = {
    world: 'M2 9c2.500-2.500 5-2.500 7.500 0s5 2.500 7.500 0 5-2.500 5 0M2 15c2.500-2.500 5-2.500 7.500 0s5 2.500 7.500 0 5-2.500 5 0',
    colony: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2 20c0-3.3 2.7-6 6-6s6 2.700 6 6M17 11a2.500 2.500 0 1 0 0-5M17 14c2.800 0 5 2.200 5 5',
    research: 'M9 3h6M10 3v6L5 19a1 1 0 0 0 1 2h12a1 1 0 0 0 1-2l-5-10V3',
    events: 'M5 21V4h12l-2.500 4 2.500 4H5',
  };
  const kindMark = k => `<svg class="ki" viewBox="0 0 24 24" aria-hidden="true"><path d="${KIND_ICON[k] || KIND_ICON.colony}"/></svg>`;
  // A headline and the rest: the first sentence (or what comes before a colon) is read at a glance, the rest is there for who
  // wants it. Firsts that land together keep a line each.
  function headline(el, text) {
    const m = /^(.+?[.!?:])(\s+)(.+)$/s.exec(text);
    if (!m) return void (el.textContent = text);
    const b = document.createElement('b'),
      sm = document.createElement('small');
    b.textContent = m[1];
    sm.textContent = m[3];
    el.append(b, ' ', sm);
  }
  function toast(text, kind, cat) {
    const box = $('toasts'),
      el = document.createElement('div');
    cat = cat || evKind || (kind === 'mile' ? 'colony' : '');
    el.className = 'toast ' + (kind || '') + (cat ? ' k-' + cat : '');
    if (cat) el.insertAdjacentHTML('afterbegin', kindMark(cat));
    const tt = document.createElement('span');
    tt.className = 'tt';
    if (kind === 'mile') tt.textContent = text;
    else headline(tt, text);
    el.appendChild(tt);
    box.prepend(el);
    snd(kind === 'bad' ? 'bad' : kind === 'good' ? 'good' : kind === 'warn' ? 'warn' : null, true);
    trimToasts(box);
    linger(el);
  }
  // A notice about a place: the toast can be clicked to go there, and the tile wears a beacon for a while.
  let evTile = null,
    camGo = null,
    beacons = [];
  const fly = t => {
    camGo = { x: t.x, z: t.z };
    pulse(t, 0xffcf86);
    pulse(t, 0xffcf86, 0.25);
    // going to a decision's tile opens its card, where the choices are; a tool in hand is left alone
    if (onTile(st.dilemma) && st.dilemma.ti === t.i && !tool) {
      sel = t;
      renderInsp();
    }
  };
  // The director. When something happens at a place, make sure the place can be seen: if it is already on screen the
  // camera stays where it is and only the tile is marked; if not, it glides there. It never takes the camera from a
  // hand that is using it (a tool held, a drag, the fastest speeds), it gives way the moment the player moves, and when
  // a decision is settled it goes back to exactly where the player had it, unless they have moved since.
  const DIRECT = { edge: 0.72, top: 0.62, hold: 7 }; // how near the screen's edge still counts as in view; seconds before going home with no card
  let directed = null; // { home: {x,z}, set: {x,z}, until, card }
  const inView = t => {
    proj.set(t.x, topY(t) + 0.3, t.z).project(camera);
    return proj.z < 1 && Math.abs(proj.x) < DIRECT.edge && proj.y < DIRECT.top && proj.y > -0.45;
  };
  const camMoved = () => !!directed && !camGo && Math.hypot(cam.target.x - directed.set.x, cam.target.z - directed.set.z) > 0.2;
  function direct(t, card, word) {
    if (!t || !started) return;
    beacon(t, card ? 20 : 10, word);
    pulse(t, 0xffcf86);
    if (tool || down || pinch || speed > 4 || inView(t)) return;
    if (!directed) directed = { home: { x: cam.target.x, z: cam.target.z } };
    else if (camMoved()) directed.home = { x: cam.target.x, z: cam.target.z }; // the player took it: this is home now
    directed.set = { x: t.x, z: t.z };
    directed.until = time + DIRECT.hold;
    directed.card = !!card || !!directed.card;
    camGo = { x: t.x, z: t.z };
  }
  function directHome() {
    if (!directed) return;
    if (!camMoved()) camGo = directed.home;
    directed = null;
  }
  function animDirect() {
    if (!directed) return;
    if (camMoved())
      directed = null; // the player has it
    else if (!directed.card && time > directed.until) directHome();
  }
  // The pointer: one at a time, to where something has happened. Over the tile it is a slim pin that drops in and
  // settles; when the tile is off screen it is a small chevron at the edge of the view with a word or two on it, which
  // can be clicked to go there. A new one takes the place of the old; pointing at the tile, or selecting it, lets it go.
  function beacon(t, secs, word, hold) {
    if (!t) return;
    const old = beacons.find(b => b.t === t);
    // Returning to a fading pin also replaces the current one. Refreshing
    // an open decision every frame should leave other notices alone.
    if (!old || !hold) {
      for (const b of beacons) if (b !== old && !b.hold) b.until = Math.min(b.until, time + 0.25);
    }
    if (old) {
      old.until = Math.max(old.until, time + secs);
      old.hold = !!hold;
      if (word) old.el.querySelector('b').textContent = old.word = word;
      return;
    }
    const el = document.createElement('div');
    el.className = 'beacon in';
    el.innerHTML = '<i></i><b></b>';
    el.querySelector('b').textContent = word || '';
    el.onclick = () => fly(t);
    $('labels').appendChild(el);
    beacons.push({ t, el, until: time + secs, born: time, word: word || '', hold: !!hold });
  }
  const note = (text, kind) => {
    logLine(text, null, kind);
    toast(text, kind, evKind || 'colony');
    if (evTile) {
      const el = $('toasts').firstElementChild,
        t = evTile;
      el.classList.add('go');
      el.title = 'Show me';
      el.querySelector('.tx').insertAdjacentHTML('beforebegin', '<span class="caps">Show me ›</span>');
      el.onclick = () => fly(t);
      beacon(t, 14);
    }
  };
  // Something earned: what kind of thing, its name, what it gives, and the number if there is one. It stays longer than a plain toast.
  function reward(kind, title, sub, big) {
    const box = $('toasts'),
      el = document.createElement('div');
    el.className = 'toast won';
    el.innerHTML = `<div><span class="caps">${esc(kind)}</span><b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</div>${big ? `<span class="big">${esc(big)}</span>` : ''}`;
    box.prepend(el);
    trimToasts(box);
    linger(el, REWARD_SECS);
  }
  // Research done: a small card under the research button. One line for each new thing, saying what it is for; a click on
  // one puts it in hand. It goes by itself after a while, or with its ×.
  let doneAt = 0;
  function showDone(id) {
    const el = $('done'),
      t = TECH[id],
      un = Object.keys(DEFS)
        .filter(k => DEFS[k].tech === id)
        .concat(Object.keys(LW).filter(k => LW[k].tech === id));
    const first = text => (/^(?:.*?[.!?](?=\s|$))/.exec(text || '') || [text || ''])[0];
    el.innerHTML =
      `<button class="x" aria-label="Close">×</button><span class="caps">Research complete</span><h3>${esc(t.name)}</h3>` +
      (un.length
        ? un
            .slice(0, 3)
            .map(
              k =>
                `<button class="un" data-t="${k}" title="Pick it up"><svg viewBox="0 0 24 24"><path d="${ICON[k] || ''}"/></svg><b>${esc((LW[k] || DEFS[k]).name)}</b><small>${esc(first(gistOf(k, (LW[k] || DEFS[k]).blurb)))}</small></button>`,
            )
            .join('')
        : `<p>${esc(first(t.blurb))}</p>`);
    el.hidden = false;
    $('toasts').prepend(el); // news goes in the news column, where it covers none of the panels on the left
    clearTimeout(doneAt);
    doneAt = setTimeout(() => (el.hidden = true), 12000);
  }
  $('done').addEventListener('click', e => {
    const b = e.target.closest('[data-t]');
    if (b) setTool(b.dataset.t);
    $('done').hidden = true;
  });

  // ---------- climate warnings: a card in the middle of the screen, one at a time ----------
  const CLIM_LIFE = 7,
    HEAT = '☀',
    SEA = '≋';
  const EDGE = { bad: 'rgba(232,112,90,.75)', warn: 'rgba(232,163,61,.6)', sea: 'rgba(111,195,224,.65)' };
  // key: warn once (kept in the save); kind: bad, warn or sea. Only a moment that changes the game's course takes the middle of
  // the screen; the rest is news in the top-right column. A tile makes it news about a place, with Show me.
  function climate(key, kind, title, text, icon, moment = true, tile = null) {
    if (key) {
      if (notes.miles[key]) return;
      notes.miles[key] = 1;
    }
    if (!moment) {
      const was = evTile;
      evTile = tile;
      const k = evKind;
      evKind = 'world';
      note(`${title}. ${text}`, kind === 'sea' ? 'warn' : kind);
      evTile = was;
      evKind = k;
      return;
    }
    logLine(`${title}. ${text}`, 'world', kind === 'sea' ? 'warn' : kind);
    if (climQ.some(c => c.title === title)) return;
    climQ.push({ kind, title, text, icon: icon || (kind === 'sea' ? SEA : HEAT) });
    if (climQ.length > 3) climQ.shift();
    if (!climCur) nextClim();
  }
  function nextClim() {
    const el = $('climAlert'),
      c = climQ.shift();
    climCur = c || null;
    if (!c) {
      el.hidden = true;
      return;
    }
    el.className = c.kind;
    el.hidden = false;
    el.querySelector('.ico').textContent = c.icon;
    el.querySelector('.caps').textContent = c.title;
    el.querySelector('p').textContent = c.text;
    el.style.setProperty('--life', CLIM_LIFE + 's');
    for (const n of [el, el.querySelector('i')]) {
      n.style.animation = 'none';
      void n.offsetWidth;
      n.style.animation = '';
    }
    const e = $('edge');
    e.style.setProperty('--edge', EDGE[c.kind]);
    e.classList.remove('go');
    void e.offsetWidth;
    e.classList.add('go');
    climT = performance.now() + CLIM_LIFE * 1000;
  }
  function dropClim() {
    const el = $('climAlert');
    if (!climCur || el.classList.contains('out')) return;
    el.classList.add('out');
    setTimeout(nextClim, 450);
  }
  $('climAlert').onclick = dropClim;
  // which buildings are doing the warming, in a few words
  // The gauge: what is heating the world, as shares of everything that warms it.
  const NOTCHES = 40;
  let litWas = -1,
    hiTypes = null,
    hiUntil = 0;
  const notchCol = k => {
    const f = k / (NOTCHES - 1);
    return f < 0.3 ? '#e9c15a' : f < 0.6 ? '#f09a4a' : f < 0.8 ? '#ee7448' : '#e5503f';
  };
  function heatParts(w) {
    const by = {};
    for (const b of st.bld) {
      const d = DEFS[b.type];
      if (!d.warm) continue;
      by[b.type] = (by[b.type] || 0) + d.warm * b.level * b.out * (S.FIRE[b.type] ? Math.max(0.1, b.load || 0) : 1);
    }
    const list = Object.entries(by)
      .filter(e => e[1] > 0)
      .map(([ty, v]) => ({ v, label: plural(DEFS[ty].name), types: [ty], icon: ICON[ty] }));
    if (w.people > 0) list.push({ v: w.people, label: 'People', types: ['habitat'], icon: ICON.habitat });
    if (w.feedback > 0)
      list.push({
        v: w.feedback,
        label: 'The planet itself',
        types: [],
        icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
      });
    const total = list.reduce((a, x) => a + x.v, 0);
    return total > 0
      ? list
          .sort((a, b) => b.v - a.v)
          .slice(0, 3)
          .map(x => ({ ...x, share: Math.round((x.v / total) * 100) }))
          .filter(x => x.share >= 5)
      : [];
  }
  const plural = name => (/s$/.test(name) ? name : /[^aeiou]y$/.test(name) ? name.slice(0, -1) + 'ies' : name + 's');
  $('seedBtn').onclick = () => {
    if (S.seedClouds(st)) {
      drainEvents();
      hud(true);
    }
  };
  $('heatChips').onclick = ev => {
    const b = ev.target.closest('[data-h]');
    if (!b) return;
    hiTypes = new Set(b.dataset.h.split(',').filter(Boolean));
    hiUntil = performance.now() + 4500;
    snd('tick');
    for (const s of st.bld) if (hiTypes.has(s.type)) pulse(s.tile, 0xff8a5c);
  };
  function heatCauses(w) {
    const by = {};
    for (const b of st.bld) {
      const d = DEFS[b.type];
      if (!d.warm) continue;
      const x = by[b.type] || (by[b.type] = { n: 0, v: 0 });
      x.n++;
      x.v += d.warm * b.level * b.out * (S.FIRE[b.type] ? Math.max(0.1, b.load || 0) : 1);
    }
    const plural = (n, name) => {
      name = name.toLowerCase();
      return n === 1 ? `your ${name}` : `${n} ${/s$/.test(name) ? name : /[^aeiou]y$/.test(name) ? name.slice(0, -1) + 'ies' : name + 's'}`;
    };
    const top = Object.entries(by)
      .filter(e => e[1].v > 0)
      .sort((a, b) => b[1].v - a[1].v)
      .slice(0, 2);
    const parts = top.map(([ty, x]) => ({ v: x.v, text: plural(x.n, DEFS[ty].name) }));
    if (w && w.people > (parts[1] ? parts[1].v : 0))
      parts.splice(parts.length > 1 ? 1 : parts.length, 1, { v: w.people, text: 'your people' });
    const names = parts.sort((a, b) => b.v - a.v).map(p => p.text);
    return names.length ? names.join(' and ') : '';
  }
  // the ground the sea will take within `horizon` seconds at its current pace: a tile goes when the sea clears it and a wet path to it
  function tideReach(horizon) {
    const out = new Map();
    if (seaSpeed <= 0.0005) return out;
    const lim = st.sea + seaSpeed * horizon,
      need = new Map();
    for (let grow = true; grow;) {
      grow = false;
      for (const t of st.list) {
        if (t.flooded) continue;
        const f = S.floodLevel(t);
        if (f > lim) continue;
        let best = Infinity;
        for (const n of S.nbrs(st, t)) best = Math.min(best, S.isWater(n) ? st.sea : need.has(n) ? need.get(n) : Infinity);
        if (best === Infinity) continue;
        const v = Math.max(f, best);
        if (!(need.get(t) <= v)) {
          need.set(t, v);
          grow = true;
        }
      }
    }
    need.forEach((v, t) => out.set(t, Math.max(0, (v - st.sea) / seaSpeed)));
    return out;
  }
  function climateWatch(W, rate, w) {
    reach = tideReach(120);
    if (!started || st.over) return { hot: false, wet: false };
    let hot = W >= S.TIP2 || rate > 4;
    // thresholds coming up
    S.THRESHOLDS.forEach((T, n) => {
      const k = 'cw-near' + n;
      if (W >= T.at) return;
      if (notes.miles[k] && W < T.at - 10) delete notes.miles[k];
      const eta = rate > 0.15 ? ((T.at - W) / rate) * 60 : Infinity;
      if (eta < 120) hot = true;
      if (eta < 120 || T.at - W < 4)
        climate(
          k,
          n ? 'bad' : 'warn',
          `${T.name} ahead`,
          `${eta < Infinity ? `About ${fmtT(eta)} away at this pace. ` : 'Close now. '}${T.desc}`,
          null,
          false, // news; passing it is the moment
        );
    });
    // warming fast, and what is doing it
    if (notes.miles['cw-fast'] && rate < 2) delete notes.miles['cw-fast'];
    if (rate > 4 && W < S.TIP2) {
      const c = heatCauses(w);
      climate(
        'cw-fast',
        'warn',
        'The world is warming fast',
        (c ? `Most of it comes from ${c}. ` : '') + 'Forest, marsh and cleaner industry slow it.',
        null,
        false,
      );
    }
    // buildings the sea will reach soon
    const soon = [];
    reach.forEach((eta, t) => {
      if (t.b && eta < 75 && !notes.miles['cw-sea' + t.b.id]) {
        notes.miles['cw-sea' + t.b.id] = 1;
        soon.push([t.b, eta]);
      }
    });
    if (soon.length) {
      soon.sort((a, b) => a[1] - b[1]);
      const [b, eta] = soon[0],
        home = soon.some(([x]) => ['habitat', 'pad'].includes(x.type));
      const what = `your ${DEFS[b.type].name.toLowerCase()}` + (soon.length > 1 ? ` and ${soon.length - 1} more` : '');
      const fix = S.has(st, LW.levee.tech) ? ' A sea wall or raised ground can hold it back.' : '';
      // The first time, it is a moment. After that it is news only when homes or the pad are next, and the journal, the
      // sea's dot and the tiles marked on the map carry the rest. The card stays up a while, so a countdown of a few seconds
      // would soon be wrong: that close, it is just about to.
      const first = !notes.miles['sea-first'];
      notes.miles['sea-first'] = 1;
      const words = eta < 20 ? `It is about to reach ${what}.${fix}` : `It reaches ${what} in about ${fmtT(eta)}.${fix}`;
      if (first || home) climate(null, home ? 'bad' : 'sea', 'The sea is coming', words, SEA, first, b.tile);
      else logLine(`The sea is coming. ${words}`, 'world', 'warn');
    }
    let wet = false;
    reach.forEach((eta, t) => {
      if (t.b && eta < 75) wet = true;
    });
    return { hot, wet };
  }
  let firstBorn = true;
  function drainEvents() {
    try {
      drainEvents0();
    } finally {
      evTile = null;
      evKind = null;
    }
  }
  function drainEvents0() {
    let floods = 0,
      banks;
    const lost = [];
    for (const e of st.events) {
      evTile = e.tile || (e.b && e.b.tile) || null; // where this happened, if it happened somewhere
      evKind = kindOf[e.type] || 'colony';
      if (e.type === 'flood') {
        const t = e.tile;
        decorate(t); // removes the dry props and updates the sand on both sides
        // A single rise can consume a whole inlet. Rebuild each surviving
        // bank once, keeping existing sea life and unrelated river meshes.
        banks ??= new Set();
        for (const n of S.nbrs(st, t)) {
          if (!n?.v || n.flooded) continue;
          // Water geometry changes at links and outlets. Walls, rails and
          // docks can also turn to face a newly opened edge.
          const link = t.river || t.terrain === 'lake' || n.down === t.i;
          if (!freshAt(n) || link || n.levee || n.rail || railStop(n) || n.b?.type === 'dock') banks.add(n);
        }
        snd('flood');
        if (e.b) {
          lost.push(e.b);
          const v = views.get(e.b.id);
          if (v) {
            v.sinking = true;
            v.dying = 0.001;
          }
        } else if (e.tile.river) logLine('Salt water pushes up the river.');
        else floods++;
        if (sel === e.tile) renderInsp();
      } else if (e.type === 'removed') {
        const v = views.get(e.b.id);
        if (v) v.dying = 1;
        markWorked(e.b.tile, 'site');
        decorate(e.b.tile);
        rangeAround(e.b.tile);
        if (e.b.type === 'station' || e.b.type === 'storehouse') for (const n of S.nbrs(st, e.b.tile)) if (n?.v && n.rail) decorate(n);
      } else if (e.type === 'death')
        note(
          e.cause === 'starved'
            ? 'A colonist starves.'
            : e.cause === 'sick'
              ? e.n > 1
                ? `The fever takes ${e.n} people.`
                : 'The fever takes someone.'
              : e.cause === 'buried'
                ? 'A colonist is lost under the hill.'
                : 'A colonist dies without shelter.',
          'bad',
        );
      else if (e.type === 'born') {
        if (firstBorn) {
          firstBorn = false;
          logLine('A child is born. More will come while there is room and food.');
        }
      } else if (e.type === 'parched') {
        decorate(e.tile);
        logLine('A meadow dries to dust.');
      } else if (e.type === 'burned') {
        decorate(e.tile);
        logLine(e.ctl ? 'A controlled burn leaves ash.' : 'A forest burns to ash.');
      } else if (e.type === 'spread') logLine('The fire jumps to the next forest.');
      else if (e.type === 'reseeded') {
        decorate(e.tile);
        logLine('Seed has taken in the spent ash: saplings are coming up.');
      } else if (e.type === 'grown') {
        decorate(e.tile);
        logLine('Saplings have grown into forest.');
      } else if (e.type === 'consumed') {
        if (e.kind === 'forest') markWorked(e.tile, 'felled');
        reshape(e.tile);
        pulse(e.tile, 0xffcf86);
        refreshOverlay();
      } else if (e.type === 'planted') {
        decorate(e.tile);
        snd('land');
      } else if (e.type === 'scrapped') {
        decorate(e.tile);
      } else if (e.type === 'redraw') {
        // A newly arrived herd has a pulsed redraw. A normal reload or a
        // change of pasture keeps the animals in their grazing positions.
        if (e.pulse && e.tile.feat === 'herd' && !e.tile.v.herd) e.tile.v.herdArrival = time;
        reshape(e.tile);
        reshore(e.tile);
        if (e.pulse) pulse(e.tile, 0xffcf86);
      } else if (e.type === 'landwork') {
        if (WORKED[e.id]) markWorked(e.tile, e.id);
        reshape(e.tile);
        reshore(e.tile);
        snd('land');
        pulse(e.tile, e.id === 'marsh' ? 0xa6d382 : 0xcfcabb);
        if (e.id !== 'breach') {
          logLine(
            {
              marsh: 'Reeds go in along the shore. They take hold in two minutes.',
              levee: 'A sea wall goes up.',
              fill:
                e.tile.terrain === 'sea'
                  ? `The sea bed is raised: ${S.DEPTH_NAME[S.depthOf(e.tile)].toLowerCase()} now.`
                  : 'The ground is raised by one.',
              channel: 'Fresh water runs down the new channel. It is river now.',
              unriver: 'The water is filled in. What it fed has run dry.',
              level: 'The ground comes down a step.',
              irrigate: 'Water is led onto the dry ground. It is meadow now.',
              pond: 'A pond is dug. Fresh water for what stands beside it.',
              reclaim: 'Stone and soil go into the marsh. It will carry a building in five minutes.',
              rail: 'A tile of track goes down.',
              remediate: 'Crews begin digging out the polluted ground. Five minutes.',
              reef: 'A reef is sunk. Fish will find it.',
              platform: 'A platform stands in the sea, ready for a rig, a dredge, a uranium mine, a turbine or a substation.',
              kelp: 'Kelp goes in.',
              plant: 'Saplings go in.',
            }[e.id] || `${LW[e.id].name}.`,
          );
          floater(e.tile, LW[e.id].name, 'good');
        }
        refreshOverlay();
      } else if (e.type === 'resolved') {
        sigCard = '';
        for (const b of beacons) if (b.t === e.tile) b.until = Math.min(b.until, time + 0.25); // answered: its pin goes with the card
        directHome();
        if (e.id === 'traders') shipLeave();
      } else if (e.type === 'cleared') {
        if (e.wood) floater(e.tile, `+${e.wood} timber`, 'good');
      } else if (e.type === 'built') {
        if (e.wood) floater(e.b.tile, `+${e.wood} timber from the forest`, 'good');
        decorate(e.b.tile);
        rangeAround(e.b.tile);
        if (e.b.type === 'station' || e.b.type === 'storehouse') for (const n of S.nbrs(st, e.b.tile)) if (n && n.v && n.rail) decorate(n); // track turns to meet it
      } else if (e.type === 'silted') {
        reshape(e.tile);
        pulse(e.tile, 0xa6d382);
        note('A marsh has silted up into meadow, one higher than it was.', 'good');
      } else if (e.type === 'early') {
        const E = S.EARLY[e.i];
        if (e.up) {
          snd('early');
          note(`${E.name}. ${E.desc}`, 'warn');
        } else note(`${E.name}: over, as the world cools.`, 'good');
      } else if (e.type === 'reopen') {
        note('The world has been dragged back from the point of no return.', 'good');
        snd('combo');
      } else if (e.type === 'seeded') {
        note('The clouds are seeded. The warming holds still for five minutes.', 'good');
      } else if (e.type === 'spill') {
        // oil on the water: a dark ring runs out over every tile it has reached
        for (const n of st.list)
          if ((n.slick || 0) > SLICK.show && Math.hypot(n.x - e.tile.x, n.z - e.tile.z) < 6)
            pulse(n, 0x2a2030, Math.hypot(n.x - e.tile.x, n.z - e.tile.z) * 0.12);
        beacon(e.tile, 8);
        snd('spill');
        note(e.text, 'bad');
      } else if (e.type === 'meltdown') {
        for (const n of [e.tile].concat(S.nbrs(st, e.tile)))
          if (n) {
            reshape(n);
            pulse(n, 0xb6f06a);
          }
        const mv = views.get(e.b.id);
        if (mv) mv.dying = 1;
        snd('meltdown');
        note('Meltdown. The reactor is gone, and the ground around it is poisoned for good.', 'bad');
      } else if (e.type === 'hot') {
        note(`A reactor has lost its water. It melts down in ${S.REACTOR.grace} seconds unless the water comes back.`, 'bad');
      } else if (e.type === 'reclaimed') {
        reshape(e.tile);
        pulse(e.tile, 0xa6d382);
        note('The reclaimed marsh has settled. It is open ground now.', 'good');
      } else if (e.type === 'landed') {
        note(`The first habitat stands. ${S.ARRIVE} of you, ${S.RATIONS} food, and a quiet island.`, 'good');
      } else if (e.type === 'felled') {
        decorate(e.tile);
        logLine('A forest is cut to the last tree.');
      } else if (e.type === 'withered') {
        decorate(e.tile);
        for (const n of S.nbrs(st, e.tile)) if (n && n.v) decorate(n); // their edges with it
        pulse(e.tile, 0xc0a56f);
        note(`A ${e.was} dies under pollution. Bare ground now: nothing grows on it.`, 'bad');
      } else if (e.type === 'dieback') {
        decorate(e.tile);
        note('A forest dies in polluted air.', 'bad');
      } else if (e.type === 'herdSick') {
        decorate(e.tile);
        note('A herd dies on polluted ground.', 'bad');
      } else if (e.type === 'herdGone') {
        decorate(e.tile);
        note('The last of a herd is slaughtered.', 'warn');
      } else if (e.type === 'fishedOut') {
        decorate(e.tile);
        note('A shoal is fished out.', 'warn');
      } else if (e.type === 'healed') {
        decorate(e.tile);
        pulse(e.tile, 0x9be08a);
        note(e.tile.scar ? 'The ground is cleaned as far as scarred ground can be.' : 'The ground is clean again.', 'good');
      } else if (e.type === 'shoalMoved') {
        migrateSchool(e);
        if (e.why === 'foul') {
          pulse(e.to, 0x7fb8d8);
          note('A shoal leaves polluted water for cleaner water beside it.', 'warn');
        }
      } else if (e.type === 'kelpSpread' || e.type === 'kelpCut') {
        loosenKelp(e);
      } else if (e.type === 'kelpDied') {
        loosenKelp(e);
        decorate(e.tile);
        note(e.dredge ? 'Silt from the dredge smothers the kelp beside it.' : 'A kelp forest dies in the polluted sea.', 'bad');
      } else if (e.type === 'poisoned') {
        decorate(e.tile);
        note(
          e.tile.reef
            ? e.heat
              ? 'The sea is too warm. A reef has died, and its fish with it. Its rubble can be sunk again for half.'
              : 'A reef dies in polluted water. Its rubble can be sunk again for half.'
            : e.heat
              ? 'The sea is too warm. A shoal is gone.'
              : 'A shoal dies in polluted water.',
          'bad',
        );
      } else if (e.type === 'spill') {
        pulse(e.tile, 0x2b2420);
        pulse(e.tile, 0x2b2420, 0.3);
      } else if (e.type === 'spent') {
        decorate(e.tile);
        pulse(e.tile, 0xffcf86);
        pulse(e.tile, 0xffcf86, 0.4);
        note(`The ${(e.b ? DEFS[e.b.type].name : 'mine').toLowerCase()} has used up its deposit. Remove it to free its crew.`, 'warn');
      } else if (e.type === 'left') note('Someone gives up on the colony and leaves.', 'bad');
      else if (e.type === 'upgraded') {
        /* shown where it happens */
      } else if (e.type === 'home' && notes.miles[`home-${e.band}-${e.cause}`]) {
        logLine(`A ${e.band} home: ${e.cause}.`); // told once already; the mark on the map and the home's card carry it now
      } else if (e.type === 'home') {
        notes.miles[`home-${e.band}-${e.cause}`] = 1;
        const n =
            st.bld.filter(b => b.type === 'habitat' && b.band === e.band && (b.why || []).some(w => w.v < 0 && w.text.startsWith(e.cause)))
              .length || 1,
          dark = /dark/.test(e.cause);
        note(
          dark
            ? `${n > 1 ? `${n} towers have` : 'A tower has'} no power. A dark tower is a bad home: people are slow to move in.`
            : `${n > 1 ? `${n} homes are` : 'A home is'} ${e.band}: ${e.cause}. People are ${e.band === 'bad' ? 'very slow' : 'slow'} to move in.`,
          e.band === 'bad' ? 'bad' : 'warn',
        );
      } else if (e.type === 'thinned') {
        note('A forest is worked thin. The camp beside it gets half the timber now; a sawmill by the camp slows the thinning.', 'warn');
      } else if (e.type === 'combo') {
        snd('combo');
        logLine(`${e.name}: ${e.perk}.`);
        const ck = 'clu-' + e.name; // the first of each kind and size is news; another like it is shown on the island only
        if (!notes.miles[ck]) {
          notes.miles[ck] = 1;
          reward(e.tier > 1 ? 'Cluster of five' : 'Cluster of three', e.name, e.perk, `×${S.CLUSTER_X[e.tier - 1]}`);
        }
        cluSig = '';
        lightCluster(e);
        e.tiles.forEach((i, n) => {
          if (n) floater(st.list[i], `×${S.CLUSTER_X[e.tier - 1]}`, 'good', 0.25 + n * 0.08);
        });
        floater(st.list[e.tiles[0]], `×${S.CLUSTER_X[e.tier - 1]} ${e.name}`, 'slam');
      } else if (e.type === 'forecast') {
        note(`${EVENTS[e.id].name}: ${EVENTS[e.id].warn}`, EVENTS[e.id].good ? 'good' : 'warn');
        if (e.tile) direct(e.tile, false, EVENTS[e.id].name);
      } else if (e.type === 'weather') {
        snd(e.id); // each event its own sound, as it arrives
        if (e.tile) direct(e.tile, false, EVENTS[e.id].name);
      } else if (e.type === 'meteor') {
        meteorFx(e.tile, e.sea, e.sea && st.events.some(hit => hit.type === 'wreckLost' && hit.tile === e.tile));
        direct(e.tile, false, EVENTS.meteor.name);
        if (nudging) endNudge();
      } else if (e.type === 'incoming') {
        if (e.from && skyLight?.visible) skyShift = { start: skyLight.position.clone(), born: time };
        direct(e.tile, false, EVENTS.meteor.name);
      } else if (e.type === 'wrecked') {
        if (e.b) {
          snd('bad');
          floater(e.tile, 'Damaged', 'bad');
        }
        pulse(e.tile, 0xe2664a);
      } else if (e.type === 'rebuilt') {
        floater(e.tile, 'Rebuilt', 'good');
        pulse(e.tile, 0x8fd16a);
      } else if (e.type === 'found') {
        if (e.kind === 'cache') uncoverCache(e.tile);
        snd('good');
        floater(e.tile, FIND[e.kind][0], 'slam');
        pulse(e.tile, 0xffcf86);
        pulse(e.tile, 0xffcf86, 0.3);
        decorate(e.tile);
      } else if (e.type === 'renown') {
        snd('good');
        floater(e.tile, '★ Renowned', 'slam');
        pulse(e.tile, 0xffcf86);
      } else if (e.type === 'mark') {
        if (e.tile) floater(e.tile, '★ Renown to give', 'slam');
      } else if (e.type === 'sail') {
        shipSail(e.course, -1);
      } else if (e.type === 'decision') {
        if (e.tile) direct(e.tile, true, EVENTS[e.id].name);
        if (e.id === 'traders' && st.dilemma && st.dilemma.course) shipSail(st.dilemma.course, st.dilemma.at);
        snd(e.id);
        if (e.tile && !EVENTS[e.id].trade)
          note(`${EVENTS[e.id].name}. Its choices are on the marked tile.`, EVENTS[e.id].tone === 'gift' ? 'good' : 'warn');
        else logLine(`A decision is waiting: ${EVENTS[e.id].name}.`); // the card says it; no notice as well
        if (e.tile) {
          pulse(e.tile, 0xffcf86);
          pulse(e.tile, 0xffcf86, 0.4);
        }
      } else if (e.type === 'note') {
        note(e.text, e.kind);
        if (e.tile && e.kind !== 'warn') direct(e.tile);
      } else if (e.type === 'researched') {
        const un = e.unlocks;
        snd('research');
        logLine(`Research complete: ${TECH[e.id].name}.`, 'research', 'good');
        showDone(e.id);
        const found = st.list.filter(
          t =>
            t.feat &&
            S.knownFeat(st, t) &&
            (S.seaOil(t)
              ? S.SEA_OIL.includes(e.id)
              : S.featTech[t.feat] === e.id && (!t.flooded || t.feat === 'uranium' || t.feat === 'nodules')),
        );
        found.forEach((t, i) => {
          decorate(t);
          pulse(t, 0x9fe8f2, i * 0.15);
          floater(
            t,
            { vein: 'Ore vein', coal: 'Coal seam', helium: 'Helium', oil: 'Oil', uranium: 'Uranium', nodules: 'Nodules' }[t.feat],
            'good',
            i * 0.15,
          );
        });
        if (found.length)
          logLine(
            e.id === 'fission'
              ? `Every fallen star holds uranium: ${found.filter(t => !t.flooded).length} craters, and ${found.filter(t => t.flooded).length} stars that sank.`
              : e.id === 'mining'
                ? `The survey marks ${found.filter(t => t.feat === 'vein').length} ore veins and ${found.filter(t => t.feat === 'coal').length} coal seams.`
                : e.id === 'drilling'
                  ? `Oil: ${found.length} seeps on land. What lies under the sea needs Offshore platforms.`
                  : S.SEA_OIL.includes(e.id) && found.some(S.seaOil)
                    ? `Oil under the sea bed: ${found.filter(S.seaOil).length} fields.${found.some(t => !S.seaOil(t)) ? ` Helium under ${found.filter(t => !S.seaOil(t)).length} of the peaks.` : ''}`
                    : `Helium under ${found.length} of the peaks.`,
          );
        fresh = e.id;
        sigTools = '';
      } else if (e.type === 'tip') {
        const T = S.THRESHOLDS[e.n - 1];
        snd('threshold');
        climate(null, 'bad', `${T.name} passed`, T.desc); // a moment: the centre card, the edge, its chord
      } else if (e.type === 'log') {
        if (e.strike) snd(e.strike);
        if (!/^Research (begins|turns)/.test(e.text)) logLine(e.text, /^Research/.test(e.text) ? 'research' : null); // the research button says what is in hand
      } else if (e.type === 'over') {
        snd(st.over.win ? 'won' : 'lost');
        setTimeout(showEnd, st.over.win ? 600 : 900);
      }
    }
    if (banks) for (const t of banks) decorate(t);
    if (lost.length) {
      const pad = lost.find(b => b.type === 'pad'),
        homes = lost.some(b => b.type === 'habitat');
      // losing the pad or people's homes is a moment; losing a farm or a mill is news
      climate(
        null,
        'bad',
        'The sea takes ground',
        pad
          ? 'The launch pad drowns, and the ship with it.'
          : lost.length > 1
            ? `${lost.length} buildings go under: ${[...new Set(lost.map(b => DEFS[b.type].name.toLowerCase()))].join(', ')}.`
            : `The ${DEFS[lost[0].type].name.toLowerCase()} goes under.`,
        SEA,
        !!pad || homes,
      );
    }
    if (floods) logLine(floods > 1 ? `The water climbs. ${floods} tiles go under.` : 'The water climbs. A tile goes under.');
    S.eventsSeen(st);
  }

  // ---------- HUD ----------
  const fmtT = s => {
    s = Math.max(0, Math.round(s));
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  };
  const net = r => st.rates[r].made - st.rates[r].used;
  // which way a stock is going, and how fast, in units a minute
  const trend = r =>
    r > 0.02
      ? `<small class="good">▲${Math.abs(r * 60) >= 1 ? Math.round(r * 60) : ''}</small>`
      : r < -0.02
        ? `<small class="bad">▼${Math.abs(r * 60) >= 1 ? Math.round(-r * 60) : ''}</small>`
        : '';
  // The top bar answers back. A stock that jumps shows by how much; a rate that climbs swells; a rate that turns down flashes red.
  const lastStock = {},
    JUMP = { least: 15, share: 0.04 };
  function react(chip, cls) {
    chip.classList.remove('bump', 'dip');
    void chip.offsetWidth;
    chip.classList.add(cls);
  }
  function jump(chip, by) {
    const el = document.createElement('i');
    el.className = 'dl ' + (by > 0 ? 'good' : 'bad');
    el.textContent = `${by > 0 ? '+' : '−'}${Math.abs(Math.round(by))}`;
    chip.appendChild(el);
    setTimeout(() => el.remove(), 1500);
    react(chip, by > 0 ? 'bump' : 'dip');
  }
  let sigStores = '',
    sigTools = '',
    sigCol = '',
    sigCard = '',
    fresh = null;
  let cableSig = '',
    cableObj = null;
  // The rules report throughput per tower. Both ends must be carrying power.
  const CHARGE = new THREE.MeshBasicMaterial({ color: 0xffe9a8 }),
    WIRE = new THREE.LineBasicMaterial({ color: 0x23282c }),
    spans = 10;
  let cableRuns = [];
  function cableAnchor(out, v, other, j) {
    const x = other.position.x - v.g.position.x,
      z = other.position.z - v.g.position.z,
      turn = v.g.rotation.y,
      side = x * Math.cos(turn) - z * Math.sin(turn) >= 0 ? 1 : -1;
    out.set(side * (0.33 - j * 0.05), PYLON.arms[j] - 0.08 + (v.fixed ? DECK_TOP : 0), 0).applyMatrix4(v.g.matrix);
    out.set(Math.fround(out.x), Math.fround(out.y), Math.fround(out.z));
  }
  const cablePoint = new THREE.Vector3();
  const carrying = b => !b.down && b.thru < S.SUB_CAP[b.level - 1] - 1e-6;
  function animCables(time) {
    if (!cableRuns.length) return;
    const pos = cableObj.geometry.attributes.position;
    for (const r of cableRuns) {
      const a = views.get(r.a.id),
        b = views.get(r.b.id);
      const up = a && b && !a.wrecked && !b.wrecked && !r.a.gone && !r.b.gone;
      r.m.visible = !!up && carrying(r.a) && carrying(r.b);
      if (up) {
        a.g.updateMatrix();
        b.g.updateMatrix();
      }
      // Keep the sag and the pulse attached after an upgrade, rail move or sea rise.
      // A missing tower collapses its own span until the topology refresh.
      for (let j = 0; j < PYLON.arms.length; j++) {
        const start = r.offset + j * spans * 2;
        if (up) {
          cableAnchor(r.from, a, b.g, j);
          cableAnchor(r.to, b, a.g, j);
        } else {
          r.from.setScalar(0);
          r.to.setScalar(0);
        }
        const end = start + 2 * spans - 1;
        if (r.from.equals(cablePoint.fromBufferAttribute(pos, start)) && r.to.equals(cablePoint.fromBufferAttribute(pos, end))) continue;
        for (let k = 0; k <= spans; k++) {
          const f = k / spans,
            index = start + k * 2;
          cablePoint.lerpVectors(r.from, r.to, f);
          if (up) cablePoint.y -= 0.2 * Math.sin(Math.PI * f);
          if (k) pos.setXYZ(index - 1, cablePoint.x, cablePoint.y, cablePoint.z);
          if (k < spans) pos.setXYZ(index, cablePoint.x, cablePoint.y, cablePoint.z);
        }
        pos.needsUpdate = true;
      }
      if (r.m.visible) {
        const u = (time * 0.45 + r.off) % 2,
          f = 1 - Math.abs(1 - u);
        r.m.position.lerpVectors(r.from, r.to, f);
        r.m.position.y -= 0.2 * Math.sin(Math.PI * f);
        r.m.scale.setScalar(0.03 + 0.012 * Math.sin(time * 9 + r.off * 20));
      }
    }
  }
  function syncCables() {
    const subs = st.bld.filter(b => b.type === 'substation'),
      pairs = [];
    for (const a of subs) for (const b of subs) if (a.id < b.id && S.hexDist(a.tile, b.tile) <= S.CABLE.reach) pairs.push([a, b]);
    const sig = pairs.map(p => p[0].id + '-' + p[1].id).join() + '|' + (world ? world.uuid : '');
    if (sig === cableSig) return;
    cableSig = sig;
    if (cableObj) {
      if (cableObj.parent) cableObj.parent.remove(cableObj);
      cableObj.geometry.dispose();
    }
    cableObj = null;
    cableRuns = [];
    if (!pairs.length || !world) return;
    const g = new THREE.BufferGeometry(),
      count = spans * 2 * PYLON.arms.length;
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pairs.length * count * 3), 3).setUsage(THREE.DynamicDrawUsage));
    cableObj = new THREE.LineSegments(g, WIRE);
    cableObj.frustumCulled = false;
    cableRuns = pairs.map(([a, b], i) => {
      const m = new THREE.Mesh(GEO.puff, CHARGE);
      m.visible = false;
      cableObj.add(m);
      return { a, b, m, off: i * 0.37, offset: i * count, from: new THREE.Vector3(), to: new THREE.Vector3() };
    });
    world.add(cableObj);
  }
  // ---------- track that is working: lit rails with a light running along them, and a small celebration when a line first opens ----------
  let railSig = null,
    railShape = null,
    railGlow = [],
    railAt,
    railWorld = null;
  let trains = [];
  const railMat = () => new THREE.MeshBasicMaterial({ color: 0xffd58a, transparent: true, opacity: 0.3, depthWrite: false });
  function syncRail() {
    if (!world) return;
    const lines = S.liveTrack(st),
      ids = lines.map(
        l =>
          l.tiles
            .map(t => t.i)
            .sort((a, b) => a - b)
            .join('.') +
          (l.people ? 'p' : '') +
          (l.goods ? 'g' : '') +
          l.stations.length +
          l.wares.length,
      ),
      sig = ids.join('|'),
      shape =
        lines.map(l => l.tiles.map(({ i }) => st.list[i].v.trackKey).join('|')).join('/') +
        (lines.length
          ? st.bld
              .filter(b => railStop(b.tile))
              .map(b => [b.tile.v.trackKey, S.isWare(b.tile), b.down])
              .join('/')
          : '');
    const first = railWorld !== world; // a game just loaded or begun: draw what is there, and celebrate nothing
    if (sig === railSig && shape === railShape && !first) return;
    railShape = shape;
    const before = new Set(first || railSig === null ? ids : railSig.split('|'));
    railSig = sig;
    railWorld = world;
    for (const o of railGlow) {
      if (o.m.parent) o.m.parent.remove(o.m);
      o.m.geometry.dispose();
      o.mat.dispose();
    }
    railGlow = [];
    railAt = undefined; // A rebuilt line needs a pose even during pause.
    for (const tr of trains)
      for (const c of tr.cars) {
        if (c.parent) c.parent.remove(c);
        disposeBaked(c);
      }
    trains = [];
    const oldSwitches = routedSwitches;
    routedSwitches = new Map();
    lines.forEach((l, k) => {
      const path = trainPath(l);
      if (path.length > 1) trains.push(train(path, k * 2.3, l));
    });
    if (!first) for (const t of oldSwitches.keys()) if (!routedSwitches.has(t)) decorate(t);
    for (const t of routedSwitches.keys()) decorate(t);
    lines.forEach((l, k) => {
      const len = Math.max(1, ...l.tiles.map(t => t.d));
      for (const { i, d } of l.tiles) {
        const t = st.list[i],
          buf = { pos: [], uv: [], col: [] };
        for (const pts of trackCurves(t))
          for (const x of [-GAUGE, GAUGE])
            ribbonInto(buf, pts, p => [
              [x - 0.017, p.y],
              [x + 0.017, p.y],
            ]);
        const geo = new THREE.BufferGeometry(),
          mat = railMat();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(buf.pos, 3));
        const m = new THREE.Mesh(geo, mat);
        m.position.set(t.x, topY(t) + 0.068, t.z);
        m.renderOrder = 4;
        world.add(m);
        railGlow.push({ m, mat, d, len });
      }
      if (!before.has(ids[k])) {
        // newly joined: a light runs the length of the track, the ends ring, and the line says what it now does
        const far = len * 0.07;
        for (const { i, d } of l.tiles) pulse(st.list[i], 0xffd58a, d * 0.07);
        snd('research');
        l.stations.forEach((b, n) => {
          pulse(b.tile, 0xffcf86, far + 0.1);
          pulse(b.tile, 0xffcf86, far + 0.3);
          floater(b.tile, n ? 'Joined' : `Rail line open: ${l.stations.length} stations`, 'good', far + 0.1 + n * 0.12);
        });
        l.wares.forEach((w, n) => {
          pulse(w, 0xffcf86, far + 0.1);
          floater(w, n ? 'Joined' : `Warehouses joined ×${+S.network(st, w).link.toFixed(2)}`, 'good', far + 0.1 + n * 0.12);
        });
        if (l.people) {
          let k2 = 0;
          for (const b of st.bld) {
            if (k2 >= 10 || !S.commutes(b.type)) continue;
            const c = S.commute(st, b.type, b.tile, b.level);
            if (c.homes.some(o => o.by === 'rail')) floater(b.tile, `⌂ by rail ${Math.round(c.x * 100)}%`, 'good', far + 0.5 + k2++ * 0.1);
          }
        }
      }
    });
  }
  // Only the renderer needs a single journey. Follow the active component
  // reported by liveTrack, marking stops on first arrival. A station can
  // itself carry track, so going via its far neighbour could double back.
  function trainPath(line) {
    const start = line.stations[0]?.tile || line.wares[0],
      track = new Set(line.tiles.map(o => st.list[o.i])),
      parent = new Map([[start, null]]),
      queue = [start];
    let last;
    for (const t of queue) {
      for (const n of S.nbrs(st, t)) {
        if (!joinedTrack(t, n) || parent.has(n)) continue;
        if (track.has(n)) queue.push(n);
        else if (n.rail || !track.has(t)) continue;
        parent.set(n, t);
        if (line.stations.includes(n.b) || S.isWare(n)) last = n;
      }
    }
    const path = [];
    for (let n = last; n; n = parent.get(n)) path.push(n);
    return path;
  }
  // ---- trains ----
  // A train is an engine and two wagons. It follows the rails: its way is the chain of curves the track makes through
  // each tile of the line, end to end, and each car is set on that chain a little behind the one ahead.
  const TRAIN = { speed: 1.5, wait: 1.6, gap: 0.39, axle: 0.1, buffer: 0.22, ride: 0.07 };
  function train(tiles, off, line) {
    const { people = false, goods = true } = line || {};
    const pts = []; // the way, in the world: x, y, z and how far along
    tiles.forEach((t, i) => {
      const ends = trackEnds(t),
        to = n => ends.find(e => e.n === n),
        prev = tiles[i - 1],
        next = tiles[i + 1],
        // through the tile from the tile before to the tile after; at an end of the line, from wherever else the
        // track on this tile goes, or from its buffer
        a = prev ? to(prev) : opposite(ends, to(next)),
        b = next ? to(next) : opposite(ends, to(prev)),
        way = a && b ? trackCurve(a, b, ends.length > 2) : a ? trackCurve(a) : b ? trackCurve(b).reverse() : [],
        top = topY(t);
      if (ends.length > 3) routedSwitches.set(t, [a.n, b.n]);
      way.forEach((p, k) => {
        if (i && !k) return;
        pts.push({ x: t.x + p.x, y: top + p.y + TRAIN.ride, z: t.z + p.z, s: 0 });
      });
    });
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1],
        b = pts[i];
      b.s = a.s + Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
    }
    const { tar, iron, chalk, clay, patina, cedar, pine, signal, zinc } = DIORAMA;
    const cars = [0, 1, 2].map(i => {
      const g = new THREE.Group();
      // Two wheelsets straddle the rails. Keep the solebars and load clear of the ballast on a crest.
      for (const x of [-0.13, 0.13])
        for (const z of [-TRAIN.axle, TRAIN.axle]) part(g, 'cyl', tar, 0.042, 0.032, 0.042, x, 0.037, z).rotation.z = Math.PI / 2;
      part(g, 'box', tar, 0.232, 0.049, i ? 0.299 : 0.356, 0, 0.062, 0);
      if (i < 2) part(g, 'box', iron, 0.041, 0.029, 0.125, 0, 0.074, -0.195);
      if (!i) {
        // Vermilion cab, brass boiler bands, flared stack and a lit headlamp.
        for (const x of [-0.146, 0.146]) part(g, 'box', zinc, 0.007, 0.015, 0.222, x, 0.037, 0);
        part(g, 'box', clay, 0.237, 0.145, 0.121, 0, 0.155, -0.106);
        part(g, 'box', glow(0xffe9a8), 0.242, 0.06, 0.071, 0, 0.18, -0.106).castShadow = false;
        part(g, 'box', tar, 0.273, 0.028, 0.153, 0, 0.24, -0.106);
        part(g, 'cyl', 0x354955, 0.081, 0.218, 0.081, 0, 0.149, 0.058).rotation.x = Math.PI / 2;
        for (const z of [-0.012, 0.137]) part(g, 'cyl', signal, 0.084, 0.017, 0.084, 0, 0.149, z).rotation.x = Math.PI / 2;
        part(g, 'cyl', tar, 0.03, 0.078, 0.03, 0, 0.251, 0.092);
        part(g, 'cyl', tar, 0.043, 0.022, 0.043, 0, 0.288, 0.092);
        part(g, 'box', clay, 0.24, 0.036, 0.024, 0, 0.082, 0.179);
        part(g, 'box', glow(0xffe9a8), 0.054, 0.054, 0.021, 0, 0.15, 0.17).castShadow = false;
      } else if (people && (!goods || i === 1)) {
        // Two coaches for passenger service, one coach and cases on mixed lines.
        part(g, 'box', patina, 0.233, 0.142, 0.294, 0, 0.15, 0);
        part(g, 'box', chalk, 0.248, 0.031, 0.312, 0, 0.235, 0);
        part(g, 'box', signal, 0.237, 0.015, 0.297, 0, 0.131, 0);
        for (const z of [-0.094, 0, 0.094]) part(g, 'box', 0xffe2a0, 0.241, 0.053, 0.064, 0, 0.181, z);
      } else if (i === 1 || people) {
        // Banded cases on a timber wagon.
        part(g, 'box', cedar, 0.242, 0.05, 0.29, 0, 0.108, 0);
        for (const z of [-0.06, 0.06]) {
          part(g, 'box', chalk, 0.204, 0.097, 0.114, 0, 0.177, z);
          part(g, 'box', pine, 0.208, 0.102, 0.021, 0, 0.177, z);
        }
      } else {
        // An open ore wagon with a steel rim.
        part(g, 'box', patina, 0.246, 0.087, 0.29, 0, 0.125, 0);
        part(g, 'box', zinc, 0.255, 0.021, 0.301, 0, 0.177, 0);
        part(g, 'box', tar, 0.217, 0.025, 0.265, 0, 0.178, 0);
        for (const z of [-0.054, 0.054]) part(g, 'puff', iron, 0.095, 0.055, 0.081, 0, 0.183, z);
      }
      bake(g, []); // A welded body per car, plus the engine lights.
      world.add(g);
      return g;
    });
    return { cars, pts, len: pts[pts.length - 1].s, off, at: 0, people, goods };
  }
  // Sample the same path under both axles, so pitch and yaw blend across segment boundaries.
  function wheelAt(tr, s, out) {
    const P = tr.pts;
    let i = Math.min(P.length - 2, tr.at);
    while (i > 0 && P[i].s > s) i--;
    while (i < P.length - 2 && P[i + 1].s < s) i++;
    tr.at = i;
    const a = P[i],
      b = P[i + 1],
      f = (s - a.s) / (b.s - a.s || 1);
    out.set(a.x + (b.x - a.x) * f, a.y + (b.y - a.y) * f, a.z + (b.z - a.z) * f);
  }
  const frontAxle = new THREE.Vector3(),
    rearAxle = new THREE.Vector3();
  function trainAt(tr, s, car) {
    wheelAt(tr, s - TRAIN.axle, rearAxle);
    wheelAt(tr, s + TRAIN.axle, frontAxle);
    car.position.lerpVectors(rearAxle, frontAxle, 0.5);
    const { x, y, z } = frontAxle.sub(rearAxle);
    car.rotation.set(-Math.atan2(y, Math.hypot(x, z)), Math.atan2(x, z), 0, 'YXZ');
  }
  // the light that runs along working track: each tile brightens in turn
  function animRail(time) {
    if (time === railAt) return;
    railAt = time;
    for (const o of railGlow) {
      const w = Math.max(0, Math.sin(time * 3 - o.d * 0.85));
      o.mat.opacity = 0.22 + 0.78 * w * w * w;
    }
    for (const tr of trains) {
      // Reverse travel with the whole consist intact. Leave space between the buffers and the end cars.
      const last = tr.cars.length - 1,
        room = tr.len - 2 * TRAIN.buffer,
        gap = Math.min(TRAIN.gap, room / last),
        run = room - gap * last,
        span = run / TRAIN.speed + TRAIN.wait,
        ph = (time + tr.off) % (2 * span),
        one = ph < span ? ph : 2 * span - ph,
        tail = TRAIN.buffer + Math.max(0, Math.min(run, (one - TRAIN.wait / 2) * TRAIN.speed));
      tr.cars.forEach((car, i) => trainAt(tr, tail + (last - i) * gap, car));
    }
  }
  // ---------- people: a few figures walk between each working site and the home its crew lives in; idle people stand about among the homes ----------
  let folk = [],
    folkSig = '',
    folkLand = 0,
    folkWorld = null;
  const FOLK = { max: 60, waiting: 8, idle: 12, tones: [0xd9c7a3, 0xb5533c, 0x4f7a8a, 0xd0a23c], speed: 0.55, rest: 2.2 };
  // A person: a tunic, a head and two legs. Everyone on the island is drawn in two pieces, however many there are:
  // all the tunics as one mesh, each in its own colour, and all the heads and legs as another.
  const PERSON = (() => {
    const piece = list => {
      const pos = [],
        col = [],
        C = new THREE.Color(),
        V = new THREE.Vector3();
      for (const [geo, sx, sy, sz, x, y, z, hex] of list) {
        const g = geo.index ? geo.toNonIndexed() : geo,
          a = g.attributes.position;
        C.setHex(hex);
        for (let i = 0; i < a.count; i++) {
          V.fromBufferAttribute(a, i);
          pos.push(V.x * sx + x, V.y * sy + y, V.z * sz + z);
          col.push(C.r, C.g, C.b);
        }
      }
      const out = new THREE.BufferGeometry();
      out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      out.computeVertexNormals();
      return out;
    };
    return {
      tunic: piece([
        [GEO.box, 0.075, 0.1, 0.05, 0, 0.115, 0, 0xffffff], // white, so each can be given a colour
        [GEO.box, 0.022, 0.08, 0.03, -0.05, 0.12, 0, 0xffffff], // arms
        [GEO.box, 0.022, 0.08, 0.03, 0.05, 0.12, 0, 0xffffff],
      ]),
      rest: piece([
        [GEO.puff, 0.034, 0.036, 0.034, 0, 0.2, 0, 0xe8c39e], // head
        [GEO.cyl, 0.048, 0.01, 0.047, 0, 0.22, 0.004, 0xaf7440], // straw brim and crown
        [GEO.puff, 0.037, 0.028, 0.037, 0, 0.223, 0, 0xdfaa64],
        [GEO.box, 0.081, 0.017, 0.057, 0, 0.092, 0, 0x684235], // belt
        [GEO.box, 0.021, 0.025, 0.028, -0.05, 0.072, 0.004, 0xe8c39e], // hands
        [GEO.box, 0.021, 0.025, 0.028, 0.05, 0.072, 0.004, 0xe8c39e],
        [GEO.box, 0.028, 0.065, 0.032, -0.02, 0.033, 0, 0x4a3b2f], // legs
        [GEO.box, 0.028, 0.065, 0.032, 0.02, 0.033, 0, 0x4a3b2f],
      ]),
    };
  })();
  let folkMesh = null;
  function folkMeshes() {
    if (folkMesh && folkMesh.tunic.parent === world) return folkMesh;
    const make = (geo, m, tinted) => {
      const im = new THREE.InstancedMesh(geo, m, FOLK.max + FOLK.waiting + FOLK.idle);
      im.frustumCulled = false;
      im.castShadow = true;
      if (tinted) im.setColorAt(0, new THREE.Color(0xffffff)); // so it is drawn with a colour for each from the first frame
      im.count = 0;
      world.add(im);
      return im;
    };
    return (folkMesh = {
      tunic: make(PERSON.tunic, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), true),
      rest: make(PERSON.rest, new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true, vertexColors: true })),
    });
  }
  // ---- how people get about ----
  // The way on foot from one tile to another is the easiest way, not the shortest: people keep to open ground and to
  // lanes and track beds, go round buildings, fields and woods where they can, and avoid a climb. Never through water
  // or over a peak.
  const TREAD = { open: 1, lane: 0.6, wood: 2.4, site: 3.2, climb: 0.8, steep: 2 };
  const treadCost = (t, from) =>
    (t.rail || (t.b && t.b.type === 'habitat') ? TREAD.lane : t.b ? TREAD.site : t.terrain === 'forest' ? TREAD.wood : TREAD.open) +
    Math.abs(t.elev - from.elev) * TREAD.climb;
  function footWay(from, to) {
    const cost = new Map([[from, 0]]),
      came = new Map([[from, null]]),
      todo = [from],
      ok = n =>
        n && !n.flooded && !n.rail && (n === to || (n.terrain !== 'sea' && n.terrain !== 'lake' && n.terrain !== 'peak' && !n.river));
    while (todo.length) {
      todo.sort((a, b) => cost.get(a) - cost.get(b));
      const t = todo.shift();
      if (t === to) break;
      for (const n of S.nbrs(st, t)) {
        if (!ok(n) || Math.abs(n.elev - t.elev) > TREAD.steep) continue;
        const c = cost.get(t) + (n === to ? TREAD.open : treadCost(n, t));
        if (!cost.has(n) || c < cost.get(n)) {
          cost.set(n, c);
          came.set(n, t);
          if (!todo.includes(n)) todo.push(n);
        }
      }
    }
    if (!came.has(to)) return null;
    const way = [];
    for (let t = to; t; t = came.get(t)) way.unshift(t);
    return way;
  }
  // The line of a walk along that way, in the world: a curve through each tile from the edge it is entered by to the
  // edge it is left by, the same shape a river or a track takes, so a walk winds and has no corners.
  function walkLine(way) {
    const pts = [];
    way.forEach((t, i) => {
      const prev = way[i - 1],
        next = way[i + 1],
        edge = n => ({ x: (n.x - t.x) / 2, z: (n.z - t.z) / 2 }),
        door = n => ({ x: (n.x - t.x) * 0.22, z: (n.z - t.z) * 0.22 }), // people come out a little way toward where they are going
        a = prev ? edge(prev) : door(next),
        b = next ? edge(next) : door(prev),
        curve = prev && next ? pathCurve(a, TILE_MID, TILE_MID, b) : [a, b],
        top = topY(t),
        yIn = prev ? Math.max(topY(prev), top) : top,
        yOut = next ? Math.max(topY(next), top) : top;
      curve.forEach((p, k) => {
        if (i && !k) return;
        const u = k / (curve.length - 1);
        pts.push({ x: t.x + p.x, y: u < 0.5 ? yIn + (top - yIn) * u * 2 : top + (yOut - top) * (u - 0.5) * 2, z: t.z + p.z, s: 0, t });
      });
    });
    for (let i = 1; i < pts.length; i++) pts[i].s = pts[i - 1].s + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
    return pts;
  }
  // Where people walk, the ground wears: a path of bare earth along every walk that is in use. All of them are one mesh.
  const WORN = new THREE.MeshStandardMaterial({ color: 0xa88f68, roughness: 1 });
  let wornMesh = null;
  function wearPaths(lines) {
    if (wornMesh && wornMesh.parent) wornMesh.parent.remove(wornMesh);
    if (wornMesh) wornMesh.geometry.dispose();
    wornMesh = null;
    const pos = [];
    for (const pts of lines)
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i],
          b = pts[i + 1];
        if (a.t.rail && b.t.rail) continue; // a track bed is a path already
        const dx = b.x - a.x,
          dz = b.z - a.z,
          L = Math.hypot(dx, dz) || 1,
          wx = (-dz / L) * 0.055,
          wz = (dx / L) * 0.055,
          y0 = a.y + 0.012,
          y1 = b.y + 0.012;
        pos.push(
          a.x - wx,
          y0,
          a.z - wz,
          b.x + wx,
          y1,
          b.z + wz,
          b.x - wx,
          y1,
          b.z - wz,
          a.x - wx,
          y0,
          a.z - wz,
          a.x + wx,
          y0,
          a.z + wz,
          b.x + wx,
          y1,
          b.z + wz,
        );
      }
    if (!pos.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    wornMesh = new THREE.Mesh(g, WORN);
    wornMesh.receiveShadow = true;
    world.add(wornMesh);
  }
  function syncFolk() {
    if (!world || !started) return;
    const idle = gfxAt ? Math.min(FOLK.idle, st.idle | 0) : 0;
    let sig = [folkLand, gfxAt, idle, S.walkReach(st), !!st.tech.drones].join('/');
    for (const b of st.bld)
      if (b.type === 'habitat' || b.type === 'station' || b.type === 'pub' || (b.workers && !st.tech.drones))
        sig += '|' + b.id + ':' + b.type + ':' + b.level + ':' + (siteWorking(b) ? b.workers || 0 : -1);
    if (sig === folkSig && folkWorld === world) return;
    folkSig = sig;
    folkWorld = world;
    folk = [];
    const lines = [];
    for (const b of st.bld) {
      if (st.tech.drones || folk.length >= FOLK.max) break;
      if (!DEFS[b.type].jobs || !(b.workers > 0) || !siteWorking(b) || b.tile.flooded || b.tile.rail || !S.commutes(b.type)) continue;
      const t = b.tile,
        home = S.commute(st, b.type, t, b.level)
          .homes.filter(o => o.by === 'foot' && !o.h.tile.flooded && !o.h.tile.rail)
          .map(o => o.h.tile)
          .sort((p, q) => Math.hypot(p.x - t.x, p.z - t.z) - Math.hypot(q.x - t.x, q.z - t.z))[0];
      if (!home) continue;
      const way = footWay(home, t);
      if (!way || way.length < 2) continue;
      const pts = walkLine(way);
      lines.push(pts);
      // each goes at their own time, so there is always someone on the path
      for (let i = 0, n = Math.min(gfxAt ? 3 : 1, Math.ceil(b.workers / 4)); i < n; i++)
        folk.push({ pts, len: pts[pts.length - 1].s, ph: ((b.id * 37 + i * 91) % 100) / 7, tone: b.id + i, at: 0 });
    }
    wearPaths(lines);
    // people waiting on the platform of every working station
    for (const b of st.bld) {
      if (b.type !== 'station') continue;
      for (let j = 0; j < (gfxAt ? 3 : 1) && folk.length < FOLK.max + FOLK.waiting; j++)
        folk.push({
          stand: true,
          station: b,
          x: (j - 1) * 0.238,
          y: 0.11,
          z: -0.245,
          ph: j + b.id,
          tone: b.id + j + 2,
          turn: (1 - j) * 0.28,
        });
    }
    // people with nothing to do gather in twos and threes about the homes and the pub, facing one another
    const spots = st.bld.filter(b => (b.type === 'habitat' || b.type === 'pub') && !b.down && !b.tile.flooded && !b.tile.rail);
    let left = spots.length ? idle : 0;
    // The lane and the middle of each wall are clear at all three levels.
    // At most five groups (2+3+2+3+2) share a plot. Two pairs fit at the back.
    const meeting = [Math.PI / 2, 0, -Math.PI / 2 - 0.21, Math.PI, -Math.PI / 2 + 0.21];
    for (let k = 0; left > 0; k++) {
      const b = spots[k % spots.length],
        h = b.tile,
        a = b.type === 'habitat' ? meeting[Math.floor(k / spots.length)] - plotTurn(h) : k * 2.4 + h.i,
        r = h.levee ? 0.62 : 0.726,
        n = Math.min(left, 2 + (k % 2));
      for (let j = 0; j < n; j++) {
        // Gather along the verge. A circle around a point on it put the
        // innermost neighbour inside the kitchen or the garden hedge.
        const q = a + (j - (n - 1) / 2) * 0.208,
          radius = r + (j === (n - 1) / 2 ? 0.036 : 0),
          x = Math.cos(q) * radius,
          z = Math.sin(q) * radius;
        folk.push({
          stand: true,
          x: h.x + x,
          y: topY(h),
          z: h.z + z,
          ph: k * 3 + j,
          tone: k + j * 2,
          turn: Math.atan2(Math.cos(a) * (r - 0.035) - x, Math.sin(a) * (r - 0.035) - z),
          talk: true,
        });
      }
      left -= n;
    }
    const M = folkMeshes(),
      C = new THREE.Color();
    folk.forEach((f, i) => M.tunic.setColorAt(i, C.setHex(FOLK.tones[f.tone % FOLK.tones.length])));
    if (M.tunic.instanceColor) M.tunic.instanceColor.needsUpdate = true;
    M.tunic.count = M.rest.count = folk.length;
    M.poseAt = undefined;
  }
  const _fm = new THREE.Matrix4(),
    _fp = new THREE.Vector3(),
    _fq = new THREE.Quaternion(),
    _fs = new THREE.Vector3(),
    _fe = new THREE.Euler();
  function animFolk(time) {
    if (!folkMesh || folkMesh.tunic.parent !== world) return;
    folkMesh.rest.visible = folkMesh.tunic.visible = folk.length > 0;
    if (!folkMesh.rest.visible) return;
    const still = folkMesh.poseAt === time;
    let changed = false;
    folk.forEach((f, i) => {
      // A paused edit can still turn a platform or grow a station.
      if (still && !f.station) return;
      const size = 0.85;
      if (f.stand) {
        // standing: a shift of the weight now and then, and a nod when in talk
        _fp.set(f.x, f.station ? f.y : f.y + Math.abs(Math.sin(time * 1.3 + f.ph)) * 0.01, f.z);
        _fq.setFromEuler(
          _fe.set(
            f.talk ? Math.max(0, Math.sin(time * 2.1 + f.ph * 1.9)) * 0.12 : 0,
            f.turn + Math.sin(time * 0.4 + f.ph) * (f.talk ? 0.12 : 0.4),
            0,
          ),
        );
      } else {
        // out to work, a short rest at the door, back home, a short rest there: over and over, like ants on a trail
        const span = f.len / FOLK.speed + FOLK.rest * 2,
          at = (time + f.ph) % (2 * span),
          back = at >= span,
          one = back ? 2 * span - at : at,
          s = Math.max(0, Math.min(f.len, (one - FOLK.rest) * FOLK.speed)),
          moving = s > 0 && s < f.len,
          P = f.pts;
        let k = Math.min(P.length - 2, f.at);
        while (k > 0 && P[k].s > s) k--;
        while (k < P.length - 2 && P[k + 1].s < s) k++;
        f.at = k;
        const a = P[k],
          b = P[k + 1],
          u = (s - a.s) / (b.s - a.s || 1),
          step = moving ? Math.sin(time * 10 + f.ph) : 0,
          side = 0.05 * (back ? -1 : 1), // keep to one side, so those coming and going pass
          dx = b.x - a.x,
          dz = b.z - a.z,
          L = Math.hypot(dx, dz) || 1;
        _fp.set(a.x + dx * u - (dz / L) * side, a.y + (b.y - a.y) * u + Math.abs(step) * 0.018, a.z + dz * u + (dx / L) * side);
        _fq.setFromEuler(_fe.set(0, Math.atan2(dx, dz) + (back ? Math.PI : 0), step * 0.12));
      }
      _fm.compose(_fp, _fq, _fs.setScalar(size));
      if (f.station) {
        // A rerouted line can turn the platform without changing the workforce.
        // Inherit the platform transform and hide riders immediately on teardown.
        const b = f.station,
          v = views.get(b.id);
        if (!v || v.b !== b || v.dying || b.gone || b.down || b.wreck || b.tile.flooded || !b.out) _fm.makeScale(0, 0, 0);
        else {
          v.g.updateMatrix();
          v.extras.updateMatrix();
          _fm.premultiply(v.extras.matrix).premultiply(v.g.matrix);
        }
      }
      if (still && _fm.elements.every((x, j) => Math.fround(x) === folkMesh.tunic.instanceMatrix.array[i * 16 + j])) return;
      folkMesh.tunic.setMatrixAt(i, _fm);
      folkMesh.rest.setMatrixAt(i, _fm);
      changed = true;
    });
    folkMesh.poseAt = time;
    if (changed) {
      const a = folkMesh.tunic.instanceMatrix,
        b = folkMesh.rest.instanceMatrix;
      a.updateRange.count = b.updateRange.count = folk.length * 16;
      a.needsUpdate = b.needsUpdate = true;
    }
  }
  // ---------- power, made plain: a badge over every site that is short of it, and over every site that needs it while you are placing power ----------
  const powerBadges = new Map();
  const POWER_TOOLS = () => !!tool && !LW[tool] && (S.SOURCES.includes(tool) || tool === 'substation' || !!DEFS[tool].need);
  let powerView = false;
  function syncPower() {
    const all = (powerView = !!(POWER_TOOLS() || (sel && sel.b && (S.SOURCES.includes(sel.b.type) || sel.b.type === 'substation')))),
      keep = new Set();
    if (started)
      for (const b of st.bld) {
        const need = b.pneed || 0;
        if (!(all && need > 0)) continue; // a site short of power says so on its one badge; these figures are for planning a grid
        keep.add(b.id);
        let el = powerBadges.get(b.id);
        if (!el) {
          el = document.createElement('div');
          $('labels').appendChild(el);
          powerBadges.set(b.id, el);
          el._b = b;
        }
        const cls = 'pbadge ' + (b.status === 'unplugged' ? 'off' : b.status === 'nopower' ? 'low' : 'ok'),
          want = S.powerNeed(b.type, b.level, st),
          text =
            b.status === 'unplugged' ? `ϟ needs ${want}` : b.status === 'nopower' ? `ϟ ${Math.floor(b.pgot || 0)} of ${want}` : `ϟ ${want}`;
        if (el.className !== cls) el.className = cls;
        if (el.textContent !== text) el.textContent = text;
      }
    for (const [id, el] of powerBadges)
      if (!keep.has(id)) {
        el.remove();
        powerBadges.delete(id);
      }
  }
  function placePower() {
    for (const el of powerBadges.values()) place2d(el, el._b.tile.x, topY(el._b.tile) + 1.05, el._b.tile.z);
  }
  // Point at a stock in the top bar: what makes it and what uses it, in units a minute, by kind of site.
  let flowFor = null;
  const flowName = k =>
    k === 'people' ? 'People eating' : k === 'pad' ? 'Building the ship' : k === 'pub' ? 'Pubs' : DEFS[k] ? DEFS[k].name : k;
  function flowHtml(r) {
    const cap = r === 'know' ? 0 : S.capOf(st, r),
      per = v => (v * 60 >= 10 ? Math.round(v * 60) : (v * 60).toFixed(1)),
      rows = kind =>
        Object.entries((st.flow && st.flow[kind][r]) || {})
          .filter(([, v]) => v * 60 >= 0.05)
          .sort((a, b) => b[1] - a[1])
          .map(([k, v]) => {
            const n = DEFS[k] ? st.bld.filter(b => b.type === k).length : 0;
            return `<div class="fr"><span>${DEFS[k] && ICON[k] ? `<svg class="ri" viewBox="0 0 24 24"><path d="${ICON[k]}"/></svg>` : rico(k === 'people' ? 'people' : r, 'currentColor')}${flowName(k)}${n > 1 ? ` <small>×${n}</small>` : ''}</span><b class="${kind === 'made' ? 'good' : 'bad'}">${kind === 'made' ? '+' : '−'}${per(v)}</b></div>`;
          })
          .join(''),
      made = st.rates[r].made,
      used = st.rates[r].used,
      n = made - used,
      left = n < -0.001 ? st.res[r] / -n : n > 0.001 && cap ? (cap - st.res[r]) / n : 0;
    return (
      `<div class="fh">${rico(r)}<b>${RES[r].name}</b><span class="num">${Math.floor(st.res[r])}${cap ? `<small> of ${cap >= S.UNLIMITED ? 'no limit' : cap}</small>` : ''}</span></div>` +
      `<div class="fs"><span class="caps">In</span><b class="good">+${per(made)}</b></div>${rows('made') || '<div class="fr faint">Nothing makes it yet.</div>'}` +
      `<div class="fs"><span class="caps">Out</span><b class="bad">−${per(used)}</b></div>${rows('used') || '<div class="fr faint">Nothing uses it steadily.</div>'}` +
      `<div class="fs net"><span class="caps">Net</span><b class="${n < -0.001 ? 'bad' : n > 0.001 ? 'good' : ''}">${n >= 0 ? '+' : '−'}${per(Math.abs(n))} a minute</b></div>` +
      (left && isFinite(left) && left < 3600
        ? `<div class="fr faint">${n < 0 ? 'Runs out' : 'Full'} in ${fmtT(left)} at this rate.</div>`
        : cap && st.res[r] >= cap - 0.5
          ? `<div class="fr faint">The store is full${(names => (names.length ? `, so these stand idle: ${names.join(', ')}` : ''))([...new Set(st.bld.filter(b => b.status === 'full' && DEFS[b.type].out === r).map(b => DEFS[b.type].name.toLowerCase()))])}. Use it, or build storage.</div>`
          : '')
    );
  }
  // The same for people: what is adding to them, what is taking them away, which way that is going, and how they feel.
  // The thresholds here are the ones the rules use in tick().
  function popHtml() {
    const pop = Math.floor(st.pop),
      per = v => (v >= 10 ? Math.round(v) : v.toFixed(1)),
      town = st.clusters.some(c => c.fam === 'homes' && c.tier >= 2),
      next = S.homeFor(st), // where the next to arrive would live: how good a home it is sets how soon they come
      band = (next && next.band) || 'good',
      every = ((S.has(st, 'medicine') ? 13 : 20) * (town ? 0.67 : 1)) / (0.5 + st.mood) / S.HOME.pace[band], // seconds between arrivals
      homes = st.bld.filter(b => b.type === 'habitat' && !b.tile.flooded),
      empty = k => homes.filter(b => (b.band || 'good') === k).reduce((a, b) => a + Math.max(0, S.homeRoom(b) - (b.res || 0)), 0),
      shut = homes.filter(b => b.band === 'bad').reduce((a, b) => a + Math.max(0, b.rooms - Math.max(b.res || 0, S.homeRoom(b))), 0),
      need = 10 + 2 * st.pop,
      why = [];
    if (st.arrived === false) why.push('nobody lives here yet: build a habitat');
    else {
      if (st.pop >= st.house) why.push('no spare rooms');
      else if (!next) why.push('the only rooms left are in bad homes');
      if (st.hunger > 0) why.push('people are hungry');
      if (st.mood <= 0.3) why.push('people are too unhappy');
      if (st.res.food <= need) why.push(`less than ${Math.ceil(need)} food in store`);
    }
    const births = why.length ? 0 : 60 / every,
      storm = st.fx.storm || st.bld.some(b => b.storm > 0),
      out = [];
    if (st.hunger > 0.35) out.push(['Starving', 60 / (6 / (0.5 + st.hunger)), 'not enough food']);
    if (st.pop > st.house * S.CROWD || (storm && st.pop > st.house))
      out.push(['Dying of exposure', 60 / 8, storm ? 'no shelter in the storm' : 'far more people than rooms']);
    if (st.mood < 0.2 && st.pop > 3) out.push(['Giving up and leaving', 60 / 14, 'they are miserable']);
    const loss = out.reduce((a, o) => a + o[1], 0),
      n = births - loss,
      mw = moodWord(st.mood),
      S0 = st.stats,
      died = (S0.starved || 0) + (S0.exposed || 0) + (S0.sick || 0) + (S0.buried || 0) + (S0.drowned || 0);
    return (
      `<div class="fh">${rico('people', '#f1e4c8')}<b>Colonists</b><span class="num">${pop}<small> in ${st.house} rooms</small></span></div>` +
      `<div class="fs"><span class="caps">In</span><b class="good">+${per(births)}</b></div>` +
      (births
        ? `<div class="fr"><span>Births</span><b class="good">one every ${Math.round(every)}s</b></div>${band !== 'good' ? `<div class="fr faint sub">${band === 'bad' ? 'A quarter' : 'Half'} as fast: the rooms left are in ${band} homes.</div>` : ''}`
        : `<div class="fr faint">No births: ${why.join(', ')}.</div>`) +
      `<div class="fs"><span class="caps">Out</span><b class="${loss ? 'bad' : ''}">−${per(loss)}</b></div>` +
      (out.length
        ? out
            .map(
              o =>
                `<div class="fr"><span>${o[0]}</span><b class="bad">−${per(o[1])}</b></div><div class="fr faint sub">${o[2][0].toUpperCase() + o[2].slice(1)}.</div>`,
            )
            .join('')
        : '<div class="fr faint">Nobody is dying or leaving.</div>') +
      `<div class="fs net"><span class="caps">Net</span><b class="${n < -0.01 ? 'bad' : n > 0.01 ? 'good' : ''}">${n > 0.01 ? 'Growing' : n < -0.01 ? 'Shrinking' : 'Holding'}${Math.abs(n) > 0.01 ? ` ${n > 0 ? '+' : '−'}${per(Math.abs(n))} a minute` : ''}</b></div>` +
      (homes.length
        ? `<div class="fs"><span class="caps">Empty rooms</span><b>${empty('good') + empty('poor') + empty('bad')}</b></div>` +
          [
            ['good', 'In good homes'],
            ['poor', 'In poor homes'],
            ['bad', 'In bad homes'],
          ]
            .filter(([k]) => empty(k) > 0)
            .map(
              ([k, t]) =>
                `<div class="fr"><span>${t}</span><b class="${k === 'good' ? 'good' : k === 'bad' ? 'bad' : ''}">${empty(k)}</b></div>`,
            )
            .join('') +
          (shut ? `<div class="fr faint sub">${shut} more in bad homes that nobody will take.</div>` : '')
        : '') +
      `<div class="fs"><span class="caps">Mood</span><b class="${st.mood < 0.4 ? 'bad' : st.mood > 0.7 ? 'good' : ''}">${mw} · work at ${Math.round((0.75 + 0.5 * st.mood) * 100)}%</b></div>` +
      st.moodWhy
        .slice()
        .sort((a, b) => Math.abs(b.v) - Math.abs(a.v))
        .slice(0, 6)
        .map(
          x =>
            `<div class="fr"><span>${x.text[0].toUpperCase() + x.text.slice(1)}</span><b class="${x.v > 0 ? 'good' : 'bad'}">${x.v > 0 ? '+' : '−'}${Math.abs(Math.round(x.v * 100))}</b></div>`,
        )
        .join('') +
      `<div class="fr faint" style="margin-top:6px">${st.idle} without work · so far ${S0.born || 0} born, ${died} died, ${S0.left || 0} left</div>`
    );
  }
  function syncFlow() {
    const tip = $('flowtip'),
      at = flowFor === '*pop' ? $('stPop') : flowFor ? $('st_' + flowFor) : null;
    if (!flowFor || !started || !at) {
      tip.style.display = 'none';
      return;
    }
    const h = flowFor === '*pop' ? popHtml() : flowHtml(flowFor);
    if (tip._h !== h) {
      tip.innerHTML = h;
      tip._h = h;
    }
    tip.style.display = 'block';
    const a = at.getBoundingClientRect(),
      w = tip.getBoundingClientRect().width;
    tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, a.left + a.width / 2 - w / 2)) / UI + 'px';
    tip.style.top = (a.bottom + 10) / UI + 'px';
  }
  $('stores').addEventListener('pointerover', ev => {
    const el = ev.target.closest('.store');
    flowFor = !el ? null : el.id === 'stPop' ? '*pop' : el.id.startsWith('st_') ? el.id.slice(3) : null;
    syncFlow();
  });
  $('stores').addEventListener('pointerleave', () => {
    flowFor = null;
    syncFlow();
  });
  // A place to write HTML that only writes when the HTML has changed. The HUD is rebuilt four times a second and most of
  // it is the same each time; an unchanged write still costs the browser a restyle.
  const puts = new WeakMap();
  const put = el => {
    if (typeof el === 'string') el = $(el);
    let p = puts.get(el);
    if (!p) {
      p = {
        last: null,
        set innerHTML(v) {
          if (v !== this.last) el.innerHTML = this.last = v;
        },
      };
      puts.set(el, p);
    }
    return p;
  };
  function hud(force) {
    if (flowFor) syncFlow();
    document.body.classList.toggle('paused', paused && started && !st.over);
    scoreWindow();
    syncCables();
    syncRail();
    syncPower();
    const p = st.power,
      w = st.warmInfo || S.warming(st),
      W = st.warm,
      pop = Math.floor(st.pop);
    // stores: a stock appears once you can make it
    const known = S.RKEYS.filter(r => r !== 'know' && S.resKnown(st, r));
    const sig = known.join();
    if (force || sig !== sigStores) {
      sigStores = sig;
      put('stores').innerHTML =
        `<div class="store" id="stPop" style="--c:#f1e4c8">${rico('people', '#f1e4c8')}<span class="caps">Colonists</span><span class="v num" id="sPop"></span></div>` +
        known
          .map(
            r =>
              `<div class="store" id="st_${r}" style="--c:${RCOL[r]}">${rico(r)}<span class="caps">${RES[r].name}</span><span class="v num" id="s_${r}"></span></div>`,
          )
          .join('') +
        `<div class="store" id="stPow" style="--c:#f0d060">${rico('power', '#f0d060')}<span class="caps">Power</span><span class="v num" id="sPow"></span></div>`;
      $('techBtn').onclick = openTech;
    }
    const mw = moodWord(st.mood);
    put('sPop').innerHTML =
      `<span class="${st.pop > st.house || st.hunger > 0 ? 'bad' : ''}">${pop}</span><small>/${st.house} · <span class="${st.mood < 0.4 ? 'bad' : st.mood > 0.7 ? 'good' : ''}">${mw}</span></small>`;
    $('stPop').removeAttribute('title'); // the panel under it says more
    for (const r of known) {
      const el = $('s_' + r),
        cap = S.capOf(st, r),
        full = st.res[r] >= cap - 0.01;
      put(el).innerHTML = `<span class="${r === 'food' && st.res.food < 1 ? 'bad' : ''}">${Math.floor(st.res[r])}</span> ${trend(net(r))}`;
      el.classList.toggle('fullv', full);
      const nn = net(r),
        ln = lastNet[r];
      const chip = $('st_' + r),
        was = lastStock[r];
      if (was !== undefined && started && Math.abs(st.res[r] - was) >= Math.max(JUMP.least, cap * JUMP.share)) jump(chip, st.res[r] - was);
      else if (ln !== undefined && nn > 0.05 && nn > ln * 1.25 + 0.04) react(chip, 'bump');
      else if (ln !== undefined && ln >= -0.02 && nn < -0.05) react(chip, 'dip'); // it was holding, and now it is falling
      // a stock that is going down glows a soft red until it holds again (on below -3 a minute, off near level, so it does not flicker)
      if (nn < -0.05) chip.classList.add('neg');
      else if (nn > -0.01) chip.classList.remove('neg');
      lastStock[r] = st.res[r];
      lastNet[r] = nn;
      $('st_' + r).removeAttribute('title'); // the panel under it says more
    }
    const unplug = st.bld.filter(b => b.status === 'unplugged').length,
      starved = st.bld.filter(b => b.status === 'nopower').length;
    put('sPow').innerHTML =
      `<span class="${unplug || starved ? 'bad' : ''}">${Math.round(p.used)}</span><small>/${Math.round(p.supply)}</small>`;
    $('stPow').title =
      `${Math.round(p.used)} of ${Math.round(p.supply)} power used.\n` +
      (p.grid
        ? 'The grid carries power to every site.'
        : 'Power reaches only the sites right beside its source. Research Power grid to share it island-wide.');
    const rs = st.research,
      canTech = S.canResearchAny(st);
    {
      // The Research button always says where research stands and what to do about it. In hand: the project and how full it
      // is, and what comes after. Waiting: the project that is next and the goods it still needs before it can begin.
      // Nothing chosen: it says so, and breathes gently until something is.
      const stash = Math.floor(st.res.know),
        hold = S.knowCap(st),
        labs = st.bld.some(b => b.type === 'lab'),
        blk = rs ? null : S.queueBlock(st),
        next = st.queue.find(k => !blk || k !== blk.id),
        putBy = `<span class="tstore">${rico('know')}${stash}${isFinite(hold) ? `/${hold}` : ''} stored</span>${labs && stash >= hold ? ' · <span class="bad">labs idle: no room to store more</span>' : ''}`,
        idle = !rs && !blk && (labs || canTech || stash >= 1);
      const cap = rs ? TECH[rs.id].name : blk ? `Next: ${TECH[blk.id].name}` : 'Research',
        val = rs
          ? `${techFill(rs.id)} ${trend(net('know'))}`
          : blk
            ? `<span class="tneed">Needs ${blk.short.map(r => `<span class="bad">${rico(r)}${Math.ceil(TECH[blk.id].cost[r] - st.res[r])}</span>`).join(' ')}</span>`
            : idle
              ? '<span class="tword">Choose a project</span>'
              : '<span class="tword">No lab yet</span>',
        note = rs
          ? next
            ? `then ${TECH[next].name}${st.queue.length > 1 ? ` and ${st.queue.length - 1} more` : ''}`
            : 'nothing queued after it'
          : blk
            ? `${blk.dry.length ? `you make no ${blk.dry.map(r => RES[r].name.toLowerCase()).join(' or ')} yet · ` : ''}${putBy}`
            : labs || stash >= 1
              ? putBy
              : '';
      if ($('techCap').textContent !== cap) $('techCap').textContent = cap;
      if ($('sKnow').innerHTML !== val) $('sKnow').innerHTML = val;
      if ($('techNote').innerHTML !== note) $('techNote').innerHTML = note;
      $('techBar').style.width = rs ? `${Math.min(100, (S.poured(st, rs.id) / TECH[rs.id].cost.know) * 100)}%` : '0';
      $('techBtn').classList.toggle('ping', idle);
      $('techBtn').classList.toggle('wait', !!blk);
    }
    coach(started && canTech && !rs && !st.over);
    $('clock').textContent = fmtT(st.t);
    $('tideMini').textContent =
      `${$('tideName').textContent}${$('tideRate').textContent ? ' ' + $('tideRate').textContent : ''} · sea ${st.sea.toFixed(1)}`;
    // the world
    const rate = st.warmRate || 0;
    $('tideName').textContent =
      W >= S.TIP2 ? 'Runaway' : rate > 4 ? 'Warming fast' : rate > 0.15 ? 'Warming' : rate < -0.15 && W > 0.5 ? 'Cooling' : 'Steady';
    const stage = W >= S.TIP2 ? 3 : W >= S.TIP1 ? 2 : rate > 0.15 ? 1 : 0,
      gauge = $('tide');
    for (let k = 1; k <= 3; k++) gauge.classList.toggle('s' + k, stage === k);
    const tr = $('tideRate');
    tr.className = rate > 0.15 ? 'up' : rate < -0.15 && W > 0.5 ? 'dn' : '';
    tr.textContent = rate > 0.15 ? `▲ ${rate.toFixed(1)} a minute` : rate < -0.15 && W > 0.5 ? `▼ ${(-rate).toFixed(1)} a minute` : '';
    // one notch for every two and a half points of warming; a notch that lights says so
    const lit = Math.min(NOTCHES, Math.floor(W / (100 / NOTCHES) + 1e-6)),
      wn = $('warmN').children;
    if (lit !== litWas) {
      for (let k = 0; k < NOTCHES; k++) {
        wn[k].style.background = k < lit ? notchCol(k) : '';
        wn[k].classList.toggle('new', k === lit - 1 && lit > litWas && litWas >= 0);
      }
      if (lit > litWas && litWas >= 0 && started) snd('tick');
      litWas = lit;
    }
    const nextT = S.EARLY.concat(S.THRESHOLDS).find(t => W < t.at);
    let words;
    if (rate > 0.15 && nextT) words = `${nextT.name} in about ${fmtT(((nextT.at - W) / rate) * 60)} at this pace.`;
    else if (W >= S.TIP2) words = 'The planet is heating itself faster than anything can cool it.';
    else if (W >= S.TIP1) words = rate < -0.15 ? 'Past the tipping point, but cooling.' : 'Past the tipping point, and holding.';
    else if (W > 0.5 && rate < -0.15) words = 'The forest is taking back what you put out.';
    else words = 'Your footprint is within what the forest can take.';
    put('tideLead').innerHTML = rate > 0.15 && nextT ? `${nextT.name} in <b>${fmtT(((nextT.at - W) / rate) * 60)}</b> at this rate` : words;
    $('tideWords').textContent =
      `${w.forests} forest${w.forests === 1 ? '' : 's'} standing.` +
      (S.has(st, 'climate') && Math.abs(rate) > 0.15
        ? ` Forecast: ${Math.round(Math.max(0, Math.min(100, W + rate * 10)))} of 100 in ten minutes.`
        : '');
    const parts = rate > 0.15 || W >= S.TIP1 ? heatParts(w) : [],
      chips = parts
        .map(
          x =>
            `<button data-h="${x.types.join(',')}" title="Show ${x.label.toLowerCase()} on the island"><svg viewBox="0 0 24 24"><path d="${x.icon}"/></svg>${x.label} <b>${x.share}%</b></button>`,
        )
        .join('');
    if ($('heatChips').dataset.sig !== chips) {
      $('heatChips').dataset.sig = chips;
      put('heatChips').innerHTML = chips;
    }
    const cool = [
        ['Forest', w.green, 'plant'],
        ['Marsh', w.wet, 'marsh'],
        ['Capture', w.capture, 'capture'],
      ].filter(x => x[1] > 0),
      ct = w.absorb || 1;
    const cchips = (rate > 0.15 || W >= 5 || w.capture > 0 ? cool : [])
      .map(x => `<span><svg viewBox="0 0 24 24"><path d="${ICON[x[2]]}"/></svg>${x[0]} <b>${Math.round((x[1] / ct) * 100)}%</b></span>`)
      .join('');
    if ($('coolChips').dataset.sig !== cchips) {
      $('coolChips').dataset.sig = cchips;
      put('coolChips').innerHTML = cchips ? '<i>cooling</i>' + cchips : '';
    }
    const sb = $('seedBtn'),
      cs = S.canSeed(st),
      seeding = st.t < (st.seedUntil || 0);
    sb.hidden = !S.has(st, 'seeding');
    sb.disabled = !cs.ok;
    sb.classList.toggle('live', seeding);
    const sl = seeding
      ? `Clouds seeded: warming held for ${fmtT(st.seedUntil - st.t)}`
      : cs.ok
        ? `Seed the clouds · ${S.SEED.cost} propellant`
        : cs.why;
    if (sb._t !== sl) {
      sb._t = sl;
      sb.lastChild.textContent = sl;
    }
    const cw = climateWatch(W, rate, w);
    $('tide').classList.toggle('hot', cw.hot);
    $('tide').classList.toggle('wet', cw.wet);
    {
      const wb = $('warmBtn'),
        up = rate > 0.15,
        down = rate < -0.15 && W > 0.5;
      const v = `${$('tideName').textContent}${up ? ` ▲ ${rate.toFixed(1)}/min` : down ? ` ▼ ${(-rate).toFixed(1)}/min` : ''}`;
      if ($('warmBtnVal').textContent !== v) $('warmBtnVal').textContent = v;
      wb.classList.toggle('warming', up);
      wb.classList.toggle('cooling', down);
      for (let k = 1; k <= 3; k++) wb.classList.toggle('s' + k, stage === k);
      wb.classList.toggle('hot', cw.hot);
      climMark('warmBtn', `${up ? 'warming' : 'not'}|${W >= S.TIP2 ? 2 : W >= S.TIP1 ? 1 : 0}`); // steady and cooling are one: only warming starting or stopping, or a line crossed, is news
    }
    $('tideWords').title =
      `Each minute: people +${(w.people * 60).toFixed(2)}, industry +${(w.industry * 60).toFixed(2)}, the planet itself +${(w.feedback * 60).toFixed(2)}, forest −${(w.absorb * 60).toFixed(2)}`;
    // the sea
    const cells = $('ladder').children,
      half = Math.floor(st.sea * 4 + 1e-6);
    for (let i = 0; i < 16; i++) {
      cells[i].classList.toggle('on', half >= (i + 1) * 2);
      cells[i].classList.toggle('half', half === i * 2 + 1);
    }
    let low = null;
    for (const b of st.bld) if (!b.tile.flooded && (!low || S.floodLevel(b.tile) < S.floodLevel(low.tile))) low = b;
    const homes = st.bld.filter(b => b.type === 'habitat').sort((a, b) => a.tile.elev - b.tile.elev)[0];
    const mk = (b, what) =>
      `<span style="left:${Math.min(97, Math.max(3, (S.floodLevel(b.tile) / 8) * 100))}%" title="${what}: the sea takes it at level ${S.floodLevel(b.tile).toFixed(1)}"><svg viewBox="0 0 24 24"><path d="${ICON[b.type] || ICON.habitat}"/></svg></span>`;
    const marks =
      (low ? mk(low, `Your lowest site, the ${DEFS[low.type].name.toLowerCase()}`) : '') +
      (homes && homes !== low ? mk(homes, 'Your lowest home') : '') +
      (st.pad && st.pad !== low ? mk(st.pad, 'The launch pad') : '');
    if ($('marks').dataset.sig !== marks) {
      $('marks').dataset.sig = marks;
      put('marks').innerHTML = marks;
    }
    const rising = seaSpeed > 0.0005;
    const fh = S.fishHealth(st),
      foul = S.seaFoul(st),
      fishWords =
        fh > 0.97 && foul < 0.03
          ? ''
          : ` Fish are ${fh < 0.5 ? 'dying off' : fh < 0.8 ? 'thinning' : 'starting to thin'}${foul >= 0.03 ? ', and the water is fouled' : ''}.`;
    $('seaState').textContent = `level ${st.sea.toFixed(1)}${rising ? ' ▲' : ''}`;
    {
      const left = rising && low ? (S.floodLevel(low.tile) - st.sea) / seaSpeed : Infinity,
        v = `level ${st.sea.toFixed(1)}${rising ? ' ▲' : ''}${isFinite(left) ? ` · ${fmtT(left)}` : ''}`;
      if ($('seaBtnVal').textContent !== v) $('seaBtnVal').textContent = v;
      $('seaBtn').classList.toggle('rising', rising);
      $('seaBtn').classList.toggle('danger', left < 120);
      $('seaBtn').title = rising && low ? `The sea takes your ${DEFS[low.type].name.toLowerCase()} in ${fmtT(left)}` : 'The sea is holding';
      climMark('seaBtn', String(half));
    }
    put('seaLead').innerHTML =
      rising && low
        ? `Takes your <b style="font-family:inherit">${DEFS[low.type].name.toLowerCase()}</b> in <b>${fmtT((S.floodLevel(low.tile) - st.sea) / seaSpeed)}</b>`
        : low
          ? `Holding. Your lowest site stands at level ${S.floodLevel(low.tile).toFixed(1)}`
          : 'Holding';
    {
      // pollution in one line: how much ground is fouled, and where the ocean stands against its lines
      const ground = st.list.filter(t => !t.flooded && t.terrain !== 'sea' && t.poll > 0.08).length,
        oc = st.ocean || 0,
        L = S.POLLUTE.lines,
        peak = st.oceanPeak || 0;
      const sea =
        oc < 0.005
          ? ''
          : `The ocean is ${Math.round(oc * 100)}% polluted${oc < L[0] ? ', and still clearing on its own' : peak >= L[2] ? ', past saving' : peak >= L[1] ? ', and will never be clean again' : ', and no longer clears on its own'}.`;
      $('seaWords').textContent = (
        fishWords.trim() +
        (ground ? ` ${ground} tile${ground > 1 ? 's' : ''} of ground polluted.` : '') +
        (sea ? ' ' + sea : '')
      ).trim();
    }
    // the ship
    // The ship is the goal from the first minute: the panel is always there, and always names the one next step toward it.
    const showShip = true;
    $('ship').classList.toggle('bare', !st.pad);
    $('ship').hidden = false;
    {
      const step = shipStep(),
        pop = Math.floor(st.pop),
        short = pop - st.ship.seats;
      const html =
        `<b class="snext">Next</b> ${step}` +
        (st.pad // the seats mean nothing until there is a pad to build the ship on
          ? `<span class="seats${short > 0 ? ' bad' : ''}">${st.ship.seats} seats for ${pop} ${pop === 1 ? 'person' : 'people'}${short > 0 ? `: ${short} would be left behind` : ''}</span>`
          : '');
      if ($('shipGoal').dataset.sig !== html) {
        $('shipGoal').dataset.sig = html;
        put('shipGoal').innerHTML = html;
      }
    }
    if (showShip) {
      $('shipBar').firstElementChild.style.transform = `scaleX(${S.readiness(st)})`;
      $('shipPct').textContent = `${Math.round(S.readiness(st) * 100)}%`;
      const allDone = COMP_ORDER.every(c => st.ship.comp[c].done);
      const rows =
        COMP_ORDER.map(c => {
          const cs = st.ship.comp[c],
            can = !cs.done && !!st.pad && S.has(st, COMPONENTS[c].req),
            state = S.compState(st, c);
          return `<button class="comp${cs.done ? ' ok' : cs.on ? ' on' : can ? ' hold' : ' shut'}" data-c="${c}"${can ? '' : ' disabled'} title="${cs.done ? 'Complete' : !can ? esc(state) : cs.on ? 'Click to pause. Nothing more is taken for it until you start it again.' : 'Click to start the pad crew on it. They take what it needs from your stores as it comes in.'}"><span>${COMPONENTS[c].name}</span><b>${esc(state)}${
            can && !cs.on
              ? ` · ${S.costText(
                  Object.fromEntries(
                    Object.entries(COMPONENTS[c].cost)
                      .map(([r, q]) => [r, Math.ceil(q - (cs.got[r] || 0))])
                      .filter(x => x[1] > 0),
                  ),
                )}`
              : ''
          }</b><i>${cs.done ? '✓' : !can ? '' : cs.on ? 'Pause' : 'Start'}</i></button>`;
        }).join('') +
        (allDone && st.ship.seats < S.SHIP.maxSeats
          ? `<button class="comp${st.ship.seatsOn ? ' on' : ' hold'}" data-c="seats" title="Each cabin ring is ${S.SHIP.seatStep} more seats for ${S.SHIP.seatCost} steel."><span>More seats</span><b>${st.ship.seats} of ${S.SHIP.maxSeats}${st.ship.seatsOn ? ', adding' : ''}</b><i>${st.ship.seatsOn ? 'Pause' : 'Start'}</i></button>`
          : '');
      if ($('shipList').dataset.sig !== rows) {
        $('shipList').dataset.sig = rows;
        put('shipList').innerHTML = rows;
      }
      $('shipWords').textContent = !st.pad
        ? ''
        : S.shipReady(st)
          ? `Ready, with ${st.ship.seats} seats.`
          : COMP_ORDER.some(c => !st.ship.comp[c].done && !st.ship.comp[c].on && S.has(st, COMPONENTS[c].req)) &&
              !COMP_ORDER.some(c => st.ship.comp[c].on && !st.ship.comp[c].done)
            ? 'Nothing is being built. Start a part when you can spare what it costs.'
            : st.pad.workers === 0 && !st.pad.machines && S.padBusy(st)
              ? 'The pad has no crew.'
              : st.queue.length
                ? `The crew leaves alone what ${TECH[(S.queueBlock(st) || { id: st.queue[0] }).id].name} will cost.`
                : '';
      $('boardBtn').hidden = !S.shipReady(st);
    }
    // weather banner
    const ev = st.ev,
      cur = ev.active || ev.pending;
    $('event').hidden = !cur;
    if (cur) {
      const E = EVENTS[cur.id];
      $('event').className = 'panel' + (E.good ? ' good' : '');
      $('evName').textContent = E.name;
      $('evText').textContent = ev.active ? E.now : E.warn;
      $('evTime').textContent = (ev.active ? '' : 'in ') + fmtT(cur.t);
    }
    renderCard();
    // worked ground greens over
    for (const t of worked)
      if (workedStep(t) !== t.v.worked.step) {
        if (workedStep(t) >= WORKED_LEFT.length) {
          t.v.worked = null;
          worked.delete(t);
        }
        decorate(t);
      }
    // forests thin and thicken, and marshes grow in
    for (const t of st.list) {
      if (t.flooded) continue;
      if (t.terrain === 'meadow' && (t.v.kind !== groundKind(t) || (t.v.kind === 'ash' && t.v.ashStage !== ashStage(t)))) decorate(t);
      if ((t.terrain === 'forest' && t.v.q !== standQ(t)) || (t.terrain === 'marsh' && t.v.q !== marshQ(t))) decorate(t);
    }
    milestones();
    if (tool || giving) refreshOverlay();
    // what needs attention
    const al = [],
      site = status => {
        const b = st.bld.find(b => b.status === status);
        return b ? 't' + b.tile.i : '';
      };
    if (st.warm >= S.TIP1 && !S.shipReady(st))
      al.push([
        'warn',
        `The world is past its first tipping point. The ship is ${Math.round(S.readiness(st) * 100)}% built: see The ship for the next step.`,
        '',
      ]);
    {
      const dying = st.list.filter(S.withering);
      if (dying.length)
        al.push([
          'warn',
          `${dying.length} tile${dying.length > 1 ? 's' : ''} of living ground ${dying.length > 1 ? 'are' : 'is'} dying of pollution: the first turns bare in ${fmtT(Math.min(...dying.map(S.witherIn)))}.`,
          't' + dying.sort((a, b) => S.witherIn(a) - S.witherIn(b))[0].i,
        ]);
    }
    if (st.pop > st.house) al.push(['warn', `${Math.ceil(st.pop - st.house)} more people than rooms. Crowding makes them unhappy.`, 'kT']);
    if (st.mood < 0.3)
      al.push(['', st.mood < 0.2 ? 'People are miserable, and some are leaving.' : 'People are unhappy. Work is slow.', 'c']);
    if (st.hunger > 0) al.push(['', st.res.food < 1 ? 'No food. People are going hungry.' : 'Hunger is easing.', 'kF']);
    if (unplug)
      al.push([
        '',
        `${unplug} site${unplug > 1 ? 's have' : ' has'} no power source beside ${unplug > 1 ? 'them' : 'it'}.`,
        site('unplugged'),
      ]);
    if (starved)
      al.push([
        'warn',
        `${starved} site${starved > 1 ? 's are' : ' is'} short of power. The source beside ${starved > 1 ? 'them' : 'it'} is overloaded.`,
        site('nopower'),
      ]);
    if (crewlessN() >= CREW_FOLD)
      al.push(['', `${crewlessN()} sites have no crew. Build homes for more people, or choose in Colony which work comes first.`, 'c']);
    const fullR = known.filter(r => st.full[r]);
    if (fullR.length && started && !notes.miles.fullTip) {
      notes.miles.fullTip = 1; // once a game
      note(`${RES[fullR[0]].name} is full. Its crews stand idle until there is room: use some, or build a storehouse.`, 'warn');
    }
    {
      const spent = st.bld.filter(b => b.status === 'spent');
      if (spent.length)
        al.push([
          'warn',
          spent.length > 1
            ? `${spent.length} sites have used up their deposits: ${[...new Set(spent.map(b => DEFS[b.type].name.toLowerCase()))].join(', ')}. Remove them.`
            : `The ${DEFS[spent[0].type].name.toLowerCase()} has used up its deposit. Remove it.`,
          't' + spent[0].tile.i,
        ]);
    }
    if (!rs && canTech) al.push(['warn', 'The lab has nothing to work on.', 'r']);
    // what the old guidance line said that nothing else does, once the opening is over
    if (notes.miles.opened) {
      if (net('food') < -0.03 && st.res.food < 40 && !st.hunger) al.push(['warn', 'Food is running down.', 'kF']);
      if (st.pop >= st.house && st.pop <= st.house * S.CROWD && st.pop > 0)
        al.push(['warn', 'No room to grow. Children come when there are homes and food to spare.', 'kT']);
      if (!S.homeFor(st) && st.bld.some(b => b.type === 'habitat' && b.band === 'bad'))
        al.push([
          'warn',
          'The only rooms left are in bad homes, and nobody will take them.',
          't' + st.bld.find(b => b.type === 'habitat' && b.band === 'bad').tile.i,
        ]);
      if (st.idle >= 3) al.push(['warn', `${st.idle} colonists have nothing to do. Build, or upgrade a site.`, 'c']);
      if (S.has(st, 'rocketry') && !st.pad) al.push(['warn', 'Build the launch pad on high ground. Its crew builds the ship.', 'kI']);
    }
    for (const b of S.activeBuffs(st)) al.push(['warn', `${b.name}: ${fmtT(b.until - st.t)} left.`, '']);
    // a mark of renown waits with no clock; the chip is the way to give it (#134)
    if (st.marks > 0 && !giving)
      al.unshift(['good', `★ ${st.marks > 1 ? `${st.marks} marks` : 'A mark'} of renown to give. Choose the site.`, 'g']);
    const alh = started
      ? al
          .slice(0, 4)
          .map(a =>
            a[2]
              ? `<button class="${a[0]}" data-go="${a[2]}">${esc(a[1])}<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button>`
              : `<div class="${a[0]}">${esc(a[1])}</div>`,
          )
          .join('')
      : '';
    if ($('alerts').innerHTML !== alh) $('alerts').innerHTML = alh;
    // build bar
    const tsig =
      S.BUILD_ORDER.filter(ty => !DEFS[ty].tech || S.has(st, DEFS[ty].tech)).join() +
      S.has(st, 'replant') +
      fresh +
      cat +
      '|' +
      trayFilterSig();
    if (tsig !== sigTools) {
      sigTools = tsig;
      buildTools();
    }
    for (const b of $('tools').querySelectorAll('.tool')) {
      const ty = b.dataset.t,
        cost = LW[ty] ? LW[ty].cost : S.placeCost(st, ty);
      b.classList.toggle('poor', !S.afford(st, cost) || (ty === 'pad' && !!st.pad));
      b.classList.toggle('nofit', !!sel && !tool && !fitsHere(ty, sel)); // with a tile picked out, what cannot go on it steps back
      b.classList.toggle('nudge', ty === 'habitat' && st.arrived === false && S.afford(st, cost)); // not a rule, a suggestion
      const c = b.querySelector('.c'),
        h = costHtml(cost);
      if (c._h !== h) {
        put(c).innerHTML = h;
        c._h = h;
      }
    }
    // The opening's next step, one plain sentence at the foot of the status column. It is a tutorial: once a first project
    // has been chosen it retires for good, and the status chips say what is wrong from then on.
    {
      let h = '';
      const cnt = ty => S.count(st, ty);
      if (!notes.miles.opened && started && (rs || Object.keys(st.tech).length)) notes.miles.opened = 1;
      if (notes.miles.opened) h = '';
      else if (st.arrived === false)
        h =
          st.res.timber < DEFS.habitat.cost.timber && !st.landed
            ? 'Nothing here is yours yet. Click a forest tile and fell it by hand for timber.'
            : st.landed
              ? 'Nobody lives here yet. Build a habitat (T) and four colonists move in.'
              : 'Build a habitat (T) and four colonists move in. The clock starts with the first thing you build.';
      else if (st.hunger > 0.3 || st.pop > st.house * S.CROWD)
        h = ''; // the status chip above says it
      else if (!cnt('farm') && !cnt('pasture') && !cnt('dock'))
        h = 'Start with food: a farm by the river, a pasture on a herd, or a dock beside a shoal.';
      else if (!cnt('camp'))
        h = 'A foresters camp beside forest brings a steady trickle of timber. For a lot at once, fell a forest tile by hand.';
      else if (!cnt('lab'))
        h = 'Put a water wheel on the river and a lab beside it: a lab needs power next door. Research opens everything else.';
      else if (unplug) h = 'Power only reaches the sites right beside its source. Put a wheel next to the lab.';
      else if (!rs && canTech) h = 'Press R and pick a first project. Research opens everything else.';
      const tip = started && h ? `<div class="tip"><span class="caps">Next</span>${esc(h)}</div>` : '';
      if ($('advice').innerHTML !== tip) $('advice').innerHTML = tip;
      syncToolCard();
    }
    if (sel) renderInsp(true);
    if ($('techVeil').classList.contains('show')) renderTech();
    if (drawer) renderColony();
    // the light turns as the world warms
    const k = Math.min(1, Math.pow(W / 70, 0.8));
    heat = k;
    document.body.style.background = `radial-gradient(ellipse at 50% 40%,rgb(${(22 + 78 * k) | 0},${(32 + 10 * k) | 0},${(46 - 30 * k) | 0}) 0%,rgb(${(10 + 36 * k) | 0},${(14 + 4 * k) | 0},${(22 - 10 * k) | 0}) 55%,#07090e 100%)`;
    $('haze').style.opacity = Math.max(0, Math.min(1, (W - 8) / 50)).toFixed(3);
    $('haze').classList.toggle('shimmer', W >= S.TIP1);
  }

  // The build tray, in one table (Morgan's, shared with trays A and B): seven tabs, each opened by its first letter, and
  // the rows of each tab with what is in them. A named row is a group chip on its tab; a row with no name is a tab's only
  // row. Land and Nature are the two answers the research tree calls Hold the sea and Cool the world.
  // A tab appears once something in it is open.
  const TRAY = [
    {
      name: 'Town',
      key: 't',
      rows: [
        ['People', ['habitat', 'pub', 'lab']],
        ['Stores and rail', ['storehouse', 'station', 'rail', 'tunnel', 'hole']],
      ],
    },
    { name: 'Food', key: 'f', rows: [['', ['farm', 'pasture', 'mill', 'greenhouse', 'dock', 'boat']]] },
    {
      name: 'Materials',
      key: 'm',
      rows: [
        ['Wood', ['camp', 'sawmill', 'plantation', 'grove']],
        ['Stone and ore', ['quarry', 'mine', 'crane', 'umine', 'bore', 'drill', 'dredge']],
      ],
    },
    {
      name: 'Power',
      key: 'p',
      rows: [
        ['Clean', ['wheel', 'tidal', 'dam', 'turbine']],
        ['Burning', ['burner', 'oilplant']], // these warm the world
        ['Atomic', ['reactor', 'fusion']],
      ],
      every: ['substation'], // joins any of them to the sites it serves, so it is at the end of every group
    },
    {
      name: 'Industry',
      key: 'i',
      rows: [
        ['Fuel', ['kiln', 'still', 'well', 'refinery', 'rig', 'platform']],
        ['Works', ['smelter', 'arc', 'factory']],
        ['Ship', ['cryo', 'pad']],
      ],
    },
    {
      name: 'Land',
      key: 'l',
      rows: [
        ['Ground', ['fill', 'level', 'levee', 'pump', 'reclaim']], // shaping the island
        ['Water', ['channel', 'pond', 'unriver', 'irrigate']],
      ],
    },
    {
      name: 'Nature',
      key: 'n',
      rows: [
        ['Growing', ['plant', 'marsh', 'kelp', 'reef']], // healing it
        ['Clean-up', ['treat', 'remediate', 'capture']],
      ],
    },
  ];
  const CATS = Object.fromEntries(TRAY.map(tab => [tab.name, tab.rows.flatMap(r => r[1]).concat(tab.every || [])])), // everything in each tab
    EVERY = Object.fromEntries(TRAY.map(tab => [tab.name, tab.every || []])), // in a tab whichever group is picked
    CATKEY = Object.fromEntries(TRAY.map(tab => [tab.name, tab.key]));
  const onWater = ty => !!DEFS[ty] && DEFS[ty].on[0] === 'water';
  const wrongSide = (ty, t) => t.flooded !== onWater(ty) && !(t.platform && t.flooded && S.DECK.includes(ty)); // a tool's tiles: sea, land, or a platform's deck
  let cat = 'Food', // the tab the tool in hand is from
    cardFor = null,
    sigTCard = '';
  const techOf = ty => (LW[ty] ? LW[ty].tech : DEFS[ty].tech);
  const open = ty => !techOf(ty) || S.has(st, techOf(ty));
  const openCats = () => Object.keys(CATS).filter(k => CATS[k].some(open));
  // ---- filters over the tray ----
  // A crowded tab splits into small groups, and remembers the one you last picked. "Here" shows what fits the selected
  // tile, from every tab; "/" searches every tab by name.
  // a tab's groups are its named rows
  const SUBS = Object.fromEntries(
    TRAY.filter(tab => tab.rows.length > 1).map(tab => [tab.name, Object.fromEntries(tab.rows.map(([name, list]) => [name, list]))]),
  );
  // a tab as rows, [name, list]: its groups, or the whole tab as one unnamed row
  const trayRows = c => (SUBS[c] ? Object.entries(SUBS[c]).concat(EVERY[c].length ? [['', EVERY[c]]] : []) : [['', CATS[c]]]);
  const SUB_MIN = 6; // a tab shows its groups once it holds this many things
  // each tab remembers the group last picked in it, across reloads; a first visit opens on its first group
  const GROUP_KEY = 'tidefall-tray-groups';
  const subPick = (() => {
    try {
      return JSON.parse((store && store.getItem(GROUP_KEY)) || '{}') || {};
    } catch (err) {
      return {};
    }
  })();
  const groupOf = c => {
    const gs = subsOf(c);
    return gs.length ? (gs.includes(subPick[c]) ? subPick[c] : gs[0]) : null;
  };
  const pickGroup = (c, g) => {
    subPick[c] = g;
    try {
      if (store) store.setItem(GROUP_KEY, JSON.stringify(subPick));
    } catch (err) {
      /* remembered for this visit only */
    }
  };
  let query = null, // null: not searching
    here = false;
  const trayFilterSig = () => [groupOf(cat), query, here && sel ? sel.i : -1, sel ? 1 : 0].join('|');
  const nameOf = ty => (LW[ty] || DEFS[ty]).short || (LW[ty] || DEFS[ty]).name;
  // would this fit the tile, if you could pay for it
  const fitsHere = (ty, t) => {
    let ok;
    if (LW[ty]) ok = S.canWork(st, ty, t);
    else if (wrongSide(ty, t)) return false;
    else if (t.b) ok = t.b.type === S.siteFor(ty, t) ? S.canUpgrade(st, t) : { ok: false };
    else ok = S.canPlace(st, ty, t);
    return ok.ok || /^Need (\d|room)/.test(ok.why || '');
  };
  const allOpen = () => Object.values(CATS).flat().filter(open);
  // what the tray shows
  function trayList() {
    if (query !== null) {
      const q = query.trim().toLowerCase();
      return allOpen().filter(ty => !q || [nameOf(ty), (LW[ty] || DEFS[ty]).name].some(n => n.toLowerCase().includes(q)));
    }
    if (here && sel) return allOpen().filter(ty => fitsHere(ty, sel));
    const list = CATS[cat].filter(open),
      g = groupOf(cat);
    return g ? list.filter(ty => SUBS[cat][g].includes(ty) || EVERY[cat].includes(ty)) : list;
  }
  const subsOf = c => {
    if (!SUBS[c] || CATS[c].filter(open).length < SUB_MIN) return [];
    return Object.keys(SUBS[c]).filter(g => SUBS[c][g].some(open));
  };
  const toolBtn = ty => {
    const isNew = fresh && techOf(ty) === fresh;
    return `<button class="tool${isNew ? ' new' : ''}${tool === ty ? ' on' : ''}" data-t="${ty}"><svg viewBox="0 0 24 24"><path d="${ICON[ty]}"/></svg><span class="n">${nameOf(ty)}</span><span class="c"></span>${DEFS[ty] && DEFS[ty].need && !DEFS[ty].hand && S.powerNeed(ty, 1) > 0 ? `<i class="pw" title="Needs power">ϟ${S.powerNeed(ty, 1)}</i>` : ''}</button>`;
  };
  function buildTools() {
    if (fresh) {
      const c = Object.keys(CATS).find(k => CATS[k].some(ty => techOf(ty) === fresh));
      if (c) {
        cat = c;
        // and the group the new thing is in, so it is in sight
        const ty = CATS[c].find(x => techOf(x) === fresh),
          g = SUBS[c] && Object.keys(SUBS[c]).find(k => SUBS[c][k].includes(ty));
        if (g && subsOf(c).includes(g) && groupOf(c) !== g) pickGroup(c, g);
      }
    }
    const cats = openCats();
    if (!cats.includes(cat)) cat = cats[0];
    const groups = subsOf(cat);
    const sub = groupOf(cat);
    if (here && !sel) here = false;
    const filtering = query !== null || here;
    const chips = [];
    if (!filtering) for (const g of groups) chips.push(`<button class="subb${sub === g ? ' on' : ''}" data-sub="${g}">${g}</button>`);
    if (sel && started)
      chips.push(
        `<button class="subb here${here ? ' on' : ''}" data-here="1" title="What fits the selected tile, from every tab">Here</button>`,
      );
    if (query !== null)
      chips.push(
        `<span class="tsearch"><input id="traySearch" type="search" placeholder="Search every tab" value="${esc(query)}" autocomplete="off"></span>`,
      );
    const list = trayList();
    $('tools').innerHTML =
      `<div class="cats">${cats.map(k => `<button class="catb${k === cat && !filtering ? ' on' : ''}${fresh && k !== cat && CATS[k].some(ty => techOf(ty) === fresh) ? ' new' : ''}" data-cat="${k}">${k}<kbd>${CATKEY[k].toUpperCase()}</kbd></button>`).join('')}<button class="catb srch${query !== null ? ' on' : ''}" data-search="1" title="Search every tab">⌕<kbd>/</kbd></button></div>` +
      // the panel over the tabs: the chip row (always there, empty or not, so it is the same height on every tab) and the
      // buildings. It shows only while the tray is open; the tab row under it never moves.
      `<div class="tpanel"><div class="subs">${chips.length ? chips.join('') : '<span class="subb ghost" aria-hidden="true">·</span>'}</div>` +
      `<div class="trow">${list.length ? list.map(toolBtn).join('') : `<span class="faint tnone">${query !== null ? 'Nothing by that name.' : 'Nothing you know fits this tile.'}</span>`}</div></div>`;
    for (const b of $('tools').querySelectorAll('.catb[data-cat]'))
      b.onclick = e => {
        clearTimeout(tabAim.t);
        tabAim.c = null;
        const same = b.dataset.cat === cat && query === null && !here;
        if (e.pointerType && e.pointerType !== 'mouse') setOpen(!(same && trayOpen));
        else setOpen(true);
        cat = b.dataset.cat;
        query = null;
        here = false;
        fresh = null;
        buildTools();
        hud();
      };
    $('tools').querySelector('[data-search]').onclick = () => (query === null ? openSearch() : closeSearch());
    // a group opens on a click, or once the pointer rests on it a moment, as the tabs do
    const toGroup = g => {
      clearTimeout(subAim);
      if (groupOf(cat) === g) return;
      pickGroup(cat, g);
      buildTools();
      hud();
    };
    for (const b of $('tools').querySelectorAll('[data-sub]')) {
      b.onclick = () => toGroup(b.dataset.sub);
      b.onpointerenter = e => {
        if (e.pointerType !== 'mouse') return;
        clearTimeout(subAim);
        subAim = setTimeout(() => toGroup(b.dataset.sub), TAB_DWELL);
      };
      b.onpointerleave = () => clearTimeout(subAim);
    }
    const hb = $('tools').querySelector('[data-here]');
    if (hb)
      hb.onclick = () => {
        here = !here;
        query = null;
        buildTools();
        hud();
      };
    const box = $('traySearch');
    if (box) {
      box.oninput = () => {
        query = box.value;
        buildTools();
      };
      box.onkeydown = e => {
        if (e.key === 'Escape') {
          e.stopPropagation();
          closeSearch();
        } else if (e.key === 'Enter') {
          e.stopPropagation();
          const first = trayList()[0];
          if (first) {
            closeSearch();
            setTool(first);
          }
        }
      };
      if (document.activeElement !== box) {
        box.focus();
        box.setSelectionRange(box.value.length, box.value.length);
      }
    }
    for (const b of $('tools').querySelectorAll('.tool')) {
      const ty = b.dataset.t;
      b.onclick = () => setTool(tool === ty ? null : ty);
      b.onpointerenter = () => {
        cardFor = ty;
        syncToolCard();
      };
      b.onpointerleave = () => {
        if (cardFor === ty) cardFor = null;
        syncToolCard();
      };
    }
  }
  // ---- the tray folds: at rest only its tabs show ----
  // Pointing at the tray opens it on the tab under the pointer. Pointing at another tab switches to it once the pointer
  // rests there a moment (TAB_DWELL); a pointer heading up into the open panel is passing through, so tabs it crosses
  // on the way do not switch. It folds a moment after the pointer leaves. A letter, / or Here open it from the keyboard;
  // then it folds on Esc, on a click on the map, or once the pointer has been in it and left. A finger taps a tab open.
  const TAB_DWELL = 150,
    FOLD_AFTER = 350;
  let trayOpen = false,
    inTray = false,
    foldT = 0;
  const tabAim = { c: null, t: 0 };
  let subAim = 0; // the group the pointer is resting on, counting down
  function setOpen(on) {
    clearTimeout(foldT);
    if (trayOpen === on) return;
    trayOpen = on;
    $('tools').classList.toggle('open', on);
  }
  function switchTab(c) {
    if (c === cat && query === null && !here) return;
    cat = c;
    query = null;
    here = false;
    fresh = null;
    buildTools();
    hud();
  }
  {
    const el = $('tools'),
      tabAt = (x, y) => {
        const b = document.elementFromPoint(x, y);
        return b && b.closest('.catb[data-cat]');
      };
    el.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'mouse' || !started) return;
      inTray = true;
      if (!trayOpen) {
        const b = tabAt(e.clientX, e.clientY);
        if (b) switchTab(b.dataset.cat); // from rest, the tab pointed at opens at once: nothing is open to lose
        setOpen(true);
      } else clearTimeout(foldT);
    });
    el.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || !trayOpen) return;
      const b = e.target.closest && e.target.closest('.catb[data-cat]');
      if (!b || (b.dataset.cat === cat && query === null && !here)) {
        clearTimeout(tabAim.t);
        tabAim.c = null;
        return;
      }
      const c = b.dataset.cat,
        up = e.movementY < 0;
      if (c === tabAim.c && !up) return; // already counting down on this tab
      clearTimeout(tabAim.t);
      tabAim.c = c;
      tabAim.t = setTimeout(() => {
        tabAim.c = null;
        switchTab(c);
      }, TAB_DWELL);
    });
    el.addEventListener('pointerleave', e => {
      if (e.pointerType !== 'mouse') return;
      inTray = false;
      clearTimeout(tabAim.t);
      tabAim.c = null;
      if (query !== null) return; // typing a search: it stays until the search is closed
      clearTimeout(foldT);
      foldT = setTimeout(() => setOpen(false), FOLD_AFTER);
    });
    // a click anywhere off the tray folds it
    addEventListener('pointerdown', e => {
      if (trayOpen && !e.target.closest('#bar')) {
        if (query !== null) query = null;
        setOpen(false);
        buildTools();
      }
    });
  }
  function openSearch() {
    query = '';
    here = false;
    setOpen(true);
    buildTools();
    hud();
  }
  function closeSearch() {
    query = null;
    if (!inTray) setOpen(false);
    buildTools();
    hud();
  }
  // A group's letter opens it; the same letter again steps through what is in it.
  function catKey(k) {
    const c = openCats().find(x => CATKEY[x] === k);
    if (!c || !started) return false;
    setOpen(true);
    if (cat !== c || query !== null || here) {
      cat = c;
      query = null;
      here = false;
      fresh = null;
      buildTools();
      setTool(trayList()[0]);
    } else {
      // the same letter steps through what the tab is showing
      const list = trayList();
      setTool(list[(list.indexOf(tool) + 1) % list.length]);
    }
    hud();
    return true;
  }
  // The card over the tray: what the thing under the pointer (or in hand) is, what it costs, who it likes beside it.
  const lname = ty => (DEFS[ty] ? DEFS[ty].name : ty).toLowerCase();
  // One or two plain lines for each thing you can build: what it is for, and the one thing it needs. The card shows this;
  // the whole description is on hover. Figures come from the rules, so they cannot drift.
  const pm = v => Math.round(v * 60);
  const GIST = {
    habitat: () =>
      'A cottage for 4, a block for 10, a tower for 20. More rooms by fresh water, forest and other homes; most by the sea. People are slow to move into a poor home: keep industry and pollution from the door.',
    farm: () =>
      'Steady food from open ground. Best by a river (a pond gives half as much, the sea nothing). Its soil wears out unless a pasture stands beside it.',
    pasture: () => 'Keeps a herd: more food than a farm, and the farms beside it never wear out their soil. It must stand on a herd.',
    dock: () => 'Fishes the shoals beside it for steady food. It goes on the shore, next to a shoal.',
    boat: () => 'Anchors on a shoal out at sea and fishes it. The sea cannot drown it.',
    mill: () => `Boosts the farms and pastures touching it: +${S.CATALYST.mill.pct}% food each, per level. Needs a crew.`,
    greenhouse: () =>
      'A great deal of food under glass. It likes what a farm likes, and no dry spell or warming touches it. Costly, and it draws more power the warmer the world gets.',
    reef: () =>
      'Sinks a reef in open water. Fish gather on it, the shoals beside it come back faster, and the shore beside it is sheltered from storms.',
    lab: () => 'Makes knowledge for research. Every person in it counts the same, so bigger labs want more crew and much more power.',
    storehouse: () =>
      `Holds +${S.STORE_BY[0]} of every stock, makes every producer touching it ×1.35, and joins the sites around it as neighbours.`,
    pub: () =>
      `Crews it serves work +${S.PUB_TIERS[0].lift}% and homes are happier. A storehouse or station carries it further. Eats food.`,
    rail: () => 'One tile of track. Joins warehouses into one, and carries people between stations and warehouses.',
    tunnel: () => 'Track through a peak, where ordinary track cannot go. It carries on from track.',
    station: () =>
      `The heart of a town. Habitats in range hold ×${S.STN.rooms[0]} and share a pub; people who can walk to it ride the track to work.`,
    camp: () =>
      'Steady timber from the forest beside it: put it where three or more forest tiles touch it. Worked without rest, the forest thins and gives less.',
    sawmill: () =>
      `Boosts the timber sites touching it: +${S.CATALYST.sawmill.pct}% each, per level, and a camp beside it thins its forest half as fast. Needs a crew.`,
    quarry: () => 'Steady stone from a hill. It never runs out.',
    mine: () =>
      `Goes on an ore vein or a coal seam. On a vein: ${pm(S.MINE_ORE)} ore a minute a level, and it never runs out. On a seam it is a coal mine, and digs fuel until the seam is gone.`,
    crane: () => `Boosts the mines, quarries, coal mines and drills touching it: +${S.CATALYST.crane.pct}% each, per level. Needs a crew.`,
    plantation: () =>
      `A timber farm on meadow, within ${S.WATER_REACH} tiles of a river or pond. More for every plantation beside it. It does not cool the world.`,
    grove: () =>
      "A greenhouse for trees: it goes on any ground, even bare, and pollution does not touch it. Needs power. Three times a plantation's timber, and it cools the world.",
    umine: () =>
      "Digs uranium out of a fallen star's crater until it is gone; over a star that sank, it stands on an offshore platform. Reactors burn it.",
    drill: () => 'Ore from deep under any hill, stripped or not, and more of it than a mine. Wants a big crew and a lot of power.',
    wheel: () => 'Clean power for the sites beside it. It stands in the river: more power further downstream. Stops in a dry spell.',
    tidal: () => 'Clean, steady power from the tide, with no crew. It stands in the shallows beside land.',
    burner: () =>
      `${S.FIRE.burner.p} power a level for the sites beside it, burning ${pm(S.FIRE.burner.f)} fuel a minute at full load. Works anywhere, and smokes.`,
    turbine: () =>
      'Clean power for the sites beside it. Stronger on high ground, strongest on an offshore platform. It stops when the wind drops.',
    substation: () =>
      'Carries power further: every source and site within its reach shares one grid, and substations near each other join up.',
    dam: () => 'A great deal of clean power from the river. The tile upstream drowns into a pond.',
    oilplant: () =>
      `${S.FIRE.oilplant.p} power a level, burning ${pm(S.FIRE.oilplant.f)} fuel a minute at full load. Nothing else heats the world as fast.`,
    reactor: () =>
      `${S.REACTOR.p} power a level from a little uranium, with no smoke. It must have fresh water beside it, or it melts down.`,
    fusion: () => `${S.FUSION.p} power a level from a little helium. No smoke, no water, nothing to melt.`,
    kiln: () =>
      `Burns ${pm(S.DEFS.kiln.inp.timber)} timber into ${pm(S.FUEL.kiln)} fuel a minute, and more of both the better it is placed. Cheap and early; it is the forest that pays.`,
    pit: () => `Digs ${pm(S.FUEL.pit)} fuel a minute a level from a coal seam, with nothing to feed it, until the seam is gone. Dirty.`,
    well: () => `Pumps ${pm(S.OIL.well)} crude a minute a level from an oil seep on land, for a refinery. It pollutes the ground.`,
    platform: () => 'A deck in open water. An oil rig, a dredge, a uranium mine, a wind turbine or a substation can stand on it.',
    dredge: () =>
      `Drags ${pm(S.NODULES.rate)} ore a minute a level from a nodule field on the deep bed, until it is gone. It stands on a platform, needs power, and is the dirtiest thing at sea.`,
    rig: () =>
      `Pumps ${pm(S.OIL.rig)} crude a minute a level from oil under the sea. It stands on a platform, powers itself, and now and then spills.`,
    refinery: () =>
      `Turns ${pm(S.DEFS.refinery.inp.oil)} crude into ${pm(S.OIL.fuel)} fuel a minute a level: the richest fuel there is, and the dirtiest.`,
    still: () =>
      `Turns ${pm(S.DEFS.still.inp.food)} food into ${pm(S.FUEL.still)} fuel a minute a level, and more of both the better it is placed. Clean, anywhere, and hungry.`,
    smelter: () => 'Burns fuel to turn ore into steel. Best beside a mine and a fuel maker. It pollutes the ground around it.',
    arc: () => 'Turns ore into steel with power alone: no fuel, no smoke.',
    factory: () => 'Turns steel and ore into electronics. Best beside a smelter and a lab.',
    fill: () => 'Raises an empty tile by one, up to height 4, so the sea reaches it later.',
    levee: () => 'A sea wall round one tile: the sea must rise further to take it.',
    pump: () => 'Keeps its tile and the tiles beside it dry against a higher sea, while it has power and a crew.',
    reclaim: () => 'Fills a grown marsh to make open ground you can build on.',
    level: () =>
      'Takes an empty tile down a step. A hill comes down to bare ground and gives its stone; with Deep survey, a peak comes down to a hill.',
    channel: () => 'Extends a river onto a tile beside a river or a pond, or starts one from a spring. It flows downhill from there.',
    pond: () => 'Turns open ground into still fresh water, for the farms and homes beside it. Cheap on a spring.',
    irrigate: () => 'Turns bare, dry ground into meadow. Needs a river or pond within three tiles.',
    plant: () => 'Saplings on open ground. They are slow to become forest, and cool the world little until then.',
    marsh: () => 'Reeds on the shore. Grown, they hold the sea back, cool the world, and help docks and boats beside them.',
    kelp: () => 'A kelp forest in the shallows. It cleans the water, spreads by itself, and can be cut for food.',
    treat: () => 'Catches part of the pollution from the sites around it before it reaches the ground.',
    remediate: () => 'Digs out polluted ground on one empty tile. Slow and costly; scarred ground never fully heals.',
    capture: () => 'Pulls heat out of the sky: the only cooling strong enough to turn a runaway world. Needs a great deal of power.',
    pad: () => 'Where the ship is built, part by part. High ground only, and only one.',
    bore: () => 'Drills a peak for the helium under it. Propellant and fusion both need helium.',
    cryo: () => 'Turns fuel and helium into propellant: the only thing that lifts a ship.',
  };
  const gistOf = (ty, blurb) => (GIST[ty] ? GIST[ty]() : (/^(?:.*?[.!?](?=\s|$)){1,2}/.exec(blurb) || [blurb])[0]);
  function syncToolCard() {
    const ty = cardFor || tool,
      el = $('toolCard');
    if (!ty || !started) {
      if (sigTCard) {
        sigTCard = '';
        el.hidden = true;
      }
      return;
    }
    const lw = LW[ty],
      d = DEFS[ty],
      cost = lw ? lw.cost : S.placeCost(st, ty),
      held = (tool === ty && !cardFor) || tool === ty;
    // The card for a tool is a glance: what it is and costs, one sentence, and a row of small facts in pictures.
    // The whole description is on hover; what goes with what is in the Clusters guide; why a tile is good is on the tile.
    const blurb = lw ? lw.blurb : d.blurb,
      first = gistOf(ty, blurb),
      svgOf = k => `<svg class="ri" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k] || ''}"/></svg>`;
    let h = `<div class="tch"><b>${lw ? lw.name : d.name}</b><span>${costHtml(cost)}</span></div><p title="${esc(blurb)}">${first}</p>`;
    if (d) {
      const facts = [];
      if (d.jobs)
        facts.push(`<span class="tcc" title="Crew, by level">${rico('people', '#f1e4c8')}${d.jobsBy ? d.jobsBy.join('/') : d.jobs}</span>`);
      if (d.need)
        facts.push(
          `<span class="tcc pw" title="Power it needs, by level${d.hand ? '. It works by hand at level 1' : ''}">${rico('power', '#ffe07a')}${d.needBy ? d.needBy.join('/') : d.need}</span>`,
        );
      if (d.warm) facts.push(`<span class="tcc bad" title="Running it warms the world">warms</span>`);
      if (S.FOULS[ty]) facts.push(`<span class="tcc bad" title="It pollutes the ground around it">pollutes ${S.FOULS[ty][1]}</span>`);
      {
        // a cost no store could hold yet: more storage is the way to it, not waiting
        const over = Object.entries(S.placeCost(st, ty)).filter(([r, q]) => q > S.capOf(st, r));
        if (over.length)
          facts.push(
            `<span class="tcc bad" title="Your stores cannot hold this much yet. Build storehouses, or upgrade them.">needs room for ${over.map(([r, q]) => `${Math.ceil(q)} ${RES[r].name.toLowerCase()}`).join(', ')}</span>`,
          );
      }
      for (const x of (S.LIKES[ty] || [])
        .filter(x => open(x.of))
        .sort((a, b) => b.pct - a.pct)
        .slice(0, 4))
        facts.push(
          `<span class="tcc ${x.pct > 0 ? 'good' : 'bad'}" title="${x.of === ty ? 'Another one' : esc(lname(x.of))} beside it">${svgOf(x.of)}${x.pct > 0 ? '+' : '−'}${Math.round(Math.abs(x.pct) * (x.pct > 0 ? S.ADJ : 1))}%</span>`,
        );
      if (facts.length) h += `<div class="tcr">${facts.join('')}</div>`;
    }
    if (h !== sigTCard) {
      sigTCard = h;
      el.innerHTML = h;
      el.hidden = false;
    }
  }
  // while a tool is in hand the bottom-left column steps aside: the tile under the pointer says what matters
  const placing = () => $('hud').classList.toggle('placing', !!tool && started);
  function setTool(t) {
    if (t !== tool) snd('tick');
    giving = false; // any tool, or none, puts down a mark of renown that was being given
    if (nudging) {
      nudging = false; // or a falling star that was being aimed
      setMarks('nudge', []);
    }
    tool = t;
    $('tip').style.display = 'none';
    if (t) {
      // the tray follows the tool: its tab is the one in use, and its row the one that tab shows at rest
      const c = Object.keys(CATS).find(k => CATS[k].includes(t));
      if (c) {
        cat = c;
        const g = SUBS[c] && Object.keys(SUBS[c]).find(k => SUBS[c][k].includes(t));
        if (g && subsOf(c).length) pickGroup(c, g);
        query = null;
        here = false;
        buildTools();
      }
    }
    for (const b of $('tools').querySelectorAll('.tool')) b.classList.toggle('on', b.dataset.t === t);
    $('cancelTool').hidden = !t;
    syncToolCard();
    placing();
    if (t) {
      sel = null;
      renderInsp();
      refreshOverlay();
    } else clearOverlay();
  }

  // ---------- placement overlay: what every spot would give, and why ----------
  const MOODS = [
    [0.75, 'Thriving'],
    [0.55, 'Content'],
    [0.4, 'Uneasy'],
    [0.25, 'Unhappy'],
    [-1, 'Miserable'],
  ];
  const moodWord = m => MOODS.find(x => m > x[0])[1];
  function yieldText(type, val) {
    const d = DEFS[type];
    if (type === 'habitat') return `${Math.round(val)}`;
    if (S.SOURCES.includes(type)) return `${Math.round(val)}`;
    if (type === 'storehouse') return '';
    if (type === 'pad') return `×${val.toFixed(1)}`;
    if (type === 'capture') return `−${(val * 60).toFixed(1)}`;
    if (type === 'pump') return '';
    if (d.out) return `${Math.round(val * 60)}`;
    return '';
  }
  const yieldUnit = type =>
    type === 'habitat'
      ? 'rooms'
      : S.SOURCES.includes(type)
        ? 'power'
        : type === 'pad'
          ? 'build speed'
          : DEFS[type].out
            ? `${RES[DEFS[type].out].name.toLowerCase()} a minute`
            : '';
  let overlay = [],
    chips = [],
    linkGood = new Set(),
    linkBad = new Set(),
    linkLines = null,
    lastHoverKey = '';
  function clearOverlay() {
    for (const o of overlay) o.el.remove();
    overlay = [];
    clearLinks();
  }
  let clubRings = [];
  function clearLinks() {
    for (const c of chips) c.el.remove();
    chips = [];
    linkGood = new Set();
    linkBad = new Set();
    if (linkLines) {
      if (linkLines.parent) linkLines.parent.remove(linkLines);
      linkLines.geometry.dispose();
      linkLines.material.dispose();
      linkLines = null;
    }
    for (const m of clubRings) if (m.parent) m.parent.remove(m);
    clubRings = [];
    lastHoverKey = '';
  }
  // The placement overlay. Every tile a tool may go on shows what the site would make there, and why:
  // ×n for a storehouse, ◆ for a cluster, and ▲ / ▼ for neighbours it would lift or hurt.
  // Tiles are ranked by one thing: what the colony would make a minute if the site were built there (`S.siteGain`).
  const BEST_PLACES = 3;
  // an amount a minute, as it is written on a tile: whole above ten, one place below
  const amount = n => `${n > 0 ? '+' : '−'}${Math.abs(n) >= 9.95 ? Math.round(Math.abs(n)) : Math.abs(n).toFixed(1)}`;
  // Giving a mark of renown (#134): every site that can take one shows what it would gain, and a click gives it. Worked out
  // again every couple of seconds at most: each figure tries the mark on the site and its neighbours.
  function startGiving() {
    if (!(st.marks > 0)) return;
    setTool(null);
    giving = true;
    giveAt = 0;
    sel = null;
    renderInsp();
    $('cancelTool').hidden = false;
    refreshOverlay();
    hud(true);
  }
  function giveOverlay() {
    if (!(st.marks > 0)) {
      giving = false;
      $('cancelTool').hidden = !tool;
      return clearOverlay();
    }
    const now = performance.now();
    if (now - giveAt > 2000) {
      giveAt = now;
      const out = [];
      for (const b of st.bld) if (S.canRenown(st, b.tile).ok) out.push({ t: b.tile, g: S.renownGain(st, b.tile) });
      // ranked within each kind of output against the best of that kind, and a little for every site it lifts as a neighbour
      const top = {};
      for (const d of out) top[d.g.unit] = Math.max(top[d.g.unit] || 0.0001, d.g.net);
      for (const d of out) d.score = d.g.net / top[d.g.unit] + 0.25 * d.g.rows.length;
      const best = new Set(
        out
          .slice()
          .sort((a, b) => b.score - a.score)
          .slice(0, BEST_PLACES),
      );
      for (const d of out) d.rank = best.has(d) ? 'best' : '';
      giveCache = out;
    }
    const have = new Map(overlay.map(o => [o.t.i, o])),
      next = [];
    for (const d of giveCache) {
      let o = have.get(d.t.i);
      if (!o) {
        const el = document.createElement('div');
        $('labels').appendChild(el);
        o = { t: d.t, el };
      } else have.delete(d.t.i);
      const html = `<b>★${d.g.unit && Math.abs(d.g.own.n) > 0.04 ? amount(d.g.own.n) : ''}</b>${d.rank === 'best' ? '<u>most</u>' : ''}${
        d.g.rows.length ? `<span><i class="mu" title="sites it lifts as a neighbour">▲${d.g.rows.length}</i></span>` : ''
      }`;
      const cls = 'lab ' + d.rank + (d.g.rows.length ? ' rich' : '');
      if (o.html !== html) o.el.innerHTML = o.html = html;
      if (o.el.className !== cls) o.el.className = cls;
      next.push(o);
    }
    have.forEach(o => o.el.remove());
    overlay = next;
  }
  let ovSig = '',
    ovAt = 0,
    ovCache = [];
  const OV_STALE = 8000; // how long the build preview's figures stand when nothing it depends on has changed
  function overlayData() {
    const sig =
        tool +
        '|' +
        st.bld.length +
        '|' +
        st.bld.reduce((a, b) => a + b.level * 7 + (b.eff || 0), 0) +
        '|' +
        Object.keys(st.tech).length +
        '|' +
        Math.floor(st.sea * 4) +
        '|' +
        st.bld.reduce((a, b) => a + (b.status === 'ok' ? 0 : 1) + (b.wreck ? 3 : 0), 0) + // what has stopped
        '|' +
        Object.keys(st.fx || {}).join() + // the weather
        '|' +
        st.list.reduce((a, t) => a + (t.terrain === 'forest' ? 1 : 0) + (t.river ? 3 : 0) + (t.levee ? 5 : 0) + (t.flooded ? 7 : 0), 0), // the ground
      now = performance.now();
    // nothing it depends on has changed: keep the figures, and look again only now and then, for what drifts (soil, thinning)
    if (sig === ovSig && now - ovAt < OV_STALE) {
      for (const d of ovCache) {
        const same = d.t.b && d.t.b.type === S.siteFor(tool, d.t);
        d.ok = (same ? S.canUpgrade(st, d.t) : S.canPlace(st, tool, d.t)).ok;
      }
      return ovCache;
    }
    ovSig = sig;
    ovAt = now;
    PERF.overlays = (PERF.overlays || 0) + 1;
    const out = [],
      isSrc = S.SOURCES.includes(tool);
    for (const t of st.list) {
      if (wrongSide(tool, t) || (t.terrain === 'peak' && tool !== 'bore' && tool !== 'umine')) continue;
      const same = !!(t.b && t.b.type === S.siteFor(tool, t));
      const ok = same ? S.canUpgrade(st, t) : S.canPlace(st, tool, t);
      if (!ok.ok && !/^Need (\d|room)/.test(ok.why || '')) continue;
      const lvl = same ? t.b.level + 1 : 1,
        busy = S.nbrs(st, t).some(n => n && (n.b || S.nbrs(st, n).some(m => m && m.b))),
        g = S.siteGain(st, tool, t, lvl, !busy), // with nothing near, there is nothing for it to change
        ef = g.ef;
      const x = Object.assign({ neighbours: 1, hub: 1, cluster: 1, commute: 1, housed: 0 }, ef.x);
      const home = S.siteFor(tool, t) === 'habitat',
        mine = r => (home ? r.unit !== 'rooms' : r.unit === g.unit),
        lifts = g.rows.filter(mine).reduce((a, r) => a + Math.max(0, r.n - r.lost), 0), // what it adds, before anything it takes
        takes = g.rows.filter(mine).reduce((a, r) => a + Math.min(0, r.n - r.lost) + r.lost, 0); // what it takes, the felled forest with it
      out.push({
        t,
        same,
        ok: ok.ok,
        g,
        ef,
        x,
        lifts,
        takes,
        unplugged: !!ef.unplugged,
        text: same
          ? '▲'
          : ef.unplugged
            ? 'ϟ'
            : tool === 'storehouse'
              ? ef.links.length
                ? `+${ef.links.length}`
                : '·'
              : home || isSrc
                ? `${Math.round(g.own.n)}`
                : g.unit && Math.abs(g.net) > 0.04
                  ? amount(g.net)
                  : '·',
      });
    }
    // Rank by what the colony would make: the change in the site's own unit. A home is counted twice over, in rooms and
    // in what its people add to the sites they can reach, each as a share of the best on offer, though its tile shows
    // only its rooms; a storehouse by all it adds to the sites it joins.
    const fresh = out.filter(d => !d.same && !d.unplugged),
      top = k => Math.max(0.0001, ...fresh.map(k));
    const topRooms = top(d => d.g.own.n),
      topGoods = top(d => d.g.goods);
    for (const d of out) {
      const g = d.g,
        ty = S.siteFor(tool, d.t);
      d.score = d.unplugged
        ? 0
        : ty === 'habitat'
          ? g.own.n / topRooms + Math.max(0, g.goods) / topGoods
          : tool === 'storehouse'
            ? g.goods
            : g.net;
    }
    const best = Math.max(0, ...out.filter(d => !d.same).map(d => d.score));
    // the three that make the most say so: enough to give a choice, few enough to read at a glance
    const top3 = new Set(
      out
        .filter(d => !d.same && d.ok && d.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, BEST_PLACES),
    );
    for (const d of out)
      d.rank = d.same ? 'up' : top3.has(d) ? 'best' : best > 0 && d.score >= best * 0.72 ? 'good' : d.score <= 0 ? 'nil' : '';
    return (ovCache = out);
  }
  function refreshOverlay() {
    if (giving && started) return giveOverlay();
    if (!tool || LW[tool] || !started) {
      for (const o of overlay) o.el.remove();
      overlay = [];
      ovSig = '';
      ovCache = [];
      markBest();
      return;
    }
    const have = new Map(overlay.map(o => [o.t.i, o])),
      next = [];
    for (const d of overlayData()) {
      const t = d.t;
      let o = have.get(t.i);
      if (!o) {
        const el = document.createElement('div');
        $('labels').appendChild(el);
        o = { t, el };
      } else have.delete(t.i);
      const marks = [];
      if (!d.same && !d.unplugged) {
        if (d.x.hub > 1.004) marks.push(`<i class="mh" title="a storehouse in reach">×${+d.x.hub.toFixed(2)}</i>`);
        if (d.x.cluster > 1.004) marks.push(`<i class="mc" title="its cluster">◆×${+d.x.cluster.toFixed(2)}</i>`);
        if (d.x.housed > 0.001 && S.commutes(tool))
          marks.push(`<i class="mw" title="its crew can live within reach">⌂+${Math.round(S.WALK.bonus * d.x.housed)}%</i>`);
        // what it adds to the sites it touches, and what it takes from them: already in the number, shown so it can be seen.
        // A home shows one number, its rooms: what its people add is in the ranking and on the hover card, not on the tile.
        if (d.lifts > 0.04 && S.siteFor(tool, t) !== 'habitat')
          marks.push(`<i class="mu" title="what it adds to other sites, a minute">▲${amount(d.lifts).slice(1)}</i>`);
        if (d.takes < -0.04) marks.push(`<i class="md" title="what it takes from other sites, a minute">▼${amount(d.takes).slice(1)}</i>`);
      }
      const html = `<b>${d.text}</b>${d.rank === 'best' && d.ok && !d.same ? '<u>most</u>' : ''}${marks.length ? `<span>${marks.join('')}</span>` : ''}`;
      const cls =
        'lab ' +
        d.rank +
        (!d.same && d.g.net < -0.04 ? ' neg' : '') +
        (d.ok ? '' : ' poor') +
        (marks.length ? ' rich' : '') +
        (hover === t ? ' hov' : '');
      if (o.html !== html) {
        o.el.innerHTML = html;
        o.html = html;
      }
      if (o.el.className !== cls) o.el.className = cls;
      next.push(o);
    }
    have.forEach(o => o.el.remove());
    overlay = next;
    markBest();
  }
  // The tiles that make the most for the tool in hand wear a gold ring on the ground that breathes; the next wear a fainter one.
  let bestRings = [];
  const bestMat = {
    best: new THREE.MeshBasicMaterial({ color: 0xffcf86, transparent: true, opacity: 0.9, depthWrite: false }),
    good: new THREE.MeshBasicMaterial({ color: 0xe8a33d, transparent: true, opacity: 0.4, depthWrite: false }),
  };
  function markBest() {
    const want = tool && !LW[tool] && started ? ovCache.filter(d => (d.rank === 'best' || d.rank === 'good') && d.ok) : [],
      sig = want.map(d => d.t.i + d.rank[0]).join();
    if (sig === markBest.sig) return;
    markBest.sig = sig;
    for (const m of bestRings) if (m.parent) m.parent.remove(m);
    bestRings = want.map(d => {
      const m = new THREE.Mesh(RING, bestMat[d.rank]);
      m.position.set(d.t.x, topY(d.t) + 0.06, d.t.z);
      m.renderOrder = 5;
      if (d.rank === 'best') m.scale.setScalar(1.04);
      world.add(m);
      return m;
    });
  }
  // The tint laid over the ground a site would foul, in three strengths. Shared geometry and materials: a hover adds meshes, nothing else.
  const FOUL_TINT = {
    least: 0.06,
    geo: new THREE.CircleGeometry(0.93, 6).rotateX(-Math.PI / 2),
    mats: [0.22, 0.38, 0.56].map(
      o => new THREE.MeshBasicMaterial({ color: 0xc8502c, transparent: true, opacity: o, depthWrite: false, depthTest: false }),
    ),
  };
  function showLinks(t) {
    const key = tool + '|' + (t ? t.i : -1) + '|' + (t && t.b ? t.b.level : 0);
    if (key === lastHoverKey) return;
    clearLinks();
    lastHoverKey = key;
    if (t && tool === 'unriver' && (t.river || t.terrain === 'lake')) {
      // what filling it would do, on the map: the ground that runs dry is tinted, the stretch that pools is ringed
      const plan = S.fillPlan(st, t),
        lay = (x, geo, mat) => {
          const m = new THREE.Mesh(geo, mat);
          m.position.set(x.x, topY(x) + 0.09, x.z);
          m.renderOrder = 4;
          world.add(m);
          clubRings.push(m);
        };
      for (const d of plan.dry) lay(d, FOUL_TINT.geo, FOUL_TINT.mats[d === t ? 2 : 1]);
      for (const u of plan.ponds) lay(u, RING, tideMat[2]);
    }
    if (!t || !tool || LW[tool]) return;
    const same = t.b && t.b.type === S.siteFor(tool, t);
    if (!same && !S.canPlace(st, tool, t).ok && !/^Need (\d|room)/.test(S.canPlace(st, tool, t).why || '')) return;
    const lvl = same ? t.b.level + 1 : 1,
      e = S.effect(st, tool, t, lvl);
    // the cluster this would join, or begin: every tile of it ringed in its family's colour, this one included
    const club = S.FAM_OF[tool] ? S.clusterAt(st, t, tool) : null;
    if (club && club.size > 1)
      for (const c of club.tiles) {
        const m = new THREE.Mesh(RING, cluMat[club.fam]);
        m.position.set(c.x, Math.max(topY(c), c.flooded ? st.sea * H : -9) + 0.09, c.z);
        m.scale.setScalar(c === t ? 1.12 : 0.9);
        m.renderOrder = 6;
        world.add(m);
        clubRings.push(m);
      }
    // where it would foul: every tile under its plume is tinted, strongest at the site and fading with distance
    for (const o of same ? [] : S.plumeOf(st, tool, t, lvl)) {
      if (o.c < FOUL_TINT.least) continue;
      const m = new THREE.Mesh(FOUL_TINT.geo, FOUL_TINT.mats[o.c > 0.5 ? 2 : o.c > 0.25 ? 1 : 0]);
      m.position.set(o.t.x, Math.max(topY(o.t), o.t.flooded || o.t.terrain === 'sea' ? st.sea * H : -9) + 0.07, o.t.z);
      m.renderOrder = 4;
      world.add(m);
      clubRings.push(m);
    }
    const pos = [],
      col = [];
    for (const l of e.links) {
      (l.good ? linkGood : linkBad).add(l.i);
      const n = st.list[l.i],
        c = l.good ? [0.65, 0.83, 0.51] : [0.91, 0.44, 0.35];
      if (l.via !== undefined) {
        const h = st.list[l.via];
        (l.good ? linkGood : linkBad).add(h.i);
        pos.push(t.x, topY(t) + 0.25, t.z, h.x, topY(h) + 0.25, h.z, h.x, topY(h) + 0.25, h.z, n.x, topY(n) + 0.25, n.z);
        col.push(...c, ...c, ...c, ...c);
      } else {
        pos.push(t.x, topY(t) + 0.25, t.z, n.x, topY(n) + 0.25, n.z);
        col.push(...c, ...c);
      }
    }
    for (const r of S.ripple(st, tool, t, lvl)) {
      const n = st.list[r.i];
      const el = document.createElement('div');
      el.className = 'chipf ' + (r.pct > 0 ? 'good' : 'bad');
      el.textContent = `${r.pct > 0 ? '+' : '−'}${Math.abs(r.pct)}%`;
      $('labels').appendChild(el);
      chips.push({ el, t: n });
      (r.pct > 0 ? linkGood : linkBad).add(r.i);
      if (!e.links.some(l => l.i === r.i)) {
        const c = r.pct > 0 ? [0.65, 0.83, 0.51] : [0.91, 0.44, 0.35];
        pos.push(t.x, topY(t) + 0.25, t.z, n.x, topY(n) + 0.25, n.z);
        col.push(...c, ...c);
      }
    }
    if (pos.length) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      linkLines = new THREE.LineSegments(
        g,
        new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.95, depthTest: false }),
      );
      linkLines.renderOrder = 5;
      world.add(linkLines);
    }
  }
  // ---------- feedback: pulses, floating numbers, milestones ----------
  let fxList = [],
    lastNet = {};
  const ringGeo = new THREE.RingGeometry(0.82, 0.98, 6);
  // One travelling light per real cluster milestone. Sweep across the long
  // dimension, so neighbouring plots meet at the same instant and a distant
  // warehouse link never paints intervening ground as part of the group.
  const clusterLights = new Set();
  function endClusterLight(f) {
    world.remove(f.mesh);
    f.mesh.geometry.dispose();
    f.mesh.material.dispose();
    clusterLights.delete(f);
  }
  function lightCluster({ fam, tier, tiles: ids }) {
    const tiles = new Set(ids);
    for (const f of clusterLights) {
      if (!ids.some(i => f.tiles.has(i))) continue;
      // A demolition and rebuild can legitimately form a new group in the
      // same places before the next frame. Compare the actual sites too.
      if (
        f.fam === fam &&
        f.tier === tier &&
        f.tiles.size === tiles.size &&
        ids.every(i => f.anchors.get(st.list[i])?.site === st.list[i].b)
      )
        return;
      endClusterLight(f); // a merge or a higher tier replaces the earlier contour
    }
    // A quick succession of placements can leave earlier build rings running.
    fxList = fxList.filter(f => {
      if (!f.placement || !tiles.has(f.placement.i)) return true;
      world.remove(f.m);
      f.m.material.dispose();
      return false;
    });
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches,
      travel = Math.min(1.2, 0.32 + tiles.size * 0.16),
      members = ids.map(i => st.list[i]),
      span = a => Math.max(...a) - Math.min(...a),
      wide = span(members.map(t => t.x)) >= span(members.map(t => t.z)),
      along = (x, z) => (wide ? 0.95 * x + 0.31 * z : 0.95 * z - 0.31 * x),
      centers = members.map(t => along(t.x, t.z)),
      start = Math.min(...centers) - 1,
      rate = reduced ? 0 : travel / (span(centers) + 2),
      positions = [],
      delays = [],
      lights = [],
      glints = [],
      indices = [],
      anchors = new Map(members.map(t => [t, { site: t.b, slots: [] }]));
    function point(t, x, z, flash, rim, dx = 0, dy = 0) {
      const i = delays.length;
      anchors.get(t).slots.push(i);
      positions.push(x, topY(t), z);
      delays.push((along(x, z) - start) * rate);
      lights.push(flash, rim);
      glints.push(dx, dy);
      return i;
    }
    const quad = (a, b, c, d) => indices.push(a, b, c, c, b, d);
    // The bright core follows only exterior edges. The softer wash also
    // crosses interior edges, then falls away to leave the group outlined.
    const r = Math.sqrt(0.75),
      corners = [
        [r, 0.5],
        [r, -0.5],
        [0, -1],
        [-r, -0.5],
        [-r, 0.5],
        [0, 1],
      ],
      outside = [
        [0.28, 0, 0],
        [0.72, 0.56, 0.08],
        [0.89, 1, 0.95],
        [0.99, 1, 1],
        [1, 0.4, 0.45],
      ],
      inside = [
        [0.28, 0, 0],
        [0.84, 0.69, 0.06],
        [1, 0.95, 0.15],
      ];
    for (const t of members) {
      const ring = S.nbrs(st, t);
      let gleam = tier > 1 && !reduced;
      ring.forEach((n, k) => {
        const [x, z] = corners[k],
          [u, v] = corners[(k + 1) % 6],
          shared = anchors.has(n);
        let a, b;
        for (const [radius, flash, rim] of shared ? inside : outside) {
          const c = point(t, t.x + x * radius, t.z + z * radius, flash, rim),
            d = point(t, t.x + u * radius, t.z + v * radius, flash, rim);
          if (a !== undefined) quad(a, b, c, d);
          a = c;
          b = d;
        }
        if (shared && t.i < n.i) {
          // Carry the contour down a step only at an exposed corner.
          for (const [px, pz, side] of [
            [x, z, 5],
            [u, v, 1],
          ]) {
            if (anchors.has(ring[(k + side) % 6])) continue;
            const at = (site, s) => point(site, t.x + px + (n.x - t.x) * s, t.z + pz + (n.z - t.z) * s, 1, 0.9);
            quad(at(t, -0.033), at(t, 0.033), at(n, -0.033), at(n, 0.033));
          }
        } else if (!shared && gleam) {
          // One small four-point glint catches the advancing edge at tier two.
          gleam = false;
          const star = (dx, dy) => point(t, t.x + 0.47 * (x + u), t.z + 0.47 * (z + v), 1, 0, dx, dy);
          quad(star(-0.21, 0), star(0, -0.045), star(0, 0.045), star(0.21, 0));
          quad(star(0, -0.14), star(-0.05, 0), star(0.05, 0), star(0, 0.34));
        }
      });
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setIndex(indices);
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute('aDelay', new THREE.Float32BufferAttribute(delays, 1));
    geometry.setAttribute('aLight', new THREE.Float32BufferAttribute(lights, 2));
    geometry.setAttribute('aGlint', new THREE.Float32BufferAttribute(glints, 2));
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uAge: { value: reduced ? 0.36 : 0 },
        uTravel: { value: reduced ? 0 : travel },
        uTint: { value: new THREE.Color(FAMCOL[fam]).lerp(new THREE.Color(0xffbc49), tier > 1 ? 0.72 : 0.4) },
      },
      vertexShader: `
        attribute float aDelay;
        attribute vec2 aLight, aGlint;
        uniform float uAge;
        varying vec3 vLight;
        void main() {
          float d = uAge + 0.12 - aDelay;
          float hot = smoothstep(-0.06, 0.09, d) * (1.0 - smoothstep(0.14, 0.47, d));
          vLight = vec3(aLight, d);
          vec4 p = modelViewMatrix * vec4(position, 1.0);
          p.xy += aGlint * hot;
          gl_Position = projectionMatrix * p;
        }`,
      fragmentShader: `
        uniform float uAge, uTravel;
        uniform vec3 uTint;
        varying vec3 vLight;
        void main() {
          float d = vLight.z;
          float on = smoothstep(-0.06, 0.09, d);
          float hot = on * (1.0 - smoothstep(0.14, 0.47, d));
          // Keep the outside edge lit as the wave reaches the last plot.
          // Interior lines fall away so the outline reads as one group.
          float finish = smoothstep(-0.21, 0.09, uAge - uTravel);
          float fade = 1.0 - smoothstep(0.46, 0.95, uAge - uTravel);
          float edge = smoothstep(0.19, 0.9, vLight.y);
          vec3 rim = mix(uTint, vec3(1.0, 0.97, 0.62), edge * (0.32 + 0.68 * finish));
          float glow = mix(vLight.y * (0.91 + 0.09 * finish), vLight.x, hot);
          gl_FragColor = vec4(mix(rim, vec3(1.0, 1.0, 0.91), hot), glow * on * fade);
        }`,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = 'cluster light';
    mesh.renderOrder = 4.5;
    mesh.frustumCulled = false;
    world.add(mesh);
    clusterLights.add({ fam, tier, tiles, anchors, mesh, age: 0, reduced, life: reduced ? 1.2 : travel + 0.95 });
  }
  function animateClusterLights(live) {
    for (const f of clusterLights) {
      f.age += live;
      if (f.age >= f.life) {
        endClusterLight(f);
        continue;
      }
      if (!f.reduced) f.mesh.material.uniforms.uAge.value = f.age;
      const position = f.mesh.geometry.attributes.position;
      let cid;
      for (const [t, anchor] of f.anchors) {
        if (t.b !== anchor.site || t.b?.fam !== f.fam || t.b.tier < f.tier || (cid !== undefined && t.b.cid !== cid)) {
          endClusterLight(f);
          break;
        }
        cid = t.b.cid;
        const y = Math.max(t.v.clu.position.y, topY(t) + (t.levee ? S.WALL * H : 0)) + 0.075;
        if (anchor.y === y) continue;
        anchor.y = y;
        for (const i of anchor.slots) position.setY(i, y);
        position.needsUpdate = true;
      }
    }
  }
  function pulse(t, color, delay, placement) {
    if (placement && clusterLights.size) for (const f of clusterLights) if (f.tiles.has(t.i)) return;
    const m = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: color || 0xe8a33d, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }),
    );
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = Math.PI / 6;
    m.position.set(t.x, topY(t) + 0.06, t.z);
    m.renderOrder = 4;
    world.add(m);
    fxList.push({ kind: 'ring', m, placement: placement && t, t: -(delay || 0), life: 0.8 });
  }
  function floater(t, text, cls, delay) {
    const el = document.createElement('div');
    el.className = 'floatf ' + (cls || '');
    el.textContent = text;
    el.style.opacity = 0;
    $('labels').appendChild(el);
    fxList.push({ kind: 'float', el, tile: t, t: -(delay || 0), life: cls === 'slam' ? 2.8 : 1.6 });
  }
  const snapshot = t =>
    S.nbrs(st, t)
      .filter(n => n && n.b && !n.flooded)
      .map(n => [n, S.effect(st, n.b.type, n, n.b.level).val]);
  function celebrate(t, before, big) {
    pulse(t, big ? 0xffcf86 : 0xe8a33d, 0, true);
    if (big) pulse(t, 0xffcf86, 0.18, true);
    let k = 0;
    for (const [n, was] of before) {
      if (!n.b) continue;
      const now = S.effect(st, n.b.type, n, n.b.level).val;
      if (was > 0 && Math.abs(now - was) / was > 0.005) {
        const pct = Math.round((now / was - 1) * 100);
        k++;
        pulse(n, pct > 0 ? 0xa6d382 : 0xe8705a, 0.12 + k * 0.05, pct > 0);
        floater(n, `${pct > 0 ? '+' : '−'}${Math.abs(pct)}%`, pct > 0 ? 'good' : 'bad', 0.12 + k * 0.05);
      }
    }
  }
  function act(t, fn, big) {
    const before = snapshot(t),
      was = big && t.b ? yieldText(t.b.type, S.effect(st, t.b.type, t, t.b.level).potential) : '';
    const ok = fn();
    if (!ok) snd('nope');
    if (ok) {
      snd(big ? 'up' : 'place');
      drainEvents();
      celebrate(t, before, big);
      if (big && t.b) {
        const now = yieldText(t.b.type, S.effect(st, t.b.type, t, t.b.level).potential);
        if (was && now && was !== now) floater(t, `${was} → ${now} ${yieldUnit(t.b.type)}`, 'good');
        pulse(t, 0xfff0c2, 0.36, true);
        pulse(t, 0xffcf86, 0.54, true);
      }
    }
    return ok;
  }
  const MILES = [
    ['steel', s => s.res.steel >= 1, 'First steel. Upgrades, industry and the hull are now within reach.'],
    ['elec', s => s.res.elec >= 1, 'First electronics.'],
    ['fuel', s => s.res.fuel >= 1, 'First fuel.'],
    ['pop10', s => s.pop >= 10, 'Ten of you now.'],
    ['pop20', s => s.pop >= 20, 'Twenty. The island is a village.'],
    ['pop40', s => s.pop >= 40, 'Forty. A town.'],
    ['lvl3', s => s.bld.some(b => b.level >= 3), 'A site reaches level 3.'],
    ['comp', s => S.COMP_ORDER.some(c => s.ship.comp[c].done), 'The first part of the ship is finished.'],
  ];
  function milestones() {
    if (!started) return;
    const got = [];
    for (const [k, test, text] of MILES)
      if (!notes.miles[k] && test(st)) {
        notes.miles[k] = 1;
        got.push(text);
        logLine(text);
      }
    if (got.length) toast(got.join('\n'), 'mile'); // firsts that land together share one notice, so they fill one place in the stack
  }

  // ---------- decision card ----------
  // One effect of an option, as a chip: its icon, a large figure, what it applies to, and for how long.
  const SITES = { all: 'all work', dock: 'docks', boat: 'boats', factory: 'the electronics works' },
    sitesOf = types => types.map(t => SITES[t] || DEFS[t].name.toLowerCase() + 's').join(' and '),
    signed = n => (n > 0 ? '+' : '−') + Math.abs(n),
    LAND = {
      foul: n => [`${n}`, `tile${n > 1 ? 's' : ''} polluted`, 0],
      waste: n => [`${n}`, `tile${n > 1 ? 's' : ''} poisoned`, 0, 'for good'],
      forest: n => [signed(n), `forest tile${Math.abs(n) > 1 ? 's' : ''}`, n > 0],
      shoal: n => [signed(n), 'shoal', 1],
      vein: n => [signed(n), 'ore vein', 1],
      pond: n => [signed(n), 'pond', 1],
      spring: n => [signed(n), 'spring', 1],
      wall: n => [signed(n), 'sea wall', 0],
      herd: n => [signed(n), 'herd', 0, 'for good'],
      slick: n => [`${n}`, `tile${n > 1 ? 's' : ''} under oil`, 0],
      fire: n => [`${n}`, `forest tile${n > 1 ? 's' : ''} burning`, 0],
    };
  function fxChip(f) {
    const chip = (good, icon, big, text, when) =>
      `<span class="fx ${good ? 'good' : 'bad'}">${icon || ''}<b>${big}</b> ${text}${when ? ` <i>${when}</i>` : ''}</span>`;
    const site = t => (ICON[t] ? `<svg class="ri" viewBox="0 0 24 24"><path d="${ICON[t]}"/></svg>` : '');
    switch (f.k) {
      case 'res':
        return chip(f.n > 0, rico(f.r), signed(f.n), RES[f.r].name.toLowerCase(), 'now');
      case 'people':
        return chip(
          f.n > 0,
          rico('people', '#e9dcbb'),
          signed(f.n),
          Math.abs(f.n) === 1 ? 'colonist' : 'colonists',
          f.n > 0 ? 'for good' : 'lost',
        );
      case 'rate':
        return chip(f.pct > 0, f.out ? rico(f.out) : '', signed(f.pct) + '%', 'from ' + sitesOf(f.types), 'for ' + fmtT(f.secs));
      case 'mood':
        return chip(f.pct > 0, rico('people', '#e9dcbb'), signed(f.pct) + '%', 'mood', 'for ' + fmtT(f.secs));
      case 'warm':
        return chip(f.n < 0, '', signed(f.n), 'warming', 'of 100');
      case 'lost':
        return chip(false, site(f.type), '−' + f.n, DEFS[f.type].name.toLowerCase(), 'for good');
      case 'shut':
        return chip(
          false,
          f.type ? site(f.type) : '',
          f.n,
          `${f.type ? DEFS[f.type].name.toLowerCase() : 'site'}${f.n > 1 ? 's' : ''} shut`,
          'for ' + fmtT(f.secs),
        );
      case 'grow':
        return chip(true, '', '+' + f.pct + '%', 'forest', 'now');
      case 'soil':
        return chip(false, '', signed(f.pct) + '%', 'soil', f.n > 1 ? `on ${f.n} farms` : 'on a farm');
      case 'land': {
        const [big, text, good, when] = LAND[f.what](f.n);
        return chip(!!good, '', big, text, when);
      }
    }
    return '';
  }
  // What that effect comes to for this colony, as it stands now.
  function fxLine(f) {
    const amt = (n, r) => `<b class="${n > 0 ? 'g' : 'r'}">${signed(Math.round(n))} ${RES[r].name.toLowerCase()}</b>`,
      span = secs =>
        secs === 60
          ? 'the minute'
          : secs % 60 === 0
            ? `the ${['', '', 'two', 'three', 'four', 'five'][secs / 60] || secs / 60} minutes`
            : `the ${secs} seconds`;
    if (f.k === 'rate') {
      const top = Object.entries(f.est)
        .filter(([, n]) => Math.abs(n) >= 1)
        .sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]))
        .slice(0, 2);
      if (!top.length) return f.out ? `Your ${sitesOf(f.types)} are making nothing now, so this comes to nothing.` : '';
      return (
        `About ${top.map(([r, n]) => amt(n, r)).join(' and ')} over ${span(f.secs)}` +
        (f.out && f.sites
          ? `, at the ${Math.round(f.rate)} a minute your ${f.sites} ${f.sites > 1 ? sitesOf(f.types) : DEFS[f.types[0]].name.toLowerCase()} make${f.sites > 1 ? '' : 's'} now.`
          : '.')
      );
    }
    if (f.k === 'tech') return `You learn <b class="g">${esc(TECH[f.id].name)}</b>, whole and free.`;
    if (f.k === 'renown')
      return `A mark of renown to give: the site you choose makes <b class="g">${f.pct}% more</b>, for good, and counts twice to the sites beside it.`;
    if (f.k === 'people' && f.n > 0)
      return (
        (f.rooms >= f.n
          ? `You have <b>${f.rooms} room${f.rooms > 1 ? 's' : ''}</b> free.`
          : f.rooms > 0
            ? `You have only <b class="r">${f.rooms} room${f.rooms > 1 ? 's' : ''}</b> free: the rest will crowd.`
            : 'You have <b class="r">no rooms</b> free: they will crowd.') +
        ` They eat <b class="r">${Math.round(f.eats * f.n)} food</b> a minute between them.`
      );
    if (f.k === 'lost' && f.makes >= 1)
      return `${f.n > 1 ? 'They make' : 'It makes'} <b class="r">${Math.round(f.makes)} ${RES[f.out].name.toLowerCase()}</b> a minute now.`;
    if (f.k === 'shut' && f.loses >= 1) return `About ${amt(-f.loses, f.out)} while ${f.n > 1 ? 'they are' : 'it is'} shut.`;
    return '';
  }
  // ---- a glossary for the prompts ----
  // The first time a card names a thing a newcomer may not know (a shoal, a herd, a seam), it is underlined, and
  // hovering it says in a line or two what it is and what to do with it.
  const GLOSS = [
    [
      'shoal',
      /\bshoals?\b/i,
      'A school of fish at sea. A dock on the shore beside it, or a boat on it, lands steady food. Fished too hard, it thins out.',
    ],
    [
      'herd',
      /\bherds?\b/i,
      'Wild animals grazing a tile. A pasture on it gives more food than a farm for as long as the herd lasts, and keeps the soil of the farms beside it.',
    ],
    ['coal', /\bcoal seams?\b|\bseams?\b/i, 'Coal under the ground. A mine on it digs fuel until the seam runs out.'],
    [
      'vein',
      /\bore veins?\b|\bveins?\b/i,
      'Ore under the ground. A mine on it digs ore for as long as it stands, and a smelter makes the ore into steel.',
    ],
    [
      'oil',
      /\boil seeps?\b|\bcrude\b/i,
      'Oil under the ground or the sea. A well or a rig pumps it as crude, and a refinery makes it into fuel. It pollutes.',
    ],
    ['reef', /\breefs?\b/i, 'Built in open water. Fish gather on it, so it becomes a new shoal to fish.'],
    ['spring', /\bsprings?\b/i, 'Fresh water under a tile. A pond or a channel dug there taps it.'],
    [
      'forest',
      /\bforests?\b/i,
      'Trees. They cool the world and soak up pollution. A foresters camp beside them takes timber as they grow back; felled, a tile gives a lot of timber at once.',
    ],
    ['sapling', /\bsaplings?\b/i, 'Young trees, planted. They take a long time to grow into forest, and cool the world little until then.'],
    ['meadow', /\bmeadows?\b/i, 'Open grass. Farms, pastures and plantations need it. Polluted for long, it withers to bare ground.'],
    [
      'marsh',
      /\bmarsh(es)?\b/i,
      'Reeds on the shore. Grown, it holds the sea back, cools the world, and helps docks and boats beside it. Nothing can be built on it.',
    ],
    [
      'soil',
      /\bsoil\b/i,
      "How rich a farm's ground is. Farming wears it out unless a pasture stands beside the farm; fresh water beside it brings it back.",
    ],
    [
      'pollution',
      /\bpollut\w*\b|\bfoul\w*\b/i,
      'Dirt from industry, fires and spills. It spreads to the tiles around, hurts what grows there, and forests and marsh slowly soak it up.',
    ],
    ['wall', /\bsea walls?\b|\bwalls?\b/i, 'A sea wall round a tile, built from Land. The sea must rise further to take what it guards.'],
    ['crew', /\bcrews?\b/i, 'The colonists working a site. A site without its full crew makes less.'],
    ['drought', /\bdry spells?\b|\bdroughts?\b/i, 'Weather. Rivers run low: water wheels stop and farms by the river lose their water.'],
    [
      'storm',
      /\bstorms?\b/i,
      'Weather that crosses the island. While it passes the sea stands half a step higher, so low ground by the water is awash; boats stay in port and turbines turn harder.',
    ],
    [
      'tide',
      /\bsurges?\b/i,
      'A storm lifts the sea half a step while it passes. Buildings on ground that low stand idle until it falls back.',
    ],
    [
      'cyclone',
      /\bcyclones?\b/i,
      'Follows a storm once the world has tipped. It comes off the sea in a straight line, damages what it crosses and stops at high ground. A damaged site is rebuilt for half its cost.',
    ],
    [
      'renown',
      /\brenown(ed)?\b/i,
      'A mark the colony earns and you give to a site, one to a site, for good: it makes a quarter more (or holds a quarter more rooms), and it counts twice to the sites beside it.',
    ],
    [
      'remnant',
      /\bremnants?\b/i,
      'What the people before you left: wrecks in the shallows, ruins on good ground, caches buried out of sight.',
    ],
    [
      'star',
      /\bfalling stars?\b/i,
      'Comes down every few minutes on any tile, built on or not. It damages what it hits and leaves a crater, or sinks in the water. Every one holds uranium, though only Fission shows it.',
    ],
    ['eclipse', /\beclipses?\b/i, 'Rare. For a minute the island is dark: farms grow nothing, and labs learn twice as fast.'],
    ['redtide', /\bred tides?\b/i, 'A bloom where a fouled river meets the sea. Docks and boats near it catch half as much for a minute.'],
    // the game's own words, besides the world's (#51)
    [
      'comfort',
      /\bcomfort\b/i,
      'How good a home is to live in. Forest, fresh water, the sea and a pub beside it help; industry at the door, polluted air and bare ground hurt. A good home fills as people come; a poor one half as fast; a bad one a quarter as fast.',
    ],
    [
      'next',
      /\bmade next door\b/i,
      'A site that turns one stock into another makes a quarter more for each neighbour that makes what it uses: a smelter beside a mine, a kiln beside a camp.',
    ],
    [
      'cluster',
      /\bclusters?\b/i,
      `Touching sites of one family (fields, homes, metal, power…): three work ×${S.CLUSTER_X[0]}, five ×${S.CLUSTER_X[1]}, and each family gives a gift at three and at five. Touching through a storehouse counts.`,
    ],
    [
      'era',
      /\beras?\b/i,
      `A stage of research, from ${S.ERAS[0]} to ${S.ERAS[S.ERAS.length - 1]}. Each era's projects cost more knowledge.`,
    ],
    ['know', /\bknowledge\b/i, 'What labs make. Research is paid in it, a little at a time; what is not spent yet is stored.'],
    [
      'tip',
      /\btipping point\b|\btipped\b/i,
      `At ${S.TIP1} warming the planet starts warming itself, harder the further past it goes. Farms lose up to a quarter, and open meadow begins to dry out.`,
    ],
    [
      'noreturn',
      /\bno return\b/i,
      `At ${S.TIP2} warming it builds on itself until it runs away, unless it is brought back under ${S.TIP2 - 5}.`,
    ],
    ['priority', /\bpriorit(?:y|ies)\b/i, 'Which work gets people first when there are not enough to go round. Set it in Colony.'],
    ['keep', /\bkept back\b|\bkeep back\b/i, 'Stock that sites may not use up, held for building and research. Set it in Colony.'],
  ];
  // what each word is called in How to play's list, where its key will not do
  const GLOSS_NAME = {
    coal: 'Coal seam',
    vein: 'Ore vein',
    oil: 'Oil seep',
    wall: 'Sea wall',
    drought: 'Dry spell',
    tide: 'Storm surge',
    renown: 'Renowned',
    redtide: 'Red tide',
    next: 'Made next door',
    know: 'Knowledge',
    tip: 'Tipping point',
    noreturn: 'No return',
    keep: 'Kept back',
    star: 'Falling star',
  };
  const glossName = k => GLOSS_NAME[k] || k[0].toUpperCase() + k.slice(1);
  const GLOSS_BY = Object.fromEntries(GLOSS.map(([k, , d]) => [k, d]));
  function glossHtml(html) {
    const used = new Set(),
      marks = [];
    const out = html
      .split(/(<[^>]+>)/)
      .map(seg => {
        if (seg.startsWith('<')) return seg;
        for (const [k, re] of GLOSS)
          if (!used.has(k))
            seg = seg.replace(re, m => {
              used.add(k);
              marks.push(`<span class="gl" data-gl="${k}">${m}</span>`);
              return `\u0001${marks.length - 1}\u0002`; // a stand-in, so later terms never match inside the markup
            });
        return seg;
      })
      .join('');
    return out.replace(/\u0001(\d+)\u0002/g, (_, i) => marks[+i]);
  }
  {
    const tip = document.createElement('div');
    tip.id = 'gloss';
    tip.hidden = true;
    document.body.appendChild(tip);
    addEventListener('pointerover', e => {
      const g = e.target.closest && e.target.closest('.gl');
      if (!g) return void (tip.hidden = true);
      tip.textContent = GLOSS_BY[g.dataset.gl] || '';
      tip.hidden = false;
      const r = g.getBoundingClientRect(),
        w = tip.offsetWidth,
        h = tip.offsetHeight;
      tip.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2))}px`;
      tip.style.top = `${r.bottom + 6 + h > innerHeight ? r.top - h - 6 : r.bottom + 6}px`;
    });
    // A word in a button belongs to the button (an answer on a card, say): there, it only shows its tip.
    addEventListener('click', e => {
      const g = e.target.closest && e.target.closest('.gl');
      if (!g || g.closest('button')) return;
      tip.hidden = true;
      openGuide('words', g.dataset.gl);
    });
  }
  // A decision that happens somewhere waits on its tile (#125): its choices are on that tile's card, and the pin over it
  // drains as its window closes. Only the trading ship, which opens only where it can trade, and a decision with no place
  // still take the card at the top.
  function onTile(d) {
    return !!d && d.ti >= 0 && !EVENTS[d.id].trade;
  }
  function windowLeft(d) {
    return Math.max(0, Math.min(1, S.dilemmaLeft(st) / (d.secs || S.DECISION_SECS)));
  }
  function markWaiting(d) {
    const live = onTile(d) && started && !st.over ? st.list[d.ti] : null,
      star = started && !st.over ? S.starComing(st) : null; // a falling star seen coming drains its pin as it nears
    for (const b of beacons) {
      const on = b.t === live,
        fall = !!star && b.t === star.tile;
      b.el.classList.toggle('act', on || fall);
      if (on) b.el.style.setProperty('--left', windowLeft(d).toFixed(3));
      else if (fall) b.el.style.setProperty('--left', Math.min(1, star.left / star.secs).toFixed(3));
    }
  }
  function renderCard() {
    const el = $('card'),
      d = st.dilemma;
    markWaiting(d);
    el.hidden = !d || !started || !!st.over || onTile(d);
    if (el.hidden) {
      sigCard = '';
      return;
    }
    const E = EVENTS[d.id];
    if (E.trade) return renderTrade(el, d, E);
    // Drawn again when what you can afford changes, and every few seconds so the figures follow the colony. It is
    // updated in place: a card rebuilt under the pointer would eat the click.
    const sig =
      d.id +
      '|' +
      E.options.map((o, i) => (o.need && o.need(st) ? 'L' : S.whyNotDilemma(st, i) ? 0 : 1)).join('') +
      '|' +
      Math.floor(performance.now() / 4000);
    if (sig !== sigCard) {
      const fresh = !sigCard.startsWith(d.id + '|');
      sigCard = sig;
      const html =
        `<div class="caps ${E.tone || ''}">${toneWord(E)}${d.ti >= 0 ? ` · <button class="link show" data-show="${d.ti}">Show me ›</button>` : ''}</div><h2>${esc(E.name)}</h2><p>${esc(E.text)}</p>` +
        optsHtml(E) +
        '<div id="cardBar"><i></i></div>';
      if (fresh) el.innerHTML = glossHtml(html);
      else {
        const next = document.createElement('div');
        next.innerHTML = glossHtml(html);
        next.querySelector('#cardBar i').style.width = (el.querySelector('#cardBar i') || { style: {} }).style.width || '';
        morph(el, next);
      }
    }
    el.querySelector('#cardBar i').style.width = `${windowLeft(d) * 100}%`;
  }
  const toneWord = E =>
    E.tone === 'gift' ? 'A windfall · choose one' : E.tone === 'blow' ? 'A blow · choose what it costs you' : 'A decision';
  // The choices of the decision open now, each with what it costs and what it would do, in figures. The same buttons on
  // the top card and on a tile's card.
  function optsHtml(E) {
    const lock = o => (o.need ? o.need(st) : '');
    return E.options
      .map((o, i) => {
        const why = S.whyNotDilemma(st, i),
          lk = lock(o),
          last = i === E.options.length - 1,
          cost = Object.entries(S.optCost(st, o)),
          fx = S.optEffects(st, i),
          say = S.optSay(st, o),
          lines = fx.map(fxLine).filter(Boolean);
        if (say) lines.push(esc(say));
        if (!fx.length && !say && !o.risk) lines.push('Nothing changes.');
        if (lk) lines.push(`<span class="bad">${esc(lk)}.</span>`);
        if (last) lines.push(`<span class="faint">${E.waitSays ? esc(E.waitSays) : 'This is what happens if you wait.'}</span>`);
        return (
          `<button class="opt${why ? ' no' : ''}" data-o="${i}" title="${esc(why)}"><b class="t">${esc(o.label)}</b>` +
          `<span class="pay${cost.length ? '' : ' free'}">${cost.length ? `<small>costs</small>${cost.map(([r, q]) => `<span class="${st.res[r] < q ? 'short' : ''}" title="${RES[r].name}: you have ${Math.floor(st.res[r])}">${rico(r)}${q}</span>`).join('')}` : '<span>free</span>'}</span>` +
          (fx.length ? `<span class="fxs">${fx.map(fxChip).join('')}</span>` : '') +
          (lines.length ? `<span class="live">${lines.join(' ')}</span>` : '') +
          (o.risk ? `<span class="risk"><b>A gamble.</b> ${esc(o.risk)}</span>` : '') +
          '</button>'
        );
      })
      .join('');
  }
  // A falling star seen coming (Deep survey), at the top of the card of the tile it will hit: how long, what it will do,
  // and, with a launch pad, a nudge to bring it down somewhere else.
  function starStrip(t) {
    const c = S.starComing(st);
    if (!c || c.tile !== t || st.over) return '';
    const left = Math.ceil(c.left),
      pct = Math.round(Math.min(1, c.left / c.secs) * 100),
      sea = t.flooded || t.terrain === 'sea',
      what = t.b
        ? `It will damage the ${DEFS[t.b.type].name.toLowerCase()}${t.b.type === 'reactor' ? ', and the reactor will melt down' : ''}.`
        : '',
      pad = st.pad && !st.pad.wreck,
      can = S.canNudge(st, null),
      cost = Object.entries(S.STAR.nudge);
    const nudge = c.steered
      ? '<p class="faint">The launch pad has nudged it here.</p>'
      : pad
        ? `<button class="opt${st.res.propellant < S.STAR.nudge.propellant ? ' no' : ''}" data-nudge="1" title="${esc(/propellant/i.test(can.why) ? can.why : '')}"><b class="t">Nudge it</b>` +
          `<span class="pay"><small>costs</small>${cost.map(([r, q]) => `<span class="${st.res[r] < q ? 'short' : ''}">${rico(r)}${q}</span>`).join('')}</span>` +
          `<span class="live">Fire from the launch pad and bring it down on a tile you pick, up to ${S.STAR.reach} tiles from here. Once a star.</span></button>`
        : '<p class="faint">A launch pad could nudge it aside.</p>';
    return (
      `<div class="evt"><div class="caps blow">Seen coming</div><h3>${esc(EVENTS.meteor.name)}</h3>` +
      `<p>${sea ? 'It will come down in the water here and sink.' : 'It will come down here, leave a crater, and burn the ground about it bare; forest beside it may catch.'} ${what}</p>` +
      `<div class="win"><span>${left} s until it lands</span><i><b style="width:${pct}%"></b></i></div>` +
      (nudging ? '<p class="dim">Pick a marked tile for it to land on instead. Esc puts it down.</p>' : nudge) +
      '</div>'
    );
  }
  // Aiming a falling star from the launch pad: the tiles it can be brought down on are ringed; a click on one fires.
  function nudgeTiles() {
    const c = S.starComing(st);
    return c ? st.list.filter(t => S.hexDist(t, c.tile) <= S.STAR.reach && S.canNudge(st, t).ok) : [];
  }
  function startNudge() {
    if (!nudgeTiles().length) return snd('nope');
    setTool(null);
    nudging = true;
    $('cancelTool').hidden = false;
    setMarks('nudge', nudgeTiles());
    renderInsp();
    hud(true);
  }
  function endNudge() {
    nudging = false;
    setMarks('nudge', []);
    $('cancelTool').hidden = !tool;
    renderInsp();
  }
  // The decision waiting on this tile, at the top of its card: what is happening, how long there is, and the choices.
  function eventStrip(t) {
    const d = st.dilemma;
    if (!onTile(d) || d.ti !== t.i || st.over) return '';
    const E = EVENTS[d.id],
      left = S.dilemmaLeft(st),
      pct = Math.round(windowLeft(d) * 100);
    return (
      `<div class="evt"><div class="caps ${E.tone || ''}">${toneWord(E)}</div><h3>${esc(E.name)}</h3><p>${esc(E.text)}</p>` +
      `<div class="win"><span>${E.windowSays ? esc(E.windowSays) : `${Math.ceil(left)} s to choose`}</span><i><b style="width:${pct}%"></b></i></div>` +
      optsHtml(E) +
      '</div>'
    );
  }
  // The trading ship: pick what you want, what you pay with and how much. Rarer goods cost more of commoner ones.
  let tWant = null,
    tPay = null,
    tQty = 0;
  const tStep = r => (S.WORTH[r] >= 10 ? 1 : S.WORTH[r] >= 3 ? 5 : 10);
  const rateText = (want, pay) => {
    const x = S.tradeRate(want, pay);
    return x >= 1
      ? `1 ${RES[want].name.toLowerCase()} costs ${+x.toFixed(x < 10 ? 1 : 0)} ${RES[pay].name.toLowerCase()}`
      : `${+(1 / x).toFixed(1 / x < 10 ? 1 : 0)} ${RES[want].name.toLowerCase()} for 1 ${RES[pay].name.toLowerCase()}`;
  };
  function renderTrade(el, d, E) {
    const goods = S.tradeable(st);
    if (!goods.includes(tWant)) tWant = null;
    if (!goods.includes(tPay) || tPay === tWant) tPay = null;
    // the form is drawn once for each choice of goods; what follows the stores (the price, the most, the hold) is
    // refreshed in place, so the number you are typing is never swept away
    const sig = ['T', d.id, goods.join(), tWant, tPay].join('|');
    if (sig !== sigCard) {
      sigCard = sig;
      const typing = document.activeElement && document.activeElement.id === 'tQty';
      const opts = (on, skip) =>
        `<option value="">Choose…</option>` +
        goods
          .map(
            r =>
              `<option value="${r}"${r === on ? ' selected' : ''}${r === skip ? ' disabled' : ''}>${RES[r].name} · worth ${S.WORTH[r]}</option>`,
          )
          .join('');
      el.innerHTML =
        `<div class="caps trade">Traders${d.ti >= 0 ? ` · <button class="link show" data-show="${d.ti}">Show me ›</button>` : ''}</div><h2>${esc(E.name)}</h2><p>${glossHtml(esc(E.text))}</p>` +
        `<div class="tform"><label><span class="caps">You want</span><select id="tWant">${opts(tWant)}</select></label>` +
        `<label><span class="caps">You pay with</span><select id="tPay">${opts(tPay, tWant)}</select></label>` +
        `<label><span class="caps">How many</span><span class="tqty"><input id="tQty" type="number" min="0" step="1" inputmode="numeric" value="${tQty || ''}"${tWant && tPay ? '' : ' disabled'}><button class="link" data-tq="max" id="tMax"></button></span></label></div>` +
        `<p class="trate" id="tRate"></p><div id="tGo"></div>` +
        `<div class="thold"><span class="caps">Left in their hold</span><span class="tbar"><b id="tHold"></b></span></div>` +
        E.options
          .map(
            (o, i) =>
              `<div class="tleave"><button class="link" data-o="${i}" title="${esc(S.optNote(st, o))}"><span id="tLeave">Don't trade, let them leave</span></button></div>`,
          )
          .join('') +
        '<div id="cardBar"><i></i></div>';
      if (typing) $('tQty').focus();
    }
    const max = tWant && tPay ? S.tradeMax(st, tWant, tPay) : 0,
      q = tWant && tPay ? S.tradeQuote(st, tWant, tPay, tQty) : null,
      hold = S.tradeHold(st);
    const set = (id, html) => {
      const x = $(id);
      if (x && x.innerHTML !== html) x.innerHTML = html;
    };
    set('tMax', tWant && tPay ? `Max ${max}` : '');
    set(
      'tRate',
      q
        ? rateText(tWant, tPay)
        : tWant
          ? 'Now pick what you pay with.'
          : 'Pick what you want. Rarer goods cost more of commoner ones, and they take a cut.',
    );
    set(
      'tGo',
      q
        ? `<button class="tradeGo${q.why ? ' no' : ' ready'}" data-trade="1" title="${esc(q.why)}"><b>Trade ${q.cost} ${RES[tPay].name.toLowerCase()} for ${tQty} ${RES[tWant].name.toLowerCase()}</b><small>${q.why ? `<span class="bad">${esc(q.why)}.</span>` : `You have ${Math.floor(st.res[tPay])} ${RES[tPay].name.toLowerCase()} and ${Math.floor(st.res[tWant])} ${RES[tWant].name.toLowerCase()}.`}</small></button>`
        : '',
    );
    set('tLeave', d.hold0 && hold < d.hold0 - 1e-9 ? 'Done trading, let them leave' : "Don't trade, let them leave");
    const hb = $('tHold');
    if (hb) hb.style.width = `${Math.max(0, Math.min(100, (hold / (d.hold0 || (d.hold0 = hold || 1))) * 100))}%`;
    el.querySelector('#cardBar i').style.width = `${Math.max(0, (d.expires - st.t) / (d.secs || S.DECISION_SECS)) * 100}%`;
  }
  // picking goods starts the amount at a sensible step; typing sets it outright
  $('card').addEventListener('change', ev => {
    const id = ev.target.id;
    if (id !== 'tWant' && id !== 'tPay') return;
    if (id === 'tWant') tWant = ev.target.value || null;
    else tPay = ev.target.value || null;
    if (tPay === tWant) tPay = null;
    tQty = tWant && tPay ? Math.min(S.tradeMax(st, tWant, tPay), tStep(tWant)) || tStep(tWant) : 0;
    renderCard();
  });
  $('card').addEventListener('input', ev => {
    if (ev.target.id !== 'tQty') return;
    tQty = Math.max(0, Math.floor(+ev.target.value || 0));
    renderCard();
  });
  $('card').addEventListener(
    'click',
    ev => {
      const q = ev.target.closest('[data-tq]'),
        go = ev.target.closest('[data-trade]');
      if (!(q || go)) return;
      ev.stopPropagation();
      if (q && tWant && tPay) {
        tQty = S.tradeMax(st, tWant, tPay);
        $('tQty').value = tQty;
      } else if (go && !go.classList.contains('no') && S.trade(st, tWant, tPay, tQty)) {
        tQty = Math.min(tQty, S.tradeMax(st, tWant, tPay));
        $('tQty').value = tQty || '';
        drainEvents();
        hud(true);
      }
      renderCard();
    },
    true,
  );
  $('card').onclick = ev => {
    const b = ev.target.closest('[data-o]');
    if (!b || b.classList.contains('no')) return;
    if (S.resolveDilemma(st, +b.dataset.o)) {
      drainEvents();
      hud(true);
    }
  };

  // ---------- colony drawer: priorities, keep-back, ledger ----------
  // The colony drawer: who works where, and what is in the stores. Bars and pips first; exact figures on hover.
  function renderColony() {
    placeColony();
    const el = $('colony');
    const types = S.FILL_ORDER.filter(ty => S.count(st, ty));
    const known = S.RKEYS.filter(r => S.resKnown(st, r));
    const sig = types.map(ty => ty + st.prio[ty]).join() + '|' + known.join();
    if (sig !== sigCol) {
      sigCol = sig;
      el.innerHTML = `<div class="ghead"><span class="caps">Colony</span><button class="link" data-close="1">Close <kbd>C</kbd></button></div><h2 id="colHead"></h2>
      <div class="caps sub">Work <span>who gets hands and power first</span></div>
      ${types.map(ty => `<div class="prow"><svg viewBox="0 0 24 24"><path d="${ICON[ty]}"/></svg><span class="pn">${DEFS[ty].name}</span><span class="pr" data-ty="${ty}">${S.PRIORITIES.map((p, i) => `<button class="${st.prio[ty] === i ? 'on' : ''}" data-p="${i}">${p}</button>`).join('')}</span><span class="pips2" id="pp_${ty}"></span><small id="pw_${ty}"></small></div>`).join('') || '<p class="faint">Nothing to staff yet.</p>'}
      <div class="caps sub">Stores <span>a minute</span></div>
      ${known.map(r => `<div class="srow" id="sr_${r}"><span class="sn" style="color:${RCOL[r]}">${RES[r].name}</span><span class="sv num" id="ls_${r}"></span><span class="sd num" id="ln_${r}"></span>${r === 'know' ? '' : `<span class="sbar"><b id="lb_${r}" style="background:${RCOL[r]}"></b><i id="lk_${r}"></i></span><label title="Nothing that runs by itself takes this stock below this amount: not converters, pubs, power plants or the ship's crew. People still eat, and you can still spend it yourself. The mark on the bar shows it.">keep at least<input type="number" min="0" step="10" id="keep_${r}" data-keep="${r}" value="${st.keep[r] || 0}" aria-label="Keep at least this much ${RES[r].name}"></label>`}</div>`).join('')}`;
    }
    $('colHead').innerHTML = `${Math.floor(st.pop)} people <span class="${st.idle >= 3 ? 'warnc' : 'dim'}">${st.idle} idle</span>`;
    for (const ty of types) {
      const bs = st.bld.filter(b => b.type === ty),
        slots = bs.reduce((n, b) => n + S.crewOf(st, b), 0),
        w = bs.reduce((n, b) => n + b.workers, 0),
        m = bs.reduce((n, b) => n + b.machines, 0);
      const out = DEFS[ty].out,
        full = out && st.full[out],
        jobs = slots - m * S.MACHINE.slotsOf(ty);
      const pips = jobs <= 14 ? '<i class="on"></i>'.repeat(w) + '<i></i>'.repeat(Math.max(0, jobs - w)) : `<em>${w} of ${jobs}</em>`;
      const pe = $('pp_' + ty);
      if (pe._h !== pips) {
        pe.innerHTML = pips;
        pe._h = pips;
      }
      pe.title = `${w} of ${jobs} jobs filled at ${bs.length} site${bs.length > 1 ? 's' : ''}`;
      const note = [
        jobs > 14 || !jobs ? '' : w < jobs ? `${jobs - w} short` : '',
        m ? `${m} machine${m > 1 ? 's' : ''}` : '',
        full ? 'store full, crew idle' : '',
      ]
        .filter(Boolean)
        .join(' · ');
      const sm = $('pw_' + ty);
      sm.textContent = note;
      sm.className = full || w < jobs ? 'warnc' : '';
    }
    for (const r of known) {
      const n = net(r) * 60,
        cap = r === 'know' ? 0 : S.capOf(st, r);
      $('ls_' + r).textContent = Math.floor(st.res[r]);
      const c = $('ln_' + r);
      c.textContent =
        Math.abs(n) < 0.3 ? '·' : `${n > 0 ? '▲' : '▼'} ${Math.abs(n) >= 10 ? Math.round(Math.abs(n)) : Math.abs(n).toFixed(1)}`;
      c.className = 'sd num ' + (n < -0.3 ? 'bad' : n > 0.3 ? 'good' : 'faint');
      $('sr_' + r).title =
        `${RES[r].name}: ${Math.floor(st.res[r])}${cap ? ' of ' + cap : ''}. Made ${(st.rates[r].made * 60).toFixed(1)} and used ${(st.rates[r].used * 60).toFixed(1)} a minute.`;
      if (cap) {
        $('lb_' + r).style.transform = `scaleX(${Math.min(1, st.res[r] / cap)})`;
        const k = $('lk_' + r);
        k.style.left = Math.min(100, ((st.keep[r] || 0) / cap) * 100) + '%';
        k.hidden = !(st.keep[r] > 0);
        $('sr_' + r).classList.toggle('fullr', !!st.full[r]);
      }
    }
  }
  $('colony').onclick = ev => {
    const p = ev.target.closest('[data-p]');
    if (p) {
      S.setPriority(st, p.parentNode.dataset.ty, +p.dataset.p);
      hud(true);
      return;
    }
    if (ev.target.closest('[data-close]')) toggleColony(false);
  };
  $('colony').addEventListener('change', ev => {
    const r = ev.target.dataset.keep;
    if (r) {
      S.setKeep(st, r, ev.target.value);
      ev.target.value = st.keep[r];
    }
  });
  function toggleColony(on) {
    drawer = on === undefined ? !drawer : on;
    $('colony').hidden = !drawer;
    $('hud').classList.toggle('drawer', drawer);
    $('colonyBtn').classList.toggle('on', drawer);
    sigCol = '';
    if (drawer) {
      placeColony();
      renderColony();
    }
  }
  // the drawer hangs below the research button, never over it, at any interface size
  function placeColony() {
    const el = $('colony');
    if (el.hidden || !el.offsetParent) return;
    // the drawer is scaled with the interface, so its top is in unscaled pixels
    const top = ($('colonyBtn').getBoundingClientRect().bottom - el.offsetParent.getBoundingClientRect().top) / (UI || 1) + 8;
    if (Math.abs(parseFloat(el.style.top || 0) - top) > 0.5) el.style.top = `${Math.round(top)}px`;
  }
  addEventListener('resize', placeColony);
  $('colonyBtn').onclick = () => toggleColony();

  // ---------- inspector ----------
  function describe(b) {
    const d = DEFS[b.type],
      e = S.effect(st, b.type, b.tile, b.level);
    const pct = b.out < 0.99 && b.out > 0 ? ` (at ${Math.round(b.out * 100)}%)` : '';
    const vb = d.jobs ? S.vetBonus(st, b) * S.outMult(st, b.type) : 1;
    switch (b.status) {
      case 'storm':
        return 'Out of action. Repairs take a little while.';
      case 'awash':
        return 'Awash. It will work again when the water falls back.';
      case 'wreck':
        return 'Damaged. It keeps its level, and stands idle until it is rebuilt.';
      case 'off':
        return 'Switched off in Colony. No one is sent here.';
      case 'unplugged':
        return 'No power source beside it. Put a water wheel, steam engine or turbine on a tile next to it.';
      case 'spent':
        return 'The deposit is used up. Remove it and dig elsewhere.';
      case 'waiting':
        return 'Nothing to haul or assemble right now. The crew is working elsewhere.';
      case 'full':
        return d.out === 'know'
          ? 'Nothing is being researched, and the labs have stored all the knowledge they can. Pick a project (R).'
          : `The ${RES[d.out].name.toLowerCase()} store is full. The crew has been sent elsewhere.`;
      case 'idle':
        return 'Standing empty. There is no one to work it.';
      case 'nofuel':
        return b.type === 'reactor' ? 'Out of uranium.' : b.type === 'fusion' ? 'Out of helium.' : 'Out of fuel to burn.';
      case 'noinput':
        return `Short of ${Object.keys(d.inp)
          .map(r => RES[r].name.toLowerCase())
          .join(' or ')}.`;
      case 'nothing':
        return b.type === 'pasture' ? 'The herd is gone.' : 'There is no forest left in reach. Move it, or replant.';
      case 'still':
        return b.type === 'wheel' ? 'The river is dry. The wheel stands still.' : 'No wind. The blades stand still.';
    }
    const short = b.status === 'nopower' ? ' Short of power.' : '';
    switch (b.type) {
      case 'habitat':
        return `Home to ${b.res || 0} of ${e.val}.`;
      case 'farm':
        return `Feeds about ${Math.round((e.val * b.out * vb) / S.eatRate(st))} colonists${pct}.${short}`;
      case 'pasture':
      case 'dock':
        return `Feeds about ${Math.round((e.val * b.out * vb) / S.eatRate(st))} colonists${pct}.${short}`;
      case 'camp':
        return `Taking only what the forest around it grows back${pct}. It lasts. For more, fell a forest tile by hand.`;
      case 'mine':
        return `Cutting ore${pct}. The deposit does not run out.${short}`;
      case 'smelter':
        return `Burning fuel to smelt ore into steel${pct}.`;
      case 'factory':
        return `Making electronics from steel and vein ore${pct}.${short}`;
      case 'reactor':
        return b.status === 'nowater'
          ? `No fresh water beside it. The core is running hot: it melts down in ${Math.max(0, Math.ceil(S.REACTOR.grace - (b.heat || 0)))} seconds.`
          : (st.power.grid
              ? `Gives ${Math.round(b.pcap || 0)} power to the grid`
              : `Gives ${Math.round(b.pcap || 0)} power to the sites beside it`) +
              `, on ${Math.round(st.res.uranium)} uranium. It must keep its water.`;
      case 'pub': {
        const at = S.pubAt(b),
          P = S.pubT(at),
          where = P.reach > 1 ? 'within two tiles' : 'beside it',
          // working below its level: say as what, and why
          low =
            at < b.level
              ? ` It is working as a ${P.name.toLowerCase()}: ${at < 2 ? 'a tavern needs 1 power' : 'a festival hall needs fuel'}.`
              : '';
        return b.out > 0
          ? `Open. The crews ${where} work ${P.lift}% better and the homes ${where} are happier, for ${Math.round(P.food * 60)} food a minute${P.fuel ? ` and ${Math.round(P.fuel * 60)} fuel` : ''}. A site takes only its best one.${serves(b)}${low}`
          : st.res.food <= 1
            ? 'Nothing to serve. It does no good until there is food.'
            : `Shut.${short}`;
      }
      case 'crane':
        return b.out > 0
          ? `Hoisting${pct}. Mines, quarries and drills in its reach make +${S.CATALYST.crane.pct * b.level}%.${serves(b)}`
          : `Standing idle. It boosts nothing without a crew.${short}`;
      case 'mill':
        return b.out > 0
          ? `Milling${pct}. Farms and pastures in its reach make +${S.CATALYST.mill.pct * b.level}%.${serves(b)}`
          : `Not milling. It boosts nothing without a crew.${short}`;
      case 'sawmill':
        return b.out > 0
          ? `Sawing${pct}. Timber sites in its reach make +${S.CATALYST.sawmill.pct * b.level}%.${serves(b)}`
          : `Not sawing. It boosts nothing without a crew.${short}`;
      case 'station': {
        const n = S.lineOf(st, b).length,
          tier = S.stnTier(b),
          r = S.STN.range[tier - 1];
        return (
          `Habitats within ${r} tile${r > 1 ? 's' : ''} hold ×${S.STN.rooms[tier - 1]} their own rooms, count as beside each other, and share any pub in range.` +
          (tier < b.level ? ` It has no power, so it works as a ${S.STN.names[0].toLowerCase()}.` : '') +
          (n > 1
            ? ` On a rail line of ${n} stations: people who can walk to any of them can work in range of any other stop.`
            : ' No other stop on its track yet: lay track to a station or a warehouse and its people can ride to work there.')
        );
      }
      case 'substation': {
        const cap = S.SUB_CAP[b.level - 1],
          used = cap - (b.thru === undefined ? cap : b.thru);
        return `Joins everything within ${b.level} tile${b.level > 1 ? 's' : ''} into one sub-grid${S.stationLinks(st, b).length ? `, cabled to ${S.stationLinks(st, b).length} other${S.stationLinks(st, b).length > 1 ? 's' : ''}` : ''}. Carrying ${Math.round(used)} of ${cap} power.${used >= cap - 0.01 ? ' It is at its limit: add a level.' : ''}`;
      }
      case 'fusion':
        return (
          (st.power.grid
            ? `Gives ${Math.round(b.pcap || 0)} power to the grid`
            : `Gives ${Math.round(b.pcap || 0)} power to the sites beside it`) + `, on ${Math.round(st.res.helium)} helium.`
        );
      case 'umine':
        return `Digging uranium${pct}. ${Math.round(b.tile.ore)} left.${short}`;
      case 'burner':
      case 'wheel':
      case 'turbine':
      case 'tidal':
      case 'dam':
      case 'oilplant':
        return (
          (st.power.grid
            ? `Gives ${Math.round(b.pcap || 0)} power to the grid.`
            : `Gives ${Math.round(b.pcap || 0)} power to the sites beside it. ${Math.round((b.pcap || 0) - (b.pleft || 0))} in use.`) +
          (b.type === 'burner' ? ' Burns fuel as it is drawn on.' : '')
        );
      case 'kiln':
        return `Burning timber down to fuel${pct}.`;
      case 'boat':
        return `Feeds about ${Math.round((e.val * b.out * vb) / S.eatRate(st))} colonists${pct}.${short}`;
      case 'well':
      case 'rig':
        return `Pumping crude${pct}. ${Math.round(b.tile.ore)} left.${short}`;
      case 'dredge':
        return `Dredging ore${pct}. ${Math.round(b.tile.ore)} left in the field.${short}`;
      case 'pit':
        return `Digging coal for fuel${pct}. ${Math.round(b.tile.ore)} left.${short}`;
      case 'arc':
        return `Smelting steel with power alone${pct}.${short}`;
      case 'storehouse':
        return (
          `${(t => (t ? t[0].toUpperCase() + t.slice(1) + '.' : 'Holds more of every stock.'))((e.pips.find(q => /^lifts/.test(q.text)) || {}).text)}` +
          (b.level >= 2 && (b.eff || 1) < b.level
            ? ` It has no power, so it works as a plain storehouse.`
            : b.level >= 3
              ? ` It is using ${Math.round(b.sink || 0)} spare power.`
              : b.level === 2
                ? ' It takes 1 power.'
                : '')
        );
      case 'lab':
        return `Studying${pct}.${short}`;
      case 'refinery':
        return `Cracking crude into fuel${pct}.${short}`;
      case 'capture':
        return `Pulling warmth out of the sky${pct}.${short}`;
      case 'pump':
        return b.out > 0.5
          ? 'Pumping. This tile and the ones beside it stay dry against a sea one level higher.'
          : `Not pumping. The sea is free to come in.${short}`;
      case 'still':
        return `Fermenting fuel from food${pct}.${short}`;
      case 'pad':
        return S.shipReady(st) ? 'The ship is built.' : `Hauling and assembling the ship${pct}.${short}`;
    }
    return d.blurb;
  }
  function consumeRow(t) {
    if (t.terrain === 'forest' && !t.flooded && t.burn > 0)
      return t.ctl && !t.escaped
        ? '<p class="dim">A controlled burn. It will not spread, and leaves ash.</p>'
        : '<p class="bad">On fire. It spreads into untended forest beside it: fell that forest by hand to stop it.</p>';
    if (t.terrain === 'forest' && !t.flooded)
      return (
        `<p class="dim">${t.stand < 0.3 ? 'Saplings. They' : 'This forest'} would give about ${Math.round(t.stand * S.WOOD * S.HAND)} timber, felled by hand or cleared by building on it${t.stand < 0.95 ? ', and cool the world little until grown' : ''}.${t.poll > 0.5 ? ' Polluted air is killing it.' : ''}</p>` +
        (S.tended(st, t)
          ? '<p class="good">Tended by the foresters camp beside it: a wildfire will not catch here.</p>'
          : '<p class="dim">Nobody tends it. In a dry spell it can catch fire; a foresters camp beside it keeps it safe.</p>')
      );
    const kf = S.knownFeat(st, t);
    if (kf === 'oil') return `<p class="dim">${Math.round(t.ore)} crude under ${t.flooded ? 'the sea bed' : 'the ground'}.</p>`;
    if (kf === 'helium') return `<p class="dim">${Math.round(t.ore)} helium under the rock. Only a deep bore reaches it.</p>`;
    if (kf === 'nodules') return `<p class="dim">${Math.round(t.ore)} ore in the field. Only a dredge on a platform reaches it.</p>`;
    if (kf === 'coal') return `<p class="dim">${Math.round(t.ore)} coal in the seam. A coal mine digs it straight into fuel.</p>`;
    if (kf === 'herd' || kf === 'shoal')
      return `<p class="dim">${t.feat === 'herd' ? 'The herd' : 'The shoal'} is at ${Math.round(t.stock * 100)}%.</p>`;
    if (S.has(st, 'mining') && t.feat !== 'coal' && (kf === 'vein' || (t.terrain === 'hill' && t.ore > 0 && !t.flooded)))
      return `<p class="dim">Ore that a mine can dig for as long as it stands${kf === 'vein' ? ': richer here, and the only kind electronics can use' : ''}.</p>`;
    return '';
  }
  // A controlled burn (#126): forest a camp tends can be burnt on purpose, for ash and regrowth instead of timber.
  function burnRow(t) {
    const c = S.burnable(st, t);
    if (!c) return '';
    return (
      `<button class="build" data-a="burn">Controlled burn <span class="num">ash</span><br><small class="faint">No timber. It leaves ash: a farm or plantation on it makes double for ${Math.round(S.ASH.secs / 60)} minutes, and left alone it seeds back into forest. Warms the world a little.</small>` +
      (c.risk ? '<span class="risk"><b>A gamble.</b> In a dry spell it may get away into the forest around it.</span>' : '') +
      '</button>'
    );
  }
  function takeRow(t) {
    const c = S.consumable(st, t);
    if (!c) return '';
    if (!c.ok) return `<p class="faint">${c.verb}: ${c.why.toLowerCase()}.</p>`;
    const note = {
      forest: 'By hand, roots and all. The forest is gone for good and the world warms a little.',
      herd: `All at once. The herd is gone for good${t.b ? ', and the pasture with it' : ''}.`,
      shoal: t.reef
        ? 'All at once. The reef stays, and fish come back to it in time.'
        : 'All at once. The shoal is gone for good, and any dock beside it has less to fish.',
      kelp: 'Cut to stubs. It grows back in a few minutes, and cools less until it does.',
      vein: 'Blasted out in one go. The vein is gone for good and the world warms a good deal.',
      field: 'One last harvest. The farm is gone and the ground is left parched.',
    }[c.kind];
    return `<button class="build" data-a="take">${c.verb} <span class="num good">+${S.costText(c.res)}</span><br><small class="faint">${note}</small></button>${burnRow(t)}`;
  }
  function landRow(t) {
    let h = '';
    if (t.terrain === 'sea') {
      const d = S.depthOf(t);
      h += `<p class="dim">${S.DEPTH_NAME[d]}. ${
        d === 1
          ? 'Reeds will take here beside firm land (Raise marsh).'
          : 'Too deep for reeds: the sea bed must be raised first (Raise ground), working out from the shore.'
      }</p>`;
    }
    {
      const rs = S.reefState(st, t);
      if (rs === 'living')
        h += `<p class="good">A living reef${t.wreckReef ? ', grown on an old wreck' : ''}. Wild shoals beside it come back half as fast again, and the land beside it stays dry in a storm.</p>`;
      else if (rs === 'bleached')
        h += `<p class="bad">A bleached reef: ${st.warm >= S.TIP2 ? 'the sea is too warm' : 'the water is polluted'}. Until the water is fit again it is no nursery and no shelter from a storm. If its shoal dies, so does the reef.</p>`;
      else if (rs === 'dead') h += `<p class="bad">A dead reef: rubble on the bed. It can be sunk again for half the price (Reef).</p>`;
    }
    if (t.kelp) {
      const g = S.kelpOf(t),
        kh = S.kelpHealth(st);
      h += `<p class="${kh < S.KELP.well ? 'bad' : 'good'}">${
        g < 1 ? `Young kelp, ${Math.round(g * 100)}% grown.` : 'A kelp forest.'
      } It cools the world, breaks down what pollutes the water, and docks and boats beside it catch more. ${
        kh < S.KELP.well
          ? 'The sea is too polluted or too warm for it to spread.'
          : g < 1
            ? 'Once grown it spreads into the open shallows near it.'
            : 'It spreads into the open shallows near it every few minutes.'
      }</p>`;
    }
    if (t.heal > 0) h += `<p class="good">Being cleaned: ${fmtT(t.heal)} to go. Nothing can stand here meanwhile.</p>`;
    if (t.slick > 0.06)
      h += `<p class="bad">Oil on the water: ${Math.round(t.slick * 100)}%. It drifts, and pollutes what is under it.</p>`;
    if (t.poll > 0.08)
      h += `<p class="bad">${t.flooded || t.terrain === 'sea' ? 'Polluted water' : 'Polluted ground'}: ${Math.round(t.poll * 100)}%. ${t.flooded || t.terrain === 'sea' ? (t.poll - (st.ocean || 0) > 0.03 ? 'It spreads through the water around it and thins into the whole ocean. It thins the shoals.' : 'This is the level of the whole ocean now. It thins every shoal.') : t.river || t.terrain === 'lake' ? 'Fresh water carries it downstream to the sea.' : t.waste ? 'A meltdown. This ground is lost.' : t.scar ? 'Scarred, which is ground polluted past full recovery: forest and marsh beside it can bring it part of the way back, and no further.' : 'It stays until forest or marsh beside it soaks it up.'}</p>`;
    if (S.withering(t))
      h += `<p class="bad">Dying: at this rate it turns to bare ground in about ${fmtT(S.witherIn(t))}. Clear the pollution to save it.</p>`;
    else if (t.wither > 0.02 && !t.flooded) h += '<p class="good">Recovering: the pollution has eased and the ground is coming back.</p>';
    if (t.ash > 0 && !t.flooded)
      h += `<p class="good">Fresh ash from a fire: a farm or plantation here makes double for ${fmtT(t.ash)} more.${t.b ? '' : ' Left alone beside forest, it seeds itself back into forest when the ash is spent.'}</p>`;
    if (t.terrain === 'barren' && !t.flooded)
      h += `<p class="${t.scar ? 'bad' : 'dim'}">${
        t.scar
          ? 'Bare and scarred. Nothing will grow here again, and it cannot be watered or planted back. Industry can still stand on it.'
          : 'Bare ground. Nothing grows on it and homes here hold fewer. Once it is clean it can be watered (Irrigate) or planted back.'
      }</p>`;
    if (t.terrain === 'marsh' && !t.flooded)
      h +=
        t.settle > 0
          ? `<p class="good">Settling. Open ground in ${fmtT(t.settle)}.</p>`
          : S.grownMarsh(t)
            ? '<p class="good">Grown. It holds the sea back half a level, cools like half a forest, and docks and boats beside it catch half as much again.</p>'
            : `<p class="dim">Taking hold: ${fmtT(S.MARSH_GROW - (t.marsh || 0))} to go.</p>`;
    if (t.platform && t.flooded && !t.b) {
      const kf = S.knownFeat(st, t),
        below = {
          oil: 'There is oil below: an oil rig',
          nodules: 'There is a nodule field below: a dredge',
          uranium: 'There is a sunken star below: a uranium mine',
        }[kf];
      h += `<p class="good">An offshore platform. ${below ? `${below}, a wind turbine or a substation can stand here.` : 'A wind turbine or a substation can stand here.'}</p>`;
    }
    if (S.canScrap(st, t))
      h += `<div class="row"><button class="rm" data-a="scrap">Remove platform <small>+${S.costText(Object.fromEntries(Object.entries(S.LANDWORK.platform.cost).map(([r, q]) => [r, Math.floor(q / 2)])))}</small></button></div>`;
    if (t.find === 'ruin' && !t.flooded && !t.b) h += `<p class="good">${FIND.ruin[0]}. ${FIND.ruin[1]}</p>`;
    if (t.find === 'wreck') {
      const left = S.reefIn(st, t),
        can = S.canSalvage(st, t),
        get = S.salvageGives(st);
      h += `<p class="good">${FIND.wreck[0]}. ${FIND.wreck[1]}${left !== null ? ` It becomes a reef in ${fmtT(left)}.` : ''}</p>`;
      h += can.ok
        ? `<div class="row"><button class="build" data-a="salvage" title="Its oil fouls the water where it lies">Salvage <small>+${get.timber} timber, +${get.steel} steel</small></button>${
            left === null
              ? `<button class="build" data-a="leave" title="A reef with a shoal on it, in ${fmtT(S.WRECK.reef)}">Leave it to the sea</button>`
              : ''
          }</div>`
        : `<p class="dim">${esc(can.why)}.</p>`;
    }
    if (t.spring && !t.flooded)
      h += `<p class="good">A spring. Dig a pond here for a third of the cost, or a channel to start a river from it. Build on it and it is capped for good.${S.techNeeds(st, 'waterworks')}</p>`;
    if (t.rail && !t.flooded && !t.b)
      h += `<p class="good">${t.terrain === 'peak' ? 'A tunnel.' : 'Track.'} It joins ${S.nbrs(st, t).filter(n => n && n.b && n.b.type === 'storehouse').length ? 'the storehouse beside it' : 'the line'} to every storehouse along it.</p>`;
    if (t.levee && !t.flooded) h += `<p class="good">Walled: the sea must reach level ${S.floodLevel(t).toFixed(1)} to take it.</p>`;
    else if (!t.flooded && t.terrain !== 'sea' && st.sea >= S.floodLevel(t))
      h += '<p class="good">Below the sea, and dry only because the ground around it holds.</p>';
    if (t.b && t.b.type === 'farm') h += `<p class="${t.soil < 0.5 ? 'bad' : 'dim'}">Soil at ${Math.round(t.soil * 100)}%.</p>`;
    return h;
  }
  let selLines = null,
    selKey = '';
  function showSelLinks() {
    const b = sel && sel.b && !sel.b.gone && !tool ? sel.b : null,
      key = b ? b.id + '|' + b.level + '|' + st.bld.length : '';
    if (key === selKey) return;
    selKey = key;
    if (selLines) {
      if (selLines.parent) selLines.parent.remove(selLines);
      selLines.geometry.dispose();
      selLines.material.dispose();
      selLines = null;
    }
    if (!b) return;
    const t = sel,
      pos = [],
      col = [];
    const seg = (n, c) => {
      pos.push(t.x, topY(t) + 0.3, t.z, n.x, topY(n) + 0.3, n.z);
      col.push(...c, ...c);
    };
    for (const l of S.effect(st, b.type, t, b.level).links) seg(st.list[l.i], l.good ? [0.65, 0.83, 0.51] : [0.91, 0.44, 0.35]);
    if (S.commutes(b.type)) for (const o of S.commute(st, b.type, t, b.level).homes) if (o.by === 'foot') seg(o.h.tile, [0.44, 0.76, 0.88]);
    if (S.powerNeed(b.type, b.level, st) > 0) for (const x of S.sourcesFor(st, b)) seg(x.tile, [1, 0.88, 0.48]);
    if (!pos.length) return;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    selLines = new THREE.LineSegments(
      g,
      new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.8, depthTest: false }),
    );
    selLines.renderOrder = 5;
    world.add(selLines);
  }
  const UI_ICON = {
    people: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2 20c0-3.300 2.700-6 6-6s6 2.700 6 6M17 11a2.500 2.500 0 1 0 0-5M17 14c2.800 0 5 2.200 5 5',
    layers: 'M12 4 3 9l9 5 9-5ZM3 14l9 5 9-5',
    bin: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6',
    up: 'M12 20V5M5 12l7-7 7 7',
  };
  // Make one element's contents the same as another's, changing as little as possible: text and attributes are updated
  // where they stand, and a node is only replaced when the shape of what is inside it has changed.
  function morph(a, b) {
    const x = [...a.childNodes],
      y = [...b.childNodes];
    if (x.length !== y.length || x.some((n, i) => n.nodeType !== y[i].nodeType || n.nodeName !== y[i].nodeName)) {
      a.replaceChildren(...y);
      return;
    }
    x.forEach((n, i) => {
      const m = y[i];
      if (n.nodeType !== 1) {
        if (n.data !== m.data) n.data = m.data;
        return;
      }
      if (n.outerHTML === m.outerHTML) return;
      for (const at of [...n.attributes]) if (!m.hasAttribute(at.name)) n.removeAttribute(at.name);
      for (const at of [...m.attributes]) if (n.getAttribute(at.name) !== at.value) n.setAttribute(at.name, at.value);
      morph(n, m);
    });
  }
  function renderInsp(soft) {
    showSelLinks();
    const el = $('insp');
    if (!sel) {
      el.hidden = true;
      el.dataset.h = '';
      hideSum();
      return;
    }
    el.hidden = false;
    const t = sel,
      b = t.b,
      kf = S.knownFeat(st, t);
    const lvl = S.floodLevel(t);
    const when =
      t.terrain === 'sea'
        ? ''
        : t.flooded
          ? 'Under water.'
          : S.awash(st, t)
            ? 'Awash in the surge.'
            : `Height ${t.elev}${t.river ? ', in the river bed' : ''}.` +
              (seaSpeed > 0.0005 ? ` The sea reaches it in about ${fmtT((lvl - st.sea) / seaSpeed)}.` : '');
    const tag = [
      t.flooded && t.terrain !== 'sea' ? 'Drowned' : TERRAIN[t.terrain],
      t.river && !t.flooded ? 'river' : '',
      t.levee && !t.flooded ? 'sea wall' : '',
      t.sapling ? 'saplings' : '',
      t.burn > 0 ? (t.ctl && !t.escaped ? 'controlled burn' : 'burning') : '',
      t.ash > 0 ? 'ash' : '',
    ]
      .filter(Boolean)
      .join(' · ');
    let h = b && !b.gone ? '' : `<div class="caps">${tag}</div>`;
    if (b && !b.gone) {
      const d = DEFS[b.type],
        e = S.effect(st, b.type, t, b.level);
      const vb = d.jobs ? S.vetBonus(st, b) : 1,
        made = d.out && !S.SOURCES.includes(b.type),
        unit = yieldUnit(b.type);
      // The one number on the card is what the site makes right now. How it adds up is behind a hover; the ground is behind a click.
      const now = yieldText(b.type, made ? e.val * (b.out || 0) * vb * S.outMult(st, b.type) : e.val);
      const mx = e.x ? e.x.neighbours * e.x.hub * e.x.cluster : 1,
        want = S.powerNeed(b.type, b.level, st),
        from = want > 0 ? [...new Set(S.sourcesFor(st, b).map(x => S.nameOf(x).toLowerCase()))] : [];
      const chipList = [];
      if (Math.abs(mx - 1) > 0.004) chipList.push([mx > 1 ? 'amb' : 'bad', `×${+mx.toFixed(2)}`]);
      if (d.jobs && b.workers > 0 && vb > 1.004)
        chipList.push(
          b.xp >= 1 ? ['good', `+${Math.round((vb - 1) * 100)}% experienced crew`] : ['dim', `crew experience ${Math.round(b.xp * 100)}%`],
        );
      if (e.x && S.commutes(b.type) && e.x.housed < 0.999) chipList.push(['dim', `⌂ ${Math.round(e.x.housed * 100)}% housed near`]); // not a penalty: a bonus not yet earned in full
      if (t.poll > 0.08) chipList.push(['bad', `polluted ${Math.round(t.poll * 100)}%`]);
      if (b.status === 'unplugged') chipList.push(['bad', 'ϟ no power']);
      else if (b.status === 'nopower') chipList.push(['bad', `ϟ ${Math.floor(b.pgot || 0)} of ${want}`]);
      const pips = e.pips.filter(p => !/clears/.test(p.text));
      sumHtml =
        `<b>${now ? `${now} ${unit}` : S.nameOf(b)}</b>` +
        (pips.length
          ? `<ul class="pips">${pips.map(p => `<li class="${p.sum ? 'sum' : p.cluster ? 'clu' : p.hint ? 'hint' : p.good ? 'good' : 'bad'}">${p.text}</li>`).join('')}</ul>`
          : '<p class="dim">Nothing beside it changes what it makes.</p>') +
        (d.jobs && b.workers > 0
          ? `<p class="${b.xp >= 1 ? 'good' : 'dim'}">${b.xp >= 1 ? `Experienced crew: +${Math.round((vb - 1) * 100)}%. A crew gets better the longer its site keeps working.` : `Crew experience: ${Math.round(b.xp * 100)}% of the way to +${Math.round(((vb - 1) / Math.max(0.01, b.xp)) * 100)}%. It starts over if the site stands empty.`}</p>`
          : '') +
        (made && (b.out || 0) < 0.995 ? `<p class="bad">Working at ${Math.round((b.out || 0) * 100)}% of what it could.</p>` : '') +
        (want > 0 && b.status !== 'unplugged' && b.status !== 'nopower'
          ? `<p class="pwline ok">ϟ ${want} power${from.length ? `, from the ${from.slice(0, 2).join(' and the ')}` : ''}.</p>`
          : '');
      const topL = S.topLevel(st, b),
        svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k] || UI_ICON[k] || ''}"/></svg>`,
        stn = b.type === 'station' ? S.stnTier(b) : 0,
        big = now || (b.type === 'storehouse' ? `+${S.STORE_BY[Math.min(3, b.eff || 1) - 1]}` : stn ? `×${S.STN.rooms[stn - 1]}` : ''),
        bigUnit = now
          ? unit
          : b.type === 'storehouse'
            ? 'room for every stock'
            : stn
              ? `rooms in homes within ${S.STN.range[stn - 1]} tile${S.STN.range[stn - 1] > 1 ? 's' : ''}`
              : '';
      // the name with its picture; then the number that matters, and at its right hand the level
      h += `<h2 class="ttl">${svg(b.type)}<span>${S.nameOf(b)}</span></h2>`;
      h += `<div class="hero"><button class="out" data-a="sum" aria-label="How this adds up">${big ? `<span class="big">${big}</span><span class="unit">${bigUnit}</span>` : `<span class="unit">How this adds up</span>`}</button>${
        topL > 1 || b.level > 1
          ? `<div class="lv" title="Level ${b.level} of ${topL}"><span class="caps">Level</span><b>${b.level}</b><span class="lvl">${'◆'.repeat(b.level)}${'◇'.repeat(Math.max(0, topL - b.level))}</span></div>`
          : ''
      }</div>`;
      if (chipList.length) h += `<div class="chips">${chipList.map(c => `<span class="chip ${c[0]}">${c[1]}</span>`).join('')}</div>`;
      h += `<p>${describe(b)}</p>`;
      if (b.wreck) {
        const can = S.canRebuild(st, t);
        h += `<div class="row"><button class="build up" data-a="rebuild" ${can.ok ? '' : 'disabled'} title="${can.ok ? 'Half of what it cost at this level' : esc(can.why)}">Rebuild <small>${S.costText(S.rebuildCost(b))}</small></button></div>`;
      }
      if (b.fame)
        h += `<p class="good">★ Renowned: ${Math.round(S.RENOWN * 100)}% more, for good, and it counts twice to the sites beside it.</p>`;
      else if (st.marks > 0 && S.canRenown(st, t).ok)
        h += `<div class="row"><button class="build" data-a="give" title="One mark to a site, for good: it makes a quarter more and counts twice as a neighbour">★ Give renown here <small>${esc(renownWords(S.renownGain(st, t)))}</small></button></div>`;
      if (b.found && b.type === 'habitat') h += '<p class="dim">Built on old foundations.</p>';
      if (b.type === 'habitat' && !b.wreck) h += homeHtml(b.band || 'good', b.why || [], b);
      if (b.status === 'nopower')
        h += `<p class="pwline low">ϟ Getting ${Math.floor(b.pgot || 0)} of the ${want} power it needs${from.length ? `, from the ${from.slice(0, 2).join(' and the ')}` : ''}. The sources in reach are spent: add power.</p>`;
      if (d.jobs)
        h += `<div class="row crew">${svg('people')}<span class="caps">Crew</span><button class="step" data-a="less" aria-label="Fewer crew">−</button><span class="num">${b.workers} / ${b.cap}</span><button class="step" data-a="more" aria-label="More crew">+</button></div>`;
      if (S.MACHINE.types.includes(b.type) && S.has(st, 'automation')) {
        const why = S.whyNotMachine(st, b);
        h += `<div class="row"><span class="caps">Machines</span><span class="num">${b.machines}</span><button class="step" data-a="mach" title="${esc(why)}" ${why ? 'style="opacity:.45"' : ''} aria-label="Add a machine">+</button>${costHtml(S.machineCost(st))}</div>`;
      }
      {
        const u = S.canUpgrade(st, t);
        h +=
          b.level >= S.topLevel(st, b)
            ? ''
            : `<button class="build up${u.ok ? '' : ' no'}" data-a="up" title="${esc(u.why || '')}">${svg('up')}<span>${S.tierNames(b.type) ? `Raise to a ${S.tierNames(b.type)[b.level].toLowerCase()}` : `Upgrade to level ${b.level + 1}`} ${u.ok || /Need/.test(u.why) ? costHtml(S.upgradeCost(st, b)) : `<small class="faint">${esc(u.why)}</small>`}${(() => {
                if (b.type === 'habitat') {
                  const a = S.effect(st, b.type, t, b.level).val,
                    z = S.effect(st, b.type, t, b.level + 1).val;
                  return `<br><small class="good">${a} → ${z} rooms</small>${b.level === 2 ? `<br><small style="color:var(--amber)">A tower draws 1 power. With none it is a bad home.</small>` : ''}`;
                }
                const a = yieldText(b.type, S.effect(st, b.type, t, b.level).potential),
                  z = yieldText(b.type, S.effect(st, b.type, t, b.level + 1).potential);
                return a && z && a !== z ? `<br><small class="good">${a} → ${z} ${yieldUnit(b.type)}</small>` : '';
              })()}</span></button>`;
      }
      const flag = t.poll > 0.08 || t.slick > 0.06 || (b.type === 'farm' && t.soil < 0.5);
      h += `<div class="row foot"><button class="gbtn${flag ? ' bad' : ''}" data-a="ground" aria-expanded="${groundOpen}">${svg('layers')}Ground ${groundOpen ? '▾' : '▸'}</button></div><div class="row"><button class="rm wide" data-a="raze" title="Remove this site and get back part of what it cost">${svg('bin')}Remove<span class="back">${costHtml(Object.fromEntries(Object.entries(S.refund(b, st)).map(([r, q]) => [r, '+' + Math.floor(q)])))}</span></button></div>${b.type === 'pad' ? '<p class="faint" style="font-size:13px">The ship goes with the pad.</p>' : ''}`;
      if (groundOpen)
        h += `<div class="gnd"><div class="caps">${tag}</div><p class="dim">${when}</p>${kf && b.type !== 'mine' ? consumeRow(t) : ''}${landRow(t)}${takeRow(t)}</div>`;
    } else {
      h += `<h2>${kf ? FEAT[kf] : t.star === 'crater' && !t.flooded ? 'A crater' : t.flooded && t.terrain !== 'sea' ? 'The sea' : t.river ? 'The river' : TERRAIN[t.terrain]}</h2>`;
      if (when) h += `<p class="dim">${when}</p>`;
      const noteT =
        kf === 'uranium'
          ? t.flooded
            ? 'A star sank here. A uranium mine on an offshore platform over it digs it until it is gone.'
            : "A fallen star's crater. A uranium mine here digs it until it is gone. Reactors burn it, and the last projects want it."
          : t.star === 'crater' && !t.flooded
            ? t.ore > 0
              ? 'A falling star came down here. Something lies in the crater that nobody here understands yet.'
              : 'An old crater. What the star held has been dug out.'
            : kf === 'herd'
              ? 'A pasture here keeps them for milk and wool.'
              : kf === 'vein'
                ? 'A mine here digs ore for as long as it stands: a vein does not run out.'
                : kf === 'helium'
                  ? 'Propellant cannot be made without it. A deep bore goes here, with a power source on the ground beside the peak.'
                  : kf === 'coal'
                    ? 'A mine here digs fuel straight out of the ground.'
                    : kf === 'nodules'
                      ? 'Lumps of ore on the deep bed. A dredge on a platform here drags them up until the field is gone, and pollutes the sea around it.'
                      : kf === 'oil'
                        ? t.flooded
                          ? 'A sea rig here pumps more crude than any well. It seeps, and now and then it spills.'
                          : 'An oil well here pumps crude for the refinery.'
                        : kf === 'shoal'
                          ? 'A fishing dock on the shore beside it fishes it for good.'
                          : t.flooded
                            ? ''
                            : t.river
                              ? 'Fresh water. Farms and habitats beside it do better. Only a water wheel can stand in it.'
                              : {
                                  meadow: 'Good open ground.',
                                  forest:
                                    'Cools the world while it stands. A foresters camp beside it takes only what grows back. Felled by hand it gives all its wood and more, once.',
                                  hill: 'High ground. Mines and the launch pad go here.',
                                  peak: 'Too steep to build on.',
                                  barren: 'Dried out. Farms yield half here.',
                                  lake: 'Fresh water that holds through a dry spell. Farms and habitats beside it do better.',
                                  marsh: 'Reeds on the shore. Nothing can be built on it. Earthworks can reclaim it as open ground.',
                                }[t.terrain];
      if (noteT) h += `<p class="dim">${noteT}</p>`;
      h += consumeRow(t) + takeRow(t) + landRow(t);
    }
    h = starStrip(t) + eventStrip(t) + h;
    if (el.dataset.h === h) return;
    if (soft && el.dataset.h) {
      // The card is brought up to date in place, never rebuilt under the pointer: a button that is taken away between
      // the press and the release never gets its click.
      const next = document.createElement('div');
      next.innerHTML = glossHtml(h);
      morph(el, next);
      el.dataset.h = h;
      return;
    }
    el.dataset.h = h;
    el.innerHTML = glossHtml(h);
  }
  let inspHover = false,
    groundOpen = false,
    sumHtml = '',
    sumOn = false;
  // How a site's number adds up: a panel beside the card, shown while the number is pointed at (or tapped).
  function showSum() {
    const out = $('insp').querySelector('.out'),
      tip = $('sumtip');
    if (!out || !sumHtml) return hideSum();
    tip.innerHTML = sumHtml;
    tip.style.display = 'block';
    const card = $('insp').getBoundingClientRect(),
      box = tip.getBoundingClientRect(),
      x = card.right + 10 + box.width < innerWidth ? card.right + 10 : card.left - box.width - 10;
    tip.style.left = Math.max(8, x) / UI + 'px';
    tip.style.top = Math.max(8, Math.min(innerHeight - box.height - 8, out.getBoundingClientRect().top)) / UI + 'px';
    sumOn = true;
  }
  function hideSum() {
    $('sumtip').style.display = 'none';
    sumOn = false;
  }
  $('insp').onpointerenter = () => {
    inspHover = true;
  };
  $('insp').onpointerleave = () => {
    inspHover = false;
    hideSum();
  };
  $('insp').addEventListener('pointerover', ev => {
    if (ev.pointerType === 'mouse' && ev.target.closest('.out')) showSum();
  });
  $('insp').addEventListener('pointerout', ev => {
    if (
      ev.pointerType === 'mouse' &&
      ev.target.closest('.out') &&
      !(ev.relatedTarget && ev.relatedTarget.closest && ev.relatedTarget.closest('.out'))
    )
      hideSum();
  });
  const act2 = (t, fn, big) => act(t, fn, big);
  $('insp').onclick = ev => {
    const nb = ev.target.closest('[data-nudge]');
    if (nb) {
      if (!nb.classList.contains('no')) startNudge();
      else snd('nope');
      return;
    }
    const o = ev.target.closest('[data-o]');
    if (o) {
      if (!o.classList.contains('no') && S.resolveDilemma(st, +o.dataset.o)) {
        drainEvents();
        hud(true);
        renderInsp();
      }
      return;
    }
    const a = ev.target.closest('[data-a]');
    if (!a || !sel) return;
    const b = sel.b,
      act = a.dataset.a;
    if (act === 'sum') return sumOn ? hideSum() : showSum();
    if (act === 'ground') {
      groundOpen = !groundOpen;
      return renderInsp();
    }
    if (act === 'take') {
      const c = S.consumable(st, sel);
      if (c && S.consume(st, sel)) {
        snd('land');
        floater(sel, `+${S.costText(c.res)}`, 'good');
        logLine(
          {
            forest: 'You fell a forest by hand.',
            herd: 'The herd is taken for meat.',
            shoal: 'The shoal is fished out.',
            kelp: 'The kelp is cut.',
            vein: 'The vein is blasted out.',
            field: 'The stubble is burned for one last harvest.',
          }[c.kind],
        );
        sel = null; // it is gone: there is nothing left here to look at
        return renderInsp();
      }
    }
    if (act === 'burn' && S.burnOff(st, sel)) {
      snd('land');
      drainEvents();
      return renderInsp();
    }
    if ((act === 'salvage' || act === 'leave') && S.salvage(st, sel, act === 'leave')) {
      snd(act === 'salvage' ? 'land' : 'good');
      drainEvents();
      return renderInsp();
    }
    if (act === 'give' && S.giveRenown(st, sel)) {
      drainEvents();
      hud(true);
      return renderInsp();
    }
    if (act === 'scrap' && S.scrapPlatform(st, sel)) {
      snd('land');
      logLine('The platform is taken down for its steel.');
    }
    if (b) {
      const d = DEFS[b.type];
      if (act === 'up') act2(sel, () => S.upgrade(st, sel), true);
      if (act === 'rebuild' && S.rebuild(st, sel)) snd('place');
      if (act === 'mach') S.buyMachine(st, b);
      if (act === 'less') b.cap = Math.max(0, b.cap - 1);
      if (act === 'more') b.cap = Math.min(S.crewOf(st, b), b.cap + 1);
      if (act === 'raze') {
        S.demolish(st, b);
        snd('raze');
        logLine(`You remove the ${d.name.toLowerCase()}.`);
      }
    }
    S.recompute(st);
    drainEvents();
    renderInsp();
    hud();
  };

  // ---------- research ----------
  const SIDE = { society: '#c9a3f5', hold: '#6fa8e8', cool: '#a6d382', industry: '#d0a079', space: '#f0c35a' };
  const veil = (id, on) => $(id).classList.toggle('show', on);
  // ---- the first research: a big arrow to the button, once ever ----
  const COACH_KEY = 'tidefall-coach-research';
  let coachSeen = (() => {
    try {
      return !!(store && store.getItem(COACH_KEY));
    } catch (err) {
      return false;
    }
  })();
  let coachForce = false; // dev mode asked for it: shown whether or not research is possible
  function coachReplay() {
    coachSeen = false;
    coachForce = true;
    try {
      if (store) store.removeItem(COACH_KEY);
    } catch (err) {
      /* shown this once anyway */
    }
    coach(true);
  }
  // the note, and a slow pulse on the button it is about
  const coachShow = on => {
    $('coach').hidden = !on;
    $('techBtn').classList.toggle('coached', on);
  };
  function coachDone() {
    coachSeen = true;
    coachForce = false;
    coachShow(false);
    try {
      if (store) store.setItem(COACH_KEY, '1');
    } catch (err) {
      /* it may show once more */
    }
  }
  function coach(want) {
    const card = $('coach');
    if (coachSeen) return;
    if ($('techVeil').classList.contains('show')) return coachDone(); // they found it
    // hidden while it cannot be acted on, or while something else has the screen
    if (!(want || coachForce) || document.querySelector('.veil.show') || !$('menu').hidden || drawer) return coachShow(false); // the research card has the spot under the button for now
    const r = $('techBtn').getBoundingClientRect();
    if (!r.width) return;
    coachShow(true);
    card.style.left = `${Math.round(Math.min(innerWidth - card.offsetWidth - 8, r.right + 14))}px`; // beside the button, so the panels under it stay in sight
    card.style.top = `${Math.round(r.top)}px`;
  }
  $('coachGo').onclick = () => {
    coachDone();
    $('techBtn').click();
  };
  $('coachX').onclick = coachDone;
  // ---------- research: a tree read left to right, lanes top to bottom ----------
  const TT = { w: 252, h: 62, gapX: 76, pitch: 88, left: 28, top: 40, rowsMax: 5, rowsMin: 3, chrome: 330, tier: 0.05, links: 0.15 };
  const LANE_ICON = {
    society:
      'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2 20c0-3.300 2.700-6 6-6s6 2.700 6 6M17 11a2.500 2.500 0 1 0 0-5M17 14c2.800 0 5 2.200 5 5',
    cool: 'M12 21V10M12 10c0-4 3-7 8-7 0 5-3 8-8 7ZM12 14c0-3-2-5-7-5 0 4 3 6 7 5',
    hold: 'M2 9c2.500-2.500 5-2.500 7.500 0s5 2.500 7.500 0 5-2.500 5 0M2 15c2.500-2.500 5-2.500 7.500 0s5 2.500 7.500 0 5-2.500 5 0M4 20h16',
    industry: 'M3 20h18M5 20V10l5 3V10l5 3V5h4v15',
    space: 'M12 2c3 3 4 7 4 11l-4 3-4-3c0-4 1-8 4-11ZM8 15l-3 4 4-1M16 15l3 4-4-1M12 8a1.500 1.500 0 1 0 0 3 1.500 1.500 0 0 0 0-3Z',
  };
  let techSig = '',
    techHover = null,
    techPicked = null, // the project a finger has tapped once: a second tap takes it up
    techPos = null,
    techEls = null;
  // Laid out after Civilization. The tree is a few rows tall and as wide as it needs to be: it only ever scrolls sideways.
  // An era is as many columns as it needs; each column keeps one row free, so that neighbouring columns sit half a row apart.
  // How many rows there is room for depends only on the window. Everything above and below the tree is a fixed height, so nothing here moves when you point at a project.
  const techRows = () => Math.max(TT.rowsMin, Math.min(TT.rowsMax, Math.floor((innerHeight / UI - TT.chrome - TT.top) / TT.pitch)));
  // Which column each project sits in. The tree is one timeline, not a block of columns for each era: a project goes as
  // close as it can to what it needs, and the eras are only where each tier of cost happens to begin. Start from the
  // projects in order of era and depth, dealt out a column at a time, then keep moving or swapping them for as long as
  // that shortens the links. A light pull toward where its tier belongs keeps late projects from drifting early.
  const techColsMemo = {};
  setTimeout(() => techCols(techRows() - 1), 2500); // worked out ahead, in a quiet moment, so the tree opens at once
  function techCols(per) {
    if (techColsMemo[per]) return techColsMemo[per];
    const ks = Object.keys(TECH),
      lane = k => S.LANES.indexOf(TECH[k].side) * 10 + TECH[k].row,
      deep = {},
      depth = k => (deep[k] !== undefined ? deep[k] : (deep[k] = TECH[k].pre.length ? 1 + Math.max(...TECH[k].pre.map(depth)) : 0)),
      kids = {};
    for (const k of ks) for (const p of TECH[k].pre) (kids[p] = kids[p] || []).push(k);
    const order = ks.slice().sort((a, b) => TECH[a].era - TECH[b].era || depth(a) - depth(b) || lane(a) - lane(b)),
      col = {},
      held = [],
      ideal = {},
      N = Math.ceil(ks.length / per) + 3;
    order.forEach((k, i) => {
      ideal[k] = i / per;
      let c = Math.max(Math.floor(i / per), ...TECH[k].pre.map(p => col[p] + 1));
      while ((held[c] || 0) >= per) c++;
      col[k] = c;
      held[c] = (held[c] || 0) + 1;
    });
    // What a layout costs. Most of all, a project should have something it needs within a column or two: three away
    // is poor and four is not acceptable. Then every other link should be short, each project should sit roughly where
    // its cost tier belongs, and what needs nothing starts the timeline.
    const FAR = [0, 0, 1, 8, 40],
      cost = () => {
        let n = 0;
        for (const k of ks) {
          const pre = TECH[k].pre;
          if (!pre.length) {
            n += 50 * col[k];
            continue;
          }
          let near = 99;
          for (const p of pre) {
            const g = col[k] - col[p];
            if (g < near) near = g;
            n += TT.links * (g - 1) * (g - 1);
          }
          n += near < 5 ? FAR[near] : 40 * (near - 3);
          n += TT.tier * (col[k] - ideal[k]) ** 2;
        }
        return n;
      },
      fits = k => TECH[k].pre.every(p => col[p] < col[k]) && (kids[k] || []).every(c => col[c] > col[k]),
      full = Array(N + 1).fill(0);
    for (const k of ks) full[col[k]]++;
    // Annealing, from a fixed seed so the tree is the same for everyone: try a move or a swap, keep it if the links
    // get shorter, and early on sometimes keep it anyway so the search does not settle for the first tidy answer.
    let seed = 20261212;
    const rnd = () => {
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    let now = cost(),
      best = now,
      keep = { ...col };
    const STEPS = 200000;
    for (let i = 0; i < STEPS; i++) {
      const heat = 6 * (1 - i / STEPS) ** 2,
        a = ks[(rnd() * ks.length) | 0],
        was = col[a];
      let b = null;
      if (rnd() < 0.5) {
        const c = was + ((rnd() * 7) | 0) - 3; // a column nearby
        if (c < 0 || c >= N || c === was || full[c] >= per) continue;
        col[a] = c;
        if (!fits(a)) {
          col[a] = was;
          continue;
        }
        full[was]--;
        full[c]++;
      } else {
        b = ks[(rnd() * ks.length) | 0];
        if (a === b || col[a] === col[b]) continue;
        [col[a], col[b]] = [col[b], col[a]];
        if (!fits(a) || !fits(b)) {
          [col[a], col[b]] = [col[b], col[a]];
          continue;
        }
      }
      const v = cost();
      if (v <= now || rnd() < Math.exp((now - v) / Math.max(1e-6, heat))) {
        now = v;
        if (v < best - 1e-9) ((best = v), (keep = { ...col }));
      } else if (b) [col[a], col[b]] = [col[b], col[a]];
      else {
        full[col[a]]--;
        full[was]++;
        col[a] = was;
      }
    }
    Object.assign(col, keep);
    // close up any column left empty
    const used = [...new Set(ks.map(k => col[k]))].sort((a, b) => a - b);
    for (const k of ks) col[k] = used.indexOf(col[k]);
    // an era's name stands where its tier would begin if the projects were simply packed in order of cost
    const start = S.ERAS.map((_, e) => Math.floor(ks.filter(k => TECH[k].era < e).length / per));
    return (techColsMemo[per] = { col, n: used.length, start });
  }
  function techLayout() {
    const rows = techRows(),
      per = rows - 1,
      step = TT.w + TT.gapX,
      C = techCols(per),
      ks = Object.keys(TECH),
      lane = k => S.LANES.indexOf(TECH[k].side) * 10 + TECH[k].row;
    const pos = {};
    for (let c = 0; c < C.n; c++) {
      // within a column, order by where each project's prerequisites sit, so a line of projects reads along a row
      const pull = k => (TECH[k].pre.length ? TECH[k].pre.reduce((a, p) => a + pos[p].y, 0) / TECH[k].pre.length : -1),
        part = ks.filter(k => C.col[k] === c).sort((a, b) => (c ? pull(a) - pull(b) : 0) || lane(a) - lane(b)),
        off = TT.top + Math.floor((per - part.length) / 2) * TT.pitch + (c % 2 ? TT.pitch / 2 : 0); // a short column is centred by whole rows, so the stagger holds
      part.forEach((k, r) => {
        pos[k] = { x: TT.left + c * step, y: Math.round(off + r * TT.pitch), r, n: part.length };
      });
    }
    const first = C.start.map(c => Math.min(c, C.n - 1));
    for (let e = 1; e < first.length; e++) first[e] = Math.max(first[e], first[e - 1] + 1);
    const eraX = first.map(c => TT.left + c * step),
      eraW = first.map((c, e) => ((e + 1 < first.length ? first[e + 1] : C.n) - c) * step - TT.gapX);
    return { pos, eraX, eraW, rows, width: TT.left * 2 + C.n * step - TT.gapX, height: TT.top + per * TT.pitch + TT.pitch / 2 + 8 };
  }
  // known, active, queued, can (ready and paid for), short (ready, cannot pay yet), locked
  function techKind(k) {
    const s = S.techState(st, k);
    if (s === 'known') return 'known';
    if (s === 'active') return 'active';
    if (st.queue.includes(k)) return 'queued';
    if (s === 'locked') return 'locked';
    return S.whyNotResearch(st, k) ? 'short' : 'can';
  }
  // how full a project is, as words: the knowledge poured into it of what it asks
  const techFill = k => `${Math.floor(S.poured(st, k))}/${TECH[k].cost.know}`;
  const techUnlocks = k =>
    Object.keys(DEFS)
      .filter(d => DEFS[d].tech === k)
      .concat(Object.keys(LW).filter(d => LW[d].tech === k));
  const techChips = k =>
    Object.entries(TECH[k].cost)
      .map(([r, q]) =>
        r === 'know'
          ? `<span class="tc" style="--c:${RCOL[r]}" title="Knowledge: the labs fill it while the project is in hand">${rico(r)}${S.poured(st, k) >= 1 && !st.tech[k] ? techFill(k) : q}</span>`
          : `<span class="tc${techKind(k) !== 'known' && !S.techPaid(st, k) && st.res[r] < q ? ' short' : ''}${S.techPaid(st, k) ? ' paid' : ''}" style="--c:${RCOL[r]}" title="${RES[r].name}${S.techPaid(st, k) ? ': paid' : ''}">${rico(r)}${q}</span>`,
      )
      .join('');
  // The tree is built once for a window size. After that only what has changed is touched: a card's state, its costs, a line's colour.
  function buildTech(L) {
    const canvas = $('techCanvas');
    canvas.style.width = L.width + 'px';
    canvas.style.height = L.height + 'px';
    $('techScroll').style.height = L.height + 16 + 'px';
    let h = S.ERAS.map((e, i) => `<div class="tera caps" style="left:${L.eraX[i]}px;width:${L.eraW[i]}px">${e}</div>`).join('');
    for (const [k, t] of Object.entries(TECH)) {
      const p = L.pos[k],
        un = techUnlocks(k);
      const icons = un
        .slice(0, 4)
        .map(u => `<svg viewBox="0 0 24 24"><title>${LW[u] ? LW[u].name : DEFS[u].name}</title><path d="${ICON[u]}"/></svg>`)
        .join('');
      h +=
        `<button class="tnode locked${S.SHIP_TECH.includes(k) ? ' shipneed' : ''}" data-k="${k}" style="left:${p.x}px;top:${p.y}px;width:${TT.w}px;height:${TT.h}px;--side:${SIDE[t.side]}">` +
        `<span class="tbadge"><svg viewBox="0 0 24 24"><path d="${un[0] ? ICON[un[0]] : LANE_ICON[t.side]}"/></svg></span><span class="tbody">` +
        `<span class="tn"><b${t.name.length > 16 ? ' class="long"' : ''} title="${t.name}">${t.name}</b>${S.SHIP_TECH.includes(k) ? `<svg class="ship" viewBox="0 0 24 24"><title>The ship needs this</title><path d="${ICON.pad}"/></svg>` : ''}<i class="tm"></i></span>` +
        `<span class="tr"><span class="ti">${icons}</span><span class="tcs"></span></span></span><span class="tb"><i></i></span></button>`;
    }
    $('techNodes').innerHTML = h;
    drawTechLines(L);
    techEls = { node: {}, line: [...$('techLines').children] };
    for (const n of $('techNodes').querySelectorAll('.tnode'))
      techEls.node[n.dataset.k] = {
        el: n,
        mark: n.querySelector('.tm'),
        chips: n.querySelector('.tcs'),
        bar: n.querySelector('.tb i'),
        sig: '',
      };
    techSig = '';
    techLit = new Set();
  }
  function renderTech() {
    if (techPos && techPos.rows !== techRows()) techPos = null; // the window is a different height now: lay it out again
    if (!techPos) buildTech((techPos = techLayout()));
    const rs = st.research;
    const sig = Object.keys(st.tech).length + '|' + (rs ? rs.id : '') + '|' + st.queue.join();
    for (const [k, t] of Object.entries(TECH)) {
      const kind = techKind(k),
        n = techEls.node[k],
        costs =
          kind === 'known' || kind === 'locked'
            ? ''
            : Object.entries(t.cost)
                .map(([r, q]) => (st.res[r] < q ? 0 : 1))
                .join('');
      const unmet = kind === 'locked' || kind === 'queued' ? t.pre.filter(x => !st.tech[x]) : [];
      const s = kind + costs + (kind === 'queued' ? st.queue.indexOf(k) : '') + unmet.join();
      if (s === n.sig) continue; // nothing about this card has changed
      n.sig = s;
      n.el.className = 'tnode ' + kind + (techLit.has(k) ? ' hl' : '');
      n.mark.textContent = kind === 'known' ? '✓' : kind === 'queued' ? String(st.queue.indexOf(k) + 1) : '';
      n.chips.innerHTML =
        costs !== ''
          ? techChips(k)
          : kind === 'locked' && unmet.length
            ? `<span class="tneed" title="Research these first">needs ${unmet.map(x => TECH[x].name).join(', ')}</span>`
            : '';
    }
    if (sig !== techSig) {
      techSig = sig;
      for (const p of techEls.line) {
        const cls =
          (st.tech[p.dataset.b] ? 'known' : st.tech[p.dataset.a] ? 'open' : 'shut') +
          (p.dataset.far ? ' far' : '') +
          (p.classList.contains('hl') ? ' hl' : '') +
          (p.classList.contains('wait') ? ' wait' : '');
        if (p.getAttribute('class') !== cls) p.setAttribute('class', cls);
      }
    }
    // every project shows how full it is, in hand or put down
    for (const k in techEls.node) {
      const w = st.tech[k] ? '' : `${Math.min(100, (S.poured(st, k) / TECH[k].cost.know) * 100)}%`;
      if (techEls.node[k].bar.style.width !== w) techEls.node[k].bar.style.width = w;
    }
    const blk = !st.research ? S.queueBlock(st) : null,
      wait = blk ? blk.why : '';
    const dry = b => (b && b.dry.length ? ` You make no ${b.dry.map(r => RES[r].name.toLowerCase()).join(' or ')} yet.` : '');
    const status =
      `Labs: <span class="tc" style="--c:${RCOL.know}">${Math.round(st.rates.know.made * 60)}</span> knowledge a minute${st.res.know >= 1 ? ` <span class="faint">(${rico('know')}${Math.floor(st.res.know)} stored)</span>` : ''} · ` +
      (rs
        ? `Working on <b>${TECH[rs.id].name}</b>, ${techFill(rs.id)}`
        : wait
          ? `<span class="bad">Waiting to start ${TECH[blk.id].name}: ${esc(wait).toLowerCase()}.${dry(blk)}</span>`
          : isFinite(S.knowCap(st))
            ? `Nothing in hand: the labs can store ${rico('know')}${S.knowCap(st)} and no more`
            : 'Everything is known: the labs store all they make') +
      (st.queue.filter(k => !blk || k !== blk.id).length
        ? ` · then ${st.queue
            .filter(k => !blk || k !== blk.id)
            .slice(0, 4)
            .map(k => TECH[k].name)
            .join(
              ', ',
            )}${st.queue.filter(k => !blk || k !== blk.id).length > 4 ? `, and ${st.queue.filter(k => !blk || k !== blk.id).length - 4} more` : ''}`
        : '') +
      (st.research && S.queueBlock(st)
        ? ` · <span class="bad">${TECH[S.queueBlock(st).id].name} is waiting: ${esc(S.queueBlock(st).why).toLowerCase()}.${dry(S.queueBlock(st))}</span>`
        : '');
    if (status !== techStatusWas) $('techStatus').innerHTML = techStatusWas = status;
    techDetail();
  }
  // Right-angled connectors: out of the parent's right edge, along to a trunk in the gap just before the child's column, and into the child's left edge.
  // A line that has to pass other columns on the way runs behind their cards.
  // Connectors. A project is joined by a line to each thing it stands on in the column just before it: a short curve across
  // one gap, which crosses nothing. What it stands on further back is not drawn at rest (those were the lines that ran
  // behind other cards and tangled); a locked card names what it still needs instead, and pointing at a project draws its
  // whole chain, long lines included, with everything else faded.
  function drawTechLines(L) {
    let h = '';
    for (const [k, t] of Object.entries(TECH)) {
      const c = L.pos[k],
        pre = t.pre.slice().sort((a, b) => L.pos[a].y - L.pos[b].y);
      pre.forEach((p, i) => {
        const x1 = L.pos[p].x + TT.w,
          y1 = L.pos[p].y + TT.h / 2,
          x2 = c.x,
          y2 = c.y + TT.h / 2 + (pre.length > 1 ? (i - (pre.length - 1) / 2) * 14 : 0),
          far = x2 - x1 > TT.gapX * 1.5, // more than one gap away
          bend = Math.min(140, (x2 - x1) / 2);
        h += `<path class="shut${far ? ' far' : ''}" data-far="${far ? 1 : ''}" data-a="${p}" data-b="${k}" d="M${x1} ${y1}C${x1 + bend} ${y1} ${x2 - bend} ${y2} ${x2} ${y2}"/>`;
      });
    }
    const svg = $('techLines');
    svg.setAttribute('width', L.width);
    svg.setAttribute('height', L.height);
    svg.innerHTML = h;
  }
  // Light the chain a project stands on, and dim the rest. Only the cards and lines whose light changes are touched.
  let techLit = new Set(),
    techStatusWas = '';
  function techHighlight() {
    if (!techEls) return;
    const on = new Set();
    // back as far as what is already known, and no further: the rest is history
    const visit = (k, first) => {
      if (on.has(k)) return;
      on.add(k);
      if (first || !st.tech[k]) TECH[k].pre.forEach(p => visit(p));
    };
    if (techHover) visit(techHover, true);
    // Looking back only: what the project stands on. Gold is what is known or can be started now; blue is what
    // would have to be queued behind it.
    const ready = k => S.techNeeds(k).every(x => st.tech[x]);
    $('techCanvas').classList.toggle('focus', !!techHover);
    for (const k of new Set([...techLit, ...on])) if (techLit.has(k) !== on.has(k)) techEls.node[k].el.classList.toggle('hl', on.has(k));
    for (const k of new Set([...techLit, ...on])) techEls.node[k].el.classList.toggle('hov', k === techHover);
    for (const p of techEls.line) {
      const lit = on.has(p.dataset.b) && on.has(p.dataset.a),
        wait = lit && !ready(p.dataset.b);
      if (p.classList.contains('hl') !== lit) p.classList.toggle('hl', lit);
      if (p.classList.contains('wait') !== wait) p.classList.toggle('wait', wait);
    }
    for (const k of new Set([...techLit, ...on])) techEls.node[k].el.classList.toggle('wait', on.has(k) && !ready(k));
    techLit = on;
  }
  // The single next thing to do toward the ship, in the order it has to happen: the research, the pad, each part, the launch.
  function shipStep() {
    const left = S.SHIP_TECH.filter(k => !st.tech[k]).length,
      toPad = S.techPath(st, DEFS.pad.tech);
    if (S.shipReady(st)) return 'Board and launch when you are ready.';
    if (!st.pad) {
      if (toPad.length)
        return `Research <b>${TECH[toPad[0]].name}</b>. ${toPad.length} project${toPad.length > 1 ? 's' : ''} to the launch pad, ${left} to the whole ship.`;
      return `Build the <b>launch pad</b> on high ground: ${S.costText(S.placeCost(st, 'pad'))}.`;
    }
    for (const c of COMP_ORDER) {
      const cs = st.ship.comp[c],
        C = COMPONENTS[c];
      if (cs.done) continue;
      if (cs.on) {
        const need = Object.entries(C.cost)
          .map(([r, q]) => [r, Math.ceil(q - (cs.got[r] || 0))])
          .filter(x => x[1] > 0);
        return `Building the <b>${C.name.toLowerCase()}</b>${need.length ? `: it still needs ${S.costText(Object.fromEntries(need))}` : ''}.`;
      }
      if (S.has(st, C.req)) return `Start the <b>${C.name.toLowerCase()}</b>: ${S.costText(C.cost)}.`;
    }
    const wait = COMP_ORDER.find(c => !st.ship.comp[c].done);
    if (wait) {
      const path = S.techPath(st, COMPONENTS[wait].req);
      return `Research <b>${TECH[path[0] || COMPONENTS[wait].req].name}</b> for the ${COMPONENTS[wait].name.toLowerCase()}.`;
    }
    return 'Board and launch when you are ready.';
  }
  function techDetail() {
    const k =
      techHover ||
      (st.research && st.research.id) ||
      st.queue[0] ||
      Object.keys(TECH).find(id => techKind(id) === 'can') ||
      Object.keys(TECH).find(id => techKind(id) === 'short');
    const el = $('techDetail');
    if (!k) {
      el.innerHTML = '<p class="dim">Everything is known.</p>';
      return;
    }
    const t = TECH[k],
      kind = techKind(k),
      un = techUnlocks(k),
      path = S.techPath(st, k).filter(x => x !== k);
    // Three things, in three columns, each said once: what it is, what you get, and what it costs with the one thing to do.
    const paid = S.techPaid(st, k),
      lack = paid ? [] : Object.entries(S.techGoods(k)).filter(([r, q]) => st.res[r] < q),
      costs = Object.entries(t.cost)
        .map(([r, q]) =>
          r === 'know'
            ? `<span class="tcost" title="Knowledge: the labs fill it while the project is in hand. ${kind === 'known' ? '' : `It holds ${Math.floor(S.poured(st, k))}.`}">${rico(r)}${kind === 'known' ? q : techFill(k)}</span>`
            : `<span class="tcost${kind !== 'known' && !paid && st.res[r] < q ? ' short' : ''}${paid ? ' paid' : ''}" title="${RES[r].name}${kind === 'known' ? '' : paid ? ': paid' : `: you have ${Math.floor(st.res[r])}`}">${rico(r)}${q}</span>`,
        )
        .join(''),
      unmet = t.all
        ? [`every other project (${S.techNeeds(k).filter(x => !st.tech[x]).length} to go)`]
        : t.pre.filter(x => !st.tech[x]).map(x => TECH[x].name),
      dry = lack.filter(([r]) => !(st.rates[r] && st.rates[r].made > 0)).map(([r]) => RES[r].name.toLowerCase());
    const state =
      kind === 'known'
        ? ['good', 'Known', '']
        : kind === 'active'
          ? ['amber', `In hand · ${techFill(k)} knowledge`, 'Everything the labs make goes into it.']
          : kind === 'queued'
            ? ['amber', `Queued, number ${st.queue.indexOf(k) + 1}`, 'Click to take it off the queue, with anything waiting on it.']
            : kind === 'can'
              ? [
                  'good',
                  st.research ? 'Ready · click to turn to it now' : 'Ready · click to begin',
                  st.research
                    ? `${TECH[st.research.id].name} keeps what it holds, and the labs come back to it after.`
                    : paid
                      ? 'It keeps what it holds.'
                      : '',
                ]
              : kind === 'short'
                ? [
                    'bad',
                    `Short of ${lack.map(([r, q]) => `${Math.ceil(q - st.res[r])} ${RES[r].name.toLowerCase()}`).join(' and ')}`,
                    `${dry.length ? `You make no ${dry.join(' or ')} yet. ` : ''}Click to queue it: it starts when you can pay.`,
                  ]
                : [
                    'dim',
                    `Needs ${unmet.join(' and ')} first`,
                    path.length ? `Click to queue the whole chain: ${path.length} project${path.length > 1 ? 's' : ''}, then this.` : '',
                  ];
    // Three columns: what it is and the one thing to do; what it changes, in figures; what it costs and where it leads.
    // The description is not shown: the name carries it as a tip, for anyone who wants the long form.
    const parts = COMP_ORDER.filter(c => COMPONENTS[c].req === k),
      next = Object.keys(TECH).filter(x => TECH[x].pre.includes(k)),
      now = kind !== 'known' && t.now ? t.now(st) : '',
      first = text => text.split(/(?<=\.)\s/)[0],
      rows =
        un
          .map(u => {
            const d = LW[u] || DEFS[u];
            return `<div class="get" title="${d.blurb}"><svg viewBox="0 0 24 24"><path d="${ICON[u]}"/></svg><b>${d.name}</b><span>${first(d.blurb)}</span></div>`;
          })
          .join('') +
        parts
          .map(
            c =>
              `<div class="get"><svg viewBox="0 0 24 24"><path d="${ICON.pad}"/></svg><b>${COMPONENTS[c].name}</b><span>A part of the ship, built at the launch pad.</span></div>`,
          )
          .join('') +
        (t.gives || [])
          .map(([fig, text]) => `<div class="get fx${/^[\d×+−½]/.test(fig) ? '' : ' word'}"><b>${fig}</b><span>${text}</span></div>`)
          .join('');
    const sig = k + kind + costs + state.join() + now;
    if (el.dataset.sig === sig) return;
    el.dataset.sig = sig;
    const head = kind === 'known' ? 'It gave you' : un.length || parts.length ? 'You can build' : 'What changes';
    el.innerHTML = glossHtml(
      `<div class="td1"><span class="caps" style="color:${SIDE[t.side]}">${S.BRANCHES[t.side]} · ${S.ERAS[t.era]}${S.SHIP_TECH.includes(k) ? ' · the ship needs this' : ''}</span><h3 title="${t.blurb}">${t.name}</h3><div class="tstate ${state[0]}">${state[1]}</div>${state[2] ? `<small>${state[2]}</small>` : ''}</div>` +
        `<div class="td2"><span class="caps">${head}</span><div class="gets${un.length + parts.length + (t.gives || []).length > 3 ? ' tight' : ''}">${rows}</div>${now ? `<small class="tnow">${now}</small>` : ''}</div>` +
        `<div class="td3"><span class="caps">Costs</span><div class="tcosts">${costs}</div>${
          next.length ? `<small>Leads to ${next.map(x => TECH[x].name).join(', ')}</small>` : ''
        }</div>`,
    );
  }
  {
    const sc = $('techScroll');
    sc.addEventListener('pointerover', ev => {
      const b = ev.target.closest('.tnode'),
        k = b ? b.dataset.k : null;
      if (k !== techHover) {
        techHover = k;
        techHighlight();
        techDetail();
      }
    });
    sc.addEventListener('pointerleave', ev => {
      if (ev.pointerType === 'touch') return; // a lifted finger leaves too: the project it showed stays shown
      if (techHover) {
        techHover = null;
        techHighlight();
        techDetail();
      }
    });
    sc.addEventListener('click', ev => {
      const b = ev.target.closest('.tnode');
      if (!b || dragged) return;
      // A finger's first tap on a project shows it beside the tree, as pointing does; a second tap on it takes it up (#73)
      if (byFinger && techPicked !== b.dataset.k) {
        techPicked = techHover = b.dataset.k;
        techHighlight();
        techDetail();
        return;
      }
      techPicked = null;
      // a project that could start now is taken up at once; anything else is queued, with what it stands on
      if (S.takeUp(st, b.dataset.k) || S.queueResearch(st, b.dataset.k)) {
        snd('tick');
        drainEvents();
        renderTech();
        hud(true);
      }
    });
    // drag the canvas, or turn the wheel, to move along it
    let grab = null,
      dragged = false,
      byFinger = false; // the press now ending was a finger's
    sc.addEventListener('pointerdown', ev => {
      byFinger = ev.pointerType === 'touch';
      grab = { x: ev.clientX, y: ev.clientY, l: sc.scrollLeft, t: sc.scrollTop };
      dragged = false;
    });
    addEventListener('pointermove', ev => {
      if (!grab) return;
      const dx = ev.clientX - grab.x,
        dy = ev.clientY - grab.y;
      if (Math.abs(dx) + Math.abs(dy) > 6) {
        dragged = true;
        sc.classList.add('grab');
      }
      if (dragged) {
        sc.scrollLeft = grab.l - dx;
        sc.scrollTop = grab.t - dy;
      }
    });
    addEventListener('pointerup', () => {
      grab = null;
      sc.classList.remove('grab');
      setTimeout(() => {
        dragged = false;
      }, 0);
    });
    sc.addEventListener(
      'wheel',
      ev => {
        if (Math.abs(ev.deltaY) > Math.abs(ev.deltaX) && sc.scrollHeight <= sc.clientHeight + 1) {
          sc.scrollLeft += ev.deltaY;
          ev.preventDefault();
        }
      },
      { passive: false },
    );
  }
  addEventListener('resize', () => {
    if (techPos && techPos.rows !== techRows()) techPos = null; // rebuilt the next time it is drawn
  });
  function openTech() {
    if (!$('techLegend').querySelector('.lgl'))
      $('techLegend').insertAdjacentHTML(
        'beforeend',
        S.LANES.map(l => `<span class="lgl" style="--side:${SIDE[l]}">${S.BRANCHES[l]}</span>`).join(''),
      );
    techHover = techPicked = null;
    veil('techVeil', true);
    renderTech();
    techHighlight();
    // open on the frontier: the leftmost project you could be working towards, with one column of what came before it in view
    const live = Object.keys(TECH)
      .filter(k => ['can', 'short', 'active', 'queued'].includes(techKind(k)))
      .map(k => techPos.pos[k].x);
    $('techScroll').scrollLeft = live.length ? Math.max(0, Math.min(...live) - TT.left - (TT.w + TT.gapX)) : 0;
  }
  $('techClose').onclick = () => veil('techVeil', false);
  // ---------- how to play: the rules, placement and its clusters, and who likes whom ----------
  let guideTab = 'start';
  const an = name => `${/^[AEIOU]/.test(name) ? 'an' : 'a'} ${name}`;
  // a few hexes with pictures on them, for showing a rule at a glance: [[q, r, building, colour, ringed]]
  function hexFig(cells, w, hgt) {
    const R = 24,
      pts = (cx, cy, k) =>
        Array.from(
          { length: 6 },
          (_, i) => `${(cx + R * k * Math.cos((i * Math.PI) / 3)).toFixed(1)},${(cy + R * k * Math.sin((i * Math.PI) / 3)).toFixed(1)}`,
        ).join(' ');
    return `<svg class="hexfig" viewBox="0 0 ${w} ${hgt}" aria-hidden="true">${cells
      .map(([q, r, ty, col, ring]) => {
        const cx = w / 2 + R * 1.5 * q,
          cy = hgt / 2 + R * Math.sqrt(3) * (r + q / 2);
        return (
          `<polygon points="${pts(cx, cy, 0.96)}" fill="${col}" />` +
          (ring ? `<polygon points="${pts(cx, cy, 0.8)}" fill="none" stroke="${ring}" stroke-width="3" />` : '') +
          (ty
            ? `<path d="${ICON[ty] || EXTRA_ICON[ty]}" transform="translate(${cx - 10},${cy - 10}) scale(.83)" fill="none" stroke="#1a1006" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />`
            : '')
        );
      })
      .join('')}</svg>`;
  }
  // How to play: one window. "Start here" is the few things to know before the first building; "Placement" is the game's
  // one big idea, what stands beside what, with the clusters under it; the list is every pairing, to look things up in.
  // Every figure is read from the rules, so the page cannot fall behind them.
  function renderGuide() {
    const ico = ty =>
      `<span class="gi" title="${DEFS[ty].name}"><svg viewBox="0 0 24 24"><path d="${ICON[ty]}"/></svg>${DEFS[ty].name}</span>`;
    const open = ty => !st || !DEFS[ty].tech || S.has(st, DEFS[ty].tech);
    const hex = k => '#' + FAMCOL[k].toString(16).padStart(6, '0');
    const pic = k => `<i class="hi"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k] || EXTRA_ICON[k] || ''}"/></svg></i>`;
    const tab = (k, name) =>
      `<button class="gtab${guideTab === k ? ' on' : ''}" data-tab="${k}" role="tab" aria-selected="${guideTab === k}">${name}</button>`;
    const floor = Math.round(S.THIN.floor * 100);
    let h = `<div class="gtabs" role="tablist">${tab('start', 'Start here')}${tab('place', 'Placement')}${tab('world', 'The world')}${tab('guide', 'Field guide')}${tab('words', 'Words')}</div>`;
    // A tick means one thing everywhere in this window: you have this on your island now.
    const tick = (on, what) =>
      `<i class="gtick${on ? ' on' : ''}" title="${on ? 'You have this' : 'Not yet'}${what ? ': ' + what : ''}">${on ? '✓' : ''}</i>`;
    const sites = st ? st.bld.filter(b => b.tile && !b.tile.flooded) : [],
      around = b => S.nbrs(st, b.tile).filter(Boolean),
      isFresh = n => !n.flooded && (n.river || n.terrain === 'lake'),
      isSea = n => n.terrain === 'sea' || n.flooded,
      // what the land gives each kind of site: [what, the gain, whether a tile is it]
      LAND = {
        farm: [
          ['River', `+${S.WATERED.river}%`, n => !n.flooded && n.river],
          ['Pond', `+${S.WATERED.pond}%`, n => !n.flooded && n.terrain === 'lake'],
        ],
        habitat: [
          ['The sea', `+${S.SEASIDE} rooms, and a better home`, isSea],
          ['Fresh water', '+1 room, and a better home', isFresh],
          ['Forest', '+½ room, and a better home', n => n.terrain === 'forest'],
        ],
        camp: [['Forest', '', n => n.terrain === 'forest']],
      };
    LAND.plantation = LAND.farm;
    // is some site of this kind standing beside what `is` picks out
    const has = (ty, is) => sites.some(b => b.type === ty && around(b).some(is)),
      beside = (ty, other) => has(ty, n => n.b && n.b.type === other && !n.flooded);
    if (guideTab === 'start') {
      // The whole game in one sentence and three steps: you build, the world answers, you answer back. One picture, one
      // claim and a few facts each; the detail is where the player will use it, and each step says where.
      const G = '#8fb04a',
        W = '#4f9fb5',
        M = '#b89858',
        H = '#d98a4a',
        V = '#9a8fd0',
        fact = (k, text) => `<li>${pic(k)}<span>${text}</span></li>`,
        step = (n, fig, title, claim, facts, foot) =>
          `<section><span class="gn">${n}</span>${fig}<h3>${title}</h3><p>${claim}</p><ul>${facts.join('')}</ul><div class="gfoot">${foot}</div></section>`;
      h +=
        '<p class="glede">Build well, and the island changes. Then shape it to last, or leave it.</p><div class="gstart">' +
        step(
          1,
          `<div class="gfig">${hexFig(
            [
              [-1, 0, 'farm', G],
              [0, 0, 'pasture', G],
              [1, -1, 'waves', W],
            ],
            150,
            90,
          )}<b class="good">+${S.WATERED.river + S.NEAR}%</b></div>`,
          'Placement matters',
          'A building alone is weak. What stands beside it decides what it makes.',
          [
            fact(
              'cursor',
              'Pick a building: every tile shows what the colony would make if you built there, and the three that make the most say so.',
            ),
            fact('hexes', 'Neighbours, a storehouse and a cluster multiply each other.'),
            fact('people', 'A site wants its crew housed within reach, and power from a source beside it.'),
          ],
          '<button class="link" data-tab="place">See Placement</button>',
        ) +
        step(
          2,
          `<div class="gfig">${hexFig(
            [
              [-1, 0, 'smelter', M],
              [0, 0, 'sun', H],
              [1, -1, 'waves', W],
            ],
            150,
            90,
          )}</div>`,
          'The world answers',
          'Everything you build pushes back on the island.',
          [
            fact('treat', 'Industry pollutes the ground around it, and it stays.'),
            fact('sun', 'People and industry warm the world. Forest cools it.'),
            fact('waves', 'Warm enough, and the sea starts to rise.'),
          ],
          '<button class="link" data-tab="world">See The world</button>',
        ) +
        step(
          3,
          `<div class="gfig">${hexFig([[0, 0, 'levee', G]], 60, 60)}<span class="gor">or</span>${hexFig([[0, 0, 'pad', V]], 60, 60)}</div>`,
          'Shape it, or leave',
          'Two ways to answer back, and you can work on both.',
          [
            fact('fill', 'Raise ground, wall the shore, plant forest and marsh, clean what you polluted.'),
            fact('pad', 'Build the ship, choose who boards, and launch. That ends the game.'),
          ],
          '<button class="link" data-tab="world">See how</button>',
        ) +
        '</div>';
    } else if (guideTab === 'place') {
      // How a site's number is made. One sum, and under it a line for each thing in the sum, in the same order.
      const G = '#8fb04a',
        M = '#b89858',
        T = '#c9b037',
        W = '#4f9fb5',
        F = '#5c8a3c',
        alone = 16,
        add = [S.WATERED.river, S.NEAR, S.LIFT],
        near = 1 + add.reduce((a, v) => a + v, 0) / 100,
        fq = (v, label, cls) => `<span class="fq ${cls}">${v}<small>${label}</small></span>`,
        cats = Object.keys(S.CATALYST),
        got = {
          land: Object.entries(LAND).some(([ty, rows]) => rows.some(r => has(ty, r[2]))),
          near: sites.some(b => (S.LIKES[b.type] || []).some(l => l.pct === S.NEAR && !cats.includes(l.of) && beside(b.type, l.of))),
          cat: sites.some(
            b => cats.includes(b.type) && b.out > 0 && around(b).some(n => n.b && S.CATALYST[b.type].lifts.includes(n.b.type)),
          ),
          hub: sites.some(b => b.type === 'storehouse' && around(b).some(n => n.b && DEFS[n.b.type].out)),
          club: !!st && st.clusters.length > 0,
          crew: sites.some(b => DEFS[b.type].jobs && S.commutes(b.type) && (S.effect(st, b.type, b.tile, b.level).x || {}).housed > 0.001),
        },
        row = (on, fig, title, text, gain) =>
          `<div class="grow">${tick(on, title.toLowerCase())}${fig}<b>${title}</b><span>${text}</span><em class="num good">${gain}</em></div>`,
        fig = cells => hexFig(cells, 110, 64);
      h +=
        `<div class="gsum"><span class="caps">How a number is made: a farm</span><div class="eq">${fq(alone, 'alone', 'p')}${fq('×', '', 'op')}${fq(`(1 + ${add.map(v => v + '%').join(' + ')})`, 'a river, a pasture and a mill beside it', 'n')}${fq(`×${1 + S.HUB}`, 'a storehouse', 'h')}${fq(`×${S.CLUSTER_X[0]}`, 'a cluster', 'c')}${fq(`= ${Math.round(alone * near * (1 + S.HUB) * S.CLUSTER_X[0])}`, 'together', 't')}</div><p class="dim">What stands beside a site adds up. A storehouse and a cluster then multiply the lot. The same sum is on every tile while you place a building, and on a site's number once it is built.</p></div>` +
        '<div class="grows">' +
        row(
          got.land,
          fig([
            [-1, 0, 'waves', W],
            [0, 0, 'farm', G],
          ]),
          'The land',
          'Rivers feed fields, and a pond half as well. The sea suits homes. Forest feeds camps. A home with industry or pollution at its door is a poor one, and people are slow to move in.',
          `river +${S.WATERED.river}%`,
        ) +
        row(
          got.near,
          fig([
            [-1, 0, 'mine', M],
            [0, 0, 'smelter', M],
          ]),
          'Neighbours',
          'Sites that belong together, and anything that makes what a site uses.',
          `+${S.NEAR}% each`,
        ) +
        row(
          got.cat,
          fig([
            [-1, 0, 'camp', F],
            [0, 0, 'sawmill', T],
            [1, -1, 'camp', F],
          ]),
          'A catalyst',
          'A mill, a sawmill or a crane lifts everything of its kind that touches it.',
          `+${S.LIFT}% a level`,
        ) +
        row(
          got.crew,
          fig([
            [-1, 0, 'habitat', G],
            [0, 0, 'farm', G],
          ]),
          'A crew in reach',
          'Homes near the work count as one more neighbour. Nothing is lost if they are not.',
          `up to +${S.WALK.bonus}%`,
        ) +
        row(
          got.hub,
          fig([
            [-1, 0, 'mine', M],
            [0, 0, 'storehouse', T],
            [1, -1, 'kiln', M],
          ]),
          'A storehouse',
          'Everything touching it counts as beside everything else touching it.',
          `×${1 + S.HUB}`,
        ) +
        row(
          got.club,
          fig([
            [-1, 0, 'farm', G, hex('fields')],
            [0, 0, 'farm', G, hex('fields')],
            [1, -1, 'pasture', G, hex('fields')],
          ]),
          'A cluster',
          `${S.CLUSTER_AT[0]} of one family touching. ${S.CLUSTER_AT[1]} for more, and each family adds a gift of its own.`,
          `×${S.CLUSTER_X[0]}, ×${S.CLUSTER_X[1]}`,
        ) +
        '</div>' +
        `<div class="caps" style="margin-top:18px">Clusters</div><table class="gclub"><tr><th>Family</th><th>${S.CLUSTER_AT[0]} together <span class="num">×${S.CLUSTER_X[0]}</span></th><th>${S.CLUSTER_AT[1]} together <span class="num">×${S.CLUSTER_X[1]}</span></th><th>Yours</th></tr>`;
      for (const [k, Fm] of Object.entries(S.FAMILIES)) {
        const types = Fm.types.filter(open);
        if (!types.length) continue;
        const have = st ? st.clusters.filter(c => c.fam === k) : [],
          best = Math.max(0, ...have.map(c => c.tier)),
          size = Math.max(0, ...have.map(c => c.tiles.length));
        h +=
          `<tr style="--c:${hex(k)}"><td><b>${Fm.name}</b><div class="gset">${types.map(ico).join('')}</div></td>` +
          Fm.tiers.map((t, i) => `<td>${tick(best > i, t.name)} <b>${t.name}</b><small>${t.perk}</small></td>`).join('') +
          `<td class="num">${best >= 2 ? 'the largest' : size ? `${size} of ${S.CLUSTER_AT[best]}` : 'none yet'}</td></tr>`;
      }
      h +=
        '</table>' +
        `<p class="dim gnote"><b>Power is local.</b> It reaches only the sites beside its source, and a substation carries it further. A site with no power works as level 1. Only good things travel through a storehouse: smoke, crowding and power do not.</p>`;
    } else if (guideTab === 'words') {
      // every word a card underlines, in one list: a word clicked on a card opens here, at it
      h +=
        '<input id="wordQ" type="search" placeholder="Search the words: comfort, cluster, shoal…" aria-label="Search the words"><dl class="words">' +
        GLOSS.slice()
          .sort((a, b) => glossName(a[0]).localeCompare(glossName(b[0])))
          .map(([k, , d]) => `<div class="word" id="gw-${k}"><dt>${glossName(k)}</dt><dd>${d}</dd></div>`)
          .join('') +
        '</dl>';
    } else if (guideTab === 'world') {
      // What you do to the island, what it does back, and the two ways to answer.
      const warm = st ? st.warm : 0,
        used = k => !!(st && st.did && st.did[k]),
        LANDS = trayRows('Land').concat(trayRows('Nature')),
        act = k => {
          const d = LW[k],
            on = used(k) || (k === 'levee' && !!st && st.list.some(t => t.levee));
          return `<div class="gact${on ? ' on' : ''}">${tick(on, d.name)}<svg viewBox="0 0 24 24"><path d="${ICON[k]}"/></svg><b>${d.short || d.name}</b><span>${gistOf(k, d.blurb)}</span></div>`;
        };
      h +=
        '<div class="gworld">' +
        `<section><h3>${pic('treat')}What you do to it</h3><ul class="gfacts"><li><b>Pollution.</b> Industry pollutes the ground out to a fixed distance, and it stays. Crews, homes, herds and crops on it all suffer, and a meadow polluted for long withers to bare ground.</li><li><b>It travels.</b> Water carries it to the sea, and in time to the whole ocean. Forest and marsh beside it soak it up.</li><li><b>Warming.</b> People, industry and what you use up warm the world. Forest, marsh and kelp cool it.</li></ul></section>` +
        `<section><h3>${pic('sun')}What it does back</h3><div class="gscale"><i style="width:${Math.min(100, warm)}%"></i>${S.THRESHOLDS.map(
          t => `<span style="left:${t.at}%" class="${warm >= t.at ? 'on' : ''}"><b>${t.at}</b>${t.name}</span>`,
        ).join(
          '',
        )}</div><p class="dim">${st ? `The world stands at <b class="num">${Math.floor(warm)}</b>.` : ''} Warming brings dry spells first, then a rising sea that takes the low ground a step at a time.</p><ul class="gfacts">${S.THRESHOLDS.map(
          t => `<li>${tick(warm >= t.at, t.name)}<b>${t.name}, from ${t.at}.</b> ${t.desc}</li>`,
        ).join('')}</ul></section>` +
        '</div>' +
        `<div class="caps" style="margin-top:16px">Things that happen</div><p class="dim gnote">Everything that happens, happens somewhere on the island, and the camera will show you where.</p><ul class="gfacts">` +
        `<li><b>Storms</b> cross the island. While one passes the sea stands half a step higher, so the lowest ground is awash; boats stay in port and turbines turn harder. Build homes a step up, or wall them.</li>` +
        `<li><b>Cyclones</b> follow storms once the world has tipped. One comes off the sea in a straight line and damages what it crosses; hills and peaks stop it. A damaged site keeps its level and is rebuilt for half its cost.</li>` +
        `<li><b>One thing leads to another.</b> A dry spell can end in a forest fire. A river left fouled blooms as a red tide at its mouth. A storm can crack a sea wall.</li>` +
        `<li><b>An eclipse</b> is rare: for a minute nothing grows in the fields. Keep food in store.</li>` +
        `<li>${tick(!!(st && st.stats.finds), 'a remnant')}<b>Remnants</b> are what the people before you left. A wreck in the shallows is salvaged by a dock or boat within two tiles, or left to become a reef. A home built on a ruin stands on its old foundations and starts as a block. Caches lie buried, most near a ruin, and turn up when you build, fell, lower or dig there.</li>` +
        `<li>${tick(!!(st && st.bld.some(b => b.fame)), 'a renowned site')}<b>Renown</b> is earned (a buried cache, careful work, skilled hands) and given to the site you choose, one mark to a site: it makes a quarter more, for good, and counts twice to the sites beside it.</li>` +
        `<li>${tick(!!(st && st.bld.some(b => b.type === 'dock')), 'a dock')}<b>The trading ship</b> sails along one side of the island and puts in only at a fishing dock near its course. No dock, no trade; docks on different shores catch more ships.</li>` +
        `<li><b>${TECH.climate.name}</b> shows a storm or a cyclone a minute before it lands, with the ground it will reach.</li>` +
        '</ul>' +
        `<div class="caps" style="margin-top:16px">Answer one: shape it</div><p class="dim gnote">Every one of these is in the Land or Nature tab of the build tray. Ticked once you have used it.</p>` +
        LANDS.map(([name, list]) =>
          list.some(k => LW[k] && (!LW[k].tech || !st || S.has(st, LW[k].tech)))
            ? `<div class="gacts"><span class="caps">${name}</span>${list
                .filter(k => LW[k] && (!LW[k].tech || !st || S.has(st, LW[k].tech)))
                .map(act)
                .join('')}</div>`
            : '',
        ).join('') +
        (LANDS.some(([, list]) => list.some(k => LW[k] && (!LW[k].tech || !st || S.has(st, LW[k].tech))))
          ? ''
          : '<p class="faint gnote">Nothing unlocked yet: Masonry and Replanting open the first of them.</p>') +
        `<div class="caps" style="margin-top:16px">Answer two: the ship</div><p class="dim gnote">${st ? shipStep() : 'Research the launch pad, build it on high ground, then build the ship a part at a time.'} Launching ends the game: whoever is aboard is saved.</p><div class="gparts">${
          st
            ? `<span>${tick(!!st.pad, 'launch pad')} Launch pad</span>` +
              COMP_ORDER.map(c => `<span>${tick(st.ship.comp[c].done, COMPONENTS[c].name)} ${COMPONENTS[c].name}</span>`).join('')
            : ''
        }</div>`;
    } else {
      // Every building you can build, where the tray keeps it: what it does, everything it wants beside it, and what
      // you have made of it so far. A chip lights once that pairing is standing on the island.
      h +=
        '<input id="pairQ" type="search" placeholder="Search anything here: farm, river, timber, +50%, not built" aria-label="Search the field guide"><p id="pairNone" class="faint gnote" hidden>Nothing here matches that.</p>';
      const fams = Object.entries(S.FAMILIES),
        entry = ty => {
          const d = DEFS[ty],
            n = sites.filter(b => S.siteFor(b.type, b.tile) === ty || b.type === ty).length,
            chip = (on, text, gain) => `<span class="gchip${on ? ' on' : ''}">${text}${gain ? ` <em>${gain}</em>` : ''}</span>`,
            seen = new Set(),
            likes = (S.LIKES[ty] || []).filter(l => open(l.of) && !seen.has(l.of) && seen.add(l.of)),
            fam = fams.find(([, Fm]) => Fm.types.includes(ty));
          return (
            `<section class="gent${n ? ' built' : ''}"><h3><svg viewBox="0 0 24 24"><path d="${ICON[ty]}"/></svg>${d.name}<span class="gbuilt">${n ? `${tick(true, 'built')} ${n} built` : 'not built yet'}</span></h3><p>${gistOf(ty, d.blurb)}</p><div class="gchips">` +
            (LAND[ty] || []).map(([what, gain, is]) => chip(has(ty, is), what, gain)).join('') +
            (ty === 'habitat'
              ? chip(
                  sites.some(b => b.type === ty && (b.band || 'good') === 'good' && b.band),
                  'A good home',
                  'fills fastest',
                ) +
                chip(
                  sites.some(b => b.type === ty && b.level >= 2),
                  'Block',
                  'homes beside it count in full',
                ) +
                (S.has(st, S.HOME.top)
                  ? chip(
                      sites.some(b => b.type === ty && b.level >= 3),
                      'Tower',
                      '20 rooms, draws 1 power',
                    )
                  : '')
              : '') +
            likes.map(l => chip(beside(ty, l.of), DEFS[l.of].name, `+${l.pct}%`)).join('') +
            (S.CATALYST[ty]
              ? S.CATALYST[ty].lifts
                  .filter(open)
                  .map(k => chip(beside(k, ty), `lifts ${DEFS[k].name}`, `+${S.CATALYST[ty].pct}%`))
                  .join('')
              : '') +
            (fam
              ? chip(
                  !!st && st.clusters.some(c => c.fam === fam[0] && c.tiles.some(t => t.b && t.b.type === ty)),
                  `${fam[1].tiers[0].name} cluster`,
                  `×${S.CLUSTER_X[0]}`,
                )
              : '') +
            '</div></section>'
          );
        };
      for (const c of Object.keys(CATS))
        for (const [name, list] of trayRows(c)) {
          const shown = list.filter(ty => DEFS[ty] && open(ty));
          if (!shown.length) continue;
          h += `<div class="ggroup"><div class="caps">${c}${name ? ' · ' + name : ''}</div><div class="gents">${shown.map(entry).join('')}</div></div>`;
        }
    }
    $('guideBody').innerHTML = h;
  }
  // open it on a tab: the one asked for, or the one it was last left on
  function openGuide(to, word) {
    if (to) guideTab = to;
    renderGuide();
    veil('guideVeil', true);
    const w = word && document.getElementById('gw-' + word);
    if (w) {
      w.classList.add('lit');
      w.scrollIntoView({ block: 'center' });
    }
  }
  $('guideBtn').onclick = () => openGuide();
  $('helpBtn').onclick = () => openGuide('start');
  $('guideBody').addEventListener('click', ev => {
    const b = ev.target.closest('[data-tab]');
    if (!b) return;
    guideTab = b.dataset.tab;
    renderGuide();
  });
  // The field guide's filter. Every word typed has to be found somewhere in an entry: its name, what it does, any chip
  // on it, or the heading it stands under. A word is found if some word of the entry holds it, or is one slip away from
  // it (a letter wrong, missing, extra or swapped), so "sawmil", "frest" and "pastuer" still find what was meant.
  const slip = (a, b) => {
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0,
      j = 0,
      miss = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) (i++, j++);
      else if (++miss > 1) return false;
      else if (a[i + 1] === b[j] && a[i] === b[j + 1])
        ((i += 2), (j += 2)); // swapped
      else if (a.length > b.length) i++;
      else if (a.length < b.length) j++;
      else (i++, j++);
    }
    return miss + (a.length - i) + (b.length - j) <= 1;
  };
  const found = (word, words) =>
    words.some(w => w.includes(word) || (word.length >= 4 && (slip(word, w) || slip(word, w.slice(0, word.length)))));
  const wordsOf = text => text.toLowerCase().match(/[a-z0-9½%+×.]+/g) || [];
  $('guideBody').addEventListener('input', ev => {
    if (ev.target.id !== 'wordQ') return;
    const q = wordsOf(ev.target.value);
    for (const w of $('guideBody').querySelectorAll('.word')) w.hidden = !q.every(x => found(x, wordsOf(w.textContent)));
  });
  $('guideBody').addEventListener('input', ev => {
    if (ev.target.id !== 'pairQ') return;
    const q = wordsOf(ev.target.value);
    for (const g of $('guideBody').querySelectorAll('.ggroup')) {
      const head = wordsOf(g.querySelector('.caps').textContent);
      let any = false;
      for (const row of g.querySelectorAll('.gent')) {
        const words = head.concat(wordsOf(row.innerHTML.replace(/<[^>]*>/g, ' '))); // each piece of the entry apart, not run together
        row.hidden = !q.every(w => found(w, words));
        any = any || !row.hidden;
      }
      g.hidden = !any;
    }
    $('pairNone').hidden = !!$('guideBody').querySelector('.gent:not([hidden])');
  });
  $('guideClose').onclick = () => veil('guideVeil', false);
  $('card').addEventListener('click', ev => {
    const b = ev.target.closest('[data-show]');
    if (b && st.list[+b.dataset.show]) fly(st.list[+b.dataset.show]);
  });
  $('beginBtn').onclick = () => {
    if (started) veil('intro', false);
    else openMaps(true);
    snd('tick');
  };
  $('newBtn').onclick = () => openMaps();
  // A finger for a pointer, and a small screen: the two things a phone changes. Everything that differs on one hangs off
  // these two classes on the body, so there is one game and one layout with a few rules for small touch screens.
  const TOUCH = matchMedia('(pointer:coarse)'),
    SMALL = matchMedia('(max-height:540px), (max-width:540px)');
  const isPhone = () => TOUCH.matches && SMALL.matches;
  const syncDevice = () => {
    document.body.classList.toggle('touch', TOUCH.matches);
    document.body.classList.toggle('phone', isPhone());
  };
  syncDevice();
  for (const m of [TOUCH, SMALL]) m.addEventListener('change', () => (syncDevice(), syncSize())); // syncSize is declared below, and only called later
  // The world panel and the ship panel fold to their heading on a click of it, and stay that way.
  const FOLDS = { ship: 'tidefall-fold-ship' };
  for (const [id, key] of Object.entries(FOLDS)) {
    const el = $(id),
      head = el.querySelector('.ghead');
    const set = on => {
      el.classList.toggle('min', on);
      head.setAttribute('aria-expanded', !on);
      try {
        localStorage.setItem(key, on ? '1' : '');
      } catch (e) {
        /* no storage */
      }
    };
    head.setAttribute('role', 'button');
    head.tabIndex = 0;
    head.title = 'Click to fold this away, or open it again';
    head.insertAdjacentHTML('beforeend', '<svg class="foldi" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>');
    head.addEventListener('click', ev => {
      ev.stopPropagation();
      set(!el.classList.contains('min'));
    });
    head.addEventListener('keydown', ev => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        ev.stopPropagation();
        set(!el.classList.contains('min'));
      }
    });
    try {
      const kept = localStorage.getItem(key);
      if (kept) set(true);
    } catch (e) {
      /* no storage */
    }
  }
  $('tide').addEventListener('click', ev => {
    if (!ev.target.closest('button')) $('tide').classList.toggle('open');
  });
  // ---- warming and the sea: two buttons, each opening what the old panel showed ----
  // Each button always shows its number. A dot marks a change since it was last opened: warming turning to cooling or
  // back, or a threshold crossed; the sea rising a step.
  const CLIM = { warmBtn: 'tide', seaBtn: 'seaPop' };
  const climSeen = {},
    climNow = {};
  function climOpen(btn) {
    for (const [b, pop] of Object.entries(CLIM)) {
      const on = b === btn && $(pop).hidden;
      $(pop).hidden = !on;
      $(b).setAttribute('aria-expanded', on);
      if (on) {
        climSeen[b] = climNow[b];
        $(b).querySelector('.dot').hidden = true;
      }
    }
  }
  for (const b of Object.keys(CLIM)) $(b).onclick = () => climOpen($(b).getAttribute('aria-expanded') === 'true' ? null : b);
  addEventListener('pointerdown', e => {
    if (!e.target.closest('#lefttop')) climOpen(null);
  });
  // what each button is saying now, and whether it has changed since it was looked at
  function climMark(b, sig) {
    climNow[b] = sig;
    if (climSeen[b] === undefined || !started) climSeen[b] = sig; // a new run starts with nothing to report
    const dot = $(b).getAttribute('aria-expanded') !== 'true' && climSeen[b] !== sig;
    if ($(b).querySelector('.dot').hidden === dot) $(b).querySelector('.dot').hidden = !dot;
  }
  // every [data-ico] in the page is drawn from the same icons as the build tray
  const EXTRA_ICON = {
    sun: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10ZM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500 19 19M5 19l1.500-1.500M17.500 6.500 19 5',
    hexes:
      'M12 3l4 2.300v4.600L12 12.200 8 9.900V5.300ZM7 12.500l4 2.300v4.600l-4 2.300-4-2.300v-4.600ZM17 12.500l4 2.300v4.600l-4 2.300-4-2.300v-4.600Z',
    people: 'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2 20c0-3.300 2.700-6 6-6s6 2.700 6 6M17 11a2.500 2.500 0 1 0 0-5M17 14c2.800 0 5 2.200 5 5',
    waves: 'M2 9c2-2 4-2 6 0s4 2 6 0 4-2 6 0M2 15c2-2 4-2 6 0s4 2 6 0 4-2 6 0',
    axe: 'M5 21 15 8M13 4l7 7-3 2-6-6Z',
    cursor: 'M5 3l14 8-6 2-2 6Z',
  };
  for (const el of document.querySelectorAll('[data-ico]'))
    el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[el.dataset.ico] || EXTRA_ICON[el.dataset.ico] || ''}"/></svg>`;
  $('howBtn').onclick = () => openGuide('start');
  // the menu, and how large the interface is drawn: it follows the window, times a size you choose
  const PHONE_UI = 0.65;
  const SIZES = [
    ['small', 0.85],
    ['normal', 1],
    ['large', 1.2],
    ['larger', 1.45],
  ];
  let sizeAt = 1,
    UI = 1;
  try {
    const k = +localStorage.getItem('tidefall-size');
    if (k >= 0 && k < SIZES.length && localStorage.getItem('tidefall-size') !== null) sizeAt = k;
  } catch (e) {
    /* no storage */
  }
  function syncSize() {
    const fit = Math.min(innerWidth / 1440, innerHeight / 860);
    const least = isPhone() ? PHONE_UI : 0.8; // a phone's screen is small and dense: its panels may shrink further
    UI = Math.max(least, Math.min(3, fit > 1 ? Math.pow(fit, 0.8) : fit)) * SIZES[sizeAt][1]; // large screens get larger panels and a little more island
    UI = Math.max(Math.min(0.75, least), Math.round(UI * 20) / 20);
    document.documentElement.style.setProperty('--ui', UI);
    $('sizeBtn').textContent = `Interface size: ${SIZES[sizeAt][0]}`;
    if (typeof placeColony === 'function') placeColony();
  }
  function syncGfx() {
    const g = GFX[gfxAt];
    sun.castShadow = g[2] && !SKETCH;
    // Release the 2048-square render target when Low turns the pass off.
    // The next shadow pass allocates it again before drawing any receivers.
    if (!sun.castShadow && sun.shadow.map) {
      sun.shadow.map.dispose();
      sun.shadow.map = null;
    }
    shadowDirty = true;
    document.body.classList.toggle('soft', g[3]);
    $('gfxBtn').textContent = `Graphics: ${g[0]}`;
  }
  $('gfxBtn').onclick = ev => {
    ev.stopPropagation();
    gfxAt = (gfxAt + 1) % GFX.length;
    try {
      localStorage.setItem('tidefall-gfx', gfxAt);
    } catch (e) {
      /* fine */
    }
    syncGfx();
  };
  syncGfx();
  $('sizeBtn').onclick = ev => {
    ev.stopPropagation();
    sizeAt = (sizeAt + 1) % SIZES.length;
    try {
      localStorage.setItem('tidefall-size', sizeAt);
    } catch (e) {
      /* fine */
    }
    syncSize();
  };
  addEventListener('resize', syncSize);
  syncSize();
  const menuShow = on => {
    $('menu').hidden = !on;
    $('menuBtn').classList.toggle('on', on);
    $('menuBtn').setAttribute('aria-expanded', on);
  };
  $('menuBtn').onclick = ev => {
    ev.stopPropagation();
    menuShow($('menu').hidden);
  };
  $('menu').addEventListener('click', ev => {
    // the settings that cycle, and the sound sliders, leave the menu open so they can be set in one visit
    if (ev.target.id !== 'sizeBtn' && ev.target.id !== 'muteBtn' && ev.target.id !== 'gfxBtn' && !ev.target.closest('#sndLevels'))
      menuShow(false);
  });
  addEventListener('pointerdown', ev => {
    if (!$('menu').hidden && !ev.target.closest('#ctl')) menuShow(false);
  });
  // ---------- playtests: which build this is, a run as a file, and a report to paste into Discord ----------
  const BUILD = window.BUILD || { sha: 'local', branch: '', date: '' };
  const buildName = () =>
    `${BUILD.sha}${BUILD.branch && BUILD.branch !== 'main' ? ' (' + BUILD.branch + ')' : ''}${BUILD.date ? ' · ' + new Date(BUILD.date + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : ''}`;
  $('buildTag').textContent = 'Build ' + buildName();
  const mapName = () => (S.MAPS[st.map] ? S.MAPS[st.map].name : st.map);
  function download(name, text) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  // The whole run, with the build it was played on and what the player wrote, so we can open their island as they left it.
  // It works after the run has ended too: the file is made from the run in memory, not from the browser's save.
  function saveRunFile(note) {
    if (!st) return;
    const mins = Math.floor(st.t / 60),
      name = `tidefall-${mapName()
        .replace(/[^\w]+/g, '-')
        .toLowerCase()}-${mins}m-${BUILD.sha}.json`;
    download(
      name,
      JSON.stringify({
        tidefallSave: 1,
        build: BUILD,
        saved: new Date().toISOString(),
        note: note || '',
        data: S.serialize(st, notes),
        tape: tapeNow() ? Tape.seal(S, st, tapeNow()) : null,
      }),
    );
    return name;
  }
  // A run from a file takes the place of this one. A file from another version of the rules may not load: the prototype
  // keeps no old saves working, and says so rather than guessing.
  function loadRunFile(text) {
    let o, data, s;
    try {
      o = JSON.parse(text);
      data = o && (o.tidefallSave || o.tidefallDevSave) ? o.data : text;
      s = S.deserialize(data);
    } catch (err) {
      s = null;
    }
    if (!s) return toast('That file will not load: it is not a run, or it is from another version of the game.', 'warn');
    if (s.over) return toast('That run had already ended, so there is nothing to carry on.', 'warn');
    repEnd();
    st = s;
    notes = S.savedNotes(data);
    seed = st.seed;
    mapId = st.map;
    sel = null;
    devSync();
    buildWorld();
    jrnReset();
    firstBorn = st.stats.born === 0;
    logLine('You return to the island, from a file.');
    started = true;
    paused = true;
    syncCtl();
    for (const v of document.querySelectorAll('.veil.show')) v.classList.remove('show');
    renderInsp();
    hud(true);
    save();
    toast(`Loaded a run on the ${mapName()} at ${fmtT(st.t)}. Space resumes.`);
  }
  $('fileSaveBtn').onclick = () => {
    if (!started) return toast('There is no run to save yet.', 'warn');
    toast(`Saved the run as ${saveRunFile()}.`);
  };
  $('fileLoadBtn').onclick = () => $('runFile').click();
  $('runFile').addEventListener('change', async e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (f) loadRunFile(await f.text());
  });
  // the report: short enough for one Discord message (2,000 characters), the newest of the journal filling what is left
  function report() {
    const text = $('feedText').value.trim(),
      done = Object.keys(st.tech || {}).length,
      parts = Object.values((st.ship && st.ship.comp) || {}).filter(c => c.done).length,
      errs = window.TIDEFALL_ERRORS || [],
      head = [
        `**Playtest report** · build ${buildName()}`,
        `Run: ${mapName()} (seed ${st.seed}) · ${fmtT(st.t)} played · ${Math.floor(st.pop)} colonists · ${done} research done · ship ${parts} of ${Object.keys(st.ship.comp).length} parts · warming ${Math.round(st.warm)} · sea ${st.sea.toFixed(1)}${st.over ? ' · the run had ended' : ''}`,
        `Playing on: ${innerWidth}×${innerHeight}, graphics ${GFX[gfxAt][0]}, ${TOUCH.matches ? 'touch' : 'mouse'} · ${navigator.userAgent.replace(/\s*\(KHTML[^)]*\)/, '').slice(0, 160)}`,
        '',
        text ? `What happened: ${text}` : 'What happened: (nothing written)',
        '',
        errs.length
          ? 'Errors: ' +
            errs
              .slice(-3)
              .map(e => `${e.msg}${e.where ? ' @' + e.where : ''}`)
              .join(' | ')
          : 'Errors: none',
      ].join('\n');
    const lines = jrnLines().map(e => `${e.t >= 0 ? fmtT(e.t) + ' ' : ''}${e.text}${e.n > 1 ? ` (×${e.n})` : ''}`),
      out = [];
    let room = 1900 - head.length - 40;
    for (let i = lines.length - 1; i >= 0 && out.length < 25; i--) {
      if (lines[i].length + 1 > room) break;
      room -= lines[i].length + 1;
      out.unshift(lines[i]);
    }
    return (head + (out.length ? '\n\nLast of the journal:\n' + out.join('\n') : '')).slice(0, 1990);
  }
  let feedWasPaused = false;
  function feedShow(on) {
    if (on) {
      if (!st) return;
      feedWasPaused = paused;
      paused = true;
      syncCtl();
      $('feedNote').textContent = '';
      veil('endVeil', false);
      veil('feedVeil', true);
      setTimeout(() => $('feedText').focus(), 0);
    } else {
      veil('feedVeil', false);
      if (st.over) veil('endVeil', true);
      else {
        paused = feedWasPaused;
        syncCtl();
      }
    }
  }
  $('feedBtn').onclick = () => feedShow(true);
  $('endFeed').onclick = () => feedShow(true);
  $('feedClose').onclick = () => feedShow(false);
  $('feedFile').onclick = () => ($('feedNote').textContent = `Saved ${saveRunFile($('feedText').value.trim())}. Attach it to your post.`);
  $('feedCopy').onclick = async () => {
    const r = report();
    try {
      await navigator.clipboard.writeText(r);
      $('feedNote').textContent = 'Copied. Paste it into a new post in #playtest-feedback.';
    } catch (err) {
      // no clipboard here (a file opened from disk, an old browser): show the report so it can be copied by hand
      $('feedText').value = r;
      $('feedText').select();
      $('feedNote').textContent = 'The browser would not copy it. The report is in the box above, selected: press Ctrl+C (⌘C on a Mac).';
    }
  };
  // Something broke: say once that a report helps. What broke goes into the report.
  let errSaid = false;
  window.TIDEFALL_ON_ERROR = () => {
    if (errSaid || !started) return;
    errSaid = true;
    try {
      toast('Something went wrong. Menu › Send feedback tells us what, so we can fix it.', 'warn');
    } catch (err) {
      /* the toast itself is what broke */
    }
  };
  function syncCtl() {
    $('pauseBtn').innerHTML = paused
      ? '<svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8Z"/></svg>'
      : '<svg viewBox="0 0 24 24"><path d="M8 5v14M16 5v14"/></svg>';
    $('pauseBtn').classList.toggle('on', paused);
    $('pauseBtn').setAttribute('aria-label', paused ? 'Resume' : 'Pause');
    document.querySelectorAll('.spd').forEach(b => b.classList.toggle('on', +b.dataset.s === speed));
  }
  $('pauseBtn').onclick = () => {
    paused = !paused;
    snd(paused ? 'pause' : 'resume');
    syncCtl();
  };
  document.querySelectorAll('.spd').forEach(b => {
    b.onclick = () => {
      speed = +b.dataset.s;
      paused = false;
      snd('tick');
      syncCtl();
    };
  });
  // arrow keys (or WASD) slide the view across the map for as long as they are held: up is away from you on screen
  const ARROWS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'],
    WASD = { w: 'ArrowUp', a: 'ArrowLeft', s: 'ArrowDown', d: 'ArrowRight' },
    dir = e => WASD[e.key.toLowerCase()] || e.key,
    held = new Set();
  addEventListener('keyup', e => held.delete(dir(e)));
  addEventListener('blur', () => held.clear());
  // ---------- dev mode: type "uganda" in the game to turn it on or off ----------
  let devKeys = '';
  const devNote = text => ($('devNote').textContent = text);
  function devShow(on) {
    S.devMode(st, on);
    $('devPanel').classList.toggle('show', on);
    $('devPanel').querySelector('[data-dev="free"]').checked = on;
    $('devPanel').querySelector('[data-dev="full"]').checked = false;
    $('devPanel').querySelector('[data-dev="big"]').checked = false;
    toast(on ? 'Dev mode on. This run no longer counts as a score.' : 'Dev mode off.');
    hud(true);
    renderInsp();
  }
  const DEV_SNAP = 'tidefall-dev-snapshot', // the one snapshot from before there were many: it joins the list
    DEV_SIZE = 'tidefall-dev-width',
    DEV_POS = 'tidefall-dev-place', // { r, b }: how far the panel sits from the right and bottom edges
    DEV_INDEX = 'tidefall-dev-saves', // the list: [{ id, name, t, map, at }]; each run is kept under its own key
    devKey = id => `tidefall-dev-save-${id}`;
  // ---- dev saves: as many named runs as storage holds, to set up a scenario once and come back to it ----
  const devIndex = () => {
    try {
      return JSON.parse((store && store.getItem(DEV_INDEX)) || '[]');
    } catch (err) {
      return [];
    }
  };
  const devWriteIndex = list => store && store.setItem(DEV_INDEX, JSON.stringify(list));
  function devPut(name, data, t, map) {
    const list = devIndex(),
      old = list.find(x => x.name === name),
      id = old ? old.id : Date.now().toString(36) + Math.floor(Math.random() * 1e4).toString(36);
    try {
      store.setItem(devKey(id), data);
      const row = { id, name, t, map, at: Date.now() };
      devWriteIndex(old ? list.map(x => (x.id === id ? row : x)) : [row, ...list]);
      return old ? 'over' : 'new';
    } catch (err) {
      return null; // storage is full, or there is none
    }
  }
  function devSave(name) {
    name = (name || '').trim() || `Save ${devIndex().length + 1}`;
    const r = devPut(name, S.serialize(st, notes), st.t, S.MAPS[st.map].name);
    devNote(
      r ? `${r === 'over' ? 'Overwrote' : 'Saved'} “${name}” at ${fmtT(st.t)}.` : 'Could not save: storage is full. Delete a save or two.',
    );
    $('devName').value = '';
    devList();
  }
  function devAdopt(s, name, data) {
    repEnd();
    st = s;
    notes = S.savedNotes(data);
    seed = st.seed;
    sel = null;
    buildWorld();
    devFlags();
    devNote(`Loaded “${name}” at ${fmtT(st.t)}.`);
  }
  function devLoad(id) {
    const row = devIndex().find(x => x.id === id);
    let s = null;
    try {
      s = S.deserialize(store.getItem(devKey(id)));
    } catch (err) {
      s = null;
    }
    if (!row || !s) return devNote('That save will not load: it may be from an older version of the game.');
    devAdopt(s, row.name, store.getItem(devKey(id)));
  }
  function devDelete(id) {
    const row = devIndex().find(x => x.id === id);
    if (!row || !confirm(`Delete the save “${row.name}”?`)) return;
    try {
      store.removeItem(devKey(id));
      devWriteIndex(devIndex().filter(x => x.id !== id));
    } catch (err) {
      /* it stays */
    }
    devNote(`Deleted “${row.name}”.`);
    devList();
  }
  // a save as a file, to keep or to hand to someone else
  function devExport(id) {
    const row = devIndex().find(x => x.id === id),
      data = row && store.getItem(devKey(id));
    if (!data) return;
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ tidefallDevSave: 1, name: row.name, data })], { type: 'application/json' }));
    a.download = `tidefall-${row.name.replace(/[^\w-]+/g, '-').toLowerCase()}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  function devList() {
    const list = devIndex();
    $('devList').innerHTML = list.length
      ? list
          .map(
            x =>
              `<div class="devSave"><span class="devSaveName" title="${esc(x.name)}">${esc(x.name)}<small>${fmtT(x.t)} · ${esc(x.map || '')}</small></span><button data-dev="load" data-id="${x.id}">Load</button><button data-dev="export" data-id="${x.id}" title="Download as a file">⇩</button><button data-dev="del" data-id="${x.id}" title="Delete">✕</button></div>`,
          )
          .join('')
      : '<small class="faint">No saves yet.</small>';
  }
  $('devFile').addEventListener('change', async e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try {
      const o = JSON.parse(await f.text()),
        data = o && o.tidefallDevSave ? o.data : JSON.stringify(o),
        s = S.deserialize(data);
      if (!s) return devNote('That file is not a save this version can load.');
      const name = (o && o.name) || f.name.replace(/\.json$/, '');
      devPut(name, data, s.t, S.MAPS[s.map] ? S.MAPS[s.map].name : '');
      devList();
      devAdopt(s, name, data);
      hud(true);
      renderInsp();
    } catch (err) {
      devNote('That file is not a save.');
    }
  });
  // ---------- dev: play a run tape back ----------
  // The run as the player had it, rebuilt from its start and their calls. While it plays, nothing the panel or the
  // island is clicked for changes it (the tape holds the run), and nothing is saved over the run this browser was playing.
  let repSaid = '';
  const repShow = text => {
    if (text !== repSaid) $('repNote').textContent = repSaid = text;
  };
  function repAdopt() {
    st = rep.st;
    notes = { miles: {}, scored: false };
    seed = st.seed;
    mapId = st.map;
    sel = null;
    started = true;
    buildWorld();
    jrnReset();
    renderInsp();
    hud(true);
  }
  function repStart(tape, name) {
    save(); // the player's own run, to go back to
    Tape.stop();
    rep = Tape.player(S, tape);
    Tape.R.lock = true;
    repAdopt();
    paused = true;
    syncCtl();
    $('repBox').hidden = false;
    const other =
      tape.build && tape.build.sha !== BUILD.sha ? ` It was made on build ${tape.build.sha}; this is ${BUILD.sha}, so it may drift.` : '';
    devNote(`Playing back ${name}: ${tape.acts.length} actions. Space plays; the speed keys work.${other}`);
    repStatus();
  }
  const repWhat = x => {
    const [, name, ...args] = x;
    return `${name} ${args.map(a => (a && a.t != null ? 'tile ' + a.t : a && a.b != null ? 'site on ' + a.b : JSON.stringify(a))).join(' ')}`.trim();
  };
  function repStatus() {
    const T = rep.tape,
      last = rep.k ? repWhat(T.acts[rep.k - 1]) : 'none yet';
    repShow(
      `${fmtT(st.t)} · action ${rep.k} of ${T.acts.length} (last: ${last})${rep.drift ? ` · drifted at step ${rep.drift}: from there on it is not their run` : ''}${rep.done() ? ' · end of the tape' : ''}`,
    );
  }
  function repStep() {
    rep.step();
    if (rep.done()) {
      paused = true;
      syncCtl();
    }
  }
  // on to the next call the player made, and stop there
  function repNext() {
    if (!rep) return;
    const k0 = rep.k;
    while (!rep.done() && rep.k === k0) {
      if (rep.k < rep.tape.acts.length && rep.tape.acts[rep.k][0] <= rep.n) rep.acts();
      else {
        rep.step();
        drainEvents();
      }
    }
    paused = true;
    syncCtl();
    hud(true);
    renderInsp();
    repStatus();
  }
  // straight to a game time, drawing nothing on the way
  function repGo(text) {
    if (!rep) return;
    const m = /^\s*(\d+)(?::(\d{1,2}))?\s*$/.exec(text || '');
    if (!m) return repShow('Write a time as minutes:seconds, like 12:30.');
    const at = +m[1] * 60 + +(m[2] || 0);
    if (at < rep.st.t) rep.reset();
    while (!rep.done() && rep.st.t < at) {
      rep.step();
      rep.st.events.length = 0;
    }
    repAdopt();
    paused = true;
    syncCtl();
    repStatus();
  }
  // another run takes the place of the one being played back: the tape lets go
  function repEnd() {
    if (!rep) return;
    rep = null;
    Tape.R.lock = false;
    $('repBox').hidden = true;
  }
  function repStop() {
    if (!rep) return;
    repEnd();
    if (!loadGame()) newGame(seed, mapId);
    paused = true;
    syncCtl();
    devNote('Back to your own run.');
  }
  $('repFile').addEventListener('change', async e => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    let o = null;
    try {
      o = JSON.parse(await f.text());
    } catch (err) {
      o = null;
    }
    if (!o || !o.tape || o.tape.tidefallTape !== 1)
      return devNote('That file has no tape to play back: it was saved before tapes, or is not a run file.');
    const s = S.deserialize(o.tape.start);
    if (!s) return devNote('That tape is from another version of the rules, so this build cannot play it.');
    repStart(o.tape, `“${f.name}”`);
  });
  $('devName').addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.stopPropagation();
      devSave(e.target.value);
    }
  });
  // the single snapshot from before joins the list once
  try {
    const old = store && store.getItem(DEV_SNAP);
    if (old) {
      const s = S.deserialize(old);
      if (s) devPut('Snapshot', old, s.t, S.MAPS[s.map] ? S.MAPS[s.map].name : '');
      store.removeItem(DEV_SNAP);
    }
  } catch (err) {
    /* it is only a snapshot */
  }
  devList();
  // The panel sits in the bottom-right corner, so its grip is the top-left one: drag it out to make the panel bigger.
  // The text grows with it, and the size is remembered.
  {
    const panel = $('devPanel'),
      size = w => {
        w = Math.max(220, Math.min(innerWidth - 28, 900, w));
        panel.style.width = `${w}px`;
        panel.style.fontSize = `${(w / 19).toFixed(1)}px`;
        return w;
      };
    try {
      const w = +(store && store.getItem(DEV_SIZE));
      if (w) size(w);
    } catch (err) {
      /* the default size will do */
    }
    // the title bar moves it: it is held by its bottom-right corner, so the grip still grows it up and to the left
    const place = (r, b) => {
      r = Math.max(0, Math.min(innerWidth - Math.min(panel.offsetWidth, innerWidth), r));
      b = Math.max(0, Math.min(innerHeight - Math.min(panel.offsetHeight, innerHeight), b));
      panel.style.right = `${r}px`;
      panel.style.bottom = `${b}px`;
      return { r, b };
    };
    try {
      const at = JSON.parse((store && store.getItem(DEV_POS)) || 'null');
      if (at) {
        panel.style.right = `${at.r}px`;
        panel.style.bottom = `${at.b}px`;
      }
    } catch (err) {
      /* the corner will do */
    }
    panel.querySelector('.devHead').addEventListener('pointerdown', e => {
      if (e.target.closest('button') || e.button !== 0) return;
      e.preventDefault();
      const x0 = e.clientX,
        y0 = e.clientY,
        box = panel.getBoundingClientRect(),
        r0 = innerWidth - box.right,
        b0 = innerHeight - box.bottom;
      let at = { r: r0, b: b0 };
      const move = m => (at = place(r0 - (m.clientX - x0), b0 - (m.clientY - y0)));
      const up = () => {
        removeEventListener('pointermove', move);
        removeEventListener('pointerup', up);
        try {
          if (store) store.setItem(DEV_POS, JSON.stringify({ r: Math.round(at.r), b: Math.round(at.b) }));
        } catch (err) {
          /* not remembered, then */
        }
      };
      addEventListener('pointermove', move);
      addEventListener('pointerup', up);
    });
    // a window made smaller never strands it off screen
    addEventListener('resize', () => {
      if (panel.classList.contains('show')) place(parseFloat(panel.style.right) || 14, parseFloat(panel.style.bottom) || 14);
    });
    $('devGrip').addEventListener('pointerdown', e => {
      e.preventDefault();
      const x0 = e.clientX,
        y0 = e.clientY,
        w0 = panel.offsetWidth,
        h0 = panel.offsetHeight;
      let w = w0;
      const move = m => {
        // whichever way you pull further counts: left for width, up for height, kept to the panel's shape
        const dx = x0 - m.clientX,
          dy = ((y0 - m.clientY) * w0) / h0;
        w = size(w0 + (Math.abs(dx) > Math.abs(dy) ? dx : dy));
        place(parseFloat(panel.style.right) || 14, parseFloat(panel.style.bottom) || 14); // grown into a corner, it slides to stay on screen
      };
      const up = () => {
        removeEventListener('pointermove', move);
        removeEventListener('pointerup', up);
        try {
          if (store) store.setItem(DEV_SIZE, String(Math.round(w)));
        } catch (err) {
          /* not remembered, then */
        }
      };
      addEventListener('pointermove', move);
      addEventListener('pointerup', up);
    });
  }
  {
    // every event, decisions first, by name
    const evs = Object.entries(S.EVENTS).sort(
      ([, a], [, b]) => (b.decision ? 1 : 0) - (a.decision ? 1 : 0) || a.name.localeCompare(b.name),
    );
    $('devEvent').innerHTML = ['Decisions', 'Weather']
      .map(
        (g, k) =>
          `<optgroup label="${g}">${evs
            .filter(([, E]) => !!E.decision === !k)
            .map(([id, E]) => `<option value="${id}"${id === 'traders' ? ' selected' : ''}>${esc(E.name)}</option>`)
            .join('')}</optgroup>`,
      )
      .join('');
  }
  $('devPanel').addEventListener('click', e => {
    const b = e.target.closest('[data-dev]');
    if (!b || b.tagName === 'INPUT') return;
    const a = b.dataset.dev;
    if (a === 'off') devShow(false);
    else if (a === 'unlock') {
      S.devUnlock(st);
      devNote('Every project is known.');
    } else if (a === 'finish') devNote(S.devFinish(st) ? 'Research finished.' : 'Nothing being researched.');
    else if (a === 'fill') {
      S.devFill(st);
      devNote('Every store is full.');
    } else if (a === 's10' || a === 's50') {
      speed = a === 's10' ? 10 : 50;
      paused = false;
      syncCtl();
      devNote(`Running at ${speed}×. Press 1 to go back.`);
    } else if (a === 'skip') {
      // skipped time never ends the run: hunger and cold take nobody while it runs
      let n = 0;
      S.devSafe(st, true);
      try {
        for (; n < 1200 && !st.dilemma && !st.over; n++) {
          S.tick(st, 0.25);
          if (n % 40 === 39) drainEvents();
        }
      } finally {
        S.devSafe(st, false);
      }
      drainEvents();
      devNote(
        n < 1200 ? `Stopped after ${Math.round(n / 4)}s: ${st.over ? 'the run is over' : 'a decision is waiting'}.` : 'Five minutes on.',
      );
    } else if (a === 'event') {
      const why = S.devEvent(st, $('devEvent').value);
      drainEvents();
      devNote(why || `${S.EVENTS[$('devEvent').value].name}.`);
    } else if (a === 'save') devSave($('devName').value);
    else if (a === 'load') devLoad(b.dataset.id);
    else if (a === 'export') devExport(b.dataset.id);
    else if (a === 'del') devDelete(b.dataset.id);
    else if (a === 'import') $('devFile').click();
    else if (a === 'replay') $('repFile').click();
    else if (a === 'rnext') repNext();
    else if (a === 'rgo') repGo($('repAt').value);
    else if (a === 'rstop') repStop();
    else if (a === 'coach') {
      coachReplay();
      devNote('The research note is showing, as on a first run.');
    }
    hud(true);
    renderInsp();
  });
  // the run takes the panel's switches: free build, stores kept full, and big stores
  function devFlags() {
    if (rep) return; // the tape holds the run's switches
    S.devMode(st, {
      free: $('devPanel').querySelector('[data-dev="free"]').checked,
      full: $('devPanel').querySelector('[data-dev="full"]').checked,
      big: $('devPanel').querySelector('[data-dev="big"]').checked,
    });
    if (st.dev.full) S.devFill(st);
  }
  $('devPanel').addEventListener('change', e => {
    if (!e.target.matches('input[type=checkbox]')) return;
    devFlags();
    hud(true);
    renderInsp();
  });
  addEventListener('keydown', e => {
    if (e.target.matches && e.target.matches('input, select, textarea')) {
      if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA') e.target.blur();
      return;
    }
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (started && e.key.length === 1) {
      devKeys = (devKeys + e.key.toLowerCase()).slice(-6);
      if (devKeys === 'uganda') {
        devKeys = '';
        devShow(!$('devPanel').classList.contains('show'));
      }
    }
    if (ARROWS.includes(dir(e)) && !document.querySelector('.veil.show')) {
      e.preventDefault();
      held.add(dir(e));
      return;
    }
    if (e.key === ' ') {
      e.preventDefault();
      if (started) {
        paused = !paused;
        snd(paused ? 'pause' : 'resume');
        syncCtl();
      }
    } else if (e.key === '/' && started && !document.querySelector('.veil.show')) {
      e.preventDefault();
      openSearch();
    } else if (e.key === 'Escape') {
      setOpen(false);
      if (jrnOpen()) jrnToggle(false);
      setTool(null);
      sel = null;
      renderInsp();
      for (const id of ['techVeil', 'boardVeil']) veil(id, false);
    } else if (e.key === '1' || e.key === '2' || e.key === '3') {
      speed = [1, 2, 4][+e.key - 1];
      syncCtl();
    } else if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && $('techVeil').classList.contains('show')) {
      $('techScroll').scrollBy({ left: (e.key === 'ArrowRight' ? 1 : -1) * (TT.w + TT.gapX), behavior: 'smooth' });
    } else if (e.key === 'r' || e.key === 'R') {
      if ($('techVeil').classList.contains('show')) veil('techVeil', false);
      else $('techBtn').click();
    } else if (e.key === 'c' || e.key === 'C') toggleColony();
    else if ((e.key === 'j' || e.key === 'J') && started && !document.querySelector('.veil.show')) jrnToggle();
    else if (e.key === '`') {
      $('scoreDebug').classList.toggle('show');
      scoreWindow(true);
    } else if (!e.ctrlKey && !e.metaKey && !e.altKey && !document.querySelector('.veil.show') && catKey(e.key.toLowerCase()))
      e.preventDefault();
  });

  // ---------- boarding and endings ----------
  let manifest = {};
  const used = () => Object.values(manifest).reduce((a, b) => a + b, 0);
  function fillSeats() {
    const have = S.roles(st);
    let left = Math.min(st.ship.seats, Math.floor(st.pop));
    manifest = {};
    for (const r of S.ROLES) manifest[r.id] = 0;
    while (left > 0) {
      let any = false;
      for (const r of S.ROLES)
        if (left > 0 && manifest[r.id] < have[r.id].n) {
          manifest[r.id]++;
          left--;
          any = true;
        }
      if (!any) break;
    }
  }
  function renderBoard() {
    const have = S.roles(st),
      pop = Math.floor(st.pop);
    for (const r of S.ROLES) manifest[r.id] = Math.min(manifest[r.id], have[r.id].n);
    const u = used();
    $('boardTitle').textContent = pop > st.ship.seats ? 'Not everyone can go' : 'Everyone can go';
    $('boardLead').innerHTML =
      `<b>${st.ship.seats} seats</b> and <b>${pop} colonists</b>. ${u} seat${u === 1 ? '' : 's'} taken. Whoever you bring is who you start the next world with, and veterans board first.`;
    $('boardRows').innerHTML = S.ROLES.filter(r => have[r.id].n > 0)
      .map(
        r =>
          `<span>${r.name}${have[r.id].vets ? ` <small class="good">${have[r.id].vets} veteran${have[r.id].vets > 1 ? 's' : ''}</small>` : ''}</span><span class="ctl"><button class="step" data-r="${r.id}" data-d="-1" aria-label="Fewer ${r.name}">−</button><span class="num">${manifest[r.id]} of ${have[r.id].n}</span><button class="step" data-r="${r.id}" data-d="1" aria-label="More ${r.name}">+</button></span>`,
      )
      .join('');
    $('launchBtn').textContent = `Launch with ${u}`;
  }
  $('shipList').onclick = ev => {
    const b = ev.target.closest('[data-c]');
    if (b && S.commission(st, b.dataset.c)) {
      snd('tick');
      drainEvents();
      hud(true);
    }
  };
  $('boardBtn').onclick = () => {
    paused = true;
    syncCtl();
    fillSeats();
    renderBoard();
    veil('boardVeil', true);
  };
  $('boardFill').onclick = () => {
    fillSeats();
    renderBoard();
  };
  $('boardClose').onclick = () => {
    veil('boardVeil', false);
    paused = false;
    syncCtl();
  };
  $('boardRows').onclick = ev => {
    const b = ev.target.closest('[data-r]');
    if (!b) return;
    const have = S.roles(st),
      id = b.dataset.r,
      d = +b.dataset.d;
    if (d > 0 && (used() >= st.ship.seats || manifest[id] >= have[id].n)) return;
    manifest[id] = Math.max(0, manifest[id] + d);
    renderBoard();
  };
  $('launchBtn').onclick = () => {
    const pad = st.pad;
    if (!S.launch(st, manifest)) return;
    S.eventsSeen(st);
    veil('boardVeil', false);
    setTool(null);
    sel = null;
    renderInsp();
    toggleColony(false);
    // Boarding holds the simulation. The outcome is now final, so let the
    // existing pause controls hold and resume the flight itself.
    paused = false;
    syncCtl();
    startLaunch(pad);
    snd('launch');
    logLine('Ignition.');
    save();
  };
  // The flight is visual only. Boarding has already committed the result.
  // Each pose follows elapsed flight time, including the individual exhaust
  // parcels. A pause, a slow frame or a quality change never adds an impulse.
  const liftAt = time => {
    const burn = Math.max(0, time - 0.8);
    return burn * burn * (0.95 + 0.65 * burn);
  };
  function startLaunch(pad) {
    launching = {
      t: 0,
      pad,
      v: pad && views.get(pad.id),
      reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
      target: new THREE.Vector3(),
      eye: new THREE.Vector3(),
      pose: new THREE.Matrix4(),
      tint: new THREE.Color(),
    };
    if (launching.v) ignite(launching);
  }
  function ignite(f) {
    const v = f.v;
    assembleRocket(v);
    // A completed vehicle can leave a damaged launch site under the rules.
    v.rocket.visible = true;
    v.born = 1;
    f.origin = v.g.position.clone();
    f.lift = v.rocket.position.y;
    // Find an open approach to the pad. Prefer a three-quarter view of
    // the nose and tower, avoiding a neighbouring cliff in the foreground.
    let best = Infinity;
    for (const theta of [-0.61, 0.61, -2.53, 2.53]) {
      let cost = theta < -2 || theta > 2 ? 0.2 : 0;
      const c = Math.cos(theta),
        s = Math.sin(theta);
      for (const t of st.list) {
        const x = t.x - f.origin.x,
          z = t.z - f.origin.z,
          d = x * s + z * c;
        if (d < 0.5 || d > 6 || Math.abs(x * c - z * s) > 1.35) continue;
        const height = topY(t) + (t.b ? 1.45 : t.terrain === 'peak' ? 1 : t.terrain === 'forest' ? 0.8 : 0);
        cost += Math.max(0, height - f.origin.y - 0.48 * d);
      }
      if (cost < best) {
        best = cost;
        f.theta = theta;
      }
    }
    // Feather the steam at grazing angles. A solid silhouette reads as
    // ejecta against the cliffs, especially when the game is paused.
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `
        varying vec4 vSteam;
        void main() {
          vec4 p = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
          vec3 n = normalMatrix * normal;
          float facing = max(0.0, dot(n, normalize(-p.xyz)));
          vSteam = vec4(instanceColor * (0.92 + 0.08 * n.y), facing);
          gl_Position = projectionMatrix * p;
        }`,
      fragmentShader: `
        varying vec4 vSteam;
        void main() {
          gl_FragColor = vec4(vSteam.rgb, 0.68 * smoothstep(0.1, 0.97, vSteam.a));
        }`,
    });
    const plume = (f.plume = new THREE.InstancedMesh(GEO.ball, material, 112));
    // r128 sizes the first colour allocation from count. Reserve all slots
    // before the cold first frame sets the live count to zero.
    plume.setColorAt(0, f.tint);
    plume.instanceColor.setUsage(THREE.DynamicDrawUsage);
    plume.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    plume.frustumCulled = false;
    plume.visible = false;
    plume.position.copy(f.origin);
    plume.position.y += f.lift;
    // Direct world batches are also released on an interrupted run by buildWorld.
    world.add(plume);
  }
  function launchExhaust(f) {
    const { t, plume, pose, tint } = f;
    let count = 0;
    for (let i = 0; i < plume.instanceMatrix.count; i++) {
      const born = 0.36 + i * 0.03,
        age = t - born;
      if (age < 0) break;
      const y = liftAt(born),
        ground = y < 0.6,
        life = ground ? 1.65 : 1.1;
      if (age >= life) continue;
      // Deflect the low jet outwards. Higher up its wake broadens and
      // lags behind the accelerating ship, drifting with the wind.
      const k = age / life,
        a = i * 2.39996,
        spread = Math.sin(i * 31.7),
        radius = (0.13 + (ground ? 0.49 : 0.64) * Math.sqrt(k)) * (1 - k ** 3) * (1 + 0.18 * spread),
        lateral = ground ? 0.16 + (1.05 + 0.26 * spread) * (1 - (1 - k) ** 3) : 0.04 + k * 0.32,
        h = ground ? 0.1 + 0.59 * k * k : y - 0.53 - Math.min(y - 0.64, 1.1 * age) + 0.26 * k * k;
      pose.makeScale(radius, radius * (ground ? 0.8 : 1.6), radius);
      pose.setPosition(lateral * Math.cos(a) + 0.35 * k * k, h, lateral * Math.sin(a));
      plume.setMatrixAt(count, pose);
      tint.setRGB(1, 0.56 + 0.44 * Math.min(1, k * 4), 0.2 + 0.8 * Math.min(1, k * 4));
      plume.setColorAt(count++, tint.multiplyScalar(0.97 + 0.05 * spread));
    }
    syncEffect(plume, count);
  }
  function flyRocket(f, live) {
    if (!f.v && f.pad && (f.v = views.get(f.pad.id))) ignite(f);
    if (!live) return;
    const t = (f.t += live),
      v = f.v;
    if (v) {
      const height = liftAt(t),
        throttle = THREE.MathUtils.smoothstep(t, 0.34, 0.78);
      v.umbilical.rotation.y = -Math.PI * 0.5 * THREE.MathUtils.smoothstep(t, 0.07, 0.57);
      v.rocket.position.y = f.lift + height;
      v.rflame.visible = throttle > 0;
      v.rflame.scale.set(0.7 + 0.3 * throttle, throttle * (1.35 + 0.12 * Math.sin(t * 42)), 0.7 + 0.3 * throttle);
      launchExhaust(f);
    }
    if (t < 4.6) return;
    if (v) {
      v.rocket.visible = v.rflame.visible = false;
      world.remove(f.plume);
      f.plume.dispose();
      f.plume.material.dispose();
      f.plume = null;
      shadowDirty = true;
    }
    f.done = true;
    showEnd();
  }
  function launchCamera(f) {
    const { t, target, origin, reduced } = f,
      open = THREE.MathUtils.smoothstep(t, 1.36, 4.35),
      back = reduced ? 0 : THREE.MathUtils.smoothstep(t, 3.48, 4.6),
      height = liftAt(t),
      yaw = f.theta + (reduced ? 0 : 0.37 * THREE.MathUtils.smoothstep(t, 0, 3.8)),
      dist = (reduced ? 12 : 7.1 + 32 * open) * Math.max(1, 0.82 / camera.aspect),
      pitch = 0.99 + (reduced ? 0 : 0.15 * Math.sin(t * 1.3));
    // Follow the vehicle until it outruns the camera. Blend back to the
    // player's own view without writing flight coordinates into cam or saves.
    target.copy(origin);
    target.y += 0.97 + (reduced ? 0.6 : height / (1 + height / 22));
    placeCam();
    const r = dist * Math.sin(pitch);
    f.eye.set(target.x + r * Math.sin(yaw), target.y + dist * Math.cos(pitch), target.z + r * Math.cos(yaw));
    camera.position.lerp(f.eye, 1 - back);
    camera.lookAt(target.lerp(cam.target, back));
  }
  function showEnd() {
    if (!st.over) return; // a dev restore can bring back a live run before the end card shows
    const o = st.over,
      s = st.stats,
      forests = st.list.filter(S.liveForest).length;
    const facts = [],
      known = `${Object.keys(st.tech).length} of ${Object.keys(TECH).length} projects`;
    if (o.win) {
      $('endCaps').textContent = 'Off-world';
      $('endTitle').textContent = `${o.saved} ${o.saved === 1 ? 'soul reaches' : 'souls reach'} orbit`;
      $('endLead').innerHTML =
        o.left > 0 ? `<b>${o.left} stayed behind</b> on the island, watching the ship go.` : 'No one was left on the island.';
      const crew = S.ROLES.filter(r => o.manifest[r.id])
        .map(r => `${o.manifest[r.id]} ${r.name.toLowerCase()}`)
        .join(', ');
      facts.push(['Next world starts with', crew || 'an empty ship'], ['Veterans aboard', o.vets], ['Knowledge carried', known]);
    } else {
      $('endCaps').textContent = 'The island is silent';
      $('endTitle').textContent = 'No one is left';
      $('endLead').innerHTML = st.pad ? 'The ship stands unfinished on the pad.' : 'The ship was never begun.';
    }
    S.noteScore(st, true);
    const rt = S.score(st);
    $('endScore').innerHTML = scoreGraph(st.hist, 620, 170) + scoreTable(rt);
    let best = [];
    try {
      best = JSON.parse((store && store.getItem(BEST_KEY)) || '[]');
    } catch (e) {
      best = [];
    }
    if (!notes.scored && !st.devRun) {
      notes.scored = true;
      best.push({ s: rt.score, m: fmtT(st.t), p: rt.people, w: !!o.win, map: S.MAPS[st.map].name });
      best.sort((a, b) => b.s - a.s);
      best = best.slice(0, 5);
      try {
        if (store) store.setItem(BEST_KEY, JSON.stringify(best));
      } catch (e) {
        /* scores are a convenience */
      }
    }
    if (best.length)
      facts.push([
        'Best runs here',
        best.map(x => `${num(x.s)} · ${x.w ? 'launched' : 'lost'}, ${x.p} people, ${x.m}, ${x.map}`).join('<br>'),
      ]);
    facts.push(
      ['Map', S.MAPS[st.map].name],
      ['Most people at once', s.peakPop || Math.floor(st.pop)],
      [
        'Warming',
        `${Math.round(st.warm)}${st.closed ? ', past the point of no return' : st.tipped ? ', past the tipping point' : ', below every threshold'}`,
      ],
      ['The sea stood at', `level ${st.sea.toFixed(1)} of 8`],
      ['Forest standing', `${forests} of ${s.startForests} tiles`],
      ['Used up for good', `${s.consumed} forests, herds and shoals`],
      ['Ground lost to pollution', `${s.lost || 0} tile${s.lost === 1 ? '' : 's'}`],
      [
        'Lives lost',
        `${rt.deaths}` +
          (rt.deaths
            ? ` (${[
                ['starved', s.starved],
                ['of exposure', s.exposed],
                ['of fever', s.sick],
                ['underground', s.buried],
                ['at sea', s.drowned],
              ]
                .filter(x => x[1])
                .map(x => `${x[1]} ${x[0]}`)
                .join(', ')})`
            : ''),
      ],
      ['Spills at sea', s.spills || 0],
    );
    $('endFacts').innerHTML = facts.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
    save();
    veil('endVeil', true);
  }
  // ---------- the score: a table, a graph over time, and a hidden window for checking it in play ----------
  const num = n => (n < 0 ? '−' : '') + Math.abs(Math.round(n)).toLocaleString('en-US');
  function scoreTable(rt) {
    const row = p =>
      `<tr><td>${p.label}</td><td class="dim">${p.detail}</td><td class="num ${p.pts < 0 ? 'bad' : p.pts > 0 ? 'good' : 'dim'}">${p.pts > 0 ? '+' : ''}${num(p.pts)}</td></tr>`;
    const made = rt.parts.filter(p => p.group === 'made').sort((a, b) => b.pts - a.pts),
      rest = rt.parts.filter(p => p.group !== 'made');
    return `<table class="score"><tbody>${made.length ? `<tr class="head"><td colspan="2">Made and stored</td><td class="num good">+${num(rt.made)}</td></tr>` : ''}${made.map(row).join('')}<tr class="head"><td colspan="3">The colony and the world</td></tr>${rest.map(row).join('')}<tr class="total"><td>Score</td><td></td><td class="num">${num(rt.score)}</td></tr></tbody></table>`;
  }
  // the score over the whole game: where it ramped, where it spiked, where it fell
  function scoreGraph(hist, W, H) {
    if (!hist || hist.length < 2) return '';
    const L = 8,
      R = 8,
      T = 16,
      B = 20,
      t1 = hist[hist.length - 1][0] || 1,
      lo = Math.min(0, ...hist.map(h => h[1])),
      hi = Math.max(1, ...hist.map(h => h[1]));
    const x = t => L + ((W - L - R) * t) / t1,
      y = s => T + (H - T - B) * (1 - (s - lo) / (hi - lo)),
      pts = hist.map(h => `${x(h[0]).toFixed(1)},${y(h[1]).toFixed(1)}`);
    const peak = hist.reduce((a, h) => (h[1] > a[1] ? h : a), hist[0]),
      end = hist[hist.length - 1],
      ticks = [0.25, 0.5, 0.75, 1].map(f => f * t1);
    return (
      `<svg class="graph" viewBox="0 0 ${W} ${H}" role="img" aria-label="Score over time"><path class="area" d="M${x(0)},${y(lo < 0 ? 0 : lo)} L${pts.join(' L')} L${x(t1)},${y(lo < 0 ? 0 : lo)} Z"/>` +
      (lo < 0 ? `<line class="zero" x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}"/>` : '') +
      ticks
        .map(
          t =>
            `<line class="tick" x1="${x(t)}" x2="${x(t)}" y1="${H - B}" y2="${H - B + 4}"/><text class="lbl" x="${x(t)}" y="${H - 5}" text-anchor="${t === t1 ? 'end' : 'middle'}">${fmtT(t)}</text>`,
        )
        .join('') +
      `<polyline class="line" points="${pts.join(' ')}"/><circle class="peak" cx="${x(peak[0])}" cy="${y(peak[1])}" r="3.5"/><text class="lbl hi" x="${Math.min(W - R - 4, Math.max(L + 4, x(peak[0])))}" y="${Math.max(11, y(peak[1]) - 7)}" text-anchor="${x(peak[0]) > W * 0.8 ? 'end' : x(peak[0]) < W * 0.2 ? 'start' : 'middle'}">peak ${num(peak[1])} at ${fmtT(peak[0])}</text>` +
      (end !== peak ? `<circle class="end" cx="${x(end[0])}" cy="${y(end[1])}" r="3"/>` : '') +
      `</svg>`
    );
  }
  // Hidden: the backquote key (`) opens a small window with the live score, for checking it without ending the game.
  let scoreAt = 0;
  function scoreWindow(force) {
    const el = $('scoreDebug');
    if (!el.classList.contains('show')) return;
    if (!force && performance.now() - scoreAt < 1000) return;
    scoreAt = performance.now();
    const hist = (st.hist || []).concat([[Math.round(st.t), S.score(st).score]]);
    el.innerHTML = `<div class="caps">Score, live <span class="faint">\u0060 closes</span></div>${scoreGraph(hist, 380, 120)}${scoreTable(S.score(st))}`;
  }
  $('againNew').onclick = () => openMaps();
  $('againSame').onclick = () => {
    newGame(seed);
    paused = false;
    syncCtl();
  };

  // ---------- pointer ----------
  const ray = new THREE.Raycaster(),
    ndc = new THREE.Vector2();
  let down = null;
  function pick(ev) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((ev.clientX - r.left) / r.width) * 2 - 1, (-(ev.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    // On deep water a ray through the deck can meet the bed a full hex
    // behind it. Only solid, visible parts can intercept it. Still test for
    // a nearer cliff, and leave gaps and transparent plumes click-through.
    const hits = [];
    let deck = null;
    function solid(m) {
      if (!m.isMesh || m.material.transparent) return;
      m.raycast(ray, hits);
    }
    for (const t of st.list) {
      if (!t.platform) continue;
      const v = t.b && views.get(t.b.id);
      const root = v?.g || t.v.deck;
      if (!root) continue;
      root.traverseVisible(solid);
      for (const hit of hits) {
        if (hit.distance >= ray.far) continue;
        ray.far = hit.distance;
        deck = t;
      }
      hits.length = 0;
    }
    const i = ground ? ground.pick(ray) : -1;
    ray.far = Infinity;
    return i < 0 ? deck : st.list[i];
  }
  const pipsList = (type, t) => {
    const e = S.effect(st, type, t, 1);
    return e.pips.length
      ? `<ul class="pips" style="margin:2px 0 0">${e.pips.map(p => `<li class="${p.sum ? 'sum' : p.cluster ? 'clu' : p.hint ? 'hint' : p.good ? 'good' : 'bad'}">${p.text}</li>`).join('')}</ul>`
      : '';
  };
  // What a site would make here, as a sum you can read: its plain figure, times each thing that multiplies it, each in the
  // colour of the lines drawn on the map for it. Then the cluster it would join or how far it is from one.
  function tipChips(type, e) {
    const x = Object.assign({ neighbours: 1, hub: 1, cluster: 1, commute: 1 }, e.x),
      all = x.neighbours * x.hub * x.cluster,
      y = yieldText(type, e.val),
      plain = y && all > 0 && !e.unplugged ? yieldText(type, e.val / all) : '',
      f = v => +v.toFixed(2),
      parts = [];
    if (Math.abs(x.neighbours - 1) > 0.004)
      parts.push(`<span class="fq n" title="What stands beside it, added up">×${f(x.neighbours)}<small>beside it</small></span>`);
    if (Math.abs(x.hub - 1) > 0.004) parts.push(`<span class="fq h" title="A storehouse in reach">×${f(x.hub)}<small>store</small></span>`);
    if (Math.abs(x.cluster - 1) > 0.004) parts.push(`<span class="fq c" title="Its cluster">×${f(x.cluster)}<small>cluster</small></span>`);
    const club = S.FAM_OF[type] && hover ? S.clusterAt(st, hover, type) : null,
      F = club ? S.FAMILIES[club.fam] : null,
      col = club ? '#' + FAMCOL[club.fam].toString(16).padStart(6, '0') : '',
      next = club && club.tier < 2 ? S.CLUSTER_AT[club.tier] : 0;
    const c = [];
    if (e.unplugged) c.push('<span class="chip bad">ϟ no power here</span>');
    return (
      (plain && parts.length
        ? `<div class="eq"><span class="fq p">${plain}<small>alone</small></span>${parts.join('')}<span class="fq t">= ${y}</span></div>`
        : '') +
      (club
        ? `<div class="cl" style="--c:${col}">${club.tier ? '◆' : '◇'} ${club.tier ? `<b>${club.name}</b> ×${S.CLUSTER_X[club.tier - 1]} · ${club.size} together` : `${club.size} of ${S.CLUSTER_AT[0]} for ${/^[AEIOU]/.test(F.tiers[0].name) ? 'an' : 'a'} <b>${F.tiers[0].name}</b> (×${S.CLUSTER_X[0]})`}${club.tier && next ? `<small> · ${next - club.size} more for ×${S.CLUSTER_X[club.tier]}</small>` : ''}</div>`
        : '') +
      (c.length ? `<div class="chips">${c.join('')}</div>` : '') +
      (e.pips.length ? '<small class="faint">Hold Shift for the full breakdown</small>' : '')
    );
  }
  // The rest of what a place means, in plain lines under the sum: who would work there, what it does to the sites around it,
  // what it would foul, and whether it is one of the places that make the most for the tool in hand.
  function tipContext(type, t) {
    if (type === 'habitat') {
      const c = S.homeComfort(st, t, null, 1);
      return homeHtml(c.band, c.why) + tipContextRest(type, t);
    }
    return tipContextRest(type, t);
  }
  function tipContextRest(type, t) {
    const out = [],
      cm = S.commute(st, type, t, 1),
      d = ovCache.find(x => x.t === t);
    if (cm.crew) {
      const housed = Math.min(cm.crew, Math.floor(cm.rooms)),
        pct = Math.round(S.WALK.bonus * cm.share);
      out.push(
        `<div class="cx ${housed ? 'good' : 'dim'}"><b>Crew</b> ${housed} of ${cm.crew} can live within reach${
          pct ? `: +${pct}%` : ''
        }${housed < cm.crew ? `. Homes nearby would add ${S.WALK.bonus - pct}%` : ''}</div>`,
      );
    }
    // What the colony would make: the site's own output, each site it changes and how it reaches it, and what it takes away.
    const g = S.siteGain(st, type, t, 1),
      word = u => (u === 'rooms' ? 'rooms' : u === 'power' ? 'power' : `${S.RES[u] ? S.RES[u].name.toLowerCase() : u} a minute`),
      VIA = {
        beside: '',
        storehouse: ' through a storehouse',
        cluster: ' in its cluster',
        reach: type === 'habitat' ? ' its people can walk to' : ' in reach',
      },
      say = r =>
        `${S.nameOf(st.list[r.i].b)}${VIA[r.via]} <span class="${r.n > 0 ? 'good' : 'bad'}">${amount(r.n)} ${word(r.unit).replace(' a minute', '')}</span>`,
      line = (head, list, tail) =>
        list.length &&
        out.push(
          `<div class="cx"><b>${head}</b> ${list
            .sort((a, b) => Math.abs(b.n) - Math.abs(a.n))
            .slice(0, 4)
            .map(say)
            .join(' · ')}${list.length > 4 ? ` · and ${list.length - 4} more` : ''}${tail || ''}</div>`,
        );
    if (g.own.unit && g.own.n > 0.04) out.push(`<div class="cx good"><b>Makes</b> ${amount(g.own.n).slice(1)} ${word(g.own.unit)}</div>`);
    // a site may gain from the new one and lose the forest under it at once: the two are said apart
    const adds = g.rows.map(r => ({ ...r, n: Math.max(0, r.n - r.lost) })).filter(r => r.n > 0.04),
      takes = g.rows.map(r => ({ ...r, n: Math.min(0, r.n - r.lost) + r.lost })).filter(r => r.n < -0.04);
    line(type === 'habitat' ? 'Staffs' : 'Adds', adds);
    // the figure a home is ranked on besides its rooms, which its tile does not show
    if (type === 'habitat' && g.goods > 0.04)
      out.push(`<div class="cx good"><b>Its people</b> add ${amount(g.goods).slice(1)} goods a minute to the sites they can walk to</div>`);
    line('Takes', takes, takes.some(r => r.fells) ? '. Building here fells this forest' : '');
    if (g.unit && (g.rows.length || !g.own.unit) && Math.abs(g.net) > 0.04)
      out.push(
        `<div class="cx"><b>In all</b> <span class="${g.net > 0 ? 'good' : 'bad'}">${amount(g.net)} ${word(g.unit)}</span> for the colony</div>`,
      );
    const plume = S.plumeOf(st, type, t, 1).filter(o => o.c >= FOUL_TINT.least && o.t !== t);
    if (plume.length) {
      const hit = [
          ...new Set(
            plume
              .filter(o => o.t.b && (o.t.b.type === 'habitat' || (DEFS[o.t.b.type].out || {}).food))
              .map(o => DEFS[o.t.b.type].name.toLowerCase()),
          ),
        ],
        water = plume.some(o => o.t.river)
          ? 'a river carries it downstream'
          : plume.some(o => o.t.terrain === 'sea' || o.t.flooded)
            ? 'it reaches the sea'
            : '';
      out.push(
        `<div class="cx bad"><b>Pollutes</b> ${plume.length} tile${plume.length > 1 ? 's' : ''} around it${
          hit.length ? `, under your ${hit.slice(0, 3).join(', ')}` : ''
        }${water ? `; ${water}` : ''}</div>`,
      );
    }
    if (g.rows.length || g.ef.links.length)
      out.push('<div class="cx key"><i class="good">━</i> helps <i class="bad">━</i> hurts: the links drawn on the map</div>');
    if (d && d.rank === 'best' && d.ok) out.push(`<div class="cx star">One of the ${BEST_PLACES} places this makes the most</div>`);
    out.push('<div class="cx dim scope">Output only, with a full crew and power. Not pollution, and not what comes later.</div>');
    return out.join('');
  }
  let tipEv = null;
  for (const k of ['keydown', 'keyup'])
    addEventListener(k, e => {
      if (e.key === 'Shift' && tipEv && tool && hover)
        showTip({ clientX: tipEv.clientX, clientY: tipEv.clientY, shiftKey: k === 'keydown' });
    });
  function showTip(ev) {
    tipEv = ev;
    const tip = $('tip');
    const cz = !tool && hover && hover.b && started ? causesOf(hover.b) : [],
      trouble = cz.length > 0;
    if (!hover || (!tool && !trouble)) {
      tip.style.display = 'none';
      return;
    }
    let h;
    if (trouble)
      h =
        `<b>${S.nameOf(hover.b)}</b>` +
        cz
          .map(
            c => `<div class="cz ${c.stop ? 'bad' : 'warn'}">${c.ico || ''}<span><b>${c.text}</b><br><small>${c.fix}</small></span></div>`,
          )
          .join('');
    else if (LW[tool]) {
      const ok = S.canWork(st, tool, hover);
      h =
        `<b>${LW[tool].name}</b> ${costHtml(S.workCost(st, tool, hover))}<br>` +
        (ok.ok
          ? `<small class="dim">${
              tool === 'fill' && hover.terrain === 'sea'
                ? 'Raises the sea bed here from deep water to shallows. Reeds will take here then.'
                : tool === 'unriver'
                  ? (() => {
                      const plan = S.fillPlan(st, hover),
                        dry = plan.dry.length - 1,
                        gone = new Set(plan.dry.map(d => d.i)),
                        // the sites that stand on the water going, or count it as theirs
                        hit = st.bld.filter(
                          b => gone.has(b.tile.i) || S.effect(st, b.type, b.tile, b.level).links.some(l => l.good && gone.has(l.i)),
                        ),
                        names = [...new Set(hit.map(b => DEFS[b.type].name.toLowerCase()))];
                      return (
                        (plan.ponds.length ? 'The stretch above it becomes a pond. ' : '') +
                        (dry
                          ? `<span class="bad">${dry} stretch${dry > 1 ? 'es' : ''} below run${dry > 1 ? '' : 's'} dry.</span> `
                          : 'Nothing below it runs dry. ') +
                        (hit.length
                          ? `<span class="bad">${hit.length} site${hit.length > 1 ? 's lose' : ' loses'} this water: ${names.join(', ')}.</span>`
                          : 'No site depends on this water.')
                      );
                    })()
                  : LW[tool].blurb
            }</small>`
          : `<span class="bad">${ok.why}</span>`);
    } else if (hover.b && hover.b.type === S.siteFor(tool, hover)) {
      const ok = S.canUpgrade(st, hover);
      h = ok.ok
        ? `<b>${DEFS[tool].name}: upgrade to level ${hover.b.level + 1}</b><br>${costHtml(S.upgradeCost(st, hover.b))}`
        : `<span class="bad">${ok.why}</span>`;
    } else {
      const ok = S.canPlace(st, tool, hover),
        e = S.effect(st, tool, hover, 1),
        site = S.siteFor(tool, hover), // the mine tool on a coal seam lays a coal mine
        y = yieldText(site, e.val);
      h =
        ok.ok || /^Need (\d|room)/.test(ok.why || '')
          ? `<b>${DEFS[site].name}</b>${y ? ` <span class="num good">${y}</span> <small class="dim">${yieldUnit(site)}</small>` : ''}${
              ev.shiftKey ? pipsList(site, hover) : tipChips(site, e) + tipContext(site, hover)
            }${ok.ok ? '' : `<span class="bad">${ok.why}</span>`}`
          : `<span class="bad">${ok.why}</span>`;
    }
    tip.innerHTML = h;
    tip.style.display = 'block';
    const box = tip.getBoundingClientRect(),
      x = Math.min(innerWidth - box.width - 8, ev.clientX + 18);
    tip.style.left = x / UI + 'px';
    tip.style.top = Math.max(8, ev.clientY - box.height - 14) / UI + 'px';
  }
  // Slide the view across the map: fwd is away from you on screen, side is to the right. The keys and a left- or
  // middle-button drag both use it.
  function slide(fwd, side) {
    camGo = null; // the player has the camera
    const sn = Math.sin(cam.theta),
      cs = Math.cos(cam.theta);
    let x = cam.target.x + (-sn * fwd + cs * side),
      z = cam.target.z + (-cs * fwd - sn * side);
    const lim = 12 * WIDE,
      r = Math.hypot(x, z);
    if (r > lim) {
      x *= lim / r;
      z *= lim / r;
    }
    cam.target.x = x;
    cam.target.z = z;
  }
  $('cancelTool').onclick = () => setTool(null); // a finger has no right button to put a tool down with
  // Two fingers on the map: pinching them zooms, and dragging them together pulls the ground. One finger turns the island,
  // as the left button does.
  const fingers = new Map();
  let pinch = null,
    armed = null; // the tile a finger has tapped once with a tool in hand: its card is up, and a second tap builds
  const ZOOM = { near: 18, far: 92 };
  const twoFingers = () => {
    const [a, b] = [...fingers.values()];
    return { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  };
  const liftFinger = ev => {
    if (!fingers.delete(ev.pointerId)) return;
    if (pinch) down = null; // the finger left behind does not go on to turn the island or tap a tile
    pinch = null;
  };
  canvas.addEventListener('mousedown', ev => {
    if (ev.button === 1) ev.preventDefault(); // no browser auto-scroll: the middle button drags the map
  });
  canvas.addEventListener('pointerdown', ev => {
    if (ev.pointerType === 'touch') {
      fingers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (fingers.size === 2) {
        pinch = twoFingers();
        if (down) down.moved = true;
        $('tip').style.display = 'none';
        return;
      }
    }
    down = {
      x: ev.clientX,
      y: ev.clientY,
      moved: false,
      btn: ev.button,
      finger: ev.pointerType === 'touch',
      lx: ev.clientX,
      ly: ev.clientY,
    };
    try {
      canvas.setPointerCapture(ev.pointerId);
    } catch (e) {
      /* not capturable */
    }
  });
  canvas.addEventListener('pointermove', ev => {
    if (fingers.has(ev.pointerId)) {
      const f = fingers.get(ev.pointerId);
      f.x = ev.clientX;
      f.y = ev.clientY;
      if (pinch && fingers.size === 2) {
        const now = twoFingers(),
          k = (cam.dist * 1.1) / innerHeight;
        if (now.d > 1 && pinch.d > 1) cam.dist = Math.max(ZOOM.near, Math.min(ZOOM.far, (cam.dist * pinch.d) / now.d));
        slide((now.y - pinch.y) * k, -(now.x - pinch.x) * k);
        pinch = now;
        return;
      }
    }
    if (down) {
      // how far it moved since the last event, worked out here: not every browser reports movement for a finger
      const mx = ev.clientX - down.lx,
        my = ev.clientY - down.ly;
      down.lx = ev.clientX;
      down.ly = ev.clientY;
      const dx = ev.clientX - down.x,
        dy = ev.clientY - down.y;
      if (!down.moved && Math.hypot(dx, dy) > 6) down.moved = true;
      if (down.btn === 1 || (down.btn === 0 && down.moved && !down.finger)) {
        // left or middle button: take hold of the ground and pull it. The right button turns the island, and so does one
        // finger, which has two fingers for pulling.
        const k = (cam.dist * 1.1) / innerHeight;
        down.moved = true;
        slide(my * k, -mx * k);
        $('tip').style.display = 'none';
        return;
      }
      if (down.moved) {
        cam.theta -= mx * 0.006;
        cam.phi = Math.max(0.35, Math.min(1.35, cam.phi - my * 0.005));
        $('tip').style.display = 'none';
        return;
      }
    }
    hover = pick(ev);
    showTip(ev);
    showLinks(tool ? hover : null);
  });
  canvas.addEventListener('pointerup', ev => {
    liftFinger(ev);
    const d = down;
    down = null;
    if (!d || d.moved || d.btn === 1 || launching || st.over) return; // the middle button only ever moves the view
    if (d.btn === 2) {
      setTool(null);
      return;
    }
    const t = pick(ev);
    Tape.note(t ? `tile ${t.i}${tool ? ' with ' + tool : ''}` : 'off the island');
    if (!t) {
      armed = null; // a tap off the island lets the waiting tile go
      $('tip').style.display = 'none';
      sel = null;
      renderInsp();
      return;
    }
    if (nudging) {
      if (S.nudgeStar(st, t)) {
        endNudge();
        drainEvents();
        sel = t;
        renderInsp();
        hud(true);
      } else snd('nope');
      return;
    }
    if (giving) {
      if (S.giveRenown(st, t)) {
        drainEvents();
        giveAt = 0;
        if (!(st.marks > 0)) setTool(null);
        hud(true);
      } else snd('nope');
      return;
    }
    if (tool) {
      // A finger has no hover, so its first tap on a tile is the hover: it shows the card the pointer would, and only a
      // second tap on the same tile, with that card still up, builds. Decided in #73; the mouse is unchanged. It goes by
      // the finger, not the device, so a touch screen on a laptop or a Steam Deck works the same way.
      if (d.finger && (armed !== t || $('tip').style.display === 'none')) {
        armed = t;
        hover = t;
        showTip(ev);
        showLinks(t);
        if ($('tip').style.display === 'none') armed = null; // nothing to show (no tile under it, say): nothing waits
        return;
      }
      armed = null;
      const up = t.b && t.b.type === S.siteFor(tool, t);
      const done = LW[tool] ? S.work(st, tool, t) : act(t, () => (up ? S.upgrade(st, t) : S.place(st, tool, t)), up);
      if (done) {
        drainEvents();
        lastHoverKey = '';
        hud(true);
        showTip(ev);
        showLinks(t);
        if (tool === 'pad') setTool(null);
      } else if (t.b && t.b.type !== tool) {
        setTool(null);
        sel = t;
        renderInsp();
      }
      return;
    }
    sel = sel === t ? null : t;
    renderInsp();
  });
  canvas.addEventListener('pointerleave', ev => {
    if (ev.pointerType === 'touch') return; // a lifted finger leaves too, and the card it opened has to stay up for the second tap
    hover = null;
    $('tip').style.display = 'none';
    clearLinks();
  });
  canvas.addEventListener('pointercancel', ev => {
    liftFinger(ev);
    down = null;
  });
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener(
    'wheel',
    e => {
      e.preventDefault();
      cam.dist = Math.max(ZOOM.near, Math.min(ZOOM.far, cam.dist * (1 + Math.sign(e.deltaY) * 0.08)));
    },
    { passive: false },
  );

  // ---------- frame ----------
  // What is wrong with a site that is not working: [mark, in words, how bad]. Power has its own badge.
  const BADGE = {
    unplugged: ['ϟ', 'No power beside it', 'bad'],
    nopower: ['½ϟ', 'Short of power', 'bad'],
    spent: ['deposit used up', 'Deposit used up', 'bad'],
    idle: ['no crew', 'No crew', 'bad'],
    storm: ['out of action', 'Out of action', 'bad'],
    awash: ['awash', 'Awash', 'bad'],
    wreck: ['damaged', 'Damaged', 'bad'],
    nofuel: ['needs', 'Out of fuel', 'bad'],
    nowater: ['no water', 'No water: running hot', 'bad'],
    noinput: ['needs', 'Short of inputs', 'bad'],
    nothing: ['nothing in reach', 'Nothing left in reach', 'bad'],
    still: ['standing still', 'Standing still', 'warn'],
    full: ['store full', 'The store is full: the crew is idle', 'warn'],
  };
  const BURNS = { reactor: 'uranium', fusion: 'helium' };
  // Remnants (#134): what the people before you left. What each is called, and what it is for.
  const FIND = {
    ruin: [
      'A ruin',
      'Old foundations on good ground. A home built here starts as a block, with room for ten. Anything else buries them. Something may be buried within two tiles.',
    ],
    wreck: [
      'A wreck',
      'A fishing dock or boat within two tiles can salvage it for timber and steel, which fouls the water, or leave it to the sea to become a reef.',
    ],
    cache: ['A buried cache', 'It holds a mark of renown to give.'],
  };
  // what a mark of renown would give a site, in a line: its own gain, and how many sites it lifts as a neighbour
  const unitWord = u => (u === 'rooms' ? 'rooms' : u === 'power' ? 'power' : u ? `${RES[u].name.toLowerCase()} a minute` : '');
  const renownWords = g =>
    (g.unit && Math.abs(g.own.n) > 0.04 ? `${amount(g.own.n)} ${unitWord(g.unit)}` : 'a quarter more') +
    (g.rows.length ? `, and lifts ${g.rows.length} site${g.rows.length > 1 ? 's' : ''} beside it` : '');
  // Who a booster is lifting now, for its card: how many beside it, and how many only through a store or a station.
  const served = new WeakMap(); // b -> { at, sig, text }: worked out when the colony changes, and at most every few seconds
  const serves = b => {
    const sig = st.bld.length + '|' + st.bld.reduce((a, x) => a + x.level + (x.status === 'ok' ? 0 : 7), 0),
      now = performance.now(),
      had = served.get(b);
    if (had && had.sig === sig && now - had.at < 4000) return had.text;
    PERF.serveds = (PERF.serveds || 0) + 1;
    const n = S.servedBy(st, b),
      text = n.all
        ? ` Serving ${n.all} site${n.all > 1 ? 's' : ''} now${n.through ? (n.beside ? `: ${n.beside} beside it and ${n.through} through a store or station` : ', all through a store or station') : ''}.`
        : ' Nothing in its reach to serve yet.';
    served.set(b, { at: now, sig, text });
    return text;
  };
  // How a home is to live in, said the same way on its card, over it on the map, and before it is built.
  const BAND = {
    good: ['A good home', 'People move in as they come.'],
    poor: ['A poor home', 'People move in half as fast.'],
    bad: ['A bad home', 'People move in a quarter as fast, and only until it is half full.'],
  };
  const homeHtml = (band, why, b) =>
    `<div class="home ${band}"><div class="hb"><b>${BAND[band][0]}</b><small>${BAND[band][1]}</small></div>${
      why.length
        ? `<div class="chips">${why
            .slice()
            .sort((x, y) => x.v - y.v)
            .map(w => `<span class="chip ${w.v > 0 ? 'good' : 'bad'}">${w.v > 0 ? '+' : '−'} ${esc(w.text)}</span>`)
            .join('')}</div>`
        : ''
    }${b && band === 'bad' && (b.res || 0) > S.homeRoom(b) ? '<small class="dim">Those who live here already are staying.</small>' : ''}</div>`;
  // what to do about the worst thing at a home's door
  const homeFix = why => {
    const w = why.slice().sort((x, y) => x.v - y.v)[0],
      t = w ? w.text : '';
    return /dark/.test(t)
      ? 'Put a power source or a substation beside it.'
      : /polluted/.test(t)
        ? 'Move what fouls the ground, or plant forest to clean it.'
        : /industry/.test(t)
          ? `Move the industry away, or research ${S.TECH.medicine.name}.`
          : /bare/.test(t)
            ? 'Bare ground is no place to live. Restore it, or build elsewhere.'
            : 'A pub, forest or fresh water beside it would help.';
  };
  // A site with work to do and nobody doing it.
  const noCrew = b =>
    DEFS[b.type].jobs && !(b.workers > 0) && !(b.machines > 0) && b.status !== 'full' && b.status !== 'spent' && b.status !== 'nothing';
  // With this many sites short of a crew, the trouble is the colony's, not each site's: one alert says so, and the sites
  // stop wearing a badge each, which covered the island in red (#106). Their cards still say it.
  const CREW_FOLD = 5;
  let crewless = { at: -1, n: 0 };
  const crewlessN = () => {
    if (crewless.at !== st.t) crewless = { at: st.t, n: st.bld.filter(noCrew).length };
    return crewless.n;
  };
  // Everything that is wrong with a site, worst first: [{ ico, text, fix, stop }]. stop: it makes nothing; otherwise it makes less.
  // folded: said by the colony's alert instead of a badge over the site.
  function causesOf(b, islandBadge = false) {
    const d = DEFS[b.type],
      out = [],
      s0 = b.status,
      need = S.powerNeed(b.type, b.level, st);
    // On the island the water itself explains the outage. Keep looking for
    // independent problems, while the hover explanation still leads with it.
    if (s0 === 'storm' || (s0 === 'awash' && !islandBadge) || s0 === 'wreck')
      return [
        {
          word: BADGE[s0][0],
          text: BADGE[s0][1],
          fix:
            s0 === 'wreck'
              ? `It is damaged. It keeps its level: rebuild it for ${S.costText(S.rebuildCost(b))}, half of what it cost.`
              : s0 === 'awash'
                ? 'The sea is over it. Raise the ground, wall it, or move.'
                : 'It comes back when the weather passes.',
          stop: true,
        },
      ];
    if (s0 === 'spent' || s0 === 'nothing')
      out.push({
        word: BADGE[s0][0],
        text: BADGE[s0][1],
        fix: s0 === 'spent' ? 'Remove it and dig elsewhere.' : 'Move it, or replant.',
        stop: true,
      });
    const dark = s0 === 'unplugged' || (need > 0 && !S.has(st, 'grid') && !(d.hand && b.level < 2) && !S.sourcesFor(st, b).length);
    if (dark || s0 === 'nopower')
      out.push({
        k: 'power',
        ico: rico('power', '#fff'),
        text: dark ? `No power: it needs ${need}` : `Short of power: ${Math.floor(b.pgot || 0)} of ${need}`,
        fix: dark ? 'Put a power source or a substation beside it.' : 'The sources in reach are spent: add power.',
        stop: dark && !d.hand,
      });
    // A suspended site releases its workers even with crew to spare.
    if (noCrew(b) && (s0 !== 'awash' || b.cap === 0 || st.pop < 1))
      out.push({
        ico: rico('people', '#fff'),
        text: 'No crew',
        folded: crewlessN() >= CREW_FOLD,
        fix:
          b.cap === 0
            ? 'Its crew is set to none. Change that in Colony.'
            : st.pop < 1
              ? 'Nobody lives here yet. Build a habitat.'
              : 'Everyone is busy. Build homes, or raise its priority in Colony.',
        stop: true,
      });
    const short = Object.keys(d.inp || {}).filter(r => S.spare(st, r) < 1), // what is kept back is not there for it to use
      kept = short.filter(r => st.res[r] >= 1);
    if (short.length)
      out.push({
        ico: short.map(r => rico(r, '#fff')).join(''),
        text: `Out of ${short.map(r => RES[r].name.toLowerCase()).join(' and ')}${kept.length ? ` beyond the ${kept.map(r => st.keep[r]).join(' and ')} kept back` : ''}`,
        fix: kept.length
          ? 'It starts again when there is more than you keep back. Change that in Colony.'
          : 'It starts again when there is some in the stores.',
        stop: true,
      });
    if (s0 === 'nofuel') {
      const r = BURNS[b.type] || 'fuel';
      out.push({ ico: rico(r, '#fff'), text: `Out of ${RES[r].name.toLowerCase()}`, fix: 'It burns it to run.', stop: true });
    }
    if (b.type === 'habitat' && b.band && b.band !== 'good' && !out.some(c => c.k === 'power')) {
      const w = (b.why || []).slice().sort((x, y) => x.v - y.v)[0];
      out.push({
        word: b.band === 'bad' ? 'bad home' : 'poor home',
        text: `${BAND[b.band][0]}${w ? `: ${w.text}` : ''}`,
        fix: `${BAND[b.band][1]} ${homeFix(b.why || [])}`,
        stop: b.band === 'bad',
      });
    } else if (b.type === 'habitat' && out.some(c => c.k === 'power')) {
      const c = out.find(c => c.k === 'power');
      c.text = 'No power: the tower is dark';
      c.fix = `A bad home until it has power. ${BAND.bad[1]} It needs 1: put a power source or a substation beside it.`;
    }
    for (const k of ['nowater', 'still'])
      // a full store is ordinary: the stock in the top bar says so, and nothing else does
      if (s0 === k) out.push({ word: BADGE[k][0], text: BADGE[k][1], fix: describe(b), stop: k === 'nowater' });
    return out.sort((x, y) => (y.stop ? 1 : 0) - (x.stop ? 1 : 0));
  }
  const badgeHtml = cz => cz.map(c => c.ico || '').join('') + (cz.find(c => c.word) ? `<span>${cz.find(c => c.word).word}</span>` : '');
  // Move a tile's tint toward the colour the plain ground would have turned, measured against the colour of its kind.
  function tintToward(T, base, c, k) {
    T.r += (Math.min(2.4, c.r / base.r) - T.r) * k;
    T.g += (Math.min(2.4, c.g / base.g) - T.g) * k;
    T.b += (Math.min(2.4, c.b / base.b) - T.b) * k;
  }
  const GLOW = new THREE.Color(),
    kindCols = {},
    kindCol = k => kindCols[k] || (kindCols[k] = new THREE.Color(Ground.top(k)));
  const WET = new THREE.Color(0x2a4652),
    FOUL = new THREE.Color(0x4a4038),
    WHITE = new THREE.Color(0xffffff),
    SCORCH = new THREE.Color(0xb8763a),
    TIRED = new THREE.Color(0xcdbb8c),
    proj = new THREE.Vector3();
  // The canvas's size on the page. Asking the page for it forces a layout if anything has been written since, and it is
  // asked for once per label per frame: so it is read once a frame and kept.
  let viewW = 0,
    viewH = 0;
  const W2 = () => viewW || (viewW = canvas.clientWidth),
    H2 = () => viewH || (viewH = canvas.clientHeight);
  // put an element somewhere on the page, and touch the page only if it has moved
  const move = (el, tf) => {
    if (el._tf !== tf) el.style.transform = el._tf = tf;
  };
  function placeInsp() {
    const el = $('insp');
    if (!sel || el.hidden) return;
    proj.set(sel.x, topY(sel) + 0.4, sel.z).project(camera);
    const w = W2() / UI,
      h = H2() / UI,
      x = ((proj.x + 1) / 2) * w,
      y = ((1 - proj.y) / 2) * h,
      bw = el.offsetWidth,
      bh = el.offsetHeight,
      gap = 46;
    const room = w - (drawer ? 396 : 12);
    let left = x + gap + bw <= room ? x + gap : x - gap - bw;
    left = Math.max(12, Math.min(room - bw, left));
    const top = Math.max(100, Math.min(h - bh - 12, y - bh / 2));
    el.style.left = Math.round(left) + 'px';
    el.style.top = Math.round(top) + 'px';
    el.classList.toggle('lft', left < x);
  }
  // Put a marker over a tile. If the tile is off the screen the marker waits at the edge nearest it and points the way.
  // `clear`: keep an edge mark inside the open part of the view, clear of the top bar, the left column and the tray
  function placeAt(el, t, lift, clear) {
    proj.set(t.x, Math.max(topY(t), t.flooded ? st.sea * H : -9) + lift, t.z).project(camera);
    // the open part of the view, as shares of the half-width and half-height: all of it for an ordinary mark; for a
    // pointer, inside the left column, the top bar and the tray
    const R = clear ? { l: 0.5, r: 0.9, t: 0.7, b: 0.76 } : { l: 0.92, r: 0.92, t: 0.84, b: 0.84 },
      pad = clear ? 0.04 : 0.05,
      off = proj.z > 1 || proj.x > R.r + pad || proj.x < -R.l - pad || proj.y > R.t + pad || proj.y < -R.b - pad,
      m = off ? Math.max(proj.x / (proj.x > 0 ? R.r : -R.l), proj.y / (proj.y > 0 ? R.t : -R.b), 1e-6) * (proj.z > 1 ? -1 : 1) : 1,
      x = off ? proj.x / m : proj.x,
      y = off ? proj.y / m : proj.y;
    el.classList.toggle('edge', off);
    const rot = off ? Math.atan2(-y, x) + Math.PI / 2 : 0;
    if (clear && el._rot !== (el._rot = rot.toFixed(2))) el.style.setProperty('--rot', `${el._rot}rad`); // only its arrow turns: the word on it stays level
    move(
      el,
      `translate(${((((x + 1) / 2) * W2()) / UI).toFixed(1)}px,${((((1 - y) / 2) * H2()) / UI).toFixed(1)}px) translate(-50%,-50%)${off && !clear ? ` rotate(${rot.toFixed(3)}rad)` : ''}`,
    );
  }
  function place2d(el, x, y, z) {
    proj.set(x, y, z).project(camera);
    move(
      el,
      `translate(${((((proj.x + 1) / 2) * W2()) / UI).toFixed(1)}px,${((((1 - proj.y) / 2) * H2()) / UI).toFixed(1)}px) translate(-50%,-50%)`,
    );
  }
  let last = performance.now(),
    hudT = 0,
    time = 0,
    droughtOn = null;
  function resize() {
    const want = pixelRatio();
    if (Math.abs(want - renderer.getPixelRatio()) > 0.01) renderer.setPixelRatio(want);
    const w = canvas.clientWidth,
      h = canvas.clientHeight,
      pr = renderer.getPixelRatio();
    if (canvas.width !== Math.floor(w * pr) || canvas.height !== Math.floor(h * pr)) {
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.fov = w < h ? 46 : 30;
      camera.updateProjectionMatrix();
    }
  }
  // Nothing that goes wrong in one frame may stop the next. An error is shown once, so it can be reported, and the game carries on.
  const seenErrors = new Set();
  function reportError(e) {
    const msg = String((e && e.message) || e).slice(0, 140);
    try {
      console.error(e);
    } catch (x) {
      /* no console */
    }
    if (seenErrors.has(msg) || seenErrors.size > 4) return;
    seenErrors.add(msg);
    try {
      toast(`Something went wrong: ${msg}. The game carries on. Please pass this message on.`, 'bad');
    } catch (x) {
      /* nothing to show it with */
    }
  }
  addEventListener('error', ev => reportError(ev.error || ev.message));
  let wasMoving = false,
    shadowAt = 0,
    shadowTick = 0,
    fitsFor = null,
    fitsAt = -1;
  const fits = new Set();
  const PERF = { tick: 0, ticks: 0, hud: 0, huds: 0, render: 0, frame: 0, frames: 0, calls: 0, tris: 0 };
  function frame(now) {
    try {
      frameBody(now);
    } catch (e) {
      reportError(e);
    }
    requestAnimationFrame(frame);
  }
  function frameBody(now) {
    tapeFollow();
    viewW = viewH = 0; // read afresh, once, the first time this frame asks
    const pf0 = performance.now();
    const dt = Math.min(0.1, (now - last) / 1000),
      // While the game is paused the world holds still: water, wheels, sails, trains, animals and smoke all stop.
      // The camera, the panels and whatever answers a click still move, so they go by `dt`.
      live = paused && started ? 0 : dt;
    last = now;
    time += live;
    resize();
    const blocked = paused || launching || st.over || document.querySelector('.veil.show');
    if (!blocked) {
      acc += dt * speed;
      let n = 0;
      while (acc >= 0.25 && n++ < 8) {
        acc -= 0.25;
        {
          const p0 = performance.now();
          if (CALM) Tape.calm(st); // nothing of the game's own choosing
          if (rep) repStep();
          else S.tick(st, 0.25);
          PERF.tick += performance.now() - p0;
          PERF.ticks++;
        }
        seaSpeed += ((st.sea - seaPrev) / 0.25 - seaSpeed) * 0.05;
        seaPrev = st.sea;
      }
      if (acc > 1) acc = 0;
      drainEvents();
      saveAcc += dt;
      if (saveAcc > 15) {
        saveAcc = 0;
        save();
      }
    }
    hudT += dt;
    if (hudT > 0.25) {
      hudT = 0;
      const p0 = performance.now();
      hud();
      Sound.setWorld(st.warm, st.ev && st.ev.active ? st.ev.active.id : null, st.dilemma ? st.dilemma.id : null); // the music and the weather follow the world
      if (PERF.huds % 2 === 0) Sound.setNear(nearSounds());
      if (rep) repStatus();
      PERF.hud += performance.now() - p0;
      PERF.huds++;
    }
    if (climCur) {
      const held = !!document.querySelector('.veil.show');
      $('climAlert').querySelector('i').style.animationPlayState = held ? 'paused' : 'running';
      if (held) climT += dt * 1000;
      else if (performance.now() > climT) dropClim();
    }
    if (droughtOn !== !!st.fx.drought) {
      droughtOn = !!st.fx.drought;
      parched.value = droughtOn ? 1 : 0;
      fallMat.opacity = droughtOn ? 0 : 0.8;
    }

    // water
    seaVis += (st.sea + st.surge - seaVis) * Math.min(1, live * 3);
    const wy = seaHeight(time);
    const waves = st.fx.calm ? 0 : time;
    // Read the same fishery health as the simulation, including on the
    // first frame after restoring a save. Local olive plumes draw above this.
    const milk = (1 - S.fishHealth(st)) / 0.75;
    const floor = st.ocean > 0.08 ? st.ocean : 0,
      murk = murkMat[Math.min(STAIN_STEPS - 1, Math.floor(floor * STAIN_STEPS))];
    deadSea.value = floor > S.POLLUTE.lines[1];
    seaMurk.value.set(murk.color.r, murk.color.g, murk.color.b, floor && !deadSea.value ? murk.opacity : 0);
    // Compensate for the copper sky scattering through the shallows.
    // Keep the sea distinct from local olive plumes, including at peak heat.
    const copper = heat * (1 - stormK) * (1 - darkK);
    for (const m of seaMats) {
      m.color.copy(SEA0).lerp(SEA1, milk);
      m.color.g *= 1 + 0.28 * copper;
      m.color.b *= 1 + 0.62 * copper;
      if (m.map) {
        m.color.multiplyScalar(255 / SEA_TONE.base);
        m.opacity = 0.62 + milk * 0.055;
      }
    }
    if (swellTex) {
      swellTex.repeat.set(4, 7.5);
      swellTex.offset.set(deadSea.value ? 0 : waves * 0.006, 0); // the whole sheet drifts along slowly
    }
    // a river runs toward the middle of its tile on the way in, and away from it on the way out; in a dry spell it barely moves
    if (waterTex.out) waterTex.out.offset.y += live * (droughtOn ? 0.02 : 0.16);
    if (waterTex.in) waterTex.in.offset.y -= live * (droughtOn ? 0.02 : 0.16);
    if (waterTex.pond) waterTex.pond.offset.set(waves * 0.004, 0);
    water.scale.set(13.6 * WIDE * FAR_SEA, wy - BOT, 13.6 * WIDE * FAR_SEA);
    water.position.y = (wy + BOT) / 2;

    // tiles
    const pulse = 0.5 + 0.5 * Math.sin(time * 4),
      rising = seaSpeed > 0.0005;
    const dry = Math.max(0, Math.min(1, (st.warm - 8) / 55)),
      breathe = 0.7 + 0.3 * Math.sin(time * 2.2);
    tideMat.forEach((tm, i) => {
      tm.opacity = [0.28, 0.5, 0.8][i] * breathe;
    });
    const dm = st.dilemma && st.dilemma.ti >= 0 && started && !st.over ? st.list[st.dilemma.ti] : null;
    placeInsp();
    if (dm) beacon(dm, 0.5, EVENTS[st.dilemma.id].name, true); // a decision keeps its pointer for as long as it is open
    const fall = started && !st.over ? S.starComing(st) : null;
    showIncoming(fall, wy);
    if (fall)
      beacon(fall.tile, 0.5, EVENTS.meteor.name, true); // so does a falling star, until it lands
    else if (nudging) endNudge();
    beacons = beacons.filter(b => {
      if (!b.hold && (hover === b.t || sel === b.t) && time - b.born > 0.6) b.until = Math.min(b.until, time + 0.25); // seen
      if (time > b.until || !b.el.isConnected) {
        b.el.remove();
        return false;
      }
      // it drops in over a third of a second, then rides a slow, small swell
      const drop = Math.max(0, 1 - (time - b.born) / 0.35);
      // over its tile it rides a slow, small swell; at the edge it holds still, so it can be clicked
      placeAt(b.el, b.t, 1.25 + (b.el.classList.contains('edge') ? 0 : drop * drop * 1.4 + Math.sin(time * 2.2) * 0.05), true);
      b.el.classList.toggle('in', time - b.born < 0.05);
      b.el.classList.toggle('out', b.until - time < 0.25);
      return true;
    });
    if (camGo) {
      // a glide, not a jump: you can see where you are being taken
      const k = Math.min(1, dt * 5);
      cam.target.x += (camGo.x - cam.target.x) * k;
      cam.target.z += (camGo.z - cam.target.z) * k;
      if (Math.hypot(camGo.x - cam.target.x, camGo.z - cam.target.z) < 0.05) camGo = null;
    }
    animDirect();
    syncClusters();
    animRail(time);
    animSlick(time, wy);
    animFire(time);
    animStorm(time, dt);
    animEvents(time, dt);
    animPlumes(time);
    bestMat.best.opacity = 0.6 + 0.4 * Math.sin(time * 3.2) ** 2;
    syncFolk();
    placePower();
    for (const el of cluLabels) {
      let x = 0,
        z = 0,
        y = 0;
      for (const i of el.c.tiles) {
        const t = st.list[i];
        x += t.x;
        z += t.z;
        y = Math.max(y, topY(t));
      }
      const n = el.c.tiles.length,
        on =
          (hover && el.c.tiles.includes(hover.i)) ||
          (sel && el.c.tiles.includes(sel.i)) ||
          (!!tool && !LW[tool] && S.FAM_OF[tool] === el.c.fam); // reference, not news: shown when you are looking at it
      el.style.display = on ? '' : 'none';
      if (on) place2d(el, x / n, Math.max(y, wy) + 1.25, z / n);
    }
    if (tool !== fitsFor || time - fitsAt > 0.25) {
      fitsFor = tool;
      fitsAt = time;
      fits.clear();
      if (tool)
        for (const t of st.list)
          if (
            (LW[tool] || !wrongSide(tool, t)) &&
            (LW[tool]
              ? S.canWork(st, tool, t).ok
              : t.b
                ? t.b.type === S.siteFor(tool, t) && S.canUpgrade(st, t).ok
                : S.canPlace(st, tool, t).ok)
          )
            fits.add(t);
    }
    const surgeY = st.surge ? surgeLevel(wy) : wy;
    let crestCount = 0,
      kelpCount = 0,
      pollutionCount = 0,
      cleanupCount = 0,
      railCleanupCount = 0,
      idleCount = 0,
      giveCount = 0;
    const heatK = Math.min(1, Math.pow(st.warm / 70, 0.8));
    for (const t of st.list) {
      // The tile's top is a painting, so the weather does not recolour it: it tints it. Each step moves the tint toward
      // the colour the old flat tile would have turned, measured against the colour of this kind of ground.
      const v = t.v,
        wash = S.awash(st, t),
        surface = wash ? surgeY : wy,
        base = kindCol(v.kind),
        tone = 1 + (hash(t, 3) - 0.5) * 0.09, // no two tiles quite the same
        T = v.tint.setRGB(tone, tone, tone);
      if (t.flooded && v.wet < 1) v.wet = eventMotion.matches ? 1 : Math.min(1, v.wet + live * 0.8);
      if (v.wet > 0) tintToward(T, base, WET, v.wet * (t.terrain === 'sea' ? 0.2 : 0.88)); // drowned land goes dark; the sea floor keeps its own colour
      if (v.kind === 'ash') tintToward(T, base, kindCol('meadow'), 0.14 * v.ashStage);
      else if (v.tended) tintToward(T, base, kindCol('meadow'), 0.56);
      if (droughtOn && v.kind !== 'ash' && !t.flooded && !t.river && (t.terrain === 'meadow' || t.terrain === 'forest'))
        tintToward(T, base, PARCH, t.terrain === 'meadow' ? 0.72 : 0.35);
      if (dry > 0 && v.kind !== 'ash' && !t.flooded && !t.river && t.terrain !== 'lake' && t.terrain !== 'marsh')
        tintToward(T, base, PARCH, dry * (t.terrain === 'meadow' ? 0.55 : t.terrain === 'forest' ? 0.3 : 0.18));
      if (v.tide) {
        const eta = reach.get(t);
        v.tide.visible = eta !== undefined && !t.flooded;
        if (v.tide.visible) {
          if (!v.tide.parent) world.add(v.tide);
          v.tide.material = tideMat[eta < 30 ? 2 : eta < 70 ? 1 : 0];
          v.tide.position.y = Math.max(topY(t), surface) + 0.051;
        }
      }
      if (t.b && t.b.type === 'farm' && t.soil < 0.95) tintToward(T, base, TIRED, (1 - t.soil) * 0.55);
      if (heatK > 0.03 && v.kind !== 'ash' && !t.flooded && (t.terrain === 'meadow' || t.terrain === 'forest' || t.terrain === 'marsh'))
        tintToward(T, base, SCORCH, heatK * (t.terrain === 'meadow' ? 0.36 : 0.24)); // the green goes out of the land as the world warms
      if (t.poll > 0.05) tintToward(T, base, FOUL, Math.min(0.85, t.poll * 1.5));
      if (!t.flooded && !t.river && t.terrain !== 'lake' && t.terrain !== 'sea' && (t.poll > 0.08 || t.scar || t.waste))
        hazardAt('pollution', pollutionCount++, t, Math.max(topY(t), surface) + 0.058);
      if (!t.flooded && t.heal > 0) {
        if (t.rail) hazardAt('railCleanup', railCleanupCount++, t, Math.max(topY(t), surface) + 0.04);
        else hazardAt('cleanup', cleanupCount++, t, Math.max(topY(t), surface) + 0.054);
      }
      if ((t.scar || t.waste) && !t.flooded) {
        if (!v.crack) {
          v.crack = new THREE.Mesh(tilePlane, crackMat());
          v.crack.rotation.x = -Math.PI / 2;
          v.crack.rotation.z = hash(t, 9) * 6.28;
          v.crack.renderOrder = 3;
          world.add(v.crack);
        }
        v.crack.visible = true;
        v.crack.position.set(t.x, topY(t) + 0.012, t.z);
      } else if (v.crack) v.crack.visible = false;
      if (v.clu && v.clu.visible) v.clu.position.y = Math.max(topY(t), t.flooded || wash ? surface : -9) + 0.03;
      {
        const wet = t.flooded || t.terrain === 'sea',
          // The surface already includes the ocean-wide pollution level.
          // Avoid drawing a second olive hex over every patch of open sea.
          local = wet ? Math.max(0, t.poll - floor) : t.poll,
          lvl = Math.min(STAIN_STEPS - 1, Math.floor(local * STAIN_STEPS)), // darker the fouler: a plume is darkest at its source
          f = v.foul;
        if (v.atSea !== wet) {
          v.atSea = wet;
          coastDirty = true;
        }
        f.visible = local > 0.08 && !v.fresh; // fresh water shows it in its own colour
        if (v.fresh) {
          // a river keeps little of what falls in it, but it shows what it is carrying: as foul as the ground it came through
          const foul = v.fresh.lake ? t.poll : Math.min(1, Math.max(t.poll, (t.carry || 0) / (S.POLLUTE.rise * 1.667)));
          for (const m of v.fresh.m) {
            m.color.setHex(!v.fresh.lake && droughtOn ? FRESH.dry : FRESH.water);
            if (foul > 0.02) m.color.lerp(FRESH.murk, Math.min(0.92, foul * 1.6));
            if (m.userData.fall) m.color.lerp(WHITE, 0.35);
            if (m.map) m.color.multiplyScalar(255 / SEA_TONE.base);
            m.opacity = m.userData.fall ? (droughtOn ? 0 : 0.92) : FRESH.clear + Math.min(0.12, foul * 0.6); // fouled water is cloudy: the bed goes out of sight
          }
          v.fresh.mesh.position.y = SHORE.surface + Math.sin((v.fresh.lake ? waves : time) * 1.4) * SHORE.swell;
          if (v.fresh.outlet) {
            // Pin the crest to the river and the landing to the actual sea.
            // Once the surge overtops the mouth there is no falling sheet.
            const { curtain, drop } = v.fresh.outlet,
              lip = v.fresh.mesh.position.y,
              height = topY(t) + lip - wy;
            curtain.visible = height > 0.012 && !droughtOn;
            if (curtain.visible) {
              curtain.scale.y = height / drop;
              curtain.position.y = lip - SHORE.surface * curtain.scale.y;
            }
          }
        }
        if (f.visible) {
          if (!f.parent) world.add(f);
          f.material = (wet ? murkMat : stainMat)[lvl];
          f.position.y = wet ? wy + 0.008 : topY(t) + 0.012;
        }
      }
      if (t.terrain === 'sea' && t.kelp) {
        const growth = S.kelpOf(t);
        if (growth > 0) kelpAt(t, kelpCount++, growth);
      }
      // Survey can reveal several fields at once. Refresh a bed only when
      // the number of visible stones changes, never for every ore tick.
      if ((v.nodules || (t.terrain === 'sea' && t.ore > 0)) && noduleCount(t) !== v.nodules) decorate(t);
      if (v.hulk) floatWreck(t, wy);
      if (v.deck) v.deck.position.y = wy - topY(t) + 0.02;
      if (v.seep) {
        v.seep.position.y = wy - topY(t) + 0.02;
        // The rings are a signal, not scenery: they run for a short while after the field is found, and again
        // whenever you are looking for somewhere to drill. The dark upwelling itself stays.
        const calling = !t.b && (time - v.seep.userData.born < 20 || tool === 'rig' || tool === 'platform' || hover === t);
        v.seep.userData.rings.forEach((r, i) => {
          const phase = time * 0.35 + i * 0.5 + t.q * 0.13,
            p = phase - Math.floor(phase);
          r.scale.setScalar(0.22 + p * 0.55);
          r.visible = calling && p < 0.92;
        });
      }
      if (v.cap) {
        v.cap.visible = !t.flooded && wy > topY(t) && !wash;
        if (v.cap.visible) {
          if (!v.cap.parent) world.add(v.cap);
          v.cap.position.y = wy + 0.02;
        }
      }
      if (v.herd) graze(t, v.herd, time);
      let e = 0,
        flick = 1;
      const near = !t.flooded && rising && reach.has(t) && S.floodLevel(t) - st.sea < 0.35;
      if (wash) drawCrest(t, crestCount++, surgeY, wy);
      if (near || wash) {
        e = 0x0d3f5c;
        flick = 0.45 + 0.55 * pulse;
      }
      if (t.burn > 0) {
        e = 0xc2440c;
        flick = 0.6 + 0.4 * Math.sin(time * 17 + t.q * 3);
      }
      if (tool && fits.has(t)) {
        e = LW[tool] ? 0x3d2c08 : onWater(tool) ? 0x1f4a3a : 0x120d03;
        flick = 1;
      }
      if (t.b && t.b.status === 'spent') {
        e = 0x8a5a0c;
        flick = 0.35 + 0.65 * pulse;
      } // worked out: it glows until it is taken down
      if (t === dm) {
        e = 0x7a5210;
        flick = 0.5 + 0.5 * pulse;
      }
      if (hiTypes && t.b && hiTypes.has(t.b.type)) {
        if (performance.now() > hiUntil) hiTypes = null;
        else {
          e = 0x8a3210;
          flick = 0.5 + 0.5 * pulse;
        }
      }
      if (linkGood.has(t.i)) {
        e = 0x23401c;
        flick = 1;
      }
      if (linkBad.has(t.i)) {
        e = 0x4a1c14;
        flick = 1;
      }
      if (t === hover && !down) {
        e = tool ? 0x6a4a10 : 0x33291a;
        flick = 1;
      }
      if (t === sel) {
        e = 0x33240a;
        flick = 1;
      }
      GLOW.setHex(e);
      if (flick !== 1) GLOW.multiplyScalar(flick);
      ground.light(v.gi, T, GLOW);
    }
    ground.flush();
    finishKelp(kelpCount, wy, waves);
    driftKelp(wy);
    finishHazards('pollution', pollutionCount);
    finishHazards('cleanup', cleanupCount);
    finishHazards('railCleanup', railCleanupCount);
    if (crestCount || surgeWater?.visible) finishSurge(crestCount, surgeY, wy);

    // buildings
    for (const b of st.bld) {
      const old = views.get(b.id);
      // Roof additions and silos are welded into the main model at upgrade time.
      const remodel = old?.level && old.level !== b.level && (old.kind === 'pub' || old.kind === 'farm' || old.kind === 'pasture');
      const refit = (old?.dock && b.tile.v.dockDirty) || ((old?.dock || old?.reef) && old.level !== b.level);
      const replant = old?.kind === 'farm' && old.blight !== blighted(b.tile);
      if (old && old.kind === b.type && !remodel && !refit && !replant) continue;
      if (old) {
        // it grew into another kind of site: the old model gives way to the new
        disposeBaked(old.g);
        world.remove(old.g);
        if (old.badge) old.badge.remove();
      }
      const v = model(b);
      if (restoredSites.delete(b.id) || refit) v.born = 1;
      else if (old) v.born = replant ? old.born : 0.75;
      if (v.dock) {
        b.tile.v.dockDirty = false;
        v.born = 1; // Fixed piles cannot shrink away from a cliff or through a wall.
      }
      v.kind = b.type;
      views.set(b.id, v);
    }
    views.forEach((v, id) => {
      const b = v.b,
        g = v.g;
      if (v.dying) {
        if (v.silt) v.silt.mesh.visible = false;
        if (v.lampEnds) v.lit[0].visible = false;
        // A flood runs on world time. A demolition is a direct response
        // to a click and still clears the plot while play is paused.
        v.dying += v.sinking ? live : dt;
        if (v.sinking) {
          const u = Math.min(1, v.dying / 2.2);
          g.position.y -= live * (0.15 + 0.45 * u);
          g.rotation.z += live * 0.12;
          // Ease tall roofs beneath the surface before retiring the mesh.
          if (u > 0.6) g.scale.y = g.scale.x * (1 - ((u - 0.6) / 0.4) ** 2);
        } else g.scale.multiplyScalar(Math.max(0, 1 - dt * 6));
        if (v.badge) {
          v.badge.remove();
          v.badge = null;
        }
        if (eventMotion.matches || v.dying > 2.2) {
          disposeBaked(g);
          world.remove(g);
          views.delete(id);
          shadowDirty = true;
        }
        return;
      }
      if (b.gone) {
        if (v.silt) v.silt.mesh.visible = false;
        v.dying = 0.001;
        return;
      }
      const standing = v.level > 0;
      if (v.level !== b.level) {
        if (standing && !v.dock && !v.reef) v.born = 0.75;
        setPips(v);
      }
      if (!!b.wreck !== !!v.wrecked) {
        // a wreck: what stood here is a heap of its own stone and timber, until it is rebuilt
        v.wrecked = !!b.wreck;
        if (v.wrecked && !v.rubble) {
          v.rubble = new THREE.Group();
          if (railStop(b.tile)) {
            wreckedStop(v.rubble, b.type === 'storehouse');
            alignTrackside(v);
          } else if (v.dock) {
            jetty(v.rubble, v.dock, true);
            if (!v.dock.rail) buildingRubble(v.rubble);
          } else if (b.type === 'boat') wreckedBoat(v.rubble);
          else {
            buildingRubble(v.rubble);
            brokenSite(v.rubble, b.type);
          }
          // The structure is lost, but the rock shelf or platform remains.
          if (v.fixed) mountOnDeck(v.rubble);
          else if (b.tile.terrain === 'peak') v.rubble.position.y = b.type === 'bore' ? 0.363 : 0.33;
          bake(v.rubble, []);
          g.add(v.rubble);
        }
        for (const c of g.children) c.visible = c === v.rubble ? v.wrecked : !v.wrecked;
        // Present the wreck immediately. Loosened beams on a standing
        // building settle into the pile. Never replay a collapse on load.
        if (v.wrecked && standing && !v.afloat && !v.dock && !b.tile.rail) v.rubble.scale.y = 1.8;
        if (!v.wrecked) {
          v.home = null; // the lights are worked out afresh
          v.on = undefined;
          if (!v.dock) v.born = 0.38;
        }
        shadowDirty = true;
      }
      if (v.wrecked && v.rubble.scale.y > 1) v.rubble.scale.y = eventMotion.matches ? 1 : Math.max(1, v.rubble.scale.y - live * 4);
      // Keep the platform the same distance from the running line at every level.
      const fixedPlot =
        v.dock ||
        v.reef ||
        v.rocket ||
        b.type === 'dredge' ||
        b.type === 'umine' ||
        b.type === 'habitat' ||
        b.type === 'station' ||
        b.type === 'storehouse' ||
        b.type === 'farm' ||
        b.type === 'pasture';
      // Land sites gain visible equipment at each tier. A 30% enlargement
      // also pushed the bays over the site boundary and buried level marks.
      const growth = v.afloat || b.type === 'tidal' || b.type === 'turbine' ? 0.15 : 0.02;
      const size = v.verge || (fixedPlot ? 1 : 1 + growth * (b.level - 1));
      if (b.fame || v.honor) showHonor(v, size);
      if (giving && S.canRenown(st, b.tile).ok)
        hazardAt('renown', giveCount++, b.tile, Math.max(topY(b.tile) + (b.tile.levee ? S.WALL * H : 0), wy) + 0.06);
      // Establish the footprint first and lift the roof to its final
      // height. Never shrink an upgraded site or its neighbours sideways.
      if (v.born < 1) {
        v.born = eventMotion.matches || v.wrecked ? 1 : Math.min(1, v.born + dt * 3);
        const lift = v.born * v.born * (3 - 2 * v.born);
        g.scale.set(size, size * (0.09 + 0.91 * lift), size);
        if (v.born === 1 && !live) shadowDirty = true;
      } else if (g.scale.x !== size || g.scale.y !== size) g.scale.setScalar(size);
      if (v.tender && !v.wrecked) moorTender(v, wy);
      if (v.afloat) {
        const bob = st.fx.calm ? 0 : Math.sin(time * 1.6 + b.tile.i) * 0.025;
        g.position.y = wy + (b.type === 'rig' || v.fixed ? 0.02 : bob);
        if (b.type === 'boat') g.rotation.z = st.fx.calm ? 0 : Math.sin(time * 1.3 + b.tile.i) * 0.05;
      }
      const active = siteWorking(b);
      if (v.dragHead) dredgePose(v, waves);
      if (
        !active &&
        !v.wrecked &&
        !b.down &&
        !(b.storm > 0) &&
        !v.afloat &&
        !b.tile.flooded &&
        !b.tile.rail &&
        (b.type === 'farm' || b.type === 'pasture' || b.type === 'pump' || FAMILY[b.type] === 'industry')
      )
        hazardAt('idle', idleCount++, b.tile, Math.max(topY(b.tile), wy) + 0.025);
      if (v.nod) v.nod.rotation.z = active ? Math.sin(time * 2.2) * 0.28 : 0.2;
      // One rule for every building. Working: lit and moving. Short of what it needs: lit, and slower by as much as it
      // is short. Not working: dark and still.
      if (v.windows) {
        const home = (b.res || 0) > 0 && b.lit !== false && !b.down && !v.wrecked;
        if (v.home !== home) {
          v.home = home;
          for (const m of v.windows) m.visible = home;
        }
      }
      if (v.lampEnds) {
        const tier = b.out > 0 && !b.down && !v.wrecked && !b.tile.flooded ? v.lampTier(b) : 0;
        if (v.on !== tier) {
          v.on = tier;
          const lamps = v.lit[0];
          lamps.visible = tier > 0;
          lamps.geometry.setDrawRange(0, v.lampEnds[tier]);
        }
      } else if (v.lit && v.on !== active) {
        v.on = active;
        if (v.reef) v.reef[0] = v.on ? 0 : 1;
        for (const m of v.lit) m.visible = v.on;
      }
      if (v.azimuth && active) v.azimuth.rotation.y += live * Math.min(1, b.out) * 0.19;
      if (v.spin && active && !(b.type === 'turbine' && st.fx.calm)) {
        const wind = b.type === 'turbine' && st.fx.storm ? 1.5 : 1;
        // A drilling string runs vertically between the head and the bore.
        const axis = b.type === 'drill' ? 'y' : 'z';
        v.spin.rotation[axis] += live * Math.min(1, b.out) * (b.type === 'wheel' ? 1.2 : 2.2 * wind);
      }
      if (v.lift && active && live) {
        const lift = v.lift;
        lift.phase += live * Math.min(1, b.out) * 1.7;
        lift.weight[0] = 0.5 - 0.5 * Math.cos(lift.phase);
      }
      if (v.flame) {
        v.flame.visible = active;
        if (active && live) v.flame.scale.y = 0.21 + 0.05 * Math.sin(time * 24 + b.id);
      }
      if (v.rocket && !launching) assembleRocket(v);
      // A repair or outage can change status while visual time is frozen.
      // Recompute replaces the power snapshot even if a flooded site's status
      // stays the same after a repair, a new supply or a change in crew cap.
      if (
        v.czStatus !== b.status ||
        v.czWreck !== b.wreck ||
        (b.status === 'awash' && v.czPower !== st.power) ||
        time - (v.czAt ?? -9) >= 0.5
      ) {
        v.czAt = time + (b.id % 10) * 0.01;
        v.czStatus = b.status;
        v.czWreck = b.wreck;
        v.czPower = b.status === 'awash' ? st.power : null;
        v.cz = started ? causesOf(b, true) : [];
      }
      const cz = v.cz.filter(c => !c.folded && !(powerView && c.k === 'power')); // while power is being planned, every site already wears its power figure
      if (cz.length) {
        if (!v.badge) {
          v.badge = document.createElement('div');
          $('badges').appendChild(v.badge);
        }
        const bh = badgeHtml(cz) + (cz.some(c => c.stop) ? '|bad' : '|warn');
        if (v.badge._h !== bh) {
          v.badge.innerHTML = badgeHtml(cz);
          v.badge._h = bh;
          v.badge.className = 'badge ' + (cz.some(c => c.stop) ? 'bad' : 'warn');
        }
        place2d(v.badge, g.position.x, g.position.y + 0.95 * size, g.position.z);
      } else if (v.badge) {
        v.badge.remove();
        v.badge = null;
      }
    });

    syncDecisionView(st.dilemma && !st.over ? st.list[st.dilemma.ti] : null, time, wy);
    animCables(time);
    animFolk(time);
    finishHazards('idle', idleCount);
    finishHazards('renown', giveCount);
    syncPips(wy, surgeY);
    if (clusterLights.size) animateClusterLights(live);

    // overlay numbers, neighbour chips, pulses and floating numbers
    for (const o of overlay) place2d(o.el, o.t.x, topY(o.t) + (o.t.b ? 1.05 : 0.12), o.t.z);
    for (const c of chips) place2d(c.el, c.t.x, topY(c.t) + 1.15, c.t.z);
    if (discoveries.size) refreshDiscoveries(performance.now());
    fxList = fxList.filter(f => {
      f.t += dt;
      if (f.t < 0) return true;
      const k = f.t / f.life;
      if (k >= 1) {
        if (f.m) {
          world.remove(f.m);
          f.m.material.dispose();
        }
        if (f.el) f.el.remove();
        return false;
      }
      if (f.kind === 'ring') {
        const s = 1 + k * 1.5;
        f.m.scale.set(s, s, s);
        f.m.material.opacity = 0.9 * (1 - k);
      } else {
        f.el.style.opacity = k < 0.15 ? k / 0.15 : 1 - Math.max(0, (k - 0.6) / 0.4);
        place2d(f.el, f.tile.x, topY(f.tile) + 1.1 + k * 0.9, f.tile.z);
      }
      return true;
    });

    if (launching) {
      if (!launching.done) flyRocket(launching, live);
    } else if (!started) cam.theta += dt * 0.04;
    if (held.size && !document.querySelector('.veil.show')) {
      const fwd = (held.has('ArrowUp') ? 1 : 0) - (held.has('ArrowDown') ? 1 : 0),
        side = (held.has('ArrowRight') ? 1 : 0) - (held.has('ArrowLeft') ? 1 : 0);
      slide(fwd * dt * cam.dist * 0.16, side * dt * cam.dist * 0.16);
    }

    if (launching && !launching.done && started && launching.v) launchCamera(launching);
    else placeCam();
    drawSchools(time, wy);
    drawBreakers(waves, wy);
    // The camera never changes the light projection. Refresh moving casters on
    // simulation time, and always redraw immediately after a structural change.
    // Also cap the fraction of frames spent on shadows on slower devices.
    flushDecor();
    if (wasMoving && !live) shadowDirty = true;
    wasMoving = !!live;
    const shadowStride = gfxAt === 2 ? 3 : 6;
    if (sun.castShadow && (shadowDirty || (++shadowTick >= shadowStride && time >= shadowAt))) {
      renderer.shadowMap.needsUpdate = true;
      shadowDirty = false;
      shadowTick = 0;
      shadowAt = time + shadowStride / 60;
    }
    {
      const p0 = performance.now();
      const reshored = coastDirty;
      paintSea(waves);
      if (reshored) {
        for (const t of st.list) if (t.v.hulk) floatWreck(t, wy);
        for (const v of views.values()) if (v.tender && !v.wrecked && !v.dying) moorTender(v, wy);
      }
      renderer.render(scene, camera);
      PERF.render += performance.now() - p0;
      PERF.frames++;
      PERF.calls = renderer.info.render.calls;
      PERF.lo = Math.min(PERF.lo || 1e9, PERF.calls);
      PERF.hi = Math.max(PERF.hi || 0, PERF.calls);
      PERF.tris = renderer.info.render.triangles;
      PERF.frame += performance.now() - pf0;
    }
    devPerf(now);
  }
  // Dev mode: what a frame costs on this machine, said once a second. Frames a second and the longest wait between two
  // frames are the two that are felt; the rest say where the time went.
  const DP = { at: 0, last: 0, worst: 0, snap: null };
  function devPerf(now) {
    if (DP.last) DP.worst = Math.max(DP.worst, now - DP.last);
    DP.last = now;
    if (now - DP.at < 1000) return;
    const el = $('devPerf'),
      a = DP.snap,
      b = { ...PERF },
      secs = (now - DP.at) / 1000;
    DP.snap = b;
    DP.at = now;
    if (el && el.offsetParent && a && b.frames > a.frames) {
      const n = b.frames - a.frames,
        per = (k, c) => (b[c] > a[c] ? ((b[k] - a[k]) / (b[c] - a[c])).toFixed(1) : '–');
      el.textContent = `${Math.round(n / secs)} frames a second · longest wait ${Math.round(DP.worst)} ms · script ${per('frame', 'frames')} ms a frame (draw ${per('render', 'frames')}) · rules ${per('tick', 'ticks')} ms a tick · HUD ${per('hud', 'huds')} ms a pass · ${b.calls} draw calls`;
    }
    DP.worst = 0;
  }

  /*STUDIO*/
  $('ladder').innerHTML = '<i></i>'.repeat(16);
  $('warmN').innerHTML = Array.from({ length: NOTCHES }, (_, k) => `<i${k === 12 || k === 24 || k === 32 ? ' class="gap"' : ''}></i>`).join(
    '',
  );
  if (loadGame()) {
    mapId = st.map;
    started = true;
    paused = true;
    veil('intro', false);
    toast('Welcome back. Space resumes.');
  } else newGame(seed);
  syncCtl();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) save();
  });
  addEventListener('pagehide', save);
  window.__tidefall = {
    get tray() {
      return { cat, tool };
    },
    get ship() {
      return (
        ship && {
          state: ship.state,
          pos: ship.pos,
          at: ship.at,
          n: ship.course.length,
          x: ship.g.position.x,
          y: ship.g.position.y,
          z: ship.g.position.z,
        }
      );
    },
    get marks() {
      return Object.fromEntries(Object.entries(marks).map(([k, m]) => [k, m.mesh.count]));
    },
    inView: t => inView(t),
    get st() {
      return st;
    },
    // bring a tool's button into the tray (its tab, group and family slot) without putting it in hand
    showTool(ty) {
      setTool(ty);
      setTool(null);
      setOpen(true);
    },
    selectTile(t) {
      setTool(null);
      sel = t;
      renderInsp();
      hud(true);
    },
    get notes() {
      return notes;
    },
    S,
    shore: t => shoreOf(t), // a tile's sandy edges and which ends taper, for the checks
    // fresh water, for the checks: whether water passes between two tiles, and whether a tile's own water covers a point
    // of the edge it shares with another (k: how far along the edge from its middle)
    water: {
      linked: waterLinked,
      wet: (t, n, k = 0) => {
        const e = edgeOf(t, n);
        return !!t.v.fresh && t.v.fresh.F(e.x * 0.999 - e.uz * k, e.z * 0.999 + e.ux * k) < 0;
      },
    },
    get frames() {
      return PERF.frames;
    },
    // HUD passes so far: a check that changes the rules waits for the next pass to see the HUD say so
    get huds() {
      return PERF.huds;
    },
    census() {
      const o = {};
      const viewRoots = new Set();
      for (const x of views.values()) viewRoots.add(x.g);
      scene.traverse(x => {
        if (!x.isMesh) return;
        for (let y = x; y; y = y.parent) if (!y.visible) return;
        let kind = x === pipMesh ? 'pips' : x.userData.region ? 'region' : 'other';
        if (ground && ground.meshes.includes(x)) kind = 'tile';
        else
          for (let y = x; y; y = y.parent) {
            if (viewRoots.has(y)) {
              kind = 'site' + (x.userData.baked ? ' welded' : x.parent === y ? ' loose' : ' nested');
              break;
            }
            if (st.list.some(t => t.v.decor === y)) {
              kind = 'decor' + (x.userData.baked ? ' welded' : x.castShadow ? ' loose' : ' flat');
              break;
            }
          }
        o[kind] = (o[kind] || 0) + 1;
      });
      return o;
    },
    perf(reset) {
      const o = { ...PERF, meshes: 0, textures: renderer.info.memory.textures, geometries: renderer.info.memory.geometries };
      o.seen = 0;
      o.tiles = st.list.length;
      o.casters = 0;
      scene.traverse(x => {
        if (x.isMesh) {
          o.meshes++;
          let vis = true;
          for (let y = x; y; y = y.parent)
            if (!y.visible) {
              vis = false;
              break;
            }
          if (vis) {
            o.seen++;
            if (x.castShadow) o.casters++;
          }
        }
      });
      if (reset) for (const k of Object.keys(PERF)) PERF[k] = 0;
      return o;
    },
    pick(t) {
      sel = t;
      renderInsp();
    },
    look(t, dist, phi) {
      cam.target.x = t.x;
      cam.target.z = t.z;
      if (dist) cam.dist = dist;
      if (phi) cam.phi = phi;
    },
    paintSea,
    get view() {
      return { x: cam.target.x, z: cam.target.z, theta: cam.theta };
    },
    // how many patches of oil are drawn on the water
    get oil() {
      return slickMesh && slickMesh.oil.parent === world ? slickMesh.oil.count : 0;
    },
    get live() {
      return { trains: trains.length, folk: folk.length, walking: folk.filter(f => !f.stand).length };
    },
    settle() {
      S.settle(st);
      drainEvents();
      hud(true);
    },
    setTool,
    newGame,
    cam,
    select(t) {
      sel = t;
      renderInsp();
    },
    toggleColony,
    save,
    showEnd,
    screen(t) {
      proj.set(t.x, topY(t) + 0.05, t.z).project(camera);
      const r = canvas.getBoundingClientRect();
      return [r.left + ((proj.x + 1) / 2) * r.width, r.top + ((1 - proj.y) / 2) * r.height];
    },
  };
  requestAnimationFrame(frame);
})();
