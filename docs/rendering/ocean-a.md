# Tidefall · Ocean A and desktop handoff

18 December 2026. [Live branch](https://morgan-vanv.github.io/ProjectExodus/slop/) · [measurements](desktop.md) · [prior handoff](demo.md) · [events](events.md)

## Transfer to Morgan

The four production files were rehearsed on Morgan `174d418efc95612127bf29cb6fdee7a0aeebf1fe`. Source revision `5f18351207051fa51b2e17aa70c98c70e2df04b6`. Use the delta from that Morgan commit. Preserve later work by applying the renderer changes by intent, especially in shared functions.

| File | Take |
| --- | --- |
| `src/view.js` | Water shader and shared pollution, fish and kelp batches, coral, deposit and grass placement, floating hulls, site upgrades and damage, motion, redraw and frame changes. Keep Morgan’s handlers and text. Preserve the marked stand-ins for nonliving reefs and immature kelp until their rendering pass. |
| `src/harbor.js` | Bank intersection, floating tender, line to pier and dock integration |
| `src/works.js` | Production equipment, upgrade modules, nursery and damaged-site silhouettes |
| `src/site-events.js` | Rich seam and blowout contrast |

Morgan already has the renderer assembly from PR #139. No build or dependency change is needed. Leave `src/page.html`, `build.js`, preview.html, AGENTS.md, workflows, all tools, docs, gallery and local review images on slop. In particular, keep Morgan's card and touch checks and page sizing. Keep the existing Morgan rules, tape, notices, help, journal, cards, tray and save schema. No screenshots were added to Git.

## Baseline and sync

- Started from slop `946e7f1`. Main already contained PR #141. Main and Morgan both resolved to `ec58cd4`, later than `b227f93`. The read-only comparison of the former 14-file transfer set found 11 identical files. `src/ground.js` and `src/view.js` differed only in formatting. `build.js` also had the 16-line development gallery suffix. Verified formatted sources and production assembly byte for byte. At the first sync `0a7dc89`, all 13 non-build files and the production prefix matched.
- Morgan `c14a7f0` brought PR #144 during testing. Kept damage wording, placement restrictions, wreck loss and reef changes, tests and new fingerprints. Replaced a stale QA-only synthetic cancellation with an actual star hitting a fading hull. `db42210` passed 61 browser checks including budget, with one automatic sound retry. Verified that revision in the live title.
- PR #145 arrived at `b5854b8`. Retained upstream saves, tests and UI and resolved the conflicting kelp decoration by keeping its stand-in for young plants. The Part A living garden uses `S.reefState` and adult kelp uses `S.kelpOf` so each state draws once. This upstream sync does not authorize starting the later art stages. Hold hull ribs, breakup effects, bleached and dead reef redesign, breakwaters, growth and cutting effects, fish movement and dredging until Morgan gives each signal. E4 is held for #128. Mobile, Deck and laptop gates remain deferred to the Godot port.
- The Part A renderer was staged in `312b131`. A final upstream sync pulled PR #147 at `174d418`. Preserved Morgan's `shoalMoved` notices and category. The rules emit two redraws. Fish appear on the destination through the existing redraw path. Animated travel is deferred until the signal. The four-file renderer diff has identical added and removed lines against both Morgan revisions, verified by comparing SHA-256 over those lines. No implementation of proposed Step 4 or E4 fields.

## Coverage and visual decisions

The review used the simulation registries, a fresh playthrough on Lone Island 3645 through launch with assisted late supply, site contact sheets, maps and saved fixtures. The comparison captures stay in ignored `dist/ocean/`. The teams divided the review into land sites, banks and grazing, deposits and event effects, then frame costs, flood invalidation, reefs, kelp and fishery life. Independent reviewers checked shader inputs, culling, pause, crest and shelter behavior, threshold transitions and cleanup.

- **Buildings** · The gallery iterates all 45 definitions and legal levels. The land audit checks 41 definitions, 117 levels and 702 poses, including working, idle, damage, repair, inundation and storm. Reactors use real meltdown removal. An intact comparison occupies the repair column. Separate tests cover docks, boats, rigs, tidal mills, deck variants, trade and land loss. At the measured pose, 49 working land levels exceeded the hex before the polish. None did afterwards. The largest plantation reach fell from 1.1711 to 0.8477. Equipment carries upgrade information without relying on scaling the entire site.
- **Places to look** · Compare a sawmill, refinery, still, plantation and grove across levels. Look for changing equipment and family-specific debris. Check the bore and helium above a peak, the drill spinning around its vertical axis, the turbine and dock winch. Coal, ore and oil use distinct values and highlights. The deposit driver ran 90 deposits across the two islands and three tiers, five views apiece, including undisclosed, researched and restored states. Uranium stays behind Fission. Herds shift away from steep edges. The animal and shoreline tests include depleted and occupied sites.
- **Events** · All 23 keys are accounted for in the [event ledger](events.md). The event review exercised the 12 placed decisions, including 44 views, 78 picks and 34 responses in the focused 3645 pass. The rich seam is broken into facets. Reflections along the gusher separate the jet from the dark water. A storm wreck remains a find. At sea the hull fits against the actual bank triangles at low water and follows the surface. Its two-second sink and fade read the saved countdown. The rowboat rides the water beside the pier and its line follows the gunwale. A completely blocked or dry berth omits the tender. High ground can still occlude part of a model from a low inland angle. Picking and terrain depth are unchanged.
- **Weather and recovery** · Exercise surge, storm, exposed crests, raised water, submerged sites, river mouths, drought, red tide, heat, eclipse, calm, forest fire, ash, regrowth and restoration. Bulk floods coalesce shared edges while preserving fresh outlets, rail and dock dependencies. The island wall at 129 is now sheltered by a wild reef. The overtopping test warms the colony and advances the rules before the second storm. Damage checks now expect Morgan's “damaged” badge. No new labels.
- **Sea** · Layered shell sand, scalloped cups, polyps and branching fans are welded to the regional seabed paint. Seven gardens added 2,065 triangles and three calls in a focused cluster. Kelp is one instanced draw. Its floating canopy follows the water from a fixed root, with seven stems above the sparse threshold and two below it, 525 or 150 triangles per patch. Health below 0.5 browns the blades. Below 0.25 the geometry draw range shrinks. Reversing health restores the canopy. A warming sea looks milky turquoise even in the copper light. Common pollution is composited on the surface. Local excess remains olive. Strictly above 0.30 the moving light, glints and foam pattern give way to a matte, world-anchored film. Water height and separate danger cues still work.
- **Life** · A working boat attracts gulls over its own school. A working dock attracts them over all adjacent schools. At least 88% stock permits occasional leaps on unoccupied shoals. The second fish rises, turns and lands in a little crown of water. A change in stock cannot cancel the landing. The fishery health predicate thins both birds and leaps. In the two 200-cycle tests, accepted jumps fell from 200 to 64 and 53 at minimum health. Reduced motion holds the birds and canopy and suppresses leaps. The camera can orbit a paused colony without retaining the wrong fish.

## Technology and resource review

The 48 technology keys below are grouped by the in-world result checked. A rule that changes a rate, reach or capacity continues through the existing working indicators, links, site level or ship assembly. Inventing a separate scenery marker for each modifier would obscure the state the player can act on.

| Result checked | Technology keys |
| --- | --- |
| Workshops, production, crops, camps and stands | carpentry, rotation, charcoal, replant, steam, smelting, landcare, electronics, forestry, biotech, greenhouses |
| Discovery and extraction, surface and offshore access | mining, masonry, drilling, offshore, survey, fission |
| Settlement, upgrade tiers, employment, power and connections | construction, medicine, wind, automation, arc, logistics, fusion, apartments, rail, substations, drones, simulacrum, grid, commons, guilds, arcology |
| Terrain, weather, clean-up and coast | boats, earthworks, waterworks, pumps, capture, seeding, dams, reefs, treatment, climate |
| Pad, components, engines and launch | rocketry, propulsion, lifesupport, singularity, cryo |

All 12 resources have corresponding sources or production sites. Food, timber and stone read through farms, grazing, fishing, forestry and quarries. Ore, oil, helium and uranium have discovery-gated deposits. Steel, electronics, fuel, propellant and knowledge read through equipment, operation and output on the smelters, works, fuel chain, cryogenics and laboratory. No changes to the inventory, costs or research panels.

## Reproduce the review

Run `node tools/preview.mjs` and `npm run gallery` in slop. Open `dist/gallery.html`. Gallery controls are local only. The following query strings work against that file. In the actual game, use Lone Island 3645 or Spine 505 and check at the opening distance before moving closer.

| Look for | Example gallery query |
| --- | --- |
| Reef against an ordinary school | `?model=reef&quality=high` then `?model=shoal&level=1` |
| Working fishery and mooring | `?model=dock&level=3`, `?model=boat&state=idle` and `?model=dock&state=storm` |
| Floating hulk clear of the bank | `?model=wreck&yaw=215` |
| Kelp canopy | `?model=kelp`, `?model=kelp&state=browning` and `?model=kelp&state=sparse` |
| Warming, olive plumes and matte film | `?model=sea&state=warming`, `?model=reef&state=pollution`, `?model=sea&state=dead%20water` |
| Equipment and repair | `?model=plantation&level=3`, `?model=drill&level=2&state=wrecked` and `?model=drill&level=2&state=repaired` |

### Validation through PR #145

- Both preview and transfer passed `npm test` with all 37 options and all 12 games matching Morgan's `tools/fingerprints.txt`. SHA-256 of that file is `1ca9fc3e9a619bb563e67e1b4804feeddace87197022e31022bc6e7e5071f4f8`. Both passed all 62 distinct browser checks, including budget and Morgan's ocean check. A long combined invocation was interrupted. Completed the remaining checks with the same runner in smaller groups and counted unique passing names. One sound run measured the cyclone at 0.964 against a 0.95 ceiling. The automatic isolated retry passed. A storm cue also exceeded the ceiling on the previous milestone and passed on retry. The audio and its test are unchanged.
- Verified `index.html` and `Tidefall.html` from a separate Morgan checkout with only the four production files. Both opened a stock save, repaired damage, returned the save to stock and resumed. `verify-readability` compared 64 views and 100 picks per build on two maps, including placement, overlays, occupied plots and pins. Reports agreed.
- `VARIANTS=1 SITES=1 npm run verify:gallery` passed 174 stages, 671 variants and 632 site states. Five repeated returns held at 32 geometries and 12 textures. No production gallery boot or extra dependencies.
- `verify-ocean` passed 108 views and picks over Low, Balanced and High, including stock and health thresholds, a real planted bed, a reef, pause and orbit, save and reload, explicit dock and boat isolation, and a jump that lands after a fishing tick. The first synthetic jump probe reused a previously skipped warm cycle. It now starts a fresh cycle and requires the splash after stock drops. The shared pollution test compares the exact same view at zero and 0.15 on each tier.
- `verify-remnants` passed 129 views and 144 picks. On Spine, a new storm wreck at 110 is behind 111 when projecting the centre of the bed from inland. Check the visible hull above the water, the exposed edge, then the centre from the opposite side. No picker changes. `verify-harbor` passed 123 views and 111 picks. `verify-flood` passed 156 views, 588 picks and 16 reloads. `verify-weather` passed both islands on all three settings. `verify-recovery` passed 68 renders, 632 picks and 12 reloads. Reclamation uses 147 on Lone Island because 128 now has a wild reef.
- For local visual evidence, inspect `dist/ocean/release/ocean-rerun/`, `remnants-rerun/`, `harbor/`, `readability/`, `flood/` and `recovery-r2/`. The timing tables include the heavy flood frame. Passing p95 does not mean that frame has disappeared.

### PR #147 release check

The handoff above uses Morgan `174d418` and preview source `5f18351`. Compare the four files to Morgan at that revision. The earlier timing matrices document the same renderer with the PR #145 rules. PR #147 changes the simulation and how it populates the sea. Preserve the new fingerprint file with SHA-256 `25bf6d7f25ce596a83d23539c44f0c749b22093322389d6b14330dfd2f96b3b7`.

| Seed | Island | Archipelago | Crescent | Ridge |
| --- | --- | --- | --- | --- |
| 1 | `867a752d828a` | `69dfadf7c346` | `2fb96f7a17e5` | `50e9efc7976f` |
| 2 | `6d753aeab4e7` | `277c3edf4380` | `6e20eed2a016` | `6988349b2d12` |
| 3 | `e099350c729e` | `ca79bee18cba` | `145bb2ef0845` | `4d219627590b` |

Final rules suite passed all 37 decisions and 12 fingerprints. Both production entry points built. All 62 browser checks passed in two groups of 31, including budget, sound and the updated ocean check. The focused gallery replay passed 13 stages, 66 variants, 30 site states and five stable returns. The native paired-island ocean test passed all 108 picks and frames again. Rebuilt Morgan in a separate worktree with precisely the four files above. Repeated the bidirectional save test on both production pages and passed eight targeted checks on that build.

Re-ran the standard 90-site benchmark at 1280×720 on the final rule pair, seed 3645 at 4×. Normal draws fell from 511 to 397, shadow frames from 529 to 416 and tool-in-hand from 532 to 418. Script time averaged 7.10 → 6.44 ms, of which the render call used 4.31 → 3.54 ms. With a tool active script averaged 7.87 → 6.93 ms. Triangle cost rose from 163,480 to 166,648. For the broader matrix, see [desktop measurements](desktop.md).

## Rules questions for Morgan's ocean thread

Reproduced with the unmodified simulation at `b5854b8`. No gameplay override or forecast filter was introduced.

1. On Lone Island 3645, wall tile 129 at sea 1.95 plus 0.50 surge is sheltered by reef 128. `S.awash` is false but `S.surgeTiles` includes the site. Should the warning account for shelter? A real tick at `TIP2 + 1` removes shelter and the site becomes awash.
2. On 3645 tile 26 and Spine 505 tile 22, planting kelp and then raising marsh both succeed. After a tick the tile is marsh with `t.kelp` true and `S.kelpOf(t) === 1`. Should conversion clear kelp or block the work? Mature kelp artwork is confined to sea.

## Stop

Hand the four-file delta to Morgan for review. Subsequent art requires Morgan's explicit ocean-step signal. No automatic continuation, transfer push or work on the volcano.
