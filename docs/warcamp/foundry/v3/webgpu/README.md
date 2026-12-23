# Foundry WebGPU follow-up

**The earlier 0.328 ms GPU penalty did not recur in the controlled comparison.** Optimized V3 matched V2 at both cameras. The evidence supports GPU parity at this resolution and timer precision. It does not establish an overall speedup.

## Matched scene

72 measured blocks, 12 per variant per camera. Each entry is the median of the corresponding block statistic in milliseconds. The GPU mean column uses the arithmetic mean within each block. Frame intervals include work outside the GPU timer.

|Camera|Batch|Queries|GPU median|GPU mean|GPU p95|Frame median|Frame p95|CPU median|
|---|---|---:|---:|---:|---:|---:|---:|---:|
|Front|V2|656|1.049|1.057|1.114|7.30|12.25|4.75|
|Front|Original V3|661|1.114|1.089|1.180|7.35|12.15|4.85|
|Front|Optimized V3|660|1.049|1.058|1.114|7.65|12.55|5.00|
|Street|V2|665|1.180|1.198|1.311|6.80|11.85|4.60|
|Street|Original V3|653|1.180|1.195|1.376|6.55|11.60|4.40|
|Street|Optimized V3|657|1.180|1.214|1.376|7.05|11.80|4.70|

Pairing by adjacent three-build groups gives median V3 minus V2 GPU mean differences of −0.0012 ms front and −0.0003 ms street. Individual differences ranged from −0.160 to +0.360 ms front and −0.298 to +0.210 ms street. The small differences are below one timestamp step. Street GPU p95 rose one step. Median frame intervals rose by 0.35 and 0.25 ms respectively. CPU and actor variability remain in these live-scene measurements.

The old 1.05 versus 1.38 ms comparison used separate launches and repeated pending timer readings. Even original V3 came much closer to V2 when interleaved. Hardware state varied within the same build. In the reverse street run, V2 measured 1.442 ms at a block median 1860 MHz graphics clock and 1.114 ms at 2460 MHz. This is consistent with clock variability contributing to the spread. It does not prove the cause of the old gap. The shader optimization removes unused work, but the measured improvement over original V3 is too small to attribute the entire old difference to it.

## Visual and gameplay checks

The two frozen WebGPU scene comparisons between original and optimized V3 had **zero differing RGB pixels** at both front and street, each 1152 × 648. These direct scene renders exclude the HUD and postprocessing. The live benchmark checked 37,168 active V3 triangles against 38,996 V2 in every recorded frame. All 12 Foundry tests and TypeScript passed. Both mechs and vegetation stayed active. No assets, distances or quality settings were reduced.

[Controls, limitations and reproduction](method.md) · [Block data](blocks.csv) · [Earlier benchmark](../performance.md)

## Complete build cross-check

[Six samples](launches.json) · [V2 front](v2-front.jpg) · [V3 front](v3-front.jpg)

One fresh Chrome launch per build, V2 first, three front windows each. This includes version-specific signs and separately batched props. The corrected harness retained 121 resolved results for V2 and 118 for V3. Both had a median of 1.114 ms across the three GPU medians. Frame intervals were 6.4 vs 7.3 ms, CPU submission 4.1 vs 4.6 ms, and frame p95 9.9 vs 11.0 ms. These launch results reinforce the GPU conclusion while leaving a measurable frame-time gap in this run. They have weaker control over session load and animation than the alternating test.

To repeat in PowerShell, set $env:WARCAMP_CAPTURES to a local output folder, then run node tools/foundry-v3.mjs v2 --bench and node tools/foundry-v3.mjs v3 --bench. Save the RESULT lines from both logs. The larger controlled test is the primary comparison.
