# The Living Diorama

[Branch preview](https://raw.githack.com/morgan-vanv/ProjectExodus/morgan-cooking-slop/preview.html) · [Build history](https://github.com/morgan-vanv/ProjectExodus/actions/workflows/render-preview.yml) · [Model and state inventory](inventory.md)

The starting point for this pass is `b4dbb710603145206f741cdc23917c95fed52e77`. The earlier rendering report in [README](README.md) covers the previous sprint. Work is linear on `morgan-cooking-slop`. The developer gallery is excluded from the two game builds and hosted preview.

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
| M1 | Integration and Review · stock, studies, comparison and level marks | In review. Inspect the island and populated pairs below and the gallery at all tiers. |
| M2 | Terrain · elevation, biomes, vegetation, snow, water and finds | First relief pass integrated. Check vegetation movement, regrowth, shore joins and seams across edits. |
| M3 | Habitats · homes, livestock, crops and glasshouses | In progress. Test legal settlement upgrades and lights. Check the cottage path at a coast. |
| M4 | Integration · industry, maritime structures, logistics and technology | Observatory in the first slice. Continue with the extraction, machinery and energy families. |
| M5 | Review · inhabitants, transport, wakes and wildlife | Inspect independent animation, pauses and Low transitions. |
| M6 | Integration · contamination, storms, damage and drowning | Exercise repair, cap remnants and verify they clear on reclamation and replacement. |
| M7 | Integration · assembly and launch | Inspect independent component order, seats, launch and replay. |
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

The marker batch saves 89 submissions on the isolated 90-site test. One batch can include offscreen markers during close zooms. The fixture inspection checks their locations after upgrade, wreck, repair, demolition, pause and world replacement.
