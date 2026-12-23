# Crownpine V3 • render measurements

Desktop Chrome WebGL2 on ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Laptop GPU (0x00002860) Direct3D11 vs_5_0 ps_5_0, D3D11). The synthetic sweep runs V1, V2, V3. Map passes then reverse that order for a second sample of each design. Short runs are sensitive to driver warmup, GPU clock changes, scheduling and shader caches. The tests show workload and sampled timing. Neither map establishes a general speedup. Times are milliseconds, given as **median / p95 / p99**. CPU includes render submission and any blocking driver waits. GPU times use available timer samples. Browser frame intervals include pacing.

## Generated maps

The review harness reused the existing generated worlds. It temporarily assigned every fir, pine, snowpine, cedar and larch batch a matching V1, V2 or V3 template. Camera, instance transforms, LOD membership, culling bounds, settings and shadow configuration stayed fixed. Other scenery stayed in the frame. Submitted counts include trees in visible batches that may be individually occluded or offscreen. Setup covers template generation and assignment, excluding the map load, texture decode and shader compilation. 20 warmup and 60 measured frames per pass. The camera stayed fixed and gameplay simulation was paused.

| Map | Model | Total / evergreen | Submitted / evergreen | Calls | Triangles | Setup | CPU | GPU | Frame |
|---|---|---:|---:|---:|---:|---:|---|---|---|
| [Valley](map.json) | v1 | 6153 / 3718 | 2324 / 1386 | 153 | 850052 | 71.00 | 2.50 / 3.10 / 4.10 | 2.24 / 2.73 / 3.00 | 4.20 / 4.30 / 4.50 |
| [Valley](map.json) | v2 | 6153 / 3718 | 2324 / 1386 | 153 | 884392 | 65.30 | 2.50 / 3.80 / 4.40 | 2.62 / 4.09 / 14.54 | 4.20 / 16.70 / 29.10 |
| [Valley](map.json) | v3 | 6153 / 3718 | 2324 / 1386 | 153 | 901882 | 61.10 | 2.50 / 3.50 / 4.40 | 2.51 / 15.20 / 15.20 | 4.20 / 16.60 / 16.70 |
| [Valley](map.json) | v3 | 6153 / 3718 | 2324 / 1386 | 153 | 901882 | 51.20 | 2.40 / 4.10 / 5.00 | 1.79 / 2.04 / 2.44 | 4.20 / 4.30 / 4.60 |
| [Valley](map.json) | v2 | 6153 / 3718 | 2324 / 1386 | 153 | 884392 | 55.40 | 2.50 / 3.80 / 5.20 | 1.99 / 3.48 / 3.52 | 4.20 / 4.30 / 4.30 |
| [Valley](map.json) | v1 | 6153 / 3718 | 2324 / 1386 | 153 | 850052 | 41.60 | 2.40 / 3.20 / 5.00 | 2.20 / 3.97 / 4.67 | 4.20 / 4.30 / 4.40 |
| [Briarwood](mapbriarwood.json) | v1 | 4438 / 1196 | 1944 / 513 | 147 | 737970 | 59.00 | 2.90 / 4.90 / 5.30 | 1.82 / 2.08 / 13.26 | 4.20 / 12.50 / 16.70 |
| [Briarwood](mapbriarwood.json) | v2 | 4438 / 1196 | 1944 / 513 | 147 | 752540 | 66.30 | 2.50 / 3.70 / 4.10 | 2.53 / 14.00 / 14.11 | 4.20 / 16.50 / 16.70 |
| [Briarwood](mapbriarwood.json) | v3 | 4438 / 1196 | 1944 / 513 | 147 | 760587 | 62.30 | 2.80 / 4.00 / 5.50 | 2.22 / 3.78 / 3.95 | 4.20 / 4.30 / 4.30 |
| [Briarwood](mapbriarwood.json) | v3 | 4438 / 1196 | 1944 / 513 | 147 | 760587 | 52.70 | 2.30 / 3.70 / 4.30 | 1.91 / 2.52 / 4.76 | 4.20 / 4.30 / 4.40 |
| [Briarwood](mapbriarwood.json) | v2 | 4438 / 1196 | 1944 / 513 | 147 | 752540 | 58.30 | 2.30 / 3.10 / 3.10 | 1.77 / 1.97 / 1.97 | 4.20 / 4.30 / 4.30 |
| [Briarwood](mapbriarwood.json) | v1 | 4438 / 1196 | 1944 / 513 | 147 | 737970 | 42.60 | 2.20 / 3.30 / 3.50 | 2.20 / 2.63 / 2.73 | 4.20 / 4.30 / 4.40 |

## Density sweep

[Raw samples and LOD counts](bench.json). 800 × 450, 55° vertical FOV, fixed wedge of instanced evergreens. 15 warmup and 80 measured frames per row. Setup includes the template and batch creation. Shadow rows enable casting on levels 0 and 1 with a 1024² directional shadow map. Calls and triangles include the background and shadow pass. Compare paired rows to see shadow cost.

The layers column measures potential overdraw, counting front-facing fragments per covered pixel in a separate additive pass without depth rejection, shadows or wind. It includes wood and overlapping trees. The count saturates at 255, above the observed peak. It does not measure actual shaded samples after early depth rejection. The first number counts whole polygons, the second includes only fragments that pass the material mask. Each average uses its own covered pixels. The V3 mask adds discard work even for pixels it rejects.

| Trees | Model | Shadows | Calls | Triangles | Layers | Setup | CPU | GPU | Frame |
|---:|---|---|---:|---:|---:|---:|---|---|---|
| 1 | v1 | off | 2 | 4785 | 3.43 / 3.43 | 9.90 | 0.50 / 0.90 / 0.90 | 0.08 / 3.78 / 4.79 | 4.20 / 4.30 / 4.50 |
| 1 | v1 | on | 3 | 9569 | 3.43 / 3.43 | 9.90 | 0.40 / 0.70 / 0.90 | 0.09 / 4.22 / 5.15 | 4.20 / 4.30 / 4.50 |
| 1 | v2 | off | 2 | 5099 | 4.45 / 4.45 | 13.00 | 0.40 / 0.60 / 0.90 | 0.09 / 6.01 / 7.39 | 4.20 / 4.30 / 4.30 |
| 1 | v2 | on | 3 | 10197 | 4.45 / 4.45 | 13.00 | 0.50 / 0.60 / 0.70 | 0.09 / 4.29 / 5.32 | 4.20 / 4.30 / 4.70 |
| 1 | v3 | off | 2 | 5020 | 5.68 / 3.18 | 9.60 | 0.30 / 0.50 / 0.70 | 0.11 / 5.28 / 6.69 | 4.20 / 4.30 / 4.30 |
| 1 | v3 | on | 3 | 10039 | 5.68 / 3.18 | 9.60 | 0.30 / 0.60 / 0.60 | 0.10 / 4.13 / 4.35 | 4.20 / 4.30 / 4.30 |
| 25 | v1 | off | 3 | 67601 | 7.34 / 7.34 | 5.50 | 0.30 / 0.60 / 0.70 | 0.10 / 4.26 / 4.79 | 4.20 / 4.30 / 4.50 |
| 25 | v1 | on | 5 | 135201 | 7.34 / 7.34 | 5.50 | 0.30 / 0.60 / 0.70 | 0.12 / 4.25 / 4.63 | 4.20 / 4.30 / 8.00 |
| 25 | v2 | off | 3 | 72011 | 8.76 / 8.76 | 8.30 | 0.30 / 0.50 / 0.50 | 0.10 / 4.38 / 4.44 | 4.20 / 4.30 / 4.30 |
| 25 | v2 | on | 5 | 144021 | 8.76 / 8.76 | 8.30 | 0.30 / 0.50 / 0.60 | 0.15 / 4.41 / 4.79 | 4.20 / 4.30 / 4.40 |
| 25 | v3 | off | 3 | 68456 | 12.26 / 7.24 | 6.50 | 0.30 / 0.60 / 0.60 | 0.15 / 4.31 / 4.79 | 4.20 / 4.30 / 4.50 |
| 25 | v3 | on | 5 | 136911 | 12.26 / 7.24 | 6.50 | 0.40 / 0.60 / 0.70 | 0.21 / 4.67 / 6.01 | 4.20 / 4.30 / 4.30 |
| 100 | v1 | off | 4 | 128591 | 10.67 / 10.67 | 4.90 | 0.30 / 0.50 / 0.70 | 0.13 / 4.57 / 5.11 | 4.20 / 4.30 / 4.30 |
| 100 | v1 | on | 6 | 209295 | 10.67 / 10.67 | 4.90 | 0.40 / 0.60 / 0.90 | 0.17 / 4.35 / 5.01 | 4.20 / 4.30 / 4.50 |
| 100 | v2 | off | 4 | 137855 | 12.17 / 12.17 | 5.80 | 0.30 / 0.50 / 0.60 | 0.91 / 6.17 / 7.49 | 4.20 / 4.30 / 4.40 |
| 100 | v2 | on | 6 | 223821 | 12.17 / 12.17 | 5.80 | 0.40 / 0.60 / 0.70 | 0.17 / 4.17 / 5.05 | 4.20 / 4.30 / 4.50 |
| 100 | v3 | off | 4 | 140390 | 15.64 / 9.84 | 8.00 | 0.40 / 0.50 / 0.60 | 0.18 / 4.30 / 5.57 | 4.20 / 4.30 / 4.40 |
| 100 | v3 | on | 6 | 221853 | 15.64 / 9.84 | 8.00 | 0.30 / 0.50 / 0.70 | 0.25 / 4.25 / 5.59 | 4.20 / 4.30 / 4.40 |
| 500 | v1 | off | 5 | 277755 | 15.16 / 15.16 | 5.90 | 0.40 / 0.60 / 0.70 | 0.16 / 4.73 / 5.08 | 4.20 / 4.30 / 4.50 |
| 500 | v1 | on | 7 | 358459 | 15.16 / 15.16 | 5.90 | 0.30 / 0.60 / 0.70 | 0.17 / 4.09 / 4.34 | 4.20 / 4.30 / 4.30 |
| 500 | v2 | off | 5 | 298207 | 16.01 / 16.01 | 6.80 | 0.40 / 0.60 / 0.80 | 0.15 / 4.30 / 4.51 | 4.20 / 4.30 / 4.30 |
| 500 | v2 | on | 7 | 384173 | 16.01 / 16.01 | 6.80 | 0.50 / 0.70 / 0.70 | 0.18 / 4.27 / 4.44 | 4.20 / 4.30 / 4.30 |
| 500 | v3 | off | 5 | 317980 | 19.15 / 12.96 | 7.20 | 0.50 / 0.70 / 0.80 | 0.20 / 4.14 / 4.22 | 4.20 / 4.30 / 4.40 |
| 500 | v3 | on | 7 | 399443 | 19.15 / 12.96 | 7.20 | 0.50 / 0.70 / 0.80 | 0.32 / 4.27 / 5.22 | 4.20 / 4.30 / 4.40 |
| 1000 | v1 | off | 6 | 345150 | 17.00 / 17.00 | 5.70 | 0.50 / 0.70 / 0.70 | 0.20 / 4.31 / 4.50 | 4.20 / 4.30 / 4.30 |
| 1000 | v1 | on | 8 | 425854 | 17.00 / 17.00 | 5.70 | 0.50 / 0.70 / 1.00 | 0.25 / 4.31 / 4.50 | 4.20 / 4.30 / 4.30 |
| 1000 | v2 | off | 6 | 368842 | 17.03 / 17.03 | 7.40 | 0.40 / 0.60 / 0.90 | 0.21 / 4.38 / 4.56 | 4.20 / 4.30 / 4.50 |
| 1000 | v2 | on | 8 | 454808 | 17.03 / 17.03 | 7.40 | 0.50 / 0.70 / 0.80 | 0.24 / 4.37 / 7.95 | 4.20 / 4.30 / 4.30 |
| 1000 | v3 | off | 6 | 388615 | 20.07 / 13.98 | 7.30 | 0.40 / 0.70 / 0.80 | 0.25 / 4.14 / 4.50 | 4.20 / 4.30 / 4.30 |
| 1000 | v3 | on | 8 | 470078 | 20.07 / 13.98 | 7.30 | 0.40 / 0.70 / 0.80 | 0.29 / 4.35 / 4.50 | 4.20 / 4.30 / 4.30 |

## Isolated branch trials

The camera sees 64 instances of each branch. Each trial warmed up for eight frames and measured 32, including timestamp resolution in the frame interval. The raw layers measurement uses an 800 × 500 target before alpha rejection. Touch emulation uses a 390 × 260 timing canvas. The WebGPU timestamps are quantized, so small differences are inconclusive. The final C trial uses the production 83-triangle branch, eight fewer than its first pass.

| Browser | Design | Triangles per branch | Raw layers | GPU off / on | Frame off / on | Frame triangles off / on |
|---|---|---:|---:|---|---|---|
| [WebGLBackend](proto.json) | v2 | 88 | 4.41 | 0.14 / 0.14 | 8.30 / 8.30 | 5633 / 11265 |
| [WebGLBackend](proto.json) | A | 307 | 2.59 | 0.14 / 0.15 | 8.30 / 8.30 | 19649 / 39297 |
| [WebGLBackend](proto.json) | B | 56 | 7.25 | 0.14 / 0.15 | 8.30 / 8.30 | 3585 / 7169 |
| [WebGLBackend](proto.json) | C | 83 | 8.13 | 0.16 / 0.18 | 8.30 / 8.30 | 5313 / 10625 |
| [WebGPUBackend](protogpu.json) | v2 | 88 | 4.41 | 0.07 / 0.07 | 4.20 / 4.20 | 5633 / 11265 |
| [WebGPUBackend](protogpu.json) | A | 307 | 2.59 | 0.07 / 0.07 | 4.20 / 4.20 | 19649 / 39297 |
| [WebGPUBackend](protogpu.json) | B | 56 | 7.25 | 0.07 / 0.20 | 4.20 / 4.20 | 3585 / 7169 |
| [WebGPUBackend](protogpu.json) | C | 83 | 8.13 | 0.20 / 0.20 | 4.20 / 4.20 | 5313 / 10625 |
| [Touch](protomobile.json) | v2 | 88 | 4.41 | 0.06 / 0.07 | 8.30 / 8.30 | 5633 / 11265 |
| [Touch](protomobile.json) | A | 307 | 2.59 | 0.07 / 0.08 | 8.30 / 8.30 | 19649 / 39297 |
| [Touch](protomobile.json) | B | 56 | 7.27 | 0.08 / 0.09 | 8.30 / 8.30 | 3585 / 7169 |
| [Touch](protomobile.json) | C | 83 | 8.14 | 0.52 / 0.59 | 8.30 / 8.30 | 5313 / 10625 |

## Cost and interpretation

- Per-seed geometry and index bytes, excluding template cache copies, driver overhead and instances, are v1 279738, v2 212386, v3 196820. Each model uses a 512² wash texture. V3 adds a 1024 × 512 spray atlas. At RGBA8 with a full mip chain, the estimate is 1.33 MiB per active V1 or V2 texture set and 4.00 MiB for V3. Production shares one set among instances. The comparison runner holds all versions.
- At 1,000 trees, LOD counts are 5, 26, 238, 716, 15. Cropping empty corners in LOD 1 and 2 moved pre-test overlap from 24.03 to 20.07 layers. Raw fragment count changed from 4030806 to 3318305. Covered pixels after rejection changed from 152796 to 152785. [Uncropped sweep](uncropped.json) · [Uncropped Valley](map-before.json) · [Uncropped Briarwood](mapbriarwood-before.json).
- The 1.5 m LOD guard is tested with ±0.5 m oscillations and two-metre crossings at each default switch. The static benchmark does not measure motion shimmer or perceptual popping.
- Map GPU timing varies with run order. Compare the two passes for each version and the workload counters before attributing a small difference to the model. Long-duration sustained timing, driver memory, cold game startup and physical mobile hardware were not measured. Forest-wide adoption is pending.
