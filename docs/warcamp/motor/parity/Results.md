# Motor Pool performance comparison

Original garage → optimized redesign. Each number is the median of the individual run statistics. Times in milliseconds. Calls, triangles and renderer memory cover the whole scene.

| Backend | View | Runs each | Frame p50 | Frame p95 | Frame p99 | CPU p50 | GPU p50 | Calls | Triangles | Mesh MiB | Textures MiB |
|---|---|---|---|---|---|---|---|---|---|---|---|
| WebGPU | front | 8 | 9.05 → 7.6 | 14.4 → 13.3 | 18.1 → 18.6 | 5.8 → 4.85 | 0.983 → 1.114 | 437 → 417 | 1372239 → 1398744 | 158.034 → 163.774 | 93.792 → 81.798 |
| WebGPU | inside | 8 | 6.6 → 9.05 | 11.3 → 14.75 | 14.8 → 16.8 | 4.5 → 6.15 | 1.311 → 1.475 | 454 → 430 | 1327554 → 1353321 | 158.633 → 164.236 | 93.808 → 81.798 |
| WebGL 2 | front | 8 | 6.7 → 6.2 | 9.45 → 8.65 | 11.45 → 11.6 | 4.5 → 4.15 | 1.888 → 1.903 | 289 → 271 | 1371515 → 1399869 | 157.947 → 163.687 | 93.792 → 93.792 |
| WebGL 2 | inside | 8 | 6.3 → 6.35 | 8.1 → 8.5 | 10.4 → 11.3 | 4.35 → 4.25 | 2.174 → 2.252 | 299 → 283 | 1328546 → 1359223 | 158.545 → 164.192 | 93.808 → 93.792 |
| Touch emulation | front | 8 | 4.65 → 4.4 | 7.8 → 7.5 | 10.25 → 10.4 | 2.6 → 2.45 | 0.492 → 0.59 | 153 → 141 | 491174 → 517093 | 150.986 → 156.697 | 65.674 → 69.672 |
| Touch emulation | inside | 8 | 4.5 → 4.5 | 8.1 → 7.1 | 10.85 → 9.6 | 2.75 → 2.65 | 0.655 → 0.688 | 157 → 145 | 505601 → 531249 | 152.158 → 157.869 | 65.674 → 69.672 |

## Adjacent paired differences

Optimized minus original in milliseconds. Each pair compares adjacent runs of the same camera in the same browser session. The table shows the median difference across pairs. Negative means faster. This can differ from subtracting the two separate medians when the machine switches between faster and slower periods.

| Backend | View | Pairs | Δ median | Δ p95 | Δ p99 | Δ CPU | Δ GPU |
|---|---|---|---|---|---|---|---|
| WebGPU | front | 8 | -1.25 | -2.05 | 0.05 | -0.95 | 0.131 |
| WebGPU | inside | 8 | -0.15 | 0.05 | -0.85 | 0 | 0.197 |
| WebGL 2 | front | 8 | -0.35 | -0.7 | 0.05 | -0.3 | 0.047 |
| WebGL 2 | inside | 8 | 0 | 0.05 | 0.65 | -0.05 | -0.115 |
| Touch emulation | front | 8 | -0.15 | -0.45 | -0.15 | -0.05 | 0.033 |
| Touch emulation | inside | 8 | -0.05 | -0.2 | -0.45 | -0.1 | 0.066 |

The two active views use the same clear afternoon, camera and fixed render resolution as the previous review. Chrome 159.0.8154.108 on Windows. Desktop runs use 1152 × 648 medium. Touch is 844 × 390 low with desktop Chrome touch emulation.

Each pair uses one browser and separate pages. Only the measured page advances its game loop. Both load the current camp. The control substitutes the archived garage, skips the display batch and keeps the original truck material. The comparison uses the same vehicle and course. A second pass reverses page loading order. Within a pass the measured page alternates first each round.

The first round discards 100 frames per view. Subsequent rounds discard 40. Each sample uses the next 180 frame intervals. CPU is time spent submitting the render. GPU is the last available asynchronous renderer timestamp and can repeat. Frame intervals include game logic and scheduler delays. The p99 of 180 intervals is sensitive to outliers.

The camera override runs after world culling, as in the previous benchmark. The garage gets a distance update for the review camera. NPC activity, texture streaming, other workspace activity and tab scheduling can vary between runs. Whole-scene texture residency can differ. No texture was removed or downscaled. Results do not verify physical mobile hardware, live multiplayer or all possible camera positions.

The saved redesign and optimized garage were also rendered from nine matching views. The visual check uses full-frame luma similarity averaged over 8 × 8 blocks and mean absolute RGB difference on a 0–255 scale. Moving residents, vegetation and lighting contribute to these numbers. The comparisons are not pixel-identical.

## Raw paired results

[desktop](desktop.json) · [desktop2](desktop2.json) · [fallback](fallback.json) · [fallback2](fallback2.json) · [mobile](mobile.json) · [mobile2](mobile2.json)
