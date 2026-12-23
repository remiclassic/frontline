# Tree review, Green Valley

## Frame pacing follow-up

The [CPU investigation](tree-fps.md) covers the change to the idle touch HUD and the new benchmark controls. TypeScript passed. The [full suite](../tmp/trees-r4-full.log) passed 4,210 tests in 522 files and skipped the opt-in peer file. The [peer run](../tmp/trees-r4-peer.log) passed all 30 scenarios separately. The [new test](../tests/fieldworkVisibility.test.ts) covers repeated HUD visibility writes.

Open the [comparison viewer](../output/trees/index.html) to switch between the supplied mockup, original game and updated trees.

The reference bridge camera is the **woods** preset in the real game review scene. Its position is (-143, 16.110, 118) with yaw -2.31, pitch 0.25 and 62° field of view. The landscape includes existing lanterns, pennants and railings. The revised elders have curved trunks and leaf sprays. Their shaded undersides are darker and branches straighter than the reference.

Paired JPEGs and JSON measurements are in `output/trees`. The separate **bridge** preset shows the footbridge. The scope view uses an 18° lens to exercise zoomed LOD. Supporting captures represent intermediate migration checkpoints. The bridge camera, zoom and live benchmarks received a further pass after LOD and art tuning.

## Mobile meadow, third pass

The budget covers tree submissions in the Green Valley meadow preset. At 844 x 390 with touch emulation, Low quality and morning light, WebGL submitted 39 tree draws (previously 42), 51,856 tree triangles (previously 54,440) and 160 total draws (previously 163).

The renderer now checks individual bounds in distant batches whose shared bounds intersect the view. The [regression test](../tests/meadowVisibility.test.ts) verifies that all 3,056 active trees retain the previous detail distribution and that every one of the 896 tree spheres intersecting the frustum belongs to a submitted batch.

Compare the [previous](../output/trees/round3-base-mobile-meadow.png) and [current](../output/trees/round3-final-mobile-meadow.png) frames. The [pixel comparison](../output/trees/round3-pixels.json) found changes in 655 of 329,160 pixels. The maximum channel difference was 6 on a 255-point scale. Two baseline captures differed in 28 pixels by at most one step.

TypeScript passed and all 26 gallery views loaded. The [full run](../tmp/trees-r3-full.log) passed 4,209 tests in 521 files with one opt-in file skipped. The [separate peer run](../tmp/trees-r3-peer.log) passed all 30 simulations with PEER_COMBAT=1. See the [frame pacing report](tree-fps.md) for the live benchmarks.

## Second pass regression results

TypeScript completed without errors. The full Vitest command on the final source completed with 4,208 tests passing in 520 files and no failures. The remaining file skips by default. Running it separately with PEER_COMBAT enabled exercised all 30 two-player practice story battles successfully. This checks the input-driven simulation. Live network latency and physical mobile performance remain untested.

- [Full suite log](../tmp/trees-full-final.log) from `npm test -- --maxWorkers=4 --reporter=verbose`
- [Peer simulation log](../tmp/trees-full-peer.log) from `npx vitest run tests/peerCombat.test.ts --reporter=verbose` with `PEER_COMBAT=1`
- [TypeScript log](../tmp/trees-finalcheck.log) from `npm run typecheck`

## Second pass, geometry storage and culling

The second comparison uses the first overhaul as its baseline. Original before captures are unchanged. In `output/trees/round2-pairs.jpg`, the left column shows this baseline and the right column shows the optimized build. The rows show the aqueduct, 18° zoom, meadow, WebGPU aqueduct and touch aqueduct. Branches have more pronounced curves, and upper sprays read distinctly against the sky. Both backends retained the foreground silhouettes. The broad upper crowns still have more angular edges than the mockup.

| Camera | Visible tree batches | Tree triangles | Whole frame draws | Whole frame triangles |
|---|---:|---:|---:|---:|
| woods | 66 / 60 | 224,207 / 212,157 | 206 / 199 | 962,129 / 959,031 |
| scope | 48 / 40 | 354,875 / 360,419 | 173 / 165 | 1,161,816 / 1,182,756 |
| meadow | 82 / 80 | 171,438 / 166,102 | 245 / 243 | 946,021 / 942,917 |
| gpu-woods | 66 / 60 | 224,207 / 212,157 | 205 / 199 | 962,117 / 959,091 |
| mobile-woods | 54 / 34 | 114,966 / 47,046 | 139 / 119 | 426,419 / 360,731 |

The additional touch meadow camera recorded 42 tree batches and 54,440 tree triangles, two batches above the proposed touch budget. Vertex attribute arrays in the desktop bridge view fell from 14,904,132 to 9,453,138 bytes and touch storage fell to 3,026,616 bytes. Instance matrices accounted for 1,968,960 bytes in the touch scene. These numbers measure CPU arrays. The driver may allocate additional storage.

### Emulated touch timing

Chrome ran the 844 × 390 low-quality WebGL 2 camera with 90 warmup frames and 300 sampled intervals. The mean render time is the game's CPU counter. No GPU timing sample was available.

| Run | Mean FPS | Low FPS | P95 ms | P99 ms | CPU render ms | Mean frame triangles |
|---|---:|---:|---:|---:|---:|---:|
| base | 91.0 | 60.0 | 12.7 | 16.5 | 8.79 | 427,703 |
| final | 240.0 | 225.6 | 4.3 | 4.4 | 1.90 | 361,290 |

The host's workload changed between these short samples. Treat the FPS difference as an observation under varying load. It cannot establish a causal speedup or predict phone performance. The fixed-camera batch and triangle counts provide a more reliable comparison.

To reproduce this matrix set `MATRIX=trees` and run `node tools/tree-review.mjs round2-final woods scope meadow bench`. Use the label `round2-base` for the preserved source under `node_modules/.tree-round2/src`. The bridge view appears on WebGL 2, WebGPU and touch. The scope runs on WebGL 2 desktop, and only the touch profile runs live timing.

### Repeat timing after the test workers exited

Two extra pairs ran on the same emulated low profile in reverse order. The first pair ran baseline first. The second ran the updated version first. All four runs used 300 measured intervals. The timing difference in the first pair did not repeat, so no consistent FPS gain can be claimed. In both pairs the scene submitted roughly 15% fewer triangles on average. The updated map loaded in 893–898 ms compared with 946–1,047 ms on the first pass.

| Sample | Mean FPS | 1% low | P95 ms | P99 ms | CPU render ms | Mean frame triangles |
|---|---:|---:|---:|---:|---:|---:|
| A baseline | 240.0 | 227.3 | 4.3 | 4.3 | 1.86 | 427,010 |
| A updated | 106.4 | 61.1 | 12.6 | 16.3 | 7.33 | 361,975 |
| B updated | 240.0 | 229.0 | 4.3 | 4.3 | 1.70 | 361,322 |
| B baseline | 240.0 | 222.2 | 4.3 | 4.4 | 1.82 | 426,998 |

The separate [CPU profile](../tmp/trees-final-cpu.log) measured tree sorting over 100 five-metre camera steps after warmup. Green Valley median times were 0.344 ms and 0.249 ms with P95 of 0.888 and 0.302 ms. Frostline measured 0.247 ms median and 0.529 ms P95. The two valley visits produced matching LOD counts and disposal checks passed.

## First pass, five simulation steps

Numbers include the entire frame. Active vegetation includes batches outside the camera frustum and any instanced ground cover managed by the same groups. These totals are upper bounds. Bytes count allocated vertex attributes and instance matrices, excluding driver overhead.

| Camera | Draws before / after | Triangles before / after | Active batches / instances / tris after |
|---|---:|---:|---:|
| woods | 210 / 206 | 932,354 / 962,109 | 154 / 6,153 / 350,411 |
| scope | 173 / 173 | 835,470 / 1,161,816 | 183 / 6,153 / 550,243 |
| gpu-woods | 209 / 206 | 932,382 / 962,129 | 154 / 6,153 / 350,411 |
| mobile-woods | 140 / 140 | 459,064 / 426,391 | 113 / 6,153 / 192,803 |
| bridge | 173 / 191 | 825,115 / 813,428 | — |
| castle | 244 / 269 | 1,322,494 / 1,309,072 | — |
| snow | 171 / 180 | 863,464 / 880,208 | — |
| autumn | 202 / 233 | 930,822 / 1,057,917 | — |
| coast | 182 / 195 | 948,342 / 935,785 | — |
| reactor | 207 / 226 | 538,815 / 539,469 | — |
| ironwood | 322 / 330 | 952,452 / 933,880 | — |
| aerial | 227 / 244 | 1,021,837 / 1,130,318 | — |
| night | 201 / 217 | 911,116 / 1,101,931 | — |
| meadow | 255 / 245 | 1,007,660 / 948,474 | 147 / 6,153 / 256,238 |
| battle | 158 / 160 | 707,234 / 705,443 | 62 / 2,599 / 134,152 |
| grove | 195 / 209 | 920,840 / 878,103 | 132 / 4,438 / 277,753 |
| snowforest | 124 / 128 | 737,573 / 750,365 | 63 / 4,944 / 277,417 |
| foot | 202 / 203 | 882,944 / 864,832 | 155 / 6,153 / 290,516 |

## First pass, live timing

Headless desktop Chrome, 300 requestAnimationFrame intervals after 90 warmup frames. Each entry shows before / after. The low estimate uses the three longest intervals. The machine was also running development tools and tests. The two WebGL desktop captures ran sequentially. Other live samples had different background load and were excluded. The final live frames contained 934,074 and 668,509 triangles respectively. Frame pacing and render workload varied, so these brief samples cannot isolate vegetation cost or establish device targets.

| Profile | Mean FPS | Low FPS | P95 ms | P99 ms |
|---|---:|---:|---:|---:|
| WebGL 2 high 1280×720 | 180.0 / 108.3 | 117.2 / 51.3 | 8.4 / 16.7 | 8.4 / 16.8 |

## First-pass repeat runs with reversed order

After the four-worker regression run exited, two more WebGL 2 High pairs used 90 warmup frames and 300 measured intervals each. Other processes on the machine could still compete for resources. Each cell lists original / updated. The file labels under output/trees are repeat and timed.

| Order | Mean FPS | 1% low FPS | P95 ms | P99 ms | Render submission ms | Map load ms |
|---|---:|---:|---:|---:|---:|---:|
| Updated first (repeat) | 209.3 / 181.4 | 118.6 / 115.4 | 8.3 / 8.4 | 8.4 / 8.5 | 3.41 / 4.26 | 922 / 1,031 |
| Original first (timed) | 185.6 / 218.2 | 117.2 / 119.1 | 8.4 / 8.3 | 8.5 / 8.4 | 3.96 / 3.47 | 894 / 1,036 |

In both pairs the second run was faster. The direction of the FPS difference depended on run order. Average submitted geometry increased from about 787k to 811k-815k triangles. Load times rose by 109-142 ms. The renderer timestamp readings of 59-64 ms were inconsistent with frame cadence and are unsuitable for estimating incremental GPU time. Two exploratory files labelled idle invoked the game's separate profiling workload and are excluded. To repeat the timestamp experiment set PROFILE=1 for the review tool, which uses the gpu query switch.

## First-pass regression record

The broad run began during development and recorded 4,193 passes, 11 failures and one skip. All failures were in artReview, treeLevels and vehicledepth. After the skyline budget fix, instance update optimization and isolation of the damage-roll seed, all 87 tests in those files passed together. The additional map disposal and return test passed separately. The headless timing methodology and camera counts are in [the migration report](TreeMigration.md). TypeScript passed. See the second-pass results above for the subsequent run.

## Limits

These runs did not measure dedicated weapon POV, networked multiplayer load, physical mobile thermals, long-session GPU memory recovery or isolated GPU and shadow timings. Touch emulation uses desktop hardware. No claim of sustained performance or gameplay parity follows from these images.

For a fresh current-build review install Playwright Core with `npm install --prefix node_modules/.tree-tools playwright-core`, then run `node tools/tree-review.mjs after woods scope bench`. Set the MATRIX environment variable to 1 to include WebGPU and emulated touch. A before run requires the original source snapshot at `node_modules/.tree-base/src`.

## Warcamp

The medium-quality WebGL 2 landing camera at 17.65 hours in clear weather recorded 479 to 478 calls and 1,127,552 to 1,092,243 triangles. This separate live comparison uses 30 frames of settling time.

## First pass, tree batches in the camera frustum

The following fixed-camera values count whole visible instancing batches, excluding grass. They include individual trees outside the image when another tree in their batch is in view. Shadow passes are excluded.

- woods had 58 to 66 batches, 2,710 to 2,624 instances and 199,948 to 224,207 triangles. Final near-to-far LOD counts were [18, 57, 257, 689, 1603].

- scope had 45 to 48 batches, 2,119 to 1,918 instances and 177,347 to 354,875 triangles. Final near-to-far LOD counts were [46, 113, 452, 780, 527].

- gpu-woods had 58 to 66 batches, 2,710 to 2,624 instances and 199,948 to 224,207 triangles. Final near-to-far LOD counts were [18, 57, 257, 689, 1603].

- mobile-woods had 55 to 54 batches, 3,612 to 3,589 instances and 151,186 to 114,966 triangles. Final near-to-far LOD counts were [0, 4, 24, 121, 3440].

The desktop scene allocated 1,912,248 to 14,904,132 bytes for vegetation attributes and 1,181,376 to 1,968,960 bytes for instance matrices.

In the first pass the desktop bridge view stayed below the proposed 80-call budget. The meadow view reached 82 batches. Touch emulation exceeded the 40-call target by 14 batches. The 114,966 touch and 224,207 desktop tree triangles in the woods scene were within their respective proposed triangle budgets.

