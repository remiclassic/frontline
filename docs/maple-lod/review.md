# Autumn Maple V1 · rendering review

Review only. The current procedural maple is the benchmark baseline. The approved art master is the reference for projected area, brightness and silhouette.

| Representation | Triangles | Packed mesh bytes |
| --- | --- | --- |
| Approved master | 60948 | GLB |
| Gameplay | 7547 | 182042 |
| Medium | 2961 | 100270 |
| Mobile | 2779 | 95498 |
| Forest | 20 | Generated |
| Far / horizon | 8 | Generated |

Whole leaves are selected using 60 alpha-tested projections. Exposed folds retain extra geometry. Wood is simplified separately. Desktop retains the exact approved atlas. Compact uses a 1024 px WebP and skips the large forest sheet. The forest and far levels use 16 angular views with hysteresis, night tint and a dithered shadow fade before the last casting mesh switches off.

| View | Compared with | Mean overlap | Worst overlap | Area vs master | Luma vs master |
| --- | --- | --- | --- | --- | --- |
| Gameplay | Master | 95.03% | 93.81% | 98.30% | 100.56% |
| Medium | Gameplay | 92.97% | 91.86% | 97.37% | 97.35% |
| Forest | Medium | 87.82% | 82.53% | 97.01% | 99.11% |
| Far | Forest | 97.90% | 97.71% | 97.80% | 98.35% |
| Mobile | Gameplay | 92.60% | 91.52% | 97.36% | 98.00% |

Each figure averages 32 equally spaced azimuths. Overlap is silhouette intersection divided by union. Area measures occupied pixels, so similar area can still conceal changes to edge shapes. Distant views lose fine detail and can change at atlas boundaries.

## Shadow-enabled comparisons

Desktop Mixed · 160970 → 180680 triangles, 8.59 → 9.21 masked layers, 50 → 50 draws.

Desktop Maple · 137151 → 240051 triangles, 10.71 → 14.67 masked layers, 8 → 8 draws.

Compact Mixed · 116725 → 121923 triangles, 8.32 → 8.76 masked layers, 42 → 42 draws.

Compact Maple · 94191 → 110653 triangles, 10.22 → 13.92 masked layers, 7 → 7 draws.

## Controlled trial results

ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Laptop GPU (0x00002860) Direct3D11 vs_5_0 ps_5_0, D3D11) · WebGL2 at 800 × 450. Fixed camera at (0,6,0) facing (0,4,−42), 55° field of view. Same instance transforms, lighting and 1024 px shadow map per pair. Each stand has 1,000 trees. Mixed stands have 125 maples and seven other species. Each profile runs legacy, V1, V1, legacy, each with shadows off and on. Each trial has 15 warmup and 80 measured frames. Times separated by a slash show both runs. GPU times use disjoint timer queries. CPU measures submission. Variation limits speed conclusions.

| Profile | Scene | Shadows | Model | Calls | Triangles | Masked layers | CPU p50 ms | GPU p50 ms | GPU p95 ms | GPU samples |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Desktop | Mixed | On | Legacy | 50 | 160970 | 8.59 | 0.70 / 1.10 | 0.23 / 0.21 | 0.27 / 3.33 | 80 / 80 |
| Desktop | Mixed | On | V1 | 50 | 180680 | 9.21 | 0.60 / 0.60 | 0.27 / 0.39 | 3.83 / 4.32 | 80 / 80 |
| Desktop | Mixed | Off | Legacy | 37 | 117888 | 8.59 | 0.70 / 0.50 | 4.15 / 0.28 | 7.31 / 3.82 | 80 / 80 |
| Desktop | Mixed | Off | V1 | 37 | 124495 | 9.21 | 0.60 / 0.60 | 0.23 / 0.23 | 0.80 / 0.74 | 80 / 80 |
| Desktop | Maple | On | Legacy | 8 | 137151 | 10.71 | 0.60 / 0.40 | 0.19 / 0.18 | 4.20 / 4.37 | 80 / 80 |
| Desktop | Maple | On | V1 | 8 | 240051 | 14.67 | 0.40 / 0.40 | 0.35 / 0.35 | 4.23 / 4.22 | 80 / 80 |
| Desktop | Maple | Off | Legacy | 6 | 100731 | 10.71 | 0.70 / 0.50 | 2.46 / 0.16 | 6.66 / 4.33 | 80 / 80 |
| Desktop | Maple | Off | V1 | 6 | 125330 | 14.67 | 0.50 / 0.40 | 0.24 / 0.24 | 4.10 / 4.17 | 80 / 80 |
| Compact | Mixed | On | Legacy | 42 | 116725 | 8.32 | 0.90 / 0.70 | 0.21 / 0.17 | 0.22 / 4.56 | 80 / 80 |
| Compact | Mixed | On | V1 | 42 | 121923 | 8.76 | 0.80 / 0.70 | 0.30 / 2.13 | 4.08 / 8.45 | 80 / 80 |
| Compact | Mixed | Off | Legacy | 37 | 110702 | 8.32 | 0.90 / 0.80 | 0.19 / 0.16 | 3.91 / 0.57 | 80 / 80 |
| Compact | Mixed | Off | V1 | 37 | 113951 | 8.76 | 0.80 / 0.70 | 0.25 / 0.32 | 0.67 / 4.21 | 80 / 80 |
| Compact | Maple | On | Legacy | 7 | 94191 | 10.22 | 0.50 / 0.40 | 0.16 / 0.15 | 0.16 / 4.27 | 80 / 80 |
| Compact | Maple | On | V1 | 7 | 110653 | 13.92 | 0.40 / 0.40 | 0.30 / 0.21 | 4.15 / 4.13 | 80 / 80 |
| Compact | Maple | Off | Legacy | 6 | 90041 | 10.22 | 0.60 / 0.40 | 0.14 / 0.14 | 3.97 / 4.17 | 80 / 80 |
| Compact | Maple | Off | V1 | 6 | 96758 | 13.92 | 0.40 / 0.40 | 0.20 / 0.58 | 4.25 / 4.16 | 80 / 80 |

Masked layers are surviving camera fragments per covered pixel with depth rejection off, capped at 255 per pixel. This diagnostic excludes shadow fading. The compact preset uses the same laptop GPU. WebGPU plates check rendering only. The traversal is an offline capture.

## Reproduce

Start node tools/oak8-stage.mjs separately. Run node tools/maple-lod-bake.mjs, then node tools/maple-lod.mjs once per argument in order — bake, audit, plates, gpu, stand, video, bench, mobile. Finish with node tools/maple-lod-report.mjs and node tools/maple-lod-check.mjs. Requires the project dependencies, Chrome, Playwright Core and FFmpeg.
