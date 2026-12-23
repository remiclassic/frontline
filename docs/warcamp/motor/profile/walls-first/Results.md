# Motor Pool performance comparison

Original garage → optimized redesign. Each number is the median of the individual run statistics. Times in milliseconds. Calls, triangles and renderer memory cover the whole scene.

| Backend | View | Runs each | Frame p50 | Frame p95 | Frame p99 | CPU p50 | GPU p50 | Calls | Triangles | Mesh MiB | Textures MiB |
|---|---|---|---|---|---|---|---|---|---|---|---|
| WebGPU | front | 8 | 5.5 → 5.6 | 8.65 → 8.95 | 9.9 → 9.95 | 3.6 → 3.55 | 1.18 → 1.344 | 436 → 416 | 1355928 → 1371741 | 157.803 → 162.849 | 114.623 → 131.116 |
| WebGPU | inside | 8 | 5.4 → 5.35 | 8.6 → 8.75 | 9.65 → 10.05 | 3.7 → 3.55 | 1.278 → 1.376 | 464 → 457 | 1313033 → 1335099 | 158.556 → 163.323 | 114.654 → 131.116 |
| WebGL 2 | front | 8 | 6.3 → 6.1 | 8.2 → 7.85 | 10.8 → 9.6 | 4.15 → 4.05 | 1.805 → 2.019 | 291 → 270 | 1357040 → 1371700 | 157.724 → 162.758 | 131.116 → 131.116 |
| WebGL 2 | inside | 8 | 6.1 → 5.9 | 7.3 → 8.55 | 10.15 → 10.35 | 4.15 → 4 | 2.375 → 1.991 | 306 → 282 | 1316701 → 1335131 | 158.325 → 163.752 | 131.132 → 131.147 |
| Touch emulation | front | 8 | 14.2 → 13.9 | 47.6 → 48.75 | 51.15 → 55.05 | 8.8 → 8.4 | 9.339 → 9.208 | 145 → 133 | 490011 → 505323 | 150.777 → 155.805 | 75.004 → 75.004 |
| Touch emulation | inside | 8 | 8.35 → 8.6 | 19.55 → 15.3 | 26 → 17.55 | 5.25 → 4.95 | 0.754 → 0.917 | 157 → 145 | 504515 → 526140 | 151.948 → 156.977 | 75.004 → 75.004 |

## Adjacent paired differences

Optimized minus original in milliseconds. Each pair compares adjacent runs of the same camera in the same browser session. The table shows the median difference across pairs. Negative means faster. This can differ from subtracting the two separate medians when the machine switches between faster and slower periods.

| Backend | View | Pairs | Δ median | Δ p95 | Δ p99 | Δ CPU | Δ GPU |
|---|---|---|---|---|---|---|---|
| WebGPU | front | 8 | 0.05 | 0.4 | 0.15 | -0.05 | 0.131 |
| WebGPU | inside | 8 | 0 | 0.35 | 0.3 | -0.1 | 0.066 |
| WebGL 2 | front | 8 | -0.2 | 0.2 | 0.2 | -0.1 | 0.003 |
| WebGL 2 | inside | 8 | -0.1 | 1 | 0.55 | -0.1 | -0.378 |
| Touch emulation | front | 8 | 0.6 | 1.8 | 4.4 | -0.25 | 0 |
| Touch emulation | inside | 8 | 0 | 0.8 | 0.5 | -0.2 | 0 |

The two active views use the same clear afternoon, camera and fixed render resolution as the previous review. Chrome 159.0.8154.108 on Windows. Desktop runs use 1152 × 648 medium. Touch is 844 × 390 low with desktop Chrome touch emulation.

Each pair uses one browser and separate pages. Only the measured page advances its game loop. Both load the current camp. The control substitutes the archived garage, skips the display batch and keeps the original truck material. The comparison uses the same vehicle and course. A second pass reverses page loading order. Within a pass the measured page alternates first each round.

The first round discards 100 frames per view. Subsequent rounds discard 40. Each sample uses the next 180 frame intervals. CPU is time spent submitting the render. GPU is the last available asynchronous renderer timestamp and can repeat. Frame intervals include game logic and scheduler delays. The p99 of 180 intervals is sensitive to outliers.

The camera override runs after world culling, as in the previous benchmark. The garage gets a distance update for the review camera. NPC activity, texture streaming, other workspace activity and tab scheduling can vary between runs. Whole-scene texture residency can differ. No texture was removed or downscaled. Results do not verify physical mobile hardware, live multiplayer or all possible camera positions.

The saved redesign and optimized garage were also rendered from nine matching views. The visual check uses full-frame luma similarity averaged over 8 × 8 blocks and mean absolute RGB difference on a 0–255 scale. Moving residents, vegetation and lighting contribute to these numbers. The comparisons are not pixel-identical.

## Raw paired results

[desktop](desktop.json) · [desktop2](desktop2.json) · [fallback](fallback.json) · [fallback2](fallback2.json) · [mobile](mobile.json) · [mobile2](mobile2.json)
