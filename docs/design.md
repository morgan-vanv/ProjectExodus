# Design as it stands

## The idea

An incremental-inspired colony game you can lose. You are outpacing something, and that something is of your own making: the world warms only because of what you build and burn. Slow, careful play is safe and long. Fast, extractive play is quick and dangerous. The score rewards speed.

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
- **Chains:** timber, stone, ore, steel, electronics, crude oil, fuel, helium, propellant, knowledge.
- **Research:** 29 projects in five columns and four lanes (Society, Ecology, Industry, Space). Every prerequisite sits in an earlier column, and goods costs do most of the gating, so few projects have two parents. Asking for any project queues everything it stands on.
- **Terrain:** engineering (sea walls, fill, canals, levelling) or land care (marsh, terraces, replanting).
- **Decisions:** events with costed options that change the map.
- **The ship:** five components hauled to a launch pad. Propellant needs helium from under the peaks.
- **Start:** nothing and nobody. Fell a forest by hand (90 timber from a full stand; 48 if it is cleared by building on it), raise a habitat (50), and four colonists move in with 50 food. The clock, the warming and the sea wait for that first habitat. One forest pays for a habitat and a farm, not for a cluster. There is no lander and no free power: the first lab needs a water wheel beside it.
- **Crew by era:** a level of a site takes 1 or 2 people at the start (farm, camp, lab), 3 for mines and quarries, 6 for a smelter or oil well, 10 for a refinery, bore, rig or electric smelter, 20 for an electronics works or propellant plant, 24 for the launch pad. A machine stands in for a quarter of a site's crew. People eat 0.075 food a second each, and warm the world half as much each as they used to, since there are about twice as many.
- **Mines, coal pits and quarries:** the first level is worked by hand. Each level above it needs 1 power; without it the site works as level 1.
- **Campus:** a power source beside one lab of a campus reaches all its labs. Each lab still draws its power.
- **Marsh** (Replanting, 60 timber): on an open shore tile, or in the shallows beside land, which pushes the shoreline out. It takes hold after two minutes; then docks and boats beside it land half as much again, it holds the sea back half a level, and it cools like half a forest. Nothing can be built on it.
- **Reclaim land** (Earthworks, 80 stone and 40 timber): on a grown marsh. It stops being a marsh at once, settles for five minutes, and becomes open ground. The chain is sea, then marsh, then land.
- **Substations** (after Electronics): a substation joins every power source and every site within its reach into one sub-grid. Its reach is its level in tiles (1, 2, 3) and it can hand on 10, 20 or 30 power. A second substation placed within six tiles of an unpaired one is cabled to it (10 steel a tile) and the two are one sub-grid. Power sources themselves only ever reach the tiles beside them.
- **Track** (Rail, 10 steel and 10 timber a tile): laid from a storehouse or from more track. A site can stand on track, and track can be laid under a site. Storehouses joined by track are one hub: everything touching any of them counts as a neighbour of everything else, and clusters form across the line.
- **The world answers early:** dry spells at 5 (farms lose up to a tenth), thin shoals at 10 (docks lose up to 15%), rough weather at 15 (storms begin), high tides at 20 (king tides begin). Each undoes itself if the warming comes back down.
- **Climate tools:** marsh and forest (slow, early); the carbon capture plant (10 crew and 6 power a level, cools like twelve forests a level, mostly undone by steam power beside it); the sea pump (holds its tile and its neighbours dry against a sea one level higher while it runs); cloud seeding (60 propellant holds the warming still for five minutes, then fifteen minutes before it can be used again).
- **No return can be undone:** bring the warming back under 55 and the world reopens. Only capture is strong enough.
- **Buildings sustain, the hand takes:** no site has a careful or hard setting. A building takes only what grows back. For more, take it yourself with a click, once, for good: fell a stand (90 timber from a full one), take a herd (150 food, and the pasture with it), fish out a shoal (180 food), strip a vein (500 ore), or burn a farm's stubble (up to 120 food a level, and the ground is left parched).
- **The power ladder:** clean: water wheel (2 a level), tidal mill (3 at the coast, 1 if the coast has moved away; stands in the water and is never drowned), dam (10, twice that with Hydroelectrics; drowns the river tile upstream into a pond; not stopped by dry spells), wind turbine, reactor (60, on uranium, no smoke). Dirty: steam engine (8), oil-fired plant (20, the fastest warming in the game).
- **Uranium** lies under one peak on every island, found by Fission and dug by the uranium mine.
- **The reactor** must have fresh water beside it. Without water it runs hot and melts down after 45 seconds; if the sea reaches it, it melts down at once. A meltdown poisons its tile and every tile beside it for good. The hot-core decision asks for steel and electronics, or the same happens.
- **The reef:** sunk in open sea for steel, it becomes a shoal that warm seas cannot kill.
- **Six eras:** Horizon comes after Departure, for the colony that stays.
- **The greenhouse** (4 crew, 2 power a level) makes steady food on any open ground. Soil, dry spells and warming do not touch it.
- **Society's late projects:** Schooling (a working site beside a lab makes a tenth more), Apartments (a fourth level for habitats), Shift work (every site runs in full on three-quarters of its crew, for a little mood).
- **Industry's late projects:** Recycling (taking a site down returns all it cost; the electronics works uses a quarter less steel), Rail (track joins storehouses into one hub).
- **Costs** follow the era: 25 to 60 timber for the first sites, 80 to 120 for early industry, 120 to 300 steel and electronics late. Each level costs double the last; each further site of a kind costs a tenth more.
- **Bonuses multiply.** A producing site's yield is its base × neighbours × storehouse × cluster. Neighbours: every good neighbour adds 25%, 33% or 50% for each of its levels, summed. Storehouse: a storehouse touching the site multiplies it by ×1.25, ×1.5 or ×1.75 by the storehouse's level, and links everything around it at full strength. Cluster: ×1.5 at three of a family, ×2 at five, with the family's gifts. The inspector shows the sum.
- **The research tree** has 49 projects in six eras and four loose lanes. Rules it keeps: a prerequisite is always from one or two eras back; a project never costs a good its own chain has not unlocked; knowledge costs 20, 50, 100, 180, 300, 450 by era and research takes 8 to 32 seconds by era. Cards are drawn after Civilization: a round badge, the name, what it unlocks, and the whole card filled by state (known gold, ready pale, cannot pay yet dull, in progress blue, locked dark).
- **Society's line:** Carpentry and Rationing; Boatbuilding and Schooling (crews learn faster, labs teach their neighbours); Construction, Medicine, Commons (idle people lift the mood); Greenhouses, Sanitation (habitats ignore foul ground and industry next door), Guilds (a seasoned crew's bonus doubles); Urbanism (a fourth habitat level); Arcologies (each person warms half as much and eats a fifth less).
- **Ecology's late line:** Climate science (a ten-minute forecast on the gauge; the way to capture and seeding), Kelp forests (a sink planted on open sea that lifts boats beside it), Reef building, Recycling; then Carbon capture and Cloud seeding at Horizon.
- **What things are made of:** timber for anything of the first era (homes, farms, camps, labs, wheels, mines). Timber and ore for the first engines and smelters. Stone and steel for heavy works from the Steel era on (wells, refineries, dams, the electronics works, the pad). Steel and electronics for anything electrical. No site past the Steel era takes timber, except the biofuel still. A site may cost a good its own research line unlocks, or one that any project of an earlier era unlocks.
- **The sawmill** (Sawmills, Fuel and iron, 80 timber, 3 crew) is how timber is made in quantity. It makes none itself. While it has a crew, every foresters camp, plantation or grove it touches makes +100% timber for each level of the sawmill, and a kiln it touches +25% fuel. A storehouse carries that to the sites around the storehouse at full strength, and a cluster to its far members at half. With no crew it lifts nothing. Its card counts everything it reaches, however it reaches it. It counts in the Fuel and timber family.
- **Timber without the forest:** the tree plantation (Forestry; beside a foresters camp or a sawmill) makes 4 timber a minute a level and cools like half a stand of forest a level. The engineered grove (Biotechnology) makes three times that and cools nearly twice as much as old forest. A sawmill lifts both.
- **Fusion** (Horizon, after Fission and Cryogenics): 150 power a level on a trickle of helium. No water, no smoke, no meltdown. It burns the helium the ship flies on.
- **A worked-out site** is reported once, by name; it glows and an alert points to it until it is taken down.
- **The pub** (Commons, 80 timber, 2 crew): while it has food to serve, every site with a crew beside it makes 25% more for each level of the pub, and each habitat beside an open pub lifts the mood (up to five). It eats 5 food a minute a level, and does nothing with none.
- **The research tree scrolls sideways only.** Each era takes as many columns as it needs to fit the window's height, projects run in lane order down each column, and short columns are centred so rows stagger. Lanes are shown by the colour of a card's badge and a key above the tree.
- **Slow alone, strong together:** a producing site on its own makes four-fifths of its plain figure. A storehouse beside it multiplies by ×1.35, ×1.7, ×2.05 by level; a cluster by ×1.25 at three and ×2 at five. A lone level 1 site is weak; a levelled site in a full cluster by a level 3 storehouse is about as strong as before. People eat 0.1 food a second each. A lab draws 1, 4, then 9 power by level, so research is where spare power goes. The first sites cost 30 to 80 timber.
- **Rock:** a quarry or mine makes 20% more for every hill or peak tile around it that nothing else is digging. Another quarry, mine, coal pit, bore or uranium mine on that tile takes the rock away; a storehouse, track or anything else does not. Diggings want to be spread out and joined by storehouses and track, which is the opposite of everything else.
- **Chains** are the game's second shape, after clusters. A chain is a line of production with each step on a tile touching the one before: mine, smelter (or electric smelter), electronics works; foresters camp (or plantation or grove), sawmill, kiln; oil well (or sea rig), refinery, oil-fired plant; deep bore, propellant plant, launch pad; uranium mine, reactor. Every site in a chain makes +50% for each other step it is joined to. The steps need only touch the next one along, so a row counts as well as a triangle. A storehouse does not stand in for a step, and a sawmill with no crew breaks the chain. The chain bonus is added on top of the ordinary neighbour bonuses between those sites.
- **Storehouse, warehouse, logistics hub.** The storehouse's three levels are three different things, each with its own research and model.
  - **Storehouse** (start): storage; ×1.35 for producers touching it; links the sites around it as neighbours.
  - **Warehouse** (Rail): takes 1 power; ×1.7. Warehouses joined by track are one hub, and the line is worth 5% for every tile of track, up to 50%, to everything on it. With no power it works as a storehouse and track does nothing for it.
  - **Logistics hub** (Logistics, Horizon): reaches two tiles, not one. It swallows all the spare power it can get, after everything else has drawn, and lifts everything in its reach by a further +100% for every 60 power swallowed, on top of ×2.05.
- **Endings:** the colony runs until everyone is dead or the ship launches. There is no stewardship ending. A running score for long, balanced play is an open question.
- **Score (ship only, for now):** (people × 10 + veterans × 5 + stores, up to 300 − deaths × 15) × a speed multiplier against a 45-minute par. A loss scores 0 and still shows the breakdown.
- **By hand:** a forest stand can be felled from its tile for 60% of its timber, and a herd or shoal taken all at once. Camps, pastures and docks get more.
- **Levels:** a site at level 1, 2, 3 does 1, 2, 3 times the work with 1, 2, 3 crews. Good neighbour bonuses count for half as much again as their base worth, and named clusters give +50%.
- **Ship parts are commissioned by hand.** Nothing is hauled for a part until you start it, and the crew leaves alone whatever the next queued research project costs.
- **Boats sit on shoals.** Any site can stand on a buried deposit; the deposit waits underneath.
- **Neighbours are data.** `PAIRS` in `src/sim.js` lists who likes whom; most links run both ways. The Clusters guide is drawn from it.
- **Clusters:** three or more touching sites of one family (Fields, Homes, Learning, Metal, Fuel and timber, Power, Sea) make a cluster; touching through a storehouse counts. Members count each other as neighbours at half strength when they do not touch. Each family has a gift at three and another at five, and none of them is a plain rate bonus.
- **Events** scale with the colony. Each is a trade, a windfall (all upside, choose one) or a blow (all downside, choose what it costs). The last option is always open and is what happens if you wait.

## Interface

- **The pacing gauge** (top left) is the clock of the game. A notched warming bar with gaps at the three thresholds, the stage in large type with its trend, and one headline: the next threshold and when it lands at this rate. Under it, what is heating the world as chips (click one to light those sites), then the sea in half levels with the lowest sites marked on it and when the first is taken. The panel border heats with the stage.
- **The ship** has its own tracker under the gauge, and only once Rocketry is known.
- **Controls** (top right): time as one segment (pause, 1×, 2×, 4×), the two panels (Colony, Clusters), and a menu for the rare things (sound, interface size, how to play, new colony).
- **Scale**: every panel is drawn at a size that follows the window, so a 4K screen gets panels about twice as large as a laptop and a little more island. The menu holds four sizes on top of that.
- **The build tray** (bottom) is grouped by need: Food, Town, Materials, Power, Fuel, Industry, Ship, Land. A group appears once something in it is open. Each group has a letter key; the same letter again steps through what is in it. Hovering or holding a tool shows one card: what it is, what it costs, its crew and power, who it likes beside it, and the cluster its family forms.
- **Guidance** is one line at the foot of the alerts column, not a caption over the tray.
- **The colony drawer** (C) shows work as rows of job pips with a four-level priority, and stores as stock bars with a per-minute arrow and a mark for what is kept back. Exact figures are on hover.
- **Alerts** are chips. Clicking one goes to what it is about: the site, the drawer, research, or the right group in the tray.
- **The chronicle** shows its last two lines; the rest opens on request, with times.
- **The inspector** is a card beside the tile it describes, not a panel in the corner.

## Performance

- **Welding.** Everything on a tile that never moves (trees, rocks, flat detail) is welded into one mesh, with colour carried on the mesh. The same is done for the still parts of each building, its level pips and its extras. Moving parts (wheels, smoke, flames, the rocket) stay separate.
- **Shadows** are redrawn ten times a second, and at once when something is built or reshaped, not on every frame.
- **Tool highlights** (which tiles a tool may go on) are worked out four times a second, not for every tile on every frame.
- **Graphics setting** in the menu. Low: about 1.3 million pixels and no shadows. Balanced (the default): sharp up to 2560×1440, drawn at that and scaled up beyond it, with shadows. High: full resolution and the soft blurred edges at the top and bottom of the screen.
- **Measuring.** `node tools/shot.mjs perf.mjs` reports draw calls and where script time goes for a 90-site colony. Still one mesh a tile (271): the next thing to weld if more is needed.


## Placement overlay

With a building selected, every tile it could stand on shows what the site would make there and, under the number, why:

- `×1.35` a storehouse (or warehouse, or hub) would multiply it
- `◆×1.25` it would join or complete a cluster
- `●●` / `●●●` the length of the chain it would be part of (gold when the chain is whole)
- `▲2` neighbours whose output it would raise, `▼1` neighbours it would hurt

Tiles are ranked by what the whole colony gains (the site's own yield plus the change to its neighbours), not by raw yield alone. The best glow amber. Hovering still gives the full breakdown. The computation is cached and redone when sites, levels, research or the sea change.

Card wording is tied to the rules by tests in `tools/smoke.js` ("words: ..."): if a constant changes and a card does not, the test fails.

## Lab crews and the pub (food sink)

- A lab needs 4, then 8, then 16 people (`jobsBy`). Knowledge is flat per person: 0.1/s for four, 0.2 for eight, 0.4 for sixteen. A half-staffed lab makes half. This is true of every crewed site: output is the share of the crew present.
- The pub takes a crew of 4 and eats 30 food a minute a level (five people's worth). In return every crew beside it makes +50% per pub level, and habitats beside it gain 5 mood each, up to 25. With no food it does nothing.

## Offshore platforms

The Offshore platforms project (was Offshore drilling) unlocks a land work: a deck on legs on any open water tile, for 120 steel and 40 stone. Three sites can stand on one:

- an **oil rig**, only where there is oil below (the rig now costs 100 steel, 60 electronics; it cannot be built without a platform)
- a **wind turbine**, which gets the best wind there is (+3, the same as the highest hill)
- a **substation**, which is how offshore power comes ashore

The sea cannot drown what stands on a platform. Taking a site down leaves the platform.

## Level limits

Water wheels, tidal mills and charcoal kilns cannot be raised a level (`top: 1`). A wheel or mill is worth what its tile is worth; for more, find another tile.

## Pub tiers

The pub follows the storehouse pattern: three named tiers, each behind research.

| Tier | Needs | Reach | Crews in reach | Eats a minute | Also |
|---|---|---|---|---|---|
| Pub | Commons | touching | +50% | 30 food | |
| Tavern | Urbanism | touching | +100% | 60 food | 1 power |
| Festival hall | Arcologies (and Construction, as any level 3) | 2 tiles | +100% | 120 food, 6 fuel | 1 power |

- A site takes the bonus of only its best pub. Pubs do not stack.
- Homes in reach are happier: 5 mood each, up to 25.
- With no food (or, for the hall, no fuel, or no power for the upper two) it is shut and gives nothing.
- Crew is 4 a level.

## Substation networks

Substations are no longer pairs. Every substation within a cable's reach (six tiles) of another is joined to it, and the whole web is one grid: a source in reach of any of them can power a site in reach of any other.

- A new substation pays for the cable to the nearest one only (10 steel a tile). Its other links are free.
- Power is counted against every substation it crosses. No more crosses than the weakest on the way has left (10, 20 or 30 by level), so a long line is only as strong as its thinnest point.
- Take one down, or lose it to a storm, and the grid splits there.
