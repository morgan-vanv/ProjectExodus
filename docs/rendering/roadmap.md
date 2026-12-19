# Rendering delivery plan and transfer manifest

**Current handoff** · [Ocean B and its two-file transfer manifest](ocean-b.md) covers the four ocean stages on Morgan `1cdb199`. Keep the gallery, tests, workflow and review images on slop.

Morgan accepted [Ocean A](ocean-a.md) in PR #150 at `6007c57`. Its [desktop results](desktop.md) document the previous round.

T1–T13 are complete for the desktop demo against Morgan `0395bdd`. Start with the [demo handoff and polish sweep](demo.md). It supersedes the earlier manifests and hardware gates. The [23 island events](events.md) include the new storm wreck and falling stars. Laptop measurements are deferred to the Godot port. E4 stays on hold for #128.

The order below supersedes the older study lists. Record the baseline, delivered SHA, map, tier, hardware, measurements, failures and remaining exceptions here for each stage. Keep images and traces in ignored dist/ or the local run directory. Commit text evidence only.

## Gates for every stage, including T6 closeout

1. Fetch at start and before publishing. Integrate new origin/morgan-cooking changes into morgan-cooking-slop before assigning work. Preserve Morgan's simulation, saves and interface. No edits to tray, cards or menus, including layout, behavior and styling. Map new events, buildings and states to visuals and rerun affected checks.
2. Build the matching Morgan SHA separately. Compare identical cameras on Lone Island 3645 and Spine 505 at normal play and close zoom, including touch and an oblique view. Identify each common tile and resource without hover. Compare valid and blocked placement, footprint edges, selection, route, hazard and status overlays in crowded and empty cells. Test mouse and touch picks at centers and either side of shared edges. Require no new ambiguous tile, obscured indicator, wrong pick or mismatch with the simulation. Inspect actual renders alongside automated assertions. Fix regressions before advancing.
3. Keep Low inexpensive and keep game state visible on both Low and Balanced. For this demo, use the [desktop runs](#t13-after-island-events) and verify new visuals and interactions on the desktop. Resume matched integrated laptop measurements with the Godot port. The historical target was three warmed 60-second build, orbit and storm runs per tier at 1280×720 with 90 sites, p95 up to 33.3 ms and within 5% of stock, no increased stalls over 50 ms and stable resources across five rebuilds.
4. Run production build, rules, affected browser and rendering tests plus full browser coverage on broad changes. Review before/after captures locally, push tested slices only to the preview and verify the served revision. Publish progress and update this ledger and manifest. Check outgoing commits for images, including intermediate commits from specialists.

## Ordered work and exit checks

| Stage | Delivery | Exit check in addition to shared gates |
| --- | --- | --- |
| T7 | First 30 minutes. Follow Morgan's current playtest from fresh saves through first construction, housing, food, water, harvesting and first upgrade. Fix the most confusing silhouettes, footprints and resource contrasts first. | Record opening, 5, 15 and 30 minute observations on both maps. All available starter actions remain identifiable and selectable at play zoom. Compare placement before and after construction and reload. |
| T8 | Sea level, warming and flooding. Make permanently lost land, temporary surge, protected ground and exposed shore distinct. | Step through rise, warning, surge, recession and permanent flooding. Check both sides of walls, shore joins and submerged structures against simulation flags. No false safe ground or lingering flood geometry after reload. |
| T9 | Pollution, damage and recovery. Distinguish active, idle, contaminated, damaged, repaired and reclaimed sites without relying on color alone. | Force supported states on homes, farms, industry and infrastructure. Inspect combined hazards on Low. Repair, replace and reload five times without stale effects, hidden overlays or resource growth. |
| T10 | Everyday life and production. Refine livestock, workers, energy, freight, fishing and other visible production cues where backed by game state. Finish any T6 berth or crane gaps. | Inspect operating, paused, starved, storm and restored scenes. No false production, route clipping, disappearing state cues or simulation divergence on speed and quality changes. |
| Storm water · before T11 closeout | Show standing water over every plot where `S.awash(st, t)` holds, even at equality. Seat buildings in the water. Inspect actual renders on both maps on Low, Balanced and High with independent review **before** filtering badges. | Check play distance, pause, reload, protection, recession, permanent loss, seams, depth, picks and dry idle cost. Then omit only awash from island badges. Exercise mixed causes, stale badges, repair and reload. Keep site and tile explanations intact. Publish this gate first. |
| Cluster light · before T11 closeout | Replace the two generic pulses with light travelling through members and a brief outline. Use real combo events once per milestone. Formation is three, then five under `S.CLUSTER_AT`. Preserve sound and simulation. | Inspect real events and renders including mergers, simultaneous groups, pause, reload, reset, reduced motion, large linked groups and Low. Check readability, picks, cleanup and idle cost independently. Publish before resuming T11. |
| T11 | Efficiency and transfer rehearsal. Address measured bottlenecks, review quality transitions and audit every Morgan addition. | Run the full comparison matrix and a clean transfer build with preview assets absent, including both new gates. Exercise both outputs, save compatibility and all browser checks. Record remaining hardware gaps explicitly. |
| T12 | Rocket assembly and launch cinematic, last visual change. Refine stages, ignition, exhaust and departure. | Check every supported build stage, abort or interruption where supported, launch, pause, replay and reload. No lingering effects, lost controls or new stalls on Low or Balanced. |
| T13 | Final acceptance for the demo. Sync Morgan and finish the state changes and four-island sweep. | Rehearse the transfer. Verify rules, gallery, browser, readability, desktop evidence and hosted revision. Report SHAs and limits, then freeze the preview until Morgan confirms transfer. |

## Transfer into Morgan

Use the [tested demo manifest](demo.md#transfer-manifest) as the authoritative file list. Use a clean tree derived from the reviewed Morgan SHA. Apply selected source changes by intent. Never merge the whole preview branch. This manifest is for rehearsal and the eventual maintainer handoff only.

Leave notices and interface work to Morgan, including issue #119. Preserve Morgan's tape and journal insertions in build.js and the decision pin retirement on `resolved` in `drainEvents`, verified at Morgan `d2c9392`. The only interface exception is the island badge filter above.

- Carry renderer changes in src/view.js and src/ground.js plus src/coast.js, src/kit.js, src/habitats.js, src/harbor.js, src/site-events.js, src/arrivals.js and src/works.js. Carry build.js module insertion and production removal of the studio marker. Review shared view.js hunks against current Morgan. Keep Morgan's src/page.html and interface code. Check for any necessary canvas hooks separately.
- Carry relevant renderer assertions from tools/check-budget.mjs, check-events.mjs, check-homes.mjs and check-pips.mjs after review. Preserve Morgan's interface tests. Optional development kit includes the build.js gallery path, corresponding package scripts, tools/gallery.js and tools/verify-gallery.mjs. For verify-coast, crossing, harbor, joins, rail, vegetation and vessels use production HTML through PREVIEW where supported and verify compatibility before transfer. Keep tools/compare.mjs preview-only until its historical preview dependency is removed.
- Exclude preview.html, tools/preview.mjs, .github/workflows/render-preview.yml, AGENTS.md, all review images, study pages with image links, generated builds, captures and preview-specific publishing or storage changes. Transfer text-only notes selectively.
- Rehearse npm run build, npm test and LANES=4 npm run check in the clean tree without excluded files. Boot dist/index.html and dist/Tidefall.html, test a Morgan save round trip, confirm no missing modules or review asset requests and record the exact transferred file list. Never push the rehearsal branch.
- The optional QA drivers `tools/verify-readability.mjs` and `tools/verify-pacing.mjs` take `MORGAN` and `PREVIEW` paths to separately built portable games. Use `dist/Tidefall.html` for the candidate in a rehearsal. Neither needs a historical checkout of preview.html. Keep reports under ignored `dist/`. Preserve the matching game source, including its UI, in both builds.
- Keep the launch model, assembly pose, boarding transition, camera and plume lifecycle together in src/view.js. The optional gallery calls `startLaunch(st.pad)`. Run `tools/verify-flood.mjs`, `verify-clusters.mjs`, `verify-efficiency.mjs` and `verify-launch.mjs` against the clean production output via `PREVIEW`. Use `tools/verify-transfer.mjs` with `TARGET` pointing at the clean dist directory to check both files against stock including journal entries, sea depth and partial withering. Keep Morgan’s src/tape.js, src/journal.js and replay tests on the stock side of the manifest.

## T6 verification ledger · 18 December 2026

The waterfront started at `fc6721e`. The recovered review starts at `56955ff`, including `4219526`, `14ca7db`, `67cc0c9` and the finished merchant in `2839839`. Fetched Morgan `870831475c43149e5824d244df56676f0e303e8a` was already integrated. No new content or state IDs. Built Morgan separately from that exact revision. The hosted index for `56955ff` matched the local build byte for byte after the deployment title and storage substitutions.

On native Chromium with ANGLE OpenGL on RTX 3070, Lone Island 3645 and Spine 505 passed 111 harbor views with 111 picks and 48 merchant views with 24 picks over Low, Balanced and High. All 6,234 motion samples cleared obstacles, with a maximum step of 0.149 per 50 ms. Independent inspection covered wall and rail clearance, sails, wrecks, storm recovery, inundation and occupied berths. Recheck during-voyage construction in T10. The berth test adds the obstruction before the first render of a restored call.

Six terrain views, 18 directed river edges and 18 terrain picks passed. The gallery passed 174 stages and 577 variants with 25 geometries and 11 textures on all five returns. The regenerated standalone matched the starting revision on all seven Balanced camera counts. At 1440 × 900 the normal 90-site fixture used 465 draws and 170,858 triangles. Rules and the twelve gameplay fingerprints passed. Local images and counters are under `dist/roadmap/`. Integrated laptop measurements are pending.

### Gameplay comparison at 56955ff

Run `CHROME=/usr/bin/chromium NATIVE_GL=1 MORGAN=../exodus-rm6-morgan/dist/Tidefall.html node tools/verify-readability.mjs`. Use a separate matching production build for MORGAN. The review captures remain in the QA worktree under ignored `dist/readability/`.

- Per build, 64 frames and 100 real browser picks split evenly between Balanced mouse at 1280 × 720 and Low emulated touch at 915 × 380 DPR 2. Both seeds matched at play and close zoom, including an oblique view. Checked empty ground and the dock, home, farms and lab. Centers and both sides of the boundary agreed. On 3645 the inland camera sees 149 in front of 148. From seaward, 148 and 129 both select directly.
- Farm placement and upgrade labels agreed with the simulation before and after building (101 to 98 on 3645, 79 to 76 on 505). The blocked preview, selection, wreck status, 13 and 16 surge markers, 26 and 27 course markers and the trading dock matched. On 505 touch, the temporary wreck reward crosses a crew badge in both games. It clears before the occupied preview.
- Reviewed the 18 terrain, find and resource examples per map at opposite angles without hover. The cache at 132 and uranium at 153 on 3645 and the coal at 79 on 505 need an orbit in both games. Shoals and the green uranium fragments remain small. Check resource contrast at play distance in T7.
- Four browser lanes passed all 52 checks in 136 seconds. The first steel notification needed the suite's independent retry. The short full-resolution 4× run on 3645 measured 479–483 draws, 173,030 triangles and 9.50 ms script per frame over 357 frames. See below for frame intervals on the separate 720p orbit.

### Desktop timing and reproducibility

Readability checks and the recovery audit shipped in `82e3b89`. The served HTML matched after deployment substitutions. Only tests and text changed from the measured `56955ff` game. Use a fresh output directory for each experiment. If interrupted, `RESUME=1` skips completed samples for an identical pair of files and driver. `SMOKE=1` runs a separate four-second sanity check.

```sh
export CHROME=/usr/bin/chromium NATIVE_GL=1
export MORGAN=../exodus-rm6-morgan/dist/Tidefall.html
PREVIEW=dist/Tidefall.html OUT=dist/roadmap/pace node tools/verify-pacing.mjs
```

Each run uses a fresh context and full 1280 × 720 drawing buffer at DPR 1. Seed 3645 follows the dense benchmark order. After a four-second orbit to warm the renderer, start the clock at 1×, place the 90th site (substation on 206) at six seconds, clear the tool at twelve and start a storm at 24. Sample the counters at 33%, 80% and 98% of the orbit. Measure consecutive animation frame timestamps for 60 seconds. Save and reload five times after timing. The middle round reverses the order of the two builds. No simultaneous browser suites.

Native Chromium, ANGLE OpenGL ES 3.2 on GeForce RTX 3070. All twelve runs completed 240 ticks with the same build on the same tile. The median interval was 16.7 ms in each run. Both storm samples agreed. The last column gives geometries and textures on **each** of five reloads in all three runs.

| Build and tier | p95 ms in run order | Stalls >50 ms | Fair draws / tris | Storm draws / tris | Reload counts |
| --- | --- | --- | --- | --- | --- |
| Morgan Low | 16.8, 16.7, 16.8 | 1, 0, 0 | 586 / 136384 | 603 / 142728 | 272 / 10 |
| T6 Low | 16.8, 16.8, 16.7 | 0, 0, 0 | 478 / 171026 | 494 / 177250 | 267 / 10 |
| Morgan Balanced | 16.8, 16.7, 16.8 | 0, 0, 0 | 588 / 138316 | 605 / 144660 | 274 / 10 |
| T6 Balanced | 16.7, 16.7, 16.8 | 0, 0, 0 | 480 / 172958 | 496 / 179182 | 269 / 10 |

The preview saves 109 submissions in the storm but adds 34,522 triangles on either tier. Treat secondary geometry as an optimization candidate. The desktop is near its 60 Hz frame limit. Integrated laptop performance remains unverified and blocks T13 sign-off.

## T7 · The opening settlement

Baseline `d35d4e7`, Morgan `8708314`, regenerated standalone `preview-0114b734d96c`. These are scripted game-time observations following [Morgan's playtest](../playtest.md), with normal weather, no developer grants and a fresh save for each run. They cannot measure human hesitation. The first tree and cottage use browser input. Subsequent actions use the simulation with actual costs, placement lighting, site picks and 0.25-second ticks. Decisions take the first available option. Visual time is sampled between actions.

| Game minute | Lone Island 3645 | Spine 505 |
| --- | --- | --- |
| Opening | Fell forest 80. The clearing takes a red-roof cottage. Its footprint is blocked for a farm after construction and reload. Four residents. | Fell forest 113. The same save check passes. The nearby find grants Carpentry. Four residents. |
| 5 | Nine sites, 18 people, 143 food. Rows on 65 border the river and pond. The wheel on 96 powers the lab on 95. | Nine sites, 18 people, 95 food. Farm 112 borders the pond. The wheel on 65 powers lab 66. View from the opposite bank to see the lower sites. |
| 15 | Twelve sites, 25 people. The first home becomes a block at 511.75 seconds, distinguishable beside the low farm and cottages. | Fourteen sites, 33 people. Home upgrade at 733.75 seconds. A second pasture and extra crop rows fit beside the built plots. |
| 30 | Twelve sites, 25 people, 171 food. The quarry at 98 is full. | Fifteen sites, 31 people, 126 food. The lab and quarry are full and the camp at 78 has nothing in reach. |

- The two 1280 × 720 Balanced runs against the separate Morgan game and the candidate Low runs agree on all recorded gameplay values, 7 and 6 decisions, first upgrades and 25 and 31 site picks. Felling, housing, pasture, wheels, food, labs, camp, store, quarry and dock use the current rules. Both games need a different bearing for Spine sites 114, 78, 132 and 151, checked from yaw 3.69. Some raw canvas captures on either game have transparent surroundings before compositing.
- The independent field probe found six bounds failures on the baseline. At levels two and three the farm reached 0.9119 and 1.0309 beyond a center-to-edge distance of 0.8660. The pasture reached 0.9261 at level three. With a fixed plot, an additional silo and roof vents, those reaches stay at 0.7930 and 0.7124 for the two plots at all tiers of construction. Both maps passed all 12 geometry checks and 24 picks. The smaller footprint exposes level marks and leaves daylight between crops and fence.
- Fish have dark backs, silvery flanks and forked tails. Full and thinned schools retain two instance batches. The new spring has a stone lip and shallow rim. Banded caches read against the forest. Surveyed uranium follows three slopes of an unbuilt peak. The gallery now places this seam on a mountain. Hidden seams still depend on research.
- Repeated T6's 64 matched views and 100 browser picks per build. Both maps passed placement, selection, status, route, forecast, touch and oblique checks. Rules and fingerprints passed. All 174 stages and 577 variants passed after correcting the new shoal test to use the gallery's default healthy condition. All five gallery returns held at 27 geometries and 11 textures. The two shared fish buffers replace the generic stock in schools. Six join views, 18 directed river edges and 18 picks passed. At 1440 × 900 Balanced, the 90-site normal view stayed at 465 draws and fell from 170,858 to 167,978 triangles.
- Local captures and data are under `dist/t7/` and the isolated playtest tree's `dist/morgan/`. For transfer carry the field refit, stock and deposit changes in src/view.js. Keep the uranium fixture and shoal assertions in the optional studio. Both tools/verify-opening.mjs and tools/verify-fields.mjs accept PREVIEW pointing to the production portable build. The visible distance of small finds still depends on the viewing angle. The integrated laptop check remains open.
- All 52 browser checks passed in four lanes in 133 seconds. Desktop orbit measurements follow in the next checkpoint.

### T7 desktop results · 3dbbd08

Both served builds matched. Same T6 orbit, GPU, DPR, seed and tiers. All twelve runs had a 16.7 ms median. Low p95 in order was 16.8, 16.7, 16.8 ms on Morgan and 16.8, 16.7, 16.7 ms on the preview. Balanced was 16.8, 16.8, 16.8 ms and 16.8, 16.8, 16.7 ms respectively. One stall over 50 ms on Morgan Low's second run and none elsewhere. Morgan counters matched the T6 table. Preview Low used 478 draws / 168,146 triangles in fair weather and 494 / 174,370 in the storm. Balanced used 480 / 170,078 and 496 / 176,302. Five reloads held at 268 geometries on Low and 270 on Balanced with ten textures on both. The separate full-resolution 4× sample took 8.00 ms of script per frame across 359 frames at 479–483 draws and 170,150 triangles.

## T8 · Holding back the sea

Starting preview `3dbbd08`, Morgan `8708314`, candidate `preview-62128283f722`. Compare `dist/t8/pre/` and `dist/t8/sync/`. The independent probe saw 17 failed assertions per map on the starting build, including missing new state cues. At the crest, reloading while paused left the visible sea at 0.278 world units. A forecast ring could sit underwater. Placing a platform where the sea had taken a farm left empty water even after reload.

- Sea height now starts from the saved surge plus base sea level. The long-term trend uses only base level. The blue forecast still shows potential exposure. A single batch of broken white crests moves inside the forecast only where `S.awash` is true. A submerged dry site keeps its protective mask. Water gauges on masonry lose ticks as the sea covers them. The near-term tint follows the connected rise forecast.
- Permanently lost land goes darker and clears its shore, crops and crest marks. Empty decks follow the surface on newly flooded ground as well as native sea. The existing oil and shoal visuals can survive the original land changing to open water. New marsh clears the wet tint and gains the same warning and protection meshes as other land.
- At 1280 × 720 on the RTX 3070, Low and Balanced passed 88 captures, 328 terrain picks and six reloads per map. Follow farms 129 and 148 on Lone Island, 176 and 193 on Spine. At warming 56 the unprotected side warns first. Watch the crest, pause and reload, then let it recede. Raise the sea to 1.35, add a platform, overtop the wall with a second storm at 1.95 and permanently lose the walled plot at 2.32. The turbine, empty deck after removal and reclaimed ground survived their respective reloads. The checks include ray tests against actual wall masonry and restoration from shallow sea 165 or 223.
- The first rapid capture pass showed partial frames on both the earlier and new renderer. A one-pixel synchronization in the disposable test contexts eliminated the gaps in the repeated flood sequence. The opening diagnostic still matched Morgan's recorded game values, decisions and picks. No runtime readback was added.
- Transfer the wave mesh in src/coast.js with its lifecycle, sea height, deck and ground mask changes in src/view.js. The optional tools/verify-flood.mjs accepts PREVIEW. The simulation, save format and interface are unchanged. The integrated laptop check remains pending.
- Rules and fingerprints passed. After the combined test process exited with signal 15 during browser startup, the isolated four-lane rerun passed 52 checks in 110 seconds. The gallery passed 174 stages and 577 variants with five stable returns at 28 geometries and 11 textures. Coast, crossing, harbor, joins and the T6 matched readability matrix passed. The 90-site Balanced comparison stayed at 465 draws and 167,978 triangles.

### T8 desktop results · 8ba50c1

Both hosted outputs matched the deployment substitutions byte for byte. Eleven samples survived the restart. The resumed browser first used SwiftShader, so that sample is excluded. With the desktop display available to Chromium the final run used the same ANGLE OpenGL RTX 3070 backend as the first eleven. The complete native series is in `dist/t8/native/`, verified against the original production hashes. Same seed, DPR, orbit and counts as T7 except where noted.

- All twelve medians were 16.7 ms. Low p95 was 16.8 / 16.8 / 16.8 ms for Morgan and 16.7 / 16.8 / 16.7 ms for T8. Balanced was 16.8 / 16.8 / 16.8 and 16.8 / 16.8 / 16.7 ms respectively. Morgan's third Low run saw two stalls over 50 ms and 239 ticks. All other runs recorded 240 ticks and no stalls.
- In storms Low used 495 calls and 175,540 triangles, Balanced 497 and 177,472. Five reloads held at 269 and 271 geometries respectively with ten textures. Full resolution 4× took 7.12 ms of script per frame across 361 frames. Integrated laptop measurements remain pending.

## T9 · Contamination and recovery

Recovered from `8ba50c1` with Morgan `8708314` unchanged. Carry the shared marks, production predicates and broken parts in src/works.js together with src/view.js. The gallery fixtures and tools/verify-recovery.mjs are optional. No changes to costs, production, storage, tray, cards or menus.

- Black and gold bands mark the dry land pollution threshold, scars and waste. A pair of striped boards marks active treatment, with flat panels between track approaches on the railway. A permanent scar keeps its cracked surface and warning after treatment. The idle gate has paired white slats. Homes, agricultural sites, works and pumps leave distinct remnants. Repair while paused refreshes the status and windows without waiting for the visual clock.
- Independent review identified hidden bands on walled ground, signs on a working railway and a farm's buried level marks. The revised diagnostics place walls and track using the game rules. A shortage can precede the first production tick and power warnings can mask depleted ore. Both now stop the relevant effects even if staffing is positive.
- At 1280 × 720 on Low and Balanced, `preview-9f6686842067` passed 34 captures, 316 picks and six reloads per map. See `dist/t9/wall/`. On Lone Island 3645 follow home 148, farm 129, kiln 130 and pump 111. On Spine 505 follow 100, 101, 84 and 102. Crest warnings and stripes coexist. In the sloping rail view one cleanup panel can sit behind the grade. The temporary find reward crosses the view on both builds.
- The first resource comparison mixed Low-only reloads with returns from Balanced. Repeating the same quality changes each time gave five identical results of 110 geometries and ten textures on Lone Island and 136 and eleven on Spine. The matched Morgan comparison passed 64 views and 100 browser picks per game, including touch, oblique views and shared edges. Local review is under `dist/t9/matched/`.
- Rules and twelve fingerprints passed. The four-lane suite passed 52 checks in 114 seconds and the gallery passed 174 stages and 579 variants with five returns at 31 geometries and 11 textures. Six join views, 18 directed river edges and 18 picks passed. The initial combined command stopped with signal 15 after the rail samples. Both Balanced routes passed independently with 2,085 clear motion samples. The 90-site normal view changed from 465 draws and 167,978 triangles to 466 and 168,842. The increase is one shared idle batch. Desktop timing follows separately. Integrated hardware is pending.
- After the level mark adjustment, pips, walls, water, events and render passed again. The 4× desktop sample took 6.60 ms of script per frame over 360 frames.

### T9 desktop results · a6e57a6

Both public builds matched. The twelve native RTX 3070 runs used the same 720p workload at DPR 1. Every run recorded a 16.7 ms median, zero stalls over 50 ms and 240 ticks. Morgan p95 was 16.8 / 16.7 / 16.7 ms on each tier. T9 Low was 16.8 / 16.7 / 16.8 and Balanced 16.7 / 16.8 / 16.8 ms. Low used 480 calls / 169,154 triangles in fair weather and 497 / 176,692 in storms. Balanced used 482 / 171,086 and 499 / 178,624. Each reload returned 271 geometries on Low and 273 on Balanced, ten textures on both. Morgan counters matched T6. See `dist/t9/pace/`. Laptop evidence remains open.

## T10 · Daily work and transport

Baseline `a6e57a6`, Morgan `8708314`. Carry the changes to src/harbor.js, src/works.js and src/view.js together. Optional drivers are tools/verify-life.mjs and tools/verify-production.mjs, plus the updated train injection in verify-rail.mjs, harbor and vessel probes and the gallery's depleted, passenger and mixed states. No new rule flags or save fields. Test images are local in `dist/t10/`.

- On 3645 the opening worker walks from 80 to 65. On 505 follow 113 to 112. The path climbs from the low side and stops on drone research. The independent probe found concealed feet, workers walking to rubble and animals on the rails. Both Low and Balanced now show commuters. Low omits off-duty crowds and reduces the number of walkers. All 40 sampled high-side crossings had zero burial. The fresh opening runs retained the first upgrades at 511.75 and 733.75 seconds and all 56 site picks.
- The six cattle and sheep graze in distinct spaces and follow a compact pasture beside a railway. Thinning leaves two, and pausing freezes the poses. The minimum animal centre clearance was 0.4567 units over 1,200 poses per map and tier. Follow 69–54–40 on Lone Island or 100–83–67 on Spine. The same route carries coaches, wagons or both according to liveTrack. A supply outage stops the warehouse service. These scenarios passed 28 captures.
- The dock winch lifts a striped barrel. A drum and pennant distinguish its upgrades beside the railway. The tower crane lifts a strapped load. A crew without a shoal now lowers the sail. Merchant detours preserve the original event and course marks. Work directly under the hull can still cause immediate displacement. A ship at anchor moves to the nearest open berth when obstructed. The GPU probe checked 66 views, 42 picks and 7,851 motion samples on three tiers with no collisions and at most 0.149 units per 50 ms. Inspect `passing-detour`, `departure-detour` and `displaced` in the local vessels folder.
- A reserved input now darkens the kiln before the next tick. The coal pit goes idle when empty even under a power warning. A partially powered iron mine keeps winding at its working rate. During calm the turbines and wire lights stop. During a storm the turbines turn 1.5 times as fast. The light shows both connected towers carrying power, since the rules give throughput per tower and no edge breakdown. Wire endpoints follow the tower insulators. The 32 production frames agree on gameplay at matched ticks across 1×, 2× and 4×, pause and quality changes.
- The close reload camera gave inconsistent counts on Lone Island. With the same wide camera on all five reloads every old line buffer was disposed. Both tiers held 143 geometries on 3645 and 157 on 505 with ten textures. The native gallery passed 174 stages and 582 variants at 31 geometries and 11 textures on every return. The matched Morgan suite passed 64 views and 100 mouse and touch picks per game. The empty Balanced normal view fell from 111,252 to 109,332 triangles. The 90-site normal view went from 466 draws / 168,842 triangles to 468 / 169,130. Laptop timing remains pending.
- The combined run received signal 15 after finishing the life, trader, gallery and readability tests. The separate reruns passed all 52 browser checks in 96 seconds, 123 harbor views and 111 picks, 105 rail views and 108 picks, including 6,255 clear train samples. Rules and twelve fingerprints passed. Native 4× used 480–485 calls and 169,802 triangles with 6.08 ms of script per frame across 360 frames.

### T10 desktop results · 0ba76eb

Both public files matched the local build after deployment substitutions. At 720p DPR 1 on the RTX 3070, each of the twelve runs took 240 ticks and had a 16.7 ms median. Low p95 was 16.7 / 16.8 / 16.7 ms for Morgan and 16.8 / 16.8 / 16.8 ms for T10, with one stall over 50 ms apiece on run two. Balanced had no stalls, Morgan 16.7 / 16.7 / 16.7 and T10 16.8 / 16.8 / 16.7. T10 Low used 482 calls / 167,786 triangles and 499 / 175,324 in storms. Balanced used 482 / 169,442 and 499 / 176,980. Five rebuilds held 273 geometries and ten textures on both tiers. Morgan counters matched T6. See `dist/t10/pace/`. Laptop timing remains pending.

## T11 · Efficiency and transfer rehearsal

Started from `0ba76eb`. Morgan `870831475c43149e5824d244df56676f0e303e8a` is an ancestor. The simulation and audio match byte for byte. No added or renamed state or unit IDs since the T6 audit. The gallery derives the 127 levels of 45 building types from DEFS. The same 48 technologies, 12 resources and 23 events feed both games. Local samples are in `dist/t11/`.

- The dense profile led to the tree rows, farms and outer shelf. Omit hidden caps, keep the floor and use six-sided trunks in the plantations and engineered groves. A shared flame material replaces the private rig flare. Live fire, slick, sheen and plume instances send only the filled part of each buffer. Cleared pools skip upload. Release the shadow target on Low and dispose both resources when hover or selection links clear.
- The detached rehearsal starts at the Morgan SHA above. Its entire change list is build.js, src/view.js, src/ground.js, src/coast.js, src/kit.js, src/habitats.js, src/harbor.js, src/works.js, tools/check-budget.mjs, tools/check-events.mjs, tools/check-homes.mjs and tools/check-pips.mjs. Stop build.js before the optional gallery branch. Keep Morgan's HTML, audio, simulation, package, storage and interface assertions. The only local dependency link supplies installed packages. No preview entry, gallery, publishing workflow or review files are needed.
- Keep tools/verify-efficiency.mjs and tools/verify-transfer.mjs on the preview for validation. Run the latter with MORGAN pointing at the stock portable game and TARGET at the clean dist directory. It serves the installed Three r128 to the network build, substitutes empty font CSS and rejects unexpected requests.
- Native Chromium on RTX 3070, 1440 × 900, matched 21 camera pairs across Low, Balanced and High. At normal distance Lone Island 3645 dropped from 109,332 triangles to 106,632 and the 11-site settlement from 123,636 to 119,314 on Balanced. At 90 sites Low fell from 167,474 to 157,984, Balanced from 169,130 to 159,640 and High from 169,118 to 159,628. Calls held at 468, 468 and 467 respectively. Inspect `compare/`, `extra/` and the nine tiered farm and woodland renders in `portraits/`.
- On T10 a fire, spill and storm cloud transmitted 156,640 bytes every frame, including after clearing. The new efficiency probe deliberately failed there. T11 sent 1,820 bytes on both active frames and zero on all three clear frames, including reactivation. On both maps five hover, selection and High–Low–Balanced cycles released each owned buffer, material and shadow target. Returns held 104 geometries / ten textures on 3645 and 108 / eight on 505. Five hazard rebuilds returned 111 / nine and 137 / ten. Balanced shadows reappeared. No new gaps at crop bases or shelf joins.
- The matched gameplay rerun after a process interruption passed 64 views and 100 picks per build. The opening routes retained upgrades at 511.75 and 733.75 seconds and 56 picks. Active and cleared status, route and terrain checks matched on touch and mouse. The same transient wreck reward crosses the scene. Coast, production, workers, livestock, 24 field picks, six join views, 18 directed river edges and 18 join picks passed. The gallery passed 174 stages and 582 variants with 32 geometries / 11 textures on five returns.
- Both trees built and passed the rules and twelve game fingerprints. Stock v13 saves with a level-two wreck resumed in each clean output. Repair, advance, save, load back into Morgan and advance again passed for index.html and Tidefall.html. All six module texts matched, with no unexpected requests.
- The preview passed all 52 native browser checks in 100 seconds. The clean native suite passed 51/52 in 104 and 112 seconds. The stock research check can read another discovery before the Pub unlock, and the tray check can read the previous tab list. Both also failed in isolation on unmodified Morgan. The clean tree passed both unchanged in a separate run including one tray retry. In both trees the captured follow-up frame shows Commons and Pub. No card, tray, menu or interface test edits. The 4× native sample ran 360 frames at 6.12 ms of script per frame and 480–485 draws / 160,312 triangles.

### 18 December recovery and storm water

Resumed at `1bec5e192cfcc979bebc5b88be8ce109fb766064`, matching origin preview. Both public games match its production files after the two Pages substitutions. Morgan `870831475c43149e5824d244df56676f0e303e8a` is integrated. No incoming IDs or asset changes. The interrupted software suite has no final result. Repeat clean validation with both new gates before rocket work. The desktop probe confirms native ANGLE OpenGL on RTX 3070. Real integrated laptop results remain pending.

- Carry the storm batch from src/coast.js and its src/view.js lifecycle, indicator heights and island badge mode together. Carry the revised storm assertion in tools/check-events.mjs. Keep tools/verify-flood.mjs optional with PREVIEW pointing at the portable build. No change to simulation, sound, saves, selection, cards or notices.
- At equality the ocean can still be below the grass. The connected surface sits 0.095 above the simulation waterline with ripples in world coordinates. Open sides fade into the animated sea. Interior faces collapse along shared edges. The load path recreates the water while paused. It adds one draw only when plots are awash. The instance, edge and crest buffers stop uploading at rest.
- See ignored `dist/storm/{baseline,pre,shore,post}/`. Independent review saw water around farm buildings on both maps before badge filtering, including Low, Balanced and High at play distance. The old badge covered the barn. A second pass softened the exposed sides. Before and after filtering, 156 views and 588 picks passed per pass on Lone Island 3645 and Spine 505. The last pass included 16 reloads. Check 129 beside 148 on Lone Island and 176 beside 193 on Spine. The walled plot stays dry until overtopped. Water clears on recession and land loss. No stale mask, forecast ring below water, or upload while paused or dry.
- The map skips the awash explanation and avoids a false crew shortage from workers automatically released during the surge. Hover, site and ground explanations still report flooding. An awash kiln without timber and a wrecked farm retain their actionable badges through paused reload. Restocking and repair clear both. On Spine the transient Renowned reward overlaps the first kiln shot. Both badges are clear after reload. Morgan's notices and colony alerts remain untouched.
- Standalone `preview-329a0cf9396d` passed the rules and twelve fingerprints, seven focused browser checks, the matched 64 views and 100 mouse and touch picks per game, 90 coast picks, 18 directed river edges and 18 join picks. Native gallery passed 174 stages and 582 variants, returning 32 geometries / 11 textures five times. Balanced at 1440 × 900 holds 468 draws and 159,640 triangles for the dry 90-site comparison. Full 4× ran 359 frames at 7.12 ms script with 480–485 calls and 160,312 triangles. Record the longer 720p desktop runs separately.

### Storm desktop results · 011382d

Both hosted games matched their local production builds. The paired 1280 × 720 DPR 1 series in `dist/storm/pace/` used native ANGLE OpenGL on the RTX 3070, Lone Island 3645 and the T6 orbit. All twelve one-minute samples had a 16.7 ms median, 240 ticks and the same 90th site on 206. Morgan `8708314` held p95 at 16.8 ms throughout with one stall over 50 ms on Low run one and Balanced run two. Morgan counters matched T6.

| Preview tier | p95 ms | Stalls >50 ms | Fair draws / triangles | Storm draws / triangles | Geometries / textures on all five reloads |
| --- | --- | --- | --- | --- | --- |
| Low | 16.7 / 16.8 / 16.7 | 1 / 0 / 0 | 482 / 158296 | 500 / 166068 | 275 / 9 |
| Balanced | 16.7 / 16.7 / 16.7 | 0 / 0 / 0 | 482 / 159952 | 500 / 167724 | 275 / 10 |

The sheet and its edge masks replace no game state. Real integrated laptop pacing is still unmeasured.

### Cluster light · from 011382d

Morgan `8708314` emits `combo` at formation (three members) and tier two (five), comparing each group to its highest overlapping predecessor. Keep those events, multiplier text, notices and sound unchanged. The renderer only consumes the emitted membership, including remote sites reached through storehouses.

- For transfer keep src/view.js's event call, pulse ownership, world cleanup and frame update together. The shader travels along the group's longer axis and leaves the outside edges bright as the inside fades. It never draws a path over nonmembers. The fifth site adds glints. Pausing freezes the light. Reduced motion uses a stationary outline. Each active group adds one draw, without an island-wide postprocess. The mesh releases its geometry and material on expiry, invalidation, merge and reset.
- Review found that a rebuild could reform a village on the same tiles between frames. Check site identity in addition to tier and membership. The updated test demolishes and replaces the third home without an intervening frame. Storehouse placement can also trigger a village and a field group together, or merge three separate streets into one twelve-home town. There is no extra celebration at four. Morgan's simultaneous multiplier text can briefly overlap. Leave those notices with Morgan.
- Optional driver tools/verify-clusters.mjs accepts PREVIEW and OUT. Use BASELINE=1 with the previous game. The inland camera on Spine hit peaks 189 and 172 in front of homes 188 and 171 on the old game. Both comparisons now look back from yaw 3.69. The final driver also waits for a pixel readback when capturing frames without the light. No runtime readback.
- On both maps with native Chromium on RTX 3070 at 1280 × 720, the final standalone `preview-6591106c1b2c` passed 94 captures, 102 terrain picks including both sides of a boundary, and 70 real events with matching sound calls across Low, Balanced, High and reduced motion on Low. See `dist/cluster/final/`. Compare the homes at 219 and 187. Independent review prompted a brighter final rim. The three-home outline on Low changed 496 and 758 pixels relative to hiding the mesh at the same pose. Paused age held, and reset, expiry and reload left no light or owned buffers. The matched Morgan matrix passed 64 views and 100 mouse and touch picks per build. Rules, fingerprints and seven browser checks passed.
- During the initial celebrations the 1440 × 900 Balanced dense fixture used 474 draws and 160,688 triangles against 468 / 159,640 on the earlier build. Use `SETTLED=1` for the preview-only comparison tool's additional 3.2 s camera. All seven settled views matched the baseline counts, including 467 / 159,628 at normal distance with 90 sites. A separate full-resolution 4× sample ran 360 frames, 6.87 ms script per frame, 480–485 calls and 160,312 triangles.
- The gallery passed 174 stages and 582 variants with 32 geometries and 11 textures on each of five returns. The first synchronized baseline run was interrupted by signal 15. The repeat passed all eight map and mode combinations in `dist/cluster/synced/`. Longer pacing and integrated laptop measurements are separate gates.

### T11 combined rehearsal · e9b929e

Built a new detached tree `exodus-rm11-gates` on Morgan `870831475c43149e5824d244df56676f0e303e8a`. Applied the twelve-file manifest above from `e9b929ed2462592cab3aa726f37c57865cba73df` through the production part of build.js. Rechecked the eleven other files byte for byte against the preview. The stock HTML and interface tests, audio, simulation, save code, package and publishing settings remain Morgan's. Neither game build needs gallery or preview files. Both published games at e9b929e matched after deployment substitutions.

- Both builds passed rules and twelve fingerprints. On Chromium with native OpenGL, four lanes passed all 52 checks in 138 s on the preview and 104 s on the clean tree. The preview's unchanged audio check retried a 0.957 storm peak. The clean tree retried the stock research card check. Both passed the suite's isolated retry. These complete the interrupted clean-browser gate on the combined code. The discontinued software-only run at 1bec5e1 has no result.
- Both clean files loaded, repaired and returned the damaged level-two site to the stock game, which resumed. No unexpected module requests. The clean portable output repeated the 156 storm views, 588 picks and 16 reloads, 94 cluster renders, 102 picks and 70 sound calls. Rechecked the unmodified game against the clean build on both maps at mouse and touch sizes, 64 views and 100 picks each. Both display the Morgan SHA because the rehearsal is uncommitted.
- All 21 settled camera counts matched 1bec5e1 at 1440 × 900. Normal dense Low, Balanced and High used 467 calls with 157,972 / 159,628 / 159,628 triangles. Five tier and hover cycles held at 104 geometries and ten textures on Lone Island and 108 and eight on Spine. Active effect uploads stayed at 1,820 bytes and cleared to zero. See `dist/t11-gates/` and `dist/cluster/pace/`. Issue #119's decision-pin change is still absent at the reviewed Morgan SHA.

Native 1280 × 720, DPR 1, ANGLE OpenGL on GeForce RTX 3070, same T6 orbit on 3645. All twelve 60-second runs completed 240 ticks with a 16.7 ms median and the same draw, triangle and five-reload counts as the storm series. The later stock and preview samples show more long frames. The desktop results cannot establish how the laptop performs.

| Build | p95 ms Low | Stalls >50 ms Low | p95 ms Balanced | Stalls >50 ms Balanced |
| --- | --- | --- | --- | --- |
| Morgan 8708314 | 16.8 / 16.8 / 33.2 | 3 / 1 / 2 | 16.7 / 33.3 / 33.3 | 0 / 1 / 2 |
| Preview e9b929e | 16.7 / 16.8 / 16.8 | 0 / 0 / 2 | 16.7 / 16.8 / 16.8 | 0 / 0 / 3 |

T11 desktop and clean transfer checks complete. The integrated laptop gate was later deferred to the Godot port.

### Morgan refresh · d2c9392

The text-only T11 checkpoint `7013150` matched both public games. From its merge base at `8708314`, Morgan `d2c939296e3e623b6beadefa4e2465dbfbdc7a86` brings PR #121 for issue #119. This closes the decision-pin item above. No new model, unit, technology, resource, terrain, upgrade or simulation event IDs. The rules file gains journal fields in saved notes. Keep Morgan's src/journal.js and its build insertion in both outputs, along with the studio-only path on preview. It is a stock module and adds no file to the transfer list.

- The combined `drainEvents` keeps Morgan's pin retirement on `resolved`, journal, first-of-kind cluster headline, sound and existing multipliers. Each real combo still starts the island light. Morgan's revised coach, seat text, research card and notices remain upstream-owned. No parallel implementation.
- Preview `preview-2285002e6a29` passed rules and fingerprints and all 54 checks in four lanes in 115 seconds. The stock notices test observed a pin during a decision and its removal after the answer. It also checked seats and first versus repeated news. The journal suite passed. Both game files retained the original journal entries when loading a stock wreck, rebuilding it and returning the save to stock. The matched readability runs against the new stock build passed 64 views and 100 picks per game. See `dist/morgan121/`.
- The gallery passed 174 stages and 582 variants. Repeated Low and reduced-motion cluster runs passed 42 renders and 50 picks. The Low flood run passed 52 views, 196 picks and 16 reloads including mixed badges.

### T12 assembly and flight · from 96fa7ff

Recovered the original `ebc85cd` work by applying the saved stash. Both it and the later pre-merge draft remain available. Both public files matched `96fa7ff`. The pad gains a service tank with each upgrade. The carriage follows actual deliveries, the bare frame supports components in any order and every eight extra seats add a visible cabin ring. The flight opens the service arms, lights the engine and lifts off through a spreading steam cloud. The camera chooses an open approach and returns to the player's saved view. Reduced motion holds a fixed angle.

- Checked Lone Island 3645 and Spine 505 on Low, Balanced and High. The independent review covered partial builds, seat rings, wreck and repair, paused and restored poses, both approaches and the ending. In `dist/t12/flight/` there are 234 canvas views plus HUD captures, 180 picks, all 32 module combinations per map on Balanced and 18 launches. The earlier build in `dist/t12/earlier/` supplied 72 matched Balanced views. A first draft made the canvas go blank on ignition. Preallocating the instance colours fixed it. The flight check rejects blank frames and WebGL errors.
- Boarding can be cancelled before confirmation. The committed outcome cannot be reversed. Flight pause and resume affect the animation alone. Returning a save, replaying and interrupting with a restored world leave no plume behind. The existing boarding control remains visible during flight as on Morgan. No interface or simulation files changed.
- For real-time flight, each build launched the same saved ship three times per map and tier in fresh contexts. Timed from confirmation through the ending for five seconds at 1280 × 720, DPR 1 on Chromium ANGLE OpenGL, GeForce RTX 3070. All 24 medians were 16.7 ms with zero stalls over 50 ms. The median p95 for 3645 Low / Balanced was 16.7 / 16.7 ms before and 16.8 / 16.7 ms after. On 505 it was 16.7 / 16.7 before and 16.7 / 16.8 after. The two longest candidate frames took 33.4 ms. Raw intervals are in `dist/t12/flight-pace/`. The separate 60-second orbit runs on the frozen renderer carry into T13. Integrated hardware remains pending.
- Preview `preview-080b64838b6f` passed rules and twelve fingerprints. All 54 browser checks passed in 104 s, including the suite's isolated retry of the unchanged toast check. A second set of interrupted launches with browser reduced motion enabled held the camera still while the ship rose. Gallery coverage passed 174 stages and 582 variants, returning to 32 geometries and 11 textures five times. Six terrain views, 18 river edges and 18 ray picks passed.
- Matched games passed 64 views and 100 picks each over both maps. Inspected resources, legal and blocked sites, selection, hazard edges, play and oblique views. The brief “An old wreck” message covers part of both games. No new visibility or picking failures. The seven Balanced cameras matched 96fa7ff on the empty island and settlement. The colony with a pad adds one draw and 120 triangles for both views. The full 3645 performance probe measured 481 plain / 486 shadow calls and 160,432 triangles at 90 sites, with 6.06 ms of script per frame.

### T13 acceptance · renderer at 5c86acb · 18 December 2026

From preview `1bec5e1`, shipped storm water and the map badge filter in `011382d`, cluster lighting in `e9b929e`, T11 evidence in `7013150`, the Morgan update in `96fa7ff` and the rocket in `5c86acb900eff4d2a1fe98301450711a5f36dafb`. The public index and standalone game matched 5c86acb byte for byte after the Pages title and storage substitutions. No further visual changes.

**Clean transfer.** Repeated from scratch in detached `exodus-rm13-clean` on `d2c939296e3e623b6beadefa4e2465dbfbdc7a86`. The only changes were the production part of build.js, src/view.js, src/ground.js, src/coast.js, src/kit.js, src/habitats.js, src/harbor.js, src/works.js and tools/check-budget.mjs, tools/check-events.mjs, tools/check-homes.mjs and tools/check-pips.mjs. The eleven files besides build.js matched 5c86acb exactly. No preview files or studio required. Morgan's journal, notices, simulation, audio, HTML, UI checks and publishing settings stayed intact. Neither the transfer nor a change to Morgan was published.

- Both production outputs loaded the stock save, repaired a damaged building, retained journal entries and returned the game to stock for play. Both trees passed the rules suite and twelve fingerprints. With four lanes the preview passed all 54 browser checks in 98 s. The clean tree passed all 54 in 107 s with isolated retries for Morgan's card and tray tests. No edits to either check. The decision pin cleared on resolution.
- Under `dist/t13/` the clean game passed 156 storm views, 588 picks, 16 reloads, 94 cluster views, 102 picks, 70 combo cues, 234 flight views, 180 picks and 18 launches. Six terrain views passed 18 directed river joins and 18 picks. Reviewed the waterline before and at threshold, protected and receding plots, travelling light and expiry, rocket assembly and ascent. The preview gallery passed 174 stages and 582 variants, returning to 32 geometries and 11 textures on all five rebuilds.
- Two matched runs ended on signal 15. The complete repeat in `dist/t13/synced/` passed 64 views and 100 mouse and touch picks per game across both maps, with 18 tile samples per map and input. Checked close and oblique views, placement boundaries, selection and route and hazard overlays. Both builds report d2c9392 because the clean transfer is uncommitted. No new ambiguity observed.
- Of the 21 settled comparisons to 96fa7ff, all 15 empty or early settlement views kept identical draw and triangle counts. Every dense view added one draw and 120 triangles. At normal zoom Low used 468 calls / 158,092 triangles and Balanced and High each used 468 / 159,748. In the transfer, active effect uploads were 1,820 bytes and returned to zero. Five quality and hover cycles held at 104 geometries / ten textures on Lone Island and 108 / eight on Spine.

**Desktop proxy at 5c86acb, before Morgan #124.** A single matched experiment in `dist/t12/pace/` used Chromium ANGLE OpenGL on a GeForce RTX 3070 at 1280 × 720, DPR 1. Three warmed 60-second orbits per game and tier on 3645 each ran 240 ticks with 90 sites, a build and a storm. All medians were 16.7 ms. The two storm samples agreed. Each reload count held for all five returns.

| Build and tier | p95 ms in order | Frames over 50 ms | Draws / triangles before storm | Draws / triangles in storm | Geometries / textures |
| --- | --- | --- | --- | --- | --- |
| d2c9392 Low | 16.7, 16.8, 16.7 | 0, 0, 0 | 586 / 136384 | 603 / 142728 | 272 / 10 |
| 5c86acb Low | 16.7, 16.7, 16.8 | 0, 0, 2 | 483 / 158416 | 501 / 166188 | 276 / 9 |
| d2c9392 Balanced | 16.7, 16.7, 16.7 | 0, 0, 0 | 588 / 138316 | 605 / 144660 | 274 / 10 |
| 5c86acb Balanced | 16.7, 16.7, 16.7 | 0, 0, 0 | 483 / 160072 | 501 / 167844 | 276 / 10 |

### T13 upstream refresh · b1fbede

At the release fetch, Morgan advanced from d2c9392 to `b1fbede4eed0cc6abd7c194cdb25fb94a12f6afe` in PR #124. The new run tape records gameplay calls and supports replay. Replay restores rebuild the same world and active play still drains game events. Kept the stock replay controls, tests and simulation wrappers, the original journal hook and the preview's gallery path. The portable preview isolates the new tape key just like its saves. Morgan’s archive runs on main pushes only. There is no new building, resource, activity or event ID and no new visual scope.

The saved tile fields `depth` and `wither` affect seabed height, water colour, shallow wave crests and the three meadow tints. Existing models and overlays consume the restored state. Extended the stock round trip to check both fields on every tile, including deep ocean and partially withered grass, plus inclusion of the tape module in both outputs. Both files passed through wreck, repair, journal retention and resume.

Preview `preview-7d3970d10f31` passed rules, twelve updated fingerprints, all 55 browser checks in 115 s including tape and notices, and 174 gallery stages with 582 variants. The matched run passed 64 views and 100 picks per build against stock b1fbede. In `dist/morgan124/terrain/` before and after images show deep and shallow water and the drying meadow at the same locations. All 271 tiles on each map retained the same depth, withering, height and paint key, including both intermediate tints. Checked the paused replay and 90 coastal picks.

## T7+ extension · [Tile events and fire](events.md)

Morgan 7195122 supplies tile decisions, fire and pasture changes. Run node tools/check-event-coverage.js at each sync. Carry this checker together with the text event matrix in development. Neither is a runtime dependency. Reopen the relevant T13 checks as each visual pass lands.

### T13 after island events

18 December 2026. Starting preview `a4c4263026fe5ae2256dd71f8470467661c73f46` already contained the local event plan `b0bde80` and merged Morgan #129 at `7195122`. The review of #130 brought Morgan to `11df3a2ef119c870a1974e44f14d1a50450722c3`. The [event ledger](events.md) records the two-degree return margin for early answers, the updated wildfire choices, the checks for #119 and the independent visual review.

| Preview | Shipped |
| --- | --- |
| `b14b7a9` | Morgan refresh, smoke through recovery, tended stands, spill and levee leak |
| `3c6e907` | Decisions on buildings, shore and open water |
| `ab79df5b502a70984af2abe7ce9e686355ca4f91` | Weather and strikes, standalone `preview-942f02ca6424` |

Both public outputs matched `3c6e907` and then `ab79df5` byte for byte after applying the Pages title and storage substitutions. The [preview root](https://morgan-vanv.github.io/ProjectExodus/slop/) also matched the latter build.

**Clean transfer manifest.** Both detached builds start at `11df3a2`. The following 14 files are the entire difference in the transfer tree. All thirteen files besides build.js match `ab79df5` byte for byte.

| Purpose | Files |
| --- | --- |
| Production assembly | `build.js` through the production outputs only, with journal and tape insertions intact and the studio marker removed |
| Terrain and scene | `src/view.js`, `src/ground.js`, `src/coast.js`, `src/kit.js` |
| Buildings and water | `src/habitats.js`, `src/harbor.js`, `src/works.js` |
| Decisions | `src/site-events.js`, `src/arrivals.js` |
| Regression checks | `tools/check-budget.mjs`, `tools/check-events.mjs`, `tools/check-homes.mjs`, `tools/check-pips.mjs` |

Morgan supplies the simulation, saves, tape, journal, notices, HTML, controls and their tests. Preserve the inspector, the held decision pin, its countdown and retirement on resolution. Keep the preview workflow, gallery, storage substitutions and development checks separate. The additional probes are `tools/verify-fire-cycle.mjs`, `tools/verify-decisions.mjs`, `tools/verify-weather.mjs` and the revised vegetation and transfer checks.

**Matched checks.** Native Chromium, Lone Island 3645 and Spine 505. Local reports and captures are in `dist/episodes/11df3a2/`.

- Rules passed, including 40 answers and twelve fingerprints. All 56 browser checks passed in four lanes on the preview in 116 s and on the clean transfer in 134 s. The latter includes the final impact rim and tide colours. The gallery passed 174 stages and 611 variants. Five returns held at 33 geometries and eleven textures.
- Both production outputs opened a stock save, repaired a wreck and returned it to stock for play. Checked the open wildfire, controlled burn, ash, forest stand, journal, depth and partial withering. The fire probe also checked replay of the burn action.
- Each game passed 64 views and 100 picks, including 18 tile samples for each map and input. Reviewed Balanced mouse and Low touch emulation, close and oblique views, selection, placement edges, routes and hazards. The clean Low flood check added 52 views, 196 picks and 16 reloads. Six terrain views passed 18 river joins and 18 picks. Retained the earlier independent cluster and launch results under `dist/tape13/`.
- Compared with `a4c4263` at seven Balanced cameras on 3645. Draw counts were unchanged. The five opening and early settlement views kept the same triangle counts. The dense colony at distance 56 used 475 calls and 160,400 triangles, down 408 triangles. The close view used 334 calls and 129,080 triangles, also down 408.
- Active effects uploaded 1,820 bytes and returned to zero at idle. Five quality cycles held at 104 geometries and ten textures on 3645 and 108 and eight on 505. The separate 4× test on 3645 with 90 sites used 481 plain or 486 shadow calls and 160,024 triangles. Script averaged 6.48 ms over 360 frames including 3.95 ms in render submission. With a tool selected it averaged 6.16 ms.

**Desktop pacing.** Chromium ANGLE OpenGL ES 3.2 on a GeForce RTX 3070, 1280 × 720, DPR 1. Experiment `17f8354d` in `dist/episodes/11df3a2/pace/runs.jsonl` paired stock Morgan with the clean transfer. Each game ran three warmed 60-second orbits on each tier. All twelve runs completed 240 ticks on 3645, built a substation on tile 206 to reach 90 sites and entered a storm. All medians were 16.7 ms. Both storm samples agreed and resource counts held across five reloads in every run.

| Build and tier | p95 ms in order | Frames over 50 ms | Draws / triangles before storm | Draws / triangles in storm | Geometries / textures |
| --- | --- | --- | --- | --- | --- |
| Morgan `11df3a2` Low | 16.7, 16.7, 16.7 | 0, 0, 0 | 586 / 136384 | 603 / 142728 | 272 / 10 |
| Transfer `ab79df5` Low | 16.8, 16.8, 16.8 | 0, 0, 0 | 483 / 158008 | 501 / 165780 | 276 / 9 |
| Morgan `11df3a2` Balanced | 16.7, 16.8, 16.8 | 0, 0, 0 | 588 / 138316 | 605 / 144660 | 274 / 10 |
| Transfer `ab79df5` Balanced | 16.8, 16.7, 16.8 | 0, 0, 0 | 483 / 159664 | 501 / 167436 | 276 / 10 |

**Later decision.** The desktop evidence above satisfies the demo gate. Integrated laptop testing is deferred to Godot. E4 awaits finalized peak, flow, phase and timing rules in #128 after the demo. No volcano state is inferred. On the current maps, terrain can hide the lower hull or part of an arriving herd. Turn toward the sea to inspect a wreck or the outside face of a leaking wall. See the [visibility review](events.md#e2--decisions-on-buildings-and-water) for the default camera and shoreline picks.
