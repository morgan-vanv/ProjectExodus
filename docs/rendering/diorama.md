# The Living Diorama

[Branch preview](https://raw.githack.com/morgan-vanv/ProjectExodus/morgan-cooking-slop/preview.html) · [Build history](https://github.com/morgan-vanv/ProjectExodus/actions/workflows/render-preview.yml) · [Model and state inventory](inventory.md)

The starting point for this pass is `b4dbb710603145206f741cdc23917c95fed52e77`. The earlier rendering report in [README](README.md) covers the previous sprint. Work is linear on `morgan-cooking-slop`. The developer gallery is excluded from the two game builds and hosted preview.

## Morning release · 97eadb2

| Starting settlement | Same camera, new models |
| --- | --- |
| ![Original settlement](diorama/before-settlement-balanced-detail.webp) | ![New settlement with planted gardens, wheat and improved pasture](diorama/after-settlement-balanced-detail.webp) |

[Inspect twelve model portraits](diorama/models.webp) · [Inspect the populated island](diorama/after-colony-balanced-normal.webp)

The overnight run ended at its usage limit before publication. The morning recovery integrated the local commits and reviewed unfinished work in separate worktrees. The integrated build passed 43 browser checks before the industry, agriculture, port and pad additions. The final combined build passed eight targeted checks covering homes, markers, resource counts, settings, events, trade, sea and ship progression. The model gallery exercised 34 stages and 103 variants. Five repeated housing rebuilds held steady at 17 geometries and 10 textures. The fixture now excludes free research from ruins when testing the effects of a kiln without sanitation. Simulation and player interface files are unchanged.

On the same Balanced camera and fixed clock, the settlement detail changed from 122 to 107 draws and 73,744 to 87,408 triangles. The wide colony changed from 573 to 478 draws and 136,094 to 160,368 triangles. This comparison freezes the simulation. The separate 4× test below includes changes during play.

## Art direction

Read the coastline first, then the relief, then the settlement. Use broad changes in hue and value to distinguish vegetation, worked earth and water. Dark join lines and lighter cut edges should explain the change in height without outlining every flat seam. Snow follows the rock facets. Keep brick, clay, painted metal and timber distinct in shadow. Let a silhouette identify a site at distance 56. At 25 the working parts and the effects of damage should read. Use the close studies to check grounding, scale, overlaps, warm occupied windows and material transitions.

All shapes are original procedural geometry. `src/kit.js` supplies unit stock, edge colour and palette. Keep static opaque details in their parent's weld. Bake each moving assembly separately, giving it a pivot in model coordinates. Update moving parts from the existing clock and production state. Reuse primitive geometry, keep local edits bounded and release private buffers on replacement. No external assets or runtime model loaders are required.

## Reproduce the review

Run in the checkout with the existing dependencies. The commands below use native Chromium. The paired captures read both self-contained previews, seed the island, advance a controlled animation clock in 50 ms increments and record the WebGL canvas before compositing the HUD. The test harness sets the RNG only in disposable contexts. The normal camera uses distance 56 at the opening target. The close camera uses 25 at the home tile. Both use yaw 0.55. Settlement detail uses 9. The three scenes are an empty island, a legal eleven-site settlement, and the benchmark placement sequence. Use the same tier order on both sides of a comparison.

```sh
export CHROME=/usr/bin/chromium NATIVE_GL=1 ISLAND_SEED=3645
node tools/preview.mjs
npm run gallery
VARIANTS=1 npm run verify:gallery
TIERS=balanced,high,low npm run compare
npm test
LANES=4 npm run check
FULL=1 npm run perf
```

Open `dist/gallery.html` directly, or append `?model=lab&level=2&quality=high&yaw=150&pitch=28&zoom=4.6&still`. Add `&clean` to hide controls. Select a subject, stage and condition, orbit and tilt it, or pause the turntable. The stage uses the actual renderer on a seven-tile fixture. It fabricates conditions for inspection and skips normal boot and saves. A synthetic condition can intentionally show an impossible combination. Exercise actual placement and damage in the browser checks as well.

`npm run compare` writes images, a local copy of the previous preview and counters in `dist/comparison/`. Override `BASE` with a Git revision containing preview.html, `OUT` with the output directory and `FIXTURES` with a comma-separated subset of island, settlement and colony. The settlement is authored for 3645. `SHOTS=dist/studies MODELS=lab,pad npm run verify:gallery` saves per-stage portraits.

## Review ledger

| Pass | Owner and scope | Status and next action |
| --- | --- | --- |
| M1 | Integration and Review · stock, studies, comparison and level marks | Integrated and checked. Preserve the gallery boot boundary and pip slot checks. |
| M2 | Terrain · elevation, biomes, vegetation, snow, water and finds | Integrated beveled cliffs, snow, forest age, wind, meadow cover, reeds and dieback. Review close shore joins on mobile. |
| M3 | Habitats · homes, livestock, crops and glasshouses | Integrated three residential stages, gated pastures, seeded crop rows and framed hydroponics. Continue with livestock motion. |
| M4 | Integration · industry, maritime structures, logistics and technology | Integrated observatory, electronics works, mine, furnace, dock, fishing boat and trader. Next review energy and logistics. |
| M5 | Review · inhabitants, transport, wakes and wildlife | Inspect independent animation, pauses and Low transitions. |
| M6 | Integration · contamination, storms, damage and drowning | Exercise repair, cap remnants and verify they clear on reclamation and replacement. |
| M7 | Integration · assembly and launch | Integrated project-specific modules, service tower, plumbing, retracting arm and ignition jet. Follow up with exhaust and replay studies. |
| M8 | Integration and independent reviewers · release | Run all tiers and the four-lane suite on the release tree, then check Actions and the served scripts. |

## M1 evidence

| View | Sprint baseline | M1 |
| --- | --- | --- |
| Island, normal | ![Normal baseline](diorama/baseline-normal.webp) | ![Cut terrain and peaks](diorama/m1-normal.webp) |
| Colony, close | ![Close baseline](diorama/baseline-close.webp) | ![Observatory and relief](diorama/m1-close.webp) |

Full native Chromium on ANGLE OpenGL, GeForce RTX 3070, 1440 × 900, Balanced, seed 3645. These are separate six-second 4× benchmarks. The perf script settles the first home before its opening sample, whereas the island image above has no buildings. CPU times include scheduling noise and submission. They do not measure GPU execution.

| Build | Opening draws | 90-site draws | Opening / colony triangles | Frames | Script / render ms per frame |
| --- | --- | --- | --- | --- | --- |
| Sprint baseline | 125–133 | 587–591 | 108,200 / 138,266 | 356 | 6.48 / 3.93 |
| M1 | 125–133 | 505–509 | 120,238 / 158,566 | 361 | 6.73 / 3.95 |
| Morning release | 125–130 | 492–496 | 106,846 / 162,540 | 361 | 6.47 / 3.76 |

The marker batch saves 89 submissions on the isolated 90-site test. One batch can include offscreen markers during close zooms. The fixture inspection checks their locations after upgrade, wreck, repair, demolition, pause and world replacement.
