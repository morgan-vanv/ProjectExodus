# Tidefall: the design as it stands

This describes the game as it is on `main`. It is rewritten when rules change, not appended to: a new rule goes in the section it belongs to, and the line it replaces goes. Figures here are checked against the code by tests where they also appear on cards.

## The idea

An incremental-inspired colony game on a hex island. You start with nothing, and the only threat is of your own making: the world warms because of what you build and burn, the sea rises tile by tile, and the island answers. The colony runs until everyone is dead or you launch the ship. The ship is the way out, not the goal.

## Pillars

- **Decay is shown on the island**, not in a number.
- **Elegant, with opt-in complexity.** The opening is a forest, a habitat and a farm. Depth arrives through research. It must not become a spreadsheet.
- **Adjacency is the core mechanic.** What a site makes depends on what it touches. Power reaches only the tiles beside its source.
- **Slow alone, strong together.** A lone level 1 site is weak. Neighbours, storehouses, clusters and chains multiply each other.
- **Shapes, not only blobs.** Clusters reward packing; chains reward lines; diggings want to be spread out.
- **Buildings sustain, the hand takes.** A building takes only what grows back. For a lot at once you take it yourself, once, for good.
- **Clean alternatives exist for every dirty one**, and cost more or come later.

## The start

**Each map is a shape and a larder.** What the ground and the sea hold is written once on the map (`MAPS[k].land`): a pair is a range, and each new island draws its own number from it, so two games on one map differ. The Lone island is the fair start and has the long river (9 to 12 tiles). The Archipelago has the most fish (17 shoals) and oil under the sea, few hills and herds, and one vein at home with the next across the water. The Crescent has a lagoon full of shoals with old marsh on its shore, little meadow and few herds. The Spine has the most veins, coal and herds (5 or 6) and the fewest fish: its food walks. The map card says what is plentiful and what is scarce. A rule test builds ten islands of each and fails if a start lacks veins in reach, ground to farm, a herd or shoal nearby, oil on land, helium, uranium, or a river to the sea. A river is a search for a course of the length the map is owed, never uphill.

- Nothing and nobody. Fell a forest by hand: 90 timber from a full one. Building on a forest fells it for the same 90, and that timber goes toward the building's cost.
- Anything may be built first. The clock, the warming and the sea start with the first thing built.
- The first habitat (50 timber) brings four colonists and 50 food. The colony cannot be lost before they arrive.
- No free power: the first lab needs a water wheel beside it.
- Each person eats 0.1 food a second (a fifth less with Arcologies). Births follow housing and food.

## What a site makes

Yield = base × neighbours × storehouse × cluster × 0.8 × the share of its crew that is at work. The tile tip shows the sum while placing: alone × beside it × store × cluster.

- **Neighbours.** Each good neighbour adds 25%, 33%, 50% or 100% for each of its levels, summed. `PAIRS` in `src/sim.js` lists who likes whom, and the Clusters guide is drawn from it.
- **Living near work** counts as one more good neighbour. See The commute.
- **Chains.** A line of production, each step touching the one before, gives every site in it +50% for each other step, on top of neighbour bonuses: mine, smelter (or arc furnace), electronics works; camp (or plantation or grove), sawmill, kiln; well (or rig), refinery, oil-fired plant; deep bore, propellant plant, launch pad; uranium mine, reactor. An idle sawmill breaks its chain.
- **Storehouse.** A producer touching one is multiplied, and everything touching it counts as a neighbour of everything else touching it.
- **Clusters.** Three touching sites of one family (Fields, Homes, Learning, Metal, Fuel and timber, Power, Restoration, Launch, Sea) make ×1.25; five make ×2. Each family also has a gift at three and at five. Touching through a storehouse counts. Sites that stand on the water (boats, tidal mills, anything on a platform) belong to clusters like any other. The greenhouse is in Fields and the oil rig in Fuel and timber. The pub and the station are in Homes, so a Village can be a mixed district. The uranium mine and the deep drill are in Metal. The treatment works, carbon capture and sea pump are Restoration: their treatment and capture do a quarter more at three, half as much again at five. The deep bore, propellant plant and launch pad are Launch: at three, ship parts are built a quarter faster; at five, its propellant plants use a quarter less helium. Storehouses and substations have no family.
- **Levels.** Most sites have three; a level does 1, 2, 3 times the work with as many crews, and costs double the last. Each further site of a kind costs a tenth more. Level 3 needs Construction.
- **Crew.** A part-staffed site makes its share. Seasoned crews make more.

### Sites that break the level pattern

- **Storehouse → Warehouse → Logistics hub.** With nothing built every stock holds 150. Storehouse: +150 storage, ×1.35. A working warehouse holds +400 and a logistics hub +1,000 in its place. Warehouse (Rail): 1 power, ×1.7, and warehouses joined by track work as one, the line worth 5% a tile up to 50%. Logistics hub (Logistics): reach of two tiles, swallows all spare power, and adds +100% for every 60 power on top of ×2.05. Unpowered, the upper two work as a storehouse.
- **Pub → Tavern → Festival hall.** Pub (Commons): crews it serves +75%, 30 food a minute. Tavern (Urbanism): +125%, 60 food, 1 power. Festival hall (Arcologies): reach of two tiles, +200%, 120 food and 6 fuel. A site takes only its best one. Homes in reach are happier. This is the main food sink. A storehouse it touches carries it to everything that storehouse links, and a station to everything in its range, so its lift is multiplied by the hub like any other neighbour's. Each habitat it serves is +0.1 mood, to +0.4.
- **Lab.** Crews of 4, 8, 16 and power of 1, 4, 9 by level; knowledge is flat per person.
- **Substation.** Reach is its level in tiles; it carries 10, 20 or 30 power. See Power.
- **Level 1 only:** charcoal kiln, water wheel, tidal mill.

### Other rules of placement

**A mine goes on a deposit and nowhere else.** On an ore vein it digs ore and never runs out; on a coal seam the same tool lays a coal mine (`siteFor`), which digs fuel until the seam is gone. Plain hill gives ore only to the deep drill, late. Every start has at least two veins within six tiles (`START_VEINS`), and prospector events can open more. A mine that stood on plain hill before this rule keeps working and cannot grow.

- **Rock.** A mine or quarry makes 20% more for every hill or peak tile around it that no other digging is working.
- **Mines, coal mines and quarries** are dug by hand at level 1; each level above needs power.
- **Ore does not run out.** A mine works its deposit for as long as it stands. Stripping a vein by hand takes 500 ore at once and the deposit with it. Coal, uranium, helium and oil do run out. Parked: returns that fall with time or with polluting, if endless ore proves too easy.
- **Catalysts** make nothing themselves and lift what they touch, for each of their levels (`CATALYST`). The **sawmill**: camps, plantations and groves +100%, a kiln +25%. The **crane** (Construction): mines, quarries, uranium mines and deep drills +100%, a smelter +25%. The **mill** (Crop rotation): farms and pastures +50%, a biofuel still +25%. They need a crew and no power. An idle one lifts nothing.
- **Fuel** (`FUEL`, `FIRE`, `OIL`) comes four ways, each with its own price.
  - **Charcoal:** 30 timber for 12 fuel a minute. Cheap and early; the kiln stays at level 1 and it is the forest that pays.
  - **Coal:** 20 a minute a level with nothing to feed it, lifted by a crane, filthy, and gone when the seam is (three seams of 900 on every map).
  - **Biofuel:** 40 food for 16 fuel a minute a level. Clean, anywhere, and the main use for food beyond feeding people and pubs.
  - **Oil:** 60 crude for 150 fuel a minute a level. Late, enormous, and it pollutes and spills.
  - **A converter's input follows its output** (`TURNS`). Whatever multiplies what a kiln, still, refinery, smelter, arc furnace, electronics works or propellant plant makes multiplies what it takes by as much, so a well-placed kiln burns more forest and a well-placed smelter eats more ore and fuel. Nothing is made from nothing.
  - **What burns it:** a steam engine 6 a minute a level at full load, a smelter 9, an oil-fired plant 24, a propellant plant 18.
- **Track** can be laid under a site, and a site can stand on track.
- **Offshore platform** (120 steel, 40 stone): a deck on open water for an oil rig (only over oil), a wind turbine (the best wind there is) or a substation. The sea cannot drown what stands on it. An empty platform can be taken down for half its cost.
- **Deep drill** (Deep drilling, Horizon): a quarter more ore than a mine from under any hill, stripped or not, for a crew of twelve and twenty power a level.

## Stores

**Storage is a gate as well as a buffer.** Everyday sites, the launch pad and every part of the ship cost no more of any one good than a colony with one storehouse can hold (300). Landmarks (`landmark: true`) cost more than that: the midgame ones (electronics works, refinery, dam, oil-fired plant, treatment works) need a second storehouse or a warehouse, the late ones (reactor, uranium mine, fusion, deep drill, carbon capture) need warehouses or a hub. Their levels grow by ×1.5, not ×2. When a cost is more than the stores could hold, the game says "Need room for 400 steel: build more storage", not that you are short. At the far end, the **miniature black hole** (the project Singularity containment, which needs every other project) takes the limit off every stock while it has its 100 power, so the score can climb without end. One per colony, one level.

- With nothing built every stock holds 150; storehouses and their upper tiers add to it (above).
- **Keep** (Colony drawer) sets an amount of a stock that nothing running by itself will take: converters, pubs and the ship's parts leave it alone. People still eat, burners and reactors still burn, and the player's own spending is not held back.
- **A full store holds at full.** Crews stand down only while there is no room and go back the moment there is. The first time a store fills, the game says what that means; after that it is shown on the site, not announced.

## The commute

`WALK` in `src/sim.js` holds the numbers.

- **Living near work is a bonus, not a need.** A site with its whole crew housed within reach gains 50% (`WALK.bonus`), pro rata for a part of it, added to its neighbour sum. A site with no homes in reach loses nothing.
- Rooms are counted, not handed out: the same home counts for every site in its reach.
- **On foot:** one tile at the start, two with Commons, three with Guilds.
- **By rail:** two distances, and they are different things. People board at a station they can walk to (the same walking reach as above). They get off at any stop on the same track and work within that stop's range: a station's range is its level in tiles (1, 2, 3), and a working warehouse serves the sites it already reaches. A line is up to ten tiles of track.
- **High-speed rail** (Departure) removes the length limit and unlocks the terminus. **Commuter drones** (Horizon) make every home count for every site: the workforce's answer to the wireless
- Power sources, sites on the water and homes themselves do not commute.
- **Halt → Station → Terminus.** The station is to a town what the storehouse is to production. Habitats in its range hold ×1.25, ×1.5, ×2 their own rooms (the multiplier is on a habitat's plain rooms only), count as beside each other, and share any pub in range. Range 1, 2, 3 tiles; power none, 1, 2; without power it works as a halt. The terminus needs High-speed rail. A storehouse also joins homes, at half strength, and gives them nothing else: it suits an outpost, the station a village and up.
- The pull is toward homes beside work; the push is polluted ground, which costs homes rooms and mood and now spreads. Homes want to be close, upwind and upstream.
- **Working track is lit.** Track that joins two stations into a line, or two working warehouses, glows, and a light runs along it. When a line first opens the light runs its length, the ends ring, the line says what it has joined, and each site now reached by rail shows what it gets done.
- The placement overlay marks part-housed tiles with `⌂60%`.
- **The build preview answers "where, and why" at a glance.** The three best places for the tool in hand wear a star (`BEST_PLACES`); the rank counts what the site makes with every multiplier and what it does for the sites around it. With a habitat in hand a tile says how many workplaces its people could reach ("staffs 2"). Pointing at a tile tints the ground the site would polluted, in three strengths, from the same plume the rules use (`plumeOf`), and the card under the sum says four things in plain lines: the crew that can live within reach and what that is worth, each neighbour it lifts or hurts, how many tiles it pollutes and whether homes, food or water are under it, and why the place is one of the best (`tipContext`). The tile's number stays the site's own figure: goods differ, so a neighbour's ore is not added to a smelter's steel.

## Power

- A source powers only the sites touching it.
- **Substations** join every source and site within their reach into a sub-grid. Every substation within six tiles of another is cabled to it and the whole web is one grid. A new one pays for the cable to the nearest only (10 steel a tile). Power is counted against every substation it crosses, so no more crosses than the weakest on the way can carry.
- **Clean:** water wheel (2 near the head of the river, up to 4 further down; river only), tidal mill (3 at the coast), dam (10); Hydroelectrics doubles all three, wind turbine (2 to 5 by height, more together), reactor (60, on uranium, needs fresh water beside it or it melts down), fusion (150, on helium).
- **Dirty:** steam engine (8 for 6 fuel a minute), oil-fired plant (40 for 24). Fuel is what makes the clean sources worth their cost.
- **Made plain on the map.** A site in trouble wears one pill naming every cause (power, crew, a missing input, fuel), red if any of them stops it. While a power tool is chosen, or a source is selected, every site that needs power shows what it draws. Tools that need power from their first level carry a ϟ in the tray, and a site's card says what it draws and from what.

## The world

- **Warming.** People and industry warm the world; forests, marsh and groves cool it (a plantation does not). Past three thresholds it feeds itself. The world answers early: dry spells at 5, thin shoals at 10, storms at 15, king tides at 20, each undone if the warming comes back down. No return can be undone by bringing the warming back under 55.
- **The sea** rises in half levels and takes the lowest tiles first. A river bed is taken when its banks are, not sooner. Boats, rigs, tidal mills and anything on a platform cannot be drowned.
- **Pollution** (`POLLUTE` and each site's `polluted` in `src/sim.js`) is separate from warming. Every site warms, pollutes, or both, by what it does: digging pollutes and does not warm; burning warms; refining and electronics polluted most.
  - **Ground.** A working site lays pollution on its own tile and on the ground around it, falling off with distance as 1 / (1 + (d / 1.5)²) out to its range (one to three tiles). Ground climbs toward what is laid on it and never falls on its own. Forest or marsh beside it soaks it up. Ground polluted past 0.8 is scarred: forest and marsh bring it back to 0.4 and no further.
  - **Fresh water.** A river hands what falls in it downstream every second and does not polluted its banks; the water shows what it is carrying. A marsh on the bank takes out a share. A lake keeps it. Water under a plume climbs to what is laid on it and no higher.
  - **The sea.** What reaches it spreads to the water around it and thins as it goes, so one source stains its own waters, not half the ocean; a share of it goes into one level for the whole ocean (`POLLUTE.sea`, `thin`, `oceanShare`). No water is cleaner than the ocean. The ocean heals on its own only below 15%; once past 30% it never falls under 15% again, and past 50% never under 30%. Kelp and reefs bring it down to that floor.
  - **Who it hurts.** Crops and pasture most. Any other crew on polluted ground loses up to 40% of its work, including the crew of the site that polluted it, until Medicine. Sanitation keeps homes from losing rooms. Homes lose rooms and mood. Forests die back. Herds sicken and die. Shoals thin.
  - **Clean-up comes in three costs.** Free and slow: forest and marsh beside polluted ground, marsh on a riverbank, kelp and reefs at sea. Prevention: the **treatment works** (Waste treatment; 150 stone, 120 steel, 60 electronics; crew of 10, 6 power a level) makes every site within two tiles polluted 40%, 55%, then 70% less, and cleans nothing. Cure: **remediation** (200 stone, 250 steel, 100 electronics and 150 fuel a tile; five minutes) cleans one empty tile. Scarred ground comes back only to 0.4, and a meltdown not at all.
  - **The sea is the hard one.** Nothing breaks the ocean's floors. Kelp works less well as the ocean pollutes past 15% and not at all at 50%, warm seas past the second tipping point halve it again, and a kelp forest in a ruined sea dies. A reef stands warm seas twice as long as a wild shoal, and no longer for ever.
- **Oil on the water** is its own thing. A spill leaves a slick that drifts, lingers for minutes, and pollutes the water under it. Kelp breaks it up.
- **Three looks:** polluted ground is a grey-brown stain, polluted water a murky olive, and a slick a black sheet with a coloured sheen.
- **Oil** pays for its risk: a well pumps 36 crude a minute a level and a rig 72; a refinery takes 60 crude and makes 150 fuel a minute a level. Oil under the sea is found by Offshore platforms, the project that can reach it, and its rings show for a few seconds then, and while a rig or platform is in hand. Oil drilling finds the oil on land.
- **Climate tools.** Marsh and forest; the carbon capture plant; the sea pump; cloud seeding; kelp; reefs.
- **Land works**, shaping the island. Earthworks moves earth (sea wall, raised ground, cutting down); Waterworks (after Masonry) moves water (channel, pond, filling a marsh); Land care irrigates:
  - **Raise**, **sea wall**, **sea pump** and **fill a marsh** hold the sea back or take ground from it.
  - **Cut down:** a hill becomes bare, dry ground a step lower, gives 80 stone, and loses its ore. With Automation, a peak becomes a hill and gives 120.
  - **Dig a channel:** leads a river on, from a river or a pond onto a tile beside it, no higher. The tile becomes river, with nothing to tell it from one that was always there: it runs on to the lowest water beside it, carries what falls in it, and a wheel on it turns as strongly as the river it was led from. A stretch that would dead-end runs on into the next. There are no canals: there is one kind of flowing water.
  - **Dig a pond** (100 stone, 60 fuel): still fresh water anywhere on open ground, or in a stretch of river, which then runs through it.
  - **Irrigate** (Land care): bare, dry ground within three tiles of a river or pond becomes meadow. So the road from a hill to a field is: cut down, bring water near, irrigate.
  - **Bore a tunnel** (Rail; 60 steel, 40 fuel) lays track through a peak. The peak stays a peak.
- **Ecology works**, healing it: plant forest (20 timber; a stand under a third grown is saplings and grows at half pace), marsh, kelp, the treatment works, remediation, carbon capture.
- **The trading ship** (Charles's): a rare event, never twice within eight minutes. Pick what to buy and what to pay with; the price is the ratio of their worth plus a 40% cut. Their hold is limited and grows with the colony. Knowledge cannot be traded.
- **Wandering scholars** work for food: writing costs food, teaching costs more, and they can be put to work or sent on for nothing.
- **Castaways** come by the boatload: 4, plus 1 for every 25 colonists, at most 15, for 15 food each.
- **Event costs** grow with the square root of the colony's size, so late costs stay within what the stores can hold.
- **Springs.** A survey can find a spring. It marks the tile and changes nothing. A pond dug on it costs a third; a channel can start on it with no water beside it and becomes the head of a river. Built over, it is capped for good. A mine can break into one: pump it out (and gain a pond beside it), shore it up and work at half for a while, or let it flood and keep the pond where the mine was.
- **An event card shows what each option does, in figures.** Each effect is a chip (icon, a large number, what it applies to, how long), the cost stands to the right, and a line under the chips says what the effect comes to for this colony now ("about +117 knowledge over the three minutes, at the 78 a minute your 2 labs make now"). The card does not describe the option: it does it to a copy of the colony and shows what changed (`optEffects`), so it cannot disagree with the rules. An option says in words only what the figures cannot: a gamble (`risk`), or something that comes later (`say`). Percentages, not fractions.
- **Events** scale with the colony. Each is a trade, a windfall or a blow, with costed options. A notice says which research it is waiting on (`needs(st, tech)`), and one about a place can be clicked to go there.
- **Maps:** Lone island, Archipelago, Crescent, The Spine.

**Pollution changes what a tile is.** Living ground has one way down, to bare ground (`barren`). Forest thins and dies above 50% pollution, as before. A meadow above 60% withers to bare over three minutes, a marsh over five (`WITHER`), and comes back at the same pace if it is cleaned in time; the tile panel says how long it has and an alert counts the tiles that are dying. Bare ground grows nothing: no farm, pasture, plantation or grove can be placed on it, one already there makes nothing, and a habitat on it has one room fewer a level. Industry can still stand on it, which is a reason to keep dirty sites on ground already lost. Clean bare ground can be watered or planted back; scarred bare ground (pollution past 80%) never can, so scarring is now something you can see. The end summary counts ground lost to pollution.

**The sea is a shelf.** Open sea is shallows or deep water (`depthOf`). The ring at the edge of the board is always deep, the first step of the drop-off, and there is the odd deep hole nearer in; shallows are pale and deep water is dark with its bed a step down. Reeds take only in shallows beside firm land, and a marsh is not firm until it has taken hold, so the shore goes out a ring at a time. Deep water has its bed raised first with Raise ground, working out from land or shallows, at twice the price of raising ground (`BED_COST`). The board has no base of its own under the water: past the last tile the sea floor is the drop-off.

**Three ways to timber.** The foresters camp lives off wild forest. The plantation is a timber farm: open meadow within reach of fresh water, more for every plantation beside it, no tie to a camp, no cooling, and it dies with its soil. The engineered grove is a greenhouse for trees: any ground, even bare or scarred, untouched by pollution, but it needs power; a lab beside it lifts it, and it cools the world.

## Rivers

**A river winds inland and does not hug the shore.** Its course is a search, never uphill, for the length its map is owed, under two rules: it never runs beside its own earlier course, and once it is beside the sea it is in the sea within three tiles (`COAST_RUN`). Ground away from the shore is tried first. **One water, one bank.** Every tile of fresh water is drawn the same way (`waterPlan`, `waterField`, `waterShore`). Its water is a handful of simple shapes: the course of each stream, a round pool for a pond or a spring, a reach out to each edge the water crosses. The tile's water is all of them run together with the corners between them rounded off, and one bank is laid round the outline of the whole. So no bank ever lies across water: streams meet and fork, and rivers open into ponds, with one unbroken shore, and nothing is patched on at a join. Which waters join is one rule (`waterLinked`): two stretches of river join only if one runs into the other; a pond joins every river beside it and every pond on its own level. On one level a pond opens broadly (`POND.neck`) and a river widens toward it; across a drop the upper water goes over the edge in a fall as wide as the water at the brink. Where three joined waters meet at a corner on one level, the corner is water too. The rounding fades to nothing at the edge of a tile, where the water is exactly the one reach that crosses there, so two tiles always draw the same width at the edge they share and their banks meet (`check-water` holds this for every pair on the map). The water is darker the further it is from a bank, and pond and river are one colour, so where they meet they are one sheet. A pond can be dug into any open stretch of river, whatever ground it crosses: the river then runs through the pond, and the stretch below is fed from it.

**Water has a source and has to end somewhere.** Fill a river blocks a river at any stretch, natural or dug (`fillPlan`): the stretch that ran into it ends in a pond, and every stretch that had its water only through it runs dry and becomes bare ground. So the source takes the whole river with it, the mouth takes nothing, and the end of a channel only makes it shorter. A wheel or dam on a drained stretch stands still; one on the stretch that would pool has to go first. The spring stays under a filled source, so a channel or pond dug there starts the water again. Hovering with the tool shows the pond, the ground that would dry, and the sites that would lose their water.

`RIVER` in `src/sim.js`.

- Fresh water beside a farm, a home or a reactor is what it always was.
- **Works that use water do better beside it:** the smelter, arc furnace, electronics works and refinery make a quarter more beside clean fresh water. They also polluted it, and a river carries that to everything downstream. The best industrial ground is upstream of what you least want to poison.
- **A water wheel is stronger further down:** one more power for every two tiles of river above it, up to four.
- **Clean water by home** lifts the mood a little for each such home.
- **A sawmill on the water** passes a quarter more again to the camps, plantations and groves it touches.

## Research

57 projects in six eras: Settlement, Fuel and iron, Steel, Industrial, Departure, Horizon. Four loose lanes: Society, Ecology, Industry, Space.

- **A project should give something you can build or feel**, and no more than about three things. One that only opens the way to others is merged into a neighbour (Climate science took in Rewilding; Seafaring is the fishing boat and the tidal mill).
- **Eras are flavour, not layers.** An era sets a project's knowledge cost and nothing else. A project may stand on another of its own era, so the tree is lines that run on, not six layers: Carpentry, Sawmills, Forestry; Seafaring, Kelp forests, Reef building; Commons, Schooling, Guilds; Commons, Medicine, Sanitation, Urbanism, Arcologies; Replanting, Land care; Steam power, Oil drilling, Biofuel and Oil power, Offshore platforms; Masonry, Earthworks, Waterworks, Dams, Hydroelectrics; Smelting, Construction, Electronics, Substations, then Rocketry and Deep survey; Wind power, Climate science, Carbon capture. No prerequisite is from a later era or from more than two back.
- **Near what it needs.** Every project should have something it needs within one or two columns; three is poor and four is not acceptable. A second prerequisite may be further off when the first is close. When a project cannot be placed that way, change what it needs before accepting the distance.
- **The ship is late.** Rocketry stands on Substations (the pad needs the power); propulsion, life support and cryogenics are Departure projects, so the ship is finished in the era named for it.

- A prerequisite is always from one or two eras back. Asking for a project queues everything it stands on.
- Knowledge costs 20, 50, 100, 180, 300, 450 by era.
- Costs follow what a thing is made of: timber in the first era; timber and ore for the first engines and smelters; stone and steel for heavy works; steel and electronics for anything electrical.

## The ship

**The ship is the goal from the first minute.** Its panel is always on screen and always names the single next step toward launch (`shipStep`): the next project on the way to the pad, then the pad, then each part, then boarding, with the seats it has against the people there are. The projects the ship needs are marked in the tree. It is the lifeboat for a colony in trouble and the ripcord for one scaling hard, which is why its whole path stays within one storehouse.

Five parts (Hull, Propellant tanks, Propulsion, Life support, Navigation), each commissioned by hand and hauled to a launch pad. Propellant needs helium from under the peaks. Launching ends the run.

## The score

`SCORE` in `src/sim.js` holds every weight. The score is a running sum, shown on the end screen with a graph of it over the whole game.

- **Made and stored:** points for every unit a site makes that reaches the stores, or that is taken by hand, at its worth. `WORTH` is one table for the score and for trade: food and timber 1; stone and ore 2; fuel and oil 3; steel and knowledge 5; electronics 15; helium 20; uranium and propellant 25. What is bought from traders is not counted as made. Nothing counts while the stores are full, and stock handed back by taking a site down does not count.
- **People:** +500 for each colonist alive, +1,000 more for each aboard the ship, −1,000 for each life lost.
- **The world:** +100 for each stand of forest; −200 a degree of warming; −5,000 a level the sea has risen; −200 for each tile's worth of pollution.
- **History:** the score is noted every 15 seconds. A long game's notes are thinned by half when they pass 240, so the curve keeps its shape.
- **Hidden window:** the backquote key opens the live score, table and graph, during play.
- The weights are first guesses and have not been tuned.

## Interface

**A beach does not stop at the edge of a tile.** Each sandy edge is drawn in one of six cuts (`SAND_ENDS`). A strip on the water runs on at full depth where the beach carries on round the corner and tapers away where it meets dry ground or a cliff. Where the beach carries on to the next tile, the edge the two tiles share gets a wrap of sand at its seaward end, on both tiles, so the two beaches meet along that edge and not at a point. A project's costs on its tree card are the resources' own icons, as on every other card.

**One game for desktop and a phone on its side.** Two signals, read once (`TOUCH`, `SMALL` in `view.js`), put `touch` and `phone` on the body, and every difference hangs off those: on touch, two fingers pinch to zoom and drag to move, one finger turns, a button puts the tool down, and key hints are hidden; on a phone the panels may shrink to 0.65, the world panel starts folded, and portrait asks for the phone to be turned. Nothing there applies with a mouse. Hover cards (the build preview, the research row) have no touch form yet.

**One word for each thing.** Pollution is called pollution everywhere a player reads (a rule test fails on "foul"); ground past recovery is scarred. "Line" is only ever a rail line.

- **The pacing gauge** (top left) is the clock of the game. A notched warming bar with gaps at the three thresholds, the stage in large type with its trend, and one headline: the next threshold and when it lands at this rate. Under it, what is heating the world as chips (click one to light those sites), then the sea in half levels with the lowest sites marked on it and when the first is taken. The panel border heats with the stage.
- **The ship** has its own tracker under the gauge, and only once Rocketry is known.
- **The top bar** is one icon and one number for each stock, with its rate a minute; a big change jumps. Hovering a stock shows what makes and what uses it, by kind of site; hovering the colonists shows rooms, births and mood.
- **Controls** (top right): time as one segment (pause, 1×, 2×, 4×), the two panels (Colony, Clusters, with Research under them), and a menu for the rare things (sound, interface size, graphics, how to play, new colony). A paused game is tinted and framed, and says so.
- **Scale**: every panel is drawn at a size that follows the window, so a 4K screen gets panels about twice as large as a laptop and a little more island. The menu holds four sizes on top of that.
- **The build tray** (bottom) is one table (`TRAY`): six tabs, the letter that opens each, and the named rows of each tab. Resources (Food, Wood, Stone and ore, Fuel), Industry, Town, Logistics (Power, Storage, Rail), Land (Ground, Water, Nature, Clean-up), Ship. At rest the tray shows the tabs and one row of the tab in use: the row last built from. Pointing at a tab opens every row of it above the bar at once, so nothing is behind a second click; it folds away when the pointer leaves, a click holds it open, and Escape lets it go. In an opened tab the tools are a line each (the cost is on the row at rest and on the card). Where a row holds things for land and for sea, the sea's stand last, after a mark. With a tile picked out, the tools that cannot go on it step back in place. On a phone there is no pointing and no room: a tab's rows are a strip of names, one row shown at a time. A tab's letter opens it; the same letter again steps through everything in it. Every thing has its own button: there are no shared slots, no "All" view and no search. No row holds more than nine, and each runs in the order things unlock. A tab or a row appears once something in it is open. Hovering or holding a tool shows one card: what it is, what it costs, its crew and power, who it likes beside it, and the cluster its family forms.
- **Guidance** is one line at the foot of the alerts column, not a caption over the tray.
- **The colony drawer** (C) shows work as rows of job pips with a four-level priority, and stores as stock bars with a per-minute arrow and a mark for what is kept back. Exact figures are on hover.
- **Alerts** are chips. Clicking one goes to what it is about: the site, the drawer, research, or the right group in the tray. A notice about a place carries Show me: the view glides there and the tile wears a beacon, which waits at the edge of the screen when the place is out of sight.
- **The chronicle** shows its last two lines; the rest opens on request, with times.
- **The site card** stands beside the tile it describes. One large number (what the site makes), its level beside it, then chips for what is helping and hurting; the ground and the full sum are a click or a hover away. It is updated in place, never rebuilt under the pointer.
- **Rewards** are shown, not logged: a finished project or a formed cluster gets its own toast and a mark on the island.
- **The welcome** is four short steps with pictures, and How to play is eight cards. The Clusters screen has three tabs: how it works (three pictures and one sum), families (with your progress), and good neighbours (with a filter).
- **The research tree** is laid out after Civilization: a few rows tall (three to five, by the window's height) and as wide as it needs to be, so it only scrolls sideways. An era takes as many columns as it needs; each column keeps one row free so that neighbouring columns sit half a row apart. The tree is one timeline, not a block of columns for each era: every project is put as close as it can be to what it needs, with a light pull toward where its cost tier belongs, by a search from a fixed seed (`techCols`). An era's name stands where its tier would begin and is a rough guide only. No connector is drawn at rest; a locked card names what it needs. Pointing at a project draws its chain back as far as what is already known: gold for what can be started now, blue for what would be queued. The panel underneath has three columns: the project's name with the one thing to do; what it gives; and what it costs and leads to. What it gives is never vague: something to build (with its first sentence), a part of the ship, or a change stated as a figure and what it applies to (`gives` on the project in `sim.js`), and where it can be worked out, what that change is worth to the colony right now (`now`). The description is not shown; it is the tip on the name. A rule test fails if a project gives nothing it can state. Cards are built once and updated in place, and everything around the tree is a fixed height, so pointing at a project moves nothing.

## Performance

- **Welding.** Everything on a tile that never moves (trees, rocks, flat detail) is welded into one mesh, with colour carried on the mesh. The same is done for the still parts of each building, its level pips and its extras. Moving parts (wheels, smoke, flames, the rocket) stay separate.
- **Shadows** are redrawn ten times a second, and at once when something is built or reshaped, not on every frame.
- **Tool highlights** (which tiles a tool may go on) are worked out four times a second, not for every tile on every frame.
- **Graphics setting** in the menu. Low: about 1.3 million pixels and no shadows. Balanced (the default): sharp up to 2560×1440, drawn at that and scaled up beyond it, with shadows. High: full resolution and the soft blurred edges at the top and bottom of the screen.
- **The ground** (`src/ground.js`) is two instanced meshes for the whole island: the bodies (soil and rock, with layers down their sides) and the lids (a painted top for each tile, a little wider than its body). A kind of ground is one entry in `KINDS`: the colour of its top, the earth under it, and a function that paints it. Each kind is painted three times into one sheet and a tile shows one of the three, turned one of six ways. A third mesh lays a strip of sand along each edge that touches water (the sea for low ground, a pond for ground level with it), and only along those edges. The sea floor is painted by how far it is from land, and a pond has the bed of the shallows. One number, `VIVID`, sets how saturated all of the ground is. Weather, warming, flooding and pollution tint the painting; nothing is sent to the graphics card unless a tile changed. An empty island went from about 490 draw calls to about 220, and what is left is the trees, rocks and water on each tile.
- **Water is one thing.** Sea, pond and river all wear the same moving web of light, repainted from one picture: a pond at the sea's scale, a river drawn out along its length and run the way the water goes. Fresh water is the sea's blue-green, a little lighter. Anything new that is water should use the same surface.
- **Measuring.** `npm run perf` reports draw calls and where script time goes for a 90-site colony. Still one mesh a tile (271): the next thing to weld if more is needed. In the rules, `recompute` runs on every tick and is the first place to look if a large colony slows.


### What grows and swims on a tile

- **A forest shows how grown it is.** A planted tile is a few thin stems; a full forest crowds the tile edge to edge. The picture has nine steps, so felling and regrowth can be seen. Low ground grows broadleaf, high ground pine, and the ground between a mix. Foul air leaves bare grey trunks among the living trees. One function (`trees`) draws every stage.
- **Fish are under the water**, dark shapes seen through it. A school swims a wandering path about its tile that does not repeat for minutes; each fish follows the one ahead, so the school strings out on a straight and bunches on a turn, and now and then it darts. A fished-out tile shows fewer fish.
- **Peaks are pieces of one range.** Each peak tile is a few dozen large flat faces, built to the very edge of its tile (`range`). Points along an edge are shared with the tile across it: beside another peak they stand high as a saddle and the ridge runs on; beside anything else they come down to the ground. A point's height depends only on where it is in the world, so two tiles always agree. Faces toward the light are warm rock, faces away are cool, high faces are snow. A peak that is built on drops out of the range.
- **Flowing water starts at a spring**: a round banked pool with a mouth the stream leaves by. The head of every river is one.
- **The sea floor falls away.** Beyond the board the floor goes on in the same six-sided columns, each ring far lower and darker than the last, stepping down into the deep (`shelf`). They are scenery: one instanced mesh, no part of the game's ground, so they cannot be pointed at, picked or built on.
- **When the game is paused, the world holds still.** Water, wheels, sails, trains, animals, smoke and lights all run on one clock (`time`), and it stops. The camera, the panels and what answers a click do not.
- **The sea has no edge.** It runs on to twice the width of the board, and a ring of mist takes it from there (`mistRing`). Nothing playable is hidden: the mist begins past the last tile.
- **A sea wall faces the sea.** It is drawn only on the edges that have sea beyond them, so walls on neighbouring tiles join into one line along the coast. With no sea beside it yet, it faces the lower ground the sea will come by.
- **A pond is a round pool; ponds that touch are a lake.** One pond on its own is a banked pool in the grass. Ponds side by side on one level run together into one water with one bank round it.
- **A tile shows a little of the tile beside it.** Open ground beside a grown forest has a few of its saplings and bushes along that edge; beside a marsh, a few reeds (`spill`).
- **A thinned forest keeps its stumps** until it has grown back.
- **Worked ground shows it, for two minutes.** Raising or cutting ground leaves turned earth and spoil; irrigating leaves ditches; removing a building leaves a bare footprint and a few stones (`workedGround`). The mark shrinks in four steps as the grass comes back and is then gone. It is only for the eye: no rule knows of it and it is not saved. It is not scarred ground, which is a rule about polluting.
- **Buildings share a language.** Shape by family, material by era, one accent in the colour of what the building makes, something moving on every working building, and upgrades that add on. Shared pieces: a pitched roof (`gable`), a small house (`cottage`), a straight bar between two points (`beam`).
- **Homes** are a hamlet on a yard of trodden earth: two cottages and a thatched shed, a vegetable patch, a woodpile, a lane to the edge of the tile. **A farm** has its crop standing in the strips, a red barn, a silo and a scarecrow.
- **The food family.** A pasture is a post-and-rail paddock with an open gate, a byre, a trough and hay; the herd on the tile is its stock. A mill is a narrowing stone tower with a gallery and cloth sails that turn while it has a crew. A fishing dock is a boathouse and a plank pier on piles, with a lamp, crates and a drying rack. A fishing boat has a pointed bow, a wheelhouse, a three-cornered sail and a net. A pub is a timbered inn with a hanging sign and benches outside.
- **The industry family: no two share a shape.** Smelter: a round brick furnace with a charging ramp and a chimney. Electric smelter: a saw-tooth shed with carbon rods in a glowing crucible. Refinery: banded columns, a tank and a flare. Oil-fired plant: a turbine hall with two red-and-white stacks. Steam engine: a brick engine house, a boiler and a flywheel that turns while it runs. Charcoal kiln: turf mounds, cordwood and a black heap. Sawmill: an open shed over the bench and blade. Quarry: benches of rock and a derrick. Mine: a timbered way in, a headframe and a cart on rails. Coal mine: a shaft under a headframe, a winding house and black heaps.
- **The power family.** Reactor: a domed containment and a curved cooling tower on a ring of legs, breathing steam. Fusion: the ring of the machine bound in copper coils, lit from within. Wind turbine: a narrowing tower and three pointed blades. Dam: a buttressed wall across the stream whose face, with its sluices and power house, looks downstream. Tidal mill: a stage on piles with a hut on it and a paddle wheel under it that turns. Water wheel: two rims, spokes and paddles, with the mill house on the bank.
- **Science and late game.** Lab: an observatory dome on a brick drum with a telescope, a study and a mast. Propellant plant: tall white tanks ringed with frost, a pipe rack and a vent. Launch pad: a ringed apron, a lattice service tower with arms, lightning masts and a tank. Industrial greenhouse: two glass houses with the crop in rows inside under lamps. Carbon capture: a wall of fans, a scrubber tower and a tank. Treatment works: two round settling tanks with a bridge across each, a pump house and an outfall.
- **The rest.** Storehouse: a timber barn with wide doors and a loading stage. Station: a platform, a station house with a clock, a canopy, lamps and a signal. Crane: a lattice tower crane. Oil well: a nodding pump with its weights, engine and tank. Oil rig: a deck with a derrick, quarters, a landing circle and a rail. Sea pump: a pump house and a fat pipe out to the sea. Foresters' camp: a log cabin, stacked trunks and a seed bed. Electronics works: a clean flat-roofed hall with a lit window strip. Uranium mine: a striped shaft house and glowing drums, standing on its peak. Deep drill and deep bore keep their turning parts and gain braces, racks and tanks.
- **Trees as a crop.** A plantation is pines of one age in straight rows on tilled strips, the last row cut to stumps, with stacked trunks and a tool shed. An engineered grove is taller and a bluer green, each tree staked and watered by a pipe along its row.
- **Upgrades go by family.** A building still grows a little with each level and shows its pips. It also gains one thing at level 2 and another at level 3, at two corners of its tile, by family (`FAMILY`, `GROWS`): homes a cottage, then another and a well; food and timber a thatched store, then a second; industry a second stack, then a taller one and a shed; power a transformer, then another and a mast; science an annex, then a dish. The storehouse and the pub keep their own. Buildings whose size already tells the story, or that have no room, gain nothing.
- **Smoke says what a building is doing.** A working chimney gives grey smoke; a cooling tower or a vent gives white steam; a chimney on badly polluted ground gives black. A building that is not working gives none. Every puff of one kind in the world is drawn as one mesh (`animPlumes`), so smoke costs three draw calls however many buildings smoke.
- **One rule for every building: working, short, stopped.** Working is lit and moving. Short of what it needs is lit, and slower by as much as it is short. Not working is dark and still. It reads the figure the rules already keep for how hard each building is working (`b.out`).
- **People.** Each is a tunic in one of four colours, a head, a hat and legs. Everyone on the island is drawn in two pieces in all (`PERSON`, `folkMeshes`). They take the easiest way from home to work, not the shortest (`footWay`, `TREAD`): open ground, lanes and track beds before buildings, fields and woods, level ground before a climb, never through water or over a peak. A walk curves through each tile as a river does (`walkLine`). Each goes at their own time, out and back with a short rest at each end, so there is always someone on the path. Where a walk is in use the ground wears to bare earth (`wearPaths`, one mesh). Idle people stand in twos and threes about the homes and the pub, facing one another; a few wait at every working station.
- **Oil on the water.** A slick is black patches of no fixed shape with a thin sheen moving over them, more and larger the more oil there is, turning and drifting slowly. Where two neighbouring tiles both carry oil a patch lies across the edge between them, so a spill reads as one stain (`animSlick`: one mesh for the oil, one for the sheen). A rig spilling is a moment of its own (`spill`): a dark ring runs out over the water it reaches, with a marker and a sound.
- **Fire.** Ground that is burning shows tongues of orange and yellow flame standing above the trees, each leaping on its own, and two columns of black smoke. Every flame on the island is one mesh (`animFire`).
- **Storms.** While a storm is on the island (a king tide, or any building the weather has knocked out) it rains over the whole board, the light drops by about half, and lightning flashes every few seconds; it comes on and clears over a second or two (`animStorm`). A building the storm has put out of action has a dark cloud standing over it.
- **Lit parts share materials.** There is one material for each colour of light (`glow`), so every lit part of a building welds into one piece. Nothing may change one of them for a single building.
- **A substation is a transmission tower**: a lattice of four legs, three cross-arms, and three wires hung from tower to tower. While both towers are working, a light runs along the top wire, there and back; a tower that is down carries none.
- **A train follows the rails.** An engine and two wagons run the line out and back, on the same curves the track is drawn from, ramping where the ground steps. Working track is lit, with a brighter light running along it.
- **A herd wanders and grazes.** Sheep are soft lumps of wool, cows are brown with a white patch, and the young are smaller. Each animal walks to a new spot every so often, then puts its head down, on its own clock. A thinned herd shows fewer animals.
- **A marsh is water first.** A shallow sheet of the same water as the sea and the ponds, tinted green, with hummocks, reeds and lily pads standing out of it. It is drawn in four steps as it grows (`marshQ`): a new marsh is nearly bare water, and only a mature one flowers. A marsh that has been filled is drawn as drying mud until it has settled.
- **Every deposit has its own shape and its icon's colour.** Ore is square-cut crystals in the rust of its icon, on dark rock. Coal is a heap of black lumps. Uranium is squat six-sided green columns, lit at the top. Oil is a black pool of no particular shape with the ground soaked dark around it. Helium is pale vents at a mountain's foot. Beside a building, or on a peak, a deposit stands at the edge of the tile.
- **Sand lies along any edge that faces water**: the sea, a pond, or a marsh.
- **Anything that runs across tiles is a path.** A path enters and leaves a tile through the middle of an edge, heading straight across it, so the piece in the next tile carries on the same way and the run winds without a corner. `pathCurve` gives the curve and `pathRibbon` lays a cross-section along it. A river's course is a path, and its surface carries a pattern that runs downstream along it; its banks are the shore of the tile's water (see "One water, one bank"). Track is drawn this way too (`trackCurves`): ballast, sleepers and two rails, a curve between every pair of ends at a junction, and a buffer where a line stops.

## Placement overlay

With a building selected, every tile it could stand on shows what the site would make there and, under the number, why: `×1.35` a storehouse, `◆×1.25` a cluster, `●●` the length of a chain (gold when whole), `▲2` neighbours it would lift, `▼1` neighbours it would hurt. Tiles are ranked by what the whole colony gains; the best wear a gold ring on the ground. The tile under the pointer shows the sum, and the tiles of the cluster it would join are ringed. Shift shows every line.

## Working on the code

**Dev mode** (Charles's): type "uganda" in the game for a panel that builds for free, unlocks or finishes research, fills the stores or keeps them full, runs at 10x or 50x, skips five minutes, fires any event, and keeps named saves that can be exported and imported. A run that used it never counts as a best score. A plantation does not grow into a grove: the two are different buildings (see Three ways to timber).

- `src/sim.js` holds every rule and runs under Node. What a site is lives in one place, its entry in `DEFS`: cost, crew, power, what it emits, whether it is a power source, a digging, and so on. Lists such as `SOURCES` and `EMIT` are read off those entries. A number that matters has a name and one home (`WALK`, `STN`, `POLLUTE`, `OIL`, `CATALYST`, `SCORE`).
- `src/view.js` draws and never decides: anything it shows comes from the rules, so a card cannot disagree with the game.
- `npm test` runs the rules test (about 25 seconds). It includes a registry check (every site is in the tray, has an icon and is in the build and crew orders) and a words check (figures on cards match the constants).
- `npm run check` runs every browser check in one headless Chrome (about four minutes on two cores). `npm run check -- tree card` runs only the checks with those words in their names. The checks draw a sketch (a sixteenth of the pixels, no shadows), because Chrome draws in software there and the game's clock follows its frames.
- `npm run verify` builds and runs both. Run it before opening a pull request.
- `npm run fuzz` plays every map at random from a seed and prints a fingerprint of each final state. Run it before and after a refactor: the same fingerprints mean the same game.
- `npm run format` formats the source with Prettier. Run it before committing.
- A pull request into `main` runs the rules test and the browser checks. Pushing to `main` runs the rules test, then builds and deploys.

## Open questions

- **Words.** Cards say upgrade (not raise a level), boost (not lift), remove (not take down), build (not raise), and experienced crew for the bonus a site earns by being kept working. A word a new player would have to ask about does not go on a card.
- **Parked:** tiers for the sawmill, level 1 caps for gathering sites, refits, exclusive research choices.
