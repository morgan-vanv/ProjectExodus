# Tidefall rendering roadmap

[Live preview](https://morgan-vanv.github.io/ProjectExodus/slop/) · [Branch checks](https://github.com/morgan-vanv/ProjectExodus/actions/workflows/render-preview.yml) · [Transfer ledger](roadmap.md) · [Inventory](inventory.md)

**Second transfer, 18 Dec 2026.** Codex's full overhaul (T1 to T13, island events E1 to E3, remnants, renown, falling stars and a polish sweep) came across from renderer `b94188f` on `morgan-cooking-slop`, built against morgan-cooking `0395bdd`. The handoff report, with the transfer manifest, the sweep and the verification record, is `docs/rendering/demo.md` on that branch. Its ledger is `docs/rendering/roadmap.md` there. Its images, gallery, QA drivers (`tools/verify-*.mjs`) and single-file preview stayed on the branch. Open: the volcano (E4, #128), laptop performance (deferred to the Godot port), and a cliff that can hide a mast or herd from some bearings.

The notes below are from the first transfer.

This work was done on the `morgan-cooking-slop` branch and merged into `morgan-cooking` at `b4dbb71`. The branch's single-file preview build and its workflow were not brought across; the Pages previews serve this branch as before.

## Visual comparison

The baseline is `6bb4ed3` from morgan-cooking. Both close-ups use seed 3645, the home tile, distance 25, pitch 0.96, Balanced graphics and 1440 × 900 Chromium. Animation phase varies. The right-hand mountain shows the new side light, while the channels behind the forest show changes to water and bank shading.

| Baseline | Preview |
| --- | --- |
| ![Original island](baseline.webp) | ![Side-lit relief, darker contact edges and layered water](preview.webp) |

![High quality overview of the island](high.webp)

## Frame design and ownership

Keep the illustrated hex board readable at colony scale. A single forward scene render uses Three.js r128, MSAA, cached directional shadows and existing transparent ordering. The DOM remains independent of lighting. Screen-space reflections, history buffers and full-screen occlusion would add bandwidth and complicate transparent water and moving overlays. The current implementation shades surfaces directly.

| Owner | Dependencies and completed work | Constraint |
| --- | --- | --- |
| World | Terrain height and orientation feed vertex shelter. A padded atlas batches beach strips. Sparse instance changes accumulate until upload. | At most nine beach pieces per tile, one shore draw. Atlas adds about 1.25 MiB before mipmaps. |
| Light | Climate and weather drive sky, key and depth fog. Static building joins receive contact shading during welding. One normalized byte identifies steel finish. | Fixed 2048² shadow map. Balanced refreshes moving casters at most every sixth frame and 10 Hz, High every third and 20 Hz. Structural edits invalidate immediately. |
| FX | Wet edges feed a cached 512² coast mask. Ocean shading combines Fresnel-like edge brightening, wave interference and light-aware surf. | Low skips secondary waves and shadows. High perturbs lighting normals without moving picks or coast geometry. No per-frame canvas rasterization. |
| World and integration | Two instanced batches per fish school preserve body and tail transforms. Static painted decor and mountains submit by 4 × 4 axial region and shadow flag. | Keep local CPU geometry to rebuild only dirty regions before rendering. Animated children and transparent water stay outside the batches. |
| Integration and review | Release tile, site, school, horizon and region resources on replacement. Refresh the last moving shadow on pause. | Never dispose shared primitive buffers with their owners. Inspect renderer counters after multiple replacements in one WebGL context. |

## Measurements

Full-resolution native Chromium, ANGLE OpenGL on GeForce RTX 3070, seed 3645, Balanced, same 271 tiles. The existing perf fixture adds 90 sites and runs at 4× for six seconds. Two runs per build reproduced the same draw ranges and triangle counts. Times are shown in run order. Draw counts are the observed minimum and maximum reported by Three, which may exclude internal shadow passes. Times measure CPU script and submission, not GPU execution. Scheduling and concurrent work affect them.

| Metric | Baseline | Preview |
| --- | ---: | ---: |
| Empty island draws | 387–393 | 125–133 |
| Empty island triangles | 108,200 | 108,200 |
| 90-site draws | 784–788 | 587–591 |
| 90-site triangles | 138,266 | 138,266 |
| Script ms/frame | 14.88 / 9.15 | 7.46 / 7.38 |
| Render call ms/frame | 8.70 / 5.12 | 4.50 / 4.48 |
| Frames sampled | 309 / 360 | 361 / 361 |

The isolated shoal check compared 8,200 body and tail transforms with maximum absolute error below 3e-8. Five repeated archipelago builds in sketch mode held at 61 geometries, 9 textures and 107 calls each. These counters do not measure memory in bytes.

## Validation

The rules suite passed with 41 decision options exercised. The 42 browser checks passed in 153 seconds on native Chromium at sketch resolution. Separate full-resolution runs covered the three quality tiers, the events sequence, matched portraits and the benchmark.
Two test assumptions surfaced in review. The event fixture now inspects a ruin before dock construction can claim it. A synthetic touch rotation can consume the next tap in Chromium on both builds, so the touch check separates those gestures. No simulation rules changed.

## Reproduction

Run from the repository root. Set CHROME to the installed Chromium executable. Leave NATIVE_GL unset for software rendering. Confirm the adapter printed by portrait before reporting hardware results. Pictures land in `shots/`.

```sh
npm ci
export CHROME=/usr/bin/chromium NATIVE_GL=1
npm test
LANES=4 npm run check
FULL=1 ISLAND_SEED=3645 node tools/shot.mjs portrait.mjs
FULL=1 CAPTURE_TIERS=1 node tools/shot.mjs check-quality.mjs
FULL=1 ISLAND_SEED=3645 npm run perf
```

## Follow-up

- Profile large colonies on integrated graphics and physical touch devices. Check GPU frame times separately from CPU submission.
- Measure CPU rebuild cost and retained arrays before increasing region size. Large regions can submit offscreen triangles during close zooms.
- Check distant beach mip seams on lower precision mobile GPUs. Preserve the wet-edge, tool and pollution ordering when changing water.
- Recheck shader chunk names and instance update ranges before changing the pinned Three.js version.
