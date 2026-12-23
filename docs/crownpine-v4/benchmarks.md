# Crownpine V4 rendering trials

WebGLBackend · ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Laptop GPU (0x00002860) Direct3D11 vs_5_0 ps_5_0, D3D11)

Each block runs V3, V4, V4, V3. Times are milliseconds at p50 / p95 / p99 per run. Browser pacing affects frame time. GPU queries include only available samples. A dash means unavailable. Setup covers batch construction and excludes shader compilation and texture loading.

## Overlap and coverage

Raw / masked layers per covered pixel, measured without depth rejection. Changes compare optimized V4 with the archived [previous V4 runs](previous/bench.json). Each pair agrees on fragment counts. The final column measures occupied pixels in the whole stand, including trunks.

| Trees | V3 | Initial V4 | Previous V4 | Optimized V4 | Raw change | Masked change | Occupied area change |
|---:|---:|---:|---:|---:|---:|---:|---:|
1 | 5.68 / 3.18 | 6.31 / 5.21 | 4.40 / 3.98 | 3.86 / 3.44 | -12.3% | -13.7% | -1.5%
25 | 12.26 / 7.24 | 17.02 / 12.65 | 10.85 / 9.11 | 8.69 / 7.23 | -19.9% | -20.6% | -0.7%
100 | 15.64 / 9.84 | 23.60 / 17.47 | 15.53 / 13.02 | 12.24 / 10.13 | -21.2% | -22.2% | -0.5%
500 | 19.15 / 12.96 | 29.89 / 22.68 | 20.47 / 17.54 | 16.32 / 13.83 | -20.3% | -21.2% | -0.5%
1000 | 20.07 / 13.98 | 31.03 / 23.89 | 21.64 / 18.77 | 17.50 / 15.07 | -19.1% | -19.7% | -0.5%

Foliage alone, averaged over eight fixed orthographic views. Both atlases finish loading before sampling. The previous V4 figures use the same eight angles and seed.

| Level | V3 pixels | Previous V4 pixels | Optimized V4 pixels | Change vs previous V4 | Change vs V3 |
|---:|---:|---:|---:|---:|---:|
0 | 63760.6 | 85026.5 | 83966.0 | -1.2% | 31.7%
1 | 70657.9 | 83717.9 | 81054.5 | -3.2% | 14.7%
2 | 63525.6 | 82311.0 | 80527.8 | -2.2% | 26.8%

## Instanced stand

Camera at (0, 6, 0) facing (0, 4, −42), 55° vertical field, 800 × 450. Identical transforms, seed 66, directional light and sky. One 1024² shadow map when enabled. Two near levels cast. Each row uses 15 warmup and 80 sampled frames. The overlap proxy counts front faces per covered pixel with depth rejection disabled, before and after alpha masking. It saturates at 255 layers and does not measure actual GPU shader invocations.

| Trees | Tree | Shadows | Calls | Triangles | CPU | GPU | Frame | Layers raw / masked | Setup ms |
|---:|---|---|---:|---:|---|---|---|---|---:|
1 | v3 | off | 2 | 5020 | 0.50 / 0.80 / 1.00 | 0.11 / 4.18 / 4.48 | 4.20 / 4.30 / 4.50 | 5.68 / 3.18 | 11.70
1 | v3 | on | 3 | 10039 | 0.30 / 0.70 / 0.80 | 0.12 / 4.29 / 4.52 | 4.20 / 4.30 / 4.30 | 5.68 / 3.18 | 11.70
1 | v4 | off | 2 | 4333 | 0.30 / 0.50 / 0.60 | 0.10 / 4.28 / 4.32 | 4.20 / 4.30 / 4.30 | 3.86 / 3.44 | 6.20
1 | v4 | on | 3 | 8665 | 0.30 / 0.60 / 0.70 | 0.12 / 4.24 / 4.53 | 4.20 / 4.30 / 4.40 | 3.86 / 3.44 | 6.20
1 | v4 | off | 2 | 4333 | 0.20 / 0.40 / 0.50 | 1.26 / 4.98 / 6.78 | 4.20 / 4.30 / 4.50 | 3.86 / 3.44 | 7.70
1 | v4 | on | 3 | 8665 | 0.30 / 0.60 / 0.90 | 0.12 / 4.26 / 4.40 | 4.20 / 4.30 / 4.50 | 3.86 / 3.44 | 7.70
1 | v3 | off | 2 | 5020 | 0.20 / 0.40 / 0.50 | 0.12 / 4.22 / 4.60 | 4.20 / 4.30 / 4.40 | 5.68 / 3.18 | 6.50
1 | v3 | on | 3 | 10039 | 0.30 / 0.50 / 0.60 | 0.13 / 4.41 / 5.10 | 4.20 / 4.30 / 4.50 | 5.68 / 3.18 | 6.50
25 | v3 | off | 3 | 68456 | 0.30 / 0.50 / 0.60 | 0.23 / 4.30 / 4.52 | 4.20 / 4.30 / 4.30 | 12.26 / 7.24 | 6.90
25 | v3 | on | 5 | 136911 | 0.30 / 0.60 / 0.60 | 0.34 / 4.25 / 4.68 | 4.20 / 4.30 / 4.30 | 12.26 / 7.24 | 6.90
25 | v4 | off | 3 | 48381 | 0.30 / 0.50 / 0.70 | 1.17 / 5.22 / 7.29 | 4.20 / 4.20 / 4.30 | 8.69 / 7.23 | 5.00
25 | v4 | on | 5 | 96761 | 0.40 / 0.60 / 0.60 | 0.31 / 4.21 / 4.45 | 4.20 / 4.30 / 4.40 | 8.69 / 7.23 | 5.00
25 | v4 | off | 3 | 48381 | 0.30 / 0.50 / 0.50 | 0.62 / 6.22 / 6.96 | 4.20 / 4.30 / 4.30 | 8.69 / 7.23 | 5.20
25 | v4 | on | 5 | 96761 | 0.30 / 0.60 / 0.70 | 1.56 / 5.49 / 6.95 | 4.20 / 4.30 / 4.30 | 8.69 / 7.23 | 5.20
25 | v3 | off | 3 | 68456 | 0.30 / 0.50 / 0.60 | 0.15 / 4.08 / 4.43 | 4.20 / 4.30 / 4.30 | 12.26 / 7.24 | 4.40
25 | v3 | on | 5 | 136911 | 0.40 / 0.60 / 0.70 | 0.21 / 4.31 / 4.98 | 4.20 / 4.30 / 4.40 | 12.26 / 7.24 | 4.40
100 | v3 | off | 4 | 140390 | 0.40 / 0.60 / 0.60 | 0.18 / 4.71 / 5.09 | 4.20 / 4.30 / 4.50 | 15.64 / 9.84 | 4.90
100 | v3 | on | 6 | 221853 | 0.40 / 0.60 / 0.60 | 0.24 / 4.47 / 4.79 | 4.20 / 4.30 / 4.40 | 15.64 / 9.84 | 4.90
100 | v4 | off | 4 | 115047 | 0.30 / 0.50 / 0.60 | 0.13 / 4.16 / 4.28 | 4.20 / 4.40 / 4.70 | 12.24 / 10.13 | 3.80
100 | v4 | on | 6 | 171443 | 0.40 / 0.60 / 0.70 | 2.76 / 7.24 / 7.56 | 4.20 / 4.30 / 4.30 | 12.24 / 10.13 | 3.80
100 | v4 | off | 4 | 115047 | 0.30 / 0.50 / 0.70 | 0.15 / 4.79 / 5.11 | 4.20 / 4.30 / 4.50 | 12.24 / 10.13 | 4.50
100 | v4 | on | 6 | 171443 | 0.30 / 0.60 / 0.90 | 0.17 / 4.26 / 4.46 | 4.20 / 4.40 / 4.40 | 12.24 / 10.13 | 4.50
100 | v3 | off | 4 | 140390 | 0.30 / 0.50 / 0.50 | 0.14 / 4.17 / 4.31 | 4.20 / 4.30 / 4.30 | 15.64 / 9.84 | 6.50
100 | v3 | on | 6 | 221853 | 0.30 / 0.50 / 0.70 | 0.20 / 4.18 / 4.36 | 4.20 / 4.30 / 4.30 | 15.64 / 9.84 | 6.50
500 | v3 | off | 5 | 317980 | 0.40 / 0.60 / 0.70 | 0.20 / 4.29 / 4.46 | 4.20 / 4.30 / 4.30 | 19.15 / 12.96 | 7.20
500 | v3 | on | 7 | 399443 | 0.40 / 0.60 / 0.70 | 0.37 / 4.30 / 4.45 | 4.20 / 4.30 / 4.40 | 19.15 / 12.96 | 7.20
500 | v4 | off | 5 | 293809 | 0.30 / 0.60 / 0.80 | 1.83 / 5.01 / 7.35 | 4.20 / 4.30 / 4.40 | 16.32 / 13.83 | 6.00
500 | v4 | on | 7 | 350205 | 0.30 / 0.50 / 0.70 | 0.34 / 4.33 / 4.45 | 4.20 / 4.30 / 4.40 | 16.32 / 13.83 | 6.00
500 | v4 | off | 5 | 293809 | 0.30 / 0.50 / 0.70 | 0.33 / 4.26 / 4.51 | 4.20 / 4.30 / 4.30 | 16.32 / 13.83 | 4.40
500 | v4 | on | 7 | 350205 | 0.40 / 0.60 / 0.70 | 0.42 / 4.88 / 5.28 | 4.20 / 4.30 / 4.60 | 16.32 / 13.83 | 4.40
500 | v3 | off | 5 | 317980 | 0.40 / 0.60 / 0.60 | 0.22 / 4.61 / 5.13 | 4.20 / 4.30 / 4.50 | 19.15 / 12.96 | 6.90
500 | v3 | on | 7 | 399443 | 0.40 / 0.60 / 0.70 | 0.24 / 4.25 / 4.46 | 4.20 / 4.30 / 4.60 | 19.15 / 12.96 | 6.90
1000 | v3 | off | 6 | 388615 | 0.40 / 0.60 / 0.70 | 0.19 / 4.25 / 4.43 | 4.20 / 4.30 / 4.70 | 20.07 / 13.98 | 4.90
1000 | v3 | on | 8 | 470078 | 0.40 / 0.60 / 0.70 | 0.27 / 4.27 / 4.40 | 4.20 / 4.30 / 4.30 | 20.07 / 13.98 | 4.90
1000 | v4 | off | 6 | 368414 | 0.40 / 0.60 / 0.70 | 3.96 / 6.98 / 7.42 | 4.20 / 4.30 / 4.50 | 17.50 / 15.07 | 4.50
1000 | v4 | on | 8 | 424810 | 0.30 / 0.60 / 0.80 | 0.24 / 4.55 / 5.10 | 4.20 / 4.30 / 4.30 | 17.50 / 15.07 | 4.50
1000 | v4 | off | 6 | 368414 | 0.40 / 0.60 / 0.70 | 0.20 / 3.90 / 4.29 | 4.20 / 4.30 / 4.30 | 17.50 / 15.07 | 7.10
1000 | v4 | on | 8 | 424810 | 0.40 / 0.60 / 0.70 | 0.24 / 4.73 / 5.12 | 4.20 / 4.30 / 4.50 | 17.50 / 15.07 | 7.10
1000 | v3 | off | 6 | 388615 | 0.40 / 0.60 / 0.70 | 0.26 / 4.70 / 5.50 | 4.20 / 4.30 / 4.30 | 20.07 / 13.98 | 5.70
1000 | v3 | on | 8 | 470078 | 0.40 / 0.70 / 0.80 | 0.34 / 4.96 / 5.29 | 4.20 / 4.30 / 4.30 | 20.07 / 13.98 | 5.70

## Map trials

Paused high-quality WebGL2 review scenes use a fixed morning sky, clear weather and 62° lens. Only conifer meshes and materials change in the review session. The camera, transforms, visibility groups and shadow settings persist across the four passes. Each pass warms up for 20 frames and samples 60. Submitted counts include entire batches intersecting the frustum. Calls include the scene.

| Map | Tree | Trees | Conifers | Submitted conifers | Calls | Triangles | CPU | GPU | Frame |
|---|---|---:|---:|---:|---:|---:|---|---|---|
Valley | v3 | 6153 | 3718 | 1386 | 152 | 901850 | 2.60 / 3.70 / 4.70 | 1.82 / 2.62 / 3.07 | 4.20 / 4.30 / 4.30
Valley | v4 | 6153 | 3718 | 1386 | 152 | 890982 | 2.60 / 4.30 / 4.80 | 1.73 / 2.72 / 3.13 | 4.20 / 4.30 / 8.30
Valley | v4 | 6153 | 3718 | 1386 | 152 | 890982 | 3.20 / 5.40 / 5.50 | 1.65 / 2.52 / 4.93 | 4.20 / 4.30 / 8.40
Valley | v3 | 6153 | 3718 | 1386 | 152 | 901850 | 2.80 / 4.90 / 5.30 | 1.60 / 2.21 / 2.35 | 4.20 / 4.30 / 4.30
Briarwood | v3 | 4438 | 1196 | 513 | 147 | 760467 | 2.60 / 3.60 / 5.50 | 1.73 / 2.38 / 2.64 | 4.20 / 4.30 / 8.40
Briarwood | v4 | 4438 | 1196 | 513 | 147 | 746568 | 2.60 / 3.80 / 4.10 | 2.03 / 2.58 / 2.68 | 4.20 / 4.30 / 4.40
Briarwood | v4 | 4438 | 1196 | 513 | 147 | 746568 | 3.20 / 5.30 / 5.70 | 1.73 / 2.57 / 3.84 | 4.20 / 4.30 / 8.40
Briarwood | v3 | 4438 | 1196 | 513 | 147 | 760467 | 3.00 / 5.20 / 5.30 | 1.95 / 2.58 / 2.58 | 4.20 / 4.30 / 8.30

These are desktop rendering tests. They exclude live multiplayer simulation and physical mobile performance. Two runs per version cannot establish a speedup.
