# Tidefall desktop demo · renderer handoff

18 December 2026. Start at Morgan `0395bddbd885395941db0dc5b4b893cd49abe3db`. The renderer source to review is `b94188f4087d55ae0bd94aa18140bee94287ca41` on `morgan-cooking-slop`. Later evidence and QA tools stay with the preview. [Play the preview](https://morgan-vanv.github.io/ProjectExodus/slop/).

The demo closes T1–T13. The desktop evidence is accepted for this prototype. Integrated laptop measurement is **deferred to the Godot port**. E4 remains on hold until #128 supplies the volcano rules. After reporting the hosted revision, freeze the branch until Morgan confirms transfer. No automatic continuation or push to Morgan.

## Transfer manifest

Claude should open a pull request from a clean Morgan checkout. Compare the reviewed source against `0395bdd` and apply by intent. These 14 paths are the entire difference in the rehearsal checkout. Keep any intervening changes on Morgan.

| Responsibility | Paths and scope |
| --- | --- |
| Production assembly | `build.js` through both production writes. Keep Morgan’s journal, tape, audio, build metadata and CDN handling. Insert the seven modules in the same order as the renderer. Strip the studio marker from production. Stop before the comment beginning “Only the development entry point”. |
| Scene integration | `src/view.js` renderer hunks including rebuild, effects, site and lamp batching, terrain, marks and frame ordering. Retain the awash-only badge filter. Preserve inspector, journal, pin retirement on resolution, giving and nudge interactions and the Fission refresh. Review shared functions by hand. |
| Terrain and components | `src/ground.js`, `src/coast.js`, `src/kit.js`, `src/habitats.js`, `src/harbor.js`, `src/works.js` |
| Island events | `src/site-events.js`, `src/arrivals.js` |
| Renderer assertions | `tools/check-budget.mjs`, `tools/check-events.mjs`, `tools/check-homes.mjs`, `tools/check-pips.mjs` |

Morgan supplies simulation, save schema, tape, notices, journal, cards, menus, controls, labels, tray and all other browser checks, including `tools/check-tray.mjs` in full. Use Morgan's `src/page.html`, `tools/check-card.mjs` and `tools/check-touch.mjs`. The preview's older menu sizing change is outside this transfer.

Leave behind `AGENTS.md`, `preview.html`, `.github/workflows/render-preview.yml`, all other publishing changes, save-key substitutions, gallery entry point, helper scripts, development package changes, review images, generated files and local traces. No new screenshots are tracked. The production game needs no preview assets. The specialist drivers can run separately from the preview checkout against a clean portable file.

For the PR, build both HTML files, run `npm test` and `npm run check`, then open the same Morgan save in each and return it to stock. Recheck activated and retired pins, nudge marks, Fission, damage and repair, saved ash, renown, foundations, wreck timers, the new tray and edge picks. For any later rules change compare the event registry again.

## State and ownership

Verified hosted milestones `601d685`, `1d653be` and `9de3f9c` by the revision in the page title. The release report records the final branch tip, which includes this manifest. The starting preview was `5f786c5`. The first change was the merge at `26947f5`. It brought in #131, #132, #133, #135 and #137. Morgan's tile choices, event clock, stock tray checks and star controls survive. Kept the renderer's plants and rail offsets. `601d685` retired the old wreck choice, visible cache and temporary meteor ore rim from the renderer and its fixtures.

- **Renown and discovery** · `47c0df2`. Every working or idle renowned site uses the same gold pennant above its own architecture. The flag turns to face the orbit camera, hides on a wreck and returns with repairs. The eligibility cue reads `giving` and `S.canRenown`. No extra pips per mark. Neither a buried cache nor a legacy cache find affects planting. Only a cache discovery throws soil, lifts a hinged crate and lights its interior. It clears in 1.78 seconds, including while the game is paused. Reduced motion keeps the opened chest and light without the throw.
- **Remnants** · `1d653be`. Low cottage walls and a surviving gable identify ruins. A home inherits old stones through `b.found`. A storm leaves a persistent split-masted hull at the waterline. Only a find without a building draws, and only a wreck can appear over flooded ground. The last two seconds of `S.reefIn` lower and fade the hull. A natural reef uses the shoal, independent of project reefs. Salvage exposes the pollution. A lapsed reef that leaves a wreck restores the opaque hull, even if an unseen seam prevented succession.
- **Stars and uranium** · `1d653be`. `S.starComing` gates the sky light. Steering moves it between the supplied tiles. A strike splashes and foams at sea or leaves a scorched bowl with glassy stones on land, including peak shelves. The ground state comes from saved `t.star`. Only `S.knownFeat` reveals green stones and the soft seafloor light. Spent seams lose their glow. The striped mine, added tanks and damaged remains share the rock shelf or offshore platform. The simulation alone determines damage, exhaustion and steering.

## Sweep in player order

The first pass followed complete visual runs on all four island shapes. The second pass repeated them after the settlement and weather edits. See `tools/verify-opening.mjs` with `SWEEP=1`. The driver clicks the first tree and the first placement, uses legal actions, ordinary stores, research, weather and the simulation clock through 30 game minutes. It then enables developer supplies and technologies on that same colony, stages a storm and warming, commissions ship components, waits for readiness and uses the boarding and launch controls. The ending must appear. This exercises presentation and continuity. It does not establish a win under normal resource constraints.

| Island | Seed | Sites at 0 / 5 / 15 / 30 minutes | Placement picks | Ready at game second | Survivors at readiness |
| --- | --- | --- | --- | --- | --- |
| Lone Island | 3645 | 1 / 9 / 12 / 12 | 25 | 2479 | 92 |
| The Spine | 505 | 1 / 9 / 14 / 15 | 31 | 2469 | 104 |
| Archipelago | 773 | 1 / 9 / 12 / 11 | 24 | 2444 | 82 |
| Crescent | 865 | 1 / 9 / 12 / 12 | 24 | 2449 | 83 |

Village, harbour, town, storm, warming, assembly and ready views sample camera distances 18, 25, 40, 56, 72 and 92 plus a side angle. The survey includes the first calm settlement, storm water, later sea rise, damage and ascent through the end screen. The housing and resident review added close views of five and twelve residents and compared all housing stages.

| Priority | What caught the eye | Change |
| --- | --- | --- |
| 1 · first plots | Adjacent roofs repeated and residents stood through a kitchen or hedge. Coal looked like a hole. | Stable clay tones, chimneys, laundry, window shades and flower boxes vary by plot. Groups meet at the verge or lane. Hats, belts and hands share the two existing batches. Coal facets catch blue light. |
| 2 · working landscape | Farm blocks looked identical, idle markers competed with crops and livestock patches were hard to see. | Banked earth, paired leaves, split wheat heads, hay and trough straps. Timber idle gates and narrower pollution bands. Cattle turn their heads and move their tails. |
| 3 · coast and harbour | Repeating wave loops, flat deposit glow and close rain obscured the water. | Sunlight follows one slope of a wave. Duller storm glints, softer water rings, tapered rain and a feathered underwater light leave fishing grounds and shore joins readable. |
| 4 · building and recovery | Upgrades squeezed neighbouring buildings. Loading replayed placement. Floods kept moving during pause. | Fix the footprint first, ease the roof, let rubble settle and introduce smaller trees during regrowth. Restores keep completed models. Only flood loss uses world time. Paused demolition still clears a sea site. |
| 5 · infrequent overlaps | Damaged mines could vanish under the peak or lose their deck. A wreck stayed transparent after its reef timer elapsed without replacement. | Preserve supports under rubble. Return the original opaque material and depth writes when the reef lapses. Verify both on the same state and after restore. |
| 6 · departure | Needed a match between assembly, late warming and flight. | Retained the T12 rocket, verified stage combinations, launch, pause, restoration and cleanup, and inspected the flame and plume against both storm and warm light. |

## Verification record

Desktop Chromium, ANGLE OpenGL ES 3.2, NVIDIA GeForce RTX 3070. Earlier [desktop pacing](roadmap.md#t13-after-island-events) on the event build recorded 16.7–16.8 ms p95 at 1280×720 for both Low and Balanced, with no frames above 50 ms in those runs. Those figures describe the earlier matched timing experiment. This pass reused that evidence under the demo waiver and focused on visual correctness. It makes no integrated GPU or current frame-time prediction.

- Final browser repeat on renderer `b94188f` passed all 61 checks in 156 seconds on the preview and all 61 in 161 seconds on the clean transfer, including the tray and touch checks. An earlier redundant run stopped before its last result. The final gallery passed 173 stages and 611 variants. Five returns held at 33 geometries and twelve textures.
- The rules suite passed on preview and clean transfer. All 37 decision option checks and all twelve game fingerprints passed. `tools/check-event-coverage.js` matched 23 definitions, of which 13 are decisions. The placed-decision exercise on Balanced passed 44 frames, 78 picks, 34 choices and 118 reloads per map on 3645 and 505.
- Native comparisons of stock and transfer used 64 views and 100 picks **per game**, with 16 tile examples per map and input. Inspected normal, selected, blocked, near-edge and oblique placement, routes and warnings on Balanced mouse and Low touch emulation. A first comparison was interrupted, so only the completed repeat is counted.
- Both clean outputs accepted a stock save, preserved partial burns, journal, marks, hidden caches, old foundations, a timed wreck and both star states through repair and returned a playable save to stock. Compared all 13 source and check files byte for byte, and compared the production portion of the build script separately.
- Remnants passed 111 views and picks across Low, Balanced and High. A focused Balanced repeat covered 37 views after restoring opaque depth when the reef fails. Star and mining checks passed 168 views and picks and 30 reloads across the three tiers, including changes of course, hidden seabed equivalence, land, peak and sea damage and repair. Renown covered 33 eligible types at all three tiers and five stable rebuilds per island.
- The housing review checked seven neighbouring plots through three levels on Low and Balanced. Deterministic geometry and colours survived saves. Moving the gatherings cleared observed clipping at the first cottage. The farm gallery comparison held at 14 draws and the pasture at 27 while lowering triangles in both isolated views.
- Flood checks on Low and Balanced passed 104 views, 392 picks and 16 restores across two maps. The transition review passed 96 frames across full and reduced motion, including normal pause and paused demolition. The regression test reproduced the duplicate sea mill on both maps before the correction. The recovery repeat passed 496 picks and twelve restores. The launch repeat passed 78 views, 60 picks, 32 module combinations per map and six launches.
- Local evidence lives under ignored `dist/final/`. Compare `trial` and `four` with `post` for the four runs, `matched` for the Morgan comparison, `collision` and `opaque` for the interrupted reef and `pass1`, `fixes` and `latest` for the other review captures. The before/after pair on the lapsed wreck showed why opacity alone was insufficient. Water still covered the stern until the depth-writing material returned.

### Remaining boundaries

- On steep banks a cliff can occlude a mast or herd at a particular bearing. The visible edge and the seaward view remain selectable. Picking stays on actual terrain. The new artwork never intercepts input.
- **For rules review.** On 3645, the rules can permit a tidal mill on the seeded wreck at 62. The find is hidden while a building stands there, as requested. A star picked before a storm can also land on a later wreck. The rules may retire the reef timer without creating a shoal. The renderer now restores the hull. Morgan can decide whether the interaction should be legal.
- **Capture reliability.** A forced native headless Chromium run occasionally lost geometry when repeatedly reading back an unchanged multisampled canvas. This also happened on the earlier build. `tools/verify-frame-readback.mjs` provides an optional frozen herd diagnostic. The default software backend gave 24 identical frames at 800×600. Separately, a normal desktop Chromium window on the RTX 3070 with anti-aliasing enabled produced 24 identical 400×320 compositor crops. Use that second path to confirm suspect headless captures. No production synchronization barrier or anti-aliasing change was introduced.
