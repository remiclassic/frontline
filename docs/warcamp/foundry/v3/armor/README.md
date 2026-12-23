# Foundry V2 versus V3 with armor batching

[Interactive captures](index.html) · [Frame, CPU, GPU and p95](timing.md) · [Memory](memory.md) · [Clearance](clearance.md) · [Controls and limitations](method.md) · [Tests](tests.txt) · [Summary CSV](summary.csv)

V3 reduced median frame time and CPU submission time in all six primary comparisons. The comparison includes the architecture, lifts and armor together. It cannot isolate how much of the gain came from batching alone.

|Median frame time in ms, V2 → V3|Front|Street|Median draw calls saved|
|---|---:|---:|---:|
|WebGPU|8.295 → 7.890|6.498 → 6.155|4|
|WebGL2|8.565 → 8.200|12.878 → 12.413|52|
|Emulated mobile WebGL2|8.313 → 7.698|9.090 → 8.690|28|

The separate GPU timestamp runs showed lower street GPU time on WebGPU (2.556 → 2.294 ms) and WebGL2 (4.148 → 3.699 ms). Emulated mobile street GPU time increased from 0.748 to 0.840 ms. Touch emulation used the same RTX 4070 Laptop GPU as desktop.

## Memory and refits

Across all three configurations, the Foundry retained 8.09 → 11.35 MiB of CPU geometry arrays and about 8.09 → 8.37 MiB of uploaded geometry buffers at entry. Array sizes returned to baseline after each of two complete refit cycles. Heap readings varied. This short check cannot establish long-term leak behavior. Renderer accounting and geometry measurements overlap and should not be added.

## Visual and gameplay checks

Reviewed 24 game captures. The layered roof, lighter stone, lit hoist and armor were visible. Both versions crop the trial mech at the street camera’s right edge. With V3 architecture fixed, changing the moving rig affected 55 WebGPU, 228 desktop GL and 99 mobile pixels, each under 0.031% of its image. The rig comparison includes lift changes. It does not measure differences between the two buildings.

Station interaction, Yard, Assembly, Stride Trials, night lighting and Escape restoration passed in all three configurations. All 14 tests and TypeScript passed. Scout, Assault, Support and Siege passed 121 poses per frame in each of two bays. Siege came closest, with 13.9 cm remaining beyond the front-post safety limit. The sweep covers stock configurations.

## WebGL2 frame pacing

|Session and view|Median ms V2 → V3|p95 ms V2 → V3|Intervals over 33.33 ms V2 → V3|
|---|---:|---:|---:|
|Primary street|12.878 → 12.413|48.795 → 66.130|41 → 56|
|[Repeat](gl-short-repeat.json) street|9.728 → 9.213|14.290 → 13.905|0 → 0|
|Primary front|8.565 → 8.200|44.545 → 44.525|39 → 38|
|Repeat front|9.455 → 9.048|13.640 → 12.780|0 → 1|

Each cell compares 576 intervals per build within a launch. The street p95 regression did not recur. The repeat submitted fewer whole-scene triangles for both versions, despite identical Foundry LOD counts across sessions. Compare variants within each session. The cause of the intermittent stalls remains open.

The [first WebGL2 V3 memory launch](gl-v3-initial.json) reported 142.927 MiB in scene textures versus V2’s 164.233 MiB. The memory table uses a fresh V3 launch to check that discrepancy. No whole-scene saving is attributed to armor batching.
The second launch reproduced the same 142.927 MiB texture total. The reason for this scene difference is unresolved. WebGPU and touch renderer totals grew by 0.380 and 0.373 MiB respectively.
