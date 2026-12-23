# Tree rendering and frame pacing

## Follow-up investigation, December 18

**Two effects were measurable.** CPU throughput on the host changed substantially even while rendering the same view. The game also performed an unnecessary style recalculation on virtually every idle touch frame. The latter is now fixed. No tree, render distance, resolution, animation, frame cap or graphics setting changed.

### Why the frame rate changed

The live meadow test used the same 844 × 390 touch scene, with battle simulation and automatic quality changes disabled. A diagnostic timed 180,000 integer multiply/XOR iterations every tenth frame on the renderer thread. This fixed calculation has no game, browser layout or GPU dependency. The [recording](../output/trees/round4-core-comparison.csv) includes four consecutive windows of 300 frames from one profiled run.

| Window | FPS | CPU probe ms | Render call ms | Draws |
|---|---:|---:|---:|---:|
| 1 | 150.3 | 0.351 | 5.17 | 160 |
| 2 | 60.6 | 0.853 | 13.54 | 160 |
| 3 | 101.3 | 0.479 | 7.85 | 160 |
| 4 | 240.0 | 0.230 | 2.50 | 160 |

In the slowest window, even the independent computation took 3.7 times as long as in the fastest. That makes CPU throughput a confounder for any comparison of single runs. At a 240 Hz refresh rate a frame has about 4.17 ms before the next refresh. Crossing that threshold can turn a small timing change into a missed refresh.

To isolate CPU placement, we changed only the test Chrome renderer's allowed CPU class on the i9-14900HX, keeping the same page loaded. Across five alternating 700-frame samples the original build ran at 142.6, 85.8, 136.9, 83.5 and 145.7 FPS, starting on performance cores. Each sample followed 120 warm-up frames. CPU placement can reproduce the change. The original automatic runs did not log thread residency, and speed still varied within one CPU class. These measurements cannot separate clock changes, heat, power limits or competing work. None of the experiments changed the Windows power plan or existing browser sessions.

### Game fix

Chrome's CPU profile identified the portrait check in Touch.update as a frequent style flush. A DOM observer then found a write to the hidden fieldwork panel on every frame, including the 121 unmeasured callbacks. Fieldwork.tick now checks the attribute before assigning it. This preserves the first hide, cancellation, and reopening behavior. The [regression test](../tests/fieldworkVisibility.test.ts) checks that an idle panel incurs one write when visible, then no further writes until it needs hiding again.

For each of five runs, this removed all 821 redundant writes. Chrome style recalculations fell from 826–836 to 8–17. In a separate alternating comparison with the benchmark processes restricted to performance cores, the baseline recorded 728 and 726 recalculations and the current build recorded 6 and 8. This is a reproducible reduction in work. Both builds still showed timing variability, so no sustained FPS increase is claimed.

The [pixel check](../output/trees/round4-pixels.json) found five pixels changed by one step in the meadow. In the aqueduct view 66,422 pixels changed, with only two differing by more than five steps and a maximum difference of nine. The meadow retained 39 visible tree draws, 1,728 submitted tree instances and 51,856 tree triangles. The aqueduct retained 31, 1,240 and 43,712 respectively. Physical mobile hardware was not measured.

### Final measurements after the test workers exited

In the [meadow comparison](../output/trees/round4-meadow-controlled-fps.md), the earlier build (A) averaged 180.9 and 173.5 FPS and the current build (B) averaged 200.3 and 196.0 FPS. All four samples had an 8.4 ms p95. The CPU probe stayed between 2.1 and 2.3 ms. The [aqueduct comparison](../output/trees/round4-woods-controlled-fps.md) was inconclusive because the probe fell from about 2.2 to 1.0 ms during the final baseline run. In both comparisons B2 had one long render call, 116.7 ms in the meadow and 120.5 ms at the aqueduct. Draw submissions remained constant around the meadow stall. Its cause is unresolved.

A [four-run follow-up](../output/trees/round4-current-trace.json) used only the current meadow build with Chrome timeline and V8 tracing enabled. The CPU probe measured 0.9–1.0 ms. All 2,400 measured intervals were at most 4.8 ms, with each run averaging 240 FPS. The earlier stalls did not recur. A faster host can therefore hide the cost of a frame behind the display refresh limit.

### Repeating the comparison

Run `node tools/tree-fps.mjs node_modules/.tree-round4 meadow` for normal scheduling. On a single-group Windows host, `python tools/tree-fps-windows.py node_modules/.tree-round4 meadow` restricts only the benchmark process tree to the highest available CPU efficiency class and checks that the isolated Chrome renderers inherited it. Use `woods` for the aqueduct. The snapshot directory must contain the earlier src tree. The wrapper does not raise priorities or change the game.

The harness records all four runs including outliers. It times a longer integer probe before and after each measured interval and flags a spread above 25% or repeated FPS differing by over 10% on the same build. These are diagnostic thresholds. They do not discard data or change gameplay. Chrome style counters include warm-up. The dedicated probe in the earlier CSV was shorter and sampled during frames, so its absolute durations are not comparable with the new harness.

## Mobile meadow

The fixed Green Valley meadow camera used 844 × 390, WebGL 2, emulated touch, low quality, a 62° field of view, morning and clear weather. The camera was at (-83, 17.900, 205), yaw -1.12 and pitch 0.08. The measured fog far distance was 300.8. Camera near and far distances were 0.07 and 2600, aspect 2.16410 and projection element 5 was 1.66428. The render buffer was 844 × 390 at pixel ratio 1. Both captures stepped five frames.

| Metric | Before latest culling change | After |
|---|---:|---:|
| Reported whole-frame draw calls | 163 | 160 |
| Whole-frame triangles | 451,636 | 448,572 |
| Tree batches intersecting the frustum | 42 | 39 |
| Instances in those batches | 1,796 | 1,728 |
| Triangles in those batches | 54,440 | 51,856 |

The renderer counts whole-frame submissions. The tree-only values use the meshes' own frustum tests and include all instances in intersecting batches. The three fewer batches bring this view under the proposed 40-call touch target. The fixed images are nearly identical. Of 329,160 pixels, 655 changed in at least one RGB channel and three changed by more than five levels. Maximum difference was 6/255. Two baseline captures differed at 28 pixels by one level. This one pose cannot establish parity across every view or during movement.

PNG captures and camera data use the prefixes `round3-base-mobile-meadow`, `round3-base2-mobile-meadow` and `round3-final-mobile-meadow` under `output/trees`. The second baseline includes projection data. See `round3-pixels.json` for RGB differences, calculated on decoded PNG pixels before any scaling.

## Live aqueduct performance

**The measured FPS changed substantially within a single unchanged build.** In the first baseline run, the first 400 samples averaged 238.2 FPS, with 2.08 ms spent in the CPU-side render call. The last 200 averaged 103.7 FPS and 7.63 ms. Other frame work increased from 0.55 to 1.44 ms. Mean triangles barely changed, from 427,166 to 427,942. This transition preceded the test suite. The current build reduced submitted geometry and reported GPU time, but the observed runs do not establish the effect of those changes on FPS.

The live test compares the source saved before the second optimization pass (A) with the latest build (B), a wider comparison than the fixed meadow check. Both used the aqueduct camera, morning, 62° lens, clear weather, WebGL 2 low, 844 × 390 touch emulation, shadows off. One headless Chrome 159.0.8154.108 process reused one tab with the network cache disabled. All runs reported ANGLE D3D11 on NVIDIA GeForce RTX 4070 Laptop GPU. The Chrome flags allowed SwiftShader fallback. The active WebGL renderer remained NVIDIA throughout, and no frame reported a hidden document.

### Development workload, December 18

| Run | Idle Hz | FPS | 1% low | P50 ms | P95 ms | P99 ms | Render CPU ms | GPU ms | Draw calls | Triangles |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| A1 | 240 | 166.3 | 79.2 | 4.2 | 12.5 | 12.6 | 3.93 | 0.60 | 139.4 | 427,425 |
| B1 | 238 | 98.0 | 60.2 | 8.5 | 12.7 | 16.5 | 7.94 | 0.33 | 117.4 | 361,680 |
| B2 | 238 | 98.0 | 57.6 | 8.5 | 12.8 | 16.5 | 8.01 | 0.38 | 117.5 | 361,643 |
| A2 | 240 | 227.5 | 117.6 | 4.2 | 8.1 | 8.4 | 3.10 | 0.87 | 139.5 | 427,632 |

The four-worker Vitest process started at 16:32:36 local time. A1 finished at 16:32:11. B1 overlapped startup, B2 and A2 ran during the suite. A2 was fastest despite concurrent tests. Host CPU scheduling, power state and driver waits remain possible contributors. No CPU frequency, thread migration or power measurements were available to distinguish them.

For each run, the harness measured 120 idle animation intervals on a blank page, loaded a fresh game scene, warmed up for 120 frames, then recorded 600 intervals. Mean FPS is the reciprocal of mean interval. The 1% low uses the six longest intervals. Independent elapsed wall time agreed within 0.4 FPS in every run. A2 had 567 intervals near 4.17 ms (±1.5 ms), while B2 had 21 there and 562 near 8.33 or 12.5 ms. Idle cadence near 240 Hz can mask improvements in light scenes. The CPU-side render counter includes any waiting inside the render call. The game supplied 274–293 asynchronous GPU timestamps per run. Neither timing isolates trees from other rendering. Desktop touch emulation cannot predict physical mobile thermals or sustained speed.

### Reproduction

Run `node tools/tree-fps.mjs` with the test suite and other browser jobs stopped. The default A snapshot is `node_modules/.tree-round2/src`. To change A, pass the directory containing its `src` as the first argument. B reads the workspace at launch. Both use current public assets. The harness writes `output/trees/round3-fps.json` and a table in `output/trees/round3-fps.md` after each sample. Wait for A2 before interpreting the data. The original development workload is preserved in `output/trees/round3-fps-load.json`. Each frame row contains RAF interval, callback wall interval, CPU-side render time, CPU-side frame time, triangles, calls, shadow tick and document visibility flag.

Use `node tools/tree-review.mjs round3-base-mobile meadow` and `node tools/tree-review.mjs round3-final-mobile meadow` for the separate fixed comparison. This requires the pre-culling source at `node_modules/.tree-round3/src`. The local snapshots and Playwright installation are development artifacts and may be cleared by reinstalling dependencies.

## Isolated repeats after all test workers exited

The [aqueduct repeat](../output/trees/round3-fps.md) held 238.4–239.6 FPS across both builds. All four p95 intervals were 4.3 ms. One current-build run still had a 138.9 FPS 1% low.

The [meadow repeat](../output/trees/round3-meadow-fps.md) compares the immediately preceding tree implementation with this culling change. Run `node tools/tree-fps.mjs node_modules/.tree-round3 meadow` to reproduce it. The camera check rejects a fallback pose. Both current runs held 240 FPS, with p95 4.3 ms and 160 total calls. The identical baseline ran at 240 FPS and then 104.7 FPS, with 163 calls both times. CPU-side render time rose from 2.45 to 7.66 ms while measured GPU time fell from 1.64 to 0.47 ms. The slowdown can occur without concurrent tests. CPU-side work or waiting inside the renderer warrants profiling on a physical device. The data cannot isolate the cause or establish a sustained FPS improvement.
