# Autumn Maple V1 · rendering review

Review only. The previous optimized Autumn Maple V1 is the benchmark baseline. The approved art master is the reference for projected area, brightness and silhouette.

Medium to forest · mean silhouette overlap 87.87% → 90.59%. Mean projected area retained against approved V1 was 99.69% for gameplay and 99.70% for mobile.

| Representation | Triangles | Packed mesh bytes |
| --- | --- | --- |
| Approved master | 60948 | GLB |
| Gameplay | 6771 | 161866 |
| Medium | 2641 | 88110 |
| Mobile | 2465 | 83566 |
| Forest | 20 | Generated |
| Far / horizon | 8 | Generated |

| Level | Area vs approved | Luma vs approved | Previous overlap | Refined overlap |
| --- | --- | --- | --- | --- |
| Gameplay | 99.69% | 99.61% | 95.03% | 94.75% |
| Medium | 99.69% | 99.77% | 92.99% | 92.65% |
| Forest | 99.09% | 98.36% | 87.87% | 90.59% |
| Far | 100.12% | 99.27% | 97.90% | 96.90% |
| Mobile | 99.70% | 99.81% | 92.62% | 92.28% |

We tested the approved packed geometry from 72 directions against its alpha mask and removed mostly occluded blades while protecting edge samples. Wood and both near texture sheets match the approved files byte for byte. The new 32-view atlas comes from the adjacent medium mesh at 352 pixels per view, with 176 pixels for far and compact. The previous atlas had 16 views at 512 and 256 pixels. This trades fine texture resolution for closer camera angles. Distant linear radiance is scaled by 1.072 to compensate for filtering. The dithered caster fade and night tint remain.

| View | Compared with | Mean overlap | Worst overlap | Area vs master | Luma vs master |
| --- | --- | --- | --- | --- | --- |
| Gameplay | Master | 94.75% | 93.62% | 98.00% | 100.17% |
| Medium | Gameplay | 92.65% | 91.53% | 97.05% | 97.14% |
| Forest | Medium | 90.59% | 86.85% | 96.30% | 97.59% |
| Far | Forest | 96.90% | 96.60% | 98.10% | 97.73% |
| Mobile | Gameplay | 92.28% | 91.03% | 97.07% | 97.83% |

Each figure averages 64 equally spaced azimuths. Overlap is silhouette intersection divided by union. Area measures occupied pixels, so similar area can still conceal changes to edge shapes. Distant views lose fine detail and can change at atlas boundaries.

## Shadow-enabled comparisons

Desktop Mixed · 180680 → 176568 triangles, 9.21 → 9.06 masked layers, 50 → 50 draws.

Desktop Maple · 240051 → 215651 triangles, 14.67 → 14.08 masked layers, 8 → 8 draws.

Compact Mixed · 121923 → 120039 triangles, 8.76 → 8.65 masked layers, 42 → 42 draws.

Compact Maple · 110653 → 99349 triangles, 13.92 → 13.44 masked layers, 7 → 7 draws.

## Controlled trial results

ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Laptop GPU (0x00002860) Direct3D11 vs_5_0 ps_5_0, D3D11) · WebGL2 at 800 × 450. Fixed camera at (0,6,0) facing (0,4,−42), 55° field of view. Same instance transforms, lighting and 1024 px shadow map per pair. Each stand has 1,000 trees. Mixed stands have 125 maples and seven other species. Each profile runs approved, refined, refined, approved, each with shadows off and on. Each trial has 15 warmup and 80 measured frames. Times separated by a slash show both runs. GPU times use disjoint timer queries. CPU measures submission. Variation limits speed conclusions.

| Profile | Scene | Shadows | Model | Calls | Triangles | Masked layers | CPU p50 ms | GPU p50 ms | GPU p95 ms | GPU samples |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Desktop | Mixed | On | Approved | 50 | 180680 | 9.21 | 1.30 / 1.20 | 0.28 / 0.21 | 4.12 / 0.23 | 80 / 80 |
| Desktop | Mixed | On | Refined | 50 | 176568 | 9.06 | 1.40 / 1.20 | 3.87 / 0.21 | 6.01 / 4.08 | 80 / 80 |
| Desktop | Mixed | Off | Approved | 37 | 124495 | 9.21 | 1.10 / 1.10 | 0.23 / 4.03 | 0.26 / 6.96 | 80 / 80 |
| Desktop | Mixed | Off | Refined | 37 | 122439 | 9.06 | 1.10 / 1.20 | 3.63 / 0.18 | 6.78 / 0.27 | 80 / 80 |
| Desktop | Maple | On | Approved | 8 | 240051 | 14.67 | 0.60 / 0.50 | 0.36 / 0.36 | 3.30 / 4.22 | 80 / 80 |
| Desktop | Maple | On | Refined | 8 | 215651 | 14.08 | 0.60 / 0.60 | 0.36 / 0.36 | 4.29 / 4.35 | 80 / 80 |
| Desktop | Maple | Off | Approved | 6 | 125330 | 14.67 | 0.70 / 0.50 | 0.26 / 0.27 | 3.88 / 4.40 | 80 / 80 |
| Desktop | Maple | Off | Refined | 6 | 113130 | 14.08 | 0.60 / 0.50 | 0.27 / 0.26 | 4.18 / 4.38 | 80 / 80 |
| Compact | Mixed | On | Approved | 42 | 121923 | 8.76 | 0.80 / 1.10 | 0.18 / 3.70 | 3.46 / 6.93 | 80 / 80 |
| Compact | Mixed | On | Refined | 42 | 120039 | 8.65 | 0.90 / 0.70 | 0.18 / 0.18 | 0.20 / 0.21 | 80 / 80 |
| Compact | Mixed | Off | Approved | 37 | 113951 | 8.76 | 1.00 / 1.00 | 0.17 / 0.17 | 4.22 / 4.35 | 80 / 80 |
| Compact | Mixed | Off | Refined | 37 | 112381 | 8.65 | 0.60 / 1.00 | 4.26 / 0.17 | 6.76 / 0.24 | 80 / 80 |
| Compact | Maple | On | Approved | 7 | 110653 | 13.92 | 0.50 / 0.40 | 0.20 / 0.18 | 4.08 / 4.19 | 80 / 80 |
| Compact | Maple | On | Refined | 7 | 99349 | 13.44 | 0.60 / 0.50 | 0.20 / 0.19 | 4.07 / 4.15 | 80 / 80 |
| Compact | Maple | Off | Approved | 6 | 96758 | 13.92 | 0.60 / 0.50 | 0.19 / 0.16 | 4.08 / 4.32 | 80 / 80 |
| Compact | Maple | Off | Refined | 6 | 87024 | 13.44 | 0.50 / 0.50 | 0.18 / 0.18 | 4.20 / 4.25 | 80 / 80 |

Masked layers are surviving camera fragments per covered pixel with depth rejection off, capped at 255 per pixel. This diagnostic excludes shadow fading. The compact preset uses the same laptop GPU. WebGPU plates check rendering only. The traversal is an offline capture.

## Reproduce

Start node tools/oak8-stage.mjs separately. Run node tools/maple-refined-bake.mjs, then node tools/maple-refined.mjs once per argument in order — bake, audit, plates, gpu, stand, video, bench, mobile. Finish with node tools/maple-refined-report.mjs and node tools/maple-refined-check.mjs. Requires the project dependencies, Chrome, Playwright Core and FFmpeg.
