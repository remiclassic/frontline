# Wisteria V1 · visibility and shadows

Review only. Compared with the approved V1 gameplay build.

Desktop Mixed 9.82 → 8.96 (−8.76%)  
Desktop Wisteria 18.48 → 15.70 (−15.04%)  
Compact Mixed 9.06 → 8.60 (−5.08%)  
Compact Wisteria 17.21 → 15.45 (−10.23%)

Whole interior leaf groups were culled using 72 alpha-tested projections. Verified the indexed wood and blossom vertices and all four texture pages against the approved files. Mean projected area retained over 32 headings — Gameplay 98.72%, Medium 99.05%, Mobile 99.12%. Area does not measure pixel identity.

| Representation | Triangles | Packed mesh bytes |
| --- | --- | --- |
| Approved master | 99413 | GLB |
| Gameplay | 5988 | 150480 |
| Medium | 2739 | 90618 |
| Mobile | 2607 | 87250 |
| Forest | 20 | Generated |
| Far / horizon | 8 | Generated |

| View | Compared with | Mean overlap | Worst overlap | Area vs master | Luma vs master |
| --- | --- | --- | --- | --- | --- |
| Gameplay | Master | 93.11% | 91.51% | 97.53% | 99.47% |
| Medium | Gameplay | 95.55% | 93.80% | 96.74% | 97.40% |
| Forest | Medium | 86.97% | 78.90% | 98.06% | 100.97% |
| Far | Forest | 97.94% | 97.30% | 98.94% | 100.19% |
| Mobile | Gameplay | 94.98% | 93.22% | 96.46% | 99.04% |

Shadow coverage fades with per-tree distance using a dithered shadow mask. Both sides of the forest switch have zero weight at frames 75–76 and 213–214. This shortens effective shadow reach. Compact fades before leaving its first level. Fine stippling and portrait angle changes may remain.

WebGL2 · ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Laptop GPU (0x00002860) Direct3D11 vs_5_0 ps_5_0, D3D11) · 1,000 fixed placements, 125 wisterias in mixed scenes. Same camera and lighting per pair. Approved, refined, refined, approved with shadows off and on. Each run uses 15 warmup frames and 80 samples of frame submission. GPU timer sample counts below. Masked layers measure camera mask fragments per covered pixel. Shadow-view counts exclude the fade. Timing varies and does not establish a speedup. Compact runs on the laptop. WebGPU plates are visual checks only.

| Profile | Scene | Shadows | Model | Calls | Triangles | Masked layers | CPU p50 ms | GPU p50 ms | GPU p95 ms | GPU samples |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Desktop | Mixed | On | Approved | 50 | 167930 | 9.82 | 1.20 / 1.20 | 0.25 / 0.24 | 0.28 / 4.60 | 80 / 80 |
| Desktop | Mixed | On | Refined | 50 | 155706 | 8.96 | 1.10 / 1.20 | 0.29 / 3.90 | 0.33 / 6.96 | 80 / 80 |
| Desktop | Mixed | Off | Approved | 37 | 114142 | 9.82 | 1.20 / 1.00 | 0.20 / 0.51 | 0.67 / 3.64 | 80 / 80 |
| Desktop | Mixed | Off | Refined | 37 | 108030 | 8.96 | 1.10 / 0.90 | 0.23 / 0.29 | 0.27 / 0.33 | 80 / 80 |
| Desktop | Wisteria | On | Approved | 8 | 283589 | 18.48 | 0.70 / 0.60 | 0.26 / 0.32 | 4.13 / 4.09 | 80 / 80 |
| Desktop | Wisteria | On | Refined | 8 | 212917 | 15.70 | 0.70 / 0.60 | 0.23 / 0.29 | 4.11 / 0.31 | 80 / 80 |
| Desktop | Wisteria | Off | Approved | 6 | 147099 | 18.48 | 0.90 / 0.50 | 1.81 / 1.91 | 6.46 / 6.33 | 80 / 80 |
| Desktop | Wisteria | Off | Refined | 6 | 111763 | 15.70 | 0.60 / 0.60 | 0.16 / 0.17 | 3.95 / 4.24 | 80 / 80 |
| Compact | Mixed | On | Approved | 42 | 107845 | 9.06 | 1.10 / 1.20 | 2.69 / 2.12 | 8.26 / 7.14 | 80 / 80 |
| Compact | Mixed | On | Refined | 42 | 103585 | 8.60 | 0.90 / 1.00 | 0.19 / 0.27 | 0.22 / 0.32 | 80 / 80 |
| Compact | Mixed | Off | Approved | 37 | 101205 | 9.06 | 0.90 / 1.10 | 0.30 / 4.02 | 4.24 / 7.08 | 80 / 80 |
| Compact | Mixed | Off | Refined | 37 | 97655 | 8.60 | 1.00 / 0.90 | 0.19 / 0.20 | 3.96 / 0.22 | 80 / 80 |
| Compact | Wisteria | On | Approved | 7 | 130021 | 17.21 | 0.60 / 0.50 | 0.24 / 0.23 | 4.38 / 4.47 | 80 / 80 |
| Compact | Wisteria | On | Refined | 7 | 104461 | 15.45 | 0.60 / 0.50 | 0.30 / 0.21 | 4.17 / 4.25 | 80 / 80 |
| Compact | Wisteria | Off | Approved | 6 | 113436 | 17.21 | 0.70 / 0.40 | 0.21 / 0.20 | 4.14 / 4.24 | 80 / 80 |
| Compact | Wisteria | Off | Refined | 6 | 91426 | 15.45 | 0.60 / 0.60 | 0.21 / 0.82 | 4.27 / 4.10 | 80 / 80 |

Run node tools/oak8-stage.mjs separately. Run node tools/wist2-bake.mjs, then node tools/wist2.mjs once each with plates, audit, video, bench, mobile, stand and gpu. Finish with node tools/wist2-report.mjs and node tools/wist2-check.mjs. Requires the project, original review files, Chrome and FFmpeg.
