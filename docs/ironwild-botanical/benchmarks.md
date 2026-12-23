# Ironwild Botanical · render trials

WebGLBackend · ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Laptop GPU (0x00002860) Direct3D11 vs_5_0 ps_5_0, D3D11)

The same 800 × 450 camera at (0, 6, 0) looks toward (0, 4, −42) at 55°. The fixed sun uses a 1024² shadow map for the two nearest levels. Placement, rotation, color and LOD ranges match the Crownpine fixture. Each count runs Crownpine, original mix, new mix, then in reverse. Each pass includes shadows off and on. Discard 15 warmup frames and sample 80.

The mixture cycles through oak, broad, birch, maple, pine, fir, wisteria and cedar at seed 66. Each ID has its own instance batch. Crownpine is a single-species reference. The mixed stand cannot use the same draw count as a single template.

## Shadow-enabled stand

Potential masked overlap counts surviving fragments per occupied pixel with depth rejection disabled. The additive 8-bit counter saturates at 255. Both sides of double-sided cards participate. This proxy includes bark and does not count actual GPU invocations. The first art pass column comes from [the pre-trim run](pass4/bench.json).

| Trees | Legacy layers | Pre-trim layers | Current layers | Pine layers | Current draws | Current triangles |
| --- | --- | --- | --- | --- | --- | --- |
| 100 | 7.10 | 13.88 | 11.66 | 10.13 | 35 | 124755 |
| 500 | 9.36 | 19.65 | 15.70 | 13.83 | 43 | 240567 |
| 1000 | 10.36 | 22.05 | 17.53 | 15.07 | 50 | 302102 |

## Timing and memory

Values give p50 / p95 / p99 in ms. Browser scheduling affects the frame interval. GPU columns use available non-disjoint WebGL2 timer query samples. Setup excludes texture transfer and shader compilation. Mesh bytes include attributes and indices, excluding instance data, render targets, textures and driver allocations. The botanical atlas would occupy about 5.33 MiB as RGBA8 with mipmaps at 1024² and 1.33 MiB at 512². WebP compresses transfer size only. Conifers use the separate Crownpine sheets.

| Count | Model | Shadow | Calls | Triangles | Bytes | Setup ms | CPU | GPU | Frame | Raw / masked |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 100 | crownpine | off | 4 | 115047 | 163854 | 16.60 | 0.40 / 0.60 / 0.90 | 0.79 / 5.10 / 7.30 | 4.20 / 4.30 / 4.40 | 12.24 / 10.13 |
| 100 | crownpine | on | 6 | 171443 | 163854 | 16.60 | 0.30 / 0.60 / 1.10 | 0.22 / 4.12 / 4.28 | 4.20 / 4.30 / 4.40 | 12.24 / 10.13 |
| 100 | legacy | off | 22 | 58383 | 2142519 | 42.40 | 0.40 / 0.70 / 1.10 | 3.99 / 7.85 / 8.13 | 4.20 / 4.30 / 4.40 | 7.10 / 7.10 |
| 100 | legacy | on | 35 | 103967 | 2142519 | 42.40 | 0.40 / 0.60 / 0.90 | 0.18 / 4.26 / 4.50 | 4.20 / 4.30 / 4.40 | 7.10 / 7.10 |
| 100 | candidate | off | 22 | 79414 | 1369838 | 56.40 | 0.50 / 0.90 / 1.00 | 1.37 / 4.92 / 5.38 | 4.20 / 4.30 / 4.50 | 16.17 / 11.66 |
| 100 | candidate | on | 35 | 124755 | 1369838 | 56.40 | 0.50 / 0.70 / 1.10 | 0.34 / 4.10 / 4.62 | 4.20 / 4.30 / 4.40 | 16.17 / 11.66 |
| 100 | candidate | off | 22 | 79414 | 1369838 | 38.30 | 0.40 / 0.60 / 1.00 | 3.94 / 7.63 / 7.72 | 4.20 / 4.40 / 4.40 | 16.17 / 11.66 |
| 100 | candidate | on | 35 | 124755 | 1369838 | 38.30 | 0.50 / 0.60 / 1.20 | 0.34 / 3.96 / 4.32 | 4.20 / 4.30 / 4.40 | 16.17 / 11.66 |
| 100 | legacy | off | 22 | 58383 | 2142519 | 26.30 | 0.30 / 0.50 / 0.70 | 0.39 / 5.39 / 6.30 | 4.20 / 4.30 / 4.40 | 7.10 / 7.10 |
| 100 | legacy | on | 35 | 103967 | 2142519 | 26.30 | 0.40 / 0.80 / 1.00 | 0.23 / 4.25 / 4.36 | 4.20 / 4.30 / 4.40 | 7.10 / 7.10 |
| 100 | crownpine | off | 4 | 115047 | 163854 | 4.00 | 0.20 / 0.30 / 0.50 | 0.21 / 4.26 / 4.68 | 4.20 / 4.30 / 4.30 | 12.24 / 10.13 |
| 100 | crownpine | on | 6 | 171443 | 163854 | 4.00 | 0.30 / 0.50 / 0.60 | 0.30 / 4.37 / 4.72 | 4.20 / 4.30 / 4.30 | 12.24 / 10.13 |
| 500 | crownpine | off | 5 | 293809 | 163854 | 9.70 | 0.30 / 0.50 / 0.80 | 0.26 / 4.33 / 4.43 | 4.20 / 4.30 / 4.40 | 16.32 / 13.83 |
| 500 | crownpine | on | 7 | 350205 | 163854 | 9.70 | 0.20 / 0.40 / 0.70 | 0.95 / 4.23 / 5.15 | 4.20 / 4.30 / 4.50 | 16.32 / 13.83 |
| 500 | legacy | off | 30 | 99610 | 2142519 | 28.60 | 0.50 / 0.80 / 0.90 | 4.06 / 7.88 / 8.34 | 4.20 / 4.40 / 5.00 | 9.36 / 9.36 |
| 500 | legacy | on | 43 | 145194 | 2142519 | 28.60 | 0.70 / 1.00 / 1.00 | 0.24 / 4.21 / 4.92 | 4.20 / 4.30 / 4.30 | 9.36 / 9.36 |
| 500 | candidate | off | 30 | 195226 | 1369838 | 43.60 | 0.40 / 0.80 / 0.90 | 0.35 / 0.42 / 4.20 | 4.20 / 4.30 / 4.30 | 21.11 / 15.70 |
| 500 | candidate | on | 43 | 240567 | 1369838 | 43.60 | 0.80 / 1.10 / 1.40 | 0.71 / 2.60 / 6.04 | 4.20 / 4.30 / 4.40 | 21.11 / 15.70 |
| 500 | candidate | off | 30 | 195226 | 1369838 | 38.70 | 0.40 / 0.70 / 1.30 | 0.30 / 3.98 / 4.28 | 4.20 / 4.30 / 5.40 | 21.11 / 15.70 |
| 500 | candidate | on | 43 | 240567 | 1369838 | 38.70 | 0.50 / 0.80 / 1.00 | 4.00 / 7.52 / 7.76 | 4.20 / 4.40 / 4.40 | 21.11 / 15.70 |
| 500 | legacy | off | 30 | 99610 | 2142519 | 25.60 | 0.40 / 0.70 / 0.80 | 0.17 / 4.25 / 4.60 | 4.20 / 4.30 / 4.30 | 9.36 / 9.36 |
| 500 | legacy | on | 43 | 145194 | 2142519 | 25.60 | 0.40 / 0.50 / 0.60 | 0.21 / 4.05 / 4.30 | 4.20 / 4.30 / 4.70 | 9.36 / 9.36 |
| 500 | crownpine | off | 5 | 293809 | 163854 | 4.20 | 0.20 / 0.60 / 0.80 | 1.10 / 4.40 / 5.02 | 4.20 / 4.30 / 4.40 | 16.32 / 13.83 |
| 500 | crownpine | on | 7 | 350205 | 163854 | 4.20 | 0.20 / 0.40 / 0.50 | 0.30 / 4.20 / 4.62 | 4.20 / 4.30 / 4.30 | 16.32 / 13.83 |
| 1000 | crownpine | off | 6 | 368414 | 163854 | 4.20 | 0.30 / 0.50 / 0.60 | 0.26 / 4.24 / 4.44 | 4.20 / 4.30 / 4.30 | 17.50 / 15.07 |
| 1000 | crownpine | on | 8 | 424810 | 163854 | 4.20 | 0.30 / 0.60 / 0.60 | 0.32 / 4.39 / 4.41 | 4.20 / 4.30 / 4.30 | 17.50 / 15.07 |
| 1000 | legacy | off | 37 | 120050 | 2142519 | 26.90 | 0.70 / 1.00 / 1.20 | 4.03 / 7.19 / 7.41 | 4.20 / 4.30 / 4.40 | 10.36 / 10.36 |
| 1000 | legacy | on | 50 | 165634 | 2142519 | 26.90 | 0.70 / 1.00 / 1.30 | 0.78 / 6.78 / 8.64 | 4.20 / 4.30 / 4.40 | 10.36 / 10.36 |
| 1000 | candidate | off | 37 | 256761 | 1369838 | 35.90 | 0.80 / 1.00 / 1.00 | 0.30 / 4.06 / 4.54 | 4.20 / 4.30 / 4.30 | 23.22 / 17.53 |
| 1000 | candidate | on | 50 | 302102 | 1369838 | 35.90 | 1.00 / 1.20 / 1.40 | 0.34 / 0.39 / 4.42 | 4.20 / 4.30 / 4.30 | 23.22 / 17.53 |
| 1000 | candidate | off | 37 | 256761 | 1369838 | 36.40 | 0.50 / 0.80 / 0.90 | 0.29 / 0.34 / 0.72 | 4.20 / 4.30 / 4.30 | 23.22 / 17.53 |
| 1000 | candidate | on | 50 | 302102 | 1369838 | 36.40 | 0.60 / 1.10 / 1.30 | 0.58 / 0.68 / 0.69 | 4.20 / 4.30 / 4.50 | 23.22 / 17.53 |
| 1000 | legacy | off | 37 | 120050 | 2142519 | 25.40 | 0.50 / 1.00 / 1.40 | 4.08 / 7.11 / 10.37 | 4.20 / 4.30 / 4.50 | 10.36 / 10.36 |
| 1000 | legacy | on | 50 | 165634 | 2142519 | 25.40 | 0.50 / 0.80 / 1.00 | 4.09 / 7.68 / 8.10 | 4.20 / 4.30 / 4.50 | 10.36 / 10.36 |
| 1000 | crownpine | off | 6 | 368414 | 163854 | 6.80 | 0.30 / 0.50 / 0.60 | 0.24 / 4.25 / 4.32 | 4.20 / 4.30 / 4.40 | 17.50 / 15.07 |
| 1000 | crownpine | on | 8 | 424810 | 163854 | 6.80 | 0.30 / 0.60 / 0.70 | 0.31 / 4.27 / 4.58 | 4.20 / 4.30 / 4.30 | 17.50 / 15.07 |

## Model budgets

Triangle counts for the mature form across five slots. Peak is the highest near count of all eight profiles. Compact aliases slot zero to slot one. See [all template measurements](final/metrics.json).

| ID | Near | Close | Medium | Far | Skyline | Peak | Bytes |
| --- | --- | --- | --- | --- | --- | --- | --- |
| oak | 3314 | 891 | 313 | 112 | 92 | 5678 | 170908 |
| broad | 2784 | 741 | 259 | 92 | 76 | 4972 | 141256 |
| maple | 3049 | 816 | 286 | 102 | 84 | 5325 | 156082 |
| birch | 3049 | 816 | 286 | 102 | 84 | 5325 | 156082 |
| olive | 2519 | 666 | 232 | 82 | 68 | 4619 | 126430 |
| jungle | 3514 | 951 | 353 | 122 | 102 | 5918 | 185148 |
| cypress | 3844 | 1041 | 367 | 132 | 108 | 6384 | 200560 |
| wisteria | 4414 | 1191 | 393 | 132 | 112 | 6998 | 253948 |
| elderFig | 6311 | 1276 | 450 | 156 | 130 | 7057 | 295386 |
| lilac | 4705 | 1086 | 358 | 120 | 102 | 7349 | 253966 |
| cherry | 4054 | 891 | 313 | 112 | 92 | 6566 | 196628 |
| apple | 3023 | 666 | 232 | 82 | 68 | 5267 | 143566 |
| palm | 1449 | 702 | 131 | 56 | 56 | 2240 | 69188 |
| dead | 1217 | 505 | 316 | 96 | 96 | 2279 | 62940 |
| cactus | 1183 | 341 | 295 | 66 | 66 | 1620 | 56282 |
| pine | 4332 | 1336 | 850 | 152 | 59 | 4409 | 163854 |
| fir | 4332 | 1336 | 850 | 152 | 59 | 4409 | 163854 |
| snowpine | 3947 | 1224 | 770 | 152 | 59 | 4409 | 149808 |
| cedar | 4332 | 1336 | 850 | 152 | 59 | 4409 | 163854 |
| larch | 4332 | 1336 | 850 | 152 | 59 | 4409 | 163854 |

## Warcamp comparison

Fingerprints use the ordered collider bounds, blocked cells and movement costs. Horizontal positions compare sorted species and coordinate tuples. The existing static lilac becomes an instance in the preview and is excluded from the tuple comparison.

| View | Renderer | Colliders | Bounds | Blocked | Cost | Tree positions |
| --- | --- | --- | --- | --- | --- | --- |
| Original | WebGLBackend | 2249 | 4217603751 | 2414794716 | 3219405645 | match |
| Candidate | WebGLBackend | 2249 | 4217603751 | 2414794716 | 3219405645 | match |
| Emulated touch | WebGLBackend | 2249 | 4217603751 | 2414794716 | 3219405645 | match |
| WebGPU | WebGPUBackend | 2249 | 4217603751 | 2414794716 | 3219405645 | match |

No physical device timings, network load test or WebGPU timer results are included. Review plume silhouettes and alpha cost on target devices before release.
