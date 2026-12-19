# Ocean B · the working sea

18 December 2026 · [Play slop](https://morgan-vanv.github.io/ProjectExodus/slop/) · [Roadmap](roadmap.md) · [Ocean A](ocean-a.md)

## Transfer manifest

Morgan accepted Ocean A in PR #150. This run merged Morgan `6007c57` into preview `10c137f`. After the formatting conflicts, the complete view matched Morgan byte for byte. The release fetch brought PR #148 at `1cdb1996c67bb40673e2e7818e9b030a573b18fe` into slop. That PR revised the checks and CI. Its production source is identical to `6007c57`. Both include main `ec58cd4`.

Use the delta **from Morgan `1cdb199` to slop `0a803537768bfb3e9f780bdc9543303e39908ec9`** in these two files. Preserve later work in shared functions. Compare with the following command.

```sh
git diff 1cdb199 0a80353 -- src/view.js src/harbor.js
```

| File | Take |
| --- | --- |
| `src/view.js` | Reef models, wreck ribs and breakup, storm breakers, growing kelp, cut and seed effects, silt loss, shoal paths, nodule and dredge integration, picking on offshore platforms |
| `src/harbor.js` | Nodule beds, dredge, crane and moving reel, barge, upgrades, hose and bed contact, active silt mesh and shader |

Both files are already in the production assembly. No package, dependency, asset or build change. Exclude `src/page.html`, `preview.html`, `AGENTS.md`, workflows, gallery scripts, all tools, review images and these notes. The old slop-only menu sizing is unrelated to ocean rendering. Keep Morgan’s UI, saves, rules, run tape, notices and fingerprints.

## State coverage and gallery

The model gallery is local. Run `npm run gallery` and open `dist/gallery.html`. Use the stage IDs below with `?model=...` or select the named subject. The fixture calls `S.devOcean` and holds the simulation between ticks. Play animates the presentation clock. The integrated checks also run on the two full island maps.

| Stage | Read at play distance | Detail and transition |
| --- | --- | --- |
| `wreck`, `wreckReef` | Floating hull versus a submerged keel beneath coral | A hull left to the sea fades at the end of the reef timer. When a targeted tile acquires a wreck before impact, the star scatters six splinters with its splash. |
| `reef`, `bleached`, `deadReef` | Warm living cups, pale intact fans, broken grey reef with sparse weeds | `S.reefState` drives the garden. Dead reefs lose their school. `t.wreckReef` adds timbers and barnacles. |
| `surge` | Foam breaks on the seaward side of living reefs only | One instanced crest batch during a surge. It faces away from banks, rechecks the coast after changes and retires with the storm. |
| `kelpCut`, `kelpYoung`, `kelp` | Four stubs, unfolding young shoots, broad crowns at the surface | `S.kelpOf` changes one growth scalar per bed in the shared mesh. `S.kelpHealth` still controls browning and thinning. Flecks spread from the parent, rise on cutting or sink with the silt when smothered. |
| `shoalMove` | A school streams toward the destination, fish by fish | Each hop takes 2.4 seconds on the pausable world clock. Multiple moves in one tick follow their actual order. The destination owns the single school. Reload and reduced motion show it there immediately. |
| `nodules` | Dark, glinting stones against pale disturbed sand | `before survey`, `thinned` and `spent` show the discovery gate and depletion. Only `S.knownFeat` can reveal a field. Extraction removes stones in place. |
| `dredge` | Yellow lattice crane, dark suction pipe, barge and brown wash | Levels 2 and 3 add separator tanks. The head reaches the bed as the sea rises. Compare working, partial, idle, storm, wrecked, repaired, spent and flood. The suspended sediment uses the cells and strengths from `S.plumeOf` scaled by positive `b.out`. |

The picker previously traced through deep-water decks to a different hex or out of the map. It now tests visible solid platform parts, then checks for closer terrain. The wash and gaps remain clickable through to the bed. On Spine, a projecting bank on 94 can still hide 93 from inland. Orbit toward the sea to see the sheltered side.

## Desktop measurements

Native Chromium, RTX 3070, ANGLE OpenGL, 1280 × 720, seed 3645. Three alternating runs per build with `FULL=1 W=1280 H=720 ISLAND_SEED=3645 NATIVE_GL=1 CHROME=/usr/bin/chromium npm run perf`. Median values below. Frame scripts include submission time. They do not measure GPU completion.

| 90 sites at 4× | Morgan 6007c57 | Ocean B |
| --- | ---: | ---: |
| Ordinary draws | 401 | 403 |
| Shadow-frame draws | 416 | 418 |
| Tool active | 417 | 419 |
| Triangles | 158,010 | 160,878 |
| Script, ms | 6.70 | 6.81 |
| Render call, ms | 3.85 | 3.79 |
| Tool script, ms | 6.92 | 6.77 |

The perf tool grants Survey by assigning tech directly. The stock build misses charted fields without a research event. The preview detects them from state. The additional two draws and 2,868 triangles include that difference. Script ranges overlap at 6.47–7.02 ms and 6.34–6.97 ms. Original Ocean A savings are largely retained. The script figures do not establish a speedup.

A second pass with `WIDTHS=1280 TIERS=balanced SCENES=dense,late node tools/verify-desktop.mjs` used matching save hashes, a rotating camera and the same drawing buffers. The dense save submits all charted fields on both sides. The late save includes a mass flood.

| Scene | p95, ms | Max, ms | Draws | Triangles | Geometries | Textures | Mean script, ms |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Dense | 16.8 → 16.8 | 16.8 → 16.8 | 419 → 419 | 159,474 → 162,204 | 293 → 293 | 10 → 10 | 7.09 → 6.52 |
| Late | 16.8 → 16.8 | 33.3 → 33.3 | 232 → 232 | 136,452 → 136,452 | 203 → 203 | 11 → 11 | 5.55 → 5.52 |

Two local experiments combined painted scenery in larger regions or a single deep-sea batch. They saved three or two dense draws respectively. Neither improved the sampled script cost, and larger regions pushed the late peak to 50 ms in that run. Retained the existing small regions.

## Review notes for Morgan

1. A powered dredge can remain at `b.out = 1` with status `spent` after its ore reaches zero. Give it a turbine on a neighboring platform, supply crew, leave room in ore storage and set the deposit to 0.002. After 100 quarter-second ticks a newly planted neighboring kelp patch still dies on the next tick with `kelpDied.dredge`. Dredge, turbine and kelp tiles were 5, 15 and 16 on Lone Island 3645, and 2, 12 and 13 on Spine 505. The plume follows positive output to show the actual hazard. The idle winch and cabin lights follow the normal working-site test. Please confirm whether the rules should stop output at exhaustion.
2. A storm wreck can occupy a dead reef. On a fresh settled island, `t = S.devOcean(st, 'deadReef')` followed by `S.devOcean(st, 'wreck', t)` succeeds on 3645 tile 35 and 505 tile 149. The hull and rubble can coexist visually. Is that the intended rule?
3. The empty platform card and placement notice omit the dredge and uranium mine. Morgan owns the wording. Gate any deposit-specific suggestion by discovery.

## Verification

- The rehearsal checkout at `6007c57` received only the two production files. Both CDN and standalone builds loaded a Morgan save, repaired a site and returned a save that stock could resume. The menu stayed on Morgan. The later CI update changed neither production file.
- `npm test` passed all 37 decision options and all 12 games. Morgan’s new `tools/fingerprints.txt` stayed byte-identical. Its SHA-256 is `0e79989cc0cd168bddc8fddb06185d5ae12b8bf740a443c56f3db30cee5cb753`.
- `node tools/verify-ocean-b.mjs` exercised 24 views and picks for each combination of Lone Island 3645 and Spine 505 with Low, Balanced and High. All 144 passed. The test also measures actual fish positions through a reversal, pause, harvest and reload. It checks the surge set, hidden and depleted deposits, drag-head contact, paused uploads, every plume sample against the rules, partial output and idle clearance. The last case builds a powered dredge and exercises real smothering and spread events.
- For local review, open `dist/ocean-b/Ocean-B.html`. The stock and preview captures use matching tile IDs and scene labels. The 24 paired views per preset cover departure through reload, wreck to surf, reef health, kelp growth and harvest, survey and depletion, then dredge tiers and idle. Local capture files remain outside Git.
- `VARIANTS=1 SITES=1 npm run verify:gallery` passed 185 stages, 733 variants and 647 site states. Five returns held at 32 geometries and 12 textures. The local comparison viewer passed island and tier switching, arrow navigation and gallery linking.
- The transfer and stock readability reports agreed on 64 frames and 100 picks per build. The original fixture expected a warning over the protected dock at 129 on Lone Island. Both games correctly excluded it. The revised check requires that shelter and verifies that its neighboring home and both Spine sites remain exposed.
- Before PR #148 all 62 browser checks passed, including budget. Toasts and tray2 passed on isolated retry. After PR #148 the suite has 59 names. Interrupted jobs were resumed in smaller groups and all 59 have passing results. The dev panel check needed an isolated retry. The revised startup check failed on unpaced native Chromium in both untouched Morgan and the preview. Its immediate reads can precede the guidance update on entering the map and felling a tree. The unmodified check passed on the default software renderer and on native Chromium with Playwright actions paced at 310 ms. Morgan can make this reliable by waiting for the guidance to change before each assertion. No edits to that test or to the HUD.
- Specialist reviews covered real turbine-powered dredges, exhaustion, repeated placement and demolition, storm transitions, reduced motion and save reload. Fixed a paused harvest transferring an in-flight path to a new reef and prevented starting midway through a leap on arrival. Empty decks, fixed sites and oil rigs share the solid-hit test.

## Stop

Ocean B completes steps 1–4. Freeze slop after publication and wait for Morgan. E4 remains held for #128. Laptop and handheld work remains deferred to the Godot port. No review imagery or standalone gallery belongs in the transfer.
