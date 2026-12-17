# Living Diorama · island tiles

[Play the branch preview](https://morgan-vanv.github.io/ProjectExodus/slop/) · [Latest captures and checks](#t2--integrated-and-tested-16-december-2026)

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
