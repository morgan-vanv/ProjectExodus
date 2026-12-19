# Desktop observations · Ocean A

All timings are milliseconds. Compare the transferred renderer on main `ec58cd4`, the updated rules on Morgan `b5854b8`, and Part A `752f6da` on the same machine. Also see the [handoff](ocean-a.md).

The final PR #147 sync preserved every renderer hunk. See the [handoff release check](ocean-a.md#pr-147-release-check) for a second standard benchmark on those rules. In the matched matrix below, 23 of 24 script samples improved. The 720p Balanced dense orbit rose from 6.489 to 6.795 ms, with p95 unchanged at 16.7 ms.

## What ran

Native Chromium, ANGLE OpenGL ES on GeForce RTX 3070, device pixel ratio 1. Both 16∶9 desktop viewports use each preset as shipped. Low caps the 1920×1080 viewport at a 1520×855 drawing buffer. The initial driver queried dimensions too early, before the preset finished resizing. Later captures read them at the end of each run. Frame counters were sampled after warm-up throughout.

Seed 3645. Opening is a real 9-site save at five minutes. Late is the same playthrough in rocket assembly at 2,034 simulation seconds with 34 sites, developer supplies and research after 30 minutes. A simultaneous coastal loss during the orbit is the main long frame. Dense uses the deterministic 90-site layout from the performance tool. Paused holds that layout and camera stationary. Speed 4× for moving scenes, one orbit at distance 56. Warm up for 1.2 seconds, wait 12 more frames when paused, then sample four seconds. Timing uses consecutive requestAnimationFrame timestamps. p95 uses nearest rank. Calls and triangles are medians. Geometry and texture counts are Three's resource counters at the end of the window. Script is the developer frame accumulator divided by rendered frames, including the JS render call. It does not measure GPU completion. A 60 Hz ceiling masks small speed differences. A single longest frame can vary substantially across repeats.

## Morgan → Part A

This is the primary comparison. The rules and all 24 input save hashes and drawing buffer dimensions match. The reading at left is a fresh run on Morgan without the four presentation files from slop. Each value at right comes from the reviewed preview. The initial table below preserves the original measurements from the start of the run.

|Viewport|Quality|Save|p95|Longest|Draws|Triangles|Geometries|Textures|Script|
|---|---|---|---|---|---|---|---|---|---|
|1280×720|low|opening|16.8 → 16.7|16.8 → 16.8|176 → 130|117838 → 119294|136 → 138|9 → 9|4.106 → 3.693|
|1280×720|low|late|16.7 → 16.7|83.2 → 66.7|336 → 233|130716 → 134122|191 → 203|10 → 10|6.052 → 5.296|
|1280×720|low|dense|16.8 → 16.7|33.4 → 16.8|537 → 411|160396 → 163996|290 → 311|10 → 10|10.355 → 6.062|
|1280×720|low|paused|16.7 → 16.7|16.8 → 16.8|522 → 396|160072 → 163672|290 → 311|10 → 10|5.892 → 5.046|
|1280×720|balanced|opening|16.8 → 16.7|16.8 → 16.8|176 → 130|119014 → 120470|136 → 138|10 → 10|4.348 → 3.802|
|1280×720|balanced|late|16.8 → 16.8|66.7 → 50.1|336 → 233|133068 → 136474|191 → 203|11 → 11|6.163 → 5.838|
|1280×720|balanced|dense|16.7 → 16.7|16.8 → 16.8|537 → 411|163420 → 167020|290 → 311|11 → 11|6.489 → 6.795|
|1280×720|balanced|paused|16.7 → 16.8|16.8 → 16.8|522 → 396|163096 → 166696|290 → 311|11 → 11|6.272 → 5.56|
|1280×720|high|opening|16.7 → 16.8|16.8 → 16.8|176 → 130|119014 → 120470|136 → 138|10 → 10|5.249 → 4.59|
|1280×720|high|late|16.8 → 16.7|66.8 → 50|336 → 233|133068 → 136474|191 → 203|11 → 11|6.788 → 5.775|
|1280×720|high|dense|16.8 → 16.7|16.8 → 16.8|537 → 411|163420 → 167020|290 → 311|11 → 11|7.001 → 6.861|
|1280×720|high|paused|16.7 → 16.7|16.8 → 16.8|522 → 396|163096 → 166696|290 → 311|11 → 11|6.324 → 5.308|
|1920×1080|low|opening|16.7 → 16.7|16.8 → 16.8|176 → 130|117838 → 119294|136 → 138|9 → 9|4.462 → 3.795|
|1920×1080|low|late|16.8 → 16.7|66.6 → 50|336 → 233|130716 → 134122|191 → 203|10 → 10|6.101 → 5.305|
|1920×1080|low|dense|16.8 → 16.7|16.8 → 16.8|537 → 411|160396 → 163996|290 → 311|10 → 10|6.637 → 6.109|
|1920×1080|low|paused|16.7 → 16.7|16.8 → 16.8|522 → 397|160072 → 163694|290 → 311|10 → 10|5.768 → 5.108|
|1920×1080|balanced|opening|16.7 → 16.7|16.8 → 16.8|176 → 130|119014 → 120470|136 → 138|10 → 10|4.461 → 4.214|
|1920×1080|balanced|late|16.7 → 16.8|83.4 → 50|336 → 233|133068 → 136474|191 → 203|11 → 11|7.046 → 5.881|
|1920×1080|balanced|dense|16.7 → 16.7|16.8 → 16.8|537 → 411|163420 → 167020|290 → 311|11 → 11|7.418 → 6.153|
|1920×1080|balanced|paused|16.7 → 16.8|16.8 → 16.8|522 → 396|163096 → 166696|290 → 311|11 → 11|6.058 → 5.243|
|1920×1080|high|opening|16.7 → 16.7|16.8 → 16.8|176 → 130|119014 → 120470|136 → 138|10 → 10|4.895 → 3.944|
|1920×1080|high|late|16.8 → 16.7|133.3 → 50|336 → 233|133068 → 136474|191 → 203|11 → 11|7.064 → 5.499|
|1920×1080|high|dense|16.8 → 16.8|33.4 → 16.8|537 → 411|163420 → 167020|290 → 311|11 → 11|8.597 → 6.33|
|1920×1080|high|paused|16.8 → 16.7|16.8 → 16.8|522 → 397|163096 → 166718|290 → 311|11 → 11|6.87 → 5.417|

## Initial → final

Each pair runs from the initial revision to the finished Part A renderer. The opening and late input JSON files have identical hashes across the comparison. The rules changed between initial and final, including PRs #144 and #145. The deterministic placement generator gave 86 of the same 90 type and tile pairs. Compare the unchanged-layout measurements below to separate the renderer impact. Full-size screenshots and raw JSON lines stay in ignored local storage.

|Viewport|Quality|Save|p95|Longest|Draws|Triangles|Geometries|Textures|Script|
|---|---|---|---|---|---|---|---|---|---|
|1280×720|low|opening|16.7 → 16.7|16.8 → 16.8|176 → 130|117838 → 119294|136 → 138|9 → 9|4.007 → 3.693|
|1280×720|low|late|16.7 → 16.7|66.7 → 66.7|336 → 233|130716 → 134122|191 → 203|10 → 10|5.638 → 5.296|
|1280×720|low|dense|16.7 → 16.7|16.8 → 16.8|531 → 411|159964 → 163996|288 → 311|10 → 10|6.454 → 6.062|
|1280×720|low|paused|16.7 → 16.7|16.8 → 16.8|516 → 396|159640 → 163672|288 → 311|10 → 10|6.022 → 5.046|
|1280×720|balanced|opening|16.8 → 16.7|16.8 → 16.8|176 → 130|119014 → 120470|136 → 138|10 → 10|5.034 → 3.802|
|1280×720|balanced|late|16.8 → 16.8|83.4 → 50.1|336 → 233|133068 → 136474|191 → 203|11 → 11|6.258 → 5.838|
|1280×720|balanced|dense|16.7 → 16.7|16.8 → 16.8|531 → 411|162988 → 167020|288 → 311|11 → 11|7.019 → 6.795|
|1280×720|balanced|paused|16.7 → 16.8|16.8 → 16.8|516 → 396|162664 → 166696|288 → 311|11 → 11|6.031 → 5.56|
|1280×720|high|opening|16.7 → 16.8|16.8 → 16.8|176 → 130|119014 → 120470|136 → 138|10 → 10|4.577 → 4.59|
|1280×720|high|late|16.8 → 16.7|83.4 → 50|336 → 233|133068 → 136474|191 → 203|11 → 11|7.081 → 5.775|
|1280×720|high|dense|16.7 → 16.7|16.8 → 16.8|531 → 411|162988 → 167020|288 → 311|11 → 11|6.876 → 6.861|
|1280×720|high|paused|16.8 → 16.7|16.8 → 16.8|516 → 396|162664 → 166696|288 → 311|11 → 11|5.997 → 5.308|
|1920×1080|low|opening|16.8 → 16.7|50 → 16.8|176 → 130|117838 → 119294|136 → 138|9 → 9|4.003 → 3.795|
|1920×1080|low|late|16.8 → 16.7|66.6 → 50|336 → 233|130716 → 134122|191 → 203|10 → 10|5.986 → 5.305|
|1920×1080|low|dense|16.7 → 16.7|16.8 → 16.8|531 → 411|159964 → 163996|288 → 311|10 → 10|6.129 → 6.109|
|1920×1080|low|paused|16.8 → 16.7|16.8 → 16.8|516 → 397|159640 → 163694|288 → 311|10 → 10|6.181 → 5.108|
|1920×1080|balanced|opening|16.7 → 16.7|16.8 → 16.8|176 → 130|119014 → 120470|136 → 138|10 → 10|4.608 → 4.214|
|1920×1080|balanced|late|16.8 → 16.8|66.6 → 50|336 → 233|133068 → 136474|191 → 203|11 → 11|6.417 → 5.881|
|1920×1080|balanced|dense|16.7 → 16.7|16.8 → 16.8|531 → 411|162988 → 167020|288 → 311|11 → 11|7.249 → 6.153|
|1920×1080|balanced|paused|16.7 → 16.8|16.8 → 16.8|516 → 396|162664 → 166696|288 → 311|11 → 11|6.622 → 5.243|
|1920×1080|high|opening|16.8 → 16.7|16.8 → 16.8|176 → 130|119014 → 120470|136 → 138|10 → 10|4.817 → 3.944|
|1920×1080|high|late|16.8 → 16.7|100 → 50|336 → 233|133068 → 136474|191 → 203|11 → 11|9.212 → 5.499|
|1920×1080|high|dense|16.8 → 16.8|33.2 → 16.8|531 → 411|162932 → 167020|288 → 311|11 → 11|9.076 → 6.33|
|1920×1080|high|paused|16.7 → 16.7|16.8 → 16.8|516 → 397|162664 → 166718|288 → 311|11 → 11|6.729 → 5.417|

## Matching 90-site saves

These dense and paused samples compare `ec58cd4` and `d6e3068` with the identical original rules, save and layout, before Ocean A. The tables above also include the new coral, birds, kelp and sea surface code. The pre-ocean Low 720p capture coincided with a separate rules test. Timings for that capture are less reliable.

|Viewport|Quality|Save|p95|Longest|Draws|Triangles|Geometries|Textures|Script|
|---|---|---|---|---|---|---|---|---|---|
|1280×720|low|dense|16.7 → 16.8|16.8 → 66.6|531 → 408|159964 → 162950|288 → 307|10 → 10|6.454 → 7.899|
|1280×720|low|paused|16.7 → 16.7|16.8 → 16.8|516 → 392|159640 → 162234|288 → 307|10 → 10|6.022 → 5.4|
|1280×720|balanced|dense|16.7 → 16.8|16.8 → 33.3|531 → 409|162988 → 166142|288 → 307|11 → 11|7.019 → 7.721|
|1280×720|balanced|paused|16.7 → 16.7|16.8 → 16.8|516 → 394|162664 → 165818|288 → 307|11 → 11|6.031 → 6.049|
|1280×720|high|dense|16.7 → 16.7|16.8 → 33.4|531 → 409|162988 → 166142|288 → 307|11 → 11|6.876 → 7.787|
|1280×720|high|paused|16.8 → 16.7|16.8 → 16.8|516 → 394|162664 → 165818|288 → 307|11 → 11|5.997 → 5.736|
|1920×1080|low|dense|16.7 → 16.8|16.8 → 16.8|531 → 409|159964 → 163118|288 → 307|10 → 10|6.129 → 6.095|
|1920×1080|low|paused|16.8 → 16.7|16.8 → 16.8|516 → 394|159640 → 162794|288 → 307|10 → 10|6.181 → 5.342|
|1920×1080|balanced|dense|16.7 → 16.8|16.8 → 16.8|531 → 409|162988 → 166142|288 → 307|11 → 11|7.249 → 6.532|
|1920×1080|balanced|paused|16.7 → 16.7|16.8 → 16.8|516 → 394|162664 → 165818|288 → 307|11 → 11|6.622 → 5.097|
|1920×1080|high|dense|16.8 → 16.7|33.2 → 16.8|531 → 409|162932 → 166142|288 → 307|11 → 11|9.076 → 6.376|
|1920×1080|high|paused|16.7 → 16.7|16.8 → 16.8|516 → 394|162664 → 165818|288 → 307|11 → 11|6.729 → 4.962|

## Individual changes

Consecutive builds at 1280×720 Balanced, same camera and seed. Each row's baseline is the preceding row for that save. The last step includes syncs up through Morgan `b5854b8`, sea shading and marine life. The Low shader bypasses the two shore waves outside the breaker mask. No Low-only art assets, custom renderer, or new render target.

|Save|Change|p95|Longest|Draws|Triangles|Geometries|Textures|Script|
|---|---|---|---|---|---|---|---|---|
|opening|Main|16.8|16.8|176|119014|136|10|5.034|
|opening|Land, events, harbor|16.8|16.8|174|120470|136|10|4.331|
|opening|Weld rotors|16.7|16.8|148|120470|136|10|4.176|
|opening|Batch and cull fish|16.8|16.8|130|120470|136|10|4.439|
|opening|Defer masks and hold poses|16.7|16.8|130|120470|136|10|4.034|
|opening|Coalesce flood updates|16.7|16.8|130|120470|136|10|4.016|
|opening|Part A|16.7|16.8|130|120470|138|10|3.802|
|late|Main|16.8|83.4|336|133068|191|11|6.258|
|late|Land, events, harbor|16.8|83.3|322|136452|194|11|6.969|
|late|Weld rotors|16.7|83.4|252|136452|201|11|5.901|
|late|Batch and cull fish|16.8|83.4|232|136452|201|11|5.984|
|late|Defer masks and hold poses|16.7|99.9|232|136452|201|11|6.116|
|late|Coalesce flood updates|16.8|66.6|232|136452|201|11|5.758|
|late|Part A|16.8|50.1|233|136474|203|11|5.838|
|dense|Main|16.7|16.8|531|162988|288|11|7.019|
|dense|Land, events, harbor|16.8|16.8|515|166142|299|11|6.874|
|dense|Weld rotors|16.8|16.8|427|166142|307|11|6.366|
|dense|Batch and cull fish|16.8|16.8|409|166142|307|11|6.057|
|dense|Defer masks and hold poses|16.7|16.8|409|166142|307|11|6.699|
|dense|Coalesce flood updates|16.7|16.8|409|166086|307|11|7.836|
|dense|Part A|16.7|16.8|411|167020|311|11|6.795|
|paused|Main|16.7|16.8|516|162664|288|11|6.031|
|paused|Land, events, harbor|16.7|16.8|500|165818|299|11|5.889|
|paused|Weld rotors|16.7|16.8|412|165818|307|11|5.806|
|paused|Batch and cull fish|16.7|16.8|394|165818|307|11|5.624|
|paused|Defer masks and hold poses|16.7|16.8|394|165818|307|11|5.578|
|paused|Coalesce flood updates|16.8|16.8|394|165818|307|11|5.853|
|paused|Part A|16.8|16.8|396|166696|311|11|5.56|

The initial polish added equipment, mooring lines and more recognizable ruins. Rotor welding exchanges a few additional resident geometries for fewer submissions. The fish change preserves the number of visible fish and triangles in the wide fixture. It shares body and tail buffers, repacking only visible shoals during close views. The last two CPU changes did not reliably improve every script sample. The focused commuter test measured 384 instead of 10,240 bytes sent for a moving opening frame and zero instead of 40,960 bytes over four paused frames. Opening land masks skipped 525 and 479 unused attachments on the two maps. On the bulk coast loss the profiler counted 34 decoration updates instead of 91. No reduction in simulation ticks is required.

The separate pre-ocean matrix used `d6e3068` against the original rules. The first Low 720p late window overlapped the rules suite and measured 33.3 ms p95 and 133.3 ms maximum. Use the isolated final Low numbers above. The other pre-ocean 1080p High late sample was 16.7 / 49.9 ms at 232 median calls. Variations across runs are visible in the tables.

## Water cost

At a fixed wide camera on Balanced with one planted kelp bed and one sunk reef, the final shader composites the shared pollution tint once. At ocean 0.15 the prior Part A build used 260 draws on Island and 294 on Spine. The final build uses 133 and 143 respectively, identical to the clear ocean on the same frames. The test also checks that a local plume still renders at high ocean pollution. Seven adjacent coral gardens added 3 submissions and 2,065 triangles at both distance 18 and 56. Kelp uses one shared draw with 525 triangles per healthy patch and 150 when sparse. Visible gulls add one shared draw and landing spray at most one more.

## Standard performance tool

### Main

- Empty island used 118-125 draw calls, 126 on show, 271 tiles, 111034 triangles, 805 meshes
- 90 sites at 4× used 505 draw calls on a plain frame and 523 on a shadow frame · 524 meshes on show of which 320 cast shadows and 271 are tiles · 163048 triangles, 1190 meshes, 1877 DOM nodes
- script per frame 7.11 ms over 361 frames | render call 4.39 ms | one rules tick 2.66 ms (0.3 a frame) | one hud pass 3.42 ms
- With a tool in hand, script per frame 7.14 ms | one hud pass 4.43 ms | 526 draw calls

### Morgan

- Empty island used 124-131 draw calls, 132 on show, 271 tiles, 111466 triangles, 813 meshes
- 90 sites at 4× used 511 draw calls on a plain frame and 529 on a shadow frame · 530 meshes on show of which 320 cast shadows and 271 are tiles · 163480 triangles, 1198 meshes, 1879 DOM nodes
- script per frame 6.93 ms over 361 frames | render call 4.22 ms | one rules tick 2.67 ms (0.3 a frame) | one hud pass 3.57 ms
- With a tool in hand, script per frame 6.99 ms | one hud pass 4.39 ms | 532 draw calls

### Final

- Empty island used 102-109 draw calls, 110 on show, 271 tiles, 111912 triangles, 268 meshes
- 90 sites at 4× used 397 draw calls on a plain frame and 416 on a shadow frame · 417 meshes on show of which 229 cast shadows and 271 are tiles · 166670 triangles, 592 meshes, 1879 DOM nodes
- script per frame 6.49 ms over 360 frames | render call 3.47 ms | one rules tick 2.82 ms (0.3 a frame) | one hud pass 3.45 ms
- With a tool in hand, script per frame 6.85 ms | one hud pass 4.59 ms | 418 draw calls

## Reproduce from the preview checkout

Use a fresh directory per sample. Point PREVIEW to each built portable HTML file in turn, keeping the two fixture files fixed. Read the JSON lines in the output directory for raw intervals, source and fixture hashes, render sizes, frame totals, rules ticks and component timings.

```sh
export CHROME=/usr/bin/chromium NATIVE_GL=1
npm run build
SWEEP=1 SEEDS=3645 FIXTURES=dist/ocean/saves node tools/verify-opening.mjs
FULL=1 W=1280 H=720 ISLAND_SEED=3645 npm run perf
OUT=dist/ocean/recheck PREVIEW=dist/Tidefall.html node tools/verify-desktop.mjs
```
