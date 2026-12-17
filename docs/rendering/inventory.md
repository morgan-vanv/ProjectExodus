# Tidefall model and state inventory

This is the review list for the 3D island. It records the starting renderer at `b4dbb71` so changes to silhouettes and effects can be checked against their original behaviour. Site IDs come from `Sim.DEFS`, including the coal pit selected by the mine tool. There are 45 site types and 127 legal type and level combinations after research. The 16 land works change the map independently of these sites.

**Ownership.** Habitats covers homes, tended crops, livestock and agricultural structures. Terrain covers the island surface, vegetation and water. Integration covers the other structures, shared model stock, welding, motion, effects and gallery. Review checks the groups together against the playable island. Most entry points are in [view.js](../../src/view.js). See also [ground.js](../../src/ground.js), [kit.js](../../src/kit.js) and the definitions in [sim.js](../../src/sim.js).

## Sites

The growth column describes the baseline `setPips` path. Each numbered level has its own floor markers. A dash means the site grows in scale alone. Food adds two stores and sacks, industry adds stacks and a shed, power adds transformers and a mast, and science adds an annex and dish. The same corner locations in `GROW_AT` are shared across those families. Levels 2 and 3 enlarge most sites to 115% and 130%, including the added pieces. Homes instead replace the whole occupied group over a fixed yard. A level cap of 1 takes precedence over a family assignment.

| ID | Owner | Levels and growth | Silhouette and dependencies to inspect |
| --- | --- | --- | --- |
| `habitat` | Habitats | 1–3, bespoke | Cottage garden → courtyard block → tower and shops. Occupied, vacant and unpowered windows. Check the yard against footpaths. |
| `farm` | Habitats | 1–3, — | Furrows, grain, barn, silo and scarecrow. Meadow or terraced hill, soil depletion and eclipse. |
| `pasture` | Habitats | 1–3, — | Fenced meadow with byre, gate, water and hay. Animals belong to the underlying herd, independent of the paddock scale. |
| `greenhouse` | Habitats | 1–3, food | Glazing, ribs, internal crops, grow lamps and tank. Check through the roof with lamps on and off. |
| `plantation` | Habitats | 1–3, food | Timber rows with a cut row, log stack and shed. Requires watered meadow. |
| `grove` | Habitats | 1–3, food | Engineered trees, irrigation and powered instruments. Can stand on barren ground. |
| `pub` | Integration | 1–3, — | Pub → tavern → festival hall. Timber frontage, projecting sign, outdoor seating and windows. |
| `storehouse` | Integration | 1–3, bespoke | Timber store → warehouse with a hoist → logistics hub with a dispatch tower. Connected loading apron and lamp fallback on power loss. |
| `station` | Integration | 1–3, bespoke | Halt → covered station → clock tower terminus. Passengers and lit windows follow the platform beside the track. |
| `dock` | Integration | 1–3, food | Boathouse, pier on piles, drying rack and tied boat. Faces a water neighbour, preferring a shoal. |
| `boat` | Integration | 1–3, — | Fishing hull, cabin, net, mast and sail. Follows sea height, bobs and rolls over a shoal. |
| `camp` | Integration | 1–3, food | Forestry cabin, trunks, block and seedlings. Check beside dense forest. |
| `sawmill` | Integration | 1–3, industry | Open shed, log bed, timber stacks and spinning blade. |
| `mill` | Integration | 1–3, food | Windmill tower, gallery and turning cloth sails. Check clearance at full size. |
| `crane` | Integration | 1–3, industry | Lattice tower, jib, counterweight, cable and lifted load. |
| `mine` | Integration | 1–3, industry | Ore portal, headframe, cart and spoil. Shares its hill with a vein. |
| `pit` | Integration | 1–3, industry | Winding house and black heaps. The mine tool on coal resolves to this separate ID. Check depletion. |
| `quarry` | Integration | 1–3, industry | Stepped stone benches, derrick, suspended block and cart on a hill. |
| `drill` | Integration | 1–3, industry | Derrick, engine, pipes, slurry and turning drill string. Can use a hill without a vein. |
| `umine` | Integration | 1–3, industry | Uranium workings on a peak or hill. Check reveal and spent seam. |
| `bore` | Integration | 1–3, science | Helium derrick, gas tank and frosted pipe on a peak. Check vents and exhaustion. |
| `well` | Integration | 1–3, industry | Pumpjack, counterweight and tank on land oil. Beam nods at work and rests when stopped. |
| `rig` | Integration | 1–3, — | Dedicated offshore deck, derrick, quarters, landing circle and flare. Platform over oil, fixed to sea height. |
| `kiln` | Integration | 1 only | Charcoal kiln, timber and smoke outlet. |
| `smelter` | Integration | 1–3, industry | Banded brick blast furnace, glowing mouth, charging ramp, slag, ingots and smoke. |
| `arc` | Integration | 1–3, industry | Sawtooth shed, electrodes, lit crucible and electrical gear. |
| `factory` | Integration | 1–3, industry | Electronics hall, strip window, cooling units, dish, loading bay and circuit boards. |
| `refinery` | Integration | 1–3, industry | Fractionating equipment, tanks, pipework, flare and smoke. Requires crude. |
| `still` | Integration | 1–3, food | Biofuel vat, sloped pipe and receiver beside farm production. |
| `burner` | Integration | 1–3, power | Steam engine, turning flywheel and chimney plume. Check fuel starvation. |
| `oilplant` | Integration | 1–3, power | Long hall, paired banded chimneys, fuel tank and smoke. |
| `reactor` | Integration | 1–3, power | Cooling tower shell and steam beside fresh water. Inspect when dry or out of fuel. |
| `fusion` | Integration | 1–3, power | Magnet ring, bright core, column and feed hall. Check with and without helium. |
| `wheel` | Integration | 1 only | River millhouse, axle and rotating paddles along downstream flow. Check a drained reach. |
| `tidal` | Integration | 1 only | Shallow-water stage, hut, lamp and paddle wheel. Check waterline. |
| `dam` | Integration | 1–3, power | Wall across the river, downstream sluices, road and powerhouse. Check impounded water upstream. |
| `turbine` | Integration | 1–3, — | Three turning blades and nacelle. Inspect both land and offshore platform. |
| `substation` | Integration | 1–3, power | Pylon, switch house and hanging cable anchors. Check deck, land, isolated and linked variants. |
| `lab` | Integration | 1–3, science | Observatory dome, telescope, study and instruments. |
| `hole` | Integration | 1 only | Unique singularity, cradle, pylons and tilted spinning rings. |
| `treat` | Integration | 1–3, science | Settling tanks, bridges, scraper arms, pump house and discharge pipe. |
| `capture` | Integration | 1–3, science | Intake fans, scrubber, plumbing and storage tank. |
| `pump` | Integration | 1–3, science | Sea pump, rising pipe, valve and outlet. Check protected dry tiles below sea level. |
| `cryo` | Integration | 1–3, science | Frosted propellant tanks, ladder, pipe rack and steam vent. |
| `pad` | Integration | 1–3, — | Unique hilltop apron, gantry, masts, tank and launch vehicle. Test assembly independently of site level. |

### Shared site states

- `model` orients by tile hash unless the model needs a fixed heading, a river or a water neighbour. `setPips` rebuilds additions on level change. Inspect initial placement, upgrades, type replacement, clearing, reuse and world reload. Check adjacent sites at full scale as well as empty tile margins.
- `frameBody` uses output to control lights, rotation, flames and moving parts. Exercise full, partial and zero output. Reasons include idle, off, waiting, full storage, no input, fuel, water or power, a disconnected grid, still conditions, nothing to do, a spent deposit, a storm, wash or a wreck. A status message can share the same physical model with other states.
- Home windows depend on `res > 0` and `lit !== false` independently of production. Check occupancy on all tiers and an unpowered tower. Home quality, site issues and cluster labels belong to the existing interface.
- Check storm clouds, rubble in place of a wrecked site, repair, up to three renown rings, demolition shrink and flood sinking. A static platform and rig follow water height. The boat also rolls. Freeze moving parts on pause and verify the final shadow.
- Launch readiness shows the body above 1%, fins at 33% and nose at 66%. Check the complete ship at 16 and 56 seats, ignition, ascent and pad loss. Body height depends on both readiness and seats.

## Landscape and land works

| Owner | Models and states | Dependencies |
| --- | --- | --- |
| Terrain | Meadow, two wilt steps, barren ground, hill, forest, peak, marsh, pond and shallow/deep seabed | `groundKind`, `Ground`, `reshape`, signed elevation, neighbour joins, exposed sides and top picking. Check `fill` and `level` on land and sea. |
| Terrain | Connected mountain faces, snow, rock, foothills and reduced occupied peak | `range`, `rangeAround`, adjoining peaks, mines, bore and rail tunnel. |
| Terrain | Saplings, mature broadleaf and pine stands, thinning, stumps, dead trees and edge spill | `plant`, elevation, quantized stand, pollution, neighbouring open ground and felling. |
| Terrain | New, established, flowering, reclaimed and settled marsh, hummocks, reeds and pads | `marsh`, `reclaim`, coastline and adjoining meadow. |
| Terrain | Springs, isolated and joined ponds, river sources, bends, forks, falls, mouths, shoals of bank stones and reeds | `pond`, `channel`, `unriver`, `waterPlan`, shared edges, drop, flow, dry spell and carried pollution. |
| Terrain | Beaches, joined strips, wet edge, surf, open sea, flooded land, offshore shelf and mist horizon | Depth, `shoreOf`, coast mask, sea height, tide, surge and protected dry caps. Test all three quality tiers. |
| Terrain | Worked earth, irrigation ditches, spoil, cleared footprints, recovering and scarred land | `irrigate`, `fill`, `level`, demolition and `remediate`. Worked marks decay in four steps. Cracks and pollution use separate layers. |
| Terrain | Kelp and artificial reef | `kelp` occupies sea. `reef` makes a shoal sharing the fish path. |
| Integration | Empty platform, occupied platform and rig deck | `platform`, flood state, deck elevation and site replacement. Check turbines and substations both ashore and afloat. |
| Integration | Capstones, stepped sea wall runs, posts and corners | `levee`, adjacent protected edges, sea-facing or downhill fallback. |
| Integration | Ballast, sleepers, rails, stops, tunnel mouths and lit working lines | `rail`, `tunnel`, track neighbours, isolated ends, bends, junctions, stations, warehouses, mountain and flood state. |

## Life, resources and effects

| Owner | Models and states | Dependencies |
| --- | --- | --- |
| Habitats | Sheep, cattle, lambs and calves | `herd`, `animal`, `graze`, wild or penned, stock controls two to six visible animals, independent walking and grazing pivots. |
| Integration | Fish schools, bodies and tails | `shoal`, reef, stock, swim and dart transforms, depth, fishery, depletion and replacement. |
| Terrain | Ore crystals, coal heaps, uranium columns and helium vents | `vein`, `coal`, `uranium`, `helium`, `knownFeat`, research reveal, unoccupied and occupied footprints, exhausted or removed deposits. |
| Terrain | Oil pools and drops on land, upwelling and rings offshore | `oil`, research reveal, flood, building, hover, discovery timer and rig or platform tool. Separate from pollution slicks. |
| Terrain | Ruin, stranded wreck and supply cache | `FOUND`, discovery, claim by building on or beside a find, flooding. The stranded wreck is distinct from site rubble. |
| Integration | Idle and walking settlers, coloured tunics, hats and worn paths | `PERSON`, `syncFolk`, population, home, staff, routes, gradients and rail. |
| Integration | Locomotive and two loaded wagons | `syncRail`, `trainPath`, `trainAt`, both axles on grades, spacing at reversals, working routes and broken links. |
| Integration | Sagging cables and moving charge | `syncCables`, cross-arm heights, range, both substations operating and reconnection. |
| Integration | Trading ship, sails, course and dock marks | `shipModel`, approach, moored trade, passing without a dock and departure. |
| Integration | Smoke, steam, soot, dark storm clouds, fire, oil slicks and sheen | `animPlumes`, `animFire`, `animSlick`, rotated and scaled outlets, production, pollution, burn, water and pause. |
| Integration | Storm front, lightning, rain, surge, cyclone funnel and path, red tide, eclipse and falling star | Forecast, active, recovery and impact, event rings, storm lighting, heat, drought and sea rise. |
| Integration | Selection, placement, links, cluster rings, renown, pulses, warning tints, flood and spent-site highlights | Preserve pick surfaces and contrast against structures, vegetation and water, including when overlays share a tile. |

## Review and rebuild dependencies

Use the same seed, camera, quality and viewport for comparisons. On the Island map at seed 3645, tile 80 is the opening home, 65 can hold a block, 83 a tower, 63 a farm, 78 a pasture, 95 a greenhouse, 113 a plantation and 112 a grove. Check the player’s close view at distance 18, the [reference portrait](README.md) at 25 and the normal view at 56. Check the other map shapes for low coastlines, crowded peaks and island crossings. View both shaded and sunlit walls before approving a model.

The shared geometry and material caches outlive each site. Weld static opaque parts by finish and shadow flag. Keep animation pivots, switchable lights and transparent shells separate. Dispose replaced private buffers and compare geometry, texture, draw and triangle counters after repeated map and level changes. Check that a render-only revision leaves site IDs, tile state, save data and placement rules intact.
