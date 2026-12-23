# Motor Pool performance comparison

Original garage → optimized redesign. Each number is the median of the individual run statistics. Times in milliseconds. Calls, triangles and renderer memory cover the whole scene.

| Backend | View | Runs each | Frame p50 | Frame p95 | Frame p99 | CPU p50 | GPU p50 | Calls | Triangles | Mesh MiB | Textures MiB |
|---|---|---|---|---|---|---|---|---|---|---|---|
| WebGPU | front | 8 | 8.1 → 7.5 | 13.1 → 12.25 | 15.4 → 15.15 | 5.05 → 4.85 | 0.885 → 1.016 | 437 → 415 | 1357038 → 1370833 | 157.803 → 162.702 | 131.116 → 131.101 |
| WebGPU | inside | 8 | 7.35 → 7.15 | 12.35 → 11.8 | 15.25 → 15.5 | 5.05 → 4.75 | 1.081 → 1.18 | 464 → 441 | 1314015 → 1334345 | 158.741 → 163.45 | 131.163 → 131.132 |
| WebGL 2 | front | 8 | 5.8 → 5.85 | 7.25 → 7.45 | 10.05 → 10 | 3.95 → 3.95 | 1.707 → 1.795 | 290 → 270 | 1355857 → 1371616 | 157.696 → 162.741 | 131.116 → 131.116 |
| WebGL 2 | inside | 8 | 5.9 → 5.7 | 7.45 → 7.15 | 9.95 → 9.25 | 4.1 → 3.85 | 2.121 → 1.813 | 301 → 282 | 1312276 → 1334979 | 158.418 → 163.21 | 131.147 → 131.116 |
| Touch emulation | front | 8 | 4.1 → 4.1 | 5 → 5 | 7.45 → 7.55 | 2 → 2 | 0.721 → 0.852 | 153 → 141 | 490518 → 505830 | 150.777 → 155.805 | 75.004 → 75.004 |
| Touch emulation | inside | 8 | 4.1 → 4.1 | 4.7 → 4.7 | 7.35 → 7.4 | 2.1 → 2.05 | 0.786 → 0.819 | 157 → 145 | 504505 → 526134 | 151.948 → 156.977 | 75.004 → 75.004 |

## Adjacent paired differences

Optimized minus original in milliseconds. Each pair compares adjacent runs of the same camera in the same browser session. The table shows the median difference across pairs. Negative means faster. This can differ from subtracting the two separate medians when the machine switches between faster and slower periods.

| Backend | View | Pairs | Δ median | Δ p95 | Δ p99 | Δ CPU | Δ GPU |
|---|---|---|---|---|---|---|---|
| WebGPU | front | 8 | -0.35 | -0.7 | -0.75 | -0.2 | 0.131 |
| WebGPU | inside | 8 | -0.4 | -0.75 | -0.65 | -0.35 | 0.131 |
| WebGL 2 | front | 8 | 0 | 0.15 | -0.15 | -0.05 | 0.028 |
| WebGL 2 | inside | 8 | -0.15 | -0.25 | -0.75 | -0.2 | -0.264 |
| Touch emulation | front | 8 | 0 | 0 | 0 | 0 | 0.098 |
| Touch emulation | inside | 8 | 0 | 0 | 0.05 | -0.05 | 0.066 |

The two active views use the same clear afternoon, camera and fixed render resolution as the previous review. Chrome 159.0.8154.108 on Windows. Desktop runs use 1152 × 648 medium. Touch is 844 × 390 low with desktop Chrome touch emulation.

Each pair uses one browser and separate pages. Only the measured page advances its game loop. Both load the current camp. The control substitutes the archived garage, skips the display batch and keeps the original truck material. The comparison uses the same vehicle and course. A second pass reverses page loading order. Within a pass the measured page alternates first each round.

The first round discards 100 frames per view. Subsequent rounds discard 40. Each sample uses the next 180 frame intervals. CPU is time spent submitting the render. GPU is the last available asynchronous renderer timestamp and can repeat. Frame intervals include game logic and scheduler delays. The p99 of 180 intervals is sensitive to outliers.

The camera override runs after world culling, as in the previous benchmark. The garage gets a distance update for the review camera. NPC activity, texture streaming, other workspace activity and tab scheduling can vary between runs. Whole-scene texture residency can differ. No texture was removed or downscaled. Results do not verify physical mobile hardware, live multiplayer or all possible camera positions.

The saved redesign and optimized garage were also rendered from nine matching views. The visual check uses full-frame luma similarity averaged over 8 × 8 blocks and mean absolute RGB difference on a 0–255 scale. Moving residents, vegetation and lighting contribute to these numbers. The comparisons are not pixel-identical.

## Raw paired results

[desktop](desktop.json) · [desktop2](desktop2.json) · [fallback](fallback.json) · [fallback2](fallback2.json) · [mobile](mobile.json) · [mobile2](mobile2.json)
