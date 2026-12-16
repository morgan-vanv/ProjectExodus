# Living Diorama · island tiles

## T1 · integrated and capture-tested, 16 December 2026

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
| Guilds tavern and Apartments festival hall, reduced service | Rebuild dormers and lanterns at upgrade. Switch the light batch by effective tier, keep the physical building during shortages, extinguish when idle, wrecked or flooded. Gallery includes fuel and power fallback, working, wreck and flood. The existing pub description still refers to Urbanism for the tavern. |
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
