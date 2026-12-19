function studio() {
  // This function is compiled into its own development-only HTML file in the
  // same lexical scope as the production renderer. No shadow copies of models.
  document.title = 'Tidefall · Model study';
  const style = document.createElement('style');
  style.textContent = `
    body > :not(#view):not(#studio) {display:none!important}
    #view {pointer-events:none}
    #studio {position:fixed;top:18px;left:18px;display:grid;gap:11px;width:min(225px,38vw);max-height:calc(100vh - 36px);overflow:auto;
      background:#122327f5;color:#fbf2d7;border:1px solid #ffffff36;border-radius:9px;padding:18px;box-shadow:0 12px 35px #0d1c2940;
      font:13px/1.25 system-ui;letter-spacing:0;user-select:none}
    #studio h1 {font:600 19px/1.2 system-ui;letter-spacing:0;color:#fff2ce;margin:0}
    #studio small,#studio output {color:#a7c9c5;font:11px/1.5 monospace}
    #studio label {display:grid;gap:4px;color:#d4e4df}
    #studio input,#studio select,#studio button {width:100%;min-width:0;margin:0;accent-color:#f2b66c}
    #studio select,#studio button {background:#263e43;color:#f9e8be;border:1px solid #517074;padding:6px;border-radius:4px;font:13px system-ui}
    #studio>div {display:flex;gap:6px}
    #studio button:hover {background:#37545c}`;
  document.head.appendChild(style);
  const panel = document.createElement('aside');
  panel.id = 'studio';
  panel.innerHTML = `<small>TIDEFALL / RENDERING</small><h1>Model study</h1>
    <label>Subject<select id="subject"></select></label>
    <div><button id="prevModel">Previous</button><button id="nextModel">Next</button></div>
    <label>Stage<select id="stage"></select></label>
    <label>Condition<select id="condition"></select></label>
    <label>Graphics<select id="quality"></select></label>
    <label>Orbit<input id="yaw" type="range" min="0" max="360" value="31"></label>
    <label>Elevation<input id="pitch" type="range" min="4" max="89" value="32"></label>
    <label>Distance<input id="zoom" type="range" min="1.4" max="12" value="4.6" step=".1"></label>
    <div><button id="motion">Pause</button><button id="spinModel">Rotate</button></div><output id="metrics"></output>`;
  document.body.appendChild(panel);
  panel.addEventListener('keydown', e => e.stopPropagation());
  const scenery = {
    meadow: 1,
    forest: 9,
    barren: 1,
    hill: 1,
    peak: 1,
    lake: 1,
    sea: 2,
    coast: 3,
    marsh: 4,
    river: 2,
    spring: 1,
    herd: 2,
    shoal: 2,
    reef: 1,
    wreckReef: 1,
    bleached: 1,
    deadReef: 1,
    surge: 1,
    shoalMove: 1,
    kelpYoung: 1,
    kelpCut: 1,
    nodules: 1,
    vein: 1,
    coal: 1,
    oil: 2,
    uranium: 1,
    helium: 1,
    kelp: 1,
    platform: 1,
    rail: 1,
    tunnel: 1,
    levee: 1,
    ruin: 1,
    wreck: 1,
    trader: 1,
    train: 1,
    people: 1,
  };
  const ocean = {
    wreck: 'Floating wreck',
    wreckReef: 'Wreck reef',
    reef: 'Living reef',
    bleached: 'Bleached reef',
    deadReef: 'Dead reef',
    surge: 'Storm breakwater',
    shoalMove: 'Migrating shoal',
    kelp: 'Mature kelp',
    kelpYoung: 'Young kelp',
    kelpCut: 'Cut kelp',
    nodules: 'Nodule field',
    dredge: 'Sea-bed dredge',
  };
  const catalog = Object.fromEntries(Object.entries(DEFS).map(([name, def]) => [name, def.top || S.MAXLVL]));
  Object.assign(catalog, scenery);
  const options = (id, entries) => $(id).replaceChildren(...entries.map(([key, name]) => new Option(name, key)));
  options(
    'subject',
    Object.keys(catalog).map(key => [key, DEFS[key]?.name || ocean[key] || key[0].toUpperCase() + key.slice(1)]),
  );
  options(
    'quality',
    GFX.map(([tier]) => [tier, tier]),
  );
  const special = {
    forest: Array.from({ length: 9 }, (_, i) => Math.round(i * 12.5) + '% growth'),
    marsh: ['New', 'Young', 'Established', 'Flowering'],
    sea: ['Shallow', 'Deep'],
    coast: ['Sand spit', 'Headland', 'River mouth'],
    oil: ['On land', 'Undersea'],
    river: ['Level', 'Cascade'],
    herd: ['Full', 'Thinned'],
    shoal: ['Full', 'Thinned'],
    habitat: S.HOME.names,
    pub: S.PUB_TIERS.map(t => t.name),
  };
  const waterEvents = {
    dock: ['castaways', 'scholars'],
    coast: ['castaways', 'scholars'],
    sea: ['whales'],
    river: ['spill'],
    levee: ['levee'],
  };
  function choices(name) {
    options(
      'stage',
      Array.from({ length: catalog[name] }, (_, i) => [i + 1, special[name]?.[i] || 'Level ' + (i + 1)]),
    );
    const states = [DEFS[name] ? 'working' : 'healthy'];
    if (DEFS[name]) {
      states.push('idle');
      if (name === 'reactor') states.push('meltdown');
      else states.push('wrecked', 'repaired');
    }
    if (name === 'pad') states.push('empty', ...COMP_ORDER, 'extra seats', 'launch');
    if (S.DECK.includes(name)) states.push('platform');
    if (name === 'nodules') states.push('before survey', 'thinned', 'spent');
    if (name === 'dredge') states.push('partial', 'spent');
    if (name === 'uranium') states.push('peak', 'sunk', 'before Fission', 'spent', 'hidden bed');
    if (name === 'habitat') states.push('old foundations');
    if (['sea', 'reef', 'shoal', 'kelp'].includes(name)) states.push('warming', 'dead water');
    if (name === 'kelp') states.push('browning', 'sparse');
    if (name === 'pasture') states.push('thinned');
    if (name === 'boat') states.push('depleted');
    if (name === 'train') states.push('passengers', 'mixed');
    if (name === 'trader') states.push('at anchor');
    if (name === 'dock') states.push('walled', 'rail', 'walled rail', 'offshore platform');
    if (name === 'forest') states.push('upland', 'spring', 'ruin', 'oil', 'walled', 'rail', 'yellowing', 'stripped', 'cleared');
    if (name === 'meadow') states.push('yellowing', 'withered', 'cleanup', 'treated scar');
    if (name === 'forest') states.push('smoke', 'controlled', 'escaped', 'tended');
    if (name === 'meadow' || name === 'farm' || name === 'plantation') states.push('fresh ash', 'cold ash', 'shoots');
    if (name === 'rail' || name === 'train') states.push('gate', 'bend', 'junction');
    if (name === 'station' || name === 'storehouse') states.push('no power', 'bend', 'terminus', 'junction');
    if (name === 'pub') states.push('no power', 'no fuel');
    states.push(...(waterEvents[name] || []));
    for (const [id, types] of Object.entries(decisionSites)) if (types.includes(name)) states.push(id);
    states.push('pollution', 'storm', 'drought', 'fire', 'scar', 'flood');
    options(
      'condition',
      states.map(s => [s, COMPONENTS[s]?.name || s]),
    );
  }
  // A centre tile plus six neighbours exercises real shore, river and rail joins.
  // Only this throwaway map receives synthetic state, never a player's island.
  function fixture(name, level, state) {
    st = S.create(3645, 'island');
    for (const id in TECH) st.tech[id] = true;
    const rings = name === 'dredge' ? 2 : 1;
    st.list = st.list.filter(t => t.ring <= rings);
    for (const [k, t] of st.tiles) if (t.ring > rings) st.tiles.delete(k);
    st.list.forEach((t, i) =>
      Object.assign(t, {
        i,
        elev: 0,
        depth: 1,
        terrain: 'sea',
        flooded: true,
        river: false,
        from: -1,
        down: -1,
        spring: false,
        feat: null,
        reef: false,
        star: null,
        kelp: false,
        platform: false,
        find: null,
        stand: 0,
        poll: 0,
        stock: 1,
        b: null,
      }),
    );
    const t = st.list.find(t => t.ring === 0),
      left = st.list.find(t => t.q === -1 && !t.r),
      right = st.list.find(t => t.q === 1 && !t.r);
    const land = (tile, terrain = 'meadow') => Object.assign(tile, { terrain, flooded: false, elev: 2 });
    st.home = t.i;
    const sea =
      DEFS[name]?.on[0] === 'water' ||
      Object.hasOwn(ocean, name) ||
      ['sea', 'shoal', 'trader', 'platform'].includes(name) ||
      ['sunk', 'hidden bed'].includes(state) ||
      (name === 'oil' && level === 2) ||
      state === 'platform';
    if (!sea) land(t, MAPCOL[name] ? name : DEFS[name]?.on[0] || 'meadow');
    if (name === 'sea') t.depth = level;
    let crossing;
    if (Object.hasOwn(ocean, name)) {
      if (['wreck', 'wreckReef', 'surge'].includes(name)) land(left);
      if (name === 'nodules' || name === 'dredge') t.depth = 2;
      if (name === 'shoalMove') t.feat = 'shoal';
      if (!S.devOcean(st, name, t)) throw Error('Invalid ocean fixture: ' + name);
      crossing = st.events.find(e => e.type === 'shoalMoved');
      if (state === 'before survey') delete st.tech.survey;
      if (state === 'thinned') t.ore = S.NODULES.ore / 5;
      if (state === 'spent') Object.assign(t, { feat: null, ore: 0 });
    }
    if (state === 'warming') st.warm = 88;
    if (state === 'dead water') st.ocean = 0.4;
    if (state === 'browning' || state === 'sparse') {
      st.warm = S.TIP2;
      st.ocean = state === 'browning' ? 0.25 : 0.38;
    }
    if (name === 'coast') {
      // Keep a dry neighbour behind the beach when the centre goes under.
      land(left, 'forest');
      left.stand = 0.7;
      t.elev = level === 2 ? 3 : 1;
      left.elev = t.elev + 1;
      if (level === 3) {
        t.river = left.river = true;
        left.down = t.i;
        t.from = left.i;
        t.down = right.i;
      }
    }
    if (name === 'forest') {
      t.stand = (level - 1) / 8;
      if (state === 'upland') t.elev = 5;
      if (state === 'spring') t.spring = true;
      if (state === 'ruin') t.find = 'ruin';
      if (state === 'oil') t.feat = 'oil';
      if (state === 'walled') t.levee = true;
      if (state === 'yellowing') t.poll = 0.6;
      if (state === 'stripped') t.poll = 0.95;
      if (state === 'cleared') {
        t.terrain = 'meadow';
        t.stand = 0;
      }
    }
    if (name === 'meadow') t.wither = state === 'withered' ? 0.8 : state === 'yellowing' ? 0.45 : 0;
    if (name === 'marsh') t.marsh = ((level - 1) / 3) * S.MARSH_GROW;
    if (name === 'spring') t.spring = true;
    if (name === 'helium' || name === 'tunnel') t.terrain = 'peak';
    if (name === 'uranium' || name === 'umine') {
      if (!sea) land(t, state === 'peak' ? 'peak' : 'barren');
      if (state === 'peak') t.elev = 7;
      t.star = sea ? 'sunk' : 'crater';
      t.feat = state === 'spent' ? null : 'uranium';
      t.ore = t.feat ? S.STAR[t.star] : 0;
      if (state === 'before Fission' || state === 'hidden bed') delete st.tech.fission;
    }
    if (['coal', 'vein', 'oil', 'helium', 'shoal', 'herd'].includes(name)) t.feat = name;
    const deposit = { mine: 'vein', pit: 'coal', bore: 'helium', well: 'oil', rig: 'oil' }[name];
    if (deposit) t.feat = deposit;
    if (name === 'pasture') t.feat = 'herd';
    if (name === 'boat' && state !== 'depleted') t.feat = 'shoal';
    if (name === 'dock') {
      // The quay serves a single inlet. Leave the high bank visible after flooding.
      land(left).elev = state === 'flood' ? 3 : t.elev;
      if (state === 'offshore platform') {
        for (const n of S.nbrs(st, t)) if (n !== right && n !== left) land(n);
        right.platform = true;
      } else right.feat = 'shoal';
      if (state === 'walled' || state === 'walled rail') t.levee = true;
      if (state === 'rail' || state === 'walled rail') left.rail = t.rail = true;
      if (state === 'storm') t.elev = 1;
    }
    if (state === 'thinned' || (['herd', 'shoal'].includes(name) && level === 2)) t.stock = 0;
    if (name === 'platform' || name === 'rig' || state === 'platform') t.platform = true;
    if (name === 'levee') t.levee = true;
    if (name === 'ruin') t.find = name;
    const stop = name === 'station' || name === 'storehouse';
    if (stop || ['rail', 'train', 'tunnel'].includes(name) || (name === 'forest' && state === 'rail')) {
      land(left);
      land(right);
      left.rail = true;
      t.rail = !stop;
      right.rail = state !== 'terminus';
      if (state === 'bend' || state === 'junction') {
        const branch = st.list.find(t => t.q === 0 && t.r === 1);
        land(branch).rail = true;
        if (state === 'bend') right.rail = false;
      }
      if (state === 'gate') {
        for (const n of S.nbrs(st, t)) land(n);
        right.elev--;
        t.levee = 1;
      }
    }
    if (['river', 'wheel', 'dam'].includes(name)) {
      land(left);
      land(right);
      left.river = t.river = right.river = true;
      left.down = right.from = t.i;
      t.from = left.i;
      t.down = right.i;
      if (name === 'river' && level === 2) left.elev++;
    }
    // A drowned land site is removed. A reactor leaves a contaminated
    // footprint, including on its neighbours. A sea site rides the rise.
    const lost = state === 'flood' && DEFS[name] && !S.atSea({ type: name, tile: t });
    if (name === 'reactor' && (lost || state === 'meltdown')) {
      for (const n of st.list) Object.assign(n, { waste: true, poll: 1 });
    }
    if (DEFS[name] && !lost && state !== 'meltdown') {
      if (DEFS[name].drains && name !== 'umine' && name !== 'dredge') t.ore = 100;
      for (const key in DEFS[name].inp) st.res[key] = (st.keep[key] || 0) + 100;
      const active = !['idle', 'wrecked', 'storm'].includes(state) && (state !== 'flood' || sea);
      const staged = t.b;
      t.b = Object.assign(staged || {}, {
        id: 1,
        type: name,
        found: state === 'old foundations',
        level,
        tile: t,
        out: state === 'spent' ? 0 : state === 'partial' ? 0.4 : +active,
        status: state === 'wrecked' ? 'wreck' : state === 'idle' || state === 'storm' ? state : 'ok',
        workers: 0,
        cap: 0,
        storm: +(state === 'storm'),
        res: active ? 4 : 0,
        lit: active,
        wreck: state === 'wrecked',
      });
      if (stop) t.b.eff = state === 'no power' ? 1 : level;
      if (name === 'pub') t.b.eff = state === 'no power' ? 1 : state === 'no fuel' ? Math.min(2, level) : level;
      if (!staged) st.bld.push(t.b);
      if (name === 'pad') {
        st.pad = t.b;
        const step = state === 'empty' ? -1 : COMP_ORDER.includes(state) ? COMP_ORDER.indexOf(state) : COMP_ORDER.length;
        COMP_ORDER.forEach((key, i) => {
          if (i <= step) Object.assign(st.ship.comp[key], { done: true, progress: 1, got: { ...COMPONENTS[key].cost } });
        });
        if (state === 'extra seats') st.ship.seats = S.SHIP.maxSeats;
      }
    }
    if (state === 'pollution') t.poll = 0.85;
    if (state === 'scar') t.scar = true;
    if (state === 'cleanup') Object.assign(t, { poll: 0.65, heal: 12 });
    if (state === 'treated scar') Object.assign(t, { poll: S.POLLUTE.scarFloor, scar: true });
    if (state === 'fire') t.burn = 5;
    if (EVENTS[state]?.decision) {
      if (state === 'richvein') t.ore = 500;
      st.dilemma = { id: state, ti: t.i, expires: st.t + 60, secs: 60 };
    }
    if (state === 'smoke' || state === 'controlled' || state === 'escaped')
      Object.assign(t, { burn: 12, ctl: state !== 'smoke', escaped: state === 'escaped' });
    if (state === 'tended' || state === 'controlled') {
      land(left);
      left.b = { id: 2, type: 'camp', tile: left, level: 1, out: 0 };
      st.bld.push(left.b);
    }
    if (state === 'fresh ash' || state === 'cold ash' || state === 'shoots') {
      land(t);
      t.ash = S.ASH.secs * (state === 'fresh ash' ? 1 : state === 'cold ash' ? 0.5 : 0.03);
    }
    if (state === 'storm' || state === 'drought') st.fx[state] = true;
    if (state === 'flood') {
      t.flooded = true;
      if (t.feat !== 'shoal' && t.feat !== 'oil' && t.feat !== 'nodules') t.feat = null;
      st.sea = t.elev + 0.7;
    }
    const waterfront = name === 'coast' || name === 'dock' || name === 'boat';
    if (waterfront && state === 'storm') st.surge = S.SURGE;
    buildWorld();
    if (waterfront || name === 'surge') seaVis = st.sea + st.surge;
    // Continue the shallow seabed beyond the seven actual tiles. Otherwise
    // the unconnected horizon wall is visible through the transparent sea.
    part(world, 'hex', Ground.top('sea2'), 28, 0.02, 28, 0, Math.min(-0.032, topY(t) - 0.032), 0).castShadow = false;
    time = 0;
    if (crossing) migrateSchool(crossing);
    if (name === 'forest' && state === 'cleared') {
      markWorked(t, 'felled');
      decorate(t);
    }
    heat = Math.min(1, Math.pow(st.warm / 70, 0.8));
    stormK = state === 'storm' ? 1 : 0;
    const end = state === 'bend' ? st.list.find(t => t.q === 0 && t.r === 1) : right;
    const service = { people: state === 'passengers' || state === 'mixed', goods: state !== 'passengers' };
    trains = name === 'train' && !t.flooded ? [train([left, t, end], 1.8, service)] : [];
    ship = null;
    if (name === 'trader') {
      const boat = shipModel();
      if (state === 'at anchor') boat.children[0].morphTargetInfluences[0] = 1;
      boat.position.y = st.sea * H;
      world.add(boat);
    }
    folk = [];
    if (name === 'people') {
      const m = folkMeshes();
      folk = FOLK.tones.map((tone, i) => ({
        stand: true,
        x: (i - 1.5) * 0.19,
        y: topY(t),
        z: 0,
        ph: i,
        turn: 0.2 * i,
        talk: true,
        tone: i,
      }));
      m.tunic.count = m.rest.count = folk.length;
      FOLK.tones.forEach((tone, i) => m.tunic.setColorAt(i, new THREE.Color(tone)));
      m.tunic.instanceColor.needsUpdate = true;
    }
    cam.target.set(
      0,
      Math.max(topY(t), st.sea * H) +
        (name === 'pad' || t.terrain === 'peak' || (name === 'habitat' && level === 3) ? 0.76 : name === 'people' ? 0.12 : 0.31),
      0,
    );
    if (crossing) {
      cam.target.x = (crossing.from.x + crossing.to.x) / 2;
      cam.target.z = (crossing.from.z + crossing.to.z) / 2;
    }
    if (t.b) {
      const v = model(t.b);
      v.kind = name;
      // Start with a completed building. A fresh boat at level zero would
      // otherwise refit on frame one and nearly vanish in a still portrait.
      if (v.dock || v.reef) setPips(v);
      if (v.dock) t.v.dockDirty = false;
      v.born = 1;
      views.set(t.b.id, v);
    }
  }
  let playing = true,
    rotate = false,
    phase = 0;
  function draw(dt) {
    hudT = -1;
    if (launching) {
      // Loop the production ascent before its end-of-game dialog takes over.
      phase += dt;
      if (phase > 3.5) return show('pad', +$('stage').value, 'launch', $('quality').value);
    }
    cam.theta = (+$('yaw').value * Math.PI) / 180 - dt * 0.04;
    cam.phi = ((90 - +$('pitch').value) * Math.PI) / 180;
    cam.dist = +$('zoom').value;
    frameBody(last + dt * 1000);
    const info = renderer.info.render;
    $('metrics').textContent = info.calls + ' draws · ' + info.triangles.toLocaleString('en-US') + ' triangles';
    return { frames: PERF.frames, calls: info.calls, triangles: info.triangles, ...renderer.info.memory };
  }
  function show(name, level = 1, state, quality = 'balanced') {
    if (!Object.hasOwn(catalog, name) || level < 1 || level > catalog[name]) throw Error('Unlisted model or stage');
    $('subject').value = name;
    choices(name);
    $('stage').value = level;
    if (state) $('condition').value = state;
    $('quality').value = quality;
    if (!$('condition').value || !$('quality').value) throw Error('Unknown condition or tier');
    gfxAt = GFX.findIndex(([k]) => k === quality);
    syncGfx();
    fixture(name, +level, $('condition').value);
    phase = 0;
    if (state === 'repaired') {
      // Exercise the production visibility reset on the same model.
      const b = st.bld[0];
      b.wreck = true;
      draw(0);
      b.wreck = false;
      draw(0);
      for (let i = 0; i < 4; i++) draw(0.09);
    }
    const sample = draw(0);
    if (name === 'pad' && state === 'launch') startLaunch(st.pad);
    return sample;
  }
  function update() {
    show($('subject').value, +$('stage').value, $('condition').value, $('quality').value);
  }
  $('subject').onchange = () => show($('subject').value, 1, null, $('quality').value);
  for (const id of ['stage', 'condition', 'quality']) $(id).onchange = update;
  for (const id of ['yaw', 'pitch', 'zoom']) $(id).oninput = () => draw(0);
  for (const [id, step] of [
    ['prevModel', -1],
    ['nextModel', 1],
  ])
    $(id).onclick = () => {
      const s = $('subject');
      s.selectedIndex = (s.selectedIndex + step + s.length) % s.length;
      s.onchange();
    };
  $('motion').onclick = () => {
    playing = !playing;
    $('motion').textContent = playing ? 'Pause' : 'Play';
  };
  $('spinModel').onclick = () => {
    rotate = !rotate;
    $('spinModel').textContent = rotate ? 'Hold angle' : 'Rotate';
  };
  const params = new URLSearchParams(location.search);
  for (const id of ['yaw', 'pitch', 'zoom']) if (params.has(id)) $(id).value = params.get(id);
  show(params.get('model') || 'habitat', Number(params.get('level') || 1), params.get('state'), params.get('quality') || 'balanced');
  if (params.has('still')) $('motion').click();
  if (params.has('clean')) panel.style.display = 'none';
  let prev = performance.now(),
    angle = 0;
  function loop(now) {
    const dt = Math.min(0.1, (now - prev) / 1000);
    prev = now;
    if (rotate) {
      angle += dt * 20;
      if (angle >= 1) {
        $('yaw').value = (+$('yaw').value + Math.floor(angle)) % 360;
        angle %= 1;
      }
    }
    if (playing || rotate) draw(playing ? dt : 0);
    requestAnimationFrame(loop);
  }
  window.studio = {
    catalog,
    show,
    draw,
    decision: () => decisionView?.id,
    subject: () => views.get(1)?.kind,
    damaged: () => !!views.get(1)?.rubble?.visible,
    harbor: () => {
      const v = views.get(1);
      if (v?.dock) return { rail: v.dock.rail, wall: v.dock.wall };
      if (v?.reef) return { reefed: v.reef[0], scale: v.g.scale.x };
    },
    conditions: () => Array.from($('condition').options, o => o.value),
  };
  requestAnimationFrame(loop);
}
