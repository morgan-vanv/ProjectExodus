# Living Diorama · island tiles

[Play the branch preview](https://morgan-vanv.github.io/ProjectExodus/slop/) · [Latest captures and checks](#t6--waterfront)

## T1 · 56f9140, published and verified on Pages, 16 December 2026

The clean preview started at `9a28fdc9f93a12442257126691b37f34f2389f5f`. The five Morgan commits since `611c6c9` through `9a1b84eb20c70f55e8629af035857b019e9d9265` merged as `ae0c701f028465c5a3aa186125440f1e4e6f85eb`. All comparisons below use that synchronized build. The gallery reference set from `7741dfc` informed the direction.

| Seed 3645 | Synchronized | Joined terraces |
| --- | --- | --- |
| Play, distance 56 | ![Before](tiles/before-island-balanced-normal.webp) | ![After](tiles/after-island-balanced-normal.webp) |
| Home, distance 25 | ![Before](tiles/before-island-balanced-close.webp) | ![After](tiles/after-island-balanced-close.webp) |

Read the island in connected patches of woodland, grass and high moor. Level neighbours share a flush painted shoulder and a common colour wash. Actual changes of height retain a cut turf edge. The atlas carries directional strokes, warm dry grass and deeper forest shade. Staggered, faceted rock shelves break the strata beneath the turf. Beach strips meet the chamfer and carry wet sand, shell deposits and a scalloped tide line. The coves are painted. Sea level, water connectivity and tile coordinates are unchanged.

[Meadow, young and mature forest, hill](tiles/studies.webp) · [Festival hall at full service, without fuel, without power and idle](tiles/inn.webp)

### Morgan coverage

| Change | Visual path and checks |
| --- | --- |
| Masonry and stone for level two, Construction and steel for three, named tier requirements | Existing upgrade cards, cost icons, level markers and stage models. Checked home, power, works, card and level markers. No new resource, site, unit or event ID. |
| Guilds tavern and Urbanism festival hall (apartments ID), reduced service | Rebuild dormers and lanterns at upgrade. Switch the light batch by effective tier, keep the physical building during shortages, extinguish when idle, wrecked or flooded. Gallery includes fuel and power fallback, working, wreck and flood. The existing pub description still refers to Urbanism for the tavern. |
| Store and rail links, teaching labs, service reach and forest loss | Existing network models, link overlays and cards use Morgan's new calculations. Placement labels and rings rank colony gain. The sawmill check now funds the fixture before searching for two legal sites and saves the capture locally. |
| Seven tray tabs, event pointer, offscreen and touch interaction | Retain Morgan's tray, pointer and camera behaviour. Tested events, tray, touch and tools. Existing damage, repair and reclamation paths remain in use. |

### Measurements

Native Chromium, RTX 3070, 1440 × 900, Balanced, fixed clock. Run `node tools/preview.mjs`, `npm run gallery` and `BASE=ae0c701 TIERS=balanced ISLAND_SEED=3645 npm run compare` with `CHROME=/usr/bin/chromium NATIVE_GL=1`. Each side used ten textures.

| Matched camera | Draws before → T1 | Triangles before → T1 |
| --- | ---: | ---: |
| Island normal | 125 → 125 | 106,370 → 113,534 |
| Island close | 93 → 93 | 95,450 → 102,614 |
| Eleven-site detail | 107 → 107 | 87,408 → 94,572 |
| 90-site normal | 478 → 477 | 160,368 → 167,532 |

Rules passed. The first merged four-lane run passed 43 of 44, then the corrected sawmill check passed separately and in the six-check rendering and UI run. The tile and pub gallery exercised 25 stages and 64 variants. Independent review caught dark dashes at level joins. Clamping the interpolated wash fixed them in the recapture. Full integrated rerun and live performance measurements follow in the next checkpoint.

Next, vary the straight brown river margins, give falling water a more legible crest and landing, and inspect the joins under orbit and changes of terrain. Revisit rock clusters, flora scale and drought on Low.

## T2 · integrated and tested, 16 December 2026

| Normal camera | Turned toward the cascades, Low |
| --- | --- |
| ![Whole island](tiles/t2-normal.webp) | ![Turned island](tiles/t2-low.webp) |

[Open the home camera](tiles/t2-close.webp) · [Inspect the settlement](tiles/t2-settlement.webp) · [Inspect the new tile portraits](tiles/t2-studies.webp)

The second pass builds on `56f9140`. Morgan remains integrated through `9a1b84e`. The river banks, lake rim and upland planting are in `ab3e76f` and `93b5185`. Cascades and the matching picking surface are in `430b4ae`. The release also clips water polygons to the exact hex planes after contouring, removing the V-shaped gaps at crossings. The moving river texture completes a whole cycle from mouth to mouth. A cascade is one folded mesh, with different throws across its width and a foaming landing. Drought hides that mesh. The river field, surface and bed share the same bends.

![The same cascade in normal conditions, drought and flood](tiles/river.webp)

The high ground now has split slabs, lichen and smaller fragments running down the slope. Blooms cluster beside green neighbours. At stress thresholds, folded leaves flatten and flowers give way to rusty seed heads. Use the new yellowing and withered gallery conditions to inspect the intermediate stages without advancing the simulation.

![Healthy meadow, yellowing grass and withered stalks](tiles/meadow.webp)

[Inspect the final working, fuel-starved, power-starved and idle hall](tiles/inn-t2.webp). The four states use 14, 14, 14 and 13 draws respectively. Their light geometry recedes in service order.

### Matched results and live cost

| Seed 3645, Balanced | Draws at ae0c701 → T2 | Triangles at ae0c701 → T2 |
| --- | ---: | ---: |
| Island normal | 125 → 123 | 106,370 → 117,690 |
| Island close | 93 → 91 | 95,450 → 106,298 |
| Eleven-site detail | 107 → 105 | 87,408 → 97,208 |
| 90-site normal | 478 → 476 | 160,368 → 167,848 |
| 90-site close | 329 → 328 | 125,578 → 132,902 |

All 14 matched frames used ten textures. There is no new fullscreen pass. In separate 1440 × 900 native runs with `FULL=1 ISLAND_SEED=3645 npm run perf`, T1 took 491–495 calls, 169,704 triangles and 7.67 ms of script per frame at 90 sites. T2 took 490–494 calls, 170,020 triangles and 7.32 ms of script including 4.32 ms for render submission over 361 frames at 4×. These are short CPU measurements on the RTX 3070 machine. Low was checked visually on that hardware. Mobile GPU cost remains unmeasured.

### Validation and follow-up

- Rules passed, including 34 site kinds, 39 event effects and 41 decision options. The four-lane browser suite passed all 44 checks in 153 seconds. After the final clipping and UV refinement, water, sea, network, render and quality passed again.
- The focused gallery exercised 29 stages and 82 variants. Five repeated returns to a home held at 17 geometries and 11 textures. The full gallery then passed 171 stages and 543 variants, with all five returns stable at 24 geometries and 11 textures after warming the full catalog. Gallery fixtures do not write player storage.
- Run `CHROME=/usr/bin/chromium NATIVE_GL=1 node tools/verify-joins.mjs` to reproduce six Balanced and Low captures at three angles. The native image diagnostic in `15ac425` catches the original dark flecks. The final run also checked 18 directed river edges against the actual triangles and 18 picks around raising and lowering ground. The old pick mesh missed six of these clicks at an inset of 0.003 units. A cached CPU copy of each local shoulder arrangement now follows the rendered outline.
- Next review unusual fork junctions and sea surges on other seeds, especially at grazing angles on mobile. The tide line still follows a hex footprint. Check the upstream pub description when the research wording next changes.

### T2 recovery and upstream review · 16 December

Recovered the river surface clipping, turn alignment and join checks at f860b0e. Merged Morgan through 40b119b. Home placement now displays room count while retaining the full ranking and hover details. Existing cottages, blocks and towers still use their respective stage models. No additional site types arrived in this sync. Kept the revised event, economy and HUD behavior, with one correction to the forecast overlay. Warnings now track changes to levees, pumps, marsh growth and elevation even at a fixed sea level and site count. The marker batch still skips identical uploads.

The merged rules suite and 44 browser checks passed. After correcting the forecast, the separate native events check passed including the new levee case. The native join study verified 18 directed river edges and 18 terrain picks. Next inspect fork junctions and tidal margins across multiple seeds and at low camera angles.

## T3 · Tidal shelves and storms

16 December 2026. Started at `7a0897692c862b52a5e80e5a2a202ab7c31f0c55`. Morgan's fetched head, `40b119ba1f9142b91e6c535808c4555e02bc3a3d`, was already integrated. The incoming diff was empty at both review and release. No building, upgrade, technology, event, unit or resource IDs changed. The hosted game at `068fd78` matched the local build after the Pages title and save-prefix substitutions.

| Seed 3645, Balanced, distance 14 | Same camera and clock |
| --- | --- |
| ![Straight cut faces at the old tide line](tiles/t3-before.webp) | ![Recessed coves, layered stone, wet sand and shallow bars](tiles/t3-shore.webp) |

[Whole island at play distance](tiles/t3-normal.webp) · [Low on Lone Island and High on the Spine at the new forks](tiles/t3-forks.webp)

- `3352814` samples the shore between shared corners. The surf breaks into moving fans, spreading further in storms. The water shader reads the contact wash, breakers and shallow sandbars from one existing map. The gallery adds a sand spit, a headland and a river mouth.
- `a1ed2b5` keeps forecast rings above the moving water, including low river beds. The last falls shorten to meet the sea, disappear when overtopped and return on recession. The earlier fixed landing shone through the storm water. The new native diagnostic incorporates the independent QA fixture from `a30edb4`.
- `068fd78` builds the sloping beach, wet stone and submerged skirt in one batch. The sand meets the bevel. The rock faces and foam use the same cove profile. Flooding and earthworks replace the affected coastline. The original terrace, building base, ray test and overlay coordinates remain in use. Scenery beyond the lip grants no extra building space.

### What changed under review

The independent review found green triangles beneath the beach, narrow stone posts in the shallows and eleven inverted sections beside protected marshes on the flooded Crescent. The upper sand edge now meets the lip at a fixed height, adjacent slopes share the same end section, stone bases flare into the seabed and the wet edge stays below the dry surface. All 456 joins matched after the fix, with no inverted slopes. Archipelago had 120 joins at both levels. Crescent had 110 before flooding and 106 afterward.

![Archipelago shore and Crescent marsh, before and after rising to sea level 1.25 on seed 9817](tiles/t3-islets.webp)

The game sequence below shows the same coastal home under forecast, at peak surge, after recession and after permanent inundation. The site stays grounded through the temporary surge. Its model and beach disappear after the rules remove the flooded site. The marker that used to sit at height 0.322 under water at 0.474 now clears the surface.

![Seed 3645, forecast, surge, recovery and permanent flood in reading order](tiles/t3-tide.webp)

The gallery rows show the spit, headland and river outlet. Each runs from fair weather through a peak storm to a flooded centre. Open `dist/gallery.html?model=coast&level=1&quality=balanced&yaw=37&pitch=22&zoom=5.7&still&clean` after building the gallery. Use distance 7.2 for the headland.

![Coast gallery studies in clear weather, storm and flood](tiles/t3-gallery.webp)

### Validation and cost

Native Chromium, ANGLE OpenGL, RTX 3070. Run `node tools/preview.mjs` and `npm run gallery`, then set `CHROME=/usr/bin/chromium NATIVE_GL=1` for the browser tools.

| Seed 3645, Balanced, fixed clock | Draws at 7a08976 → T3 | Triangles at 7a08976 → T3 |
| --- | ---: | ---: |
| Island normal | 123 → 124 | 117,690 → 124,242 |
| Island close | 91 → 92 | 106,298 → 112,850 |
| Eleven-site detail | 105 → 106 | 97,208 → 103,760 |
| 90-site normal | 476 → 477 | 167,848 → 174,400 |
| 90-site close | 328 → 329 | 132,902 → 139,454 |

- `BASE=7a08976 TIERS=balanced ISLAND_SEED=3645 npm run compare` used ten textures in all 14 frames. `FULL=1 ISLAND_SEED=3645 npm run perf` measured 491–495 draws and 176,572 triangles at 90 sites and 4× speed. Script time averaged 7.52 ms over 361 frames, including 4.85 ms of render submission.
- `node tools/verify-coast.mjs` captured 36 frames on Lone Island 3645 and Spine 505 at Low, Balanced and High. It checked three-way channel widths, 180 ground ray picks, home height, forecast coverage, outlet motion and removal after flooding. It also tested the four shore contours on seed 9817. `node tools/verify-joins.mjs` passed six views, 18 directed river crossings and 18 picks across terrain edits.
- `npm test` passed with 34 site kinds, 39 event effects and 41 decisions. `LANES=4 npm run check` passed all 44 checks in 142 seconds. `VARIANTS=1 npm run verify:gallery` passed 174 stages and 549 variants. Five returns after warm-up held at 25 geometries and 11 textures with no player storage writes.

**Limits.** These timings measure CPU work on a desktop. Low and touch checks ran on that machine. Physical mobile GPU cost remains unmeasured. The outline of protected ground and the deep seabed steps still follow the hex grid. The earlier pub research wording remains outside this coastal pass.

### T3 recovery and Morgan review · 17 December 2026

Recovery started at `068fd7801feed0ee0cbf9132fc4a1abe06af8710`. The seven studies and review notes above were saved in `5bc3a30`. The QA and review worktrees contained the earlier fork probe and shelf draft already incorporated in the preview. The comparison with Morgan starts at `40b119b` and ends at `a93ac243947bfaab75f734e7f4126dc385822fe0`.

Morgan changed upgrade prices and browser tests. No new building, event, technology, unit, resource or environmental state arrived. Ten landmarks now add a quarter of their initial cost in stone at level two and steel at level three, rounded to the nearest five. These are the dam, oil plant, reactor, fusion reactor, uranium mine, deep drill, electronics works, refinery, treatment works and carbon capture. The miniature black hole remains a single-stage landmark.

The inspector and hover preview both read `S.upgradeCost`. Existing resource icons, level markers, models, animation and idle, wreck, repair and flood paths still apply. On seed 3645 the reactor on tile 71 showed 1,050 stone at the first upgrade and 2,250 steel at the second. Using the upgrade button took it to level three, with four level marks across the reactor and starting home.

[Inspect the reactor upgrade card above the shore](tiles/t3-reactor.webp)

The faster event check exposed two simultaneous labels when a forecast returned to a fading pin. Reusing that pin now retires the intervening one. The regression check sends both forecasts in one frame and verifies that only the Cyclone chevron remains active. The budget check now samples at least two HUD passes as well as twelve frames. In the 90-site fixture with a card open, reusing the overlay projection for status badges brought style recalculations from 30–31 per frame to 2.1. The budget remains 12.

The merged build passed the rules suite and all 45 browser checks in four lanes. The gallery passed 174 stages and 549 variants. The six join views, 18 river edges, 18 terrain picks, 36 coastal views, 180 coastal picks and 456 shore joins passed again on native Chromium. Low, Balanced and High covered both forks and the same homes through surge, recession and flooding.

All seven Balanced camera pairs against `068fd78` matched on draw calls, triangles, geometries and textures. The separate 90-site run at 4× on seed 3645 measured 491–495 draws, 176,572 triangles and 5.85 ms of script per frame over 360 frames, including 3.67 ms of render submission. The desktop and grid limitations above still apply.

## T4 · Woodland and meadow

17 December 2026. The matched baseline is `f87d6992ba611240c398670162dd24eecf94a1a4`. The game build reviewed below is `b6c20464dfd3ce202dddc0004ec2dd9ad76923c0`.

| Lone Island 3645 at distance 56, Balanced | Same camera and clock in T4 |
| --- | --- |
| ![Earlier forest belt around the mountain](tiles/t4-before.webp) | ![Mixed stands and open patches around the mountain](tiles/t4-play.webp) |

[Home at distance 25](tiles/t4-close.webp) · [Eleven-site settlement at distance 9](tiles/t4-settlement.webp) · [Seed 505 before and after, Low close and High at play distance](tiles/t4-tiers.webp)

At play distance, look for patches of related colour with breaks between the crowns. Up close, firs have staggered skirts and long leaders. Broadleaf branches fork into overlapping crowns. Slender aspens have pale trunks. Ferns and low shrubs fill the gaps. The same grove appears below at full growth before and after `f453221`.

![Matched gallery portraits of mature woodland, earlier and T4](tiles/t4-crowns.webp)

### Where the forest ends

- `c45701c` incorporates the meadow study from `871a24e`. Flowers follow curved drifts. Low bushes soften the edge of a dense stand. Smaller plants follow scree downhill, reeds gather at freshwater and broken tufts of straw line the tide. Withering flattens the meadow. A stand crossing the growth or pollution threshold refreshes the adjoining planting before the next regional mesh upload.
- `bb8bfd4` adds pale crosscuts at the old roots after hand felling. They weather in four 30-second steps of the unpaused visual clock. Replanting, construction and flooding clear them. Like the other worked-ground marks they are temporary and omitted from saves. Replanted trees return to the same roots through nine sizes. Four stages of air pollution take them through yellowing, rust and bare forks.
- Independent review found a green tip through the levee on tile 219 and branches in the path of trains. `0ca0389` trims the outer tips against the six wall planes and uses slim aspens on the corners beside track. The diagnostic checks the curve on 121, junction on 112 and walled forest on 219, allowing for storm sway. [Inspect the curve and the repaired canopy clearance](tiles/t4-clearance.webp).

![Lone Island tile 36, healthy, polluted, felled, replanted, half grown and mature again in reading order](tiles/t4-growth.webp)

[The Spine 505 on High, with a find, a healthy stand, a newly built home and a flooded forest](tiles/t4-spine.webp). The home is a separate legal building site. The flood returns to the forest camera. The diagnostic uses the real rules for consuming, planting, building and flooding and sets stand age and pollution directly for repeatable comparisons.

![Gallery rows show young, halfway and upland growth, cache, oil and spring openings, three degrees of pollution, then cutting, fire and flood](tiles/t4-gallery.webp)

For the mature gallery view use `dist/gallery.html?model=forest&level=9&quality=balanced&yaw=44&pitch=25&zoom=3.3&still&clean`. The gallery also offers rail and walled conditions. Its synthetic fixtures exercise the production renderer.

### Upstream review and recovery

The first run began with Morgan `a93ac24` integrated. Recovery resumed at published preview `c45701c` with the clearing work and the lifecycle probe from `1531220` pending. The incoming changes added no site, upgrade, technology, resource, unit, event or environmental state IDs. Existing models, animation, construction previews, overlays, damage, repair, idle and flood paths still apply.

| Fetched Morgan revision | Integrated coverage |
| --- | --- |
| `34b1d54092c0904b9f448367233dd2b832d084ce` via `5f02a3b` | Effects, music and ambience controls, warming-driven music, rebuild cue, location notices, combined milestones, stricter browser checks and fixed game fingerprints. The portable game includes the mixer. The gallery gives it isolated storage and no audio devices. [Inspect the sound menu at 915 × 380](tiles/t4-sound.webp). |
| `1bd0d5f9286d184d28fdfe839d3f552390e86790` via `b6c2046` | The interface carries milestone and score notes alongside the rules in version 13 saves, including older saves and named runs. Event draining and developer controls use the new rules helpers. Notes, notices, score, developer controls and reload checks passed. The preview kept its separate save and audio keys. |

### Validation and cost

Native Chromium, ANGLE OpenGL on RTX 3070, 1440 × 900. Each stand uses the existing regional buffers for colour, normals and wind weights. All eleven matched pairs retained their draw and geometry counts and ten textures.

| Fixture | Draws on both builds | Triangles at f87d699 → T4 |
| --- | ---: | ---: |
| 3645 Balanced, island normal | 124 | 124,242 → 114,020 |
| 3645 Balanced, island close | 92 | 112,850 → 104,458 |
| 3645 Balanced, eleven-site detail | 106 | 103,760 → 100,610 |
| 3645 Balanced, 90-site normal | 477 | 174,400 → 171,380 |
| 3645 Balanced, 90-site close | 329 | 139,454 → 137,166 |
| 505 Low and High, island normal | 122 | 125,882 → 115,856 |
| 505 Low and High, island close | 105 | 123,560 → 113,534 |

The separate live 90-site run at 4× measured 491–495 draws, 173,552 triangles and 5.83 ms of script per frame over 361 frames, including 3.73 ms of render submission.

- Rules passed for 34 site kinds, 39 event effects, 41 decisions and 12 game fingerprints. All 48 browser checks passed in four lanes with one automatic retry. The tray check initially saw the four starting tabs before the HUD registered the unlocked technologies. It now waits for that HUD pass. The seven-tab assertion and the rest of the check passed alongside notes, notices and reload.
- The full gallery passed 174 stages and 558 variants. Five returns held at 25 geometries and 11 textures without writing player storage. Six join views passed with 18 directed river crossings and 18 terrain picks.
- The vegetation diagnostic captured 54 views with ground picks on two maps across Low, Balanced and High, plus five clearance views. It compared positions, colour and wind weights after rebuilds, replanting and save reload, and checked neighbouring ground after fire, pollution and inundation.

```sh
export CHROME=/usr/bin/chromium NATIVE_GL=1
node tools/preview.mjs && npm run gallery
npm test && LANES=4 npm run check
VARIANTS=1 npm run verify:gallery
node tools/verify-joins.mjs && node tools/verify-vegetation.mjs
BASE=f87d699 TIERS=balanced ISLAND_SEED=3645 npm run compare
BASE=f87d699 TIERS=low,high FIXTURES=island ISLAND_SEED=505 OUT=dist/tiers505 npm run compare
FULL=1 ISLAND_SEED=3645 npm run perf
```

**Limits.** These measurements cover a desktop and emulated touch. Physical mobile GPU cost remains unmeasured. Where a rail crosses a lower edge that also carries a wall, the existing wall can still obscure the track. The clearance work addresses foliage only.

## T5 · Railway

17 December 2026. The clean starting preview was `b141850be1c75d5786ff08fd64eeed1c4a65bb21`. Morgan advanced from `1bd0d5f` to `222606ec9c744789319da6bf8f6e7f70e7e5e7d6` and merged as `fa4ed1a`. This adds screenshot scenes and redirects check pictures into shots/. No gameplay, environmental states, content IDs, overlays or building lifecycles changed upstream.

| Lone Island 3645, unbroken masonry across the railway | First pass, raised gate with a supported approach |
| --- | --- |
| ![Original wall and missing rail](tiles/t5-before.webp) | ![Through the gate at 174](tiles/t5-gate.webp) |

Build a station on 207, lay track on 191, 174 and 156, then wall 174. At the old joint the two railheads differed by 0.42 and a ray at cab height hit stone. The lower bed now climbs to the upper lip. A steel guide frame carries a raised gate between the stone cheeks. The rail, working light and rolling stock use the same height samples. When 191 goes under water at sea level 3.35, the wall becomes solid and the surviving line ends at a buffer. The rule for flood protection and the terrain pick surface are unchanged.

Run `CHROME=/usr/bin/chromium NATIVE_GL=1 node tools/verify-crossing.mjs` after regenerating the preview. The test checks the sill, train clearance, railhead joins and closure using the actual mesh triangles. It failed against the starting preview. The first fixed build passed with less than 0.001 difference between samples 0.004 apart. The gallery now includes the gate on rail and train and clears rolling stock from its flooded fixture. Rules, twelve fingerprints, five browser checks and 16 gallery stages with 49 variants passed.

### Connected railway · 17 December 2026

The gate shipped in `ced8392`. Recovery resumed there with two unfinished drafts, the stop models and the route checks. Both were saved separately and completed in fresh worktrees. Morgan advanced from `222606e` to `b88571cd8e1b770919b491518c39a76f076706bb`, merged in `8f3f40e`. The final renderer tested here is `b49697a23011b82d1f17cbf62b789acca320200c`.

**Morgan coverage.** First-touch previews and second-touch actions apply to the existing placement cards, link overlays and research tree. The checks tapped a farm and Cryogenics. The island mixer follows camera position, weather and music, including title music, decisions, strikes and ending cues. Existing event models and effects still handle each arrival. The playtest guide and deployment changes add no game content. The preview retains its build workflow, isolated saves and silent gallery. No building, upgrade, resource, technology, event, unit or environment IDs changed. The graphics commits leave Morgan's simulation and save format intact.

![Starting build on the left, final on the right. Regrown junction on Lone Island 3645 above, low view of the Spine 505 below](tiles/t5-railway.webp)

[Inspect the raised gate and the closed wall after flooding](tiles/t5-crossing.webp) · [Compare High on 3645 and Low on 505 at distances 56 and 21](tiles/t5-distance.webp)

- `d27c69d` joins the steel heads, dark rail sides, sloped ballast and sleepers over each hex edge. Curves meet their straights on a tangent. Timber spacing follows the incline. Track lighting uses the same geometry as the route, with one light mesh per working track tile. The static details go into the existing regional batches.
- Passenger stops grow from a halt into a covered station and then a clock tower terminus. Stores gain a hoist and a lit dispatch tower. Platforms face the track, including on bends. Waiting passengers inherit the platform transform. A spur to a basic store shows the approach. Only Morgan's working network authorizes a train.
- Each car follows two axle positions along the three-dimensional route. The engine and wagons keep their order through the return trip. The original collapsed spacing to zero and jumped 0.72 units at reversal. On the two final routes the smallest centre spacing was 0.355, with no step over 0.076 units in 50 ms. [Follow the same train in three low-angle frames on each map](tiles/t5-motion.webp).

![Passenger and freight stops, levels one, two and three](tiles/t5-platforms.webp)

[Inspect level three with power cut, idle and wrecked](tiles/t5-outages.webp). The gallery checks the falling triangle counts for the lamp tiers, the unchanged draw count during power fallback, and the return to working geometry after a wreck. Use `dist/gallery.html?model=station&level=3&state=bend&quality=balanced&yaw=25&pitch=24&zoom=3.35&still&clean`. Both stops also offer a terminus and a junction. Rail and train have bend, gate and junction studies.

### Independent review

- The wagon on the Spine crossed the shipwreck on tile 193. Finds and mineral displays now move to the clear side before the tile is batched. The diagnostic samples the engine centre and both sides against actual mesh triangles, including the stop buildings.
- A station built on an existing run could send the train out to the next tile and immediately back over the same platform. In `61399f7` the renderer finds a direct route inside the working component. After flooding the coast, the test extends both ends and requires the trip between 204 and 206 to pass only through 205.
- `b49697a` adds masonry supports, fits shared sites beside the train and keeps the clock round on crowded platforms. Four or more arms share a plate showing the selected route. Idle points favour the straightest connection. The test checks the six approaches around 53 and sweeps the rail corridor past a home on 229. The home stays on its original tile and the level marks remain anchored to the tile.

![Through station, cottage on a shared bend, six-way terminal and upgraded freight spur](tiles/t5-review.webp)

[Young and mature trees, station removal and replacement, reload and permanent flood](tiles/t5-regrowth.webp). The test funds real placements, plants a junction and advances the last fraction of stand age with a rules tick. It compares local buffers on reload and after clearing the forest, demolishing the store and reconnecting the spur. Submerged track disappears and dry ends regain buffers. Three restarts held at 140 geometries on 3645 and 141 on 505 in Balanced.

### Measurements and verification

Native Chromium, ANGLE OpenGL on RTX 3070, 1440 × 900, Balanced. Each comparison uses `b141850` as the starting build. The first four rows are working routes. The other rows are the fixed-clock comparison scenes. All used ten textures.

| Camera | Draws before → T5 | Triangles before → T5 |
| --- | ---: | ---: |
| Lone Island 3645, distance 56 | 158 → 144 | 116,366 → 117,234 |
| Lone Island 3645, distance 21 | 139 → 125 | 113,680 → 114,548 |
| Spine 505, distance 56 | 162 → 148 | 109,496 → 110,932 |
| Spine 505, distance 21 | 119 → 105 | 98,386 → 99,822 |
| Island normal | 124 → 124 | 114,020 → 114,020 |
| Eleven-site detail | 106 → 106 | 100,610 → 100,610 |
| 90-site normal | 477 → 465 | 171,380 → 172,298 |
| 90-site close | 329 → 325 | 137,166 → 139,436 |

The separate full-resolution run at 4× on seed 3645 measured 479–483 calls and 174,470 triangles at 90 sites. Script time averaged 6.18 ms per frame over 360 frames, including 3.83 ms of render submission. With the farm tool open, script time averaged 6.37 ms.

- Rules passed with 34 site kinds, 39 event effects, 41 decision options and 12 unchanged game fingerprints. All 48 browser checks passed in four lanes in 108 seconds.
- Rail checks covered 99 views, 108 ground picks and 6,255 motion samples across Low, Balanced and High. All samples had support and clearance. Both routes passed the pause and resume checks. The separate gate probe found an open cab path, less than 0.001 difference at the joined railheads, and solid masonry after flooding.
- Six terrain views passed with 18 directed river edges and 18 terrain picks. The vegetation rerun passed 54 views with picks on the same two maps and checked roots and swaying crowns at the bend, junction and walled forest. The full gallery passed 174 stages and 572 variants. Five returns after warm-up held at 25 geometries and 11 textures without writing player storage.

```sh
export CHROME=/usr/bin/chromium NATIVE_GL=1
node tools/preview.mjs && npm run gallery
npm test && LANES=4 npm run check
VARIANTS=1 npm run verify:gallery
node tools/verify-crossing.mjs && node tools/verify-rail.mjs
node tools/verify-joins.mjs && node tools/verify-vegetation.mjs
BASE=b141850 TIERS=balanced ISLAND_SEED=3645 npm run compare
FULL=1 ISLAND_SEED=3645 npm run perf
```

**Limits.** Tile heights still set the grades, so several levels in one hex make a steep climb. Six-way stops and buildings sharing a rail tile use compact models. The train illustrates one journey per working component. The two tested routes do not cover every possible shared building or mountain tunnel. Timings measure desktop CPU work. Physical mobile GPU cost remains unmeasured.

### T5 recovery and Morgan review · 17 December

The interruption left the evidence commit `e13db06` on top of published preview `b49697a`. The old stop and route drafts were already integrated. The new Morgan range from `b88571c` through `d12ab30e5a15dba971d7395f7026d7c82356ac04` merged in `895865e`. It adds no site, upgrade, resource, technology, event, unit or environmental state. The same models, placement previews, working and idle animations, damage, repair and flood paths still apply.

- Checked file export and import, feedback, the Words tab and crew alerts. Five unstaffed sites now share one alert while the individual inspector cards keep their explanations. The sea warning switches to imminent arrival under twenty seconds. The levee and rail rules are unchanged.
- Pages and both ordinary builds carry Morgan's Git stamp. The tracked standalone identifies its contents by a SHA-256 prefix so regeneration in a fresh checkout produces identical bytes. Each preview keeps its own save prefix. The gallery checks its studio boot marker so the new startup error screen stays out of model studies.
- Rules and twelve fingerprints passed. All 50 browser checks passed in four lanes in 107 seconds. The gallery passed 174 stages and 572 variants. On the regenerated standalone, both Balanced routes, the gate, six join views, 18 river crossings and 18 ground picks passed again.
- Independent review found the expanded menu clipped on a 915 × 380 phone. At Larger the build label ended at pixel 493. With the menu scrolled it now ends at 364. A touch check cycles all four sizes. [Inspect the original cutoff and the last menu items after scrolling](tiles/t5-menu.webp).

### T5 release check · Through service during repairs

Review of the outage portraits found a second obstruction. On Lone Island 3645 put stations on the through line at 204, 205 and 206 and wreck the middle station. The two outer stations still run a train. The earlier renderer put the stone heap in its path. The new test failed on `895865e` when it swept the line at five offsets against the actual debris triangles.

![Tile 205 before the fix, with the debris kept on the platform, and after rebuilding](tiles/t5-repair.webp)

The surviving platform and wreckage take the same scale and orientation as the stop, including when nearby track changes. The fallen clock distinguishes the passenger stop from the store's collapsed hoist and crate. [Compare the refreshed outage portraits](tiles/t5-outages.webp). Each wreck still uses 16 draws in the Balanced level-three gallery view. The station rose from 13,816 to 13,968 triangles and the store to 13,928. Both use one welded debris mesh, created only on damage. Rules, repair costs, passenger eligibility and train routing are unchanged.

- The expanded rail diagnostic passed 105 views, 108 picks and 6,255 motion samples across both maps and all three tiers. No unsupported or obstructed samples. The new test checks the active route, clearance during damage, disappearance of the debris and clearance after repair. The flood gate closed correctly again.
- After the menu fix, touch, feedback and sound passed. After the wreck fix, ten affected browser checks passed, including events, sea, network and markers. The full gallery again passed 174 stages and 572 variants. Five returns held at 25 geometries and 11 textures.
- All seven Balanced camera pairs against `b141850` reproduced the counts above. The 90-site live run held at 479–483 draws and 174,470 triangles. Two full-resolution samples measured 8.05 and 7.29 ms of script per frame over 361 frames each, slower than the earlier 6.18 ms sample. The isolated second run included 4.68 ms for render submission and measured 7.06 ms of script with the farm tool selected. These short desktop runs cannot isolate the cost of individual changes.

## T6 · Waterfront

The synchronized preview started at `fc6721e81bb0c1b32af72cbc56d3c172e84cec22`. Morgan `d12ab30e5a15dba971d7395f7026d7c82356ac04` was already integrated. The incoming diff was empty. T5 closed with both hosted builds checked and the damaged through station transferred from a portable save, imported and reloaded on the hosted build.

### Rechecking the T5 frame times

Before changing geometry, three full-resolution runs per revision used the two portable previews in order A B B A A B. Same native Chromium, Balanced, 1440 × 900, Lone Island 3645, 90 sites at 4×. The current tools/shot.mjs driver and tools/perf.mjs fixture were unchanged between these revisions.

| T5 preview | Script ms per frame in run order | Render submission ms per frame | Rules ms per tick |
| --- | --- | --- | --- |
| A · `b49697a` | 7.21, 7.13, 7.87 | 4.67, 4.57, 5.12 | 2.74, 2.70, 2.91 |
| B · `fc6721e` | 6.85, 7.57, 7.78 | 4.36, 4.88, 5.03 | 2.65, 2.72, 2.97 |

All six recorded 479–483 draws and 174,470 triangles in 359–361 frames. The faster and slower runs occurred on both builds. Submission time accounts for most of the spread, with some movement in tick time too. The earlier 6.18 ms sample did not repeat. These short CPU samples cannot establish a regression attributable to the T5 recovery.

### Crossing the cap

![T5 left and first T6 pier right. Lone Island cliff and wall above, Spine rail bend below](tiles/t6-crossing.webp)

On Lone Island 3645, build a dock on 207 and a boat on 222. Add a sea wall to the dock. On the Spine 505 use 176 and 177, then place stations at 193 and 158 with track on the dock. The old decking ran straight through stone. A single track approaching from inland shrank the dock to a reach of 0.378. The new jetty keeps its coordinate frame through upgrades and track changes. A stair climbs over the wall. Beside the buffer a ladder fits behind it. Braced timber bents carry the apron and a second ladder reaches the sea. The outer span uses the same scallop profile as the shore.

The regression in `tools/verify-harbor.mjs` from `8c5d905` failed before the change. On both Balanced fixtures the new structure reached 1.262 from the tile centre, with decking above all three wall samples and no obstruction at five offsets across the working route. Both maps passed 30 picks in total through upgrades, wreck, repair, reload, storm, recession and flooding. Rules and 12 fingerprints passed. The first gallery check covered 12 stages and 52 variants.

### Recovery and channel clearance · 18 December

The first crossing shipped in `4219526`. Morgan advanced to `b6651e34bf4a3ff7cb4fe488107e456bf7e564ee` in `54f2f6d`. The preview retains the always-open tray, click and key selection, research cards, notes, search, sound and test changes. Construction previews and overlays still use the original site IDs. Recovery resumed at published preview `14ca7db1fbe2423c47bf6fde2f35637fc655fffb`. Morgan's `870831475c43149e5824d244df56676f0e303e8a` merged as `748b998345e1dcd5701266c9fabd95424bd2d66c`. Only playtest instructions changed in that range. Neither merge added building, upgrade, technology, resource, event, unit or environmental state IDs.

- `14ca7db` keeps fishing boats moored to their shoals. Outriggers, then a stack and antenna distinguish upgrades without enlarging the hull. The sail folds when fishing stops, including in a storm. Damage leaves a listing hull and a snapped mast. The dock on the Spine at 101 survives when marsh closes its last channel at 85.
- On the Spine 505, place a dock at 121 and then a platform at 104. At level three the turbine deck overlapped the pier by 0.329 along the approach. The jetty now turns toward 122. A platform in both channels leaves the dock with a pair of mooring posts at the lip. Removing one restores the span. Tide mills also reserve their channel. Replanning happens when the neighbouring site changes.

![The obstructed pier, rerouted jetty and closed channel, at the same camera and turbine level](tiles/t6-channel.webp)

The expanded Balanced regression failed on all three turbine levels before the change. Afterward 37 views and 37 terrain picks passed on the two maps, including closure and reopening, and the dock, boat, turbine and tide mill gallery passed 10 stages and 33 variants.

### The merchant call


Morgan's event decides when a merchant calls, which docks can trade and where the course rings go. The renderer joins navigable cells on either side of the berth. A marked cell occupied by a fishing boat or a rig sends the brig to nearby water. The path is chosen on arrival or reload. The ship can leave the line of rings, and construction during a voyage does not replan its path. The two-masted ship carries slung cargo and a red topsail. The separate evacuation vehicle stays on its launch pad.

- Recovered the unfinished merchant from `a6f0ae8`. In `a792256` the bow wave and stern foam share a reusable strip buffer. Bending the wake around an arc fixed a fold on the inside of a turn. An independent two-map sweep of 24 bearings per map found 4,122 folded or degenerate triangle samples on the draft and zero on the corrected geometry over 19,416 poses per version.
- The integrated probe from `115361f` exercised 48 views, 24 picks and 6,234 motion samples on Lone Island 3645 and the Spine 505 across Low, Balanced and High. No sampled hull struck land or an occupied cell. The largest step was 0.149 in 50 ms. Pausing, a passing ship, an occupied berth, trade, save reload and departure all passed. The wake disappears and stops uploading at anchor. The same buffer returns on departure.
- Gallery changes from `1182b7b` and `fb482e9` correct the tiny first-frame fishing boat, add walled and shared docks, and leave a working boat after the dock floods. Select `trader` at anchor to inspect the furled sails. The trader uses 11 draws and 12,994 triangles in either gallery pose. Four focused models passed 10 stages and 43 variants. Seven browser checks passed including trade, ship, events and reload.

### T6 recovery audit · 18 December

The merchant shipped in `2839839`. See the [verification ledger and transfer manifest](roadmap.md) for the separate Morgan build, two-map review and outstanding hardware check. No review media is needed at runtime.

| Scope | Integrated coverage through 56955ff | Remaining review |
| --- | --- | --- |
| M1, M2 and T1–T4 | Model kit, gallery, level marks, joined terraces, fresh water, shore, forests and regrowth | T7 resource contrast and opening play, T8 surge, land loss and protection |
| M3–M5 and T5–T6 | Homes, agriculture, industry, fishing boats, merchants, working track, gates and stops | T9 damage and repair, T10 production, livestock, freight, crane motion, rail-side upgrades and mid-call obstructions |
| M6 | Forecasts, storms, wrecks, regrowth and flood removal | T8–T9 combined states, repeated repairs, reclamation and reload |
| M7 | Project-specific rocket modules, launch arm and ignition | T12 exhaust, flight, pause and replay after all other visual changes |
| M8 | Rules, browser checks, gallery, preview build and deployment | T11 rehearsal and efficiency, T13 final verification and real integrated laptop measurements |
