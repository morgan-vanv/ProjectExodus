// Tidefall rules, version 9. Pure logic, no DOM. Exposes globalThis.Sim.
(function (G) {
  const R = 6,
    SEA = 3; // land radius, and the rings of open sea beyond it
  // Each map is a shape and a larder. `land` is what the ground and the sea hold there: a pair is a range, and each new
  // island draws its own number from it. `plenty` and `scarce` say the same thing to the player before they choose.
  const MAPS = {
    island: {
      name: 'Lone island',
      blurb: 'One mountain, one long river, forest to the shore. The high ground is the middle.',
      plenty: 'Forest, meadow and fresh water',
      scarce: 'Nothing in particular: the fair start',
      land: {
        herd: [3, 4],
        vein: [3, 5],
        coal: [2, 4],
        shoal: { shore: 4, sea: 6 },
        reef: 2, // wild reefs in the shallows
        nodules: 3, // fields of ore on the deep bed, charted by Deep survey
        oil: { land: 2, sea: 3 },
        river: [9, 12],
        startVeins: 2,
      },
    },
    archipelago: {
      name: 'Archipelago',
      blurb: 'A small home island and a scatter of islets. The room you need is across the water, and power does not cross it.',
      plenty: 'Fish, and oil under the sea',
      scarce: 'Hills and herds: the second vein is across the water',
      land: {
        herd: [1, 2],
        vein: [3, 4],
        coal: [2, 3],
        shoal: { shore: 7, sea: 10 },
        reef: 2,
        nodules: 4, // short of veins at home: the deep bed makes up for it
        oil: { land: 1, sea: 5 },
        river: [3, 5],
        startVeins: 1,
        veinsApart: true,
      },
    },
    crescent: {
      name: 'Crescent',
      blurb: 'A broken ring around a lagoon. The high ground is the rim, with sea on both sides of it.',
      plenty: 'Fish in the lagoon, and marsh on its shore',
      scarce: 'Meadow and herds: food comes from the water',
      land: {
        herd: [1, 2],
        vein: [3, 4],
        coal: [2, 3],
        shoal: { shore: 4, sea: 4, lagoon: 7 },
        reef: 3, // the lagoon is a reef's water
        nodules: 2,
        oil: { land: 1, sea: 3 },
        river: [5, 7],
        marsh: [4, 6],
        startVeins: 2,
      },
    },
    ridge: {
      name: 'The Spine',
      blurb: 'One long ridge. Nowhere is far from the shore, and nowhere is wide.',
      plenty: 'Ore, coal, stone and herds',
      scarce: 'Meadow and fish: food walks on four legs',
      land: {
        herd: [5, 6],
        vein: [5, 6],
        coal: [4, 5],
        shoal: { shore: 2, sea: 3 },
        reef: 1,
        nodules: 2,
        oil: { land: 2, sea: 2 },
        river: [3, 5],
        startVeins: 2,
      },
    },
  };
  const LAGOON = 5; // on the Crescent, sea this near the middle is the lagoon
  const DIRS = [
    [1, 0],
    [1, -1],
    [0, -1],
    [-1, 0],
    [-1, 1],
    [0, 1],
  ];
  const key = (q, r) => q + ',' + r;
  function rand(st) {
    let t = (st.rng = (st.rng + 0x6d2b79f5) >>> 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  // Stocks. Each appears on screen only once the research that makes it is known.
  const RES = {
    food: { name: 'Food', cap: 150 },
    timber: { name: 'Timber', cap: 150 },
    stone: { name: 'Stone', cap: 150, tech: ['masonry'] },
    ore: { name: 'Ore', cap: 150, tech: ['mining'] },
    steel: { name: 'Steel', cap: 150, tech: ['smelting'] },
    elec: { name: 'Electronics', cap: 150, tech: ['electronics'] },
    oil: { name: 'Crude oil', cap: 150, tech: ['drilling'] },
    fuel: { name: 'Fuel', cap: 150, tech: ['charcoal'] },
    helium: { name: 'Helium', cap: 150, tech: ['survey'] },
    uranium: { name: 'Uranium', cap: 150, tech: ['fission'] },
    propellant: { name: 'Propellant', cap: 150, tech: ['cryo'] },
    know: { name: 'Knowledge', cap: Infinity },
  };
  const RKEYS = Object.keys(RES);
  const PRIORITIES = ['Off', 'Low', 'Normal', 'High'];

  const LAND = ['meadow', 'barren', 'forest', 'hill'];
  const decked = t => !!(t && t.platform && t.flooded);
  const atSea = b => DEFS[b.type].on[0] === 'water' || decked(b.tile); // a site the sea cannot drown
  // jobs, need (power), rates and warm are all per level.
  const DEFS = {
    habitat: {
      name: 'Habitat',
      cost: { timber: 50 },
      need: 1,
      needBy: [0, 0, 1], // only a tower draws power
      on: LAND,
      blurb:
        'A cottage for four, a block for ten, a tower for twenty. More rooms beside fresh water, forest and other homes, and most of all beside the sea, which is the first ground the sea takes. People are slow to move into a home that is poor to live in.',
    },
    farm: {
      name: 'Farm',
      cost: { timber: 40 },
      jobs: 2,
      out: 'food',
      on: ['meadow', 'forest'],
      blurb:
        'Feeds the colony. Best by a river, which gives it twice what a pond does; the sea gives it nothing. Its soil wears out unless a pasture stands beside it.',
    },
    pasture: {
      name: 'Pasture',
      cost: { timber: 30 },
      jobs: 1,
      out: 'food',
      on: ['meadow'],
      blurb:
        'Goes on a herd. Half as much food again as a farm, for as long as you keep the herd, and more beside fresh water: a river gives it twice what a pond does. A farm beside a pasture never wears out its soil.',
    },
    dock: {
      name: 'Fishing dock',
      short: 'Dock',
      cost: { timber: 50 },
      jobs: 1,
      out: 'food',
      on: LAND,
      blurb: 'On the shore. Fishes every shoal beside it without emptying them.',
    },
    boat: {
      name: 'Fishing boat',
      short: 'Boat',
      cost: { timber: 80 },
      jobs: 2,
      out: 'food',
      on: ['water'],
      tech: 'boats',
      blurb:
        'Anchors on a shoal and works it. This is how you reach the fish a dock cannot. The sea cannot drown it. Warm or polluted water means thin nets.',
    },
    well: {
      name: 'Oil well',
      foul: [0.6, 2],
      warm: 0.004,
      drains: true,
      machines: true,
      short: 'Oil well',
      cost: { steel: 80, stone: 40 },
      jobs: 6,
      need: 1,
      out: 'oil',
      on: LAND,
      tech: 'drilling',
      blurb: 'Pumps crude from an oil seep. A refinery turns it into more fuel than anything else can. It pollutes the ground around it.',
    },
    rig: {
      name: 'Oil rig',
      foul: [0.5, 2],
      warm: 0.005,
      drains: true,
      machines: true,
      short: 'Oil rig',
      cost: { steel: 100, elec: 60 },
      jobs: 10,
      out: 'oil',
      on: ['water'],
      tech: 'offshore',
      blurb:
        'Stands on an offshore platform over oil. Powers itself, and gives more than any well. It seeps into the water, and now and then it spills.',
    },
    dredge: {
      name: 'Sea-bed dredge',
      foul: [0.6, 2], // the dirtiest thing at sea: silt and metal in the water two tiles round
      drains: true,
      machines: true,
      short: 'Dredge',
      cost: { steel: 120, elec: 40 },
      jobs: 6,
      need: 4,
      out: 'ore',
      on: ['water'],
      tech: 'survey',
      blurb:
        'Stands on an offshore platform over a nodule field on the deep bed, and drags up its ore until the field is gone. Rich, and the dirtiest thing at sea: it pollutes the water two tiles round, kelp beside it dies, and a reef beside it bleaches.',
    },
    camp: {
      name: 'Foresters camp',
      short: 'Forester',
      cost: { timber: 40 },
      jobs: 2,
      out: 'timber',
      on: LAND,
      blurb:
        'Works every forest tile beside it: the best three count in full, so put it where the forest is thick. The camp never runs out, but forest that is worked without rest thins to half and gives half; left alone, it grows back. For a lot of timber at once, fell a forest tile by hand.',
    },
    tidal: {
      name: 'Tidal mill',
      source: true,
      short: 'Tidal mill',
      cost: { timber: 100 },
      top: 1,
      on: ['water'],
      tech: 'boats',
      blurb:
        'Stands in the shallows and turns with the tide: steady power, no crew, no smoke. It gives most where open water meets dry land. If the coast moves inland it keeps turning, for much less. It cannot be upgraded.',
    },
    dam: {
      name: 'Dam',
      source: true,
      short: 'Dam',
      cost: { stone: 400, steel: 100 },
      landmark: true,
      on: LAND,
      tech: 'dams',
      blurb:
        'Closes the river for a great deal of clean power. The tile upstream drowns into a pond, with anything on it. The pond holds fresh water through any dry spell.',
    },
    oilplant: {
      name: 'Oil-fired plant',
      foul: [0.45, 2],
      warm: 0.024,
      fire: { p: 40, f: 24 / 60 },
      source: true,
      short: 'Oil plant',
      cost: { steel: 400, stone: 150 },
      landmark: true,
      jobs: 4,
      on: LAND,
      tech: 'drilling',
      blurb: 'Burns fuel for forty power a level. Nothing else heats the world as fast.',
    },
    reactor: {
      name: 'Reactor',
      source: true,
      short: 'Reactor',
      cost: { steel: 800, elec: 600, stone: 400 },
      landmark: true,
      jobs: 20,
      on: LAND,
      tech: 'fission',
      blurb:
        'Sixty power a level from a trickle of uranium, with no smoke at all. It must have fresh water beside it. If the water fails for long, or the sea reaches it, it melts down and poisons the ground around it for good.',
    },
    fusion: {
      name: 'Fusion reactor',
      source: true,
      short: 'Fusion',
      cost: { steel: 1500, elec: 1200 },
      landmark: true,
      jobs: 20,
      on: LAND,
      tech: 'fusion',
      blurb:
        'A hundred and fifty power a level from a trickle of helium. No smoke, no water, nothing to melt. The helium is the same helium the ship flies on.',
    },
    umine: {
      name: 'Uranium mine',
      foul: [0.5, 2],
      digs: true,
      drains: true,
      short: 'Uranium',
      cost: { steel: 600, elec: 200 },
      landmark: true,
      jobs: 10,
      need: 2,
      out: 'uranium',
      deck: true, // over a star that sank, it stands on an offshore platform
      on: [...LAND, 'peak'],
      tech: 'fission',
      blurb:
        'Digs the uranium out of a fallen star, until it is gone. On land it stands in the crater; over a star that sank, on an offshore platform.',
    },
    plantation: {
      name: 'Tree plantation',
      short: 'Plantation',
      cost: { timber: 60 },
      jobs: 2,
      out: 'timber',
      cool: 0,
      on: ['meadow'],
      tech: 'forestry',
      blurb:
        'A timber farm on open meadow: rows of trees grown for the saw, within reach of a river or a pond. Timber without touching the forest: more than a camp makes, more again for each tile of river or pond beside it (a river counts double), and more for every plantation beside it. It is a crop, not a forest: it does not cool the world, and it dies with its soil.',
    },
    grove: {
      name: 'Engineered grove',
      short: 'Grove',
      cost: { timber: 80, elec: 40 },
      jobs: 2,
      need: 4,
      out: 'timber',
      cool: 0.0018,
      on: LAND,
      tech: 'biotech',
      blurb:
        "A greenhouse for trees, bred to grow fast and drink carbon. It goes on any ground, even bare or scarred, and pollution outside does not reach it, but it needs power. Three times a plantation's timber, and each level cools the world nearly twice as much as a tile of old forest. A lab beside it tunes the growth.",
    },
    pub: {
      name: 'Pub',
      cost: { timber: 80 },
      jobs: 4,
      need: 1,
      needBy: [0, 1, 1],
      on: LAND,
      tech: 'commons',
      blurb:
        'Somewhere to go after work. While it has food to serve, every site with a crew beside it makes +75%, and the habitats it serves are happier. A storehouse it touches carries it to everything that storehouse links, and a station carries it to everything in its range. It eats 30 food a minute, as much as five people. With Urbanism it becomes a tavern (+125%, 60 food, 1 power); with Arcologies, a festival hall (+200%) that reaches two tiles (120 food and 6 fuel). A site takes only its best one.',
    },
    sawmill: {
      name: 'Sawmill',
      cost: { timber: 80 },
      jobs: 3,
      service: true,
      on: LAND,
      tech: 'carpentry',
      blurb:
        'Every foresters camp, plantation and grove it touches makes +50% timber for each level of the sawmill. A camp beside it also wastes less, so its forest thins half as fast, and a kiln it touches makes +25% fuel. It needs a crew. A storehouse carries the timber bonus to the sites around the storehouse too.',
    },
    crane: {
      name: 'Crane',
      cost: { timber: 60, steel: 40 },
      jobs: 3,
      service: true,
      on: LAND,
      tech: 'construction',
      blurb:
        'Every mine, quarry, coal mine, uranium mine and deep drill it touches makes +50% for each level of the crane. A smelter it touches makes +25%. It needs a crew, so put it among your diggings.',
    },
    mill: {
      name: 'Mill',
      cost: { timber: 90 },
      jobs: 3,
      service: true,
      on: LAND,
      tech: 'rotation',
      blurb:
        'Every farm and pasture it touches makes +50% food for each level of the mill. A biofuel still it touches makes +25%. It needs a crew, so put it among your fields.',
    },
    wheel: {
      name: 'Water wheel',
      source: true,
      short: 'Wheel',
      cost: { timber: 60 },
      top: 1,
      on: LAND,
      blurb:
        'Clean power for the sites beside it, on the river only: two near the head of the river, and up to four further down where more water runs. Stops when the river runs dry. One wheel to a tile: it cannot be upgraded.',
    },
    lab: {
      name: 'Lab',
      cost: { timber: 80 },
      jobs: 4,
      jobsBy: [4, 8, 16],
      need: 1,
      needBy: [1, 4, 9],
      out: 'know',
      on: LAND,
      blurb:
        'Produces knowledge for research, the same amount for every person working in it. A crew of 4, then 8, then 16. Needs a power source beside it, and a great deal more power with each level: 1, then 4, then 9.',
    },
    storehouse: {
      name: 'Storehouse',
      cost: { timber: 70 },
      need: 1,
      needBy: [0, 1, 1],
      on: LAND,
      blurb:
        'Holds 150 more of every stock. Every producer touching it makes ×1.35, and every site touching it counts as a neighbour of every other. With Rail it becomes a warehouse (holds 400, ×1.7, takes 1 power, joins others by track, and is a stop people can ride to); with Logistics, a logistics hub that holds 1,000.',
    },
    mine: {
      name: 'Mine',
      foul: [0.35, 1],
      digs: true,
      machines: true,
      cost: { timber: 60 },
      jobs: 3,
      need: 1,
      hand: true,
      out: 'ore',
      on: ['hill'],
      tech: 'mining',
      blurb:
        'Goes on an ore vein or a coal seam, and nowhere else. On a vein it digs 20 ore a minute a level for as long as it stands: a vein does not run out. On a seam it is a coal mine, and digs fuel until the seam is gone. The first level is dug by hand; each level above it needs power. Makes more for every rock tile around it that nothing else is digging.',
    },
    drill: {
      name: 'Deep drill',
      foul: [0.4, 1],
      short: 'Deep drill',
      digs: true,
      machines: true,
      cost: { steel: 1000, elec: 500 },
      landmark: true,
      jobs: 12,
      need: 20,
      out: 'ore',
      on: ['hill'],
      tech: 'arc',
      blurb:
        'Cuts ore from far below any hill, vein or no vein, and more of it than a mine: the only way to ore where there is no vein. It takes a crew of twelve and twenty power for every level.',
    },
    smelter: {
      name: 'Smelter',
      foul: [0.5, 2],
      warm: 0.004,
      machines: true,
      cost: { timber: 50, ore: 60 },
      jobs: 6,
      out: 'steel',
      inp: { ore: 0.45, fuel: 9 / 60 },
      on: LAND,
      tech: 'smelting',
      blurb: 'Burns fuel to smelt ore into steel. Wants a mine and a fuel maker beside it. Pollutes the ground around and below it.',
    },
    arc: {
      name: 'Electric smelter',
      foul: [0.3, 1],
      machines: true,
      short: 'Arc',
      cost: { steel: 120, elec: 60 },
      jobs: 10,
      need: 4,
      out: 'steel',
      inp: { ore: 0.45 },
      on: LAND,
      tech: 'arc',
      blurb: 'Smelts ore with power alone: no fuel, no smoke. Needs a great deal of power beside it.',
    },
    factory: {
      name: 'Electronics works',
      short: 'Electronics',
      foul: [0.5, 2],
      warm: 0.001,
      machines: true,
      cost: { steel: 400, stone: 150 },
      landmark: true,
      jobs: 20,
      need: 2,
      out: 'elec',
      inp: { steel: 0.15, ore: 0.15 },
      on: LAND,
      tech: 'electronics',
      blurb: 'Steel and ore into electronics. Wants what it uses made next door (a smelter, a mine) and a lab beside it.',
    },
    kiln: {
      name: 'Charcoal kiln',
      foul: [0.15, 1],
      warm: 0.004,
      short: 'Kiln',
      cost: { timber: 50 },
      jobs: 2,
      top: 1,
      out: 'fuel',
      inp: { timber: 0.5 },
      on: LAND,
      tech: 'charcoal',
      blurb:
        'Burns timber down to fuel: 30 timber for 12 fuel a minute, and more of both the better it is placed. Best with a foresters camp beside it. It cannot be upgraded: for more charcoal, build more kilns, and find the timber for them.',
    },
    pit: {
      name: 'Coal mine',
      foul: [0.6, 2],
      warm: 0.003,
      digs: true,
      drains: true,
      machines: true,
      short: 'Coal mine',
      cost: { timber: 60 },
      jobs: 3,
      need: 1,
      hand: true,
      out: 'fuel',
      on: ['hill'],
      tech: 'mining',
      blurb:
        'A mine on a coal seam. It digs fuel straight out of the ground until the seam is gone: more than a kiln, with nothing to feed it. The first level is dug by hand; each level above it needs power. A crane boosts it. Cheap, dense and filthy.',
    },
    burner: {
      name: 'Steam engine',
      short: 'Steam engine',
      foul: [0.25, 1],
      warm: 0.01,
      fire: { p: 8, f: 6 / 60 },
      source: true,
      cost: { timber: 40, ore: 50 },
      jobs: 2,
      on: LAND,
      tech: 'steam',
      blurb: 'Eight power a level for the sites beside it, burning fuel. Works anywhere, and smokes.',
    },
    turbine: {
      name: 'Wind turbine',
      source: true,
      deck: true,
      short: 'Turbine',
      cost: { steel: 60, elec: 30 },
      on: LAND,
      tech: 'wind',
      blurb:
        'Clean power for the sites beside it. Stronger the higher it stands, and as strong as it gets on an offshore platform. It stops when the wind drops.',
    },
    refinery: {
      name: 'Refinery',
      foul: [0.8, 3],
      warm: 0.012,
      machines: true,
      cost: { steel: 350, stone: 200 },
      landmark: true,
      jobs: 10,
      need: 2,
      out: 'fuel',
      inp: { oil: 1 },
      on: LAND,
      tech: 'drilling',
      blurb: 'Cracks crude oil into fuel, faster than anything else. Among the dirtiest things you can build.',
    },
    still: {
      name: 'Biofuel still',
      foul: [0.15, 1],
      warm: 0.002,
      short: 'Biofuel',
      cost: { timber: 60, steel: 60 },
      jobs: 6,
      need: 1,
      out: 'fuel',
      inp: { food: 40 / 60 },
      on: LAND,
      tech: 'forestry',
      blurb:
        'Turns food into fuel: 40 food for 16 fuel a minute a level, and more of both the better it is placed. Clean, and it works anywhere. It eats the harvest.',
    },
    quarry: {
      name: 'Quarry',
      foul: [0.2, 1],
      digs: true,
      machines: true,
      short: 'Quarry',
      cost: { timber: 60 },
      jobs: 3,
      need: 1,
      hand: true,
      out: 'stone',
      on: ['hill'],
      tech: 'masonry',
      blurb:
        'Cuts stone from the hills, for as long as you like. The first level is cut by hand; each level above it needs power. Makes more for every rock tile around it that nothing else is digging.',
    },
    bore: {
      name: 'Deep bore',
      foul: [0.2, 1],
      warm: 0.001,
      digs: true,
      drains: true,
      machines: true,
      short: 'Bore',
      cost: { steel: 120, elec: 20 },
      jobs: 10,
      need: 2,
      out: 'helium',
      on: ['peak'],
      tech: 'survey',
      blurb:
        'Drills a peak for the helium trapped under it. Only a bore or a uranium mine can stand on a peak, and it needs power beside it.',
    },
    greenhouse: {
      name: 'Industrial greenhouse',
      short: 'Greenhouse',
      cost: { steel: 120, stone: 60, elec: 20 },
      jobs: 4,
      need: 1,
      warmNeed: true, // its power need follows the warming: see powerNeed
      out: 'food',
      on: LAND,
      tech: 'greenhouses',
      blurb:
        'A great deal of food under glass, on any open ground. It likes what a farm likes: fresh water, a pasture, a mill, and farms and greenhouses beside it. Soil, dry spells and warming do not touch its crop, but cooling it takes power: 1 a level, 2 past the tipping point, 3 past the point of no return.',
    },
    station: {
      name: 'Station',
      cost: { timber: 80, steel: 40 },
      on: LAND,
      tech: 'rail',
      need: 1,
      needBy: [0, 1, 2],
      hand: true, // with no power it works as a halt
      blurb:
        'The heart of a town. Habitats in its range hold more and count as beside each other, and a pub in its range serves all of them. People who live within a walk of a station can ride to any site in range of another stop on the same track: a station, or a working warehouse. Its range and what it gives grow with its level. A line reaches ten tiles of track until Logistics.',
    },
    substation: {
      name: 'Substation',
      deck: true,
      short: 'Substation',
      cost: { steel: 60, elec: 10 },
      on: LAND,
      tech: 'substations',
      blurb:
        'Joins every power source and every site within its reach into one sub-grid. Its reach is its level in tiles, and it carries 10, 20 or 30 power. Every other substation within six tiles is cabled to it, and the whole web is one grid: you pay steel by the tile for the cable to the nearest. No more power crosses the grid than the weakest substation on the way can carry. It can stand on an offshore platform, to bring power ashore.',
    },
    treat: {
      name: 'Treatment works',
      short: 'Treatment',
      cost: { stone: 350, steel: 300, elec: 150 },
      landmark: true,
      jobs: 10,
      need: 6,
      on: LAND,
      tech: 'treatment',
      blurb:
        'Catches part of the pollution from the sites around it before it reaches the ground. Every site within two tiles pollutes 40% less, 55% at level 2 and 70% at level 3. It cleans nothing that is already polluted.',
    },
    hole: {
      name: 'Miniature black hole',
      short: 'Black hole',
      cost: { steel: 2000, elec: 1500, helium: 500, uranium: 500 },
      landmark: true,
      unique: true,
      top: 1,
      need: 100,
      on: LAND,
      tech: 'singularity',
      blurb:
        'A caged singularity that swallows whatever the stores cannot hold. While it has its 100 power, no stock has a limit: nothing stands idle for a full store, and the score climbs for as long as the colony does. Only one can be built. If the power fails the limits come back, and what was over them is kept but not added to.',
    },
    capture: {
      name: 'Carbon capture',
      cost: { stone: 500, steel: 800, elec: 500 },
      landmark: true,
      jobs: 10,
      need: 6,
      cool: 0.012,
      on: LAND,
      tech: 'capture',
      blurb:
        'Pulls heat-trapping gas out of the sky: one level cools like twelve forests, and it is the only cooling strong enough to turn a runaway world. It needs a great deal of power, and steam power beside it undoes most of its work.',
    },
    pump: {
      name: 'Sea pump',
      cost: { stone: 60, steel: 80, elec: 30 },
      jobs: 2,
      need: 3,
      on: LAND,
      tech: 'pumps',
      blurb:
        'Keeps its own tile and every tile beside it dry against a sea up to a level higher, for as long as it has power and a crew. When it stops, the sea comes straight back.',
    },
    cryo: {
      name: 'Propellant plant',
      foul: [0.3, 1],
      machines: true,
      short: 'Propellant',
      cost: { steel: 150, elec: 40 },
      jobs: 20,
      need: 3,
      out: 'propellant',
      inp: { fuel: 0.3, helium: 0.1 },
      on: LAND,
      tech: 'cryo',
      blurb: 'Chills fuel and helium into propellant, the only thing that will lift a ship. Wants a bore and a fuel maker beside it.',
    },
    pad: {
      name: 'Launch pad',
      cost: { stone: 200, steel: 150 },
      jobs: 24,
      need: 3,
      on: ['hill'],
      tech: 'rocketry',
      unique: true,
      blurb: 'High ground only. Its crew hauls stock into the ship and assembles it.',
    },
  };
  const BUILD_ORDER = [
    'boat',
    'well',
    'rig',
    'dredge',
    'habitat',
    'farm',
    'pasture',
    'dock',
    'camp',
    'wheel',
    'lab',
    'storehouse',
    'hole',
    'station',
    'pub',
    'sawmill',
    'crane',
    'mill',
    'greenhouse',
    'substation',
    'tidal',
    'dam',
    'kiln',
    'burner',
    'oilplant',
    'reactor',
    'fusion',
    'plantation',
    'grove',
    'umine',
    'mine',
    'drill',
    'pit',
    'quarry',
    'smelter',
    'arc',
    'factory',
    'turbine',
    'refinery',
    'still',
    'bore',
    'cryo',
    'capture',
    'treat',
    'pump',
    'pad',
  ];
  // Lists and tables read off the definitions above, so a site is described in one place.
  const typesWith = flag => Object.keys(DEFS).filter(k => DEFS[k][flag]);
  const tableOf = flag => Object.fromEntries(typesWith(flag).map(k => [k, DEFS[k][flag]]));
  const SOURCES = typesWith('source'); // makes power
  const DIGS = typesWith('digs'); // works rock: one beside another takes the rock the other would have had
  const DRAINS = typesWith('drains'); // empties the deposit under it
  const DECK = typesWith('deck'); // a land site that can also stand on an offshore platform (the oil rig stands only there)
  const FIRE = tableOf('fire'); // engines that burn fuel: power a level, fuel a second a level
  // Fuel, a second for each level. Each way of making it has its own price: charcoal eats timber, biofuel eats the harvest,
  // coal eats a seam that runs out, and oil (OIL) fouls everything near it.
  const FUEL = {
    kiln: 12 / 60,
    pit: 20 / 60,
    still: 16 / 60,
    smelter: 9 / 60, // what a smelter burns
  };
  // Converters: what each makes a second a level before anything multiplies it. A converter's input follows its output:
  // whatever multiplies what it makes multiplies what it takes by as much, so nothing is made from nothing.
  const TURNS = { kiln: FUEL.kiln, still: FUEL.still, smelter: 0.26, arc: 0.26, factory: 0.2, cryo: 0.2 };
  const FOULS = tableOf('foul'); // what a working site fouls: [how badly its own tile, at level 1; how many tiles around it]
  // Two numbers and no more: things that work beside each other give a quarter (NEAR), and a catalyst (the mill, the
  // sawmill, the crane) lifts what it was built for by half (LIFT).
  const NEAR = 25,
    LIFT = 50;
  // Sites that make nothing themselves and lift a whole kind of work around them: what each lifts, by how much a level, and the one site that gains a quarter beside it.
  const CATALYST = {
    sawmill: {
      lifts: ['camp', 'plantation', 'grove'],
      pct: LIFT,
      what: 'timber site',
      none: 'foresters camp, plantation or grove',
      side: 'kiln',
    },
    crane: {
      lifts: ['mine', 'quarry', 'pit', 'umine', 'drill'],
      pct: LIFT,
      what: 'digging site',
      none: 'mine, quarry, coal mine or drill',
      side: 'smelter',
    },
    mill: {
      lifts: ['farm', 'pasture', 'greenhouse'],
      pct: LIFT,
      what: 'farm, pasture or greenhouse',
      none: 'farm, pasture or greenhouse',
      side: 'still',
    },
  };
  const PUB = { food: 30 / 60, lift: 75, mood: 0.1, moodMax: 0.4 };
  // Homes. Three sizes, each with one rule of its own: a cottage loves the land; a block counts the homes beside it in
  // full, where a cottage counts them at half; a tower draws power, and needs Urbanism. What the land and the neighbours
  // give a home is multiplied by its size, so the best ground is worth building tall on.
  // How a home is to live in is its own: what stands at its door, for and against (`comfort`). A home is good, poor or
  // bad by the sum. That only ever touches who arrives: people come to a poor home half as fast, to a bad one a quarter
  // as fast and only until it is half full. Nobody moves out or leaves the island because of it.
  const HOME = {
    names: ['Cottage', 'Block', 'Tower'],
    rooms: [4, 10, 20],
    top: 'apartments', // the project a tower needs
    comfort: { forest: 0.1, water: 0.05, sea: 0.05, pub: 0.2, town: 0.05, industry: -0.1, bare: -0.1, foul: -0.3, dark: -0.4 },
    poor: -0.05,
    bad: -0.2,
    tell: 90, // seconds before the same cause is spoken of again
    pace: { good: 1, poor: 0.5, bad: 0.25 },
    fill: { good: 1, poor: 1, bad: 0.5 },
  };
  // the pub's three tiers: what the crews in reach gain, how far it reaches, what it eats and burns a second, and the project that unlocks it
  const PUB_TIERS = [
    { name: 'Pub', lift: 75, reach: 1, food: 30 / 60, fuel: 0, tech: null },
    { name: 'Tavern', lift: 125, reach: 1, food: 60 / 60, fuel: 0, tech: 'guilds' },
    { name: 'Festival hall', lift: 200, reach: 2, food: 120 / 60, fuel: 6 / 60, tech: 'apartments' },
  ];
  const pubAt = b => Math.min(b.level, b.eff || b.level); // the tier a pub is working at: lower than its level with no power, or no fuel
  const pubT = level => PUB_TIERS[Math.max(1, Math.min(3, level)) - 1]; // food a second a level; percent for crews beside it; mood for each habitat beside one
  const REACTOR = { p: 60, u: 0.04, grace: 45 }, // u: a crater of 100 runs a level 2 reactor about 20 minutes, so uranium is a budget
    FUSION = { p: 150, u: 0.012 };
  const FILL_ORDER = [
    'farm',
    'pasture',
    'dock',
    'boat',
    'greenhouse',
    'pub',
    'sawmill',
    'crane',
    'mill',
    'well',
    'rig',
    'dredge',
    'burner',
    'oilplant',
    'reactor',
    'fusion',
    'plantation',
    'grove',
    'umine',
    'camp',
    'kiln',
    'lab',
    'mine',
    'drill',
    'pit',
    'quarry',
    'smelter',
    'arc',
    'factory',
    'refinery',
    'still',
    'bore',
    'cryo',
    'capture',
    'treat',
    'pump',
    'pad',
  ];
  const INDUSTRY = ['well', 'burner', 'kiln', 'pit', 'mine', 'quarry', 'smelter', 'factory', 'refinery', 'cryo'];
  const MACHINE = {
    types: typesWith('machines'),
    slots: 2,
    slotsOf: ty => Math.max(2, Math.round((DEFS[ty].jobs || 0) / 4)),
    power: 1,
    cost: { elec: 15, steel: 10 },
    growth: 1.15,
  };
  const ARRIVE = 4,
    RATIONS = 50; // who moves into the first habitat, and the food they bring
  // A forest that is worked thins, down to a floor, and grows back when it is left alone: a camp is endless, and gives
  // less the harder its forest is pressed. A working sawmill beside the camp wastes less of each tree.
  const THIN = { rate: 0.0008, floor: 0.5, sawmill: 0.5 };
  // Fire as a cycle (#126). Forest beside a foresters camp is tended and never catches. Burnt forest is ash for `secs`: a
  // farm or plantation on it makes `crop` times as much, and left unbuilt beside forest it seeds itself when the ash is
  // spent. A wildfire tile warms the world `wild`, a controlled burn `ctl`, which gets away in a dry spell `escape` of the time.
  const ASH = { secs: 300, crop: 2, wild: 0.5, ctl: 0.25, escape: 0.5, seed: 0.05 };
  // Soil under a farm wears while it is worked. A pasture beside the farm keeps it. Fresh water beside it brings it back:
  // a river twice as fast as a pond.
  const SOIL = { wear: 0.0012, river: 0.0008, pond: 0.0004 };
  // What fresh water beside it adds to anything that grows in open ground (a farm, a plantation), a tile: a river gives
  // twice what a pond does, and the sea gives nothing.
  const WATERED = { river: 50, pond: 25 };
  const SEASIDE = 2, // rooms a level for a home beside the sea: twice what a pond gives, and the first ground the sea takes
    CAMP_TILE = 0.02, // timber a second a camp takes from a full stand of forest beside it, a level
    PLANTATION = 0.1, // timber a second from a plantation, at its first level: more than a camp makes, on meadow that could have been fields
    HERD_FOOD = 0.4; // food a second from a pasture on a full herd, a level: half as much again as a farm
  const WOOD = 120,
    FELL = 0.75,
    GROW = 0.001,
    SAPLING = 1 / 3, // a stand thinner than this is saplings: it grows at half the pace
    WALL = 1.2;
  const CROWD = 1.25;
  // Who likes whom. [a, b, percent a level, what a says, what b says]. A missing last entry means only a gains.
  const PAIRS = [
    ['farm', 'pasture', NEAR, 'manure from the pasture', 'fodder from the farms'],
    ['farm', 'farm', NEAR, 'fields together'],
    ['greenhouse', 'greenhouse', NEAR, 'greenhouses together'],
    ['greenhouse', 'farm', NEAR, 'fields beside the glass', 'glass beside the fields'],
    ['greenhouse', 'pasture', NEAR, 'manure from the pasture', 'fodder from the greenhouse'],
    ['dock', 'habitat', NEAR, 'a market at the door'],
    ['dock', 'dock', NEAR, 'a working waterfront'],
    ['boat', 'dock', NEAR, 'lands its catch at the dock', 'boats landing their catch'],
    ['boat', 'boat', NEAR, 'boats working together'],
    ['camp', 'sawmill', LIFT, 'a working sawmill'],
    ['plantation', 'sawmill', LIFT, 'a working sawmill'],
    ['grove', 'sawmill', LIFT, 'a working sawmill'],
    ['plantation', 'plantation', NEAR, 'rows together'],
    ['grove', 'lab', NEAR, 'a lab tuning the growth'],
    ['kiln', 'sawmill', NEAR, 'offcuts from a working sawmill'],
    ['mine', 'crane', LIFT, 'a working crane'],
    ['quarry', 'crane', LIFT, 'a working crane'],
    ['umine', 'crane', LIFT, 'a working crane'],
    ['drill', 'crane', LIFT, 'a working crane'],
    ['smelter', 'crane', NEAR, 'ore hoisted straight in by a working crane'],
    ['farm', 'mill', LIFT, 'a working mill'],
    ['greenhouse', 'mill', LIFT, 'a working mill'],
    ['pasture', 'mill', LIFT, 'a working mill'],
    ['still', 'mill', NEAR, 'chaff from a working mill'],
    ['factory', 'lab', NEAR, 'a lab next door', 'instruments from the works'],
    ['lab', 'lab', NEAR, 'labs together'],
    ['lab', 'habitat', NEAR, 'minds nearby'],
    ['pad', 'storehouse', NEAR, 'a yard beside the pad'],
    ['pad', 'smelter', NEAR, 'a yard beside the pad'],
    ['pad', 'factory', NEAR, 'a yard beside the pad'],
  ];
  // What it uses, made next door. A site that turns one stock into another, or burns one, does a quarter better for each
  // neighbour that makes what it takes: a smelter beside a mine, a kiln beside a camp, an engine beside a refinery. It
  // runs one way, from the maker to the user, and nobody keeps a list: it is read off what each site uses and makes.
  const USES = Object.fromEntries(
    Object.keys(DEFS)
      .map(k => [k, [...Object.keys(DEFS[k].inp || {}), ...(DEFS[k].fire ? ['fuel'] : []), ...(k === 'reactor' ? ['uranium'] : [])]])
      .filter(e => e[1].length),
  );
  for (const [user, stocks] of Object.entries(USES))
    for (const stock of stocks)
      for (const maker of Object.keys(DEFS))
        if (DEFS[maker].out === stock && maker !== user) PAIRS.push([user, maker, NEAR, `${RES[stock].name.toLowerCase()} made next door`]);
  const LIKES = {};
  for (const [a, b, pct, ta, tb] of PAIRS) {
    (LIKES[a] = LIKES[a] || []).push({ of: b, pct, text: ta });
    if (tb && a !== b) (LIKES[b] = LIKES[b] || []).push({ of: a, pct, text: tb });
  }
  // Clusters. Three or more touching sites of one family (touching directly, or through a storehouse) become a named
  // cluster. Every member then counts every other member as a neighbour, at half strength if they do not touch,
  // and the family's first perk applies. At five the second perk applies.
  const FAMILIES = {
    fields: {
      name: 'Fields',
      types: ['farm', 'pasture', 'greenhouse', 'mill'],
      tiers: [
        { name: 'Breadbasket', perk: 'a dry spell takes nothing from its fields' },
        { name: 'Granary', perk: 'the colony can store 300 more food' },
      ],
    },
    homes: {
      name: 'Homes',
      types: ['habitat', 'pub', 'station'],
      tiers: [
        { name: 'Village', perk: 'one more room a level in every home of it' },
        { name: 'Town', perk: 'children arrive a third sooner, and people are happier' },
      ],
    },
    learning: {
      name: 'Learning',
      types: ['lab'],
      tiers: [
        { name: 'Campus', perk: 'a power source beside one of its labs reaches them all' },
        { name: 'Academy', perk: 'every finished project hands back 15% of its knowledge' },
      ],
    },
    metal: {
      name: 'Metal',
      types: ['mine', 'quarry', 'umine', 'drill', 'dredge', 'smelter', 'arc', 'factory', 'crane'],
      tiers: [
        { name: 'Ironworks', perk: 'it uses a quarter less ore, steel and fuel' },
        { name: 'Foundry', perk: 'it pollutes the ground half as much' },
      ],
    },
    fuel: {
      name: 'Fuel and timber',
      types: ['camp', 'sawmill', 'plantation', 'grove', 'kiln', 'pit', 'well', 'rig', 'refinery', 'still'],
      tiers: [
        { name: 'Fuelworks', perk: 'steam engines beside it burn a third less' },
        { name: 'Depot', perk: 'it warms the world a quarter less' },
      ],
    },
    power: {
      name: 'Power',
      types: ['wheel', 'tidal', 'dam', 'burner', 'oilplant', 'turbine', 'reactor', 'fusion'],
      tiers: [
        { name: 'Power station', perk: 'its sources share their power: a site beside one can draw on them all' },
        { name: 'Grand station', perk: 'every source in it gives a quarter more' },
      ],
    },
    restore: {
      name: 'Restoration',
      types: ['treat', 'capture', 'pump'],
      tiers: [
        { name: 'Restoration works', perk: 'its treatment works catch a quarter more, and its carbon capture cools a quarter more' },
        { name: 'Sanctuary', perk: 'and half as much again' },
      ],
    },
    launch: {
      name: 'Launch',
      types: ['bore', 'cryo', 'pad'],
      tiers: [
        { name: 'Launch complex', perk: 'ship parts are built a quarter faster' },
        { name: 'Spaceport', perk: 'its propellant plants use a quarter less helium' },
      ],
    },
    sea: {
      name: 'Sea',
      types: ['dock', 'boat'],
      tiers: [
        { name: 'Harbour', perk: 'red tide does not cut its catch' },
        { name: 'Fleet', perk: 'warm seas do not thin its catch' },
      ],
    },
  };
  const FAM_OF = {};
  for (const [k, f] of Object.entries(FAMILIES)) for (const ty of f.types) FAM_OF[ty] = k;
  const CLUSTER_AT = [3, 5],
    FAR = 0.5;
  // Growing a site is worth more than building a second one: output by level, against 1, 2, 3 crews.
  // Good neighbours count for half as much again as their listed worth.
  const LEVELUP = [1, 2, 3, 4],
    ADJ = 1,
    HUB = 0.35,
    CLUSTER_X = [1.25, 2],
    BASE = 0.8; // neighbour bonuses are stated whole; a storehouse multiplies by 35% a level; a cluster by a quarter, then double; a site on its own makes four-fifths of its plain figure, so that what stands around it is what makes it strong
  const MAXLVL = 3,
    UP_GROWTH = 2,
    LANDMARK_GROWTH = 1.5, // a landmark already costs more than one store holds, so its levels grow more gently
    WIDE_GROWTH = 1.1,
    NODULES = { ore: 600, rate: 40 / 60 }, // a field on the deep bed, and what a dredge drags up a second, a level (ocean step 4, #143)
    OIL = { well: 0.6, rig: 1.2, fuel: 2.5 }, // crude a second from a well and from a rig, a level; fuel a second from a refinery, a level, which takes 1 crude a second. The dirtiest fuel is the richest by far.
    STORE_BY = [150, 400, 1000]; // what one storehouse, warehouse or logistics hub adds to the room for every stock. With nothing built, a stock holds 150.

  // The lanes of the tree. Three of them are the game's three answers to the rising sea; the other two serve all three.
  const BRANCHES = { society: 'People', hold: 'Hold the sea', cool: 'Cool the world', industry: 'Power and industry', space: 'Leave' };
  const ERA_GOODS = [40, 60, 80, 120, 200, 300], // what a project of each era costs in goods, in all
    RARE = ['helium', 'propellant', 'uranium'],
    FREE_ERA = 2; // a project given whole, by a ruin or by scholars, is never from later than this era
  const ERAS = ['Settlement', 'Fuel and iron', 'Steel', 'Industrial', 'Departure', 'Horizon'];
  // Each project costs knowledge and some of what the era before it makes.
  // Research is laid out like a map: `era` is the column, `side` the lane, `row` the place within the lane.
  // Every prerequisite sits in an earlier column. Goods costs do the rest of the gating, so few projects need two parents.
  // What a project changes besides what it unlocks, said once: `gives` is a list of [what you get, the detail]: a figure where there is one, otherwise the name of the thing gained, and `now`
  // works the same change out for the colony as it stands. The research panel shows both.
  const sitesOf = (st, ...types) => st.bld.filter(b => !types.length || types.includes(b.type));
  const howMany = (k, one, many) => `${k} ${k === 1 ? one : many || one + 's'}`;
  const TECH = {
    carpentry: {
      name: 'Carpentry',
      era: 0,
      side: 'industry',
      row: 0,
      pre: [],
      pay: ['timber'],
      blurb:
        'Unlocks the sawmill: with a crew, every foresters camp it touches makes +50% timber for each level of the sawmill, and thins its forest half as fast.',
    },
    rotation: {
      name: 'Crop rotation',
      era: 0,
      side: 'cool',
      row: 0,
      pre: [],
      pay: [],
      blurb: 'Unlocks the mill: with a crew, every farm and pasture it touches makes +50% food for each level of the mill.',
    },
    charcoal: {
      name: 'Charcoal',
      era: 0,
      side: 'industry',
      row: 0,
      pre: [],
      pay: [],
      blurb: 'Unlocks the charcoal kiln, which turns timber into fuel.',
    },
    mining: {
      name: 'Mining',
      era: 0,
      side: 'industry',
      row: 1,
      pre: [],
      pay: ['timber'],
      gives: [['Ore veins and coal seams', 'shown under the hills']],
      blurb: 'Shows the ore veins and coal seams under the hills, and unlocks the mine and the coal mine.',
    },
    boats: {
      name: 'Seafaring',
      era: 1,
      side: 'society',
      row: 0,
      pre: ['carpentry'],
      pay: ['timber'],
      blurb:
        'Unlocks the fishing boat, which works the open sea and cannot be drowned, and the tidal mill: steady power from the shallows, for as long as the coast stays where it is.',
    },
    replant: {
      name: 'Replanting',
      era: 1,
      side: 'cool',
      row: 0,
      pre: ['rotation'],
      pay: ['timber'],
      blurb: 'Plant saplings on open ground. They take a long time to become forest.',
    },
    steam: {
      name: 'Steam power',
      era: 1,
      side: 'industry',
      row: 0,
      pre: ['charcoal'],
      pay: ['fuel'],
      blurb: 'Unlocks the steam engine: power anywhere, from fuel.',
    },
    smelting: {
      name: 'Smelting',
      era: 1,
      side: 'industry',
      row: 1,
      pre: ['charcoal', 'mining'],
      pay: ['fuel', 'ore'],
      blurb: 'Unlocks the smelter, which burns fuel and ore into steel.',
    },
    masonry: {
      name: 'Masonry',
      era: 1,
      side: 'industry',
      row: 2,
      pre: ['mining'],
      pay: [], // the way to stone asks no goods: a colony short of timber can still reach it
      gives: [['Level 2', 'for every site, built in stone: a home becomes a block']],
      blurb: 'Unlocks the quarry, and stone. With stone, every site can be raised to a second level, and a cottage to a block.',
    },
    construction: {
      name: 'Construction',
      era: 2,
      side: 'society',
      row: 0,
      pre: ['smelting', 'masonry'],
      pay: ['steel', 'stone'],
      gives: [['Level 3', 'for every site, built in steel']],
      now: st => {
        const k = sitesOf(st).filter(b => b.level === 2).length;
        return k ? `${howMany(k, 'site')} at level 2 could go up now.` : 'None of your sites is at level 2 yet.';
      },
      blurb: 'Every site can be raised to a third level, built in steel.',
    },
    landcare: {
      name: 'Land care',
      era: 2,
      side: 'cool',
      row: 0,
      pre: ['replant'],
      pay: ['timber', 'food'],
      blurb: 'Terrace farms onto the hills, and irrigate bare, dry ground near water into meadow.',
    },
    electronics: {
      name: 'Electronics',
      era: 2,
      side: 'industry',
      row: 0,
      pre: ['construction'],
      pay: ['steel'],
      blurb: 'Unlocks the electronics works.',
    },
    drilling: {
      name: 'Oil',
      era: 2,
      side: 'industry',
      row: 1,
      pre: ['steam', 'smelting'],
      pay: ['steel'],
      gives: [['Oil', 'shown under the land']],
      blurb:
        'Finds the oil under the land, and unlocks the oil well, the refinery and the oil-fired plant: more than twice a steam engine, and far dirtier.',
    },
    earthworks: {
      name: 'Earthworks',
      era: 2,
      side: 'hold',
      row: 2,
      pre: ['smelting', 'masonry'],
      pay: ['stone', 'steel'],
      blurb: 'Move earth: sea walls, and ground raised or lowered.',
    },
    waterworks: {
      name: 'Waterworks',
      era: 2,
      side: 'hold',
      row: 4,
      pre: ['earthworks'],
      pay: ['stone'],
      blurb: 'Move water: channels and ponds, and marsh drained into open ground. A spring can be tapped.',
    },
    rocketry: {
      name: 'Rocketry',
      era: 3,
      side: 'space',
      row: 0,
      pre: ['substations'],
      pay: ['steel', 'elec'],
      blurb: 'Unlocks the launch pad and the hull.',
    },
    medicine: {
      name: 'Medicine',
      blurb:
        'Children arrive sooner when there is room and food. The crew of a site that pollutes its own ground no longer works the worse for it, and homes no longer lose rooms to polluted ground or to industry next door.',
      gives: [
        ['Faster births', 'children arrive sooner when there is room and food'],
        ['Hardy crews', 'a crew works as well on ground its own site pollutes'],
        [
          'Clean homes',
          'homes keep their rooms on polluted ground and beside industry, and industry at the door no longer makes a home poor',
        ],
      ],
      era: 3,
      side: 'society',
      row: 1,
      pre: ['commons', 'waterworks'],
      pay: ['food', 'stone'],
    },
    wind: {
      name: 'Wind power',
      era: 3,
      side: 'cool',
      row: 1,
      pre: ['electronics'],
      pay: ['elec'],
      blurb: 'Unlocks the wind turbine, built from steel and electronics.',
    },
    automation: {
      name: 'Automation',
      era: 4,
      side: 'industry',
      row: 1,
      pre: ['substations'],
      pay: ['elec', 'steel'],
      blurb: 'Machines can take over the heavy work, and the ship can find its own way: unlocks navigation.',
    },
    offshore: {
      name: 'Offshore platforms',
      era: 3,
      side: 'industry',
      row: 0,
      pre: ['drilling', 'electronics'],
      pay: ['steel', 'elec'],
      gives: [['Sea-bed oil', 'shown under the open water']],
      blurb:
        'Finds the oil under the sea bed. Build a platform on open water: an oil rig, a wind turbine or a substation can stand on it, and later a dredge or a uranium mine.',
    },
    propulsion: {
      name: 'Propulsion',
      gives: [
        ['+25%', 'the catch of every fishing boat: they range further'],
        ['Twice as often', 'the trading ship comes'],
      ],
      era: 4,
      side: 'space',
      row: 1,
      pre: ['rocketry'],
      pay: ['elec', 'steel'],
      blurb:
        'Unlocks the propulsion system. Engines for everything that floats, too: boats range further and the trading ship comes twice as often.',
    },
    survey: {
      name: 'Deep survey',
      era: 3,
      side: 'industry',
      row: 4,
      pre: ['substations'],
      pay: ['elec'],
      gives: [
        ['Helium', 'shown under the peaks'],
        ['Peak cutting', 'peaks can be lowered, not only hills'],
        ['Falling stars', 'seen a minute before they land, on the tile they will hit'],
        ['Nodule fields', 'charted on the deep sea bed, for a dredge on a platform'],
      ],
      blurb:
        'Finds the helium trapped under the peaks, and unlocks the deep bore to reach it. Peaks can be lowered to hills. The surveyors chart the deep bed beyond the shallows, where fields of ore lie for a dredge, and watch the sky too: a falling star is seen a minute before it lands.',
    },
    lifesupport: {
      name: 'Life support',
      gives: [['Sealed growing', 'farms grow through an eclipse, and a dry spell takes nothing from them']],
      era: 4,
      side: 'space',
      row: 2,
      pre: ['rocketry', 'greenhouses'],
      pay: ['elec', 'food'],
      blurb:
        'Unlocks life support. What keeps a crew alive in the dark keeps a field alive too: farms grow through an eclipse, and a dry spell takes nothing from them.',
    },
    arc: {
      name: 'Deep industry',
      era: 4,
      side: 'industry',
      row: 0,
      pre: ['substations', 'survey'],
      pay: ['steel', 'elec'],
      blurb:
        'Unlocks the electric smelter, steel with no fuel and no smoke, and the deep drill: ore without end from under any hill, for a great deal of power and a large crew.',
    },
    pumps: {
      name: 'Sea pumps',
      era: 3,
      side: 'hold',
      row: 2,
      pre: ['waterworks', 'electronics'],
      pay: ['steel', 'stone'],
      blurb: 'Unlocks the sea pump, which holds a stretch of coast dry for as long as it runs.',
    },
    capture: {
      name: 'Carbon capture',
      era: 5,
      side: 'cool',
      row: 0,
      pre: ['climate', 'treatment'],
      pay: ['elec', 'steel'],
      blurb: 'Unlocks the carbon capture plant: strong, steady cooling for a great deal of power.',
    },
    seeding: {
      name: 'Cloud seeding',
      era: 5,
      side: 'cool',
      row: 1,
      pre: ['climate', 'cryo'],
      pay: ['elec', 'propellant'],
      gives: [['Cloud seeding', 'burn propellant to hold the warming still for five minutes']],
      blurb: 'Burn propellant to hold the warming still for five minutes. The same propellant the ship needs.',
    },
    forestry: {
      name: 'Forestry',
      era: 2,
      side: 'cool',
      row: 3,
      pre: ['replant', 'carpentry'],
      pay: ['timber'],
      blurb: 'Unlocks the tree plantation, timber without felling, and the biofuel still, the clean way to fuel.',
    },
    biotech: {
      name: 'Biotechnology',
      era: 4,
      side: 'cool',
      row: 4,
      pre: ['forestry', 'greenhouses'],
      pay: ['elec', 'food'],
      blurb: 'Unlocks the engineered grove: three times the timber, and more cooling than old forest.',
    },
    logistics: {
      name: 'Logistics',
      blurb:
        'Moving things and people at scale. A warehouse can be upgraded to a logistics hub, which reaches two tiles and turns spare power into output. A station can be upgraded to a terminus, and a rail line carries people any distance.',
      era: 5,
      side: 'industry',
      row: 2,
      pre: ['automation', 'fission'],
      pay: ['steel', 'elec'],
      gives: [
        ['Logistics hub', 'a warehouse upgrade: two tiles of reach, and spare power becomes output'],
        ['Terminus', 'a station upgrade: three tiles of range, and its homes hold double'],
        ['Long-distance travel', 'people ride a rail line any distance'],
      ],
    },
    singularity: {
      name: 'Singularity containment',
      era: 5,
      know: 4000, // the last project of all asks more than its era
      side: 'space',
      row: 0,
      pre: ['fusion'],
      all: true, // it follows everything: no other project may be left undone
      cost: { elec: 400, helium: 200, uranium: 200 },
      gives: [['No storage limits', 'every stock can grow without end, so the score can too']],
      blurb: 'The last project: it needs every other one first. Unlocks the miniature black hole, which takes the limit off every store.',
    },
    fusion: {
      name: 'Fusion',
      era: 5,
      side: 'industry',
      row: 1,
      pre: ['fission', 'cryo'],
      pay: ['elec', 'helium'],
      blurb: 'Unlocks the fusion reactor: the most power there is, on helium.',
    },
    dams: {
      name: 'Hydroelectrics',
      gives: [['×2', 'power from water wheels and tidal mills']],
      era: 3,
      side: 'hold',
      row: 2,
      pre: ['waterworks', 'electronics'],
      pay: ['stone', 'steel'],
      blurb:
        'Unlocks the dam: five times a water wheel, and a pond behind it that no dry spell empties. Everything the water turns gives twice the power it did: wheels, tidal mills, and the dam with them.',
    },
    reefs: {
      name: 'Sea gardens',
      era: 3,
      side: 'cool',
      row: 2,
      pre: ['boats', 'landcare'],
      pay: ['timber', 'food'],
      blurb:
        'Tend the sea as you tend the land. Plant kelp in the shallows: it cools like half a forest, takes no land, breaks down what pollutes the water around it, spreads by itself, and docks and boats beside it catch more. Sink a reef in open water: a shoal that survives warm seas twice as long as a wild one, a nursery for the shoals beside it, and shelter from storms for the shore.',
    },
    fission: {
      name: 'Fission',
      era: 4,
      side: 'industry',
      row: 2,
      pre: ['survey', 'substations'],
      pay: ['elec', 'steel'],
      gives: [['Uranium', 'found in every crater the falling stars have left, and every star that sank']],
      blurb:
        'Shows what the falling stars really were: every crater, and every star that sank, holds uranium. Unlocks the uranium mine and the reactor.',
    },
    greenhouses: {
      name: 'Industrial greenhouses',
      era: 3,
      side: 'society',
      row: 0,
      pre: ['electronics', 'waterworks'],
      pay: ['steel'],
      blurb:
        'Unlocks the industrial greenhouse: a great deal of food under glass that no dry spell or warming touches. It likes what a farm likes, costs a lot to build, and draws more power the warmer the world gets.',
    },
    apartments: {
      name: 'Urbanism',
      era: 4,
      side: 'society',
      row: 0,
      pre: ['medicine'],
      pay: ['steel', 'stone'],
      gives: [
        ['Tower', 'a block can be raised to a tower: 20 rooms, and it draws 1 power'],
        ['Festival hall', 'a tavern upgrade: it reaches two tiles'],
      ],
      now: st => {
        const k = sitesOf(st, 'habitat').filter(b => b.level === 2).length;
        return k ? `${howMany(k, 'block')} could go up now.` : 'None of your homes is a block yet.';
      },
      blurb:
        'A block can be raised to a tower: twice the rooms on the same ground. A tower draws 1 power, and with none it is a bad home. A tavern can be raised to a festival hall.',
    },
    rail: {
      name: 'Rail',
      era: 2,
      side: 'industry',
      row: 3,
      pre: ['steam', 'smelting'],
      pay: ['steel'],
      gives: [['Warehouse', 'a storehouse upgrade: joined by track, warehouses work as one']],
      blurb:
        'A storehouse can be upgraded to a warehouse, which needs power. Lay track between warehouses, a tile at a time: joined, they work as one, and the longer the track the more everything on it makes. Also unlocks the station: the heart of a town, which joins the homes around it and carries their people to work along the same track.',
    },
    substations: {
      name: 'Substations',
      era: 3,
      side: 'industry',
      row: 2,
      pre: ['electronics'],
      pay: ['steel', 'elec'],
      blurb:
        'Unlocks the substation, which joins the power sources and sites within its reach into one sub-grid, and is cabled to every other within six tiles.',
    },
    drones: {
      name: 'Commuter drones',
      era: 5,
      side: 'society',
      row: 2,
      pre: ['propulsion', 'logistics'],
      pay: ['elec', 'steel'],
      gives: [['Island-wide commute', 'every site counts every home on the island as beside it']],
      now: st => `Your ${Math.floor(st.pop)} people could work at any site.`,
      blurb: 'Everyone can live anywhere. Every site counts every home on the island as beside it.',
    },
    simulacrum: {
      name: 'Digital simulacrum',
      era: 5,
      know: 2500, // dearer than anything but the last project: it retires a rule the whole colony was built around
      side: 'society',
      row: 3,
      pre: ['logistics', 'lifesupport'],
      cost: { elec: 300, steel: 300 },
      gives: [['A world of their own', 'no home is the worse for what stands around it']],
      now: st => {
        const k = sitesOf(st, 'habitat').filter(b => b.band && b.band !== 'good').length;
        return k ? `${howMany(k, 'home')} would be good homes at once.` : 'Every home you have is a good home already.';
      },
      blurb:
        'People live as much in a world they have made as in this one. Pollution, industry at the door and bare ground no longer make a home poor or cost it rooms. A tower still needs its power.',
    },

    treatment: {
      name: 'Waste treatment',
      gives: [
        ['Clean the ground', 'a land work: polluted ground cleaned a tile at a time'],
        ['100%', 'of what a site cost comes back when you remove it'],
        ['−25%', 'steel used by the electronics works'],
      ],
      era: 3,
      side: 'cool',
      row: 3,
      pre: ['waterworks', 'electronics'],
      pay: ['stone', 'steel'],
      blurb:
        'Unlocks the treatment works, which catches much of the pollution from the sites around it, and lets you clean polluted ground a tile at a time. Nothing is wasted: removing a site returns everything it cost, and the electronics works uses a quarter less steel.',
    },
    grid: {
      name: 'Wireless power grid',
      era: 5,
      side: 'industry',
      row: 0,
      pre: ['fission', 'automation'],
      pay: ['elec', 'steel'],
      gives: [['Island-wide power', 'it reaches every site, not only those beside a source']],
      blurb: 'Power reaches every site on the island, not only the ones beside a source.',
    },
    cryo: {
      name: 'Cryogenics',
      era: 4,
      side: 'space',
      row: 0,
      pre: ['rocketry', 'survey'],
      pay: ['elec', 'helium'],
      blurb: 'Unlocks the propellant plant. Charcoal will not lift a ship; only propellant will.',
    },
    commons: {
      name: 'Commons',
      era: 1,
      side: 'society',
      row: 1,
      pre: ['carpentry'],
      pay: ['timber', 'food'],
      gives: [
        ['2 tiles', 'people will walk to work, not one'],
        ['Better mood', 'every idle colonist lifts it a little'],
      ],
      blurb:
        'People with time to spare lift everyone: each idle colonist raises the mood a little. Unlocks the pub: crews beside it work better and homes beside it are happier. People will walk two tiles to work, not one.',
    },
    guilds: {
      name: 'Guilds',
      gives: [
        ['×2', 'how fast crews gain experience'],
        ['×3', 'what an experienced crew is worth'],
        ['+25%', 'for every working site beside a lab'],
        ['3 tiles', 'people will walk to work'],
        ['Tavern', 'a pub upgrade: it lifts the crews beside it by more'],
      ],
      era: 2,
      side: 'society',
      row: 2,
      pre: ['commons'],
      pay: ['food'],
      blurb:
        'Crews learn their trade twice as fast, and an experienced crew is worth three times what it was. A lab teaches its neighbours: every working site beside a lab makes a quarter more. People will walk three tiles to work, and a pub can be raised to a tavern.',
    },
    arcology: {
      name: 'Arcologies',
      gives: [
        ['½', 'the warming from each person who lives in a tower'],
        ['−20%', 'food eaten by them'],
      ],
      era: 5,
      side: 'society',
      row: 0,
      pre: ['apartments', 'greenhouses'],
      pay: ['steel', 'elec'],
      now: st => `${Math.round(towered(st) * 100)}% of your people live in lit towers.`,
      blurb: 'A tower that closes its own loops. Everyone who lives in a lit tower warms the world half as much and eats a fifth less.',
    },
    climate: {
      name: 'Climate science',
      era: 3,
      side: 'cool',
      row: 0,
      pre: ['wind', 'landcare'],
      pay: ['elec', 'timber'],
      gives: [
        ['+50%', 'cooling from every forest'],
        ['Forecast', 'the gauge shows the warming ten minutes ahead'],
        ['Weather', 'storms and cyclones are seen a minute off, with the ground they will reach'],
      ],
      now: st => {
        let f = 0;
        for (const t of st.tiles.values()) if (t.terrain === 'forest') f++;
        return f ? `You have ${howMany(f, 'forest tile')}.` : 'You have no forest left.';
      },
      blurb:
        'Every forest cools the world half as much again, and the gauge shows where the warming will stand in ten minutes. The way to carbon capture and cloud seeding.',
    },
  }; // What a project asks of the labs. Each era asks about two and a half times the last, so the tree outruns a few small
  // labs and has to be met with bigger ones. A project's goods are its own; its knowledge is its era's, unless it names one.
  const ERA_KNOW = [20, 50, 125, 300, 700, 1500];
  // What a project costs is not written on it. Knowledge goes by its era. Goods go by its era too: `pay` names which
  // goods (the materials of its own domain, all of them makeable before it), and the era's weight is split evenly
  // between them. A rare good (helium, propellant, uranium) counts five to one. Only the two last projects name a price.
  for (const t of Object.values(TECH)) {
    const pay = t.pay || [],
      each = pay.length ? ERA_GOODS[t.era] / pay.length : 0,
      goods = t.cost || Object.fromEntries(pay.map(r => [r, Math.round((RARE.includes(r) ? each / 5 : each) / 5) * 5]));
    t.cost = { know: t.know || ERA_KNOW[t.era], ...goods };
  }

  const LANES = ['society', 'hold', 'cool', 'industry', 'space'];
  // Projects that have been folded into others, and which one carries what each gave. A saved game that knew the old
  // one knows the new one; where the old one was only a second step, there is nothing to carry.
  const TECH_MOVED = {
    schooling: 'guilds',
    sanitation: 'medicine',
    hydro: 'dams',
    remediation: 'treatment',
    recycling: 'treatment',
    deepmine: 'arc',
    oilpower: 'drilling',
    biofuel: 'forestry',
    hsr: '',
  };

  // The ship is the lifeboat: every part, and the pad, costs no more of any one good than a colony with a single storehouse can hold.
  const COMPONENTS = {
    hull: { name: 'Hull', cost: { steel: 250, timber: 200 }, req: 'rocketry', time: 26 },
    fuel: { name: 'Propellant tanks', cost: { propellant: 200 }, req: 'cryo', time: 12 },
    propulsion: { name: 'Propulsion', cost: { steel: 200, elec: 100 }, req: 'propulsion', time: 24 },
    life: { name: 'Life support', cost: { steel: 100, elec: 100, food: 150 }, req: 'lifesupport', time: 20 },
    nav: { name: 'Navigation', cost: { elec: 150 }, req: 'automation', time: 18 },
  };
  const COMP_ORDER = Object.keys(COMPONENTS);
  const SHIP = { baseSeats: 16, seatCost: 40, seatStep: 8, maxSeats: 56, haul: 3 };

  // Weather is forecast and simply happens. Decisions wait for you. Every option costs something; the last one is always open,
  // and is what happens if you wait too long. Many point at a place on the map (st.dilemma.ti) and change it.
  // What an event asks for and gives grows with the colony, so a choice that mattered at ten people matters at fifty.
  // How long the island is left alone between events, in seconds: [least, and up to this much more]. About 30% fewer than there were.
  const EV_GAP = { first: 100, after: [100, 70], weather: [80, 55], then: 8 };
  const big = st => Math.max(1, Math.sqrt(st.pop / 16)); // ×2 at 64 people, ×3 at 144: it grows with the colony, but not past what its stores can hold
  // A boat of castaways is a boat: a few more aboard as the colony grows and its name travels, never more than fifteen.
  const boatload = st => Math.min(15, 4 + Math.floor(st.pop / 25));
  // for any message that points at something the colony may not be able to do yet: what it still has to learn
  const needs = (st, id) => (has(st, id) ? '' : ` That needs research: ${TECH[id].name}.`);
  const sc = (st, n) => Math.max(5, Math.round((n * big(st)) / 5) * 5);
  const CYCLONE = { chance: 0.25, reach: 8, foul: 0.4 }; // how likely after a storm in a tipped world; how far inland; what a wrecked works spills
  const HERD_NEAR = 5; // how near the colony a herd comes down to graze
  // Falling stars: their own clock, steady all game, whatever the weather or the warming. Each lands on a tile picked at
  // random, built on or not. On land it leaves a crater, in the water it sinks; either way it holds uranium, which only
  // Fission shows. Deep survey sees one coming a minute ahead; a launch pad can nudge it, for propellant.
  const STAR = { first: 300, gap: [360, 120], lead: 60, crater: 100, sunk: 150, reach: 2, nudge: { propellant: 20 } };
  const SURGE = 0.5; // how far a storm lifts the sea at its height: half a step of ground
  const RENOWN = 0.25; // what a renowned site makes more, for good. It also counts twice as a neighbour (#134)
  const TRADE = { reach: 4, off: 2, arc: Math.PI * 0.55 }; // a dock this near the ship's course can call it in; the course lies this far off the land and runs this far either side of where it comes from
  const RED_REACH = 4; // how far from its bloom a red tide cuts a catch
  // Remnants (#134): what the people before you left. How many of each lie on an island; how many caches are buried near a
  // ruin, and how near; how far apart the ruins and wrecks lie.
  const FINDS = { ruin: 2, wreck: 2, cache: 4, nearRuin: 3, near: 2, apart: 3 };
  // A wreck: a dock or boat this near can work it; left to the sea it is a reef this many seconds later; what salvage gives.
  const WRECK = { reach: 2, reef: 200, timber: 60, steel: 20 };
  // An event's tone: 'gift' is all upside (choose one), 'blow' is all downside (choose what it costs), otherwise a trade.
  const EVENTS = {
    rains: {
      name: 'Rains',
      good: true,
      warn: 'Clouds are building. Farms will do well.',
      now: 'Farms and pastures are thriving.',
      dur: 60,
      lead: 30,
      w: st => goodW(st) * 2,
      // the ground fills, and somewhere on a slope it breaks out: a spring to dig a pond or a channel from
      begin(st) {
        const spot = springSpot(st, st.bld.length ? st.bld[Math.floor(st.rnd() * st.bld.length)].tile : null);
        if (spot && markSpring(st, spot))
          st.events.push({
            type: 'note',
            kind: 'good',
            tile: spot,
            text: `The rains have opened a spring. ${LANDWORK.pond.name} or ${LANDWORK.channel.name} there to use it.`,
          });
      },
    },
    drought: {
      name: 'Dry spell',
      warn: 'The river is thinning. Ponds will hold.',
      now: 'The river is dry. Only the ponds give fresh water, and wheels stand still.',
      dur: 60,
      lead: 30,
      w: st => (st.warm > 25 ? st.warm / 14 : 0),
      end(st) {
        if (st.list.filter(liveForest).length >= 3 && st.list.some(t => tinder(st, t)) && st.rnd() < 0.6) st.ev.then = 'wildfire'; // tinder: forest nobody tends
      },
    },
    redtide: {
      name: 'Red tide',
      warn: 'The water off the river mouth is turning the colour of rust.',
      now: 'A bloom chokes the water off the river mouth. Docks and boats near it bring in half.',
      dur: 60,
      lead: 30,
      w: () => 0, // never on its own: it is what a slick on the river becomes when it reaches the sea
      plan: st => ({ ti: st.ev.thenAt ?? -1 }),
    },
    // A storm is weather you watch cross the island. While it passes the sea stands half a step higher, boats stay in
    // port and the wind turns every turbine hard. What it tests is what you built: low ground, sea walls.
    storm: {
      name: 'Storm',
      warn: 'A storm is coming in off the sea. Low ground by the water will be awash while it passes.',
      now: 'The sea is up and low ground is awash. Boats are in port. Turbines turn half as hard again.',
      dur: 50,
      lead: 15,
      fore: 60, // with Climate science it is seen this far off, and its track with it
      w: st => 10 + st.warm / 4, // the commonest thing that happens, and more so as the world warms
      plan: st => ({ ang: st.rnd() * Math.PI * 2 }),
      begin(st, a) {
        for (const b of st.bld) if (b.type === 'boat') b.storm = Math.max(b.storm, a.t);
      },
      end(st) {
        const walls = st.list.some(t => t.levee && !t.flooded);
        st.ev.then =
          st.tipped && st.rnd() < CYCLONE.chance + st.warm / 200
            ? 'cyclone'
            : walls && st.rnd() < 0.35
              ? 'levee'
              : st.rnd() < 0.35
                ? 'wreck'
                : null;
      },
    },
    // A cyclone follows a storm in a world that has tipped. It comes off the sea in a straight line and wrecks what it
    // crosses; high ground stops it. A wreck is not a loss: it keeps its level and is rebuilt for half its cost.
    cyclone: {
      name: 'Cyclone',
      warn: 'A cyclone is forming off the coast. It will come ashore in a straight line and stop at high ground.',
      now: 'The cyclone is ashore. Whatever it crosses is damaged.',
      dur: 24,
      lead: 15,
      fore: 60,
      w: () => 0, // never on its own: it follows a storm
      plan: st => cyclonePath(st),
      tick(st, dt, a) {
        const path = a.data.path,
          upTo = Math.min(path.length, Math.floor((1 - a.t / EVENTS.cyclone.dur) * (path.length + 1)));
        while ((a.data.done || 0) < upTo) wreckTile(st, st.list[path[(a.data.done = (a.data.done || 0) + 1) - 1]]);
      },
    },
    // Rare. The island goes dark for a minute: nothing grows in the fields, and every lab turns to the sky.
    eclipse: {
      name: 'Eclipse',
      warn: 'The moon is closing on the sun. For a minute nothing will grow in the fields.',
      now: 'The island is dark. Farms stand still, and the labs learn twice as fast from the sky.',
      dur: 60,
      lead: 30,
      fore: 90,
      w: st => (st.t > 600 && count(st, 'farm') ? 0.5 : 0),
    },
    calm: {
      name: 'Dead calm',
      warn: 'The wind is dropping.',
      now: 'Turbines stand still.',
      dur: 50,
      lead: 30,
      w: st => (st.tipped && count(st, 'turbine') ? 2 : 0), // only in a world that has tipped
    },

    // Things that simply happen, at a place, and leave something on the map.
    // Falling stars keep their own clock (`tickStars`). This entry is only for dev mode, which can bring one down at once.
    meteor: {
      name: 'A falling star',
      w: () => 0,
      setup: st => pickTile(st, t => starTile(st, t)) || false,
      strike(st, t) {
        landStar(st, t);
      },
    },
    herdcome: {
      name: 'A herd arrives',
      good: true,
      w: st => goodW(st),
      setup: st =>
        pickTile(
          st,
          t =>
            t.terrain === 'meadow' &&
            !t.flooded &&
            !t.b &&
            !t.feat &&
            !t.find &&
            !t.river &&
            !t.spring &&
            t.poll < 0.15 &&
            !nbrs(st, t).some(n => n && n.b && INDUSTRY.includes(n.b.type)) &&
            st.bld.some(b => hexDist(b.tile, t) <= HERD_NEAR),
        ) || false,
      strike(st, t) {
        t.feat = 'herd';
        t.stock = 1;
        st.events.push({ type: 'redraw', tile: t, pulse: true });
        st.events.push({
          type: 'note',
          kind: 'good',
          tile: t,
          text: 'A herd has come down to open meadow and means to stay. A pasture there will keep it.',
        });
      },
    },

    // A storm can leave a wreck in the shallows. It is a remnant like the old ones, with its choices on its tile, and it
    // turns to reef by itself if nobody works it in time.
    wreck: {
      name: 'A wreck offshore',
      good: true,
      w: () => 0, // never on its own: a storm leaves it
      setup: st => pickTile(st, t => wreckSpot(st, t)) || false,
      strike(st, t) {
        t.find = 'wreck';
        later(st, WRECK.reef, 'reef', t.i);
        st.events.push({ type: 'redraw', tile: t, pulse: true });
        st.events.push({
          type: 'note',
          kind: 'good',
          tile: t,
          text: `The storm has left a wreck in the shallows. A dock or boat within ${WRECK.reach} tiles can salvage it before the sea makes it a reef.`,
        });
      },
    },
    whales: {
      name: 'A pod offshore',
      good: true,
      tone: 'gift',
      decision: true,
      text: 'Whales are passing the marked water, slow and close in. They follow the fish.',
      w: st => (count(st, 'dock') + count(st, 'boat') ? goodW(st) * 1.5 : 0),
      setup: st => pickTile(st, t => t.terrain === 'sea' && !t.feat && !t.b && t.ring > R) || false,
      options: [
        {
          label: 'Hunt them',
          say: 'The fish scatter, and the colony does not feel good about it.',
          note: st =>
            `+${sc(st, 90)} food and +${sc(st, 30)} fuel from the oil. The fish scatter: docks and boats bring in a fifth less for two minutes, and the colony does not feel good about it.`,
          run(st) {
            give(st, 'food', sc(st, 90));
            give(st, 'fuel', sc(st, 30));
            addBuff(st, 'The hunt', 120, { dock: 0.8, boat: 0.8 }, -0.08);
          },
        },
        {
          label: 'Follow them to the fish',
          say: 'A small new shoal, far out. It needs a boat to work it.',
          note: 'A small new shoal is marked where they feed, far out. It needs a boat to work it.',
          run(st, t) {
            t.feat = 'shoal';
            t.stock = 0.5;
            st.events.push({ type: 'redraw', tile: t, pulse: true });
          },
        },
        {
          label: 'Watch them pass',
          say: '',
          note: 'Spirits lift for a while.',
          run(st) {
            addBuff(st, 'Whales offshore', 100, {}, 0.07);
          },
        },
      ],
    },
    blowout: {
      name: 'Blowout',
      tone: 'blow',
      decision: true,
      text: 'The marked rig has lost its well head. Crude is coming up faster than anyone can hold it.',
      w: st => (count(st, 'rig') ? 2 + st.warm / 25 : 0),
      setup: st => {
        const r = st.bld.filter(b => b.type === 'rig');
        return r.length ? r[Math.floor(st.rnd() * r.length)].tile : false;
      },
      options: [
        {
          label: 'Cap it',
          say: 'Nothing reaches the water.',
          cost: st => ({ steel: sc(st, 40) }),
          note: 'The rig is shut for a minute. Nothing reaches the water.',
          run(st, t) {
            if (t.b) t.b.storm = 60;
          },
        },
        {
          label: 'Burn it off',
          say: 'The rig keeps working and the sea stays clean.',
          note: 'The rig keeps working and the sea stays clean. The world warms.',
          run(st) {
            st.warm = Math.min(100, st.warm + 2.5);
          },
        },
        {
          label: 'Let it run',
          say: 'The rig keeps working. The shoals under the slick sicken.',
          note: 'The rig keeps working. A slick spreads over every tile within two of it, and the shoals there sicken.',
          run(st, t) {
            slick(st, t, 3.7, 0.7);
          },
        },
      ],
    },
    core: {
      name: 'The core runs hot',
      tone: 'blow',
      decision: true,
      text: 'A pump has seized in the marked reactor and the core is climbing. There are minutes, not hours.',
      w: st => (count(st, 'reactor') ? 0.5 : 0),
      setup: st => pickTile(st, t => t.b && t.b.type === 'reactor') || false,
      options: [
        {
          label: 'Flood the core',
          say: 'The reactor is saved and runs on.',
          cost: st => ({ steel: sc(st, 60), elec: sc(st, 40) }),
          note: 'New pumps and a great deal of water. The reactor is saved and runs on.',
          run() {},
        },
        {
          label: 'Stand back',
          say: 'The ground it poisons is lost for good.',
          note: 'The reactor melts down. Its tile and every tile beside it are poisoned for good.',
          run(st, t) {
            if (t.b && t.b.type === 'reactor') meltdown(st, t.b);
          },
        },
      ],
    },
    blight: {
      name: 'Blight',
      tone: 'blow',
      decision: true,
      text: 'A grey mould is on the leaves of the marked field, the most worn you have. It travels from field to field where they touch, and stops at a farm with a pasture beside it.',
      w: st => (count(st, 'farm') >= 2 ? 0.8 + st.warm / 25 : 0),
      setup: st => {
        const f = st.bld.filter(b => b.type === 'farm').sort((x, y) => x.tile.soil - y.tile.soil); // the most worn field first
        return f.length ? f[0].tile : false;
      },
      options: [
        {
          label: 'Burn the field',
          say: 'The blight ends there.',
          note: 'The marked farm is lost with everything growing in it. The blight ends there.',
          run(st, t) {
            const b = t.b;
            if (b) {
              st.stats.lostBuildings++;
              removeBuilding(st, b);
              st.events.push({ type: 'removed', b });
            }
            t.soil = 0.4;
          },
        },
        {
          label: 'Lime every field',
          say: 'The blight is stopped.',
          cost: st => ({ stone: sc(st, 20) }),
          need: st => (resKnown(st, 'stone') ? '' : 'Needs stone'),
          note: 'The blight is stopped. Farms work a fifth slower for a minute while it is done.',
          run(st) {
            addBuff(st, 'Liming the fields', 60, { farm: 0.8 });
          },
        },
        {
          label: 'Let it run its course',
          say: '',
          note: st =>
            `It runs through every farm that touches the marked one, field to field (${blighted(st, st.dilemma && st.list[st.dilemma.ti]).length} of them). Each loses a third of its soil. A farm with a pasture beside it is spared, and stops it.`,
          run(st, t) {
            for (const f of blighted(st, t)) {
              f.soil = Math.max(0.2, f.soil - 0.33);
              st.events.push({ type: 'redraw', tile: f, pulse: true });
            }
          },
        },
      ],
    },
    castaways: {
      name: 'A sail',
      good: true,
      decision: true,
      text: 'A boat of castaways has come in at the marked shore. They are hungry, and some are skilled. They will settle only where a good home has room for them.',
      w: st => goodW(st) * 2,
      setup: st => landing(st),
      options: [
        {
          label: 'Take them in',
          say: 'As many as your good homes have room for.',
          cost: st => ({ food: 15 * Math.max(1, settlers(st)) }),
          need: st => (settlers(st) ? '' : 'No good home has room for them'),
          note: st => `+${settlers(st)} people, into good homes with room. Every mouth adds to the warming.`,
          run(st) {
            st.pop += settlers(st);
            lodge(st);
          },
        },
        {
          label: 'Provision them and wave them on',
          say: 'Kindness is sometimes repaid.',
          cost: st => ({ food: sc(st, 30), timber: sc(st, 20) }),
          note: 'Nothing now. Kindness is sometimes repaid.',
          run(st) {
            later(st, 240, 'gift', -1);
          },
        },
        {
          label: 'Skilled hands only',
          say: 'The rest are turned away, and the colony remembers it.',
          note: 'A master of a trade settles: a mark of renown to give to any site. +2 people. The rest are turned away, and the colony remembers it.',
          run(st) {
            st.pop += 2;
            earnRenown(st, 'A master of a trade has settled');
            addBuff(st, 'Families turned away', 120, {}, -0.1);
          },
        },
      ],
    },
    scholars: {
      name: 'A sail',
      good: true,
      tone: 'gift',
      decision: true,
      text: 'A boat of scholars has come in at the marked shore with crates of notes. They will share what they know, teach, work, or go.',
      w: st => goodW(st) * 1.5,
      setup: st => landing(st),
      options: [
        {
          label: 'Hear what they know',
          say: 'A project, whole, that you did not have to work for.',
          cost: st => ({ food: sc(st, 40) }),
          need: st => (freeProject(st) ? '' : 'They know nothing you could use yet'),
          note: st =>
            `They teach you a project you could have started, free and complete. Never one from later than the ${ERAS[FREE_ERA]} era.`,
          run(st) {
            grant(st, freeProject(st), 'The scholars');
          },
        },
        {
          label: 'Keep them on to teach in the labs',
          say: '',
          cost: st => ({ food: sc(st, 60) }),
          need: st => (count(st, 'lab') ? '' : 'Needs a lab'),
          note: 'Labs make 50% more for three minutes. More in the end, if you have the labs for it.',
          run(st) {
            addBuff(st, 'Visiting scholars', 180, { lab: 1.5 });
          },
        },
        {
          label: 'Put them to work',
          say: 'Their notes go for kindling.',
          note: '+2 people for good. Their notes go for kindling.',
          run(st) {
            st.pop += 2;
          },
        },
        {
          label: 'Send them on their way',
          say: '',
          note: 'Nothing spared, nothing gained.',
          run() {},
        },
      ],
    },
    richvein: {
      name: 'A rich seam',
      good: true,
      decision: true,
      text: 'The miners at the marked pit have struck a dense seam. How hard do you push it?',
      w: st => (st.bld.some(b => b.type === 'mine' && b.tile.ore > 250) ? goodW(st) * 1.5 : 0),
      setup: st => {
        const m = st.bld.filter(b => b.type === 'mine' && b.tile.ore > 250);
        return m.length ? m[Math.floor(st.rnd() * m.length)].tile : false;
      },
      options: [
        {
          label: 'Blast it open',
          say: '',
          risk: 'The face may not hold.',
          note: st =>
            `+${sc(st, 100)} ore now. The deposit loses 200, the ground is polluted, the world warms a little, and the face may not hold.`,
          run(st, t) {
            give(st, 'ore', sc(st, 100));
            t.ore = Math.max(1, t.ore - 200);
            t.poll = Math.min(1, t.poll + 0.4);
            st.warm = Math.min(100, st.warm + 1);
            later(st, 90, 'slide', t.i);
          },
        },
        {
          label: 'Work it carefully',
          say: 'The colony makes its name.',
          note: 'A mark of renown to give to any site.',
          run(st) {
            earnRenown(st, 'Careful work at the rich seam');
          },
        },
      ],
    },
    fever: {
      name: 'Fever in the low quarter',
      tone: 'blow',
      decision: true,
      text: 'People in the marked habitat are running hot and cannot keep food down. It will spread through crowded rooms.',
      w: st => {
        const h = st.bld.filter(b => b.type === 'habitat');
        return st.pop >= 12 && h.length
          ? 0.6 +
              (st.pop > st.house ? 2 : 0) +
              2 * h.filter(b => b.band === 'bad').length +
              h.filter(b => b.band === 'poor').length +
              st.warm / 30
          : 0;
      },
      setup: st => {
        const h = st.bld.filter(b => b.type === 'habitat' && (b.res || 0) > 0).sort((a, b) => (a.comfort || 0) - (b.comfort || 0)); // the worst home to live in
        return h.length ? h[0].tile : false;
      },
      options: [
        {
          label: 'Treat them',
          say: 'Nobody is lost.',
          cost: st => ({ food: sc(st, 30) }),
          need: st => (has(st, 'medicine') ? (count(st, 'lab') ? '' : 'Needs a lab to work in') : 'Needs Medicine'),
          note: 'Nobody is lost. Your labs turn sickroom and do no research for a minute.',
          run(st) {
            for (const b of st.bld) if (b.type === 'lab') b.storm = 60;
          },
        },
        {
          label: 'Quarantine the quarter',
          say: 'Its people crowd in elsewhere.',
          note: 'The marked habitat is shut for a minute. Its people crowd in elsewhere.',
          run(st, t) {
            if (t.b) t.b.storm = 60;
          },
        },
        {
          label: 'Rest the whole colony',
          say: 'Nobody is lost.',
          cost: st => ({ food: sc(st, 40) }),
          note: 'All work slows a fifth for a minute. Nobody is lost.',
          run(st) {
            addBuff(st, 'Sick days', 60, { all: 0.8 });
          },
        },
        {
          label: 'Keep working',
          say: 'Output holds.',
          note: st => `Output holds. About ${1 + Math.floor(st.pop / 25) + (st.pop > st.house ? 1 : 0)} will not get up again.`,
          run(st) {
            kill(st, 1 + Math.floor(st.pop / 25) + (st.pop > st.house ? 1 : 0), 'sick');
          },
        },
      ],
    },
    levee: {
      name: 'The cracked sea wall',
      tone: 'blow',
      decision: true,
      text: 'Water is weeping through the marked sea wall. The higher the sea stands against it, the more it takes to mend.',
      w: () => 0, // never on its own: a storm's surge cracks it
      setup: st => pickTile(st, wallAtSea(st)) || false,
      options: [
        {
          label: 'Shore it up',
          say: 'The wall holds.',
          cost: st => ({ stone: 20 + 15 * Math.floor(st.sea) }),
          note: 'The wall holds.',
          run() {},
        },
        {
          label: 'Open the sluice',
          say: 'The wall holds.',
          note: 'The wall holds. The lowest site beside it is swamped for a minute.',
          run(st, t) {
            const c = nbrs(st, t)
              .concat([t])
              .filter(n => n && n.b && !n.flooded && true)
              .sort((a, b) => a.elev - b.elev)[0];
            if (c) {
              c.b.storm = 60;
              st.events.push({ type: 'note', kind: 'warn', text: `The ${DEFS[c.b.type].name.toLowerCase()} is swamped for a while.` });
            }
          },
        },
        {
          label: 'Leave it',
          say: '',
          risk: 'Even odds the wall gives way, and the sea is free to come in.',
          note: 'Even odds. If it goes, the wall is gone and the sea is free to come in.',
          run(st, t) {
            if (st.rnd() < 0.5) {
              t.levee = 0;
              st.events.push({ type: 'landwork', id: 'breach', tile: t });
              st.events.push({ type: 'note', kind: 'bad', text: 'The sea wall gives way.' });
            } else st.events.push({ type: 'log', text: 'The sea wall holds, for now.' });
          },
        },
      ],
    },
    landslide: {
      name: 'Landslide',
      tone: 'blow',
      decision: true,
      text: 'The face at the marked site has given way. A crew is trapped underground.',
      w: st => (count(st, 'mine') + count(st, 'quarry') + count(st, 'pit') ? 1 + st.warm / 30 : 0),
      setup: st => {
        const m = st.bld.filter(b => b.type === 'mine' || b.type === 'quarry' || b.type === 'pit');
        return m.length ? m[Math.floor(st.rnd() * m.length)].tile : false;
      },
      options: [
        {
          label: 'Haul them out with the engines',
          say: 'Everyone lives and the site keeps working.',
          cost: st => ({ fuel: sc(st, 30) }),
          need: st => (count(st, 'burner') ? '' : 'Needs a steam engine'),
          note: 'Everyone lives and the site keeps working. Every steam engine is pulled off its work for 40 seconds.',
          run(st) {
            for (const b of st.bld) if (b.type === 'burner') b.storm = 40;
          },
        },
        {
          label: 'Dig them out by hand',
          say: 'Everyone lives.',
          cost: st => ({ timber: sc(st, 30) }),
          note: 'Everyone lives. The marked site is shut for a minute.',
          run(st, t) {
            if (t.b) t.b.storm = 60;
          },
        },
        {
          label: 'Seal the shaft',
          say: 'The work goes on, and the colony grieves.',
          note: 'The work goes on. One colonist is lost and the colony grieves. In a coal mine, half the coal left in the seam is buried with them.',
          run(st, t) {
            kill(st, 1, 'buried');
            if (t.feat === 'coal') t.ore *= 0.5;
          },
        },
      ],
    },
    traders: {
      name: 'A trading ship',
      good: true,
      tone: 'trade',
      decision: true,
      trade: true,
      secs: 225,
      text: 'A merchant ship has put in at the marked dock. They will sell what they carry for what you have, at their price, and rarer goods come dear.',
      w: st =>
        st.pop >= 8 && st.t - (st.ev.traders ?? -Infinity) >= TRADE_GAP * (has(st, 'propulsion') ? 0.5 : 1)
          ? goodW(st) * (has(st, 'propulsion') ? 1 : 0.5)
          : 0,
      setup: st => shipComes(st),
      options: [{ label: 'Done trading', note: 'They weigh anchor and move on.', run() {} }],
    },
    wildfire: {
      name: 'Wildfire',
      tone: 'blow',
      decision: true,
      text: 'Smoke is rising from the marked forest. Nobody tends it, the floor is tinder dry, and the fire will run into every untended stand beside it. Felling the forest around it by hand stops it; forest beside a foresters camp will not catch.',
      waitSays: 'The fire takes its course. What burns turns to ash.',
      w: () => 0, // never on its own: it starts in a dry spell
      // it is already burning when it is seen, in the untended stand furthest from any camp
      setup: st => {
        const c = st.list.filter(t => tinder(st, t));
        if (!c.length) return false;
        const camps = st.bld.filter(b => b.type === 'camp').map(b => b.tile),
          far = t => (camps.length ? Math.min(...camps.map(k => hexDist(k, t))) : 0),
          most = Math.max(...c.map(far)),
          t = pickTile(st, t => c.includes(t) && far(t) === most);
        ignite(st, t, 1);
        return t;
      },
      // the window is the fire: once nothing burns, there is nothing left to choose
      open: st => st.list.some(t => t.burn > 0),
      options: [
        {
          label: 'Send every hand',
          say: 'The fire spreads no further.',
          note: 'All work halves for 40 seconds. What is burning burns out; nothing more catches.',
          run(st) {
            addBuff(st, 'Fighting the fire', 40, { all: 0.5 });
            st.fire = FIRE_CAP;
          },
        },
        {
          label: 'Let it burn',
          say: 'It runs through untended forest beside it.',
          note: 'Work goes on. The fire runs through untended forest, and leaves ash.',
          run() {},
        },
      ],
    },
    spill: {
      name: 'A slick on the river',
      decision: true,
      text: 'The river is running polluted at the marked reach. Everything downstream drinks from it.',
      w: st => (st.list.some(t => t.river && !t.flooded && t.poll >= 0.2) ? 3 : 0),
      setup: st => st.list.filter(t => t.river && !t.flooded).sort((a, b) => b.poll - a.poll)[0] || false,
      options: [
        {
          label: 'Shut the works upstream',
          say: 'The river runs clean.',
          note: 'Your dirtiest site closes for a minute. The river runs clean.',
          run(st) {
            const b = st.bld
              .filter(b => FOULS[b.type] && b.storm <= 0)
              .sort((a, c) => FOULS[c.type][0] * c.level * c.out - FOULS[a.type][0] * a.level * a.out)[0];
            if (b) {
              b.storm = 60;
              st.events.push({ type: 'note', kind: 'warn', text: `The ${DEFS[b.type].name.toLowerCase()} is shut for a while.` });
            }
            cleanRiver(st);
          },
        },
        {
          label: 'Dam it and dredge',
          say: 'The river runs clean.',
          cost: st => ({ timber: sc(st, 30) }),
          note: 'Water wheels stand still for a minute. The river runs clean.',
          run(st) {
            st.dam = st.t + 60;
            cleanRiver(st);
          },
        },
        {
          label: 'Let it wash out to sea',
          say: 'The slick settles on the shoals off the river mouth.',
          note: 'The river clears. The slick settles on the shoals off the river mouth, and a red tide blooms there: docks and boats near it bring in half for a minute.',
          run(st) {
            const m = st.list.find(t => t.river && t.down >= 0 && st.list[t.down].terrain === 'sea');
            cleanRiver(st);
            if (m)
              for (const t of st.list)
                if (isWater(t) && Math.hypot(t.x - m.x, t.z - m.z) < 3.7) {
                  t.poll = Math.min(1, t.poll + 0.5);
                  if (t.feat === 'shoal') t.stock *= 0.4;
                }
            if (m) {
              st.ev.then = 'redtide'; // and blooms there
              st.ev.thenAt = st.list[m.down].i;
            }
          },
        },
      ],
    },
  };
  const DECISION_SECS = 50;
  // Things that come back later.
  const FOLLOW = {
    reef(st, ti) {
      const t = st.list[ti];
      if (t && t.find === 'wreck' && t.terrain === 'sea' && !t.feat) {
        t.find = null;
        t.feat = 'shoal';
        t.stock = 0.6;
        t.reef = true; // a true reef: it stands warm seas and cleans the ocean as a sunk one does
        t.wreckReef = true; // and it grew on a hull, which can still be seen
        st.events.push({ type: 'redraw', tile: t, pulse: true });
        st.events.push({ type: 'note', kind: 'good', text: 'The wreck you left has become a reef, and a shoal has gathered on it.' });
      }
    },
    gift(st) {
      const f = sc(st, 40),
        k = sc(st, 20);
      give(st, 'food', f);
      give(st, 'know', k);
      st.events.push({
        type: 'note',
        kind: 'good',
        text: `The castaways you provisioned send back seed and charts: +${f} food, +${k} knowledge.`,
      });
    },
    slide(st, ti) {
      const t = st.list[ti];
      if (t && t.b && !t.flooded && st.rnd() < 0.5) {
        t.b.storm = 60;
        st.events.push({ type: 'note', kind: 'bad', text: 'The blasted face gives way. The mine is shut for a minute.' });
        st.events.push({ type: 'redraw', tile: t, pulse: true });
      }
    },
    debt(st, owed) {
      if (st.res.food >= owed) {
        st.res.food -= owed;
        st.events.push({ type: 'note', kind: 'warn', text: `The traders are back for what they are owed: ${owed} food.` });
      } else {
        const t = Math.min(st.res.timber, owed),
          s2 = Math.min(st.res.steel, Math.round(owed / 2));
        st.res.timber -= t;
        st.res.steel -= s2;
        addBuff(st, 'Bad debt', 120, {}, -0.08);
        st.events.push({
          type: 'note',
          kind: 'bad',
          text: `You cannot feed the traders what you owe. They take ${Math.round(t)} timber and ${Math.round(s2)} steel, and leave a bad feeling behind.`,
        });
      }
    },
    poach(st) {
      const sh = st.list.filter(t => t.feat === 'shoal' && t.stock > 0.3);
      if (sh.length && st.rnd() < 0.6) {
        const t = sh[Math.floor(st.rnd() * sh.length)];
        t.stock *= 0.3;
        st.events.push({ type: 'note', kind: 'bad', text: 'The traders fished one of your shoals hard on their way out.' });
        st.events.push({ type: 'redraw', tile: t, pulse: true });
      }
    },
    wildcat(st, ti) {
      const t = st.list[ti];
      if (t && !t.flooded && st.rnd() < 0.5) {
        t.poll = Math.min(1, t.poll + 0.6);
        st.events.push({ type: 'note', kind: 'bad', text: 'The prospectors you turned away dug anyway, and polluted a hillside.' });
        st.events.push({ type: 'redraw', tile: t, pulse: true });
      } else st.events.push({ type: 'log', text: 'The prospectors have moved on.' });
    },
  };

  const PLANT_COST = 20,
    TIP1 = 30,
    TIP2 = 60,
    COLLAPSE = 80,
    FOOT_POP = 0.0003,
    ABSORB = 0.001;
  // Each threshold's effects come in over RAMP points of warming past it, not all at once.
  const RAMP = 10,
    past = (st, at) => Math.max(0, Math.min(1, (st.warm - at) / RAMP));
  const THRESHOLDS = [
    {
      at: TIP1,
      name: 'Tipping point',
      desc: 'The planet starts warming itself, harder the further past it you go. Farms lose up to a quarter of their yield, and open meadow begins to dry out.',
    },
    { at: TIP2, name: 'No return', desc: 'The warming now builds on itself until it runs away.' },
    { at: COLLAPSE, name: 'Collapse', desc: 'Farms begin to fail, losing up to a further third.' },
  ];
  // The world answers early, in small steps that undo themselves if the warming comes back down.
  const EARLY_BACK = 2; // how far under its line the warming must fall before an early answer is undone
  const EARLY = [
    { at: 5, name: 'Dry spells', desc: 'Farms lose up to a tenth of their yield.' },
    {
      at: 10,
      name: 'Fish move out',
      desc: 'Shoals beside the shore swim a tile out to sea, out of reach of the docks. Boats can follow them.',
    },
    { at: 15, name: 'Rough weather', desc: 'Storms begin to reach the island.' },
    { at: 20, name: 'High tides', desc: 'King tides begin to wash over the lowest shore, and drain away again.' },
  ];
  // Fish that move (ocean step 3, #143). As the warming passes each of these lines, every wild shoal beside the shore swims
  // a tile out to sea; when it falls EARLY_BACK under the line again, the ones that left at that line swim back. A reef's
  // fish stay. The first line is the early answer above, which the docks feel as shoals leaving, not as a smaller number.
  const FISH_OUT = [10, 20, 30];
  const SEED = { cost: 60, lasts: 300, wait: 900 },
    REOPEN = TIP2 - 5;
  const LINK = [1, 1, 1],
    HAND = 0.75; // how much of a neighbour bonus a storehouse carries by level; how much of a forest's wood comes away when it is felled, by hand or by building on it
  // Kelp: shallows only. A grown bed seeds an open shallow beside it every `seed` seconds while kelp works at `well` or
  // better, never more than `reach` tiles from the bed it all grew from. A new or cut bed grows to full in `grow` seconds.
  // Cut by hand it gives `cut` food and grows back from stubs (`stub`).
  const KELP = { grow: 180, seed: 180, well: 0.5, reach: 2, cut: 60, stub: 0.1 };
  const CONSUME = {
    forest: { verb: 'Fell this forest', res: {}, warm: 1 },
    herd: { verb: 'Take the herd for meat', res: { food: 150 }, warm: 0.4 },
    shoal: { verb: 'Fish the shoal out', res: { food: 180 }, warm: 0.6 },
    kelp: { verb: 'Cut the kelp', res: { food: KELP.cut }, warm: 0.2 },
    vein: { verb: 'Strip the vein', res: { ore: 500 }, warm: 3, tech: 'mining' },
    field: { verb: 'Burn the stubble', res: { food: 120 }, warm: 0.5 },
  };

  // ---------- costs ----------
  const scale = (cost, k) => Object.fromEntries(Object.entries(cost).map(([r, q]) => [r, Math.ceil(q * k - 1e-9)]));
  const afford = (st, cost) => Object.entries(cost).every(([r, q]) => st.res[r] + 1e-9 >= q);
  // Dev mode: while it is on, nothing costs anything. A run that has used it is marked, and never counts as a score.
  const devFree = st => !!(st.dev && st.dev.free);
  const pay = (st, cost) => {
    if (devFree(st)) return;
    for (const [r, q] of Object.entries(cost)) st.res[r] = Math.max(0, st.res[r] - q);
  };
  const costText = cost =>
    Object.entries(cost)
      .map(([r, q]) => `${q} ${RES[r].name.toLowerCase()}`)
      .join(', ');
  const addCost = (a, b) => {
    const o = { ...a };
    for (const [r, q] of Object.entries(b)) o[r] = (o[r] || 0) + q;
    return o;
  };
  function missing(st, cost) {
    if (devFree(st)) return '';
    // a cost no store could hold yet is a different problem from being short, and is said first
    const room = Object.entries(cost).filter(([r, q]) => q > capOf(st, r) + 1e-9 && st.res[r] + 1e-9 < q);
    if (room.length)
      return `Need room for ${room.map(([r, q]) => `${Math.ceil(q)} ${RES[r].name.toLowerCase()}`).join(' and ')}: build more storage`;
    const m = Object.entries(cost)
      .filter(([r, q]) => st.res[r] + 1e-9 < q)
      .map(([r, q]) => `${Math.ceil(q - st.res[r])} ${RES[r].name.toLowerCase()}`);
    return m.length ? `Need ${m.join(', ')} more` : '';
  }
  const has = (st, id) => !!st.tech[id];
  const resKnown = (st, r) => !RES[r].tech || RES[r].tech.some(t => has(st, t));
  const count = (st, type) => st.bld.filter(b => b.type === type).length;
  const levels = (st, type) => st.bld.reduce((n, b) => n + (b.type === type ? b.level : 0), 0);
  const placeCost = (st, type) => scale(DEFS[type].cost, WIDE_GROWTH ** count(st, type));
  // What each level above the first is built in, and the project that opens it for every site. A site with named tiers
  // (home, storehouse, pub, station) asks for its own project as well.
  const UP_BUILT = ['stone', 'steel'],
    UP_TECH = ['masonry', 'construction'];
  // The stone or steel a level adds is half of what the site first cost, or a quarter for a landmark: its levels already
  // grow more gently, and half of a landmark's whole price, all in one good, outweighed the level itself (#56).
  const UP_SHARE = 2,
    LANDMARK_SHARE = 4;
  const upExtra = type =>
    Math.max(
      5,
      Math.round(Object.values(DEFS[type].cost).reduce((a, n) => a + n, 0) / (DEFS[type].landmark ? LANDMARK_SHARE : UP_SHARE) / 5) * 5,
    );
  function upgradeCost(st, b) {
    const base = DEFS[b.type].cost,
      c = scale(base, (DEFS[b.type].landmark ? LANDMARK_GROWTH : UP_GROWTH) ** b.level),
      built = UP_BUILT[b.level - 1];
    // a second level is built in stone and a third in steel: half of what the site first cost (a quarter for a landmark), in that
    if (built) c[built] = (c[built] || 0) + upExtra(b.type);
    return c;
  }
  // power a site draws when fully staffed: by the level for most, nothing for the first level of a hand-dug site, and a steep table for labs
  // What a site draws. Pass the state for a site whose need follows the warming (the industrial greenhouse: once for
  // each of the two lines the world has crossed, on top of its own).
  const powerNeed = (type, level, st) => {
    const d = DEFS[type];
    if (!d.need) return 0;
    if (d.needBy) return d.needBy[Math.min(d.needBy.length, level) - 1];
    const hot = d.warmNeed && st ? (st.warm >= TIP1 ? 1 : 0) + (st.warm >= TIP2 ? 1 : 0) : 0;
    return (d.need + hot) * (d.hand ? level - 1 : level);
  };
  // A storehouse grows into a warehouse and then a logistics hub. Each step is its own research, and from the second it needs power.
  const STORE_NAMES = ['Storehouse', 'Warehouse', 'Logistics hub'],
    STORE_TECH = [null, 'rail', 'logistics'];
  // The station is to a town what the storehouse is to production. By level: how far it reaches, what it multiplies a habitat's
  // plain rooms by, and the power it needs. The last level needs Logistics.
  const STN = { names: ['Halt', 'Station', 'Terminus'], range: [1, 2, 3], rooms: [1.25, 1.5, 2], top: 'logistics', store: 0.5 };
  const stnTier = b => Math.max(1, Math.min(3, b.id === -1 ? b.level : Math.min(b.level, b.eff || 1))); // the level it is working at: a halt if it has no power
  const stnRange = b => STN.range[stnTier(b) - 1];
  // the working stations whose range takes in this tile, the best first
  const stationsOver = (st, tile) => {
    const out = st.bld.filter(b => b.type === 'station' && liveSite(b) && b.tile !== tile && hexDist(b.tile, tile) <= stnRange(b));
    if (st.trial && st.trial.type === 'station' && st.trial.tile !== tile && hexDist(st.trial.tile, tile) <= stnRange(st.trial))
      out.push(st.trial);
    return out.sort((a, b) => stnTier(b) - stnTier(a));
  };
  const nameOf = b =>
    b.type === 'habitat'
      ? HOME.names[Math.min(3, b.level) - 1]
      : b.type === 'storehouse'
        ? STORE_NAMES[Math.min(3, b.level) - 1]
        : b.type === 'pub'
          ? pubT(b.level).name
          : b.type === 'station'
            ? STN.names[Math.min(3, b.level) - 1]
            : DEFS[b.type].name;
  const tierNames = type =>
    type === 'habitat'
      ? HOME.names
      : type === 'storehouse'
        ? STORE_NAMES
        : type === 'pub'
          ? PUB_TIERS.map(x => x.name)
          : type === 'station'
            ? STN.names
            : null;
  // the working pubs that reach a tile: touching it, or two tiles off for a festival hall
  // A hub carries a pub: one that touches a storehouse serves everything that storehouse links, and one in a station's range
  // serves everything in that range.
  const pubsFor = (st, tile) => {
    const out = [];
    for (const n of nbrs(st, tile)) if (n && n.b && n.b.type === 'pub' && n.b.id === -1) out.push(n.b);
    const pubs = st.bld.filter(b => b.type === 'pub' && b.out > 0 && b.tile && b.tile !== tile && !b.tile.flooded);
    if (!pubs.length) return out;
    const hubs = hubsNear(st, tile).map(h => linkedBy(st, h)),
      stops = stationsOver(st, tile);
    for (const b of pubs)
      if (
        hexDist(b.tile, tile) <= pubT(pubAt(b)).reach ||
        hubs.some(l => l.includes(b.tile)) ||
        stops.some(s => hexDist(b.tile, s.tile) <= stnRange(s))
      )
        out.push(b);
    return out;
  };
  const tierOfStore = b => (b && b.type === 'storehouse' ? b.eff || 1 : 0); // the level it is working at: 1 if it has no power
  const TRACK = { each: 0.05, max: 0.5 },
    SINK = { per: 60, reach: 2 }; // a line of track adds 5% a tile, to +50%; a logistics hub adds +100% for every 60 power it swallows, and reaches two tiles
  // the share of the colony that lives in lit towers: what an arcology's savings go by
  const towered = st =>
    has(st, 'arcology') && st.pop > 0
      ? Math.min(
          1,
          st.bld.reduce((a, b) => a + (b.type === 'habitat' && b.level >= 3 && b.lit !== false && !b.down ? b.res || 0 : 0), 0) / st.pop,
        )
      : 0;
  const eatRate = st => 0.1 * (1 - 0.2 * towered(st)); // food a person eats a second
  const topLevel = (st, b) => DEFS[b.type].top || (b.type === 'habitat' && !has(st, HOME.top) ? 2 : MAXLVL);
  const SUB_CAP = [10, 20, 30]; // what a substation can hand on, by level. Its reach in tiles is its level.
  const CABLE = { reach: 6, steel: 10 };
  const hexDist = (a, b) => (Math.abs(a.q - b.q) + Math.abs(a.r - b.r) + Math.abs(a.q + a.r - b.q - b.r)) / 2;
  // the nearest substation within a cable's reach of this tile: a new one here pays for the cable to it (and joins every other in reach for nothing)
  const nearStation = (st, tile) =>
    st.bld
      .filter(b => b.type === 'substation' && b.tile !== tile && hexDist(b.tile, tile) <= CABLE.reach)
      .sort((a, b) => hexDist(a.tile, tile) - hexDist(b.tile, tile))[0] || null;
  const cableCost = (st, tile) => {
    const a = nearStation(st, tile);
    return a ? { steel: CABLE.steel * hexDist(a.tile, tile) } : {};
  };
  const jobsAt = (type, level) => {
    const d = DEFS[type];
    return d.jobsBy ? d.jobsBy[Math.min(level, d.jobsBy.length) - 1] : (d.jobs || 0) * level;
  }; // hands a site of this level needs
  const crewOf = (st, b) => Math.ceil(jobsAt(b.type, b.level)); // hands a site needs to run in full
  const maxLevel = st => (has(st, 'construction') ? MAXLVL : 2);
  // A working black hole takes the limit off every stock. The figure is finite so that sums with it stay sums.
  const UNLIMITED = 1e12;
  const holeOn = st => st.bld.some(b => b.type === 'hole' && b.tile && !b.tile.flooded && !b.down && b.out > 0.5);
  // dev mode's big stores hold at least ten thousand of everything
  const DEV_STORE = 1e4;
  const capOf = (st, r) =>
    r === 'know' ? knowCap(st) : holeOn(st) ? UNLIMITED : Math.max(capUnder(st, r), st.dev && st.dev.big ? DEV_STORE : 0);
  const capUnder = (st, r) =>
    RES[r].cap +
    (r === 'know' ? 0 : st.bld.reduce((a, b) => a + (b.type === 'storehouse' ? STORE_BY[tierOfStore(b) - 1] : 0), 0)) + // by the tier it is working at: a warehouse with no power holds what a storehouse does
    (r === 'food' ? 300 * st.clusters.filter(c => c.fam === 'fields' && c.tier >= 2).length : 0);
  function gain(st, r, q) {
    st.res[r] = Math.max(0, Math.min(Math.max(capOf(st, r), st.res[r]), st.res[r] + q));
  }

  // ---------- island ----------
  const COAST_RUN = 2; // a river that has reached the coast is in the sea within this many tiles
  const START_VEINS = { within: 6 }; // a start's own veins (its map's `startVeins`) lie within this many tiles
  // every tile of the land a tile stands on: what can be walked to without crossing the sea
  function islandOf(st, from) {
    const seen = new Set([from]),
      todo = [from];
    while (todo.length) for (const n of nbrs(st, todo.pop())) if (n && n.terrain !== 'sea' && !seen.has(n)) (seen.add(n), todo.push(n));
    return seen;
  }
  function newState(seed, map) {
    const st = {
      version: 13,
      total: {},
      hist: [],
      landed: false,
      arrived: false, // nobody lives here until the first habitat stands; a save from before this rule has no such key, and counts as arrived
      map: MAPS[map] ? map : 'island',
      seed: seed >>> 0,
      rng: seed >>> 0 || 1,
      t: 0,
      sea: SEA0,
      surge: 0,
      warm: 0,
      warmRate: 0,
      pop: 0,
      hunger: 0,
      res: { food: 0, timber: 0, stone: 0, ore: 0, steel: 0, elec: 0, oil: 0, fuel: 0, helium: 0, uranium: 0, propellant: 0, know: 0 },
      dam: 0,
      keep: { food: 40, timber: 30, stone: 0, ore: 0, steel: 40, elec: 30, oil: 0, fuel: 30, helium: 0, uranium: 0, propellant: 0 },
      full: {},
      prio: Object.fromEntries(FILL_ORDER.map(ty => [ty, ty === 'farm' || ty === 'pasture' || ty === 'dock' || ty === 'boat' ? 3 : 2])),
      tiles: new Map(),
      list: [],
      bld: [],
      tech: {},
      research: null,
      bucket: {}, // the knowledge poured into each project that is not yet known
      paid: {}, // the projects whose goods are already paid
      queue: [],
      events: [],
      buffs: [],
      ship: newShip(),
      pad: null,
      over: null,
      closed: false,
      tipped: false,
      collapsed: false,
      machines: 0,
      mood: 0.6,
      moodWhy: [],
      grief: 0,
      combos: {},
      clusters: [],
      timers: { birth: 0, starve: 0, expose: 0, parch: 0, poll: 0, leave: 0 },
      ev: { next: EV_GAP.first, pending: null, active: null, count: 0, last: null, queue: [] },
      star: { next: STAR.first, ti: -1, steer: false },
      fx: {},
      dilemma: null,
      rates: Object.fromEntries(RKEYS.map(r => [r, { made: 0, used: 0 }])),
      power: { supply: 0, demand: 0, used: 0 },
      house: 5,
      idle: 0,
      stats: {
        born: 0,
        starved: 0,
        exposed: 0,
        cleared: 0,
        burned: 0,
        planted: 0,
        lostBuildings: 0,
        consumed: 0,
        left: 0,
        sick: 0,
        buried: 0,
        drowned: 0,
        works: 0,
        peakPop: 5,
        spills: 0,
      },
      nextId: 1,
      fire: 0,
    };
    st.rnd = () => rand(st);
    return st;
  }
  // Remnants (#134): what the people before you left. Each sits where it teaches something, and only one act claims it.
  // A wreck lies in the shallows, for a dock or boat to salvage or leave to become a reef. A ruin is old foundations on good
  // ground: a home built on it starts as a block. A cache is buried out of sight, most near a ruin, and comes to light
  // when the ground is worked; it holds a mark of renown for the player to give.
  const landOf = n => n && !n.flooded && n.terrain !== 'sea';
  const wreckSpot = (st, t) =>
    t.terrain === 'sea' && depthOf(t) <= 1 && !t.feat && !t.find && !t.reef && !t.b && !t.kelp && !t.platform && nbrs(st, t).some(landOf); // not on a dead reef's rubble either
  // A shoal swims whole from one tile to another: its stock goes with it. `why` is 'warm', 'foul' or 'back' (#143).
  const shoalRoom = t =>
    openShallow(t) || (!!t && t.terrain === 'sea' && !t.feat && !t.find && !t.b && !t.kelp && !t.platform && !t.reef && !t.star);
  function moveShoal(st, from, to, why) {
    to.feat = 'shoal';
    to.stock = from.stock;
    from.feat = null;
    from.stock = 0;
    st.events.push({ type: 'shoalMoved', from, to, why });
    st.events.push({ type: 'redraw', tile: from });
    st.events.push({ type: 'redraw', tile: to });
  }
  const landSide = (st, t) => nbrs(st, t).filter(landOf).length;
  // The warming passes FISH_OUT[step] (out) or falls back under it (back).
  function fishOut(st, step, out) {
    const moves = (st.fishMoves = st.fishMoves || {});
    let n = 0;
    if (out) {
      moves[step] = [];
      for (const t of st.list) {
        if (t.feat !== 'shoal' || t.reef || !landSide(st, t)) continue;
        const here = landSide(st, t),
          to = nbrs(st, t)
            .filter(x => shoalRoom(x) && landSide(st, x) < here)
            .sort((a, b) => landSide(st, a) - landSide(st, b) || a.i - b.i)[0];
        if (!to) continue;
        moveShoal(st, t, to, 'warm');
        moves[step].push([t.i, to.i]);
        n++;
      }
      if (n && step > 0)
        st.events.push({
          type: 'note',
          kind: 'warn',
          text: `The sea warms again: ${n} shoal${n > 1 ? 's' : ''} by the shore swim further out.`,
        });
    } else {
      for (const [a, b] of (moves[step] || []).slice().reverse()) {
        const from = st.list[b],
          to = st.list[a];
        if (from.feat === 'shoal' && !from.reef && shoalRoom(to)) {
          moveShoal(st, from, to, 'back');
          n++;
        }
      }
      delete moves[step];
      if (n)
        st.events.push({ type: 'note', kind: 'good', text: `The sea cools: ${n} shoal${n > 1 ? 's' : ''} swim back toward the shore.` });
    }
  }
  // A kelp bed grows to full, then seeds the open shallows beside it, as far as KELP.reach from the bed it grew from (#143).
  // It grows and spreads only while kelp works well; in a ruined sea it dies (tickPollution).
  function tendKelp(st, t, dt) {
    const kh = kelpHealth(st),
      was = kelpOf(t);
    if (was < 1) {
      t.kelpGrow = Math.min(1, was + (dt / KELP.grow) * kh);
      if ((was < 0.5 && t.kelpGrow >= 0.5) || t.kelpGrow >= 1) st.events.push({ type: 'redraw', tile: t }); // a bed fills out in two steps
      return;
    }
    if (kh < KELP.well) return;
    t.kelpSeed = (t.kelpSeed || 0) + dt;
    if (t.kelpSeed < KELP.seed) return;
    t.kelpSeed = 0;
    const root = st.list[t.kelpRoot === undefined ? t.i : t.kelpRoot] || t,
      room = nbrs(st, t).filter(n => openShallow(n) && hexDist(n, root) <= KELP.reach);
    if (!room.length) return;
    const n = room[Math.floor(st.rnd() * room.length)];
    n.kelp = true;
    n.kelpGrow = KELP.stub;
    n.kelpRoot = root.i;
    n.kelpSeed = 0;
    st.events.push({ type: 'kelpSpread', tile: n, from: t });
    st.events.push({ type: 'redraw', tile: n });
  }
  // Wild reefs (#143): in the shallows near the shore, apart from the wrecks, each with a full shoal on it.
  function seedReefs(st) {
    const n = MAPS[st.map] && MAPS[st.map].land ? MAPS[st.map].land.reef || 0 : 0;
    for (let k = 0; k < n; k++) {
      const t = pickTile(
        st,
        t =>
          openShallow(t) && nbrs(st, t).some(landOf) && st.list.every(o => !(o.find === 'wreck' || o.reef) || hexDist(o, t) >= FINDS.apart),
      );
      if (!t) break;
      t.reef = true;
      t.feat = 'shoal';
      t.stock = 1;
    }
  }
  // Nodule fields (#143): on the deep bed, out of sight of land, apart from the oil and from each other. Hidden until Deep survey.
  function seedNodules(st) {
    const n = MAPS[st.map] && MAPS[st.map].land ? MAPS[st.map].land.nodules || 0 : 0;
    for (let k = 0; k < n; k++) {
      const t = pickTile(
        st,
        t =>
          t.terrain === 'sea' &&
          depthOf(t) >= 2 &&
          !t.feat &&
          !t.find &&
          !t.reef &&
          !nbrs(st, t).some(x => x && x.terrain !== 'sea') &&
          st.list.every(o => !(o.feat === 'nodules' || o.feat === 'oil') || hexDist(o, t) >= 3),
      );
      if (!t) break;
      t.feat = 'nodules';
      t.ore = NODULES.ore;
    }
  }
  function seedFinds(st) {
    const wild = t =>
        landOf(t) && !t.b && !t.feat && !t.river && !t.spring && !t.find && !t.cache && ['meadow', 'forest', 'hill'].includes(t.terrain),
      placed = [],
      apart = t => placed.every(o => hexDist(o, t) >= FINDS.apart);
    // the old builders chose good ground: beside fresh water or the sea
    const good = t =>
      wild(t) && t.terrain !== 'hill' && nbrs(st, t).some(n => (landOf(n) ? n.river || n.terrain === 'lake' : n && n.terrain === 'sea'));
    for (let k = 0; k < FINDS.ruin; k++) {
      const t = pickTile(st, t => good(t) && apart(t)) || pickTile(st, t => wild(t) && apart(t));
      if (t) {
        t.find = 'ruin';
        placed.push(t);
      }
    }
    const ruins = placed.slice();
    for (let k = 0; k < FINDS.wreck; k++) {
      const t = pickTile(st, t => wreckSpot(st, t) && apart(t));
      if (t) {
        t.find = 'wreck';
        placed.push(t);
      }
    }
    for (let k = 0; k < FINDS.cache; k++) {
      const r = k < FINDS.nearRuin && ruins.length ? ruins[k % ruins.length] : null;
      const t = pickTile(st, t => wild(t) && (!r || hexDist(t, r) <= FINDS.near)) || pickTile(st, wild);
      if (t) t.cache = true;
    }
  }
  // Something built on a ruin: a home stands on its old foundations, anything else buries them.
  function claimRuin(st, t, b) {
    t.find = null;
    if (b.type === 'habitat') {
      st.stats.finds = (st.stats.finds || 0) + 1;
      b.level = Math.max(b.level, 2);
      b.found = true;
      st.events.push({ type: 'found', kind: 'ruin', tile: t, b });
      st.events.push({
        type: 'note',
        kind: 'good',
        tile: t,
        text: 'A home on old foundations. It starts as a block, with room for ten.',
      });
    } else
      st.events.push({ type: 'note', kind: 'bad', tile: t, text: `The old foundations are lost under the ${nameOf(b).toLowerCase()}.` });
    st.events.push({ type: 'redraw', tile: t, pulse: true });
  }
  // The ground is worked here (built on, felled, lowered, dug): a buried cache comes to light.
  function unearth(st, t) {
    if (!t || !t.cache) return false;
    t.cache = false;
    st.stats.finds = (st.stats.finds || 0) + 1;
    st.events.push({ type: 'found', kind: 'cache', tile: t });
    earnRenown(st, 'A buried cache, left by whoever was here before', t);
    return true;
  }
  // A wreck: a dock or a boat this near can work it. Salvage is goods now and oil in the water; left, it becomes a reef.
  const wreckCrew = (st, t) => st.bld.some(b => (b.type === 'dock' || b.type === 'boat') && !b.wreck && hexDist(b.tile, t) <= WRECK.reach);
  const reefIn = (st, t) => {
    const q = st.ev.queue.find(q => q.fn === 'reef' && q.ti === t.i);
    return q ? Math.max(0, q.at - st.t) : null;
  };
  const salvageGives = st => ({ timber: sc(st, WRECK.timber), steel: sc(st, WRECK.steel) });
  function canSalvage(st, t) {
    if (!t || t.find !== 'wreck') return { ok: false, why: 'No wreck here' };
    if (!wreckCrew(st, t)) return { ok: false, why: `Needs a fishing dock or boat within ${WRECK.reach} tiles` };
    return { ok: true };
  }
  function salvage(st, t, leave) {
    if (!canSalvage(st, t).ok) return false;
    if (leave) {
      if (reefIn(st, t) !== null) return false;
      later(st, WRECK.reef, 'reef', t.i);
      st.events.push({
        type: 'note',
        kind: 'good',
        tile: t,
        text: 'The wreck is left to the sea. In time it will be a reef, and fish will gather on it.',
      });
      return true;
    }
    t.find = null;
    st.ev.queue = st.ev.queue.filter(q => !(q.fn === 'reef' && q.ti === t.i));
    const { timber: n, steel: m } = salvageGives(st);
    give(st, 'timber', n);
    give(st, 'steel', m);
    // its oil and rot go into the water where it lay
    t.poll = Math.min(1, t.poll + 0.6);
    for (const w of nbrs(st, t)) if (w && !landOf(w)) w.poll = Math.min(1, w.poll + 0.35);
    st.stats.finds = (st.stats.finds || 0) + 1;
    st.events.push({ type: 'found', kind: 'wreck', tile: t });
    st.events.push({
      type: 'note',
      kind: 'good',
      tile: t,
      text: `The wreck is broken up. +${n} timber and ${m} steel, and its oil fouls the water where it lay.`,
    });
    st.events.push({ type: 'redraw', tile: t, pulse: true });
    recompute(st);
    return true;
  }
  function create(seed, map) {
    const st = newState(seed, map);
    const rnd = st.rnd;
    const a0 = rnd() * Math.PI * 2,
      M = st.map,
      LAND_OF = MAPS[M].land,
      draw = ([lo, hi]) => lo + Math.floor(rnd() * (hi - lo + 1)); // this island's own number, from the map's range
    // each map is a height field; anything under half a level is sea
    let height;
    if (M === 'archipelago') {
      const isles = [{ x: Math.cos(a0) * 4.2, z: Math.sin(a0) * 4.2, h: 8.6, s: 1.95 }];
      for (let k = 1; k <= 4; k++) {
        const a = a0 + k * Math.PI * 0.4 + (rnd() - 0.5) * 0.25,
          d = 9.6 + rnd() * 1.6;
        isles.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, h: 4.9 + rnd() * 1.3, s: 2.5 });
      }
      height = (x, z) => Math.max(...isles.map(c => c.h - (c.s * Math.hypot(x - c.x, z - c.z)) / 1.7));
    } else if (M === 'crescent') {
      height = (x, z) => {
        const d = Math.hypot(x, z),
          a = Math.atan2(z, x);
        let gap = Math.abs(((a - a0 + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
        return 6.5 - (2.6 * Math.abs(d - 7.0)) / 1.7 + 1.6 * Math.cos(a - a0 - Math.PI) - Math.max(0, 7 * (1 - gap / 0.75));
      };
    } else if (M === 'ridge') {
      const ux = Math.cos(a0),
        uz = Math.sin(a0),
        ph = rnd() * 6.28;
      height = (x, z) => {
        const al = x * ux + z * uz,
          ac = Math.abs(-x * uz + z * ux);
        return 7.7 - (1.75 * ac) / 1.7 - (0.36 * Math.abs(al)) / 1.7 + 1.4 * Math.sin(al * 0.55 + ph);
      };
    } else {
      const px = Math.cos(a0) * 1.1,
        pz = Math.sin(a0) * 1.1,
        a2 = a0 + Math.PI * (0.7 + rnd() * 0.6),
        sx = Math.cos(a2) * 5.8,
        sz = Math.sin(a2) * 5.8;
      height = (x, z) => Math.max(8.7 - (1.28 * Math.hypot(x - px, z - pz)) / 1.7, 5.4 - (1.5 * Math.hypot(x - sx, z - sz)) / 1.7, 1.2);
    }
    const N = R + SEA,
      edge = M === 'island' ? R : R + 1;
    for (let q = -N; q <= N; q++)
      for (let r = Math.max(-N, -q - N); r <= Math.min(N, -q + N); r++) {
        const x = Math.sqrt(3) * (q + r / 2),
          z = 1.5 * r;
        const ring = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
        const t = {
          i: st.list.length,
          q,
          r,
          x,
          z,
          ring,
          elev: 0,
          terrain: 'sea',
          feat: null,
          river: false,
          flooded: true,
          b: null,
          sapling: 0,
          burn: 0,
          stand: 0,
          soil: 1,
          wither: 0, // how far living ground has gone toward bare, 0 to 1
          stock: 0,
          ore: 0,
          poll: 0,
          down: -1,
          levee: 0,
          from: -1, // the tile a dug stretch of river was led from
          spring: false,
        };
        const e = ring <= edge ? height(x, z) + (rnd() - 0.5) * 1.3 : -9;
        if (e >= 0.5) {
          t.elev = Math.max(1, Math.min(8, Math.round(e)));
          t.flooded = false;
          if (t.elev >= 7) t.terrain = 'peak';
          else if (t.elev >= 5) t.terrain = 'hill';
          else t.terrain = rnd() < (t.elev === 1 ? 0.35 : M === 'crescent' || M === 'ridge' ? 0.7 : 0.52) ? 'forest' : 'meadow';
        }
        st.tiles.set(key(q, r), t);
        st.list.push(t);
      }
    {
      // how deep the sea lies: deep all round the edge of the board, shallow by the shore, and the odd hole between
      for (const t of st.list) {
        if (t.terrain !== 'sea') continue;
        const h = Math.sin(t.q * 127.1 + t.r * 311.7 + (seed % 9973) * 74.7) * 43758.5453,
          r = h - Math.floor(h), // its own dice, so the sea bed does not change what the land draws
          byShore = nbrs(st, t).some(n => n && n.terrain !== 'sea');
        t.depth = t.ring >= R + SEA ? DEEP : !byShore && r < DEEP_HOLES ? DEEP : 1;
      }
    }
    const land = st.list.filter(t => t.terrain !== 'sea');
    const crown = land.slice().sort((a, b) => b.elev - a.elev)[0],
      px = crown.x,
      pz = crown.z;
    // the river: from high ground beside the peaks, always downhill, to the sea
    const springs = land
      .filter(t => t.terrain === 'hill' && nbrs(st, t).some(n => n && n.terrain === 'peak'))
      .sort((a, b) => b.elev - a.elev);
    // A river runs from a spring beside the peaks, never uphill, to the sea. The map says how long a river it is owed
    // (`river`, in tiles): the search below takes the first course at least that long, trying downhill neighbours in a
    // shuffled order so that no two islands' rivers bend alike, and settles for the longest it met if none is long enough.
    const owed = draw(LAND_OF.river);
    let course = [],
      budget = 6000;
    // Two things keep a river a river: it never runs beside an earlier stretch of itself, and once it is at the coast it
    // goes into the sea within COAST_RUN tiles. It may wind as long as it likes inland.
    const follow = (cur, path, seen, coast) => {
      if (budget-- <= 0 || course.length >= owed) return;
      const ns = nbrs(st, cur).filter(n => n && !seen.has(n) && n.terrain !== 'peak'),
        mouth = ns.find(n => n.terrain === 'sea'),
        run = mouth ? coast + 1 : 0; // how many tiles in a row it has now been beside the sea
      if (mouth && path.length + 1 > course.length) course = [...path, [cur, mouth]];
      if (run >= COAST_RUN || path.length + 1 >= 16) return;
      const clear = n => nbrs(st, n).every(m => !m || m === cur || !seen.has(m)), // not beside the river's own earlier course
        byCoast = n => nbrs(st, n).some(m => m && m.terrain === 'sea');
      const inland = ns
        .filter(n => n.terrain !== 'sea' && n.elev <= cur.elev && clear(n))
        .map(n => [n, n.elev + rnd() * 0.7 + (byCoast(n) ? 9 : 0)]) // ground away from the shore first
        .sort((a, b) => a[1] - b[1]);
      for (const [n] of inland) {
        seen.add(n);
        follow(n, [...path, [cur, n]], seen, run);
        seen.delete(n);
      }
    };
    const heads = springs.slice(0, 3);
    while (heads.length && course.length < owed) {
      const from = heads.splice(Math.floor(rnd() * heads.length), 1)[0];
      follow(from, [], new Set([from]), 0);
    }
    if (!course.length) {
      const from = land.find(t => t.terrain === 'hill');
      if (from) follow(from, [], new Set([from]), 0);
    }
    for (const [t, down] of course) {
      t.river = true;
      if (t.terrain === 'forest') t.terrain = 'meadow';
      if (down) t.down = down.i;
    }
    // a pond or two: fresh water that outlasts a dry spell
    const pondOk = t => (t.terrain === 'meadow' || t.terrain === 'forest') && !t.river && t.elev >= 2 && t.elev <= 4;
    const byRiver = land.filter(t => pondOk(t) && nearRiver(st, t));
    const p1 = byRiver[Math.floor(rnd() * byRiver.length)];
    if (p1) p1.terrain = 'lake';
    const apart = land.filter(t => pondOk(t) && !nearRiver(st, t) && (!p1 || Math.hypot(t.x - p1.x, t.z - p1.z) > 5));
    const p2 = apart[Math.floor(rnd() * apart.length)];
    if (p2) p2.terrain = 'lake';
    const scatter = (pool, n, feat, apart = 3.4) => {
      const got = [];
      for (let tries = 0; got.length < n && tries < 400; tries++) {
        const t = pool[Math.floor(rnd() * pool.length)];
        if (!t || t.feat || t.river || got.some(g => Math.hypot(g.x - t.x, g.z - t.z) < apart)) continue;
        t.feat = feat;
        got.push(t);
      }
    };
    if (LAND_OF.marsh) {
      // wetland on the lagoon's shore: low ground that looks across the still water
      const shore = land.filter(
        t =>
          (t.terrain === 'meadow' || t.terrain === 'forest') &&
          !t.river &&
          t.elev <= 2 &&
          nbrs(st, t).some(n => n && n.terrain === 'sea' && Math.hypot(n.x, n.z) < LAGOON),
      );
      for (let k = draw(LAND_OF.marsh); k > 0 && shore.length; k--) {
        const t = shore.splice(Math.floor(rnd() * shore.length), 1)[0];
        t.terrain = 'marsh';
        t.marsh = MARSH_GROW; // old marsh, full grown
        t.settle = 0;
      }
    }
    scatter(
      land.filter(t => t.terrain === 'meadow' && t.elev >= 2),
      draw(LAND_OF.herd),
      'herd',
    );
    scatter(
      land.filter(t => t.terrain === 'hill'),
      draw(LAND_OF.vein),
      'vein',
    );
    scatter(
      land.filter(t => t.terrain === 'hill' && !t.feat),
      draw(LAND_OF.coal),
      'coal',
    );
    scatter(
      st.list.filter(t => t.terrain === 'sea' && nbrs(st, t).some(n => n && n.terrain !== 'sea')),
      LAND_OF.shoal.shore,
      'shoal',
    );
    if (LAND_OF.shoal.lagoon)
      scatter(
        st.list.filter(t => t.terrain === 'sea' && !t.feat && Math.hypot(t.x, t.z) < LAGOON),
        LAND_OF.shoal.lagoon,
        'shoal',
        2, // the lagoon is small: its shoals lie closer together
      );
    scatter(
      st.list.filter(t => t.terrain === 'sea' && !t.feat),
      LAND_OF.shoal.sea,
      'shoal',
    );
    // oil: a seep or two on low ground, and more under deep water
    scatter(
      land.filter(t => (t.terrain === 'meadow' || t.terrain === 'forest') && t.elev <= 3 && !t.feat && !t.river),
      LAND_OF.oil.land,
      'oil',
    );
    scatter(
      st.list.filter(t => t.terrain === 'sea' && !t.feat && !nbrs(st, t).some(n => n && n.terrain !== 'sea')),
      LAND_OF.oil.sea,
      'oil',
    );
    // helium lies under two of the peaks, ones with ground beside them to stand a power source on
    let peaks = land.filter(t => t.terrain === 'peak' && nbrs(st, t).some(n => n && LAND.includes(n.terrain)));
    if (!peaks.length) peaks = land.filter(t => t.terrain === 'peak');
    if (!peaks.length) {
      const top = land.slice().sort((a, b) => b.elev - a.elev)[0];
      top.terrain = 'peak';
      top.elev = Math.max(7, top.elev);
      top.river = false;
      peaks = [top];
    }
    for (let k = 0; k < 2 && peaks.length; k++) {
      const t = peaks.splice(Math.floor(rnd() * peaks.length), 1)[0];
      t.feat = 'helium';
    }
    // No uranium at the start: all of it comes down with the falling stars. The draw that once placed a seam under a
    // peak is still made, so every island keeps the shape it had.
    if (peaks.length) rnd();
    const cands = land
      .filter(t => (t.elev === 3 || t.elev === 4) && !t.river && !t.feat && t.terrain !== 'lake')
      .sort(
        (a, b) => (nearRiver(st, a) ? 0 : 5) + Math.hypot(a.x - px, a.z - pz) - (nearRiver(st, b) ? 0 : 5) - Math.hypot(b.x - px, b.z - pz),
      );
    const home =
      cands[Math.floor(rnd() * Math.min(3, cands.length))] ||
      land.find(t => t.terrain === 'meadow' && !t.river && !t.feat) ||
      land.find(t => LAND.includes(t.terrain) && !t.river);
    st.home = home.i; // a fair place to begin: mid ground near the river. Nothing is built there; the view looks at it.
    {
      // a mine needs a vein, so the start is owed a choice of them: the nearest plain hills become veins until there are enough within reach
      const near = t => hexDist(t, home) <= START_VEINS.within,
        have = land.filter(t => t.feat === 'vein' && near(t)).length,
        plain = land.filter(t => t.terrain === 'hill' && !t.feat).sort((a, b) => hexDist(a, home) - hexDist(b, home));
      for (const t of plain.slice(0, Math.max(0, LAND_OF.startVeins - have))) t.feat = 'vein';
    }
    if (LAND_OF.veinsApart) {
      // the home island keeps the veins it starts with; the rest lie on other islands, so more ore means crossing the water
      const mine = islandOf(st, home),
        away = land.filter(t => t.terrain === 'hill' && !t.feat && !t.river && !mine.has(t)),
        spare = land
          .filter(t => t.feat === 'vein' && mine.has(t))
          .sort((a, b) => hexDist(a, home) - hexDist(b, home))
          .slice(LAND_OF.startVeins);
      if (!away.length) {
        // no hill across the water: the highest open ground out there becomes one, so there is always ore to cross for
        const top = land
          .filter(t => !mine.has(t) && (t.terrain === 'meadow' || t.terrain === 'forest') && !t.feat && !t.river)
          .sort((a, b) => b.elev - a.elev)[0];
        if (top) {
          top.terrain = 'hill';
          away.push(top);
        }
      }
      if (!spare.length && away.length && !land.some(t => t.feat === 'vein' && !mine.has(t))) away[0].feat = 'vein';
      for (const t of spare) {
        const to = away.splice(Math.floor(rnd() * away.length), 1)[0];
        if (!to) break;
        t.feat = null;
        to.feat = 'vein';
      }
    }
    for (const t of st.list) {
      if (t.terrain === 'forest') t.stand = 1;
      if (t.terrain === 'hill') t.ore = t.feat === 'vein' ? 2000 : t.feat === 'coal' ? 900 : 400;
      if (t.feat === 'herd' || t.feat === 'shoal') t.stock = 1;
      if (t.feat === 'helium') t.ore = 250;
      if (t.feat === 'oil') {
        t.ore = t.terrain === 'sea' ? 2500 : 1200;
        if (t.terrain === 'forest') t.terrain = 'meadow';
      }
    }
    st.stats.startForests = st.list.filter(t => t.terrain === 'forest').length;
    seedFinds(st);
    seedReefs(st); // last, so every island keeps the shape it had before reefs
    seedNodules(st); // and after them, for the same reason
    recompute(st);
    return st;
  }
  // For tests and checks: do the opening by hand. Fell the forest nearest the start and raise the first habitat.
  function settle(st) {
    if (st.landed && st.arrived !== false) return true;
    const home = st.list[st.home],
      far = t => Math.hypot(t.x - home.x, t.z - home.z);
    const wood = st.list.filter(t => consumable(st, t) && consumable(st, t).kind === 'forest').sort((a, b) => far(a) - far(b))[0];
    if (wood && st.res.timber < DEFS.habitat.cost.timber) consume(st, wood);
    const spot = st.list.filter(t => canPlace(st, 'habitat', t).ok && t.terrain !== 'forest').sort((a, b) => far(a) - far(b))[0];
    return !!(spot && place(st, 'habitat', spot));
  }
  function newShip() {
    return {
      comp: Object.fromEntries(COMP_ORDER.map(c => [c, { got: {}, progress: 0, done: false, on: false }])),
      seats: SHIP.baseSeats,
      ring: 0,
      seatsOn: false,
    };
  }

  const nbrs = (st, t) => DIRS.map(d => st.tiles.get(key(t.q + d[0], t.r + d[1])) || null);
  const isWater = n => !n || n.flooded;
  const fresh = n => !!n && (n.river || n.terrain === 'lake');
  const groundLevel = t => (t.river || t.terrain === 'lake' ? t.elev - 0.4 : t.elev);
  // The sea round the island is a shelf. Open sea is shallows or deep water: the ring at the edge of the board is always
  // deep, the first step of the drop-off, and there is the odd deep hole nearer in. Reeds take only in shallows; deep
  // water has its bed raised first, at BED_COST times the price of raising ground.
  const DEEP = 2,
    DEPTH_NAME = ['', 'Shallows', 'Deep water'],
    BED_COST = [0, 1, 2],
    DEEP_HOLES = 0.15; // the share of sea, neither by the shore nor at the edge, that is a deep hole
  const depthOf = t => (t.terrain === 'sea' ? Math.min(DEEP, t.depth || 1) : 0); // an island made before the sea had depth is all shallows
  // dry land to work out from: not sea, not under water, and not a marsh still taking hold
  const firmShore = n => n && !n.flooded && n.terrain !== 'sea' && (n.terrain !== 'marsh' || grownMarsh(n));
  const MARSH_GROW = 120,
    SETTLE = 300; // a marsh takes two minutes to take hold; reclaimed, it settles for five before it will carry a building
  const grownMarsh = t => t.terrain === 'marsh' && (t.marsh || 0) >= MARSH_GROW && !t.settle;
  // The sea takes ground by its height. A river bed or a pond is drawn lower than its banks, but floods when they do:
  // otherwise the mouth of the river drowns after a few felled stands, long before anything else, for no reason a player can see.
  const floodLevel = t => t.elev + (t.levee ? WALL : 0) + (grownMarsh(t) ? 0.5 : 0) + (t.pumped ? 1 : 0);
  // Some of what lies in the ground is not known until research finds it.
  const featTech = { vein: 'mining', coal: 'mining', helium: 'survey', oil: 'drilling', uranium: 'fission', nodules: 'survey' }; // Deep survey charts the deep bed too
  // The sea has its own health. Fish thin out as it warms, and where it is fouled.
  const fishHealth = st => Math.max(0.25, Math.min(1, 1 - (st.warm - 20) / 90));
  // How pollution moves, once a second. A tile hands on a share of what it holds: mostly downhill, most of all down the river, and evenly across open water.
  // ---------- pollution ----------
  // A working site fouls the ground around it out to a fixed range, strongest on its own tile. Ground rises toward what its sources lay on it and never falls on its own:
  // only forest and marsh beside it soak it up, and ground fouled past the scar line will not come back that way at all.
  // Fresh water carries what falls in it downstream to the sea. The sea spreads it, and thins it into one level for the whole ocean, which comes back only while it is low.
  // Living ground dies of pollution. Above `at`, a meadow or a marsh withers toward bare ground over `takes` seconds, and
  // recovers at the same pace once it is cleaner. Forest has its own road there: its stand thins (see tickLand).
  // Bare ground grows nothing; it can be watered or planted back unless it is scarred, which is for good.
  const WITHER = { at: 0.6, takes: { meadow: 180, marsh: 300 } };
  const SOIL_SITES = ['farm', 'pasture', 'plantation']; // the sites that grow something out of the open ground (a grove grows under glass)
  const withering = t => !t.flooded && WITHER.takes[t.terrain] && t.poll > WITHER.at;
  // seconds until it turns bare at this rate, or 0 if it is not on the way
  const witherIn = t => (withering(t) ? (1 - (t.wither || 0)) * WITHER.takes[t.terrain] : 0);
  const POLLUTE = {
    rise: 0.03, // how fast ground climbs toward what is laid on it, a second
    half: 1.5, // how far out, in tiles, a plume has fallen to half its strength
    soak: { forest: 0.003, marsh: 0.008, own: 0.004 }, // what each forest or marsh beside a tile takes off it a second, and what a forest or marsh takes off itself
    scar: 0.8, // ground that has been this foul is scarred
    scarFloor: 0.4, // and forest and marsh can bring scarred ground no lower than this
    river: 0.6, // the share a river tile hands downstream each second
    lake: 0.01, // what still fresh water loses a second
    filter: 0.3, // the share of a river's load a marsh beside it takes out
    sea: 0.24, // the share a sea tile hands to the water around it each second
    thin: 0.04, // the share of what a sea tile holds above the ocean's level that breaks down each second: it is what stops a plume a few tiles out
    oceanShare: 0.25, // and the part of that which ends up in the ocean as a whole. One source does not foul every sea
    kelp: 0.06, // what kelp breaks down a second on its own tile
    oceanHeal: 0.0005, // what the ocean loses a second, while it is below the first line
    oceanKelp: 0.00003, // and what each kelp forest or reef takes off it a second, down to its floor
    lines: [0.15, 0.3, 0.5], // the ocean heals itself below the first; past the second it never falls under the first again; past the third, never under the second
    crew: { per: 0.5, max: 0.4 }, // a crew on fouled ground loses this share of its work for each point of pollution, up to the most
    herd: 0.2, // a herd on ground fouler than this sickens
    slickDrift: 0.1,
    slickFade: 0.004,
    slickFouls: 0.02,
  };
  const REEF_HARDY = 0.5; // a reef loses stock to warm seas at this share of a wild shoal's rate
  // Reefs (ocean step 2, #143). A living reef holds a shoal, is a nursery for the wild shoals beside it, and breaks a storm's
  // surge off the land beside it. It bleaches past the second tipping point or in water fouled past `foul`, and is then
  // neither, until the water is fit again. A reef whose shoal dies is dead rubble, sunk again for `resink` of the price.
  const REEF = { nursery: 0.5, foul: 0.2, resink: 0.5 };
  const livingReef = t => !!t && !!t.reef && t.feat === 'shoal' && !t.bleach;
  // a dredge at work beside a tile: its silt smothers kelp and bleaches a reef there, whatever the water's level (#143)
  const dredged = (st, t) => nbrs(st, t).some(n => n && n.b && n.b.type === 'dredge' && n.b.out > 0);
  const reefState = (st, t) => (!t || !t.reef ? null : t.feat !== 'shoal' ? 'dead' : t.bleach ? 'bleached' : 'living');
  // land the sea's surge does not reach in a storm: beside a living reef
  const sheltered = (st, t) => !!t && t.terrain !== 'sea' && !t.flooded && nbrs(st, t).some(livingReef);
  // how much of a kelp bed there is: 0 to 1, a bed planted before kelp grew counting in full
  const kelpOf = t => (t && t.kelp ? (t.kelpGrow === undefined ? 1 : t.kelpGrow) : 0);
  // open shallow water kelp can seed into, or a stage can be set on
  const openShallow = t =>
    !!t && t.terrain === 'sea' && depthOf(t) <= 1 && !t.feat && !t.find && !t.b && !t.kelp && !t.platform && !t.reef && !t.star;
  const HEAL_TIME = 300; // seconds a tile takes to clean
  const TREAT = { reach: 2, cut: [0.4, 0.55, 0.7] }; // a treatment works: how far it reaches, and the share it catches by level
  const isWet = t => t.terrain === 'sea' || t.flooded;
  const isFresh = t => (t.river || t.terrain === 'lake') && !isWet(t);
  // how badly a working site fouls its own tile, and how far around
  const foulOf = b => {
    const f = FOULS[b.type];
    return f ? { s: Math.min(1, f[0] * b.level * (b.id === -1 ? 1 : b.out) * (tierOf(b, 'metal') >= 2 ? 0.5 : 1)), r: f[1] } : null;
  };
  // the share of a site's pollution caught by the best working treatment works in reach of this tile
  const caughtAt = (st, tile) => {
    let best = 0;
    for (const b of st.bld)
      if (b.type === 'treat' && b.tile && !b.tile.flooded && (b.out > 0 || b.id === -1) && hexDist(b.tile, tile) <= TREAT.reach)
        best = Math.max(
          best,
          TREAT.cut[Math.min(3, b.level) - 1] *
            (b.id === -1 ? 1 : b.out) *
            (tierOf(b, 'restore') >= 2 ? 1.5 : tierOf(b, 'restore') >= 1 ? 1.25 : 1),
        );
    if (st.trial && st.trial.type === 'treat' && hexDist(st.trial.tile, tile) <= TREAT.reach)
      best = Math.max(best, TREAT.cut[st.trial.level - 1]);
    return Math.min(0.9, best);
  };
  // what a site of this kind and level would lay on each tile around it: [{ t, c }]
  // How a plume thins with distance: strongest where it is made, about two-thirds one tile out, a third at two, a fifth at three.
  // A relaxed inverse square, so that the source always shows.
  // One tool, two sites: a mine laid on a coal seam is a coal mine. Everything that asks what a tool would do on a tile asks through this.
  const MINE_ORE = 20 / 60; // ore a second, a level, from a vein
  const siteFor = (type, tile) => (type === 'mine' && tile && tile.feat === 'coal' ? 'pit' : type);
  const plumeAt = d => 1 / (1 + (d / POLLUTE.half) ** 2);
  function plumeOf(st, type, tile, level) {
    type = siteFor(type, tile);
    const f = FOULS[type];
    if (!f) return [];
    const s = Math.min(1, f[0] * level) * (1 - caughtAt(st, tile)),
      out = [];
    for (const t of st.list) {
      const d = hexDist(t, tile);
      if (d <= f[1]) out.push({ t, c: s * plumeAt(d) });
    }
    return out;
  }
  // Kelp works less well as the ocean fouls past its first line, and not at all at its last. Warm seas past the second tipping point halve it again.
  const kelpHealth = st =>
    Math.max(0, Math.min(1, 1 - ((st.ocean || 0) - POLLUTE.lines[0]) / (POLLUTE.lines[2] - POLLUTE.lines[0]))) *
    (st.warm >= TIP2 ? 0.5 : 1);
  const oceanFloor = st =>
    (st.oceanPeak || 0) >= POLLUTE.lines[2] ? POLLUTE.lines[1] : (st.oceanPeak || 0) >= POLLUTE.lines[1] ? POLLUTE.lines[0] : 0;

  const seaFoul = st => {
    let p = 0,
      n = 0;
    for (const t of st.list)
      if (t.flooded) {
        p += t.poll;
        n++;
      }
    return n ? p / n : 0;
  };
  const shoalWorth = n => (0.3 + 0.7 * n.stock) * (1 - Math.min(0.8, n.poll * 1.5));
  const SEA_OIL = ['offshore']; // the oil under the sea bed is found by the project that can reach it
  const seaOil = t => !!t && t.feat === 'oil' && t.terrain === 'sea';
  const knownFeat = (st, t) =>
    !t || !t.feat
      ? null
      : seaOil(t)
        ? SEA_OIL.every(id => has(st, id))
          ? 'oil'
          : null
        : !featTech[t.feat] || has(st, featTech[t.feat])
          ? t.feat
          : null;
  const liveForest = n => !!n && !n.flooded && n.terrain === 'forest';
  // forest a foresters camp keeps: its floor is cleared, and a wildfire neither starts in it nor spreads into it (#126)
  const tended = (st, t) => liveForest(t) && nbrs(st, t).some(n => n && n.b && !n.flooded && n.b.type === 'camp');
  const tinder = (st, t) => liveForest(t) && !t.b && !(t.burn > 0) && !tended(st, t);
  // a red tide cuts the catch near where it blooms (everywhere, if it has no place)
  const redTideAt = (st, tile) => {
    const a = st.fx.redtide && st.ev.active;
    return !!a && (a.ti < 0 || hexDist(st.list[a.ti], tile) <= RED_REACH);
  };
  function nearRiver(st, t) {
    return nbrs(st, t).some(n => fresh(n) && !n.flooded);
  }
  const WATER_REACH = 3, // how far from real water ground can be irrigated
    CUT_PEAK = 'survey', // the project that lets a peak be lowered, not only a hill: the one that brings the deep bore
    CUT = { peak: 120, hill: 80 }; // the stone each gives
  const waterWithin = (st, t, r) =>
    st.list.some(n => n !== t && (n.river || n.terrain === 'lake') && !n.flooded && n.terrain !== 'sea' && hexDist(n, t) <= r);
  // ---------- what a river is worth ----------
  const RIVER = {
    likes: ['smelter', 'arc', 'factory', 'refinery'],
    wood: ['camp', 'plantation', 'grove'],
    pct: 25,
    wheel: 2,
    flowEvery: 2,
    flowMax: 2,
    mood: 0.02,
    moodMax: 0.08,
  };
  // how much river lies above a tile: the longest run of river that drains through it
  const riverAbove = (st, tile, guard = new Set()) => {
    let best = 0;
    const walk = (t, n, seen) => {
      best = Math.max(best, n);
      for (const u of st.list) if (u.river && u.down === t.i && !u.flooded && !seen.has(u)) walk(u, n + 1, new Set(seen).add(u));
    };
    walk(tile, 0, new Set([tile]));
    if (tile.river && tile.from != null && tile.from >= 0 && !guard.has(tile))
      best += 1 + riverAbove(st, st.list[tile.from], new Set(guard).add(tile)); // a dug stretch carries the river it was led from
    return best;
  };
  const wheelPower = (st, tile) => RIVER.wheel + Math.min(RIVER.flowMax, Math.floor(riverAbove(st, tile) / RIVER.flowEvery)); // the river is stronger the more of it there is above
  const upstream = (st, tile) => st.list.find(t => t.river && t.down === tile.i && t.terrain !== 'lake' && !t.flooded) || null;
  // the clean fresh water beside a tile. In a dry spell the rivers run too low to count, unless `wet` asks for them anyway.
  const freshTiles = (st, t, wet) =>
    nbrs(st, t).filter(n => fresh(n) && !n.flooded && n.poll < 0.25 && (wet || !(st.fx.drought && n.terrain !== 'lake')));
  const tainted = (st, t) => nbrs(st, t).some(n => fresh(n) && !n.flooded && n.poll >= 0.25);
  const awash = (st, t) => !t.flooded && st.surge > 0 && st.sea + st.surge >= floodLevel(t) && !sheltered(st, t); // a living reef breaks the surge

  function addBuilding(st, type, tile) {
    const b = {
      id: st.nextId++,
      type,
      tile,
      combo: null,
      level: 1,
      cap: DEFS[type].jobs || 0,
      workers: 0,
      machines: 0,
      pin: false,
      storm: 0,
      xp: 0,
      out: 0,
      status: 'ok',
    };
    tile.b = b;
    tile.spring = false; // built over, a spring is capped for good
    st.bld.push(b);
    if (type === 'pad') st.pad = b;
    return b;
  }

  // What a site does, or would do, on this tile at this level, fully staffed and worked carefully.
  // Most of it comes from what stands beside it. val is the main number; pips explain it; links are the neighbours that count.
  function effect(st, type, tile, level) {
    type = siteFor(type, tile);
    level = level || 1;
    const ns = nbrs(st, tile),
      pips = [],
      links = [];
    // A storehouse is a hub: sites that touch the same one count as neighbours of each other, at a strength set by its level.
    // Only good things travel this way. Smoke, crowding and power do not.
    const wt = new Map(),
      via = new Map();
    for (const h of hubsNear(st, tile)) {
      const w = LINK[Math.min(LINK.length, h.b.level) - 1];
      for (const f of linkedBy(st, h))
        if (f && f !== tile && f.b && !f.flooded && f.b.type !== 'storehouse' && !ns.includes(f) && (wt.get(f) || 0) < w) {
          wt.set(f, w);
          via.set(f, h);
        }
    }
    // a station joins the homes in its range: each counts as beside the others
    if (type === 'habitat')
      for (const s of stationsOver(st, tile))
        for (const b of st.bld)
          if (
            b.type === 'habitat' &&
            b.tile &&
            b.tile !== tile &&
            !b.tile.flooded &&
            !ns.includes(b.tile) &&
            hexDist(b.tile, s.tile) <= stnRange(s)
          ) {
            wt.set(b.tile, 1);
            via.set(b.tile, s.tile);
          }
    const club = clusterAt(st, tile, type),
      tier = club ? club.tier : 0;
    if (tier)
      for (const f of club.tiles)
        if (f !== tile && !ns.includes(f) && (wt.get(f) || 0) < FAR) {
          wt.set(f, FAR);
          via.delete(f);
        }
    const clubPips = () => {
      if (!club) return;
      const F = FAMILIES[club.fam];
      if (tier) {
        pips.push({
          good: true,
          cluster: true,
          text: `${F.tiers[tier - 1].name} of ${club.size}: ${F.tiers
            .slice(0, tier)
            .map(x => x.perk)
            .join('; ')}`,
        });
        if (tier < 2)
          pips.push({
            good: true,
            hint: true,
            text: `${CLUSTER_AT[1] - club.size} more of the ${F.name.toLowerCase()} family makes it ${/^[AEIOU]/.test(F.tiers[1].name) ? 'an' : 'a'} ${F.tiers[1].name}: ${F.tiers[1].perk}`,
          });
      } else
        pips.push({
          good: true,
          hint: true,
          text: `${CLUSTER_AT[0] - club.size} more of the ${F.name.toLowerCase()} family touching makes ${/^[AEIOU]/.test(F.tiers[0].name) ? 'an' : 'a'} ${F.tiers[0].name}: ${F.tiers[0].perk}`,
        });
    };
    const beside = ty => ns.filter(n => n && n.b && !n.flooded && n.b.type === ty);
    const of = ty => beside(ty).concat([...wt.keys()].filter(f => f.b.type === ty));
    const wOf = n => (wt.get(n) || 1) * (n.b && n.b.fame ? 2 : 1); // a renowned site counts twice as a neighbour (#134)
    const lv = list => list.reduce((a, n) => a + n.b.level * wOf(n), 0);
    const cnt = list => list.reduce((a, n) => a + wOf(n), 0);
    let mult = 1,
      val = 0;
    // fresh water beside something that grows in open ground: a river gives twice what a pond does
    const watered = fw => {
      const rivers = fw.filter(n => n.river),
        ponds = fw.filter(n => !n.river);
      add(WATERED.river * rivers.length, rivers.length > 1 ? 'the river beside it' : 'a river beside it', rivers);
      add(WATERED.pond * ponds.length, ponds.length > 1 ? 'ponds beside it' : 'a pond beside it', ponds);
    };
    // what it comes through, by name: a storehouse, a warehouse, a logistics hub, a station
    const storeWord = tiles => {
      const h = (tiles || []).map(n => via.get(n)).find(x => x && x.b);
      return h ? nameOf(h.b).toLowerCase() : 'storehouse';
    };
    const add = (pct, text, tiles) => {
      if (!pct) return;
      if (pct > 0) pct *= ADJ;
      const hub = (tiles || []).filter(n => via.has(n)).length;
      mult += pct / 100;
      pips.push({
        good: pct > 0,
        text: `${pct > 0 ? '+' : '−'}${Math.abs(Math.round(pct))}% ${text}${hub ? `, ${hub === tiles.length ? '' : 'partly '}through the ${storeWord(tiles)}` : ''}`,
      });
      for (const n of tiles || []) links.push(via.has(n) ? { i: n.i, good: pct > 0, via: via.get(n).i } : { i: n.i, good: pct > 0 });
    };
    const per = (list, each, text) => add(lv(list) * each, text, list);
    const seaPips = sh => {
      for (const n of sh) links.push({ i: n.i, good: n.poll < 0.2 });
      const h = tier >= 2 ? 1 : fishHealth(st);
      if (h < 0.97) {
        mult *= h;
        pips.push({ good: false, text: `warm seas: ${Math.round((1 - h) * 100)}% fewer fish` });
      }
      if (sh.some(n => n.poll >= 0.1) || (type === 'boat' && tile.poll >= 0.1))
        pips.push({ good: false, text: 'polluted water: thin nets' });
    };
    let dirtied = false;
    const dirt = () => {
      dirtied = true; // crops and stock take fouled ground far worse than a crew does
      if (tile.poll > 0.08) {
        const p = Math.min(0.8, 1.5 * tile.poll);
        mult *= 1 - p;
        pips.push({ good: false, text: `−${Math.round(p * 100)}% polluted ground` });
      }
    };
    // Any other crew on fouled ground works less. A site that fouls its own ground suffers it too, until Medicine.
    const sick = () => {
      if (dirtied || !DEFS[type].jobs || type === 'habitat' || DEFS[type].on[0] === 'water' || tile.poll <= 0.08) return;
      if (FOULS[type] && has(st, 'medicine')) return;
      const p = Math.min(POLLUTE.crew.max, POLLUTE.crew.per * tile.poll);
      mult *= 1 - p;
      pips.push({
        good: false,
        text: `−${Math.round(p * 100)}% its crew works on polluted ground${FOULS[type] ? ' (Medicine ends this for sites that pollute their own)' : ''}`,
      });
    };
    // ash from a fire: the richest ground on the island while it lasts, for a crop and nothing else (#126)
    let ashX = 1;
    const ashy = () => {
      if (!(tile.ash > 0)) return;
      ashX = ASH.crop; // applied to the whole sum, so it is a clean double whatever else is beside it
      pips.push({ good: true, text: `×${ASH.crop} on fresh ash, for ${Math.ceil(tile.ash / 60)} more min` });
    };
    const producer = !!DEFS[type].out;
    if (type === 'farm') {
      val = 0.27 * level;
      const dry = st.fx.drought && tier < 1 && !has(st, 'lifesupport'); // a breadbasket keeps its water and its harvest through a dry spell, and so does sealed growing
      watered(freshTiles(st, tile, !dry));
      if (!freshTiles(st, tile, true).length && tainted(st, tile)) pips.push({ good: false, text: 'the river here is tainted' });
      if (tile.terrain === 'hill') {
        mult *= 0.8;
        pips.push({ good: true, text: 'terraced: a fifth less, but the soil never wears out' });
      }
      if (tile.soil < 0.85) {
        mult *= 0.4 + 0.6 * tile.soil;
        pips.push({ good: false, text: `−${Math.round((1 - tile.soil) * 60)}% worn-out soil` });
      }
      dirt();
      ashy();
      if (st.fx.rains) mult *= 1.3;
      if (dry) mult *= 0.75;
    } else if (type === 'pasture') {
      val = tile.feat === 'herd' ? HERD_FOOD * level * (0.3 + 0.7 * tile.stock) : 0;
      pips.push(
        tile.feat === 'herd' ? { good: true, text: `herd at ${Math.round(tile.stock * 100)}%` } : { good: false, text: 'no herd here' },
      );
      // a herd drinks: fresh water beside a pasture counts as it does for a farm, and dries up with it in a dry spell
      watered(freshTiles(st, tile, !(st.fx.drought && tier < 1 && !has(st, 'lifesupport'))));
      dirt();
      if (st.fx.rains) mult *= 1.3;
    } else if (type === 'dock') {
      // every shoal beside it is fished; the best counts in full and the rest for half
      const sh = ns.filter(n => n && n.feat === 'shoal').sort((a, b) => b.stock - a.stock);
      {
        const weed = ns.filter(n => n && n.kelp);
        add(25 * weed.reduce((a, n) => a + kelpOf(n), 0), 'kelp beside it', weed); // as a boat does
      }
      {
        const reeds = ns.filter(n => n && grownMarsh(n) && !n.flooded);
        add(50 * reeds.length, 'marsh beside it', reeds);
      }
      val = sh.length ? 0.25 * level * sh.reduce((a, n, i) => a + shoalWorth(n) * (i ? 0.5 : 1), 0) : 0.05 * level;
      pips.push(
        sh.length
          ? { good: true, text: `works ${sh.length} shoal${sh.length > 1 ? 's' : ''}` }
          : { good: false, text: 'no shoal in reach, thin catch' },
      );
      seaPips(sh);
      if (redTideAt(st, tile) && tier < 1) mult *= 0.5;
    } else if (type === 'boat') {
      const sh = tile.feat === 'shoal' ? [tile] : [];
      {
        const weed = ns.filter(n => n && n.kelp);
        add(25 * weed.reduce((a, n) => a + kelpOf(n), 0), 'kelp beside it', weed);
      }
      {
        const reeds = ns.filter(n => n && grownMarsh(n) && !n.flooded);
        add(50 * reeds.length, 'marsh beside it', reeds);
      }
      if (has(st, 'propulsion')) add(NEAR, 'engines: it ranges further', []);
      val = sh.length ? 0.3 * level * shoalWorth(tile) : 0;
      pips.push(
        sh.length
          ? { good: tile.stock > 0.4, text: `works the shoal under it (${Math.round(tile.stock * 100)}% stocked)` }
          : { good: false, text: 'the shoal is gone' },
      );
      seaPips(sh);
      if (redTideAt(st, tile) && tier < 1) mult *= 0.5;
    } else if (type === 'dredge') {
      val = tile.feat === 'nodules' && tile.ore > 0 ? NODULES.rate * level : 0;
      pips.push(
        val ? { good: tile.ore > 150, text: `${Math.round(tile.ore)} ore left in the field` } : { good: false, text: 'no nodules here' },
      );
    } else if (type === 'well' || type === 'rig') {
      val = tile.feat === 'oil' && tile.ore > 0 ? (type === 'rig' ? OIL.rig : OIL.well) * level : 0;
      pips.push(val ? { good: tile.ore > 200, text: `${Math.round(tile.ore)} crude left here` } : { good: false, text: 'no oil here' });
    } else if (type === 'camp') {
      // every stand in reach is worked; the three best count in full and the rest for half. More crews work them all harder.
      const f = ns.filter(liveForest).sort((a, b) => b.stand - a.stand);
      val = CAMP_TILE * level * f.reduce((a, n, i) => a + n.stand * (i < 3 ? 1 : 0.5), 0);
      pips.push(
        f.length
          ? { good: true, text: `works the ${f.length} forest tile${f.length > 1 ? 's' : ''} in reach` }
          : { good: false, text: 'no forest in reach' },
      );
      for (const n of f) links.push({ i: n.i, good: true });
    } else if (type === 'mine') {
      val = tile.ore > 0 ? (tile.feat === 'vein' ? MINE_ORE : 0.2) * level : 0; // off a vein only for a mine that was there before the rule
      if (tile.feat !== 'vein') pips.push({ good: false, text: 'no vein under it: it digs poor rock and cannot grow' });
      if (tile.ore <= 0) pips.push({ good: false, text: 'no ore here: the deposit was stripped' });
      const rock = ns.filter(n => n && !n.flooded && (n.terrain === 'hill' || n.terrain === 'peak') && !(n.b && DIGS.includes(n.b.type)));
      add(rock.length * 20, 'rock around it that nothing else is digging', []);
    } else if (type === 'drill') {
      val = 0.25 * level;
      pips.push({ good: true, text: 'cuts ore from far below: it never runs out' });
    } else if (type === 'smelter' || type === 'arc') {
      val = TURNS[type] * level;
    } else if (type === 'kiln') {
      val = FUEL.kiln * level;
    } else if (type === 'pit') {
      val = tile.feat === 'coal' && tile.ore > 0 ? FUEL.pit * level : 0;
      pips.push(
        tile.feat === 'coal' && tile.ore > 0
          ? { good: tile.ore > 100, text: `${Math.round(tile.ore)} coal left here` }
          : { good: false, text: 'no coal here' },
      );
    } else if (type === 'factory') {
      val = TURNS.factory * level;
    } else if (type === 'refinery') {
      val = OIL.fuel * level;
    } else if (type === 'still') {
      val = FUEL.still * level;
    } else if (type === 'quarry') {
      val = 0.22 * level;
      const rock = ns.filter(n => n && !n.flooded && (n.terrain === 'hill' || n.terrain === 'peak') && !(n.b && DIGS.includes(n.b.type)));
      add(rock.length * 20, 'rock around it that nothing else is digging', []);
    } else if (type === 'bore') {
      val = tile.feat === 'helium' && tile.ore > 0 ? 0.12 * level : 0;
      pips.push(val ? { good: tile.ore > 60, text: `${Math.round(tile.ore)} helium left here` } : { good: false, text: 'no helium here' });
    } else if (type === 'cryo') {
      val = TURNS.cryo * level;
    } else if (type === 'lab') {
      val = (0.1 * jobsAt('lab', level)) / jobsAt('lab', 1); // every person in a lab is worth the same
      if (level > 1)
        pips.push({ good: true, text: `level ${level}: a crew of ${jobsAt('lab', level)}, each worth as much as the first four` });
    } else if (type === 'habitat') {
      const fw = freshTiles(st, tile),
        sea = nbrs(st, tile).filter(n => n && (n.terrain === 'sea' || n.flooded)),
        f = ns.filter(liveForest),
        hab = of('habitat');
      const ind = ns.filter(n => n && n.b && INDUSTRY.includes(n.b.type));
      const clean = has(st, 'medicine') || has(st, 'simulacrum'),
        foul = !clean && tile.poll > 0.3 ? 1 : 0,
        bare = tile.terrain === 'barren' && !has(st, 'simulacrum') ? 1 : 0,
        village = tier ? 1 : 0;
      // homes beside it count in full, as do homes a station joins to it; homes joined only by a storehouse count for half
      const habW = hab.reduce((a, n) => a + (via.has(n) && via.get(n).b && via.get(n).b.type === 'storehouse' ? STN.store : wOf(n)), 0),
        near = f.length + habW * (level >= 2 ? 2 : 1), // a block and a tower count the homes beside them in full, a cottage at half
        stop = stationsOver(st, tile)[0] || null,
        plain = HOME.rooms[0], // what a station multiplies: a cottage's own rooms, before anything around it
        size = HOME.rooms[Math.min(3, level) - 1] / HOME.rooms[0], // a block is two and a half cottages, a tower five: so is all that the land gives it
        byStop = stop ? (STN.rooms[stnTier(stop) - 1] - 1) * plain : 0;
      val = Math.round(
        size *
          Math.max(
            1,
            Math.round(
              plain +
                (fw.length ? 1 : 0) +
                (sea.length ? SEASIDE : 0) +
                0.5 * near +
                village +
                byStop -
                (clean ? 0 : ind.length) -
                foul -
                bare,
            ),
          ),
      );
      if (level > 1)
        pips.push({
          good: true,
          text: `a ${HOME.names[Math.min(3, level) - 1].toLowerCase()}: ${size} times a cottage's rooms${level >= 3 ? ', and it draws 1 power' : ''}`,
        });
      if (fw.length) {
        pips.push({ good: true, text: `+${size} room${size > 1 ? 's' : ''} by fresh water` });
        for (const n of fw) links.push({ i: n.i, good: true });
      }
      if (sea.length) {
        pips.push({ good: true, text: `+${SEASIDE * size} rooms beside the sea` });
        for (const n of sea) links.push({ i: n.i, good: true });
      }
      if (f.length) {
        pips.push({ good: true, text: `+${0.5 * size} room${size > 1 ? 's' : ''} for each forest beside it (${f.length})` });
        for (const n of f) links.push({ i: n.i, good: true });
      }
      if (hab.length) {
        pips.push({
          good: true,
          text: `+${(level >= 2 ? 1 : 0.5) * size} room${(level >= 2 ? 1 : 0.5) * size > 1 ? 's' : ''} for each home beside it${hab.some(n => via.has(n)) ? ' or joined to it by a station, half that through a storehouse' : ''} (${hab.length})`,
        });
        for (const n of hab) links.push(via.has(n) ? { i: n.i, good: true, via: via.get(n).i } : { i: n.i, good: true });
      }
      if (stop) {
        pips.push({
          good: true,
          text: `×${STN.rooms[stnTier(stop) - 1]} its own rooms in range of a ${STN.names[stnTier(stop) - 1].toLowerCase()}`,
        });
        if (stop.tile) links.push({ i: stop.tile.i, good: true });
      }
      if (village) pips.push({ good: true, text: 'Village: +1 room a level' });
      if (ind.length) {
        pips.push({ good: false, text: `−${ind.length} room a level beside industry` });
        for (const n of ind) links.push({ i: n.i, good: false });
      }
      if (foul) pips.push({ good: false, text: '−1 room a level on polluted ground' });
      if (bare) pips.push({ good: false, text: '−1 room a level on bare ground' });
      // renown holds a quarter more rooms (#134): homes return here, before the producers' sum below
      if (tile.b && tile.b.type === 'habitat' && tile.b.fame) {
        val = Math.round(val * (1 + RENOWN));
        pips.push({ good: true, text: `renowned: +${Math.round(RENOWN * 100)}% rooms` });
      }
      clubPips();
      return { val, pips, links, potential: val };
    } else if (type === 'wheel') {
      const flow = wheelPower(st, tile);
      val = st.fx.drought || st.dam > st.t ? 0 : Math.round(flow * LEVELUP[level - 1]) * (has(st, 'dams') ? 2 : 1);
      if (has(st, 'dams')) pips.push({ good: true, text: 'hydroelectrics: twice the power' });
      pips.push(
        flow > RIVER.wheel
          ? { good: true, text: `+${flow - RIVER.wheel} power from the river above it: more water, more power` }
          : { good: false, hint: true, text: 'near the head of the river: further down it runs stronger' },
      );
    } else if (type === 'turbine') {
      const sea = decked(tile),
        up = sea ? 3 : Math.min(3, Math.max(0, tile.elev - 3)),
        tb = sea ? ns.filter(n => n && n.b && n.b.type === 'turbine' && decked(n)) : beside('turbine');
      val = st.fx.calm ? 0 : Math.round(LEVELUP[level - 1] * (2 + up + tb.length)) * (st.fx.storm ? 1.5 : 1);
      if (st.fx.storm) pips.push({ good: true, text: 'a storm: half as much again' });
      pips.push(
        sea
          ? { good: true, text: '+3 power from the open sea wind, more as it grows' }
          : up
            ? { good: true, text: `+${up} power from height, more as it grows` }
            : { good: false, text: 'low ground, weak wind' },
      );
      if (tb.length) {
        pips.push({ good: true, text: `+${tb.length} power from turbines together, more as it grows` });
        for (const n of tb) links.push({ i: n.i, good: true });
      }
    } else if (FIRE[type]) val = FIRE[type].p * LEVELUP[level - 1];
    else if (type === 'tidal') {
      const coast = ns.some(n => n && !n.flooded && n.terrain !== 'sea' && n.terrain !== 'lake');
      val = Math.round((coast ? 3 : 1) * LEVELUP[level - 1]) * (has(st, 'dams') ? 2 : 1);
      if (has(st, 'dams')) pips.push({ good: true, text: 'hydroelectrics: twice the power' });
      pips.push(
        coast
          ? { good: true, text: 'the tide runs hard along the shore' }
          : { good: false, text: 'the coast has moved away: a third of the power' },
      );
    } else if (type === 'dam') {
      val = Math.round(10 * LEVELUP[level - 1] * 2); // a dam has its turbines from the day it is built
      const up = !tile.b && upstream(st, tile);
      if (up) {
        pips.push({
          good: !up.b,
          text: up.b ? `drowns the ${DEFS[up.b.type].name.toLowerCase()} upstream into a pond` : 'drowns the tile upstream into a pond',
        });
        links.push({ i: up.i, good: false });
      }
      if (has(st, 'dams')) pips.push({ good: true, text: 'hydroelectrics: twice the power' });
    } else if (type === 'fusion') {
      val = FUSION.p * LEVELUP[level - 1];
      pips.push({ good: st.res.helium > 20, text: `burns helium: ${Math.round(st.res.helium)} in store` });
    } else if (type === 'reactor') {
      val = REACTOR.p * LEVELUP[level - 1];
      const fw = freshTiles(st, tile);
      pips.push(
        fw.length
          ? { good: true, text: 'cooled by fresh water beside it' }
          : { good: false, text: 'no fresh water beside it: it will melt down' },
      );
      for (const n of fw) links.push({ i: n.i, good: true });
      if (floodLevel(tile) - st.sea < 1.5) pips.push({ good: false, text: 'the sea is close. If it reaches the reactor, it melts down' });
    } else if (type === 'umine') {
      val = tile.feat === 'uranium' && tile.ore > 0 ? 0.04 * level : 0;
      pips.push(
        val ? { good: tile.ore > 60, text: `${Math.round(tile.ore)} uranium left here` } : { good: false, text: 'no uranium here' },
      );
    } else if (type === 'storehouse') {
      val = STORE_BY[Math.min(3, level) - 1];
      const here = tile.b && tile.b.type === 'storehouse' && tile.b.level === level ? tile.b : null,
        tier = here ? tierOfStore(here) : level;
      const around = (level >= 3 ? st.list.filter(t => t !== tile && hexDist(t, tile) <= SINK.reach) : ns).filter(
          n => n && n.b && !n.flooded && n.b.type !== 'storehouse',
        ),
        prod = around.filter(n => DEFS[n.b.type].out);
      const net = here ? network(st, tile) : { link: 1, track: 0, length: 1 },
        sink = here ? here.sink || 0 : 0;
      pips.push({
        good: true,
        text: `lifts ${prod.length} producer${prod.length === 1 ? '' : 's'} ${level >= 3 ? 'within two tiles' : 'beside it'}: ×${+((1 + HUB * tier + (tier >= 3 ? sink / SINK.per : 0)) * net.link).toFixed(2)} on everything they make`,
      });
      pips.push({
        good: around.length > 1,
        text:
          around.length > 1
            ? `links the ${around.length} sites ${level >= 3 ? 'within two tiles' : 'around it'} as neighbours`
            : 'links nothing yet: it needs two sites in reach',
      });
      if (level >= 2) {
        if (here && tier < level)
          pips.push({ good: false, text: 'no power: it works as a plain storehouse, and track does nothing for it' });
        else if (net.track)
          pips.push({
            good: true,
            text: `joined to ${net.length - 1} other${net.length > 2 ? 's' : ''} by ${net.track} tile${net.track > 1 ? 's' : ''} of track: ×${+net.link.toFixed(2)} for everything on the line`,
          });
        else
          pips.push({
            good: true,
            hint: true,
            text: `takes 1 power. Track to another warehouse makes them one, and adds ${Math.round(TRACK.each * 100)}% for every tile of track, up to ${Math.round(TRACK.max * 100)}%`,
          });
      }
      if (level >= 3)
        pips.push({
          good: sink > 0,
          hint: !sink,
          text:
            sink > 0
              ? `using ${Math.round(sink)} spare power: +${Math.round((sink / SINK.per) * 100)}% on top`
              : `uses all the spare power it can reach: +100% for every ${SINK.per}`,
        });
      for (const n of around) links.push({ i: n.i, good: true });
    } else if (type === 'plantation' || type === 'grove') {
      val = (type === 'grove' ? 0.2 : PLANTATION) * LEVELUP[level - 1];
      if (type === 'plantation') (watered(freshTiles(st, tile)), ashy());
      if (type === 'grove') {
        pips.push({ good: true, text: 'cools the world nearly twice as much as a tile of old forest, a level' });
        dirtied = true; // under glass: what is in the ground and the air outside does not reach it
        if (tile.poll > 0.08) pips.push({ good: true, text: 'under glass: the pollution here does not touch it' });
      } else dirt();
    } else if (type === 'pub') {
      val = 0;
      const P = pubT(level),
        near = P.reach > 1 ? st.list.filter(n => n !== tile && hexDist(n, tile) <= P.reach) : ns,
        where = P.reach > 1 ? 'within two tiles' : 'beside it';
      const crews = near.filter(n => n && n.b && !n.flooded && DEFS[n.b.type].jobs && n.b.type !== 'pub'),
        homes = near.filter(n => n && n.b && !n.flooded && n.b.type === 'habitat');
      pips.push(
        crews.length
          ? { good: true, text: `${crews.length} crew${crews.length > 1 ? 's' : ''} ${where} work ${P.lift}% better` }
          : { good: false, hint: true, text: `no site with a crew ${where} yet` },
      );
      pips.push(
        homes.length
          ? {
              good: true,
              text: `${homes.length} habitat${homes.length > 1 ? 's' : ''} ${where} ${homes.length > 1 ? 'are' : 'is'} happier`,
            }
          : { good: false, hint: true, text: `no habitat ${where} yet` },
      );
      pips.push({
        good: st.res.food > 30,
        text: `eats ${Math.round(P.food * 60)} food a minute${P.fuel ? ` and burns ${Math.round(P.fuel * 60)} fuel` : ''}`,
      });
      for (const n of crews.concat(homes)) links.push({ i: n.i, good: true });
    } else if (CATALYST[type]) {
      const C = CATALYST[type];
      val = 0;
      // everything it lifts: what it touches, and what a storehouse or its cluster carries it to
      const reach = new Map();
      for (const n of ns) if (n && n.b && !n.flooded) reach.set(n, 1);
      for (const [f, w] of wt) if (!reach.has(f)) reach.set(f, w);
      const wood = [...reach.keys()].filter(n => C.lifts.includes(n.b.type)),
        kilns = [...reach.keys()].filter(n => n.b.type === C.side);
      const far = wood.filter(n => !ns.includes(n)).length;
      const idle = tile.b && tile.b.type === type && !(tile.b.out > 0);
      if (wood.length)
        pips.push({
          good: !idle,
          text: `${idle ? 'would lift' : 'lifts'} ${wood.length} ${C.what}${wood.length > 1 ? 's' : ''} by ${C.pct * level}%${far ? ` (${far === wood.length ? 'all' : far} through a storehouse or its cluster${wood.some(n => reach.get(n) < 1) ? ', some at half strength' : ''})` : ''}`,
        });
      else pips.push({ good: false, hint: true, text: `no ${C.none} in reach yet` });
      if (kilns.length)
        pips.push({
          good: !idle,
          text: `${kilns.length} ${DEFS[C.side].name.toLowerCase()}${kilns.length > 1 ? 's' : ''} ${idle ? 'would make' : 'make'}${kilns.length > 1 || idle ? '' : 's'} +25% beside it`,
        });
      if (idle) pips.push({ good: false, text: 'no crew: it boosts nothing until it has one' });
      for (const n of wood.concat(kilns)) links.push({ i: n.i, good: true });
    } else if (type === 'station') {
      val = 0;
      const ghost = { type, level, tile, id: -1 },
        me = tile.b && tile.b.type === 'station' && tile.b.level === level ? tile.b : ghost,
        tierNow = stnTier(me),
        range = STN.range[tierNow - 1],
        was = st.trial;
      if (!tile.b) st.trial = ghost;
      const line = lineOf(st, me);
      st.trial = was;
      const live = b => b.tile && b.tile !== tile && !b.tile.flooded,
        town = st.bld.filter(b => live(b) && (b.type === 'habitat' || b.type === 'pub') && hexDist(b.tile, tile) <= range),
        homes = st.bld.filter(b => live(b) && b.type === 'habitat' && line.some(e => hexDist(e.tile, b.tile) <= walkReach(st))),
        works = st.bld.filter(b => live(b) && commutes(b.type) && hexDist(b.tile, tile) <= range);
      pips.push({
        good: true,
        text: `${STN.names[level - 1]}: reaches ${STN.range[level - 1]} tile${STN.range[level - 1] > 1 ? 's' : ''}; habitats in range hold ×${STN.rooms[level - 1]} their own rooms`,
      });
      if (tierNow < level) pips.push({ good: false, text: `no power: it works as a ${STN.names[0].toLowerCase()}` });
      pips.push(
        town.length
          ? {
              good: true,
              text: `joins ${town.length} home${town.length > 1 ? 's and pubs' : ' or pub'} in range as neighbours, and carries a pub to all of them`,
            }
          : { good: false, hint: true, text: 'no homes in range yet: it belongs in the middle of a town' },
      );
      pips.push(
        line.length > 1
          ? { good: true, text: `on a rail line of ${line.length} stations` }
          : { good: false, hint: true, text: 'no other stop on its track yet: lay track from here to a station or a warehouse' },
      );
      pips.push(
        homes.length
          ? { good: true, text: `${homes.length} home${homes.length > 1 ? 's' : ''} within a walk of the rail line` }
          : { good: false, hint: true, text: 'no homes within a walk of the rail line yet' },
      );
      pips.push(
        works.length
          ? { good: true, text: `${works.length} site${works.length > 1 ? 's' : ''} with a crew in its range` }
          : { good: false, hint: true, text: 'no sites with a crew in its range yet' },
      );
      for (const b of [
        ...new Set(
          town.concat(
            homes,
            works,
            line.filter(e => e.tile && e.tile !== tile),
          ),
        ),
      ])
        links.push({ i: b.tile.i, good: true });
    } else if (type === 'substation') {
      val = SUB_CAP[level - 1];
      const others = st.bld.filter(b => b.type === 'substation' && b.tile !== tile && hexDist(b.tile, tile) <= CABLE.reach),
        nearest = !tile.b && nearStation(st, tile);
      const reachT = st.list.filter(t => t !== tile && hexDist(t, tile) <= level),
        srcs = reachT.filter(t => t.b && SOURCES.includes(t.b.type)),
        users = reachT.filter(t => t.b && !t.flooded && DEFS[t.b.type].need);
      pips.push({
        good: true,
        text: `joins everything within ${level} tile${level > 1 ? 's' : ''} into one sub-grid, and carries ${SUB_CAP[level - 1]} power`,
      });
      pips.push(
        srcs.length
          ? { good: true, text: `${srcs.length} power source${srcs.length > 1 ? 's' : ''} in reach` }
          : { good: false, hint: true, text: 'no power source in reach of this one' },
      );
      if (users.length) pips.push({ good: true, text: `${users.length} site${users.length > 1 ? 's' : ''} in reach that need power` });
      for (const t of srcs.concat(users)) links.push({ i: t.i, good: true });
      if (nearest) {
        const d = hexDist(nearest.tile, tile);
        pips.push({
          good: true,
          text: `joins ${others.length > 1 ? `${others.length} substations` : 'the substation'} within ${CABLE.reach} tiles: ${CABLE.steel * d} steel of cable to the nearest`,
        });
      } else if (others.length)
        pips.push({
          good: true,
          text: `cabled to ${others.length} other${others.length > 1 ? 's' : ''}: one grid, and no more power crosses it than its weakest substation carries`,
        });
      else pips.push({ good: true, hint: true, text: `any other within ${CABLE.reach} tiles joins it by cable` });
      for (const o of others) links.push({ i: o.tile.i, good: true });
    } else if (type === 'greenhouse') {
      val = 0.4 * LEVELUP[level - 1];
      const fw = freshTiles(st, tile);
      if (fw.length) add(33 * fw.length, 'fresh water', fw);
      const hot = powerNeed('greenhouse', 1, st);
      if (hot > DEFS.greenhouse.need) pips.push({ good: false, text: `the world is warm: ${hot} power a level to keep it cool` });
    } else if (type === 'capture') {
      val = LEVELUP[level - 1] * DEFS.capture.cool;
      const dirty = ns.filter(n => n && n.b && FIRE[n.b.type]);
      if (dirty.length) pips.push({ good: false, text: 'steam power beside it: the smoke undoes much of its work' });
    } else if (type === 'hole') {
      val = 1;
      pips.push({ good: true, text: 'while it has power, no stock has a limit' });
    } else if (type === 'pump') {
      val = 1;
      const dry = ns.filter(n => n && !n.flooded && n.terrain !== 'sea').length + 1;
      pips.push({ good: true, text: `keeps ${dry} tile${dry > 1 ? 's' : ''} dry against a sea one level higher` });
    } else if (type === 'pad') {
      val = LEVELUP[level - 1];
      pips.push({ good: true, text: `level ${tile.elev} ground` });
    }
    sick();
    if (RIVER.wood.includes(type)) {
      const mills = ns.filter(
        n => n && n.b && n.b.type === 'sawmill' && !n.flooded && (n.b.out > 0 || n.b.id === -1) && freshTiles(st, n).length,
      );
      if (mills.length) add(RIVER.pct, 'a sawmill on the water beside it', mills);
    }
    if (type === 'sawmill')
      pips.push(
        freshTiles(st, tile).length
          ? { good: true, text: `on the water: the camps it touches make ${RIVER.pct}% more again` }
          : { good: true, hint: true, text: `beside clean fresh water, the camps it touches make ${RIVER.pct}% more again` },
      );
    if (RIVER.likes.includes(type)) {
      // works that use water do better beside it, and foul it for everything downstream
      const fw = freshTiles(st, tile);
      if (fw.length) add(RIVER.pct, 'fresh water beside it', fw);
      else pips.push({ good: true, hint: true, text: `+${RIVER.pct}% beside clean fresh water` });
    }
    if (FOULS[type]) {
      // what it would do to the ground around it
      const pl = plumeOf(st, type, tile, level).filter(o => o.t !== tile && !isWet(o.t)),
        homes = pl.filter(o => o.t.b && o.t.b.type === 'habitat'),
        crews = pl.filter(o => o.t.b && o.t.b.type !== 'habitat' && DEFS[o.t.b.type].jobs),
        woods = pl.filter(o => liveForest(o.t)),
        water = plumeOf(st, type, tile, level).some(o => isFresh(o.t) || isWet(o.t));
      const hit = [
        homes.length ? `${homes.length} home${homes.length > 1 ? 's' : ''}` : '',
        crews.length ? `${crews.length} crew${crews.length > 1 ? 's' : ''}` : '',
        woods.length ? `${woods.length} forest${woods.length > 1 ? 's' : ''}` : '',
      ].filter(Boolean);
      pips.push({
        good: false,
        foul: true,
        text: `pollutes the ground within ${FOULS[type][1]} tile${FOULS[type][1] > 1 ? 's' : ''}${hit.length ? ': ' + hit.join(', ') + ' in it' : ''}${water ? ', and water that will carry it off' : ''}`,
      });
      for (const o of homes.concat(crews)) links.push({ i: o.t.i, good: false });
    }
    // what this kind of site likes beside it; likes with the same wording are counted together
    if (type !== 'habitat') {
      const byText = new Map();
      for (const l of LIKES[type] || [])
        byText.set(l.text, {
          pct: l.pct,
          list: (byText.get(l.text) || { list: [] }).list.concat(of(l.of).filter(n => !DEFS[n.b.type].service || n.b.out > 0)),
        });
      for (const [text, g] of byText) per(g.list, g.pct, text);
    }
    if (producer && type !== 'lab' && has(st, 'guilds'))
      per(
        of('lab').filter(n => n.b.id === -1 || n.b.out > 0), // only a lab that is working teaches
        25,
        'a working lab, teaching',
      );
    if (DEFS[type].jobs && type !== 'pub') {
      const best = pubsFor(st, tile).sort((a, b) => pubT(pubAt(b)).lift - pubT(pubAt(a)).lift || b.level - a.level)[0];
      if (best)
        add(
          pubT(pubAt(best)).lift,
          `a ${pubT(pubAt(best)).name.toLowerCase()} ${hexDist(best.tile, tile) <= 1 ? 'beside it' : 'in reach'}`,
          [best.tile],
        );
    } // only the best one counts
    if (SOURCES.includes(type)) {
      if (tier >= 2) {
        val = Math.round(val * 1.25);
      }
    }
    clubPips();
    // power reaches only the sites beside its source, until the grid is built
    if (SOURCES.includes(type)) {
      const users = ns.filter(n => n && n.b && !n.flooded && DEFS[n.b.type].need);
      pips.push({
        good: users.length > 0,
        text: users.length ? `powers ${users.length} site${users.length > 1 ? 's' : ''} beside it` : 'nothing beside it needs power yet',
      });
      for (const n of users) links.push({ i: n.i, good: true });
    }
    let unplugged = false;
    if (DEFS[type].need && !has(st, 'grid') && !(DEFS[type].hand && level < 2) && !(type === 'storehouse' && level < 2)) {
      // a plain storehouse needs no power: only a warehouse does
      let src = feeds(st, tile)
        .map(x => x.tile)
        .filter(Boolean);
      // a campus shares its sources: this lab's own, or the campus of a lab beside it
      if (type === 'lab' && !src.length) {
        const mate = [tile.b]
          .concat(ns.map(n => n && n.b))
          .find(x => x && x.type === 'lab' && x.fam === 'learning' && x.tier >= 1 && sourcesFor(st, x).length);
        if (mate) src = sourcesFor(st, mate).map(x => x.tile);
      }
      if (DEFS[type].hand) {
        if (!src.length) pips.push({ good: false, text: 'no power source beside it: it works as level 1 until there is' });
      } else if (src.length) {
        pips.push({ good: true, text: `power from the ${DEFS[src[0].b.type].name.toLowerCase()} beside it` });
        for (const n of src) links.push({ i: n.i, good: true });
      } else {
        unplugged = true;
        pips.push({ good: false, text: 'no power source beside it: it would stand idle' });
      }
    }
    if (INDUSTRY.includes(type)) {
      const hab = beside('habitat');
      if (hab.length) {
        pips.push({ good: false, text: `crowds ${hab.length} habitat${hab.length > 1 ? 's' : ''}` });
        for (const n of hab) links.push({ i: n.i, good: false });
      }
    }
    if (tile.terrain === 'forest') pips.push({ good: false, text: 'clears this forest' });
    if (producer && level > 1) {
      val *= LEVELUP[level - 1] / level;
      pips.unshift({ good: true, text: `level ${level}: ${LEVELUP[level - 1]} times the work of level 1, with ${level} crews` });
    }
    const kf = knownFeat(st, tile),
      digs = { coal: 'pit', oil: type === 'rig' ? 'rig' : 'well', vein: 'mine' }[kf];
    if (tile.spring && !tile.b) pips.push({ good: false, text: 'stands on a spring: building here caps it for good' });
    if (tile.find === 'ruin' && !tile.b)
      pips.push(
        type === 'habitat'
          ? { good: true, text: 'old foundations: it starts as a block' }
          : { good: false, text: 'stands on a ruin: only a home keeps its old foundations' },
      );
    if (digs && type !== digs)
      pips.push({
        good: false,
        text: `stands on ${kf === 'coal' ? 'a coal seam' : kf === 'oil' ? 'an oil seep' : 'an ore vein'}: it cannot be worked while this is here`,
      });
    // a crew that lives within reach is one more good neighbour: up to WALK.bonus percent, by the share of it that does
    const cm = commute(st, type, tile, level);
    if (cm.crew) {
      const housed = Math.min(cm.crew, Math.floor(cm.rooms)),
        how = has(st, 'drones') ? 'on the island' : 'within reach',
        pct = WALK.bonus * cm.share;
      if (pct > 0) {
        mult += pct / 100;
        pips.push({
          good: true,
          commute: true,
          text: `+${Math.round(pct)}% ${cm.share >= 0.999 ? `its crew of ${cm.crew} lives ${how}` : `${housed} of its crew of ${cm.crew} live ${how}`}${cm.homes.some(o => o.by === 'rail') ? ', by rail' : ''}`,
        });
      }
      if (cm.share < 0.999)
        pips.push({
          good: true,
          hint: true,
          commute: true,
          text: `${housed ? 'house the rest of its crew' : `house its crew of ${cm.crew}`} ${how} for +${Math.round(WALK.bonus - pct)}%${pct ? ' more' : ''}`,
        });
      for (const o of cm.homes) if (o.h.tile && !links.some(l => l.i === o.h.tile.i)) links.push({ i: o.h.tile.i, good: true });
    }
    // Three kinds of bonus multiply each other: neighbours (summed above), a storehouse beside it, and its cluster.
    let hubX = 1,
      clubX = 1;
    if (producer) {
      const hubs = hubsNear(st, tile);
      if (hubs.length) {
        const best = hubs.map(n => ({ n, w: hubWorth(st, n) })).sort((a, b) => b.w.x - a.w.x)[0],
          w = best.w;
        hubX = w.x;
        pips.push({
          good: true,
          text: `×${+hubX.toFixed(2)} ${STORE_NAMES[w.tier - 1].toLowerCase()} ${ns.includes(best.n) ? 'beside it' : 'in reach'}${w.track ? `, on ${w.track} tile${w.track > 1 ? 's' : ''} of track (×${+w.link.toFixed(2)})` : ''}${w.sink ? `, using ${Math.round(w.sink)} power` : ''}`,
        });
        if (best.n.b.level > w.tier)
          pips.push({ good: false, text: `the ${STORE_NAMES[best.n.b.level - 1].toLowerCase()} has no power: it works as a storehouse` });
        for (const n of hubs) links.push({ i: n.i, good: true });
      }
      if (tier) {
        clubX = CLUSTER_X[tier - 1];
        pips.push({ good: true, cluster: true, text: `×${clubX} ${club.name}` });
      }
      const kinds = [
        [mult, 'neighbours'],
        [hubX, 'storehouse'],
        [clubX, 'cluster'],
      ].filter(k => Math.abs(k[0] - 1) > 0.004);
      if (kinds.length > 1)
        pips.push({
          good: true,
          sum: true,
          text: kinds.map(k => `×${+k[0].toFixed(2)} ${k[1]}`).join(' × ') + ` = ×${+(mult * hubX * clubX).toFixed(2)}`,
        });
    }
    if ((type === 'wheel' || type === 'dam') && !tile.river) {
      val = 0; // the river it stood in has been drained
      pips.push({ good: false, text: 'the river here has run dry: it stands still' });
    }
    if (SOIL_SITES.includes(type) && tile.terrain === 'barren') {
      val = 0; // the ground under it has died
      pips.push({
        good: false,
        text: tile.scar
          ? 'the ground is scarred: nothing will grow here again'
          : 'bare ground: nothing grows until it is watered or planted back',
      });
    }
    if (st.fx.eclipse && type === 'farm' && !has(st, 'lifesupport')) {
      val = 0;
      pips.push({ good: false, text: 'an eclipse: nothing grows in the dark' });
    }
    if (st.fx.eclipse && type === 'lab') {
      val *= 2;
      pips.push({ good: true, text: 'an eclipse: twice as much from the sky' });
    }
    const fame = tile.b && tile.b.type === type ? tile.b.fame || 0 : 0;
    if (fame) pips.push({ good: true, text: `renowned: +${Math.round(RENOWN * 100 * fame)}%` });
    const raw = val * mult * ashX * hubX * clubX * (producer ? BASE : 1) * (1 + RENOWN * fame),
      total = type === 'habitat' ? Math.round(raw) : raw;
    return {
      val: unplugged ? 0 : total,
      pips,
      links,
      unplugged,
      potential: total,
      x: { neighbours: mult, hub: hubX, cluster: clubX, commute: 1, housed: cm.crew ? cm.share : 1 }, // commute is kept at 1 for old callers: nothing is cut any more
    };
  }
  // What placing a site here would do to the sites already beside it: [{ i, pct }]
  function ripple(st, type, tile, level) {
    type = siteFor(type, tile);
    const around = nbrs(st, tile).filter(n => n && n.b && !n.flooded);
    if (type === 'habitat' || type === 'station') {
      // a home lifts the sites its people can reach; a station lifts the sites around every station on its line
      const near = (c, r) => {
        for (const n of st.list)
          if (
            n !== tile &&
            n.b &&
            !n.flooded &&
            (commutes(n.b.type) || (type === 'station' && n.b.type === 'habitat')) &&
            !around.includes(n) &&
            hexDist(n, c) <= r
          )
            around.push(n);
      };
      const ghost = { type, level: level || 1, tile, id: -1 };
      if (type === 'habitat') near(tile, walkReach(st));
      // a station lifts what is in its own range, and the sites round every other stop its people can now ride to;
      // a home lifts the sites round every stop on the line of a station it can walk to
      const ends =
        type === 'station' ? [ghost] : st.bld.filter(b => b.type === 'station' && liveSite(b) && hexDist(b.tile, tile) <= walkReach(st));
      for (const e of ends) for (const x of lineOf(st, e)) near(x.tile, stnRange(x));
    }
    if (type === 'pub' && pubT(level || 1).reach > 1)
      for (const n of st.list)
        if (n !== tile && n.b && !n.flooded && !around.includes(n) && hexDist(n, tile) <= pubT(level).reach) around.push(n);
    for (const h of hubsNear(st, tile))
      for (const f of linkedBy(st, h)) if (f && f !== tile && f.b && !f.flooded && !around.includes(f)) around.push(f);
    const reach = clusterAt(st, tile, type);
    if (reach) for (const f of reach.tiles) if (f !== tile && f.b && !around.includes(f)) around.push(f);
    const before = around.map(n => effect(st, n.b.type, n, n.b.level).val);
    const keep = tile.b,
      fake = {
        type,
        level: level || 1,
        combo: null,
        fam: null,
        tier: 0,
        tile,
        id: -1,
        link: 0,
        out: 1,
        staff: 1,
        workers: 0,
        machines: 0,
        cid: -1,
      }; // a stand-in: it must look enough like a site for everything that reads one
    tile.b = fake;
    st.trial = fake;
    // the ground as it would be: building on forest fells it, and whatever was working that forest loses it
    // Worked out twice where that matters: with the forest standing, and felled. The difference is what the felling costs
    // each site, kept apart from what the new site adds to it, so a gain cannot hide a loss.
    const ground = [tile.terrain, tile.stand],
      fells = tile.terrain === 'forest' && !keep,
      beside = nbrs(st, tile),
      standing = fells ? around.map(n => (beside.includes(n) ? effect(st, n.b.type, n, n.b.level).val : null)) : [];
    if (fells) {
      tile.terrain = 'meadow';
      tile.stand = 0;
    }
    const out = [];
    around.forEach((n, k) => {
      const a = effect(st, n.b.type, n, n.b.level).val,
        b = before[k],
        lost = fells && standing[k] !== null ? Math.min(0, a - standing[k]) : 0,
        row = { i: n.i, was: b, now: a, lost, fells: lost < 0 };
      if (b > 0 && Math.abs(a - b) / b > 0.005) out.push({ ...row, pct: Math.round((a / b - 1) * 100) });
      else if (b === 0 && a > 0) out.push({ ...row, pct: 100 });
    });
    [tile.terrain, tile.stand] = ground;
    tile.b = keep;
    st.trial = null;
    return out;
  }
  // The sites a booster is lifting now (a pub, a mill, a sawmill, a crane, a working lab): how many it touches, and how
  // many it reaches only through a store or a station. Read from the sites themselves, so it cannot disagree with them.
  function servedBy(st, b) {
    let beside = 0,
      through = 0;
    for (const x of st.bld) {
      if (x === b || x.tile.flooded) continue;
      const l = effect(st, x.type, x.tile, x.level).links.find(k => k.i === b.tile.i && k.good);
      if (!l) continue;
      if (l.via !== undefined || hexDist(x.tile, b.tile) > 1) through++;
      else beside++;
    }
    return { beside, through, all: beside + through };
  }
  // What a kind of site is counted in, and how much of it a minute a yield comes to. Rooms and power are counted as they
  // stand; everything a site makes is counted by the minute.
  const unitOf = type =>
    type === 'habitat' ? 'rooms' : SOURCES.includes(type) ? 'power' : typeof DEFS[type].out === 'string' ? DEFS[type].out : null;
  const perMin = (type, val) => (type === 'habitat' || SOURCES.includes(type) ? val : val * 60);
  // What the colony gains by building here: the one measure the build preview ranks by. It is the new site's own
  // output at full crew and power, plus what it adds to every site it touches (beside it, through a storehouse, through
  // its cluster, within its people's reach), less what it takes away. Output only: it knows nothing of pollution, of
  // soil or forest wearing thin, or of what the colony will want later.
  //   own   { unit, n }                 what the new site itself makes
  //   rows  [{ i, type, unit, n, lost, via, fells }]  each site it changes, by how much a minute in all (`n`), how much of
  //                                     that is taken by felling the forest under it (`lost`), and how it reaches it
  //   by    { unit: n }                 the whole change, a unit at a time
  //   unit, net                         the headline: the change in the site's own unit, or for a site that makes
  //                                     nothing itself, in the unit it changes most
  //   goods                             everything but rooms and power, added together: a rough size for what a home's
  //                                     people or a storehouse add across many kinds of site
  function siteGain(st, type, tile, level, alone) {
    type = siteFor(type, tile);
    if (type === 'habitat' && tile.find === 'ruin' && !tile.b) level = Math.max(level || 1, 2); // old foundations: a block
    const ef = effect(st, type, tile, level || 1),
      u0 = unitOf(type),
      own = { unit: u0, n: u0 ? perMin(type, ef.val) : 0 },
      hubs = new Set(hubsNear(st, tile).flatMap(h => linkedBy(st, h))),
      club = clusterAt(st, tile, type),
      beside = nbrs(st, tile),
      by = {},
      rows = [];
    if (u0) by[u0] = own.n;
    for (const r of alone ? [] : ripple(st, type, tile, level || 1)) {
      const n = st.list[r.i],
        unit = unitOf(n.b.type);
      if (!unit) continue;
      const d = perMin(n.b.type, r.now - r.was);
      by[unit] = (by[unit] || 0) + d;
      rows.push({
        i: r.i,
        type: n.b.type,
        unit,
        n: d,
        lost: perMin(n.b.type, r.lost), // the part of that which is the forest under the new site being felled (0 or less)
        fells: r.fells,
        via: beside.includes(n) ? 'beside' : hubs.has(n) ? 'storehouse' : club && club.tiles.includes(n) ? 'cluster' : 'reach',
      });
    }
    const unit = u0 || Object.keys(by).sort((a, b) => Math.abs(by[b]) - Math.abs(by[a]))[0] || null;
    return {
      own,
      rows,
      by,
      unit,
      net: unit ? by[unit] || 0 : 0,
      goods: Object.entries(by).reduce((a, [k, v]) => a + (k === 'rooms' || k === 'power' ? 0 : v), 0),
      ef,
    };
  }

  // ---------- building ----------
  const NO_DEPOSIT = 'Needs an ore vein or a coal seam. Only a deep drill cuts ore from plain hill';
  function canPlace(st, type, tile) {
    type = siteFor(type, tile);
    const d = DEFS[type];
    if (!tile) return { ok: false, why: 'Nowhere' };
    if (tile.b) return { ok: false, why: 'Occupied' };
    if (tile.find === 'wreck') return { ok: false, why: 'A wreck lies here' }; // its choices are on its tile: nothing may hide it (#138)
    const kf = knownFeat(st, tile);
    if (d.on[0] === 'water') {
      if (d.tech && !has(st, d.tech)) return { ok: false, why: `Needs research: ${TECH[d.tech].name}` };
      if (!tile.flooded) return { ok: false, why: 'Needs open water' };
      if (type === 'rig' && kf !== 'oil') return { ok: false, why: 'Needs oil under the sea bed' };
      if (type === 'rig' && !tile.platform) return { ok: false, why: 'Needs an offshore platform here first' };
      if (type === 'dredge' && kf !== 'nodules') return { ok: false, why: 'Needs a nodule field on the deep bed' };
      if (type === 'dredge' && !tile.platform) return { ok: false, why: 'Needs an offshore platform here first' };
      if (type !== 'rig' && type !== 'dredge' && tile.platform) return { ok: false, why: 'A platform stands here' };
      if (type === 'boat' && kf !== 'shoal') return { ok: false, why: 'Needs a shoal to fish' };
      if (type === 'tidal' && (tile.feat || tile.terrain === 'lake')) return { ok: false, why: 'Needs clear shallows' };
      if (type === 'tidal' && !nbrs(st, tile).some(n => n && !n.flooded && n.terrain !== 'sea' && n.terrain !== 'lake'))
        return { ok: false, why: 'Needs the shore: open water beside dry land' };
      const short = missing(st, placeCost(st, type));
      return short ? { ok: false, why: short } : { ok: true };
    }
    if (decked(tile) && DECK.includes(type)) {
      // on an offshore platform
      if (d.tech && !has(st, d.tech)) return { ok: false, why: `Needs research: ${TECH[d.tech].name}` };
      if (type === 'umine' && kf !== 'uranium') return { ok: false, why: 'Needs a fallen star under the platform' };
      const short = missing(st, type === 'substation' ? addCost(placeCost(st, type), cableCost(st, tile)) : placeCost(st, type));
      return short ? { ok: false, why: short } : { ok: true };
    }
    if (tile.flooded)
      return {
        ok: false,
        why: tile.platform ? 'A platform carries an oil rig, a dredge, a uranium mine, a wind turbine or a substation' : 'Under water',
      };
    if (tile.terrain === 'peak' && type !== 'bore' && type !== 'umine') return { ok: false, why: 'Too steep to build on' };
    if (tile.terrain === 'lake') return { ok: false, why: 'Open water' };
    if (tile.terrain === 'marsh')
      return {
        ok: false,
        why: tile.settle > 0 ? `Still settling: ${Math.ceil(tile.settle / 60)} more minutes` : 'Marsh. Nothing can stand here',
      };
    if (tile.sapling) return { ok: false, why: 'Saplings are growing here' };
    if (tile.heal > 0) return { ok: false, why: `Being cleaned: ${Math.ceil(tile.heal / 60)} more minutes` };
    if (tile.burn > 0) return { ok: false, why: 'On fire' };
    if (d.tech && !has(st, d.tech)) return { ok: false, why: `Needs research: ${TECH[d.tech].name}` };
    if (d.unique && count(st, type))
      return { ok: false, why: type === 'pad' ? 'Only one launch pad. Upgrade it instead' : `Only one ${d.name.toLowerCase()}` };
    if (type === 'wheel' || type === 'dam') {
      if (!tile.river) return { ok: false, why: 'Only on the river' };
    } else if (tile.river) return { ok: false, why: 'The river runs here. Only a water wheel or a dam fits' };
    if (type === 'substation') {
      const short = missing(st, addCost(placeCost(st, type), cableCost(st, tile)));
      if (short) return { ok: false, why: short };
    }
    if (type === 'plantation' && !waterWithin(st, tile, WATER_REACH))
      return { ok: false, why: `Needs a river or a pond within ${WATER_REACH} tiles` };
    if (type === 'umine') {
      if (kf !== 'uranium') return { ok: false, why: "Needs a fallen star's uranium" };
    }
    if (type === 'reactor' && !freshTiles(st, tile).length) return { ok: false, why: 'Needs fresh water beside it: a river or a pond' };
    if (type === 'well') {
      if (kf !== 'oil') return { ok: false, why: 'Needs an oil seep' };
    }
    if (type === 'bore') {
      if (kf !== 'helium') return { ok: false, why: 'Needs a helium pocket under a peak' };
    }
    if (SOIL_SITES.includes(type) && tile.terrain === 'barren')
      return {
        ok: false,
        why: tile.scar ? 'Nothing will grow here again: the ground is scarred' : 'Nothing grows on bare ground. Water it or plant it first',
      };
    if (type === 'pit' && kf !== 'coal') return { ok: false, why: NO_DEPOSIT };
    if (type === 'mine' && kf !== 'vein') return { ok: false, why: NO_DEPOSIT };
    if (type === 'pasture') {
      if (tile.feat !== 'herd') return { ok: false, why: 'Needs a herd' };
    } else if (tile.feat === 'herd') return { ok: false, why: 'A herd grazes here. Only a pasture fits' };
    if (type === 'dock' && !nbrs(st, tile).some(isWater)) return { ok: false, why: 'Needs the shore' };
    if (type === 'farm' && tile.terrain === 'hill') {
      if (!has(st, 'landcare')) return { ok: false, why: 'Terraces need research: Land care' };
    } else if (type === 'dam') {
      /* any river tile */
    } else if (!d.on.includes(tile.terrain))
      return { ok: false, why: type === 'pad' || type === 'mine' || type === 'quarry' ? 'Needs high ground (hills)' : 'Needs open ground' };
    // the forest on the tile is felled first, and its timber goes toward the cost
    const cost = { ...placeCost(st, type) },
      wood = clearWood(tile);
    if (wood && cost.timber) cost.timber = Math.max(0, cost.timber - wood);
    const why = missing(st, cost);
    if (why) return { ok: false, why };
    return { ok: true };
  }
  // What building on a tile fells from it: the same as felling the forest there by hand.
  const clearWood = t => (t && t.terrain === 'forest' && !t.flooded ? Math.round(WOOD * t.stand * HAND) : 0);
  // The timber comes in, the cost goes out, and only then is the store's limit applied: a full store does not waste
  // the wood that the building itself is about to use.
  function fellFor(st, tile, cost) {
    const wood = clearWood(tile),
      had = st.res.timber;
    st.res.timber += wood;
    pay(st, cost);
    st.res.timber = Math.min(st.res.timber, Math.max(capOf(st, 'timber'), had));
    return wood;
  }
  function place(st, type, tile) {
    if (!canPlace(st, type, tile).ok) return null;
    type = siteFor(type, tile);
    const wood = fellFor(st, tile, placeCost(st, type));
    if (tile.terrain === 'forest') {
      tile.terrain = 'meadow';
      tile.stand = 0;
      st.warm += CONSUME.forest.warm;
      st.stats.cleared++;
    }
    const mate = type === 'substation' ? nearStation(st, tile) : null;
    if (mate) pay(st, cableCost(st, tile));
    const b = addBuilding(st, type, tile);
    st.events.push({ type: 'built', b, wood });
    if (tile.find === 'ruin') claimRuin(st, tile, b);
    unearth(st, tile);
    // a dam drowns the river tile above it into a pond, with whatever stood there
    if (type === 'dam') {
      const up = upstream(st, tile);
      if (up) {
        if (up.b) {
          const x = up.b;
          st.stats.lostBuildings++;
          st.machines -= x.machines || 0;
          removeBuilding(st, x);
          st.events.push({ type: 'removed', b: x });
        }
        up.terrain = 'lake';
        up.river = false;
        up.feat = null;
        up.stand = 0;
        up.sapling = false;
        st.events.push({ type: 'redraw', tile: up, pulse: true });
      }
    }
    // The clock starts with the first thing built, whatever it is. The first habitat is the landing: its people move in
    // with what they carried. Until then anything else built stands empty.
    st.landed = true;
    if (st.arrived === false && type === 'habitat') {
      st.arrived = true;
      st.pop = ARRIVE;
      gain(st, 'food', RATIONS);
      st.events.push({ type: 'landed' });
    }
    recompute(st);
    return b;
  }
  function canUpgrade(st, tile) {
    const b = tile && tile.b;
    if (!b) return { ok: false, why: 'Nothing to add to' };
    if (b.wreck) return { ok: false, why: 'Damaged. Rebuild it first' };
    if (tile.flooded && !atSea(b)) return { ok: false, why: 'Under water' };
    if (b.type === 'mine' && tile.feat !== 'vein') return { ok: false, why: 'No vein under it: this mine cannot grow' }; // a mine from before mines needed a vein
    if (b.level >= topLevel(st, b))
      return {
        ok: false,
        why:
          DEFS[b.type].top === 1
            ? `A ${DEFS[b.type].name.toLowerCase()} cannot be upgraded`
            : b.type === 'habitat' && !has(st, HOME.top)
              ? `A tower needs research: ${TECH[HOME.top].name}`
              : `Level ${topLevel(st, b)} is as far as one site goes`,
      };
    if (b.level === 1 && !has(st, UP_TECH[0]))
      return { ok: false, why: `${b.type === 'habitat' ? 'A block' : 'Level 2'} needs research: ${TECH[UP_TECH[0]].name}` };
    if (b.type === 'pub' && b.level < MAXLVL) {
      const nx = PUB_TIERS[b.level];
      if (!has(st, nx.tech)) return { ok: false, why: `A ${nx.name.toLowerCase()} needs research: ${TECH[nx.tech].name}` };
    }
    if (b.type === 'station' && b.level === 2 && !has(st, STN.top))
      return { ok: false, why: `A ${STN.names[2].toLowerCase()} needs research: ${TECH[STN.top].name}` };
    if (b.type === 'storehouse' && b.level < MAXLVL) {
      const need = STORE_TECH[b.level];
      if (!has(st, need)) return { ok: false, why: `A ${STORE_NAMES[b.level].toLowerCase()} needs research: ${TECH[need].name}` };
    } else if (b.type !== 'habitat' && b.level >= maxLevel(st) && b.level < MAXLVL)
      return { ok: false, why: 'Level 3 needs research: Construction' }; // a tower waits on Urbanism, above, and on nothing else
    const why = missing(st, upgradeCost(st, b));
    if (why) return { ok: false, why };
    return { ok: true };
  }
  // Dev mode's switches. on: true for the panel's defaults, or the switches themselves ({ free, full, big }). Any of it marks
  // the run as one that never counts as a best score.
  function devMode(st, on) {
    if (on) {
      st.dev = on === true ? { free: true } : { free: !!on.free, full: !!on.full, big: !!on.big };
      st.devRun = true;
    } else delete st.dev;
  }
  // While dev mode skips time, hunger and cold take nobody.
  function devSafe(st, on) {
    if (on) st.dev = { ...(st.dev || {}), safe: true };
    else if (st.dev) delete st.dev.safe;
  }
  // The interface has shown what happened since it last looked: the queue starts again.
  function eventsSeen(st) {
    st.events.length = 0;
  }
  function devUnlock(st) {
    for (const id of Object.keys(TECH)) st.tech[id] = true;
    st.research = null;
    st.queue = [];
    st.netMemo = null;
    recompute(st);
  }
  function devFill(st) {
    for (const r of Object.keys(st.res)) st.res[r] = Math.max(st.res[r], Math.min(capOf(st, r), 1e5));
  }
  function devFinish(st) {
    if (!st.research) return false;
    (st.bucket = st.bucket || {})[st.research.id] = TECH[st.research.id].cost.know;
    tick(st, 0.01);
    return true;
  }
  function upgrade(st, tile) {
    if (!canUpgrade(st, tile).ok) return false;
    const b = tile.b;
    pay(st, upgradeCost(st, b));
    b.cap += jobsAt(b.type, b.level + 1) - jobsAt(b.type, b.level);
    b.level++;
    st.events.push({ type: 'upgraded', b });
    recompute(st);
    return true;
  }
  const surgeTiles = st => st.list.filter(t => !t.flooded && !isWater(t) && st.sea + SURGE >= floodLevel(t) && !sheltered(st, t)); // as `awash`: a living reef keeps the surge off
  const downWord = b => (b.wreck ? 'wreck' : b.storm > 0 ? 'storm' : 'awash');
  const refund = (b, st) => scale(DEFS[b.type].cost, b.level * (st && has(st, 'treatment') ? 1 : 0.5));
  function demolish(st, b) {
    for (const [r, q] of Object.entries(refund(b, st))) gain(st, r, Math.floor(q));
    st.machines -= b.machines;
    removeBuilding(st, b);
    st.events.push({ type: 'removed', b });
    recompute(st);
  }
  function removeBuilding(st, b) {
    st.netMemo = null;
    b.tile.b = null;
    b.gone = true;
    st.bld = st.bld.filter(x => x !== b);
    if (st.pad === b) {
      st.pad = null;
      st.ship = newShip();
    }
  }

  // Tend or consume: every natural feature can be used up for a lump.
  function consumable(st, tile) {
    if (!tile) return null;
    let kind = null;
    const kf = knownFeat(st, tile);
    if (kf && CONSUME[kf] && !(kf !== 'shoal' && tile.flooded)) kind = kf;
    else if (tile.kelp && !tile.b && kelpOf(tile) >= 1)
      kind = 'kelp'; // only a grown bed is worth cutting
    else if (tile.terrain === 'forest' && !tile.flooded && !tile.b && tile.burn <= 0) kind = 'forest';
    else if (tile.b && tile.b.type === 'farm' && !tile.flooded) kind = 'field';
    if (!kind) return null;
    const c =
      kind === 'forest'
        ? { ...CONSUME.forest, res: { timber: Math.round(WOOD * tile.stand * HAND) } }
        : kind === 'field'
          ? { ...CONSUME.field, res: { food: Math.round(CONSUME.field.res.food * tile.b.level * (0.4 + 0.6 * tile.soil)) } }
          : CONSUME[kind];
    return { kind, ...c, ok: !c.tech || has(st, c.tech), why: c.tech && !has(st, c.tech) ? `Needs ${TECH[c.tech].name}` : '' };
  }
  function consume(st, tile) {
    const c = consumable(st, tile);
    if (!c || !c.ok) return false;
    for (const [r, q] of Object.entries(c.res)) {
      const had = st.res[r];
      gain(st, r, q);
      st.total[r] = (st.total[r] || 0) + st.res[r] - had;
    } // taken by hand counts as made
    st.warm = Math.min(100, st.warm + c.warm);
    st.stats.consumed++;
    if (c.kind === 'forest') {
      tile.terrain = 'meadow';
      tile.stand = 0;
      st.stats.cleared++;
      unearth(st, tile);
    } else if (c.kind === 'field') {
      const b = tile.b;
      removeBuilding(st, b);
      st.events.push({ type: 'removed', b });
      tile.terrain = 'barren';
      tile.soil = 0;
    } else if (c.kind === 'kelp') {
      tile.kelpGrow = KELP.stub; // cut to stubs: it grows back
      tile.kelpSeed = 0;
      st.events.push({ type: 'kelpCut', tile });
      st.events.push({ type: 'redraw', tile });
    } else if (c.kind === 'shoal' && tile.reef) {
      tile.stock = 0; // the reef is still there, and the fish come back to it
    } else {
      tile.feat = null;
      if (c.kind === 'herd' && tile.b) {
        const b = tile.b;
        removeBuilding(st, b);
        st.events.push({ type: 'removed', b });
      }
    }
    st.events.push({ type: 'consumed', tile, kind: c.kind });
    recompute(st);
    return true;
  }
  // ---------- land work: two ways to answer the sea ----------
  // Engineering moves stone, steel and fuel. Land care works with what grows.
  const LANDWORK = {
    plant: {
      name: 'Plant forest',
      short: 'Plant',
      tech: 'replant',
      kind: 'living',
      cost: { timber: PLANT_COST },
      blurb: 'Saplings on open ground. They take a long time to become forest, and cool the world little until then.',
    },
    marsh: {
      name: 'Raise marsh',
      short: 'Marsh',
      tech: 'replant',
      kind: 'living',
      cost: { timber: 60 },
      blurb:
        'On an open shore tile, or in shallows beside firm land to push the shoreline out: a new marsh must take hold before the next can go beyond it, and deeper water needs its bed raised first. Once it takes hold, docks and boats beside it land half as much again, it holds the sea back half a level, and it cools the world like half a forest. Nothing can be built on it.',
    },
    reclaim: {
      name: 'Fill a marsh',
      short: 'Fill marsh',
      tech: 'waterworks',
      kind: 'engineering',
      cost: { stone: 80, timber: 40 },
      blurb:
        'Fill a grown marsh with stone and soil. It gives up its fishing and its cooling at once, settles for five minutes, and becomes open ground you can build on.',
    },
    unriver: {
      name: 'Fill in water',
      short: 'Fill water',
      tech: 'waterworks',
      kind: 'engineering',
      cost: { stone: 120, timber: 60 },
      blurb:
        'Fill in a stretch of river, natural or dug, or a pond. The water is blocked there: a stretch that ran into it ends in a pond, and everything below that had its water through it runs dry and becomes bare ground. Fill the source of a river and the whole river goes, though the spring stays under the fill.',
    },
    rail: {
      name: 'Lay track',
      short: 'Track',
      tech: 'rail',
      kind: 'engineering',
      cost: { steel: 10, timber: 10 },
      blurb:
        'One tile of track, beside a storehouse or more track. Warehouses joined by track work as one, and the track is worth 5% a tile, up to 50%, to everything on it. A plain storehouse takes no track. Sites can stand on track.',
    },
    levee: {
      name: 'Sea wall',
      short: 'Sea wall',
      tech: 'earthworks',
      kind: 'engineering',
      cost: { stone: 40, steel: 10 },
      blurb: `Holds the sea back ${WALL} levels on this tile, site and all. Ground behind an unbroken run of wall stays dry too. The river cannot be walled.`,
    },
    remediate: {
      name: 'Clean the ground',
      short: 'Remediate',
      tech: 'treatment',
      kind: 'living',
      cost: { stone: 200, steel: 250, elec: 100, fuel: 150 },
      blurb:
        'Digs out and replaces polluted ground on one empty tile. It takes five minutes, and nothing can stand there meanwhile. Scarred ground comes back only to 40%; a meltdown cannot be cleaned.',
    },
    kelp: {
      name: 'Plant kelp',
      short: 'Kelp',
      tech: 'reefs',
      kind: 'living',
      cost: { timber: 40 },
      blurb:
        'In the shallows. It cools the world like half a forest and breaks down what pollutes the water, and docks and boats beside it land a quarter more. Once grown it spreads into the open shallows near it, and can be cut by hand for food.',
    },
    platform: {
      name: 'Offshore platform',
      short: 'Platform',
      tech: 'offshore',
      kind: 'engineering',
      cost: { steel: 120, stone: 40 },
      blurb:
        'A deck on legs in open water. An oil rig can stand on it where there is oil below, a dredge over a nodule field, a uranium mine over a star that sank, and a wind turbine or a substation anywhere. The sea cannot drown what stands on it.',
    },
    reef: {
      name: 'Sink a reef',
      short: 'Reef',
      tech: 'reefs',
      kind: 'living',
      cost: { stone: 80, steel: 20 },
      blurb:
        'In open water with nothing under it. It becomes a full shoal for docks beside it and boats on it, wild shoals beside it come back half as fast again, and land beside it stays dry in a storm. It bleaches in a warm or polluted sea, and then does neither. Warm seas thin its shoal half as fast as a wild one.',
    },
    fill: {
      name: 'Raise ground',
      short: 'Raise',
      tech: 'earthworks',
      kind: 'engineering',
      cost: { stone: 50, fuel: 10 },
      blurb:
        'Lifts an empty tile by one, up to height 4. In the sea it raises the bed a step toward shallows, where reeds will take: dearer the deeper the water.',
    },
    channel: {
      name: 'Dig a channel',
      short: 'Channel',
      tech: 'waterworks',
      kind: 'engineering',
      cost: { stone: 30, fuel: 10 },
      blurb:
        'Leads a river on: fresh water from a river or a pond onto a tile beside it, no higher. The new stretch is river like any other. It carries on downhill what falls in it, and a water wheel on it turns as strongly as the river it came from. Fields and homes along it gain, and the sea can follow it in.',
    },
    irrigate: {
      name: 'Irrigate',
      short: 'Irrigate',
      tech: 'landcare',
      kind: 'living',
      cost: { timber: 30, stone: 30 },
      blurb: 'Leads water onto bare, dry ground and makes it meadow. There must be a river or a pond within three tiles.',
    },
    tunnel: {
      name: 'Bore a tunnel',
      short: 'Tunnel',
      tech: 'rail',
      kind: 'engineering',
      cost: { steel: 60, fuel: 40 },
      blurb: 'Track through a peak, where none can be laid. It carries on from track like any other tile of it, and the peak stays a peak.',
    },
    pond: {
      name: 'Dig a pond',
      short: 'Pond',
      tech: 'waterworks',
      kind: 'engineering',
      cost: { stone: 100, fuel: 60 },
      blurb:
        'Turns an empty tile of open ground into still fresh water: for the farms, homes and reactors beside it, and for irrigating within three tiles. Nothing can be built on it.',
    },
    level: {
      name: 'Lower ground',
      short: 'Lower',
      tech: 'earthworks',
      kind: 'engineering',
      cost: { fuel: 30, steel: 20 },
      blurb:
        'Takes an empty tile down a step, as far as height 1 and never under the sea. A hill comes down to bare, dry ground (80 stone) and loses whatever ore was in it; irrigate it to grow on it. With Deep survey, a peak becomes a hill you can build on (120 stone). Cutting into a hill or a peak warms the world a little.',
    },
  };
  // What a land work costs here. A pond dug on a spring costs a third: the water is already there.
  // Water has a source and has to end somewhere. Filling a stretch of river blocks it there: the stretch that ran into
  // it ends in a pond, and every stretch that had its water only through it runs dry. So the source takes the whole
  // river with it, the mouth takes nothing, and the end of a dug channel just makes the channel shorter.
  // What filling `t` would do: the tiles that become ponds, and the tiles that run dry (t itself first).
  function fillPlan(st, t) {
    const rivers = st.list.filter(u => u.river && !u.flooded && u.terrain !== 'lake'),
      into = x => rivers.filter(u => u.down === x.i), // the stretches that run on into x
      ponds = into(t).filter(u => u.i !== t.from), // a channel's own source does not pool: the channel is only shorter
      dry = new Set([t]);
    // a stretch runs dry when it had water coming to it and all of it came from stretches that are now dry
    for (let more = true; more;) {
      more = false;
      for (const x of rivers) {
        if (dry.has(x)) continue;
        const feeds = into(x).concat(x.from != null && x.from >= 0 ? [st.list[x.from]] : []);
        if (feeds.length && feeds.every(f => dry.has(f))) {
          dry.add(x);
          more = true;
        }
      }
    }
    for (const u of ponds) dry.delete(u);
    return { ponds, dry: [...dry] };
  }
  const workCost = (st, id, t) =>
    id === 'pond' && t && t.spring
      ? scale(LANDWORK.pond.cost, 1 / 3)
      : id === 'fill' && t && depthOf(t) > 1
        ? scale(LANDWORK.fill.cost, BED_COST[depthOf(t)]) // raising the sea bed: dearer the deeper it lies
        : id === 'reef' && t && reefState(st, t) === 'dead'
          ? scale(LANDWORK.reef.cost, REEF.resink) // the rubble of a dead reef is half the work
          : LANDWORK[id].cost;
  const RESHAPE = ['level', 'fill', 'pond', 'channel', 'marsh', 'reclaim', 'unriver']; // works that would dig away or drown a ruin
  function canWork(st, id, t) {
    const L = LANDWORK[id],
      no = why => ({ ok: false, why });
    if (!L) return no('Unknown');
    if (t && t.find === 'wreck') return no('A wreck lies here');
    if (t && t.find === 'ruin' && RESHAPE.includes(id)) return no('Old foundations stand here: build a home on them');
    const cost = workCost(st, id, t);
    if (!has(st, L.tech)) return no(`Needs research: ${TECH[L.tech].name}`);
    if (id === 'marsh' && t && (t.terrain === 'sea' || t.flooded)) {
      if (t.feat || t.b || t.kelp || t.reef || t.platform || t.find || t.terrain === 'lake') return no('Something is here already'); // kelp, a reef or a wreck would be left on the marsh (#143)
      if (depthOf(t) > 1) return no(`${DEPTH_NAME[depthOf(t)]}: too deep for reeds. Raise the sea bed first (Raise ground)`);
      if (!nbrs(st, t).some(firmShore))
        return no(
          nbrs(st, t).some(n => n && n.terrain === 'marsh' && !n.flooded)
            ? 'The marsh beside it has not taken hold yet'
            : 'Needs shallows beside dry land',
        );
      const short = missing(st, cost);
      return short ? no(short) : { ok: true };
    }
    if (id === 'fill' && t && t.terrain === 'sea') {
      const d = depthOf(t);
      if (t.feat || t.b) return no('Something is here already');
      if (d <= 1) return no('Shallows already: reeds will take here (Raise marsh)');
      if (!nbrs(st, t).some(n => n && (firmShore(n) || (n.terrain === 'sea' && depthOf(n) < d))))
        return no('Work out from the shore: needs land or shallower water beside it');
      const short = missing(st, cost);
      return short ? no(short) : { ok: true };
    }
    if (id === 'unriver') {
      if (!t || t.flooded || !(t.river || t.terrain === 'lake')) return no('Needs a stretch of river or a pond');
      if (t.b) return no('Remove what stands in the water first');
      const drowned = fillPlan(st, t).ponds.find(u => u.b);
      if (drowned) return no(`The stretch above would pool: remove the ${DEFS[drowned.b.type].name.toLowerCase()} on it first`);
      const short = missing(st, cost);
      return short ? no(short) : { ok: true };
    }
    if (id === 'reclaim') {
      if (!t || t.terrain !== 'marsh' || t.flooded) return no('Needs a marsh');
      if (t.settle > 0) return no('Already settling');
      if (!grownMarsh(t)) return no('The marsh has not taken hold yet');
      const short = missing(st, cost);
      return short ? no(short) : { ok: true };
    }
    if (id === 'tunnel') {
      if (!t || t.terrain !== 'peak' || t.flooded) return no('Only a peak needs a tunnel. Lay track on open ground');
      if (t.rail) return no('Track runs here already');
      if (!nbrs(st, t).some(n => n && !n.flooded && (n.rail || (n.b && (n.b.type === 'storehouse' || n.b.type === 'station')))))
        return no('A tunnel starts at a storehouse or a station, or carries on from track');
      const short = missing(st, cost);
      return short ? no(short) : { ok: true };
    }
    if (id === 'rail') {
      if (!t || t.flooded || t.terrain === 'sea' || t.terrain === 'lake') return no('Under water');
      if (t.rail) return no('Track runs here already');
      if (t.river || t.sapling || !(t.terrain === 'meadow' || t.terrain === 'barren' || t.terrain === 'hill'))
        return no('Needs meadow, bare ground or hill');
      if (!nbrs(st, t).some(n => n && !n.flooded && (n.rail || (n.b && (n.b.type === 'storehouse' || n.b.type === 'station')))))
        return no('Track starts at a storehouse or a station, or carries on from track');
      const short = missing(st, cost);
      return short ? no(short) : { ok: true };
    }
    if (id === 'platform') {
      if (!t || !t.flooded || t.terrain === 'lake') return no('Needs open water');
      if (t.platform) return no('A platform stands here already');
      if (t.b || t.kelp || t.reef || (t.feat && t.feat !== 'oil' && t.feat !== 'uranium' && t.feat !== 'nodules'))
        return no('Something is here already');
      const short = missing(st, cost);
      return short ? no(short) : { ok: true };
    }
    if (id === 'remediate') {
      if (!t || isWet(t) || isFresh(t)) return no('Only ground can be cleaned');
      if (t.b) return no('Remove the site first');
      if (t.waste) return no('A meltdown. This ground is lost');
      if (t.heal > 0) return no('Already being cleaned');
      if (t.poll <= (t.scar ? POLLUTE.scarFloor + 0.02 : 0.08))
        return no(t.scar ? 'Scarred ground comes back no further than this' : 'This ground is clean enough');
      const short = missing(st, cost);
      return short ? no(short) : { ok: true };
    }
    if (id === 'kelp') {
      if (!t || t.terrain !== 'sea') return no('Needs open sea');
      if (t.feat || t.b || t.kelp || t.platform || t.reef) return no('Something is here already');
      if (depthOf(t) > 1) return no(`${DEPTH_NAME[depthOf(t)]}: kelp takes only in the shallows`);
      const short = missing(st, cost);
      return short ? no(short) : { ok: true };
    }
    if (id === 'reef') {
      if (!t || t.terrain !== 'sea') return no('Needs open sea');
      if (t.feat || t.b || t.kelp || t.platform) return no('Something is here already');
      const short = missing(st, cost);
      return short ? no(short) : { ok: true };
    }
    if (!t || t.flooded || t.terrain === 'sea') return no('Under water');
    if (t.terrain === 'lake') return no('Open water');
    const open = t.terrain === 'meadow' || t.terrain === 'barren',
      kf = knownFeat(st, t);
    if ((id === 'plant' || id === 'irrigate') && t.terrain === 'barren') {
      if (t.scar) return no('Scarred ground will not come back');
      if (t.poll > WITHER.at) return no('Still too polluted: nothing would take');
    }
    if (id === 'plant') {
      if (t.b || t.sapling || t.river || kf || !open) return no(open ? 'Not here' : 'Needs open ground');
    } else if (id === 'marsh') {
      if (t.b || t.river || kf || !open || t.levee) return no('Needs open ground');
      if (!nbrs(st, t).some(isWater)) return no('Needs the shore');
    } else if (id === 'levee') {
      if (t.levee) return no('Already walled');
      if (t.river) return no('The river runs here. A wall cannot close it');
      if (t.terrain === 'peak' || t.terrain === 'hill') return no('No need up here');
      if (t.terrain === 'marsh') return no('Marsh will not carry a wall');
    } else if (id === 'fill') {
      if (t.b) return no('Clear the site first');
      if (t.river) return no('The river runs here');
      if (t.terrain === 'marsh') return no('Marsh swallows fill');
      if (t.terrain === 'peak' || t.terrain === 'hill' || t.elev >= 4) return no('High enough already');
    } else if (id === 'channel') {
      if (t.b || t.river || kf || t.levee || !(open || t.terrain === 'forest')) return no('Needs open ground');
      if (!t.spring && !nbrs(st, t).some(n => fresh(n) && !n.flooded && n.elev >= t.elev))
        return no('Needs river or pond beside it, no lower than this ground, or a spring under it');
    } else if (id === 'irrigate') {
      if (t.terrain !== 'barren' || t.b || t.river) return no('Only bare, dry ground can be irrigated');
      if (!waterWithin(st, t, WATER_REACH)) return no(`Needs a river or a pond within ${WATER_REACH} tiles`);
    } else if (id === 'pond') {
      if (t.b) return no(t.river ? 'Remove what stands in the river first' : 'Needs empty open ground');
      if (kf || t.levee || t.rail || !(open || t.river)) return no('Needs empty open ground'); // a stretch of river will do, whatever ground it crosses: the river then runs through the pond
    } else if (id === 'level') {
      const high = t.terrain === 'peak' || t.terrain === 'hill';
      if (t.terrain === 'peak' && !has(st, CUT_PEAK)) return no(`Lowering a peak needs research: ${TECH[CUT_PEAK].name}`);
      if (t.b) return no(t.terrain === 'peak' ? 'Remove the bore first' : 'Remove the site first');
      if (t.river || t.rail) return no('Something runs across it');
      if (!high) {
        // open ground comes down a step, the other way from Raise ground: never to the sea's level
        if (t.terrain === 'marsh' || t.terrain === 'lake' || t.levee || kf) return no('Needs empty open ground');
        if (t.elev <= 1) return no('Low enough already');
        if (t.elev - 1 <= st.sea + 0.05) return no('The sea would take it');
      }
      if (t.feat === 'helium') return no('This peak is hollow and hisses when struck. It cannot be levelled');
      if (t.feat === 'uranium') return no('There is something under this peak worth more than the stone');
    }
    const why = missing(st, cost);
    return why ? no(why) : { ok: true };
  }
  function work(st, id, t) {
    if (!canWork(st, id, t).ok) return false;
    pay(st, workCost(st, id, t));
    (st.did = st.did || {})[id] = true; // which land works this colony has ever done: How to play ticks them off
    if (id === 'pond' || id === 'channel') t.spring = false; // tapped
    if (id === 'pond' || id === 'channel' || id === 'level') unearth(st, t); // digging turns up what was buried
    if (id === 'plant') {
      t.terrain = 'forest';
      t.stand = 0.05;
      st.stats.planted++;
    } else if (id === 'marsh') {
      if (t.terrain === 'sea' || t.flooded) {
        t.flooded = false;
        t.elev = Math.max(t.elev, 1);
        while (groundLevel(t) <= st.sea + 0.05) t.elev++;
        t.river = false;
        t.poll = 0;
      }
      t.terrain = 'marsh';
      t.marsh = 0;
      t.settle = 0;
    } else if (id === 'unriver') {
      const plan = fillPlan(st, t),
        head = t.river && !st.list.some(u => u.river && u.down === t.i) && !(t.from >= 0); // a stretch nothing ran into: it was the source
      for (const u of st.list) if (u.river && (u.down === t.i || plan.dry.some(d => d.i === u.down))) u.down = -1;
      for (const d of plan.dry) {
        d.river = false;
        d.from = -1;
        d.down = -1;
        d.spring = false;
        d.terrain = 'barren'; // a dry bed: it can be watered or planted back like any bare ground
        d.soil = 0;
      }
      if (head) t.spring = true; // the spring is still under the fill: a pond or a channel dug here brings the water back
      for (const u of plan.ponds) makePond(st, u);
      st.stats.drained = (st.stats.drained || 0) + plan.dry.length;
      st.netMemo = null;
      for (const x of [...plan.dry, ...plan.ponds]) for (const n of [x, ...nbrs(st, x)]) if (n) st.events.push({ type: 'redraw', tile: n });
    } else if (id === 'reclaim') {
      t.settle = SETTLE;
    } else if (id === 'rail' || id === 'tunnel') {
      t.rail = true; // a tunnel is track through a peak
      st.netMemo = null;
    } else if (id === 'remediate') {
      t.heal = HEAL_TIME;
    } else if (id === 'kelp') {
      t.kelp = true;
      t.kelpGrow = 1; // planted grown, as a stand is: what spreads from it starts small
      t.kelpRoot = t.i;
      t.kelpSeed = 0;
    } else if (id === 'platform') {
      t.platform = true;
    } else if (id === 'reef') {
      t.feat = 'shoal';
      t.stock = 1;
      t.reef = true;
      t.bleach = false;
    } else if (id === 'levee') t.levee = 1;
    else if (id === 'fill') {
      if (t.terrain === 'sea') t.depth = depthOf(t) - 1;
      else t.elev++;
    } else if (id === 'channel') {
      if (t.terrain === 'forest') {
        const wood = clearWood(t);
        gain(st, 'timber', wood);
        st.events.push({ type: 'cleared', tile: t, wood });
        t.terrain = 'meadow';
        t.stand = 0;
        st.stats.cleared++;
      }
      // The tile is river now, like any other. It is fed by the water it was led from (`from`), and runs on to the lowest
      // water beside it.
      t.river = true;
      const src = nbrs(st, t)
          .filter(n => fresh(n) && !n.flooded && n.elev >= t.elev)
          .sort((a, b) => riverAbove(st, b) - riverAbove(st, a))[0],
        out = nbrs(st, t)
          .filter(n => n && n !== src && (isWet(n) || (fresh(n) && n.elev <= t.elev)))
          .sort((a, b) => a.elev - b.elev)[0];
      t.from = src ? src.i : -1;
      t.down = out ? out.i : -1;
      if (src && src.river && src.down < 0) src.down = t.i; // a stretch that ended here now runs on into this one
    } else if (id === 'irrigate') {
      t.terrain = 'meadow';
      t.soil = 1;
    } else if (id === 'pond') {
      if (t.river) {
        // dug into a river: what ran into this stretch now runs into the pond, and the stretch below is fed from the pond
        const below = t.down >= 0 ? st.list[t.down] : null;
        if (below && below.river) below.from = t.i;
        t.down = -1;
        t.from = -1;
        for (const n of nbrs(st, t)) if (n) st.events.push({ type: 'redraw', tile: n });
      }
      makePond(st, t);
    } else if (id === 'level') {
      if (t.terrain === 'peak') {
        t.terrain = 'hill';
        t.elev = 6;
        t.ore = 400;
        gain(st, 'stone', CUT.peak);
        st.warm = Math.min(100, st.warm + 0.5);
      } else if (t.terrain !== 'hill') {
        t.elev -= 1; // open ground: a step lower, and otherwise as it was
      } else {
        // a hill comes down to bare, dry ground: its ore goes with it, and it wants water before anything will grow
        t.terrain = 'barren';
        t.elev = Math.max(1, t.elev - 1);
        t.ore = 0;
        t.feat = null;
        t.soil = 0.5;
        gain(st, 'stone', CUT.hill);
        st.warm = Math.min(100, st.warm + 0.3);
      }
    }
    st.stats.works = (st.stats.works || 0) + 1;
    st.events.push({ type: id === 'plant' ? 'planted' : 'landwork', id, tile: t });
    recompute(st);
    return true;
  }
  const canPlant = (st, t) => canWork(st, 'plant', t);
  const plant = (st, t) => work(st, 'plant', t);

  // ---------- research: one project in hand, filled by the labs ----------
  // A project is a bucket. Its goods are paid when it is first taken up; its knowledge is the work, and everything the
  // labs make while it is in hand goes into it. Put down for another, it keeps what it holds and is not paid for twice.
  // With nothing in hand the labs fill a stash that holds as much as the dearest project that could be started next, so
  // a little can be put by but knowledge never piles up while the colony waits on goods. Once everything is known there
  // is nothing left to hold it back, and the stash has no limit.
  // what a project waits on: the ones before it, or, for the last of all, every other project
  const techNeeds = id => (TECH[id].all ? Object.keys(TECH).filter(k => k !== id) : TECH[id].pre);
  function techState(st, id) {
    if (st.tech[id]) return 'known';
    if (st.research && st.research.id === id) return 'active';
    return techNeeds(id).every(p => st.tech[p]) ? 'open' : 'locked';
  }
  const techGoods = id => Object.fromEntries(Object.entries(TECH[id].cost).filter(([r]) => r !== 'know')); // paid when it is taken up
  const techPaid = (st, id) => !!(st.paid && st.paid[id]);
  const poured = (st, id) => (st.bucket && st.bucket[id]) || 0; // the knowledge already in a project
  const knowHeld = st => st.res.know + Object.values(st.bucket || {}).reduce((a, v) => a + v, 0); // put by, and poured into projects
  const knowCap = st => {
    const next = Object.keys(TECH).filter(k => !st.tech[k] && techNeeds(k).every(p => st.tech[p]));
    return next.length ? Math.max(...next.map(k => TECH[k].cost.know)) : Infinity;
  };
  function whyNotResearch(st, id) {
    const s = techState(st, id),
      t = TECH[id];
    if (s === 'known') return 'Already known';
    if (s === 'active') return 'In progress';
    if (s === 'locked')
      return t.all
        ? `After every other project: ${techNeeds(id).filter(p => !st.tech[p]).length} to go`
        : `After ${t.pre
            .filter(p => !st.tech[p])
            .map(p => TECH[p].name)
            .join(' and ')}`;
    return techPaid(st, id) ? '' : missing(st, techGoods(id));
  }
  // Take a project up. Whatever was in hand is put down as it is.
  function startResearch(st, id) {
    if (!TECH[id] || whyNotResearch(st, id)) return false;
    if (!techPaid(st, id)) {
      pay(st, techGoods(id));
      (st.paid = st.paid || {})[id] = true;
    }
    const was = st.research && st.research.id;
    st.research = { id };
    st.events.push({
      type: 'log',
      text: was ? `Research turns from ${TECH[was].name} to ${TECH[id].name}.` : `Research begins: ${TECH[id].name}.`,
    });
    return true;
  }
  function finishResearch(st) {
    const id = st.research.id;
    st.tech[id] = true;
    st.research = null;
    if (st.bucket) delete st.bucket[id];
    if (st.paid) delete st.paid[id];
    if (anyTier(st, 'learning', 2)) give(st, 'know', Math.round(TECH[id].cost.know * 0.15));
    stepQueue(st);
    st.events.push({
      type: 'researched',
      id,
      unlocks: Object.keys(DEFS)
        .filter(k => DEFS[k].tech === id)
        .map(k => DEFS[k].name)
        .concat(
          Object.keys(LANDWORK)
            .filter(k => LANDWORK[k].tech === id)
            .map(k => LANDWORK[k].name),
        ),
    });
  }
  // Turn to another project now. The one that was in hand keeps what it holds and goes to the head of the queue, so the
  // labs come back to it when this one is done.
  function takeUp(st, id) {
    const was = st.research && st.research.id;
    if (was === id || !startResearch(st, id)) return false;
    st.queue = st.queue.filter(k => k !== id);
    if (was && !st.queue.includes(was)) st.queue.unshift(was);
    return true;
  }
  // the stash runs into the project in hand, and the project is done when it is full
  function pourResearch(st) {
    if (!st.research) return;
    const id = st.research.id,
      need = TECH[id].cost.know,
      take = Math.min(st.res.know, need - poured(st, id));
    st.res.know -= take;
    (st.bucket = st.bucket || {})[id] = poured(st, id) + take;
    if (poured(st, id) >= need - 1e-9) finishResearch(st);
  }
  // The queue: ask for any project and everything it stands on is lined up ahead of it.
  function techPath(st, id) {
    const out = [];
    const visit = k => {
      if (st.tech[k] || out.includes(k) || (st.research && st.research.id === k)) return;
      for (const p of techNeeds(k)) visit(p);
      out.push(k);
    };
    if (TECH[id]) visit(id);
    return out;
  }
  const leansOn = (k, id) => k === id || !!TECH[k].all || TECH[k].pre.some(p => leansOn(p, id));
  function stepQueue(st) {
    while (st.queue.length && (st.tech[st.queue[0]] || (st.research && st.research.id === st.queue[0]))) st.queue.shift();
    // start the first queued project that can start; one that is short of goods does not hold up the rest
    if (!st.research)
      for (let i = 0; i < st.queue.length; i++)
        if (startResearch(st, st.queue[i])) {
          st.queue.splice(i, 1);
          break;
        }
  }
  // The queued project that is ready but for its cost, if any: what it is short of, and which of those you make none of.
  function queueBlock(st) {
    const id = st.queue.find(k => techNeeds(k).every(p => st.tech[p]) && !techPaid(st, k) && missing(st, techGoods(k)));
    if (!id) return null;
    const short = Object.entries(techGoods(id))
      .filter(([r, q]) => st.res[r] < q)
      .map(([r]) => r);
    return { id, why: missing(st, techGoods(id)), short, dry: short.filter(r => !(st.rates[r] && st.rates[r].made > 0)) };
  }
  // Asking for a queued project again takes it, and everything waiting on it, back off the queue.
  function queueResearch(st, id) {
    if (!TECH[id] || st.tech[id] || (st.research && st.research.id === id)) return false;
    if (st.queue.includes(id)) st.queue = st.queue.filter(k => !leansOn(k, id));
    else for (const k of techPath(st, id)) if (!st.queue.includes(k)) st.queue.push(k);
    stepQueue(st);
    return true;
  }
  // what the queue is waiting for, if it is waiting
  const queueWait = st => {
    const b = !st.research && queueBlock(st);
    return b ? b.why : '';
  };
  // every project the ship cannot fly without
  const SHIP_TECH = (() => {
    const need = new Set(),
      visit = k => {
        if (need.has(k)) return;
        need.add(k);
        TECH[k].pre.forEach(visit);
      };
    [DEFS.pad.tech, DEFS.cryo.tech, DEFS.bore.tech, DEFS.factory.tech]
      .concat(Object.values(COMPONENTS).map(c => c.req))
      .filter(Boolean)
      .forEach(visit);
    return [...need];
  })();
  // is there a project to take up, and anything to fill it with: a lab, or something already put by
  const canResearchAny = st =>
    !st.research &&
    (st.res.know >= 1 || st.bld.some(b => b.type === 'lab')) &&
    Object.keys(TECH).some(id => techState(st, id) === 'open' && !whyNotResearch(st, id));

  // ---------- machines ----------
  const machineCost = st => scale(MACHINE.cost, MACHINE.growth ** st.machines);
  function whyNotMachine(st, b) {
    if (!b || !MACHINE.types.includes(b.type)) return 'This work cannot be automated';
    if (!has(st, 'automation')) return 'Needs research: Automation';
    if ((b.machines + 1) * MACHINE.slotsOf(b.type) > crewOf(st, b)) return 'No room for another machine. Upgrade the site';
    return missing(st, machineCost(st));
  }
  function buyMachine(st, b) {
    if (whyNotMachine(st, b)) return false;
    pay(st, machineCost(st));
    b.machines++;
    st.machines++;
    recompute(st);
    return true;
  }

  // ---------- priorities ----------
  function setPriority(st, type, p) {
    if (FILL_ORDER.includes(type) && p >= 0 && p < 4) {
      st.prio[type] = p;
      recompute(st);
    }
  }
  function setKeep(st, r, v) {
    if (r in st.keep) st.keep[r] = Math.max(0, Math.floor(Number(v) || 0));
  }

  // ---------- warming ----------
  function warming(st) {
    let industry = 0,
      forests = 0;
    for (const b of st.bld)
      if (DEFS[b.type].warm)
        industry +=
          DEFS[b.type].warm * b.level * b.out * (FIRE[b.type] ? Math.max(0.1, b.load || 0) : 1) * (tierOf(b, 'fuel') >= 2 ? 0.75 : 1);
    let stands = 0;
    for (const t of st.list)
      if (liveForest(t) && t.burn <= 0) {
        forests++;
        stands += t.stand * t.stand;
      }
    const people = st.pop * FOOT_POP * (1 - 0.5 * towered(st));
    const marsh = st.list.filter(t => grownMarsh(t) && !t.flooded).length;
    let planted = 0;
    for (const b of st.bld)
      if ((b.type === 'plantation' || b.type === 'grove') && !b.tile.flooded)
        planted += DEFS[b.type].cool * b.level * (b.staff > 0 ? 1 : 0.5);
    let capture = 0;
    for (const b of st.bld)
      if (b.type === 'capture')
        capture +=
          DEFS.capture.cool *
          LEVELUP[b.level - 1] *
          b.out *
          (nbrs(st, b.tile).some(n => n && n.b && FIRE[n.b.type]) ? 0.4 : 1) *
          (tierOf(b, 'restore') >= 2 ? 1.5 : tierOf(b, 'restore') >= 1 ? 1.25 : 1);
    const green = stands * ABSORB * (has(st, 'climate') ? 1.5 : 1) + planted,
      wet = (marsh + st.list.reduce((a, t) => a + kelpOf(t), 0) * kelpHealth(st)) * ABSORB * 0.5,
      absorb = green + wet + capture;
    const feedback = 0.01 * past(st, TIP1) + 0.005 * past(st, TIP2) + 0.0005 * Math.max(0, st.warm - TIP2);
    const raw = people + industry + feedback - absorb,
      seeded = st.t < (st.seedUntil || 0);
    return { people, industry, absorb, green, wet, capture, feedback, forests, seeded, net: seeded ? Math.min(raw, 0) : raw };
  }
  const seaTarget = w => 0.5 + 0.04 * Math.min(w, TIP2) + 0.07 * Math.max(0, w - TIP2);

  // cloud seeding: propellant for time
  function canSeed(st) {
    if (!has(st, 'seeding')) return { ok: false, why: 'Needs research: Cloud seeding' };
    if (st.t < (st.seedReady || 0))
      return { ok: false, why: `The sky needs ${Math.ceil((st.seedReady - st.t) / 60)} more minutes to clear` };
    if (st.res.propellant < SEED.cost) return { ok: false, why: `Needs ${SEED.cost} propellant` };
    return { ok: true };
  }
  function seedClouds(st) {
    if (!canSeed(st).ok) return false;
    st.res.propellant -= SEED.cost;
    st.seedUntil = st.t + SEED.lasts;
    st.seedReady = st.t + SEED.wait;
    st.events.push({ type: 'seeded' });
    return true;
  }
  const activeBuffs = st => st.buffs.filter(b => b.until > st.t);
  function outMult(st, type) {
    let m = (1 - 0.5 * st.hunger) * (0.75 + 0.5 * st.mood);
    for (const b of activeBuffs(st)) m *= (b.mods.all || 1) * (b.mods[type] || 1);
    if (type === 'farm') m *= (1 - 0.1 * past(st, EARLY[0].at)) * (1 - 0.25 * past(st, TIP1)) * (1 - 0.33 * past(st, COLLAPSE));
    return m;
  }
  const vetBonus = (st, b) => 1 + (has(st, 'guilds') ? 0.9 : 0.3) * Math.min(1, b.xp);

  // The cluster a site of this type on this tile is, or would be, part of: every tile reached through touching
  // family members, or through a storehouse they share. Returns the tiles, this one included.
  // A storehouse links the tiles it touches. Storehouses joined by track are one hub: each links what all of them touch.
  const isHub = h => h && h.b && !h.flooded && h.b.type === 'storehouse' && !h.b.down;
  const isWare = h => isHub(h) && tierOfStore(h.b) >= 2; // only a working warehouse or hub takes track
  // Warehouses joined by track are one hub. The line itself is worth something: the more track in it, the more.
  // ---------- the commute ----------
  // A site whose crew lives within reach works the better for it: up to WALK.bonus percent, by the share of the crew that does.
  // It is a good-neighbour bonus like any other. A site with no homes near it loses nothing.
  // Reach is on foot at first (one tile, more with Commons and Guilds), then by station and track, and at last by drone from anywhere.
  // Two distances, and they are different things. People board at a station they can walk to: that is walkReach, and research
  // lengthens it. They get off at any stop on the same track and work within its range: a station's by its level, a warehouse's own.
  const WALK = { base: 1, more: ['commons', 'guilds'], line: 10, bonus: 50 }; // bonus: what a site gains, in percent, with its whole crew housed within reach
  const walkReach = st => WALK.base + WALK.more.filter(id => has(st, id)).length;
  const liveSite = b => b && !b.down && b.tile && !b.tile.flooded;
  const roomsOf = (st, b) => (b.id === -1 ? 5 * b.level : b.rooms != null ? b.rooms : effect(st, 'habitat', b.tile, b.level).val);
  const commutes = type => !!DEFS[type].out && !!DEFS[type].jobs && DEFS[type].on[0] !== 'water'; // crews at sea live aboard
  // every station on the same line as this stop (a station or a working warehouse): along track, no further than a line reaches
  function lineOf(st, s) {
    const far = has(st, 'logistics') ? Infinity : WALK.line,
      dist = new Map([[s.tile, 0]]),
      todo = [s.tile],
      out = s.type === 'station' ? [s] : [];
    while (todo.length) {
      const t = todo.shift(),
        d = dist.get(t);
      for (const n of nbrs(st, t)) {
        if (!n || dist.has(n) || n.flooded) continue;
        const stop = n.b && n.b.type === 'station' && (liveSite(n.b) || n.b.id === -1);
        if (!(n.rail || stop || isWare(n)) || !(t.rail || n.rail)) continue; // two stops side by side are not a line: there has to be track
        const nd = d + (n.rail ? 1 : 0);
        if (nd > far) continue;
        dist.set(n, nd);
        if (stop) out.push(n.b);
        todo.push(n);
      }
    }
    return out;
  }
  // the homes a site on this tile can draw its crew from, and how each is reached
  function homesFor(st, tile) {
    const key = st.bld.length + '|' + st.nextId;
    if (!st.comMemo || st.comMemo.key !== key)
      st.comMemo = {
        key,
        homes: st.bld.filter(b => b.type === 'habitat'),
        stations: st.bld.filter(b => b.type === 'station'),
        stores: st.bld.filter(b => b.type === 'storehouse'),
      }; // who lives and stops where changes only when a site comes or goes
    const homes = st.comMemo.homes.filter(b => liveSite(b) && b.tile !== tile),
      trial = st.trial; // a site being tried out in a preview, which is not in the list of sites
    if (trial && trial.type === 'habitat' && trial.tile !== tile) homes.push(trial);
    if (has(st, 'drones')) return homes.map(h => ({ h, by: 'drone' }));
    const walk = walkReach(st),
      out = new Map();
    for (const h of homes) if (hexDist(h.tile, tile) <= walk) out.set(h, 'foot');
    // the stops people can get off at for this tile: a station whose range takes it in, or a working warehouse that reaches it
    const stations = st.comMemo.stations.filter(liveSite);
    if (trial && trial.type === 'station') stations.push(trial);
    const stops = stations
      .filter(s => hexDist(s.tile, tile) <= stnRange(s))
      .concat(st.comMemo.stores.filter(b => liveSite(b) && isWare(b.tile) && reachOf(st, b.tile).includes(tile)));
    // and everyone who can walk to a station on the same track as one of them rides there
    for (const g of stops)
      for (const e of lineOf(st, g)) for (const h of homes) if (!out.has(h) && hexDist(h.tile, e.tile) <= walk) out.set(h, 'rail');
    return [...out].map(([h, by]) => ({ h, by }));
  }
  // how much of its work a site here gets done: { x, rooms, crew, homes }
  function commute(st, type, tile, level) {
    type = siteFor(type, tile);
    if (st.noCommute || !commutes(type)) return { x: 1, rooms: 0, crew: 0, homes: [], share: 0 }; // noCommute is for tests that measure another rule on its own
    const crew = jobsAt(type, level),
      homes = homesFor(st, tile),
      rooms = homes.reduce((a, o) => a + roomsOf(st, o.h), 0),
      share = Math.min(1, rooms / crew);
    return { x: 1, rooms, crew, homes, share };
  }
  // Every run of track that is doing a job: it joins two stations that are one line, or two working warehouses.
  // Returns [{ tiles: [{ i, d }], stations: [site], wares: [tile] }], with d the number of tiles from the run's first end, for drawing a light that travels along it.
  function liveTrack(st) {
    const seen = new Set(),
      out = [];
    for (const t0 of st.list) {
      if (!t0.rail || t0.flooded || seen.has(t0)) continue;
      const run = [],
        stations = [],
        wares = [],
        todo = [t0];
      seen.add(t0);
      while (todo.length) {
        const t = todo.shift();
        run.push(t);
        for (const n of nbrs(st, t)) {
          if (!n || n.flooded) continue;
          if (n.rail && !seen.has(n)) {
            seen.add(n);
            todo.push(n);
          }
          if (n.b && n.b.type === 'station' && liveSite(n.b) && !stations.includes(n.b)) stations.push(n.b);
          if (isWare(n) && !wares.includes(n)) wares.push(n);
        }
      }
      const people = stations.length > 1 ? stations.some(x => lineOf(st, x).length > 1) : stations.length === 1 && wares.length > 0, // people ride between stations, or from a station out to a warehouse
        goods = wares.length > 1;
      if (!people && !goods) continue;
      // number the tiles outward from one end, so that a light can run along them
      const start = people ? stations[0].tile : wares[0],
        dist = new Map(),
        q = nbrs(st, start).filter(n => n && run.includes(n));
      q.forEach(n => dist.set(n, 0));
      while (q.length) {
        const t = q.shift();
        for (const n of nbrs(st, t))
          if (n && run.includes(n) && !dist.has(n)) {
            dist.set(n, dist.get(t) + 1);
            q.push(n);
          }
      }
      out.push({
        tiles: run.map(t => ({ i: t.i, d: dist.has(t) ? dist.get(t) : 0 })),
        stations: people ? stations : [],
        wares: goods ? wares : [],
        people,
        goods,
      });
    }
    return out;
  }
  // an empty platform can be taken down, for half of what it cost
  const canScrap = (st, t) => !!t && !!t.platform && !t.b;
  function scrapPlatform(st, t) {
    if (!canScrap(st, t)) return false;
    for (const [r, q] of Object.entries(LANDWORK.platform.cost)) gain(st, r, Math.floor(q / 2));
    t.platform = false;
    st.events.push({ type: 'scrapped', tile: t });
    return true;
  }
  // Stores that are joined work as one. Two that stand side by side are joined, whatever they are: that is how a
  // colony first sees it. Track joins warehouses at any distance. The join itself is worth something: each tile of
  // track, and each pair standing side by side, adds to everything the joined stores touch.
  function network(st, h) {
    if (!isHub(h)) return Object.assign([h], { link: 1, track: 0 });
    if (!st.netMemo) st.netMemo = new Map();
    if (st.netMemo.has(h.i)) return st.netMemo.get(h.i);
    const seen = new Set([h]),
      todo = [h],
      hubs = [];
    let track = 0,
      sides = 0;
    while (todo.length) {
      const t = todo.pop();
      if (isHub(t)) hubs.push(t);
      else if (t.rail) track++;
      for (const n of nbrs(st, t)) {
        if (!n || seen.has(n) || n.flooded) continue;
        const side = isHub(t) && isHub(n), // side by side
          line = (t.rail && (n.rail || isWare(n))) || (isWare(t) && n.rail); // along track, which only a warehouse takes
        if (!side && !line) continue;
        if (side) sides++;
        seen.add(n);
        todo.push(n);
      }
    }
    hubs.track = hubs.length > 1 ? track + sides : 0;
    hubs.link = 1 + Math.min(TRACK.max, TRACK.each * hubs.track);
    for (const x of hubs) st.netMemo.set(x.i, hubs);
    return hubs;
  }
  const reachOf = (st, h) =>
    tierOfStore(h.b) >= 3 ? st.list.filter(t => t !== h && hexDist(t, h) <= SINK.reach) : nbrs(st, h).filter(Boolean); // what one hub touches: its neighbours, or two tiles out for a logistics hub
  const linkedBy = (st, h) => {
    const out = new Set();
    for (const x of isHub(h) ? network(st, h) : [h]) for (const n of reachOf(st, x)) out.add(n);
    return [...out];
  };
  const hubsNear = (st, t) => {
    const near = nbrs(st, t).filter(isHub);
    for (const b of st.bld)
      if (
        b.type === 'storehouse' &&
        tierOfStore(b) >= 3 &&
        isHub(b.tile) &&
        b.tile !== t &&
        hexDist(b.tile, t) <= SINK.reach &&
        !near.includes(b.tile)
      )
        near.push(b.tile);
    return near;
  };
  // what a hub is worth to a producer in its reach: its level, the track it is on, and for a logistics hub the power it has swallowed
  const hubWorth = (st, h) => {
    const tier = tierOfStore(h.b),
      net = network(st, h);
    return {
      tier,
      link: net.link,
      track: net.track,
      sink: tier >= 3 ? h.b.sink || 0 : 0,
      x: (1 + HUB * tier + (tier >= 3 ? (h.b.sink || 0) / SINK.per : 0)) * net.link,
    };
  };
  function clusterAt(st, tile, type) {
    const fam = FAM_OF[type];
    if (!fam) return null;
    const inFam = n => n && n.b && (!n.flooded || atSea(n.b)) && FAM_OF[n.b.type] === fam; // boats, tidal mills and anything on a platform stand on water and still belong
    const seen = new Set([tile]),
      todo = [tile];
    while (todo.length) {
      const t = todo.pop();
      for (const n of nbrs(st, t)) {
        if (!n || !n.b) continue;
        if (inFam(n) && !seen.has(n)) {
          seen.add(n);
          todo.push(n);
        }
      }
      for (const h of hubsNear(st, t))
        for (const m of linkedBy(st, h))
          if (inFam(m) && !seen.has(m)) {
            seen.add(m);
            todo.push(m);
          }
    }
    const size = seen.size,
      tier = size >= CLUSTER_AT[1] ? 2 : size >= CLUSTER_AT[0] ? 1 : 0,
      F = FAMILIES[fam];
    return { fam, size, tier, name: tier ? F.tiers[tier - 1].name : '', tiles: [...seen] };
  }
  // what can power a tile: the sources beside it, and the sources beside the partner of any substation beside it
  const srcBeside = (st, t) =>
    nbrs(st, t)
      .filter(n => n && n.b && (!n.flooded || atSea(n.b)) && SOURCES.includes(n.b.type))
      .map(n => n.b);
  // A substation joins every source and every site within its reach (its level, in tiles) into one sub-grid.
  // Every substation within a cable's reach of another is joined to it, and the whole web is one grid.
  const liveStation = b => b && b.type === 'substation' && !b.down && (!b.tile.flooded || decked(b.tile));
  const stationsFor = (st, t) => st.bld.filter(b => liveStation(b) && hexDist(b.tile, t) <= b.level);
  const stationLinks = (st, x) => st.bld.filter(y => y !== x && liveStation(y) && hexDist(x.tile, y.tile) <= CABLE.reach);
  // every substation on x's grid, each with the shortest chain of substations from x to it
  const gridPaths = (st, x) => {
    const paths = new Map([[x, [x]]]),
      todo = [x];
    while (todo.length) {
      const a = todo.shift();
      for (const y of stationLinks(st, a))
        if (!paths.has(y)) {
          paths.set(y, paths.get(a).concat(y));
          todo.push(y);
        }
    }
    return paths;
  };
  const gridOf = (st, x) => [...gridPaths(st, x).keys()];
  const liveSource = s => SOURCES.includes(s.type) && s.tile && (!s.tile.flooded || atSea(s));
  // every source x's grid can draw on, with the substations its power must cross to arrive. No more crosses than the weakest of them has left.
  const gridRoutes = (st, x) => {
    const out = [],
      got = new Set();
    for (const [e, path] of gridPaths(st, x))
      for (const s of st.bld)
        if (liveSource(s) && !got.has(s) && hexDist(s.tile, e.tile) <= e.level) {
          got.add(s);
          out.push({ s, path });
        }
    return out;
  };
  const routeRoom = r => Math.min(...r.path.map(n => n.thru || 0));
  const drawRoute = (r, x) => {
    r.s.pleft -= x;
    for (const n of r.path) n.thru -= x;
  };
  const gridSources = (st, x) => gridRoutes(st, x).map(r => r.s);
  function feeds(st, t) {
    const src = srcBeside(st, t);
    for (const x of stationsFor(st, t)) for (const y of gridSources(st, x)) if (!src.includes(y)) src.push(y);
    return src;
  }
  // the power sources a site can draw on: those beside it, and for a lab in a campus, those beside any lab of the campus
  function sourcesFor(st, b) {
    const tiles =
        b.type === 'lab' && b.fam === 'learning' && b.tier >= 1 && st.clusters[b.cid]
          ? st.clusters[b.cid].tiles.map(i => st.list[i])
          : [b.tile],
      src = [];
    for (const t of tiles) for (const x of feeds(st, t)) if (!src.includes(x)) src.push(x);
    return src;
  }
  const tierOf = (b, fam) => (b && b.fam === fam ? b.tier : 0);
  const anyTier = (st, fam, tier) => st.clusters.some(c => c.fam === fam && c.tier >= tier);
  // Housing, who works where, and who gets power. High priority is served first in both.
  function workOrder(st) {
    return st.bld
      .filter(b => DEFS[b.type].jobs)
      .sort((a, b) => st.prio[b.type] - st.prio[a.type] || FILL_ORDER.indexOf(a.type) - FILL_ORDER.indexOf(b.type) || a.id - b.id);
  }
  // Work out every cluster on the island, and tell the player when one forms or grows.
  function findCombos(st) {
    const done = new Set(),
      list = [],
      prev = st.clusters || [];
    for (const b of st.bld) {
      b.fam = null;
      b.tier = 0;
      b.combo = null;
      b.cid = -1;
    }
    for (const b of st.bld) {
      if (done.has(b.tile) || !FAM_OF[b.type] || (b.tile.flooded && !atSea(b))) continue;
      const c = clusterAt(st, b.tile, b.type);
      for (const t of c.tiles) done.add(t);
      if (!c.tier) continue;
      c.id = list.length;
      const was = Math.max(0, ...prev.filter(p => p.fam === c.fam && p.tiles.some(i => c.tiles.some(t => t.i === i))).map(p => p.tier));
      c.tiles = c.tiles.map(t => {
        t.b.fam = c.fam;
        t.b.tier = c.tier;
        t.b.combo = c.name;
        t.b.cid = c.id;
        return t.i;
      });
      list.push(c);
      if (c.tier > was)
        st.events.push({
          type: 'combo',
          name: c.name,
          fam: c.fam,
          tier: c.tier,
          perk: FAMILIES[c.fam].tiers[c.tier - 1].perk,
          tiles: c.tiles,
        });
    }
    st.clusters = list;
  }
  function recompute(st) {
    findCombos(st);
    let house = 0;
    for (const b of st.bld) {
      if (b.type === 'habitat') house += b.rooms = effect(st, 'habitat', b.tile, b.level).val;
    }
    st.house = house;
    let free = Math.floor(st.pop);
    st.netMemo = null;
    const order = workOrder(st);
    const down = b => !!b.wreck || b.storm > 0 || awash(st, b.tile);
    for (const b of st.bld) {
      b.workers = 0;
      b.down = down(b);
    }
    for (const b of order) {
      const d = DEFS[b.type],
        slots = crewOf(st, b);
      b.staff = 0;
      if (b.down) {
        b.status = downWord(b);
        continue;
      }
      if (st.prio[b.type] === 0) {
        b.status = 'off';
        continue;
      }
      if (d.out && st.full[d.out]) {
        b.status = 'full';
        continue;
      }
      if (b.type === 'pad' && !padBusy(st)) {
        b.status = 'waiting';
        continue;
      }
      const n = Math.min(b.cap, Math.max(0, slots - b.machines * MACHINE.slotsOf(b.type)), free);
      b.workers = n;
      free -= n;
      b.staff = Math.min(1, (n + b.machines * MACHINE.slotsOf(b.type)) / slots);
      b.status = b.staff > 0 ? 'ok' : 'idle';
    }
    st.idle = free;
    // power: each source feeds the sites beside it; with the grid, everything shares
    const grid = has(st, 'grid');
    let supply = 0;
    for (const b of st.bld) {
      b.pleft = 0;
      if (b.type === 'wheel' || b.type === 'turbine' || b.type === 'tidal' || b.type === 'dam') {
        if (b.down) {
          b.out = 0;
          b.status = downWord(b);
          continue;
        }
        const p = effect(st, b.type, b.tile, b.level).val;
        b.pleft = p;
        b.out = p > 0 ? 1 : 0;
        b.status = p > 0 ? 'ok' : 'still';
      } else if (b.type === 'fusion') {
        const lit = !b.down && b.staff > 0 && st.res.helium > 0.05 ? b.staff : 0;
        b.pleft = FUSION.p * b.level * lit;
        b.out = lit;
        if (b.staff > 0 && !lit) b.status = 'nofuel';
      } else if (b.type === 'reactor') {
        const wet = freshTiles(st, b.tile).length > 0,
          lit = !b.down && wet && b.staff > 0 && st.res.uranium > 0.05 ? b.staff : 0;
        b.pleft = REACTOR.p * b.level * lit;
        b.out = lit;
        if (!wet) b.status = 'nowater';
        else if (b.staff > 0 && !lit) b.status = 'nofuel';
      } else if (FIRE[b.type]) {
        const lit = b.staff > 0 && st.res.fuel > 0.3 ? b.staff : 0;
        b.pleft = FIRE[b.type].p * b.level * lit;
        b.out = lit;
        if (b.staff > 0 && !lit) b.status = 'nofuel';
      } else if (b.type === 'substation') {
        b.out = b.down ? 0 : 1;
        b.status = b.down ? downWord(b) : 'ok';
        b.thru = b.down ? 0 : SUB_CAP[b.level - 1];
      } else if (b.type === 'habitat' || b.type === 'storehouse') {
        b.out = b.down ? 0 : 1;
        b.status = b.down ? downWord(b) : 'ok';
      }
      b.pcap = b.pleft;
      supply += b.pleft;
    }
    let pool = supply,
      demand = 0,
      used = 0;
    for (const b of order) {
      const d = DEFS[b.type];
      if (FIRE[b.type] || b.type === 'reactor' || b.type === 'fusion') continue;
      if (!b.staff) {
        b.out = 0;
        continue;
      }
      const need = powerNeed(b.type, b.level, st) * b.staff + (d.need ? b.machines * MACHINE.power : 0);
      demand += need;
      let got = 0,
        plugged = true;
      if (need > 0) {
        if (grid) {
          got = Math.min(need, pool);
          pool -= got;
        } else {
          const src = sourcesFor(st, b);
          plugged = src.length > 0;
          // a power station shares: beside one of its sources, a site can draw on all of them
          for (const s0 of src.slice())
            if (tierOf(s0, 'power') >= 1)
              for (const i of st.clusters[s0.cid].tiles) {
                const m = st.list[i].b;
                if (m && !src.includes(m)) src.push(m);
              }
          // first what stands beside it (or beside its campus, or in a power station it touches); the rest comes through substations, up to what they can carry
          const tiles =
            b.type === 'lab' && b.fam === 'learning' && b.tier >= 1 && st.clusters[b.cid]
              ? st.clusters[b.cid].tiles.map(i => st.list[i])
              : [b.tile];
          const direct = new Set();
          for (const t of tiles) for (const x of srcBeside(st, t)) direct.add(x);
          for (const s0 of [...direct])
            if (tierOf(s0, 'power') >= 1)
              for (const i of st.clusters[s0.cid].tiles) {
                const m = st.list[i].b;
                if (m) direct.add(m);
              }
          for (const s of [...direct].sort((x, y) => y.pleft - x.pleft)) {
            const x = Math.min(need - got, s.pleft);
            s.pleft -= x;
            got += x;
            if (got >= need - 1e-9) break;
          }
          if (got < need - 1e-9)
            for (const st8 of stationsFor(st, b.tile).sort((x, y) => (y.thru || 0) - (x.thru || 0)))
              for (const r of gridRoutes(st, st8).sort((x, y) => y.s.pleft - x.s.pleft)) {
                const x = Math.min(need - got, r.s.pleft, routeRoom(r));
                if (x <= 0) continue;
                drawRoute(r, x);
                got += x;
                if (got >= need - 1e-9) break;
              }
        }
      }
      used += got;
      const pf = need > 0 ? got / need : 1;
      b.pneed = need; // what it asked for and what it got, for the card and the badge over it
      b.pgot = got;
      b.out = d.hand ? (b.staff * (1 + (b.level - 1) * pf)) / b.level : b.staff * pf; // an unpowered mine still works as its first level
      if (b.type === 'pub') {
        // It works at the tier it can: a tavern with no power is still a pub, and a festival hall with no fuel still a
        // tavern. Only an empty larder shuts it.
        b.eff = pf < 0.99 ? 1 : b.level >= 3 && st.res.fuel <= 0.5 ? 2 : b.level;
        b.out = st.res.food <= 1 ? 0 : b.staff;
      }
      if (pf < 0.99) b.status = plugged ? 'nopower' : 'unplugged';
      else if ((b.type === 'camp' && effect(st, 'camp', b.tile, b.level).val === 0) || (b.type === 'pasture' && b.tile.feat !== 'herd'))
        b.status = 'nothing';
      else if (DRAINS.includes(b.type) && b.tile.ore <= 0) {
        b.status = 'spent';
        b.out = 0; // a spent site stands idle: no work, no pollution (a dredge kept silting the sea, #143)
      } else if (b.issue) b.status = b.issue;
    }
    // storehouses come last: a warehouse needs one power, and a logistics hub then swallows whatever is left in its reach
    const takePower = (b, want) => {
      let got = 0;
      if (grid) {
        got = Math.min(want, pool);
        pool -= got;
      } else {
        for (const s of srcBeside(st, b.tile).sort((x, y) => y.pleft - x.pleft)) {
          const x = Math.min(want - got, s.pleft);
          s.pleft -= x;
          got += x;
          if (got >= want - 1e-9) break;
        }
        if (got < want - 1e-9)
          for (const x8 of stationsFor(st, b.tile))
            for (const r of gridRoutes(st, x8)) {
              const x = Math.min(want - got, r.s.pleft, routeRoom(r));
              if (x <= 0) continue;
              drawRoute(r, x);
              got += x;
              if (got >= want - 1e-9) break;
            }
      }
      return got;
    };
    const stores = st.bld.filter(b => b.type === 'storehouse');
    for (const b of stores) {
      b.sink = 0;
      if (b.down || b.level < 2) {
        b.eff = 1;
        continue;
      }
      demand += 1;
      const got = takePower(b, 1);
      used += got;
      b.eff = got >= 0.99 ? b.level : 1;
      if (b.eff < b.level) b.status = 'nopower';
    }
    // stations after them: past the first level a station needs power, and is a halt without it
    for (const b of st.bld) {
      if (b.type !== 'station') continue;
      const want = powerNeed('station', b.level);
      b.out = b.down ? 0 : 1;
      b.status = b.down ? downWord(b) : 'ok';
      if (b.down || !want) {
        b.eff = 1;
        continue;
      }
      demand += want;
      const got = takePower(b, want);
      used += got;
      b.eff = got >= want - 0.01 ? b.level : 1;
      b.pgot = got;
      if (b.eff < b.level) b.status = 'nopower';
    }
    // a tower draws power for its lights and lifts; without it, it is a dark and a bad home, but its rooms stand
    for (const b of st.bld) {
      if (b.type !== 'habitat') continue;
      const want = powerNeed('habitat', b.level);
      b.pneed = want;
      b.status = b.down ? downWord(b) : 'ok';
      b.lit = true;
      if (b.down || !want) continue;
      demand += want;
      const got = takePower(b, want);
      used += got;
      b.pgot = got;
      b.lit = got >= want - 0.01;
      if (!b.lit) b.status = got > 0 || sourcesFor(st, b).length ? 'nopower' : 'unplugged';
    }
    for (const b of stores)
      if (!b.down && b.eff >= 3) {
        b.sink = takePower(b, 1e9);
        used += b.sink;
      }
    st.netMemo = null;
    for (const t of st.list) t.pumped = false;
    for (const b of st.bld)
      if (b.type === 'pump' && b.out > 0.5) {
        b.tile.pumped = true;
        for (const n of nbrs(st, b.tile)) if (n) n.pumped = true;
      }
    for (const b of st.bld) b.load = grid ? (supply > 0 ? used / supply : 0) : b.pcap > 0 ? (b.pcap - b.pleft) / b.pcap : 0;
    st.power = { supply, demand, used, grid };
  }

  function kill(st, n, cause) {
    if (st.dev && st.dev.safe) return; // dev mode is skipping time: nobody dies of it
    n = Math.min(n, Math.floor(st.pop));
    if (n <= 0) return;
    st.pop -= n;
    st.stats[cause] += n;
    st.grief = Math.min(5, st.grief + n);
    st.events.push({ type: 'death', n, cause });
  }

  // Stocks grow back when they are left alone, and pollution moves: see POLLUTE.
  function tickLand(st, dt) {
    for (const t of st.list) {
      if (t.terrain === 'forest' && !t.flooded) {
        if (t.poll > 0.5) {
          t.stand -= 0.003 * dt;
          if (t.stand <= 0) {
            t.stand = 0;
            t.terrain = 'barren';
            st.stats.lost = (st.stats.lost || 0) + 1;
            st.events.push({ type: 'dieback', tile: t });
          }
        } else if (!t.worked && t.burn <= 0 && t.stand < 1)
          t.stand = Math.min(1, t.stand + GROW * (t.stand < SAPLING ? 0.5 : 1) * (1 - t.poll) * dt); // saplings are slow to take
      }
      if (WITHER.takes[t.terrain] && !t.flooded) {
        const step = dt / WITHER.takes[t.terrain];
        if (t.poll > WITHER.at) {
          t.wither = (t.wither || 0) + step;
          if (t.wither >= 1) {
            const was = t.terrain;
            t.terrain = 'barren';
            t.wither = 0;
            t.marsh = 0;
            t.settle = 0;
            st.stats.lost = (st.stats.lost || 0) + 1;
            st.events.push({ type: 'withered', tile: t, was });
          }
        } else if (t.wither > 0) t.wither = Math.max(0, t.wither - step);
      }
      if (t.terrain === 'marsh' && !t.flooded) {
        if (t.settle > 0) {
          t.settle -= dt;
          if (t.settle <= 0) {
            t.settle = 0;
            t.terrain = 'meadow';
            t.marsh = 0;
            st.stats.reclaimed = (st.stats.reclaimed || 0) + 1;
            st.events.push({ type: 'reclaimed', tile: t });
          }
        } else {
          const was = t.marsh || 0;
          t.marsh = was + dt;
          if (was < MARSH_GROW && t.marsh >= MARSH_GROW) st.events.push({ type: 'redraw', tile: t, pulse: true });
        }
      }
      if ((t.feat === 'shoal' || t.feat === 'herd') && !t.worked && t.stock < 1)
        t.stock = Math.min(
          1,
          t.stock +
            0.003 *
              dt *
              (t.feat === 'shoal'
                ? (t.reef ? (1 + fishHealth(st)) / 2 : fishHealth(st)) * (!t.reef && nbrs(st, t).some(livingReef) ? 1 + REEF.nursery : 1) // a reef beside it is a nursery
                : 1),
        );
      if (t.reef && t.feat === 'shoal') {
        const bleach = st.warm >= TIP2 || t.poll > REEF.foul || dredged(st, t);
        if (!!t.bleach !== bleach) {
          t.bleach = bleach;
          st.events.push({ type: 'redraw', tile: t });
          if (bleach && !st.bleachTold) {
            st.bleachTold = true; // said once a game: the reef shows the rest
            st.events.push({
              type: 'note',
              kind: 'warn',
              tile: t,
              text: `A reef is bleaching in ${st.warm >= TIP2 ? 'the warm sea' : 'polluted water'}. Until the water is fit again it is no nursery, and no shelter from a storm.`,
            });
          }
        }
      }
      if (t.kelp && dredged(st, t)) {
        t.kelp = false; // smothered by the dredge's silt
        st.events.push({ type: 'kelpDied', tile: t, dredge: true });
        st.events.push({ type: 'redraw', tile: t });
      }
      if (t.kelp) tendKelp(st, t, dt);
      if (t.feat === 'shoal' && st.warm >= TIP2) {
        t.stock -= 0.0012 * past(st, TIP2) * dt * (t.reef ? REEF_HARDY : 1); // a reef stands warm seas better than a wild shoal, and still not for ever
        if (t.stock <= 0) {
          t.stock = 0;
          t.feat = null; // a reef's shoal gone leaves the reef dead: rubble, to be sunk again
          t.bleach = false;
          st.events.push({ type: 'poisoned', tile: t, heat: true });
          st.events.push({ type: 'redraw', tile: t });
        }
      }
      if (t.feat === 'herd' && !t.flooded && t.poll > POLLUTE.herd) {
        t.stock -= t.poll * 0.006 * dt;
        if (t.stock <= 0) {
          t.stock = 0;
          t.feat = null;
          st.events.push({ type: 'herdSick', tile: t });
        }
      }
      if (t.feat === 'shoal' && t.poll > 0.2 && !t.reef) {
        // a wild shoal leaves fouled water for the cleanest open water beside it, if any is fit; a reef's fish stay with it
        const to = nbrs(st, t)
          .filter(x => shoalRoom(x) && x.poll <= 0.2)
          .sort((a, b) => a.poll - b.poll || a.i - b.i)[0];
        if (to) moveShoal(st, t, to, 'foul');
      }
      if (t.feat === 'shoal' && t.poll > 0.2) {
        t.stock -= t.poll * 0.01 * dt;
        if (t.stock <= 0) {
          t.stock = 0;
          t.feat = null;
          t.bleach = false;
          st.events.push({ type: 'poisoned', tile: t });
          st.events.push({ type: 'redraw', tile: t });
        }
      }
      if (!t.worked && t.soil < 1 && !t.flooded) t.soil = Math.min(1, t.soil + 0.002 * dt);
      t.worked = false;
    }
    st.timers.poll += dt;
    if (st.timers.poll < 1) return;
    st.timers.poll -= 1;
    tickPollution(st);
  }
  function tickPollution(st) {
    const N = st.list.length,
      laid = new Float32Array(N), // what working sites lay on each tile this second
      add = new Float32Array(N),
      oil = new Float32Array(N);
    for (const b of st.bld) {
      const f = foulOf(b);
      if (!f || f.s <= 0 || !b.tile) continue;
      f.s *= 1 - caughtAt(st, b.tile);
      for (const t of st.list) {
        const d = hexDist(t, b.tile);
        if (d <= f.r) laid[t.i] = 1 - (1 - laid[t.i]) * (1 - f.s * plumeAt(d)); // several sources add up, and never past 1
      }
    }
    let seaTiles = 0,
      thinned = 0,
      cleaners = 0;
    if (st.ocean == null) st.ocean = 0;
    const kh = kelpHealth(st);
    for (const t of st.list) {
      const wet = isWet(t),
        fresh = isFresh(t);
      if (t.slick > 0) {
        // oil sits on the water, drifts to the open water around it, fouls what is under it, and goes slowly
        const outs = nbrs(st, t).filter(n => n && isWet(n)),
          flow = outs.length ? t.slick * POLLUTE.slickDrift : 0;
        for (const n of outs) oil[n.i] += flow / outs.length;
        t.slick = (t.slick - flow) * (1 - (t.kelp ? Math.max(POLLUTE.slickFade, POLLUTE.kelp * kelpHealth(st)) : POLLUTE.slickFade));
        t.poll = Math.min(1, t.poll + t.slick * POLLUTE.slickFouls);
        if (t.slick < 0.01 || !wet) t.slick = 0;
      }
      if (t.waste) {
        t.poll = 1; // a meltdown's ground is lost
        t.scar = true;
        continue;
      }
      if (wet) {
        // the sea: what is laid on it stays in the water, spreads to the water around it, and thins into the ocean
        seaTiles++;
        if (t.kelp || livingReef(t)) cleaners += kh * Math.max(kelpOf(t), livingReef(t) ? 1 : 0);
        if (t.kelp && kh < 0.25 && st.rnd() < 1 / 90) {
          t.kelp = false; // a kelp forest does not outlive the sea it grew in
          st.events.push({ type: 'kelpDied', tile: t });
        }
        if (laid[t.i] > t.poll) t.poll += (laid[t.i] - t.poll) * POLLUTE.rise; // like ground, water under a plume climbs to what is laid on it and no higher
        const over = t.poll - st.ocean;
        if (over > 0.001) {
          const outs = nbrs(st, t).filter(n => n && isWet(n)),
            flow = outs.length ? over * POLLUTE.sea : 0;
          for (const n of outs) add[n.i] += flow / outs.length;
          const eat = t.kelp ? POLLUTE.kelp * kh : 0, // what healthy kelp breaks down for good
            gone = (over - flow) * Math.max(eat, POLLUTE.thin);
          thinned += eat >= POLLUTE.thin ? 0 : gone * POLLUTE.oceanShare; // open water, and kelp too sick to work, pass part of it on to the ocean
          t.poll -= flow + gone;
        }
      } else if (fresh) {
        // fresh water: a river hands most of what it holds downstream every second; a lake keeps it
        t.poll = Math.min(1, t.poll + laid[t.i] * POLLUTE.rise);
        t.carry = t.river ? t.poll : 0; // what is passing through a river this second: the river shows it, though it keeps little
        if (t.poll < 0.002) {
          t.poll = 0;
          continue;
        }
        const marsh = nbrs(st, t).filter(n => n && n.terrain === 'marsh' && !n.flooded).length,
          next = t.river && t.down >= 0 ? st.list[t.down] : null;
        if (next) {
          const flow = t.poll * POLLUTE.river;
          add[next.i] += flow * Math.pow(1 - POLLUTE.filter, marsh); // a marsh on the bank takes its share out
          t.poll -= flow;
        } else t.poll *= 1 - POLLUTE.lake;
      } else {
        // ground: it climbs toward what is laid on it, and comes down only where forest or marsh soaks it up
        if (t.heal > 0) {
          t.heal -= 1;
          if (t.heal <= 0) {
            t.heal = 0;
            t.poll = t.scar ? POLLUTE.scarFloor : 0; // scarred ground never comes all the way back
            st.events.push({ type: 'healed', tile: t });
          }
          continue;
        }
        if (laid[t.i] > t.poll) t.poll += (laid[t.i] - t.poll) * POLLUTE.rise;
        if (t.poll >= POLLUTE.scar) t.scar = true;
        if (t.poll > 0) {
          let soak = t.terrain === 'forest' || t.terrain === 'marsh' ? POLLUTE.soak.own : 0;
          for (const n of nbrs(st, t))
            if (n && !n.flooded) soak += n.terrain === 'marsh' ? POLLUTE.soak.marsh : liveForest(n) ? POLLUTE.soak.forest : 0;
          if (soak) t.poll = Math.max(t.scar ? Math.min(t.poll, POLLUTE.scarFloor) : 0, t.poll - soak);
          if (t.poll < 0.002) t.poll = 0;
        }
      }
    }
    for (const t of st.list) {
      if (oil[t.i]) t.slick = Math.min(1, (t.slick || 0) + oil[t.i]);
      if (add[t.i]) t.poll = Math.min(1, t.poll + add[t.i]);
    }
    // the ocean: one level for all of it. It takes what the sea thins, heals only while it is low, and remembers how bad it has been.
    if (seaTiles) {
      st.ocean = Math.min(1, st.ocean + thinned / seaTiles);
      st.oceanPeak = Math.max(st.oceanPeak || 0, st.ocean);
      const floor = oceanFloor(st);
      st.ocean = Math.max(floor, st.ocean - (st.ocean < POLLUTE.lines[0] ? POLLUTE.oceanHeal : 0) - cleaners * POLLUTE.oceanKelp);
      for (const t of st.list) if (isWet(t) && t.poll < st.ocean) t.poll = st.ocean; // no water is cleaner than the ocean it is part of
    }
  }
  // How a home is to live in: what stands at its door, for and against. `b` is the home, if it is built.
  function homeComfort(st, tile, b, level) {
    const C = HOME.comfort,
      why = [],
      f = (v, text) => v && why.push({ v, text });
    if (nbrs(st, tile).some(liveForest)) f(C.forest, 'forest at the door');
    if (freshTiles(st, tile).length) f(C.water, 'clean water by home');
    if (nbrs(st, tile).some(n => n && (n.terrain === 'sea' || n.flooded))) f(C.sea, 'the sea at the door');
    if (pubsFor(st, tile).some(p => p.out > 0 || p.id === -1)) f(C.pub, 'a pub near home');
    if (b && b.tier) f(C.town, b.tier >= 2 ? 'a proper town' : 'a proper village');
    if (tile.poll > 0.02) f(Math.max(C.foul, -tile.poll), 'polluted air at home');
    if (!has(st, 'medicine')) {
      const ind = nbrs(st, tile).filter(n => n && n.b && !n.flooded && INDUSTRY.includes(n.b.type)).length;
      if (ind) f(C.industry * ind, ind > 1 ? `industry at the door (${ind})` : 'industry at the door');
    }
    if (tile.terrain === 'barren') f(C.bare, 'bare ground');
    if (has(st, 'simulacrum')) why.splice(0, why.length, ...why.filter(x => x.v > 0)); // they live in a world of their own
    const dark = !!(b && level >= 3 && b.lit === false); // whatever else it has, a tower with no light and no lifts is a bad home
    if (dark) f(C.dark, 'no power: the tower is dark');
    const v = why.reduce((a, x) => a + x.v, 0);
    return { v, band: dark || v < HOME.bad ? 'bad' : v < HOME.poor ? 'poor' : 'good', why };
  }
  // how many a home will take of those who arrive: all its rooms, or half of them if it is a bad home
  const homeRoom = b => Math.floor((b.rooms || 0) * HOME.fill[b.band || 'good']);
  const liveHomes = st => st.bld.filter(b => b.type === 'habitat' && b.tile && !b.tile.flooded && !b.down);
  // the home the next arrival would go to: the best to live in that still has room for one
  const homeFor = st =>
    liveHomes(st)
      .filter(b => (b.res || 0) < homeRoom(b))
      .sort((x, y) => (y.comfort || 0) - (x.comfort || 0))[0] || null;
  // Who lives where. The colony's people are counted once (`st.pop`); this keeps each home's share in step with that
  // count when people come by boat, die or leave: newcomers take whatever rooms there are, the best homes first, and
  // the worst homes empty first.
  function lodge(st) {
    const homes = liveHomes(st).sort((x, y) => (y.comfort || 0) - (x.comfort || 0)),
      all = Math.floor(st.pop);
    for (const b of st.bld) if (b.type === 'habitat' && !homes.includes(b)) b.res = 0;
    let sum = 0;
    for (const b of homes) sum += b.res = Math.max(0, Math.min(b.res || 0, b.rooms || 0));
    for (let i = homes.length - 1; i >= 0 && sum > all; i--) {
      const out = Math.min(homes[i].res, sum - all);
      homes[i].res -= out;
      sum -= out;
    }
    for (const b of homes) {
      if (sum >= all) break;
      const into = Math.min((b.rooms || 0) - b.res, all - sum);
      b.res += into;
      sum += into;
    }
    st.homeless = all - sum;
  }
  // How people feel. It moves their output by a quarter either way, and decides whether children come or people leave.
  // The colony's mood is the mood of its homes: what touches everyone (the table, hunger, grief), and then each home's
  // own comfort, counted by how many live in it.
  function tickMood(st, dt) {
    const why = [];
    let m = 0.55;
    const f = (v, text) => {
      if (Math.abs(v) >= 0.01) {
        m += v;
        why.push({ v, text });
      }
    };
    const foods = ['farm', 'pasture', 'dock'].filter(ty =>
      st.bld.some(b => (b.type === ty || (ty === 'dock' && b.type === 'boat')) && b.out > 0),
    ).length;
    f(foods >= 3 ? 0.15 : foods === 2 ? 0.08 : 0, 'a varied table');
    const homes = st.bld.filter(b => b.type === 'habitat');
    if (st.pop > st.house) f(-Math.min(0.4, (st.pop / Math.max(1, st.house) - 1) * 1.4), 'crowded homes');
    else if (st.pop <= st.house * 0.85) f(0.05, 'room to spare');
    // each home's own comfort, and what the homes come to between them
    const share = new Map();
    let heads = 0;
    for (const b of liveHomes(st)) {
      const c = homeComfort(st, b.tile, b, b.level),
        n = Math.max(b.res || 0, 0.001); // an empty home still counts a little, so the first cottage has a mood
      // say it when a home turns for the worse: once for each cause, and not again for a while
      if (c.band !== 'good' && c.band !== (b.band || 'good') && !(c.band === 'poor' && b.band === 'bad')) {
        const worst = c.why.slice().sort((x, y) => x.v - y.v)[0],
          cause = worst ? worst.text.replace(/ \(\d+\)$/, '') : '',
          told = (st.homeTold = st.homeTold || {});
        if (cause && !(st.t - (told[cause] || -1e9) < HOME.tell)) {
          told[cause] = st.t;
          st.events.push({ type: 'home', band: c.band, cause, tile: b.tile });
        }
      }
      b.comfort = c.v;
      b.band = c.band;
      b.why = c.why;
      heads += n;
      for (const x of c.why) share.set(x.text.replace(/ \(\d+\)$/, ''), (share.get(x.text.replace(/ \(\d+\)$/, '')) || 0) + x.v * n);
    }
    for (const [text, v] of share) f(v / heads, text);
    f(-0.6 * st.hunger, 'hunger');
    st.grief = Math.max(0, st.grief - dt / 90);
    f(-0.05 * st.grief, 'grief');
    if (has(st, 'commons') && st.idle > 0) f(Math.min(0.2, 0.02 * st.idle), 'people with time to spare');
    for (const b of activeBuffs(st)) if (b.mood) f(b.mood, b.name.toLowerCase());
    m = Math.max(0, Math.min(1, m));
    st.mood += (m - st.mood) * Math.min(1, dt / 12);
    st.moodWhy = why;
  }

  // ---------- weather and decisions ----------
  const goodW = st => Math.max(1, 5 - st.warm / 15);
  const wallAtSea = st => t => t.levee > 0 && !t.flooded && nbrs(st, t).some(isWater);
  // A reactor that loses its water for too long, or is reached by the sea, poisons its own tile and every tile beside it for good.
  function meltdown(st, b) {
    const t = b.tile;
    for (const n of [t].concat(nbrs(st, t)))
      if (n) {
        n.poll = 1;
        n.waste = true;
      }
    st.stats.lostBuildings++;
    st.stats.meltdowns = (st.stats.meltdowns || 0) + 1;
    st.machines -= b.machines || 0;
    removeBuilding(st, b);
    st.warm = Math.min(100, st.warm + 2);
    st.events.push({ type: 'meltdown', tile: t, b });
    recompute(st);
  }
  // fresh water where there was none: the tile becomes a pond
  function makePond(st, t) {
    if (!t || t.b || isWet(t)) return false;
    t.terrain = 'lake';
    t.river = false;
    t.feat = null;
    t.stand = 0;
    t.sapling = 0;
    t.rail = false;
    st.netMemo = null;
    st.events.push({ type: 'redraw', tile: t, pulse: true });
    return true;
  }
  // A spring is a place where water can be had, and nothing more until it is tapped: the tile stays what it was.
  function markSpring(st, t) {
    if (!t || t.b || isWet(t) || t.river || t.spring) return false;
    t.spring = true;
    st.events.push({ type: 'redraw', tile: t, pulse: true });
    return true;
  }
  const springSpot = (st, near) =>
    st.list
      .filter(
        t =>
          !t.b &&
          !isWet(t) &&
          !t.river &&
          !t.feat &&
          !t.rail &&
          !t.spring &&
          (t.terrain === 'meadow' || t.terrain === 'barren') &&
          !nbrs(st, t).some(n => fresh(n)),
      )
      .sort((a, b) => (near ? hexDist(a, near) - hexDist(b, near) : 0))[0] || null;
  function pickTile(st, pred) {
    const c = st.list.filter(pred);
    return c.length ? c[Math.floor(st.rnd() * c.length)] : null;
  }
  function give(st, r, q) {
    if (r === 'know') {
      // a gift of knowledge is not the labs' work: it goes into the project in hand, and what is left over is put by
      // whole, even past what the labs themselves could put by
      const id = st.research && st.research.id,
        into = id ? Math.min(q, TECH[id].cost.know - poured(st, id)) : 0;
      if (into > 0) (st.bucket = st.bucket || {})[id] = poured(st, id) + into;
      st.res.know += q - into;
      return;
    }
    if (resKnown(st, r)) gain(st, r, q);
    else gain(st, 'timber', q);
  }
  function addBuff(st, name, secs, mods, mood) {
    st.buffs.push({ name, mods: mods || {}, mood: mood || 0, until: st.t + secs });
  }
  function later(st, secs, fn, ti) {
    st.ev.queue.push({ at: st.t + secs, fn, ti });
  }
  function knock(st, n, secs) {
    for (let k = 0; k < n; k++) {
      const c = st.bld.filter(b => b.storm <= 0);
      if (!c.length) return;
      const b = c[Math.floor(st.rnd() * c.length)];
      b.storm = secs;
      st.events.push({ type: 'note', kind: 'bad', text: `The ${DEFS[b.type].name.toLowerCase()} is out of action for a while.` });
    }
  }
  const FIRE_CAP = 7; // the most tiles one fire takes
  function ignite(st, t, already) {
    t.burn = 12;
    t.ctl = false;
    t.escaped = false;
    st.fire = already;
    st.events.push({ type: 'redraw', tile: t });
  }
  // ---------- falling stars ----------
  // Where a star may come down: anywhere on the board, built on or not, but not on a deposit, a remnant, running or
  // standing fresh water, or a star that still holds its uranium.
  const starTile = (st, t) =>
    !!t &&
    !(t.feat && t.feat !== 'herd') &&
    !t.find &&
    !t.cache &&
    !t.river &&
    !t.spring &&
    !t.reef &&
    !(t.star && t.ore > 0) &&
    !(!t.flooded && (t.terrain === 'lake' || t.terrain === 'marsh'));
  // The star on its way, if the colony can see it: Deep survey watches the sky.
  function starComing(st) {
    const s = st.star;
    if (!s || s.ti < 0 || !has(st, 'survey')) return null;
    return { tile: st.list[s.ti], left: Math.max(0, s.next), secs: STAR.lead, steered: !!s.steer };
  }
  // A launch pad can fire at a star it can see, once, and move where it lands by up to two tiles.
  function canNudge(st, t) {
    const c = starComing(st);
    if (!c) return { ok: false, why: 'No falling star is seen coming' };
    if (!st.pad || st.pad.wreck) return { ok: false, why: 'Needs a launch pad' };
    if (c.steered) return { ok: false, why: 'It has been nudged once already' };
    if (!t || t === c.tile) return { ok: false, why: 'Pick where it should land instead' };
    if (hexDist(t, c.tile) > STAR.reach) return { ok: false, why: `Only ${STAR.reach} tiles from where it would land` };
    if (!starTile(st, t)) return { ok: false, why: 'It cannot be brought down there' };
    const short = missing(st, STAR.nudge);
    return short ? { ok: false, why: short } : { ok: true };
  }
  function nudgeStar(st, t) {
    if (!canNudge(st, t).ok) return false;
    pay(st, STAR.nudge);
    const from = st.list[st.star.ti];
    st.star.ti = t.i;
    st.star.steer = true;
    st.events.push({ type: 'incoming', tile: t, from });
    st.events.push({ type: 'log', text: 'The launch pad has nudged the falling star. It will come down on the marked tile.' });
    return true;
  }
  // The star comes down. What it hits is wrecked, as a cyclone wrecks it (a reactor melts down); forest about a crater
  // catches fire; the open ground about it is burnt bare. In the water it sinks. Either way, it leaves its uranium.
  function landStar(st, t) {
    const sea = !!t.flooded || t.terrain === 'sea';
    if (t.b) wreckTile(st, t, 'falling star');
    t.burn = 0;
    t.sapling = 0;
    t.stand = 0;
    t.ash = 0;
    if (t.feat === 'herd') t.feat = null;
    if (sea) {
      t.kelp = false;
      t.reef = false;
      t.wreckReef = false;
    } else if (t.terrain !== 'peak') t.terrain = 'barren';
    // A star picked before a storm can come down on the wreck that storm left: it breaks the hull up for good (#138)
    const hulk = t.find === 'wreck';
    if (hulk) {
      t.find = null;
      st.events.push({ type: 'wreckLost', tile: t });
      st.events.push({ type: 'redraw', tile: t });
    }
    t.star = sea ? 'sunk' : 'crater';
    t.feat = 'uranium';
    t.ore = sea ? STAR.sunk : STAR.crater;
    if (!sea)
      for (const n of nbrs(st, t)) {
        if (!n || n.b || n.flooded || n.river || n.burn > 0) continue;
        if (liveForest(n)) {
          if (!tended(st, n)) {
            ignite(st, n, Math.min(st.fire || 0, FIRE_CAP - 3)); // a few stands at most catch from it
            st.events.push({ type: 'spread', tile: n });
          }
        } else if (n.terrain === 'meadow' && !n.feat) {
          n.terrain = 'barren';
          n.ash = 0;
          st.events.push({ type: 'redraw', tile: n });
        }
      }
    st.stats.stars = (st.stats.stars || 0) + 1;
    st.netMemo = null;
    st.events.push({ type: 'meteor', tile: t, sea });
    const what = t.b ? ` It has damaged the ${nameOf(t.b).toLowerCase()} there.` : hulk ? ' The wreck there is broken up.' : '';
    st.events.push({
      type: 'note',
      kind: t.b ? 'bad' : 'warn',
      tile: t,
      text: sea
        ? `A falling star has come down in the water and sunk.${what}${has(st, 'fission') ? ' It holds uranium: a uranium mine on an offshore platform can reach it.' : ''}`
        : `A falling star has come down, leaving a crater and the ground about it burnt bare.${what}${has(st, 'fission') ? ' It holds uranium.' : ' Something lies in the crater that nobody here understands yet.'}`,
    });
  }
  // dev mode and the rules test: bring a star down on this tile now
  function dropStar(st, t) {
    if (!starTile(st, t)) return false;
    landStar(st, t);
    return true;
  }
  function tickStars(st, dt) {
    const s = (st.star = st.star || { next: STAR.first, ti: -1, steer: false });
    s.next -= dt;
    if (s.ti < 0 && s.next <= STAR.lead) {
      // where it will land is settled a minute ahead, seen or not
      const t = pickTile(st, t => starTile(st, t));
      if (!t) {
        s.next = STAR.gap[0];
        return;
      }
      s.ti = t.i;
      s.steer = false;
      if (has(st, 'survey')) {
        st.events.push({ type: 'incoming', tile: t });
        st.events.push({
          type: 'note',
          kind: 'warn',
          tile: t,
          text: `A falling star is coming down on the marked tile in a minute.${st.pad && !st.pad.wreck ? ' The launch pad can nudge it aside.' : ''}`,
        });
      }
    }
    if (s.ti >= 0 && s.next <= 0) {
      const t = st.list[s.ti];
      s.ti = -1;
      s.steer = false;
      s.next = STAR.gap[0] + st.rnd() * STAR.gap[1];
      landStar(st, t);
      st.events.push({ type: 'log', text: 'A falling star.', strike: 'meteor' });
    }
  }
  // A controlled burn (#126): forest a camp tends, burnt on purpose. It gives no timber and leaves ash, and it does not
  // spread, unless it is lit in a dry spell, when it can get away into the forest about it.
  function burnable(st, t) {
    if (!liveForest(t) || t.b || t.burn > 0 || !tended(st, t)) return null;
    return { warm: ASH.ctl, risk: !!st.fx.drought };
  }
  function burnOff(st, t) {
    if (!burnable(st, t)) return false;
    t.burn = 12;
    t.ctl = true;
    t.escaped = !!st.fx.drought && st.rnd() < ASH.escape;
    if (t.escaped) st.fire = Math.min(st.fire || 0, FIRE_CAP - 2); // room for it to take a stand or two
    st.events.push({ type: 'redraw', tile: t });
    st.events.push({ type: 'log', text: 'A controlled burn is lit.' });
    return true;
  }
  function slick(st, c, reach, amount) {
    st.stats.spills++;
    for (const t of st.list)
      if (t.flooded && Math.hypot(t.x - c.x, t.z - c.z) < reach) {
        t.poll = Math.min(1, t.poll + (t === c ? 1 : amount));
        t.slick = Math.min(1, (t.slick || 0) + (t === c ? 1 : amount));
        if (t.feat === 'shoal') t.stock *= 0.5;
      }
    st.events.push({ type: 'spill', tile: c });
  }
  function cleanRiver(st) {
    for (const t of st.list) if (t.river || t.terrain === 'lake') t.poll *= 0.15;
  }
  function dropPasture(st, t) {
    const b = t.b;
    if (b && b.type === 'pasture') {
      for (const [r, q] of Object.entries(refund(b, st))) gain(st, r, Math.floor(q));
      removeBuilding(st, b);
      st.events.push({ type: 'removed', b });
    }
  }
  // Where a boat comes in: at a dock if there is one, or else the shore nearest the colony.
  function landing(st) {
    const docks = st.bld.filter(b => b.type === 'dock' && !b.tile.flooded);
    if (docks.length) return docks[Math.floor(st.rnd() * docks.length)].tile;
    const shore = st.list.filter(t => !isWater(t) && !t.flooded && nbrs(st, t).some(n => n && n.terrain === 'sea'));
    return (
      shore.sort(
        (a, b) => Math.min(...st.bld.map(x => hexDist(x.tile, a)), 99) - Math.min(...st.bld.map(x => hexDist(x.tile, b)), 99),
      )[0] || null
    );
  }
  // how many of a boatload would stay: as many as the good homes have room for
  const settlers = st =>
    Math.min(
      boatload(st),
      liveHomes(st)
        .filter(b => (b.band || 'good') === 'good')
        .reduce((a, b) => a + Math.max(0, (b.rooms || 0) - (b.res || 0)), 0),
    );
  // The farms a blight would run through from this one: field to field where they touch, stopping at any with a pasture beside it.
  function blighted(st, t) {
    if (!t) return [];
    const guarded = f => nbrs(st, f).some(n => n && n.b && n.b.type === 'pasture'),
      seen = new Set([t]),
      todo = [t];
    while (todo.length)
      for (const n of nbrs(st, todo.pop()))
        if (n && n.b && n.b.type === 'farm' && !seen.has(n) && !guarded(n)) {
          seen.add(n);
          todo.push(n);
        }
    return [...seen];
  }
  // Renown (#134): the colony earns a mark, and the player gives it to the site of their choosing. One mark to a site, for
  // good: it makes a quarter more (or holds a quarter more rooms, or gives a quarter more power), and it counts twice as a
  // neighbour to every site that gains from it. So the mark is worth most where the most sites touch it.
  const famed = b => !!(b && (DEFS[b.type].out || b.type === 'habitat' || DEFS[b.type].source));
  function earnRenown(st, from, tile) {
    st.marks = (st.marks || 0) + 1;
    st.events.push({ type: 'mark', tile: tile || null });
    st.events.push({
      type: 'note',
      kind: 'good',
      tile: tile || undefined,
      text: `${from}. A mark of renown to give: choose the site it goes to.`,
    });
  }
  function canRenown(st, t) {
    const b = t && t.b,
      no = why => ({ ok: false, why });
    if (!(st.marks > 0)) return no('No mark of renown to give');
    if (!b || t.flooded) return no('Nothing stands here');
    if (!famed(b)) return no('It makes nothing for renown to lift');
    if (b.fame) return no('Already renowned');
    return { ok: true };
  }
  function giveRenown(st, t) {
    if (!canRenown(st, t).ok) return false;
    const b = t.b;
    st.marks--;
    b.fame = 1;
    st.events.push({ type: 'renown', tile: t, b });
    st.events.push({
      type: 'note',
      kind: 'good',
      tile: t,
      text: `The ${nameOf(b).toLowerCase()} is renowned: ${Math.round(RENOWN * 100)}% more, for good, and it counts twice to the sites beside it.`,
    });
    recompute(st);
    return true;
  }
  // What a mark would do on this site: its own gain, and each site it would lift as a neighbour, in the same terms as the
  // build preview (a minute, or rooms, or power).
  function renownGain(st, t) {
    const b = t.b,
      around = [t].concat(nbrs(st, t).filter(n => n && n.b && !n.flooded));
    for (const h of hubsNear(st, t)) for (const f of linkedBy(st, h)) if (f && f.b && !f.flooded && !around.includes(f)) around.push(f);
    const club = clusterAt(st, t, b.type);
    if (club) for (const f of club.tiles) if (f.b && !around.includes(f)) around.push(f);
    const val = () => around.map(n => effect(st, n.b.type, n, n.b.level).val);
    const was = val(),
      keep = b.fame;
    b.fame = 1;
    const now = val();
    b.fame = keep;
    const unit = unitOf(b.type),
      own = { unit, n: unit ? perMin(b.type, now[0] - was[0]) : 0 },
      rows = [];
    for (let k = 1; k < around.length; k++) {
      const n = around[k],
        u = unitOf(n.b.type),
        d = u ? perMin(n.b.type, now[k] - was[k]) : 0;
      if (Math.abs(d) > 0.001) rows.push({ i: n.i, type: n.b.type, unit: u, n: d });
    }
    const same = rows.filter(r => r.unit === unit).reduce((a, r) => a + r.n, 0);
    return { own, rows, unit, net: own.n + same };
  }
  // A project given whole: one that could be started now, never from the last era. Null if there is none.
  function freeProject(st) {
    const c = Object.keys(TECH).filter(k => !st.tech[k] && !TECH[k].all && TECH[k].era <= FREE_ERA && techNeeds(k).every(p => st.tech[p]));
    if (!c.length) return null;
    // the same one for as long as nothing changes, so a card can name what it gives without the choice shifting under it
    return c[(st.ev.count * 7 + c.length) % c.length];
  }
  function grant(st, id, who) {
    if (!id || st.tech[id]) return false;
    st.tech[id] = true;
    if (st.bucket) delete st.bucket[id];
    if (st.paid) delete st.paid[id];
    st.queue = st.queue.filter(k => k !== id);
    const inHand = st.research && st.research.id === id;
    if (inHand) st.research = null;
    st.events.push({
      type: 'researched',
      id,
      free: true,
      unlocks: Object.keys(DEFS)
        .filter(k => DEFS[k].tech === id)
        .map(k => DEFS[k].name)
        .concat(
          Object.keys(LANDWORK)
            .filter(k => LANDWORK[k].tech === id)
            .map(k => LANDWORK[k].name),
        ),
    });
    st.events.push({ type: 'note', kind: 'good', text: `${who} gave you a project whole: ${TECH[id].name}.` });
    if (inHand) stepQueue(st);
    recompute(st);
    return true;
  }
  // A cyclone's line: ashore at a low coast, straight inland, to the first high ground. Lines that cross something
  // built are three times as likely, so it is not always a miss and not always a ruin.
  function cyclonePath(st) {
    const lines = [];
    for (const t of st.list) {
      if (isWater(t) || t.flooded || t.terrain === 'hill' || t.terrain === 'peak') continue;
      const nb = nbrs(st, t);
      for (let k = 0; k < 6; k++) {
        const back = nb[(k + 3) % 6];
        if (!back || back.terrain !== 'sea') continue; // it comes off the sea behind this tile
        const path = [];
        for (
          let c = t;
          c && path.length < CYCLONE.reach && !isWater(c) && !c.flooded && c.terrain !== 'hill' && c.terrain !== 'peak';
          c = nbrs(st, c)[k]
        )
          path.push(c.i);
        if (path.length >= 3) lines.push(path);
      }
    }
    if (!lines.length) return false;
    const w = lines.map(l => (l.some(i => st.list[i].b) ? 3 : 1));
    let x = st.rnd() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < lines.length; i++) if ((x -= w[i]) <= 0) return { path: lines[i], ti: lines[i][0] };
    return { path: lines[0], ti: lines[0][0] };
  }
  // What a cyclone does to one tile. Forest is flattened. Anything built is wrecked: it stops, keeps its level, and is
  // rebuilt for half its cost. What it held gets out: a reactor melts down, and a works that fouls spills onto the
  // ground about it.
  function wreckTile(st, t, by = 'cyclone') {
    if (!t) return;
    if (liveForest(t)) t.stand = Math.max(0.15, t.stand * 0.3);
    const b = t.b;
    if (b && !b.wreck) {
      st.stats.wrecked = (st.stats.wrecked || 0) + 1;
      if (b.type === 'reactor') {
        meltdown(st, b);
        st.events.push({ type: 'note', kind: 'bad', tile: t, text: `The ${by} has torn the reactor open. It has melted down.` });
      } else {
        if (FOULS[b.type] || b.type === 'well' || b.type === 'refinery') {
          for (const n of [t].concat(nbrs(st, t))) if (n) n.poll = Math.min(1, n.poll + (n === t ? CYCLONE.foul * 2 : CYCLONE.foul));
          st.events.push({
            type: 'note',
            kind: 'bad',
            tile: t,
            text: `The damaged ${nameOf(b).toLowerCase()} has spilled what it held over the ground about it.`,
          });
        }
        b.wreck = true;
        b.storm = 0;
      }
    }
    st.events.push({ type: 'wrecked', tile: t, b: b || null });
    st.events.push({ type: 'redraw', tile: t });
    recompute(st);
  }
  const rebuildCost = b => scale(DEFS[b.type].cost, b.level * 0.5);
  function canRebuild(st, tile) {
    const b = tile && tile.b;
    if (!b || !b.wreck) return { ok: false, why: 'Nothing here is damaged' };
    const why = missing(st, rebuildCost(b));
    return why ? { ok: false, why } : { ok: true, why: '' };
  }
  function rebuild(st, tile) {
    if (!canRebuild(st, tile).ok) return false;
    pay(st, rebuildCost(tile.b));
    tile.b.wreck = false;
    st.events.push({ type: 'rebuilt', b: tile.b, tile });
    recompute(st);
    return true;
  }
  // The trading ship's course: the open water a little off the land, on the side it comes from. A dock within reach
  // of that water can call it in.
  function tradeCourse(st, ang) {
    const off = new Map(),
      todo = [];
    for (const t of st.list)
      if (!isWater(t) || t.terrain !== 'sea') {
        off.set(t, 0);
        todo.push(t);
      }
    for (let i = 0; i < todo.length; i++)
      for (const n of nbrs(st, todo[i]))
        if (n && !off.has(n)) {
          off.set(n, off.get(todo[i]) + 1);
          todo.push(n);
        }
    const land = st.list.filter(t => off.get(t) === 0),
      cx = land.reduce((a, t) => a + t.x, 0) / land.length,
      cz = land.reduce((a, t) => a + t.z, 0) / land.length,
      turn = t => {
        let d = Math.atan2(t.z - cz, t.x - cx) - ang;
        while (d > Math.PI) d -= 2 * Math.PI;
        while (d < -Math.PI) d += 2 * Math.PI;
        return d;
      };
    return st.list
      .filter(t => off.get(t) === TRADE.off && Math.abs(turn(t)) <= TRADE.arc)
      .sort((a, b) => turn(a) - turn(b))
      .map(t => t.i);
  }
  // the docks a ship on this course could call at, nearest its course first
  const docksOn = (st, course) =>
    st.bld
      .filter(b => b.type === 'dock' && !b.tile.flooded && !b.wreck)
      .map(b => ({ b, d: Math.min(...course.map(i => hexDist(st.list[i], b.tile))) }))
      .filter(x => x.d <= TRADE.reach)
      .sort((x, y) => x.d - y.d)
      .map(x => x.b);
  // A ship comes. With a dock in reach of its course it puts in there and trades; with none it sails by.
  function shipComes(st) {
    let course = tradeCourse(st, st.rnd() * Math.PI * 2);
    // brought on from dev mode, it comes the way that lets it land, if there is one
    for (let k = 0; k < 24 && st.ev.force && !docksOn(st, course).length; k++) course = tradeCourse(st, (k / 24) * Math.PI * 2);
    if (course.length < 3) return false;
    const docks = docksOn(st, course);
    st.ev.traders = st.t;
    if (!docks.length) {
      st.ev.count++;
      st.events.push({ type: 'sail', course, passed: true });
      st.events.push({
        type: 'note',
        kind: 'warn',
        tile: st.list[course[Math.floor(course.length / 2)]],
        text: count(st, 'dock')
          ? 'A trading ship is passing, too far from any of your docks to put in. A dock on another shore would catch the next.'
          : 'A trading ship is passing. It has nowhere to put in: build a fishing dock and the next may call.',
      });
      return false;
    }
    const dock = docks[0].tile,
      at = course.slice().sort((a, b) => hexDist(st.list[a], dock) - hexDist(st.list[b], dock))[0];
    st.ev.course = { course, at, docks: docks.map(b => b.tile.i) };
    return dock;
  }
  function pickEvent(st) {
    if (st.ev.count === 0) return 'rains';
    const opts = Object.keys(EVENTS)
      .map(id => [id, id === st.ev.last ? 0 : EVENTS[id].w(st)])
      .filter(o => o[1] > 0);
    let total = 0;
    for (const o of opts) total += o[1];
    let x = st.rnd() * total;
    for (const o of opts) {
      x -= o[1];
      if (x <= 0) return o[0];
    }
    return 'rains';
  }
  function fireWeather(st, id, from) {
    const e = EVENTS[id];
    const a = (st.ev.active = { id, t: e.dur, data: (from && from.data) || null, ti: from && from.ti >= 0 ? from.ti : -1 });
    st.events.push({ type: 'weather', id, tile: a.ti >= 0 ? st.list[a.ti] : null });
    st.events.push({ type: 'note', kind: e.good ? 'good' : 'bad', tile: a.ti >= 0 ? st.list[a.ti] : null, text: `${e.name}. ${e.now}` });
    if (e.begin) e.begin(st, a);
  }
  // A trading ship sells any stock you know for any other, at its worth plus their cut. Its hold is limited, and grows with the colony.
  // What a unit of each good is worth. One table for both of its uses: a trading ship's prices, and the points the score gives for making it.
  const WORTH = {
      food: 1,
      timber: 1,
      stone: 2,
      ore: 2,
      oil: 3,
      fuel: 3,
      steel: 5,
      know: 5,
      elec: 15,
      helium: 20,
      uranium: 25,
      propellant: 25,
    },
    NO_TRADE = ['know'], // knowledge is worth points and cannot be bought or sold
    MARKUP = 1.4,
    HOLD = 200,
    TRADE_GAP = 480; // a trading ship comes rarely, and never twice inside eight minutes (four, with engines)
  const tradeable = st => Object.keys(WORTH).filter(r => !NO_TRADE.includes(r) && resKnown(st, r));
  const tradeRate = (want, pay) => (WORTH[want] / WORTH[pay]) * MARKUP;
  function tradeHold(st) {
    const d = st.dilemma;
    if (!d || !EVENTS[d.id].trade) return 0;
    if (d.hold === undefined) d.hold = sc(st, HOLD);
    return d.hold;
  }
  function tradeQuote(st, want, pay, qty) {
    qty = Math.max(0, Math.floor(qty || 0));
    const out = { qty, cost: 0, worth: 0, room: 0, why: '' };
    if (!st.dilemma || !EVENTS[st.dilemma.id].trade) return { ...out, why: 'No traders here' };
    if (!WORTH[want] || !WORTH[pay] || NO_TRADE.includes(want) || NO_TRADE.includes(pay) || !resKnown(st, want) || !resKnown(st, pay))
      return { ...out, why: 'Pick what you want and what you pay with' };
    if (want === pay) return { ...out, why: 'Pick two different goods' };
    out.cost = Math.ceil(qty * tradeRate(want, pay) - 1e-9);
    out.worth = qty * WORTH[want];
    out.room = Math.max(0, Math.floor(capOf(st, want) - st.res[want]));
    const hold = tradeHold(st);
    out.why =
      qty <= 0
        ? 'Choose how much'
        : qty > out.room
          ? `Your stores have room for ${out.room} ${RES[want].name.toLowerCase()}`
          : out.worth > hold + 1e-9
            ? `They only have ${Math.floor(hold / WORTH[want])} ${RES[want].name.toLowerCase()} left to sell`
            : st.res[pay] + 1e-9 < out.cost
              ? `Need ${Math.ceil(out.cost - st.res[pay])} more ${RES[pay].name.toLowerCase()}`
              : '';
    return out;
  }
  // The most you can take in one trade: limited by their hold, your stores and your purse.
  function tradeMax(st, want, pay) {
    if (!WORTH[want] || !WORTH[pay] || want === pay || NO_TRADE.includes(want) || NO_TRADE.includes(pay)) return 0;
    const room = Math.floor(capOf(st, want) - st.res[want]),
      hold = Math.floor(tradeHold(st) / WORTH[want] + 1e-9),
      purse = Math.floor(st.res[pay] / tradeRate(want, pay) + 1e-9);
    return Math.max(0, Math.min(room, hold, purse));
  }
  function trade(st, want, pay, qty) {
    const q = tradeQuote(st, want, pay, qty);
    if (q.why) return false;
    st.res[pay] -= q.cost;
    gain(st, want, q.qty);
    st.dilemma.hold -= q.worth;
    st.stats.traded = (st.stats.traded || 0) + q.worth;
    st.events.push({ type: 'log', text: `Traded ${q.cost} ${RES[pay].name.toLowerCase()} for ${q.qty} ${RES[want].name.toLowerCase()}.` });
    return true;
  }
  // What an option would do, worked out by doing it to a copy of the colony and seeing what changed. The card is
  // drawn from this, so it cannot promise anything the option does not do. Luck is left out (a gamble's bad turn is told
  // in the option's `risk`), and so is anything that only happens later.
  const optSay = (st, o) => (typeof o.say === 'function' ? o.say(st) : o.say !== undefined ? o.say : optNote(st, o));
  function optEffects(st, i) {
    const d = st.dilemma,
      o = d && EVENTS[d.id].options[i];
    if (!o) return [];
    const s2 = deserialize(serialize(st));
    let rolled = 0; // whether the option leaves anything to chance: then which sites it strikes is not known yet
    s2.rnd = () => (rolled++, 0.999);
    try {
      o.run(s2, d.ti >= 0 ? s2.list[d.ti] : null);
    } catch (e) {
      return [];
    }
    const fx = [],
      perMin = (r, type) => (((st.flow && st.flow.made[r]) || {})[type] || 0) * 60,
      count = type => st.bld.filter(b => b.type === type).length;
    for (const r of RKEYS) {
      const n = Math.round(r === 'know' ? knowHeld(s2) - knowHeld(st) : s2.res[r] - st.res[r]);
      if (n) fx.push({ k: 'res', r, n });
    }
    if (Math.round(s2.pop - st.pop))
      fx.push({ k: 'people', n: Math.round(s2.pop - st.pop), rooms: Math.floor(st.house - st.pop), eats: eatRate(st) * 60 });
    for (const id of Object.keys(s2.tech)) if (s2.tech[id] && !st.tech[id] && TECH[id]) fx.push({ k: 'tech', id });
    {
      const fame = (s2.marks || 0) - (st.marks || 0);
      if (fame > 0) fx.push({ k: 'renown', n: fame, pct: Math.round(RENOWN * 100) });
    }
    for (const b of s2.buffs.slice(st.buffs.length)) {
      const secs = Math.round(b.until - s2.t),
        by = new Map();
      for (const [type, m] of Object.entries(b.mods)) by.set(m, (by.get(m) || []).concat(type));
      for (const [m, types] of by) {
        // what that is worth over its length, at the pace those sites are working now
        const est = {},
          all = types.includes('all');
        let rate = 0,
          sites = 0;
        for (const r of RKEYS)
          for (const [type, v] of Object.entries((st.flow && st.flow.made[r]) || {}))
            if (DEFS[type] && (all || types.includes(type))) est[r] = (est[r] || 0) + v * secs * (m - 1);
        if (!all && new Set(types.map(t => DEFS[t].out)).size === 1) {
          rate = types.reduce((a, t) => a + perMin(DEFS[t].out, t), 0);
          sites = types.reduce((a, t) => a + count(t), 0);
        }
        fx.push({ k: 'rate', types, pct: Math.round((m - 1) * 100), secs, est, rate, sites, out: all ? null : DEFS[types[0]].out });
      }
      if (b.mood) fx.push({ k: 'mood', pct: Math.round(b.mood * 100), secs });
    }
    if (Math.abs(s2.warm - st.warm) > 0.05) fx.push({ k: 'warm', n: +(s2.warm - st.warm).toFixed(1) });
    const kept = new Set(s2.bld.map(b => b.id)),
      group = (list, key) => {
        const g = new Map();
        for (const b of list) g.set(key(b), (g.get(key(b)) || []).concat(b));
        return g;
      };
    for (const [type, list] of group(
      st.bld.filter(b => !kept.has(b.id)),
      b => b.type,
    ))
      fx.push({
        k: 'lost',
        type,
        n: list.length,
        out: DEFS[type].out,
        makes: DEFS[type].out ? (perMin(DEFS[type].out, type) / Math.max(1, count(type))) * list.length : 0,
      });
    const was = new Map(st.bld.map(b => [b.id, b]));
    for (const [key, list] of group(
      s2.bld.filter(b => was.has(b.id) && (b.storm || 0) > (was.get(b.id).storm || 0) + 1),
      b => b.type + '|' + Math.round(b.storm),
    )) {
      const type = key.split('|')[0],
        secs = +key.split('|')[1],
        out = DEFS[type].out;
      const loses = out ? ((perMin(out, type) / Math.max(1, count(type))) * list.length * secs) / 60 : 0;
      if (rolled) {
        const any = fx.find(f => f.k === 'shut' && !f.type && f.secs === secs);
        if (any) any.n += list.length;
        else fx.push({ k: 'shut', type: null, n: list.length, secs });
      } else fx.push({ k: 'shut', type, n: list.length, secs, out, loses });
    }
    // the land
    const T = { foul: 0, waste: 0, forest: 0, shoal: 0, vein: 0, pond: 0, wall: 0, slick: 0, herd: 0, fire: 0, spring: 0 };
    let wood0 = 0,
      wood1 = 0,
      soil = 0,
      farms = 0;
    st.list.forEach((a, k) => {
      const b = s2.list[k];
      if (b.waste && !a.waste) T.waste++;
      else if (b.poll > a.poll + 0.05) T.foul++;
      if (a.terrain === 'forest' && b.terrain !== 'forest') T.forest--;
      if (a.terrain === 'forest') ((wood0 += a.stand), (wood1 += b.terrain === 'forest' ? b.stand : 0));
      if (b.feat !== a.feat) {
        if (b.feat === 'shoal') T.shoal++;
        if (b.feat === 'vein') T.vein++;
        if (a.feat === 'herd') T.herd--;
      }
      if (b.terrain === 'lake' && a.terrain !== 'lake') T.pond++;
      if (a.levee && !b.levee) T.wall--;
      if ((b.slick || 0) > (a.slick || 0) + 0.05) T.slick++;
      if ((b.burn || 0) > 0 && !((a.burn || 0) > 0)) T.fire++;
      if (b.spring && !a.spring) T.spring++;
      if (a.b && a.b.type === 'farm' && b.b && b.soil < a.soil - 0.01) ((soil += b.soil - a.soil), farms++);
    });
    for (const [what, n] of Object.entries(T)) if (n) fx.push({ k: 'land', what, n });
    if (!T.forest && wood0 > 0 && wood1 > wood0 * 1.01) fx.push({ k: 'grow', pct: Math.round((wood1 / wood0 - 1) * 100) });
    if (farms) fx.push({ k: 'soil', pct: Math.round((soil / farms) * 100), n: farms });
    return fx;
  }
  const optCost = (st, o) => (typeof o.cost === 'function' ? o.cost(st) : o.cost || {});
  const optNote = (st, o) => (typeof o.note === 'function' ? o.note(st) : o.note || '');
  const dilemmaCost = (st, i) => (st.dilemma ? optCost(st, EVENTS[st.dilemma.id].options[i]) : {});
  function whyNotDilemma(st, i) {
    const o = st.dilemma && EVENTS[st.dilemma.id].options[i];
    if (!o) return 'No decision pending';
    return (o.need && o.need(st)) || missing(st, optCost(st, o));
  }
  function resolveDilemma(st, i) {
    if (whyNotDilemma(st, i)) return false;
    const d = st.dilemma,
      E = EVENTS[d.id],
      opt = E.options[i],
      t = d.ti >= 0 ? st.list[d.ti] : null;
    pay(st, optCost(st, opt));
    st.dilemma = null;
    st.ev.next = EV_GAP.after[0] + st.rnd() * EV_GAP.after[1];
    st.events.push({ type: 'log', text: `${E.name}: ${opt.label}.` });
    opt.run(st, t);
    if (st.ev.then) st.ev.next = EV_GAP.then;
    st.events.push({ type: 'resolved', id: d.id, i, tile: t });
    recompute(st);
    return true;
  }
  // Seconds left to answer the decision on the table: the window its tile shows draining.
  function dilemmaLeft(st) {
    return st.dilemma ? Math.max(0, st.dilemma.expires - st.t) : 0;
  }
  // Start an event: a decision comes to the table at once, weather is forecast and arrives after its lead. False if it
  // cannot happen here now (it found nowhere to fall).
  function startEvent(st, id) {
    const ev = st.ev,
      E = EVENTS[id];
    const t = E.setup ? E.setup(st) : null;
    if (E.setup && t === false) return false;
    ev.count++;
    ev.last = id;
    if (E.decision) {
      st.dilemma = { id, expires: st.t + (E.secs || DECISION_SECS), secs: E.secs || DECISION_SECS, ti: t ? t.i : -1 };
      if (E.trade) {
        tradeHold(st);
        ev.traders = st.t;
        Object.assign(st.dilemma, ev.course || {});
        ev.course = null;
      }
      st.events.push({ type: 'decision', id, tile: t || null });
    } else if (E.strike) {
      // it simply happens, there
      E.strike(st, t);
      st.events.push({ type: 'log', text: `${E.name}.`, strike: id }); // strike: for the page to sound it
      ev.next = EV_GAP.weather[0] + st.rnd() * EV_GAP.weather[1];
    } else {
      // weather: seen coming, and with Climate science seen from further off, with where it will fall
      const plan = E.plan ? E.plan(st) : null;
      if (E.plan && plan === false) return false;
      const fore = !!E.fore && has(st, 'climate');
      ev.pending = { id, t: fore ? E.fore : E.lead, data: plan, ti: plan && plan.ti >= 0 ? plan.ti : -1, fore };
      st.events.push({ type: 'forecast', id, tile: fore && ev.pending.ti >= 0 ? st.list[ev.pending.ti] : null });
    }
    ev.thenAt = undefined;
    return true;
  }
  // Dev mode: bring on any event now, clearing whatever is on the table. Weather skips its forecast.
  function devEvent(st, id) {
    if (!EVENTS[id]) return 'No such event';
    st.dilemma = null;
    st.ev.active = null;
    st.ev.pending = null;
    st.ev.force = true;
    const ok = startEvent(st, id);
    st.ev.force = false;
    if (!ok) return EVENTS[id].trade ? 'It sails by: there is no fishing dock for it to put in at' : 'It cannot happen here right now';
    if (st.ev.pending) {
      const p = st.ev.pending;
      st.ev.pending = null;
      fireWeather(st, id, p);
    }
    return '';
  }
  // Dev mode and the renderer's gallery: put a state of the sea on a tile without playing until it comes up (the ocean
  // contract). Each stage names what it needs; with no tile given, the hook picks the nearest one to home that fits.
  // Returns the tile, or null when nothing fits. It is a dev tool, like devEvent, so it is not on the run tape.
  const OCEAN_STAGES = {
    // a wreck in the shallows, on the reef clock as a storm's wreck is
    wreck: {
      fits: (st, t) => wreckSpot(st, t),
      put(st, t) {
        t.find = 'wreck';
        later(st, WRECK.reef, 'reef', t.i);
      },
    },
    // a reef that grew on a wreck, as if it had been left to the sea long ago
    wreckReef: {
      fits: (st, t) => wreckSpot(st, t),
      put(st, t) {
        t.find = 'wreck';
        FOLLOW.reef(st, t.i);
      },
    },
    // Reefs and kelp (step 2). A bleached reef and a storm hold while the game is paused, as a gallery stage is; left to
    // run, the reef comes back once its water is fit and the storm passes.
    reef: { fits: (st, t) => openShallow(t), put: (st, t) => putReef(t) },
    bleached: {
      fits: (st, t) => openShallow(t),
      put(st, t) {
        putReef(t);
        t.bleach = true;
      },
    },
    deadReef: {
      fits: (st, t) => openShallow(t),
      put(st, t) {
        t.reef = true;
        t.bleach = false;
      },
    },
    kelp: { fits: (st, t) => openShallow(t), put: (st, t) => putKelp(t, 1) },
    kelpYoung: { fits: (st, t) => openShallow(t), put: (st, t) => putKelp(t, 0.3) },
    kelpCut: { fits: (st, t) => openShallow(t), put: (st, t) => putKelp(t, KELP.stub) },
    // Fish that move (step 3): the wild shoal nearest the tile swims a tile out, as at a warming line
    shoalMove: {
      fits: (st, t) => t.feat === 'shoal' && !t.reef && nbrs(st, t).some(x => shoalRoom(x) && landSide(st, x) <= landSide(st, t)),
      put(st, t) {
        const to = nbrs(st, t)
          .filter(x => shoalRoom(x) && landSide(st, x) <= landSide(st, t))
          .sort((a, b) => landSide(st, a) - landSide(st, b) || a.i - b.i)[0];
        moveShoal(st, t, to, 'warm');
        return to;
      },
    },
    // the deep bed (step 4): a nodule field, charted as Deep survey would, and a dredge at work over one
    nodules: {
      fits: (st, t) => t.terrain === 'sea' && depthOf(t) >= 2 && !t.feat && !t.b && !t.platform && !t.kelp && !t.reef && !t.find,
      put(st, t) {
        st.tech.survey = true; // a dev stage: the field is drawn only once it is charted
        t.feat = 'nodules';
        t.ore = NODULES.ore;
      },
    },
    dredge: {
      fits: (st, t) => t.terrain === 'sea' && depthOf(t) >= 2 && (!t.feat || t.feat === 'nodules') && !t.b && !t.kelp && !t.reef && !t.find,
      put(st, t) {
        st.tech.survey = true;
        t.feat = 'nodules';
        if (!(t.ore > 0)) t.ore = NODULES.ore;
        t.platform = true;
        addBuilding(st, 'dredge', t).out = 1; // at work until the next tick asks for its crew and power
      },
    },
    // a storm at its height, with a living reef breaking it off the shore beside it
    surge: {
      fits: (st, t) => openShallow(t) && nbrs(st, t).some(landOf),
      put(st, t) {
        putReef(t);
        st.surge = SURGE;
      },
    },
  };
  function putReef(t) {
    t.reef = true;
    t.feat = 'shoal';
    t.stock = 1;
    t.bleach = false;
  }
  function putKelp(t, grow) {
    t.kelp = true;
    t.kelpGrow = grow;
    t.kelpRoot = t.i;
    t.kelpSeed = 0;
  }
  function devOcean(st, what, t) {
    const S = OCEAN_STAGES[what];
    if (!S) return null;
    const home = st.list[st.home] || st.list[0];
    if (!t) t = st.list.filter(n => S.fits(st, n)).sort((a, b) => hexDist(a, home) - hexDist(b, home))[0];
    if (!t || !S.fits(st, t)) return null;
    const moved = S.put(st, t); // a stage that moves something gives the tile it ends on
    if (moved) t = moved;
    st.events.push({ type: 'redraw', tile: t, pulse: true });
    return t;
  }
  function tickEvents(st, dt) {
    const ev = st.ev;
    if (ev.queue.length && ev.queue.some(q => q.at <= st.t)) {
      const due = ev.queue.filter(q => q.at <= st.t);
      ev.queue = ev.queue.filter(q => q.at > st.t);
      for (const q of due) FOLLOW[q.fn](st, q.ti);
    }
    if (st.dilemma) {
      const E = EVENTS[st.dilemma.id];
      if (E.open && !E.open(st))
        resolveDilemma(st, E.options.length - 1); // its window has closed of itself: the fire is out
      else if (st.t >= st.dilemma.expires) {
        st.events.push({ type: 'note', kind: 'warn', text: 'No decision made. Things took their own course.' });
        resolveDilemma(st, EVENTS[st.dilemma.id].options.length - 1);
      }
    } else if (ev.active) {
      const E = EVENTS[ev.active.id];
      ev.active.t -= dt;
      if (E.tick) E.tick(st, dt, ev.active);
      if (ev.active.t <= 0) {
        const was = ev.active;
        st.events.push({ type: 'log', text: `${E.name} has passed.` });
        ev.active = null;
        ev.next = EV_GAP.weather[0] + st.rnd() * EV_GAP.weather[1];
        if (E.end) E.end(st, was);
        if (ev.then) ev.next = EV_GAP.then; // what follows from it follows soon
      }
    } else if (ev.pending) {
      ev.pending.t -= dt;
      if (ev.pending.t <= 0) {
        const p = ev.pending;
        ev.pending = null;
        fireWeather(st, p.id, p);
        if (!ev.active) ev.next = EV_GAP.weather[0] + st.rnd() * EV_GAP.weather[1];
      }
    } else {
      ev.next -= dt;
      if (ev.next <= 0) {
        // what one event sets going comes before anything new: a fire after a dry spell, a cyclone after a storm
        const id = ev.then || pickEvent(st);
        ev.then = null;
        if (!startEvent(st, id)) {
          ev.thenAt = undefined;
          ev.next = 10;
          return;
        }
      }
    }
    const a = ev.active;
    st.fx = a ? { [a.id]: true } : {};
    // a storm lifts the sea as it comes over and lets it down as it goes
    st.surge = a && a.id === 'storm' ? SURGE * Math.sin(Math.PI * Math.min(1, Math.max(0, 1 - a.t / EVENTS.storm.dur))) : 0;
  }

  // ---------- the ship ----------
  const compFunded = (st, c) => Object.entries(COMPONENTS[c].cost).every(([r, q]) => (st.ship.comp[c].got[r] || 0) >= q - 1e-6);
  const shipReady = st => !!st.pad && COMP_ORDER.every(c => st.ship.comp[c].done);
  function compState(st, c) {
    const cs = st.ship.comp[c],
      d = COMPONENTS[c];
    if (cs.done) return 'Complete';
    if (!has(st, d.req)) return `Needs ${TECH[d.req].name}`;
    if (!st.pad) return 'Needs a launch pad';
    if (!cs.on) return cs.progress > 0 || Object.keys(cs.got).length ? 'Paused' : 'On hold';
    if (!compFunded(st, c))
      return (
        'Needs ' +
        Object.entries(d.cost)
          .filter(([r, q]) => (cs.got[r] || 0) < q - 1e-6)
          .map(([r, q]) => `${Math.ceil(q - (cs.got[r] || 0))} ${RES[r].name.toLowerCase()}`)
          .join(', ')
      );
    return `Assembling ${Math.floor(cs.progress * 100)}%`;
  }
  function readiness(st) {
    return (
      COMP_ORDER.reduce((t, c) => {
        const k = COMPONENTS[c].cost,
          tot = Object.values(k).reduce((a, b) => a + b, 0);
        const got = Object.entries(k).reduce((a, [r, q]) => a + Math.min(q, st.ship.comp[c].got[r] || 0), 0);
        return t + (0.5 * got) / tot + 0.5 * st.ship.comp[c].progress;
      }, 0) / COMP_ORDER.length
    );
  }
  // Is there anything for the pad crew to do right now? If not, they go and work elsewhere.
  // What the pad crew must leave alone: your keep-back, and whatever the next project in the research queue costs.
  // What something that runs by itself may take of a stock: what is there above the amount set to be kept.
  // People eating and the player's own spending are not held back by it.
  const spare = (st, r) => Math.max(0, st.res[r] - (st.keep[r] || 0));
  const held = (st, r) => {
    const b = queueBlock(st),
      id = b ? b.id : st.queue[0];
    return (st.keep[r] || 0) + (id && r !== 'know' && !techPaid(st, id) ? TECH[id].cost[r] || 0 : 0);
  };
  // Start or pause work on one part of the ship ('seats' for the extra cabin rings).
  function commission(st, c) {
    if (c === 'seats') {
      st.ship.seatsOn = !st.ship.seatsOn;
      return true;
    }
    const cs = st.ship.comp[c];
    if (!cs || cs.done || !has(st, COMPONENTS[c].req) || !st.pad) return false;
    cs.on = !cs.on;
    st.events.push({
      type: 'log',
      text: cs.on
        ? `The crew starts on the ${COMPONENTS[c].name.toLowerCase()}.`
        : `Work on the ${COMPONENTS[c].name.toLowerCase()} is paused.`,
    });
    recompute(st);
    return true;
  }
  function padBusy(st) {
    const spare = r => st.res[r] - held(st, r) > 0.5;
    let allDone = true;
    for (const c of COMP_ORDER) {
      const cs = st.ship.comp[c],
        d = COMPONENTS[c];
      if (cs.done) continue;
      allDone = false;
      if (!has(st, d.req) || !cs.on) continue;
      if (compFunded(st, c)) return true;
      if (Object.entries(d.cost).some(([r, q]) => (cs.got[r] || 0) < q - 1e-6 && spare(r))) return true;
    }
    return allDone && st.ship.seatsOn && st.ship.seats < SHIP.maxSeats && spare('steel');
  }
  function padWork(st, speed, dt, used) {
    let budget = SHIP.haul * speed * dt;
    const ship = st.ship;
    for (const c of COMP_ORDER) {
      const cs = ship.comp[c],
        d = COMPONENTS[c];
      if (cs.done || !has(st, d.req) || !cs.on) continue;
      for (const [r, q] of Object.entries(d.cost)) {
        const need = q - (cs.got[r] || 0);
        if (need <= 1e-9 || budget <= 0) continue;
        const x = Math.min(need, Math.max(0, st.res[r] - held(st, r)), budget);
        if (x > 0) {
          st.res[r] -= x;
          cs.got[r] = (cs.got[r] || 0) + x;
          budget -= x;
          used[r] += x;
        }
      }
      if (compFunded(st, c)) {
        cs.progress = Math.min(1, cs.progress + (dt * speed) / d.time);
        if (cs.progress >= 1) {
          cs.done = true;
          st.events.push({
            type: 'note',
            kind: 'good',
            text: COMP_ORDER.every(k => ship.comp[k].done)
              ? 'The ship is built and fuelled. Launch when you choose.'
              : `${d.name} is complete.`,
          });
        }
      }
    }
    if (budget > 0 && ship.seatsOn && ship.seats < SHIP.maxSeats && COMP_ORDER.every(c => ship.comp[c].done)) {
      const x = Math.min(budget, Math.max(0, st.res.steel - held(st, 'steel')), SHIP.seatCost - ship.ring);
      if (x > 0) {
        st.res.steel -= x;
        ship.ring += x;
        used.steel += x;
      }
      if (ship.ring >= SHIP.seatCost - 1e-9) {
        ship.ring = 0;
        ship.seats = Math.min(SHIP.maxSeats, ship.seats + SHIP.seatStep);
        st.events.push({ type: 'log', text: `A cabin ring is added. ${ship.seats} seats.` });
      }
    }
  }

  // ---------- one step of the world ----------
  // Dev mode can keep every store full: it is topped up after each step, so nothing ever runs down.
  function tick(st, dt) {
    step(st, dt);
    if (st.dev && st.dev.full) devFill(st);
  }
  function step(st, dt) {
    if (st.over || !st.landed) return; // nothing moves until something is built
    st.t += dt;
    noteScore(st);
    const T = st.timers;
    tickEvents(st, dt);
    tickStars(st, dt);
    if (st.buffs.some(b => b.until <= st.t)) st.buffs = activeBuffs(st);

    for (const b of st.bld)
      if (b.storm > 0) {
        b.storm -= dt;
        if (b.storm <= 0) {
          b.storm = 0;
          st.events.push({ type: 'log', text: `The ${DEFS[b.type].name.toLowerCase()} is working again.` });
        }
      }
    for (const t of st.list) {
      if (t.sapling > 0 && !t.flooded) {
        t.sapling -= dt;
        if (t.sapling <= 0) {
          t.sapling = 0;
          t.terrain = 'forest';
          st.events.push({ type: 'grown', tile: t });
        }
      }
      if (t.burn > 0) {
        const before = t.burn;
        t.burn -= dt;
        // a fire runs into untended forest; a controlled burn stays put unless it got away, and then nothing stops it
        if (before > 6 && t.burn <= 6 && (!t.ctl || t.escaped))
          for (const n of nbrs(st, t))
            if (liveForest(n) && n.burn <= 0 && !n.b && (t.escaped || !tended(st, n)) && st.fire < FIRE_CAP && st.rnd() < 0.55) {
              n.burn = 12;
              n.ctl = false;
              n.escaped = false;
              st.fire++;
              st.events.push({ type: 'spread', tile: n });
            }
        if (t.burn <= 0) {
          t.burn = 0;
          if (!t.flooded && t.terrain === 'forest') {
            // it leaves ash, not dead ground: rich for a crop for a while, and it seeds itself if left
            t.terrain = 'meadow';
            t.stand = 0;
            t.ash = ASH.secs;
            t.soil = 1;
            st.warm = Math.min(100, st.warm + (t.ctl ? ASH.ctl : ASH.wild));
            if (!t.ctl) st.stats.burned++;
            st.events.push({ type: 'burned', tile: t, ctl: !!t.ctl });
          }
          t.ctl = false;
          t.escaped = false;
        }
      }
      if (t.ash > 0) {
        t.ash -= dt;
        if (t.ash <= 0) {
          t.ash = 0;
          // spent ash beside living forest takes the seed that falls on it
          if (!t.b && !t.flooded && t.terrain === 'meadow' && nbrs(st, t).some(liveForest)) {
            t.terrain = 'forest';
            t.stand = ASH.seed;
            st.events.push({ type: 'reseeded', tile: t });
          } else st.events.push({ type: 'redraw', tile: t });
        }
      }
    }
    pourResearch(st);
    recompute(st);

    const made = {},
      used = {};
    if (!st.total) st.total = {};
    for (const r of RKEYS) {
      made[r] = 0;
      used[r] = 0;
    }
    // who made and who used each stock this tick, by kind of site ('people' for eating): for the breakdown in the top bar
    const by = { made: {}, used: {} },
      flow = (kind, r, key, x) => {
        if (x > 0) (by[kind][r] || (by[kind][r] = {}))[key] = ((by[kind][r] || {})[key] || 0) + x;
      };
    // people eat first
    const eat = eatRate(st) * st.pop * dt,
      got = Math.min(eat, st.res.food);
    st.res.food -= got;
    used.food += got;
    flow('used', 'food', 'people', got);
    if (eat > 0 && got < eat - 1e-9) st.hunger = Math.min(1, st.hunger + ((1 - got / eat) * dt) / 9);
    else st.hunger = Math.max(0, st.hunger - dt / 6);

    for (const b of workOrder(st)) {
      const d = DEFS[b.type];
      if (b.workers > 0) b.xp = Math.min(1, b.xp + dt / (has(st, 'guilds') ? 60 : 120));
      else if (!b.machines) b.xp = 0;
      b.issue = null;
      if (b.out <= 0) continue;
      if (b.type === 'pub') {
        const P = pubT(pubAt(b)),
          x = Math.min(spare(st, 'food'), P.food * b.out * dt);
        st.res.food -= x;
        used.food += x;
        flow('used', 'food', 'pub', x);
        if (P.fuel) {
          const y = Math.min(spare(st, 'fuel'), P.fuel * b.out * dt);
          st.res.fuel -= y;
          used.fuel += y;
          flow('used', 'fuel', 'pub', y);
        }
        continue;
      }
      if (b.type === 'fusion') {
        const x = Math.min(st.res.helium, FUSION.u * b.level * b.out * dt);
        st.res.helium -= x;
        used.helium += x;
        flow('used', 'helium', b.type, x);
        continue;
      }
      if (b.type === 'reactor') {
        const x = Math.min(st.res.uranium, REACTOR.u * b.level * b.out * dt);
        st.res.uranium -= x;
        used.uranium += x;
        flow('used', 'uranium', b.type, x);
        continue;
      }
      if (FIRE[b.type]) {
        const k = b.out * Math.max(0.1, b.load || 0),
          thrift = nbrs(st, b.tile).some(n => n && n.b && tierOf(n.b, 'fuel') >= 1) ? 0.67 : 1,
          x = Math.min(st.res.fuel, FIRE[b.type].f * b.level * k * thrift * dt);
        st.res.fuel -= x;
        used.fuel += x;
        flow('used', 'fuel', b.type, x);
        continue;
      }
      if (b.type === 'pad') {
        {
          const was = Object.assign({}, used);
          padWork(
            st,
            effect(st, 'pad', b.tile, b.level).val * b.out * outMult(st, 'pad') * (tierOf(b, 'launch') >= 1 ? 1.25 : 1),
            dt,
            used,
          );
          for (const r of RKEYS) flow('used', r, 'pad', used[r] - was[r]);
        }
        continue;
      }
      let frac = b.out;
      const frac0 = frac;
      // a converter works as fast as everything around it lets it, and takes its input at that pace
      const made1 = effect(st, b.type, b.tile, b.level).val * vetBonus(st, b) * outMult(st, b.type),
        plain = (b.type === 'refinery' ? OIL.fuel : TURNS[b.type] || 0) * b.level,
        pace = d.inp && plain > 0 ? made1 / plain : 1;
      for (const [r, q] of Object.entries(d.inp || {})) {
        const need =
          q *
          pace *
          b.level *
          frac *
          (tierOf(b, 'metal') >= 1 ? 0.75 : 1) *
          (b.type === 'cryo' && r === 'helium' && tierOf(b, 'launch') >= 2 ? 0.75 : 1) *
          (b.type === 'factory' && r === 'steel' && has(st, 'treatment') ? 0.75 : 1) *
          dt;
        if (need > spare(st, r)) frac *= need > 0 ? spare(st, r) / need : 1;
      }
      if (frac <= 1e-6) {
        if (d.inp) b.issue = 'noinput';
        continue;
      }
      if (d.inp && frac < frac0 * 0.6) b.issue = 'noinput';
      for (const [r, q] of Object.entries(d.inp || {})) {
        const x = Math.min(
          spare(st, r),
          q *
            pace *
            b.level *
            frac *
            (tierOf(b, 'metal') >= 1 ? 0.75 : 1) *
            (b.type === 'cryo' && r === 'helium' && tierOf(b, 'launch') >= 2 ? 0.75 : 1) *
            (b.type === 'factory' && r === 'steel' && has(st, 'treatment') ? 0.75 : 1) *
            dt,
        );
        st.res[r] -= x;
        used[r] += x;
        flow('used', r, b.type, x);
      }
      const t = b.tile;
      let e = made1 * frac * dt;
      if (DRAINS.includes(b.type)) {
        const had = t.ore > 0.001;
        e = Math.min(e, t.ore);
        t.ore -= e;
        if (had && t.ore <= 0.001) {
          t.ore = 0;
          if (
            t.feat === 'vein' ||
            t.feat === 'uranium' ||
            t.feat === 'coal' ||
            t.feat === 'helium' ||
            t.feat === 'oil' ||
            t.feat === 'nodules'
          )
            t.feat = null;
          st.events.push({ type: 'spent', tile: t, b });
        }
      } else if (b.type === 'farm') {
        const fw = freshTiles(st, t),
          rest = fw.some(n => n.river) ? SOIL.river : fw.length ? SOIL.pond : 0,
          kept = t.terrain === 'hill' || nbrs(st, t).some(n => n && n.b && !n.flooded && n.b.type === 'pasture'); // terraces hold their soil, and a pasture beside the farm manures it
        t.soil = Math.max(0, Math.min(1, t.soil + (rest - (kept ? 0 : SOIL.wear) * frac) * dt));
        t.worked = true;
      } else if (b.type === 'camp' && frac > 0) {
        const spare = nbrs(st, t).some(n => n && n.b && !n.flooded && n.b.type === 'sawmill' && n.b.out > 0) ? THIN.sawmill : 1;
        for (const n of nbrs(st, t))
          if (liveForest(n)) {
            n.worked = true; // it does not grow back while it is being cut
            if (n.stand > THIN.floor) {
              n.stand = Math.max(THIN.floor, n.stand - THIN.rate * spare * frac * dt);
              if (n.stand <= THIN.floor && !b.thinTold) {
                b.thinTold = true; // said once for a camp, the first time its forest is worked as thin as it goes
                st.events.push({ type: 'thinned', tile: t });
              }
            }
          }
      }
      made[d.out] += e;
      flow('made', d.out, b.type, e);
    }
    for (const r of RKEYS) {
      const c = capOf(st, r);
      if (made[r] > 0) {
        const had = st.res[r];
        st.res[r] = Math.max(st.res[r], Math.min(c, st.res[r] + made[r]));
        st.total[r] = (st.total[r] || 0) + st.res[r] - had;
      } // only what reaches the stores counts
      if (r === 'know')
        st.full[r] = !st.research && st.res[r] >= c - 0.01; // the labs stand idle only with nothing in hand and no room to put more by
      else {
        if (st.res[r] >= c - 0.01) st.full[r] = true;
        else if (st.res[r] < c - Math.max(1, c * 0.01)) st.full[r] = false; // crews go back the moment there is room: the stock sits at full, it does not drain to nine-tenths first
      }
      st.rates[r] = { made: made[r] / dt, used: used[r] / dt };
    }
    // smoothed a little, so that the breakdown does not flicker from tick to tick: units a second, by kind of site
    const was = st.flow || { made: {}, used: {} };
    st.flow = { made: {}, used: {} };
    for (const kind of ['made', 'used'])
      for (const r of RKEYS) {
        const keys = new Set(Object.keys(by[kind][r] || {}).concat(Object.keys((was[kind] || {})[r] || {})));
        for (const k of keys) {
          const v = 0.7 * (((was[kind] || {})[r] || {})[k] || 0) + 0.3 * (((by[kind][r] || {})[k] || 0) / dt);
          if (v > 1e-4) (st.flow[kind][r] || (st.flow[kind][r] = {}))[k] = v;
        }
      }

    // people: children come when there is room and plenty; hunger kills slowly
    tickLand(st, dt);
    if (st.queue.length && !st.research) stepQueue(st);
    st.stats.peakPop = Math.max(st.stats.peakPop || 0, Math.floor(st.pop));
    // a working rig is a slick waiting to happen, and more so in a hotter, stormier world
    for (const b of st.bld)
      if (b.type === 'rig' && b.out > 0 && st.rnd() < (dt / 480) * b.level * (1 + st.warm / 40)) {
        slick(st, b.tile, 2.2, 0.45);
        st.events.push({ type: 'spill', tile: b.tile, text: 'The oil rig spills. A slick spreads over the water around it.' });
      }
    tickMood(st, dt);
    lodge(st);
    // Arrivals go to the best home that has room, and come as fast as that home is good to live in.
    const next = homeFor(st);
    T.birth += dt * (0.5 + st.mood) * (next ? HOME.pace[next.band || 'good'] : 1);
    if (T.birth >= (has(st, 'medicine') ? 13 : 20) * (anyTier(st, 'homes', 2) ? 0.67 : 1)) {
      T.birth = 0;
      if (next && st.pop > 0 && st.pop < st.house && st.hunger === 0 && st.mood > 0.3 && st.res.food > 10 + 2 * st.pop) {
        st.pop++;
        next.res = (next.res || 0) + 1;
        st.stats.born++;
        st.events.push({ type: 'born' });
      }
    }
    if (st.hunger > 0.35) {
      T.starve += dt * (0.5 + st.hunger);
      if (T.starve >= 6) {
        T.starve = 0;
        kill(st, 1, 'starved');
      }
    } else T.starve = 0;
    const storm = st.fx.storm || st.bld.some(b => b.storm > 0);
    if (st.pop > st.house * CROWD || (storm && st.pop > st.house)) {
      T.expose += dt;
      if (T.expose >= 8) {
        T.expose = 0;
        kill(st, 1, 'exposed');
      }
    } else T.expose = 0;
    if (st.mood < 0.2 && st.pop > 3) {
      T.leave += dt;
      if (T.leave >= 14) {
        T.leave = 0;
        st.pop--;
        st.stats.left++;
        st.events.push({ type: 'left' });
      }
    } else T.leave = 0;

    // a reactor with no water runs hot; given long enough it melts down
    for (const b of st.bld.filter(b => b.type === 'reactor')) {
      if (freshTiles(st, b.tile).length) b.heat = Math.max(0, (b.heat || 0) - dt);
      else {
        if (!b.heat) st.events.push({ type: 'hot', b });
        b.heat = (b.heat || 0) + dt;
        if (b.heat >= REACTOR.grace) meltdown(st, b);
      }
    }
    // the world
    const w = warming(st);
    st.warm = Math.max(0, Math.min(100, st.warm + w.net * dt));
    st.warmInfo = w;
    st.warmRate = st.warm > 0 || w.net > 0 ? w.net * 60 : 0;
    if (!st.tipped && st.warm >= TIP1) {
      st.tipped = true;
      st.events.push({ type: 'tip', n: 1 });
    }
    if (!st.closed && st.warm >= TIP2) {
      st.closed = true;
      st.events.push({ type: 'tip', n: 2 });
    }
    if (st.closed && st.warm < REOPEN) {
      st.closed = false;
      st.events.push({ type: 'reopen' });
    } // dragged back from the brink
    // An answer comes as the warming crosses its line, and is undone only once the warming is EARLY_BACK under it again, so a
    // world hovering at a line does not have it come and go every few seconds.
    let early = st.early || 0;
    while (early < EARLY.length && st.warm >= EARLY[early].at) early++;
    while (early > 0 && st.warm < EARLY[early - 1].at - EARLY_BACK) early--;
    if (early !== (st.early || 0)) {
      st.events.push({ type: 'early', i: Math.max(early, st.early || 0) - 1, up: early > (st.early || 0) });
      st.early = early;
    }
    let out = st.fishOut || 0;
    while (out < FISH_OUT.length && st.warm >= FISH_OUT[out]) fishOut(st, out++, true);
    while (out > 0 && st.warm < FISH_OUT[out - 1] - EARLY_BACK) fishOut(st, --out, false);
    st.fishOut = out;
    if (!st.collapsed && st.warm >= COLLAPSE) {
      st.collapsed = true;
      st.events.push({ type: 'tip', n: 3 });
    }
    const target = seaTarget(st.warm);
    if (target > st.sea) st.sea = Math.min(target, st.sea + (0.4 / 60) * dt);
    // the sea takes ground it can reach: a wall or a marsh that holds also shelters what lies behind it
    for (let again = true; again;) {
      again = false;
      for (const t of st.list)
        if (!t.flooded && st.sea >= floodLevel(t) && nbrs(st, t).some(isWater)) {
          again = true;
          t.flooded = true;
          t.sapling = 0;
          t.burn = 0;
          t.levee = 0;
          if (t.feat !== 'shoal' && t.feat !== 'oil') t.feat = null;
          const b = t.b;
          st.events.push({ type: 'flood', tile: t, b });
          if (b && b.type === 'reactor') meltdown(st, b);
          else if (b) {
            st.stats.lostBuildings++;
            st.machines -= b.machines;
            removeBuilding(st, b);
          }
        }
    }
    if (st.warm > TIP1) {
      T.parch += dt;
      if (T.parch >= 26) {
        T.parch = 0;
        const c = st.list.filter(
          t => !t.flooded && t.terrain === 'meadow' && !t.sapling && !t.river && !t.b && !nearRiver(st, t) && !nbrs(st, t).some(liveForest),
        );
        if (c.length) {
          const t = c[Math.floor(st.rnd() * c.length)];
          t.terrain = 'barren';
          st.events.push({ type: 'parched', tile: t });
        }
      }
    }
    recompute(st);

    // the colony runs until its people are gone or they leave on the ship
    if (st.pop < 1 && st.arrived !== false && !(st.dev && st.dev.safe)) {
      st.pop = 0;
      st.over = { win: false };
      st.events.push({ type: 'over' });
    }
  }

  const ROLES = [
    { id: 'growers', name: 'Growers', types: ['farm', 'pasture', 'dock', 'boat'] },
    { id: 'builders', name: 'Builders', types: ['well', 'rig', 'dredge', 'camp', 'mine', 'pit', 'quarry', 'bore', 'pad'] },
    { id: 'engineers', name: 'Engineers', types: ['burner', 'kiln', 'smelter', 'arc', 'factory', 'refinery', 'still', 'cryo'] },
    { id: 'scholars', name: 'Scholars', types: ['lab'] },
    { id: 'settlers', name: 'Settlers', types: [] },
  ];
  function roles(st) {
    const out = {};
    for (const r of ROLES) out[r.id] = { n: 0, vets: 0 };
    for (const b of st.bld) {
      const r = ROLES.find(r => r.types.includes(b.type));
      if (r) {
        out[r.id].n += b.workers;
        if (b.xp >= 1) out[r.id].vets += b.workers;
      }
    }
    out.settlers.n = st.idle;
    return out;
  }
  function launch(st, manifest) {
    if (!shipReady(st) || st.over) return false;
    const have = roles(st);
    let saved = 0,
      vets = 0;
    for (const k in manifest) {
      saved += manifest[k];
      vets += Math.min(manifest[k], have[k].vets);
    }
    st.over = { win: true, saved, vets, left: Math.floor(st.pop) - saved, manifest };
    st.events.push({ type: 'over' });
    return true;
  }

  // How a run is remembered: who lived, how fast, who was lost on the way, and what was in the stores at the end.
  // ---------- the score ----------
  // Points for everything the colony has made and put in store, by what it is; for people; and against what it cost the world.
  const SEA0 = 0.5; // where the sea stands before anything is built
  const SCORE = {
    made: WORTH, // a unit made: the same worth a trading ship puts on it
    person: 500,
    saved: 1000,
    death: -1000, // a colonist alive at the end; one more for each aboard the ship; a life lost
    forest: 100, // a stand of forest still standing
    warm: -200,
    sea: -5000,
    foul: -200, // a degree of warming; a level the sea has risen; a tile's worth of pollution
    every: 15,
    keep: 240, // the score is noted every so many seconds for the graph, and thinned when there are more notes than this
  };
  const deaths = st => st.stats.starved + st.stats.exposed + (st.stats.sick || 0) + (st.stats.buried || 0) + (st.stats.drowned || 0);
  function score(st) {
    const o = st.over || {},
      total = st.total || {},
      clock = `${Math.floor(st.t / 60)}:${String(Math.floor(st.t % 60)).padStart(2, '0')}`;
    const made = RKEYS.filter(r => SCORE.made[r] && total[r] > 0.5).map(r => ({
      id: r,
      label: RES[r].name,
      detail: `${Math.round(total[r])} made × ${SCORE.made[r]}`,
      pts: Math.round(total[r] * SCORE.made[r]),
      group: 'made',
    }));
    const alive = Math.floor(st.pop) + (o.win ? o.saved : 0),
      dead = deaths(st),
      forests = st.list.filter(liveForest).length,
      risen = Math.max(0, st.sea - SEA0),
      foul = st.list.reduce((a, t) => a + t.poll, 0);
    const world = [
      { id: 'people', label: 'People', detail: `${alive} alive × ${SCORE.person}`, pts: alive * SCORE.person },
      {
        id: 'saved',
        label: 'Aboard the ship',
        detail: `${o.saved || 0} × ${SCORE.saved}`,
        pts: (o.win ? o.saved : 0) * SCORE.saved,
        skip: !o.win,
      },
      { id: 'deaths', label: 'Lives lost', detail: `${dead} × ${-SCORE.death}`, pts: dead * SCORE.death, skip: !dead },
      { id: 'forest', label: 'Forest standing', detail: `${forests} forest tiles × ${SCORE.forest}`, pts: forests * SCORE.forest },
      {
        id: 'warm',
        label: 'Warming',
        detail: `${Math.round(st.warm)} × ${-SCORE.warm}`,
        pts: Math.round(st.warm) * SCORE.warm,
        skip: st.warm < 0.5,
      },
      {
        id: 'sea',
        label: 'The sea risen',
        detail: `${risen.toFixed(1)} levels × ${-SCORE.sea}`,
        pts: Math.round(risen * SCORE.sea),
        skip: risen < 0.05,
      },
      {
        id: 'foul',
        label: 'Pollution',
        detail: `${foul.toFixed(1)} tiles' worth × ${-SCORE.foul}`,
        pts: Math.round(foul * SCORE.foul),
        skip: foul < 0.05,
      },
    ].filter(p => !p.skip);
    const parts = made.concat(world),
      sum = parts.reduce((a, p) => a + p.pts, 0);
    return { score: sum, made: made.reduce((a, p) => a + p.pts, 0), parts, deaths: dead, people: alive, clock };
  }
  // note the score for the graph, and thin the notes by half when there are too many: the curve keeps its shape
  function noteScore(st, force) {
    if (!st.hist) st.hist = [];
    const last = st.hist[st.hist.length - 1];
    if (!force && last && st.t - last[0] < (st.histEvery || SCORE.every)) return;
    st.hist.push([Math.round(st.t), score(st).score]);
    if (st.hist.length > SCORE.keep) {
      st.hist = st.hist.filter((_, i) => i % 2 === 0 || i === st.hist.length - 1);
      st.histEvery = (st.histEvery || SCORE.every) * 2;
    }
  }

  // ---------- saving ----------
  // notes: what the interface keeps with a save (notices already shown, whether the score was recorded). The rules never read
  // them; they ride along so that one save holds a whole game.
  function serialize(st, notes) {
    const o = {};
    for (const k of Object.keys(st))
      if (!['tiles', 'list', 'bld', 'pad', 'rnd', 'events', 'warmInfo', 'netMemo', 'trial', 'comMemo'].includes(k)) o[k] = st[k];
    o.list = st.list.map(t => ({
      i: t.i,
      q: t.q,
      r: t.r,
      x: t.x,
      z: t.z,
      elev: t.elev,
      terrain: t.terrain,
      feat: t.feat,
      river: t.river,
      flooded: t.flooded,
      sapling: t.sapling,
      burn: t.burn,
      ctl: t.ctl,
      escaped: t.escaped,
      ash: t.ash,
      stand: t.stand,
      soil: t.soil,
      stock: t.stock,
      marsh: t.marsh,
      kelp: t.kelp,
      kelpGrow: t.kelpGrow,
      kelpRoot: t.kelpRoot,
      kelpSeed: t.kelpSeed,
      bleach: t.bleach,
      settle: t.settle,
      rail: t.rail,
      pumped: t.pumped,
      reef: t.reef,
      wreckReef: t.wreckReef,
      platform: t.platform,
      slick: t.slick,
      scar: t.scar,
      heal: t.heal,
      waste: t.waste,
      find: t.find,
      cache: t.cache,
      star: t.star,
      ore: t.ore,
      poll: t.poll,
      down: t.down,
      levee: t.levee,
      spring: t.spring,
      from: t.from,
      ring: t.ring,
      depth: t.depth,
      wither: t.wither,
    }));
    o.bld = st.bld.map(b => {
      const c = {};
      for (const k of Object.keys(b)) if (k !== 'tile') c[k] = b[k];
      c.ti = b.tile.i;
      return c;
    });
    if (notes) o.notes = notes;
    return JSON.stringify(o);
  }
  // The interface's notes from a save. Games saved before they moved out of the rules' state kept them as miles and scored.
  function savedNotes(text) {
    try {
      const o = JSON.parse(text) || {};
      const n = o.notes || { miles: o.miles, scored: o.scored };
      // the journal is the interface's too: its lines, how many were ever written and how many have been read
      const J = Array.isArray(n.journal) ? n.journal.slice(-500) : [];
      return {
        miles: { ...(n.miles || {}) },
        scored: !!n.scored,
        journal: J,
        jrnN: n.jrnN || J.length,
        jrnSeen: n.jrnSeen ?? n.jrnN ?? J.length,
      };
    } catch (e) {
      return { miles: {}, scored: false };
    }
  }
  const MERGED = { tides: 'boats', rewild: 'climate' };
  function deserialize(text) {
    try {
      const o = JSON.parse(text);
      if (!o || o.version !== 13 || !Array.isArray(o.list) || !Array.isArray(o.bld)) return null;
      const st = o;
      for (const k of ['notes', 'miles', 'scored']) delete st[k]; // the interface's: see savedNotes
      st.tiles = new Map();
      st.events = [];
      st.pad = null;
      for (const t of st.list) {
        t.b = null;
        st.tiles.set(key(t.q, t.r), t);
      }
      for (const b of st.bld) {
        b.tile = st.list[b.ti];
        delete b.ti;
        b.tile.b = b;
        if (b.type === 'pad') st.pad = b;
        if ((b.type === 'lab' || b.type === 'pub') && b.cap === (b.type === 'lab' ? 2 : 2) * b.level) b.cap = jobsAt(b.type, b.level);
      } // labs and pubs saved before their crews grew
      // projects that have since been merged into another: what was learned is kept under the new name
      for (const [old, now] of Object.entries(MERGED)) {
        if (st.tech && st.tech[old]) st.tech[now] = true;
        if (st.tech) delete st.tech[old];
      }
      // projects merged since this game was saved: what you knew, you still know
      for (const [old, now] of Object.entries(TECH_MOVED)) {
        if (st.tech[old] && now) st.tech[now] = true;
        delete st.tech[old];
      }
      for (const k of ['bucket', 'paid']) if (st[k]) for (const id of Object.keys(st[k])) if (!TECH[id]) delete st[k][id];
      if (Array.isArray(st.queue)) st.queue = st.queue.filter(k => TECH[k]);
      for (const b of st.bld) if (b.type === 'habitat' && b.level > MAXLVL) b.level = MAXLVL; // what was a fourth level is a tower
      if (st.research && !TECH[st.research.id]) st.research = null;
      if (!st.bucket) st.res.know = Math.min(st.res.know, knowCap(st)); // a pile banked under the old rules: the stash keeps what it can hold
      st.bucket = st.bucket || {};
      st.paid = st.paid || {};
      // a project saved under the old clock was paid for, and holds the same share of its knowledge
      if (st.research && st.research.left !== undefined) {
        const id = st.research.id;
        st.paid[id] = true;
        st.bucket[id] = TECH[id].cost.know * 0.5;
        st.research = { id };
      }
      st.rnd = () => rand(st);
      recompute(st);
      return st;
    } catch (e) {
      return null;
    }
  }

  G.Sim = {
    LINK,
    HAND,
    R,
    SEA,
    MAPS,
    deaths,
    fishHealth,
    seaFoul,
    DIRS,
    RES,
    RKEYS,
    PRIORITIES,
    DEFS,
    BUILD_ORDER,
    FILL_ORDER,
    INDUSTRY,
    MACHINE,
    MAXLVL,
    BRANCHES,
    TECH,
    COMPONENTS,
    COMP_ORDER,
    SHIP,
    EVENTS,
    DECISION_SECS,
    THRESHOLDS,
    CONSUME,
    ROLES,
    slick,
    PLANT_COST,
    TIP1,
    TIP2,
    COLLAPSE,
    ARRIVE,
    RATIONS,
    settle,
    MARSH_GROW,
    grownMarsh,
    sourcesFor,
    EARLY,
    EARLY_BACK,
    SEED,
    REOPEN,
    canSeed,
    seedClouds,
    FIRE,
    FUEL,
    TURNS,
    REACTOR,
    FUSION,
    PUB,
    PUB_TIERS,
    pubT,
    pubsFor,
    tierNames,
    meltdown,
    upstream,
    topLevel,
    crewOf,
    linkedBy,
    hubsNear,
    network,
    feeds,
    CABLE,
    hexDist,
    nearStation,
    stationLinks,
    gridOf,
    gridRoutes,
    cableCost,
    SETTLE,
    FOULS,
    POLLUTE,
    RIVER,
    WATER_REACH,
    CUT_PEAK,
    NEAR,
    LIFT,
    THIN,
    SOIL,
    WATERED,
    SEASIDE,
    CUT,
    waterWithin,
    riverAbove,
    wheelPower,
    TREAT,
    HEAL_TIME,
    REEF_HARDY,
    kelpHealth,
    caughtAt,
    makePond,
    spare,
    techNeeds,
    markSpring,
    workCost,
    fillPlan,
    depthOf,
    DEEP,
    DEPTH_NAME,
    BED_COST,
    firmShore,
    CATALYST,
    OIL,
    NODULES,
    wreckSpot,
    plumeOf,
    WITHER,
    SOIL_SITES,
    withering,
    witherIn,
    siteFor,
    MINE_ORE,
    START_VEINS,
    COAST_RUN,
    islandOf,
    LAGOON,
    CROWD,
    ERAS,
    SOURCES,
    DIGS,
    DRAINS,
    SUB_CAP,
    stationsFor,
    gridSources,
    WOOD,
    WALL,
    LANDWORK,
    canWork,
    work,
    knownFeat,
    groundLevel,
    featTech,
    SEA_OIL,
    seaOil,
    create,
    tick,
    nbrs,
    isWater,
    floodLevel,
    liveForest,
    awash,
    nearRiver,
    freshTiles,
    tainted,
    effect,
    ripple,
    score,
    noteScore,
    SCORE,
    SEA0,
    has,
    resKnown,
    count,
    levels,
    capOf,
    UNLIMITED,
    holeOn,
    needs,
    gain,
    give,
    costText,
    missing,
    afford,
    placeCost,
    upgradeCost,
    devMode,
    devSafe,
    eventsSeen,
    devUnlock,
    devFill,
    devFinish,
    devEvent,
    devOcean,
    OCEAN_STAGES,
    REEF,
    KELP,
    reefState,
    FISH_OUT,
    fishOut,
    moveShoal,
    livingReef,
    sheltered,
    kelpOf,
    openShallow,
    maxLevel,
    canPlace,
    place,
    canUpgrade,
    upgrade,
    refund,
    demolish,
    consumable,
    consume,
    canPlant,
    plant,
    LANES,
    SHIP_TECH,
    techPath,
    queueResearch,
    queueWait,
    queueBlock,
    techState,
    whyNotResearch,
    takeUp,
    techGoods,
    techPaid,
    poured,
    knowCap,
    knowHeld,
    HOME,
    UP_BUILT,
    UP_TECH,
    upExtra,
    ERA_GOODS,
    TECH_MOVED,
    RARE,
    FREE_ERA,
    towered,
    CYCLONE,
    STAR,
    starComing,
    canNudge,
    nudgeStar,
    dropStar,
    starTile,
    SURGE,
    RENOWN,
    FINDS,
    WRECK,
    TRADE,
    FINDS,
    earnRenown,
    canRenown,
    giveRenown,
    renownGain,
    famed,
    canSalvage,
    salvage,
    salvageGives,
    reefIn,
    unearth,
    freeProject,
    grant,
    cyclonePath,
    wreckTile,
    rebuildCost,
    canRebuild,
    rebuild,
    tradeCourse,
    docksOn,
    surgeTiles,
    blighted,
    settlers,
    startEvent,
    siteGain,
    servedBy,
    pubAt,
    unitOf,
    perMin,
    homeComfort,
    homeRoom,
    homeFor,
    lodge,
    ERA_KNOW,
    startResearch,
    canResearchAny,
    machineCost,
    whyNotMachine,
    buyMachine,
    setPriority,
    setKeep,
    warming,
    seaTarget,
    activeBuffs,
    outMult,
    vetBonus,
    recompute,
    optCost,
    optSay,
    optEffects,
    optNote,
    big,
    dilemmaCost,
    whyNotDilemma,
    resolveDilemma,
    burnable,
    burnOff,
    tended,
    ASH,
    dilemmaLeft,
    WORTH,
    MARKUP,
    tradeable,
    tradeRate,
    tradeHold,
    tradeQuote,
    tradeMax,
    trade,
    LEVELUP,
    STORE_NAMES,
    STORE_TECH,
    nameOf,
    tierOfStore,
    TRACK,
    SINK,
    hubWorth,
    isWare,
    USES,
    ADJ,
    HUB,
    CLUSTER_X,
    BASE,
    clearWood,
    eatRate,
    powerNeed,
    jobsAt,
    WALK,
    canScrap,
    scrapPlatform,
    STN,
    stnTier,
    stnRange,
    stationsOver,
    STORE_BY,
    walkReach,
    lineOf,
    liveTrack,
    homesFor,
    commute,
    commutes,
    DECK,
    decked,
    atSea,
    PAIRS,
    LIKES,
    FAMILIES,
    FAM_OF,
    CLUSTER_AT,
    clusterAt,
    commission,
    padBusy,
    compFunded,
    compState,
    shipReady,
    readiness,
    roles,
    launch,
    serialize,
    savedNotes,
    deserialize,
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
