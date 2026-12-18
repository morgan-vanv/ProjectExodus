# Rendering delivery plan and transfer manifest

T1–T8 shipped on the preview. Morgan 8708314 is integrated. The order below supersedes the older study lists. Record the baseline, delivered SHA, map, tier, hardware, measurements, failures and remaining exceptions here for each stage. Keep images and traces in ignored dist/ or the local run directory. Commit text evidence only.

## Gates for every stage, including T6 closeout

1. Fetch at start and before publishing. Integrate new origin/morgan-cooking changes into morgan-cooking-slop before assigning work. Preserve Morgan's simulation, saves and interface. No edits to tray, cards or menus, including layout, behavior and styling. Map new events, buildings and states to visuals and rerun affected checks.
2. Build the matching Morgan SHA separately. Compare identical cameras on Lone Island 3645 and Spine 505 at normal play and close zoom, including touch and an oblique view. Identify each common tile and resource without hover. Compare valid and blocked placement, footprint edges, selection, route, hazard and status overlays in crowded and empty cells. Test mouse and touch picks at centers and either side of shared edges. Require no new ambiguous tile, obscured indicator, wrong pick or mismatch with the simulation. Inspect actual renders alongside automated assertions. Fix regressions before advancing.
3. Low and Balanced each need repeatable frame pacing. Compare the same warmed 1280×720 scripted orbit, build, storm and dense 90-site run on Morgan and candidate, three 60-second runs each. Record actual GPU/backend, DPR, median and p95 frame intervals, stalls over 50 ms, draw calls, triangles and resource counts after five rebuilds. Engineering target on integrated laptop hardware is p95 at most 33.3 ms and no more than 5% slower than Morgan, no increased sustained stalls or resource growth. Reduce secondary detail first. Never hide state cues. Desktop timing, CPU script time, throttling and software rendering cannot certify integrated performance. If hardware is unavailable, record the pending gate, continue independent work and withhold final sign-off.
4. Run production build, rules, affected browser and rendering tests plus full browser coverage on broad changes. Review before/after captures locally, push tested slices only to the preview and verify the served revision. Publish progress and update this ledger and manifest. Check outgoing commits for images, including intermediate commits from specialists.

## Ordered work and exit checks

| Stage | Delivery | Exit check in addition to shared gates |
| --- | --- | --- |
| T7 | First 30 minutes. Follow Morgan's current playtest from fresh saves through first construction, housing, food, water, harvesting and first upgrade. Fix the most confusing silhouettes, footprints and resource contrasts first. | Record opening, 5, 15 and 30 minute observations on both maps. All available starter actions remain identifiable and selectable at play zoom. Compare placement before and after construction and reload. |
| T8 | Sea level, warming and flooding. Make permanently lost land, temporary surge, protected ground and exposed shore distinct. | Step through rise, warning, surge, recession and permanent flooding. Check both sides of walls, shore joins and submerged structures against simulation flags. No false safe ground or lingering flood geometry after reload. |
| T9 | Pollution, damage and recovery. Distinguish active, idle, contaminated, damaged, repaired and reclaimed sites without relying on color alone. | Force supported states on homes, farms, industry and infrastructure. Inspect combined hazards on Low. Repair, replace and reload five times without stale effects, hidden overlays or resource growth. |
| T10 | Everyday life and production. Refine livestock, workers, energy, freight, fishing and other visible production cues where backed by game state. Finish any T6 berth or crane gaps. | Inspect operating, paused, starved, storm and restored scenes. No false production, route clipping, disappearing state cues or simulation divergence on speed and quality changes. |
| T11 | Efficiency and transfer rehearsal. Address measured bottlenecks, review quality transitions and audit every Morgan addition. | Run the full comparison matrix and a clean transfer build with preview assets absent. Exercise both outputs, save compatibility and all browser checks. Record remaining hardware gaps explicitly. |
| T12 | Rocket assembly and launch cinematic, last visual change. Refine stages, ignition, exhaust and departure. | Check every supported build stage, abort or interruption where supported, launch, pause, replay and reload. No lingering effects, lost controls or new stalls on Low or Balanced. |
| T13 | Final acceptance only. Freeze scope, fetch Morgan, reconcile and rerun affected checks. | Verify the transfer rehearsal again, rules, gallery, full browser suite, integrated laptop results and hosted revision. Report SHAs, actual results and limitations. Stop. If any gate remains open, report blocked with the missing evidence instead of done. No automatic next batch or merge into Morgan. |

## Transfer into Morgan

Use a clean tree derived from the reviewed Morgan SHA. Apply selected source changes by intent. Never merge the whole preview branch. This manifest is for rehearsal and the eventual maintainer handoff only.

- Carry renderer changes in src/view.js and src/ground.js plus src/coast.js, src/kit.js, src/habitats.js, src/harbor.js and src/works.js. Carry build.js module insertion and production removal of the studio marker. Review shared view.js hunks against current Morgan. Keep Morgan's src/page.html and interface code. Check for any necessary canvas hooks separately.
- Carry relevant renderer assertions from tools/check-budget.mjs, check-events.mjs, check-homes.mjs and check-pips.mjs after review. Preserve Morgan's interface tests. Optional development kit includes the build.js gallery path, corresponding package scripts, tools/gallery.js and tools/verify-gallery.mjs. For verify-coast, crossing, harbor, joins, rail, vegetation and vessels use production HTML through PREVIEW where supported and verify compatibility before transfer. Keep tools/compare.mjs preview-only until its historical preview dependency is removed.
- Exclude preview.html, tools/preview.mjs, .github/workflows/render-preview.yml, AGENTS.md, all review images, study pages with image links, generated builds, captures and preview-specific publishing or storage changes. Transfer text-only notes selectively.
- Rehearse npm run build, npm test and LANES=4 npm run check in the clean tree without excluded files. Boot dist/index.html and dist/Tidefall.html, test a Morgan save round trip, confirm no missing modules or review asset requests and record the exact transferred file list. Never push the rehearsal branch.
- The optional QA drivers `tools/verify-readability.mjs` and `tools/verify-pacing.mjs` take `MORGAN` and `PREVIEW` paths to separately built portable games. Use `dist/Tidefall.html` for the candidate in a rehearsal. Neither needs a historical checkout of preview.html. Keep reports under ignored `dist/`. Preserve the matching game source, including its UI, in both builds.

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
