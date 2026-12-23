# Foundry CPU and frame times

The earlier 0.25–0.35 ms median frame penalty did not persist under tighter controls. With both sessions pooled, the front view was 0.018 ms slower and the street view 0.035 ms faster. The data support similar performance here. They cannot prove exact equality or a general speedup.

## Results

WebGPU, medium quality, 1152 × 648, two independent sessions in opposite orders. Each row covers 1,440 live frames. Times are milliseconds. The main trials had no per-object profiling hooks.

|Camera|Build|Submission median|Frame median|Frame p95|Frame mean|Median calls|
|---|---|---:|---:|---:|---:|---:|
|Front|V2|4.025|5.503|9.210|5.933|453|
|Front|V3|4.045|5.520|9.135|5.980|449|
|Street|V2|4.320|5.950|9.525|6.361|426|
|Street|V3|4.285|5.915|9.325|6.323|422|

For each camera, 30 balanced cycles alternated 12-frame blocks. The median of the within-cycle differences in frame medians was +0.059 ms front and +0.015 ms street. The 10th and 21st ordered differences bracketed zero in both views (−0.070 to +0.178 front and −0.175 to +0.085 street). Frame p95 was lower for V3 in both pooled views. Results include moving actors and are sensitive to timing and system load.

A separate matched-pose test ran 640 pairs per camera. V3 minus V2 median direct color submission differences were −0.005 ms front and +0.035 ms street. Each paired comparison saved a median four submissions and 1,828 camera triangles. In live cycles the median change was four fewer submissions and 29,540 fewer triangles including the existing V3 shadow savings.

## Findings

The earlier benchmark set the review camera after the normal rig tick and ran a second zero-delta tick. It also compared longer windows at different animation phases. The new harness sets the camera before simulation, keeps both versions at the same animation time and measures equal short windows. Changing the protocol limits comparisons of absolute times across reports.

Instrumented static architecture submission took a median 0.030 ms for both builds at the front and 0.020 ms for both on the street. The previous whole-scene difference was much larger. Batching the three heads and three cables removed four repeated submissions without changing their shapes. The tradeoff is updating two instance buffers. Median rig work was 0.025 ms in V3 versus 0.015–0.020 ms in V2. Batching provides a deterministic draw-count saving. The timings do not isolate how much of the old gap came from batching versus session variability.

## Image and gameplay checks

The optimized and unbatched rigs produced identical front views. Street views differed at 8 and 9 pixels out of 746,496, with a maximum channel change of 42/255. These were simultaneous-pose RGB comparisons on unchanged V3 architecture. No mech assets, detail thresholds, vegetation, lights or render distances changed. All 13 Foundry tests passed, including the four clearance sweeps and a new rail and cable alignment test.

[Protocol, source and rollback](method.md) · [Cycle data](cycles.csv) · [Recorded tests](tests.txt) · [Earlier GPU investigation](../webgpu/README.md)

## Current workspace verification

A concurrent garage shader change exceeded the adapter varying limit during an early attempt. That run was discarded. The main sessions used the same pinned sources. A later [unpinned workspace check](current.json) ran after the shared shader changed again and completed without WebGPU validation errors. No garage code was changed for this task. TypeScript exited successfully.

The instrumented workspace check had 240 live frames per build per camera. Front median submission was 4.953 ms V2 and 4.973 ms V3, with median intervals of 6.890 and 6.930 ms. Street submission was 4.703 and 4.683 ms, with intervals of 6.470 and 6.403 ms. It reproduced the small mixed differences. There were zero changed front pixels and six changed street pixels between rigs.
