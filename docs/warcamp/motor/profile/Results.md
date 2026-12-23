# Motor Pool performance comparison

Original garage → optimized redesign. Each number is the median of the individual run statistics. Times in milliseconds. Calls, triangles and renderer memory cover the whole scene.

| Backend | View | Runs each | Frame p50 | Frame p95 | Frame p99 | CPU p50 | GPU p50 | Calls | Triangles | Mesh MiB | Textures MiB |
|---|---|---|---|---|---|---|---|---|---|---|---|
| WebGPU | front | 8 | 6.5 → 6.5 | 10.8 → 10.25 | 12.75 → 11.25 | 4.2 → 4.1 | 1.081 → 0.983 | 436 → 418 | 1355892 → 1372331 | 157.803 → 162.849 | 131.116 → 131.116 |
| WebGPU | inside | 8 | 6.4 → 6.4 | 10.1 → 10.2 | 11.9 → 12.7 | 4.35 → 4.25 | 1.081 → 1.114 | 456 → 442 | 1310211 → 1334111 | 158.416 → 163.471 | 131.132 → 131.132 |
| WebGL 2 | front | 8 | 6.25 → 5.9 | 7.6 → 7.2 | 9.15 → 9.3 | 4.25 → 4.05 | 1.863 → 1.866 | 291 → 270 | 1355857 → 1371461 | 157.696 → 162.75 | 131.116 → 114.607 |
| WebGL 2 | inside | 8 | 6.35 → 5.8 | 9.15 → 7.1 | 11.15 → 10 | 4.35 → 4 | 2.379 → 1.935 | 303 → 279 | 1313460 → 1334021 | 158.435 → 163.353 | 131.147 → 114.639 |
| Touch emulation | front | 8 | 4.2 → 4.2 | 5.95 → 6.4 | 9 → 9.15 | 2.25 → 2.3 | 0.623 → 0.786 | 153 → 141 | 490518 → 505830 | 150.777 → 155.805 | 75.004 → 71.006 |
| Touch emulation | inside | 8 | 4.1 → 4.1 | 5.2 → 5.45 | 7.95 → 7.7 | 2.3 → 2.2 | 0.688 → 0.721 | 157 → 145 | 504505 → 526130 | 151.948 → 156.977 | 75.004 → 71.006 |

## Adjacent paired differences

Optimized minus original in milliseconds. Each pair compares adjacent runs of the same camera in the same browser session. The table shows the median difference across pairs. Negative means faster. This can differ from subtracting the two separate medians when the machine switches between faster and slower periods.

| Backend | View | Pairs | Δ median | Δ p95 | Δ p99 | Δ CPU | Δ GPU |
|---|---|---|---|---|---|---|---|
| WebGPU | front | 8 | 0.05 | -0.05 | -0.4 | 0 | 0 |
| WebGPU | inside | 8 | 0.15 | -0.15 | 0.3 | 0 | 0.033 |
| WebGL 2 | front | 8 | -0.2 | -0.6 | -0.55 | -0.15 | -0.058 |
| WebGL 2 | inside | 8 | -0.4 | -2.1 | -1.1 | -0.35 | -0.515 |
| Touch emulation | front | 8 | -0.1 | -0.25 | 0.3 | -0.05 | 0.033 |
| Touch emulation | inside | 8 | 0 | -0.1 | -0.3 | -0.1 | 0 |

The WebGPU samples, including touch emulation, fell on a 0.065536 ms grid within reporting precision. Averaging the middle two pair differences can give half a step. A positive half-step does not establish exact equality. Touch emulation uses a desktop GPU.

The two active views use the same clear afternoon, camera and fixed render resolution as the previous review. Chrome 159.0.8154.108 on Windows. Desktop runs use 1152 × 648 medium. Touch is 844 × 390 low with desktop Chrome touch emulation.

Each pair uses one browser and separate pages. Only the measured page advances its game loop. Both load the current camp. The control substitutes the archived garage, skips the display batch and keeps the original truck material. The comparison uses the same vehicle and course. A second pass reverses page loading order. Within a pass the measured page alternates first each round.

The first round discards 100 frames per view. Subsequent rounds discard 40. Each sample uses the next 180 frame intervals. CPU is time spent submitting the render. GPU is the last available asynchronous renderer timestamp and can repeat. Frame intervals include game logic and scheduler delays. The p99 of 180 intervals is sensitive to outliers.

The camera override runs after world culling, as in the previous benchmark. The garage gets a distance update for the review camera. NPC activity, texture streaming, other workspace activity and tab scheduling can vary between runs. Whole-scene texture residency can differ. No texture was removed or downscaled. Results do not verify physical mobile hardware, live multiplayer or all possible camera positions.

The saved redesign and optimized garage were also rendered from nine matching views. The visual check uses full-frame luma similarity averaged over 8 × 8 blocks and mean absolute RGB difference on a 0–255 scale. Moving residents, vegetation and lighting contribute to these numbers. The comparisons are not pixel-identical.

## Individual differences in ms

| Backend | View | Pairs 1–4 GPU | Pairs 5–8 GPU | Pairs 1–4 P99 | Pairs 5–8 P99 |
|---|---|---|---|---|---|
| WebGPU | front | -0.393, -0.066, 0, 0 | -0.262, 0.393, 0.131, 0.066 | -0.3, 2.1, -0.1, -5.3 | -0.4, -1.9, -0.4, -0.8 |
| WebGPU | inside | -0.066, 0, 0, 0 | 0.066, 0.131, 0.131, 0.131 | 1.8, 5.2, 1.5, -1.2 | -0.7, 1.1, -0.5, -1.8 |
| WebGL 2 | front | -0.141, -0.333, -0.045, 0.064 | -0.318, 0.064, 0.071, -0.072 | -1.5, -2.2, -0.1, -2.9 | 0.4, 0.2, 1.5, -1 |
| WebGL 2 | inside | -0.328, -0.044, 0.124, -0.197 | -0.988, -0.855, -0.702, -0.785 | 0.4, 3.5, 1, -1.8 | -0.4, -6.3, -5.4, -2.1 |
| Touch emulation | front | 0.328, 0, 0.131, 0 | 0, 0.262, 0.066, 0 | 2.5, 2.2, -2.6, -2.2 | 1.1, 0.7, -1, -0.1 |
| Touch emulation | inside | -0.066, 0, 0, 0.262 | 0.262, 0, -0.197, 0.131 | -0.2, 0.6, 1.5, -1.2 | -0.4, -0.7, -0.5, 0.2 |

[Profiling and implementation](README.md)

## Raw paired results

[desktop](desktop.json) · [desktop2](desktop2.json) · [fallback](fallback.json) · [fallback2](fallback2.json) · [mobile](mobile.json) · [mobile2](mobile2.json)
