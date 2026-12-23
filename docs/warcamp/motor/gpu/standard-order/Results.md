# Motor Pool performance comparison

Original garage → optimized redesign. Each number is the median of the individual run statistics. Times in milliseconds. Calls, triangles and renderer memory cover the whole scene.

| Backend | View | Runs each | Frame p50 | Frame p95 | Frame p99 | CPU p50 | GPU p50 | Calls | Triangles | Mesh MiB | Textures MiB |
|---|---|---|---|---|---|---|---|---|---|---|---|
| WebGPU | front | 8 | 6.9 → 6.35 | 11.65 → 10.3 | 13.7 → 13.5 | 4.4 → 4.15 | 1.049 → 1.475 | 436 → 416 | 1355857 → 1371665 | 157.803 → 162.849 | 119.122 → 131.116 |
| WebGPU | inside | 8 | 6.45 → 6.45 | 10.5 → 11 | 12.35 → 12.55 | 4.45 → 4.3 | 1.081 → 1.278 | 454 → 445 | 1311849 → 1334725 | 158.407 → 163.465 | 119.137 → 131.132 |
| WebGL 2 | front | 8 | 6.3 → 6.05 | 7.85 → 8 | 9.95 → 10.25 | 4.25 → 4.1 | 1.619 → 1.655 | 290 → 270 | 1355733 → 1371660 | 157.701 → 162.741 | 131.116 → 131.116 |
| WebGL 2 | inside | 8 | 6.2 → 6.3 | 8.2 → 7.95 | 10.9 → 10.7 | 4.35 → 4.3 | 2.246 → 2.006 | 301 → 284 | 1312255 → 1335596 | 158.287 → 163.474 | 131.132 → 131.147 |
| Touch emulation | front | 8 | 4.1 → 4.1 | 5.05 → 5.1 | 8.15 → 8.15 | 2.1 → 2.1 | 0.655 → 0.688 | 153 → 141 | 490518 → 505830 | 150.777 → 155.805 | 62.51 → 62.51 |
| Touch emulation | inside | 8 | 4.1 → 4.15 | 4.9 → 4.85 | 7.5 → 7.55 | 2.15 → 2.1 | 0.786 → 0.885 | 157 → 145 | 504505 → 526134 | 151.948 → 156.977 | 62.51 → 62.51 |

## Adjacent paired differences

Optimized minus original in milliseconds. Each pair compares adjacent runs of the same camera in the same browser session. The table shows the median difference across pairs. Negative means faster. This can differ from subtracting the two separate medians when the machine switches between faster and slower periods.

| Backend | View | Pairs | Δ median | Δ p95 | Δ p99 | Δ CPU | Δ GPU |
|---|---|---|---|---|---|---|---|
| WebGPU | front | 8 | -0.4 | -0.8 | -0.25 | -0.25 | 0.262 |
| WebGPU | inside | 8 | -0.05 | -0.2 | -0.35 | -0.2 | 0.295 |
| WebGL 2 | front | 8 | 0 | -0.1 | -0.05 | -0.1 | 0.051 |
| WebGL 2 | inside | 8 | 0.1 | -0.55 | 0.8 | 0 | -0.216 |
| Touch emulation | front | 8 | 0 | -0.2 | -0.45 | 0 | 0.033 |
| Touch emulation | inside | 8 | 0.05 | 0.15 | -0.2 | -0.1 | 0.098 |

The two active views use the same clear afternoon, camera and fixed render resolution as the previous review. Chrome 159.0.8154.108 on Windows. Desktop runs use 1152 × 648 medium. Touch is 844 × 390 low with desktop Chrome touch emulation.

Each pair uses one browser and separate pages. Only the measured page advances its game loop. Both load the current camp. The control substitutes the archived garage, skips the display batch and keeps the original truck material. The comparison uses the same vehicle and course. A second pass reverses page loading order. Within a pass the measured page alternates first each round.

The first round discards 100 frames per view. Subsequent rounds discard 40. Each sample uses the next 180 frame intervals. CPU is time spent submitting the render. GPU is the last available asynchronous renderer timestamp and can repeat. Frame intervals include game logic and scheduler delays. The p99 of 180 intervals is sensitive to outliers.

The camera override runs after world culling, as in the previous benchmark. The garage gets a distance update for the review camera. NPC activity, texture streaming, other workspace activity and tab scheduling can vary between runs. Whole-scene texture residency can differ. No texture was removed or downscaled. Results do not verify physical mobile hardware, live multiplayer or all possible camera positions.

The saved redesign and optimized garage were also rendered from nine matching views. The visual check uses full-frame luma similarity averaged over 8 × 8 blocks and mean absolute RGB difference on a 0–255 scale. Moving residents, vegetation and lighting contribute to these numbers. The comparisons are not pixel-identical.

## Raw paired results

[desktop](desktop.json) · [desktop2](desktop2.json) · [fallback](fallback.json) · [fallback2](fallback2.json) · [mobile](mobile.json) · [mobile2](mobile2.json)
