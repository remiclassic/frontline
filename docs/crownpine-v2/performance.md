# Crownpine V2 • render measurements

Desktop Chrome WebGL2 on ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Laptop GPU (0x00002860) Direct3D11 vs_5_0 ps_5_0, D3D11). Paired headless captures use V1 first and V2 second. Short runs are sensitive to driver warmup, GPU clock changes, scheduling and shader caches. The tests show workload and sampled timing. Neither map establishes a general speedup. Times are milliseconds, given as **median / p95 / p99**. CPU includes render submission and any blocking driver waits. GPU times use available timer samples. Browser frame intervals include pacing.

## Generated maps

The review harness reused the existing generated worlds. It temporarily assigned every fir, pine, snowpine, cedar and larch batch a matching V1 or V2 template. Camera, instance transforms, LOD membership, culling bounds, settings and shadow configuration stayed fixed. Other scenery stayed in the frame. Submitted counts include trees in visible batches that may be individually occluded or offscreen. Setup covers template generation and assignment, excluding the map load, texture decode and shader compilation. 20 warmup and 60 measured frames per pass. The camera stayed fixed and gameplay simulation was paused.

| Map | Model | Total / evergreen | Submitted / evergreen | Calls | Triangles | Setup | CPU | GPU | Frame |
|---|---|---:|---:|---:|---:|---:|---|---|---|
| [Valley](map.json) | v1 | 6153 / 3718 | 2324 / 1386 | 153 | 850052 | 58.10 | 2.70 / 4.30 / 4.90 | 1.59 / 3.03 / 3.44 | 4.20 / 4.30 / 8.30 |
| [Valley](map.json) | v2 | 6153 / 3718 | 2324 / 1386 | 153 | 884392 | 71.50 | 2.70 / 4.40 / 4.80 | 2.12 / 2.69 / 2.70 | 4.20 / 4.30 / 4.40 |
| [Briarwood](mapbriarwood.json) | v1 | 4438 / 1196 | 1944 / 513 | 147 | 737990 | 56.50 | 2.60 / 3.50 / 3.70 | 4.99 / 6.15 / 6.15 | 4.30 / 8.40 / 8.60 |
| [Briarwood](mapbriarwood.json) | v2 | 4438 / 1196 | 1944 / 513 | 147 | 752560 | 67.40 | 2.30 / 3.30 / 3.40 | 1.95 / 3.06 / 3.24 | 4.20 / 4.30 / 4.30 |

## Density sweep

[Raw samples and LOD counts](bench.json). 800 × 450, 55° vertical FOV, fixed wedge of instanced evergreens. 15 warmup and 80 measured frames per row. Setup includes the template and batch creation. Shadow rows enable casting on levels 0 and 1 with a 1024² directional shadow map. Calls and triangles include the background and shadow pass. Compare paired rows to see shadow cost.

The layers column measures potential overdraw, counting front-facing fragments per covered pixel in a separate additive pass without depth rejection, shadows or wind. It includes wood and overlapping trees. The count saturates at 255, above the observed peak. It does not measure actual shaded samples after early depth rejection. Production uses opaque geometry throughout. The test did not evaluate alpha cards.

| Trees | Model | Shadows | Calls | Triangles | Layers | Setup | CPU | GPU | Frame |
|---:|---|---|---:|---:|---:|---:|---|---|---|
| 1 | v1 | off | 2 | 4785 | 3.43 | 10.70 | 0.40 / 0.70 / 0.70 | 0.09 / 4.11 / 4.30 | 4.20 / 4.30 / 4.40 |
| 1 | v1 | on | 3 | 9569 | 3.43 | 10.70 | 0.40 / 0.70 / 0.90 | 0.10 / 4.22 / 4.37 | 4.20 / 4.30 / 4.30 |
| 1 | v2 | off | 2 | 5099 | 4.45 | 7.20 | 0.30 / 0.50 / 0.60 | 0.09 / 4.18 / 4.48 | 4.20 / 4.20 / 4.30 |
| 1 | v2 | on | 3 | 10197 | 4.45 | 7.20 | 0.30 / 0.50 / 0.60 | 0.10 / 4.21 / 4.24 | 4.20 / 4.30 / 4.40 |
| 25 | v1 | off | 3 | 67601 | 7.34 | 4.70 | 0.30 / 0.60 / 0.70 | 0.13 / 4.25 / 4.32 | 4.20 / 4.30 / 4.50 |
| 25 | v1 | on | 5 | 135201 | 7.34 | 4.70 | 0.30 / 0.60 / 0.90 | 0.23 / 4.20 / 4.27 | 4.20 / 4.30 / 4.30 |
| 25 | v2 | off | 3 | 72011 | 8.76 | 7.80 | 0.20 / 0.40 / 0.60 | 0.20 / 4.29 / 4.38 | 4.20 / 4.30 / 4.30 |
| 25 | v2 | on | 5 | 144021 | 8.76 | 7.80 | 0.30 / 0.60 / 0.70 | 0.28 / 4.26 / 4.97 | 4.20 / 4.30 / 4.50 |
| 100 | v1 | off | 4 | 128591 | 10.67 | 5.70 | 0.30 / 0.50 / 0.50 | 0.91 / 4.21 / 4.85 | 4.20 / 4.30 / 4.40 |
| 100 | v1 | on | 6 | 209295 | 10.67 | 5.70 | 0.30 / 0.50 / 0.60 | 0.24 / 4.24 / 4.62 | 4.20 / 4.30 / 4.30 |
| 100 | v2 | off | 4 | 137855 | 12.17 | 5.00 | 0.20 / 0.50 / 0.50 | 0.19 / 4.31 / 4.33 | 4.20 / 4.30 / 4.30 |
| 100 | v2 | on | 6 | 223821 | 12.17 | 5.00 | 0.30 / 0.40 / 0.50 | 0.25 / 4.20 / 4.37 | 4.20 / 4.30 / 4.30 |
| 500 | v1 | off | 5 | 277755 | 15.16 | 5.90 | 0.30 / 0.50 / 0.60 | 0.22 / 4.36 / 5.93 | 4.20 / 4.30 / 4.30 |
| 500 | v1 | on | 7 | 358459 | 15.16 | 5.90 | 0.30 / 0.60 / 0.70 | 0.28 / 4.31 / 4.62 | 4.20 / 4.30 / 4.40 |
| 500 | v2 | off | 5 | 298207 | 16.01 | 5.40 | 0.30 / 0.60 / 0.80 | 0.24 / 4.29 / 4.39 | 4.20 / 4.30 / 4.30 |
| 500 | v2 | on | 7 | 384173 | 16.01 | 5.40 | 0.30 / 0.60 / 0.80 | 0.30 / 4.23 / 4.28 | 4.20 / 4.30 / 4.40 |
| 1000 | v1 | off | 6 | 345150 | 17.00 | 4.10 | 0.50 / 0.70 / 0.80 | 0.24 / 4.32 / 4.37 | 4.20 / 4.30 / 4.30 |
| 1000 | v1 | on | 8 | 425854 | 17.00 | 4.10 | 0.40 / 0.60 / 1.00 | 1.09 / 4.32 / 4.77 | 4.20 / 4.30 / 4.30 |
| 1000 | v2 | off | 6 | 368842 | 17.03 | 10.00 | 0.50 / 0.60 / 0.70 | 0.27 / 4.26 / 4.34 | 4.20 / 4.30 / 4.60 |
| 1000 | v2 | on | 8 | 454808 | 17.03 | 10.00 | 0.50 / 0.60 / 0.90 | 0.33 / 4.24 / 4.55 | 4.20 / 4.30 / 4.30 |

## Interpretation

- All five levels occupy 279738 bytes in V1 and 212386 bytes in V2 for one seed, including indices. Cache copies, instance arrays, driver allocations and the garden are additional. Each version uses a 512² atlas, about 1.33 MiB if uploaded as RGBA8 with mipmaps. The baseline atlas loads only in the comparison tools.
- Extra geometry buys serrations and a continuous spine. For 1,000 trees the LOD counts are 5, 26, 238, 716, 15. The submitted triangles increase even where measured time falls. Layering increases most on an isolated tree. At 1,000 instances the aggregate overlap is close. These are reasons to keep the live change confined to the courtyard.
- LOD hysteresis is tested by oscillating ±0.5 m around each default threshold and crossing in both directions by 2 m. The 1.5 m guard is opt-in for Crownpine. The two distant proxies still visibly simplify the crown in enlarged views. No moving-camera perceptual study was performed.
- GPU allocation, cold game startup and physical mobile performance remain unmeasured. WebGPU and mobile emulation are separate visual checks.
