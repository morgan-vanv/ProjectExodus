# Design as it stands

## The idea

An incremental-inspired colony game you can lose. You are outpacing something, and that something is of your own making: the world warms only because of what you build and burn. There is no escape and no win: the run ends when the colony is gone, and the score is how big it grew, how far up its lines it built, and how long it lasted. Slow, careful play lasts longer; fast, extractive play climbs faster and drowns sooner.

## Pillars

- Decay is shown on the island, not in a number. The sea rises tile by tile.
- Elegant and opt-in. The opening is five people and three resources. Depth arrives through research.
- Adjacency is the core mechanic. Neighbour bonuses stack without limit, and power reaches only the tiles beside its source. A storehouse is a hub: everything touching it counts as a neighbour of everything else touching it, at half, three-quarter, then full strength by level. Only bonuses travel through it; power, smoke and crowding do not.
- Clean alternatives exist for every dirty one, and cost more or come later.
- No population control. Births follow housing and food.
- Losing the island ends the run. A stable, content colony of 80 is a hard but valid ending.

## Systems

- **Maps:** four height fields on the same hex grid: Lone island, Archipelago, Crescent, The Spine. Each has a river, ponds, forests, herds, and deposits that research reveals.
- **The sea:** three rings of open water with shoals and oil fields. Boats work it and cannot be drowned. Fish thin as the world warms and where the water is fouled. Rigs give the most oil and spill.
- **Warming:** people and industry warm the world, forests and marsh cool it, and past three thresholds it feeds itself.
- **Chains:** timber, stone, ore, steel, electronics, crude oil, fuel, helium, uranium, knowledge.
- **Research:** 35 projects in six columns and four lanes (Society, Ecology, Industry, Power). Every prerequisite sits in an earlier column, and goods costs do most of the gating, so few projects have two parents. Asking for any project queues everything it stands on.
- **Terrain:** engineering (sea walls, fill, canals, levelling) or land care (marsh, terraces, replanting).
- **Decisions:** events with costed options that change the map.
- **Lineages:** every first site roots a line of bigger ones. A refit (`from` in `DEFS`) is built on top of the site it grows out of and keeps its level, crew and veterans. Some new sites must stand beside one from their line (`beside`). Lines so far:
  - Timber: lumber camp → sawmill (works two tiles) → timber mill (powered). Tree plantation (beside a camp or mill) → engineered grove; both grow timber and cool the world.
  - Power: steam engine → coal plant → nuclear plant (uranium, meltdown risk) → fusion reactor (helium). Water wheel → hydro dam. Wind turbine → wind farm. Tidal generator, on drowned tiles against the shore.
  - Big plants carry power further: two tiles for coal, nuclear, dams, wind farms and tidal, three for fusion.
- **Start:** nothing and nobody. Fell a forest by hand (72 timber from a full stand), raise a habitat (15), and four colonists move in with 50 food. The clock, the warming and the sea wait for that first habitat. There is no lander and no free power: the first lab needs a water wheel beside it.
- **Endings:** the colony runs until everyone is gone. There is no ship and no win.
- **Score:** most people at once × 10, + 50 for each tier past the first of every advanced site built, + 5 a research project, + a point per hundred goods made, + 5 a minute on the island, − 15 a life lost.
- **By hand:** a forest stand can be felled from its tile for 60% of its timber, and a herd or shoal taken all at once. Camps, pastures and docks get more.
- **Levels:** a site at level 1, 2, 3 does 1, 2, 3 times the work with 1, 2, 3 crews. Good neighbour bonuses count for half as much again as their base worth, and named clusters give +50%.
- **Boats sit on shoals.** Any site can stand on a buried deposit; the deposit waits underneath.
- **Neighbours are data.** `PAIRS` in `src/sim.js` lists who likes whom; most links run both ways. The Clusters guide is drawn from it.
- **Clusters:** three or more touching sites of one family (Fields, Homes, Learning, Metal, Fuel and timber, Power, Sea) make a cluster; touching through a storehouse counts. Members count each other as neighbours at half strength when they do not touch. Each family has a gift at three and another at five, and none of them is a plain rate bonus.
- **Events** scale with the colony. Each is a trade, a windfall (all upside, choose one) or a blow (all downside, choose what it costs). The last option is always open and is what happens if you wait.

## Interface

- **The pacing gauge** (top left) is the clock of the game. A notched warming bar with gaps at the three thresholds, the stage in large type with its trend, and one headline: the next threshold and when it lands at this rate. Under it, what is heating the world as chips (click one to light those sites), then the sea in half levels with the lowest sites marked on it and when the first is taken. The panel border heats with the stage.
- **Controls** (top right): time as one segment (pause, 1×, 2×, 4×), the two panels (Colony, Clusters), and a menu for the rare things (sound, interface size, how to play, new colony).
- **Scale**: every panel is drawn at a size that follows the window, so a 4K screen gets panels about twice as large as a laptop and a little more island. The menu holds four sizes on top of that.
- **The build tray** (bottom) is grouped by need: Food, Homes, Materials, Power, Fuel, Industry, Land. A group appears once something in it is open. Each group has a letter key; the same letter again steps through what is in it. Hovering or holding a tool shows one card: what it is, what it costs, its crew and power, who it likes beside it, and the cluster its family forms.
- **Guidance** is one line at the foot of the alerts column, not a caption over the tray.
- **The colony drawer** (C) shows work as rows of job pips with a four-level priority, and stores as stock bars with a per-minute arrow and a mark for what is kept back. Exact figures are on hover.
- **Alerts** are chips. Clicking one goes to what it is about: the site, the drawer, research, or the right group in the tray.
- **The chronicle** shows its last two lines; the rest opens on request, with times.
- **The inspector** is a card beside the tile it describes, not a panel in the corner.
