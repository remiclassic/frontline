# Ironwood Oak V2 rendering trials

[Open visual review](index.html) · [Original concept](reference.png) · [Migration inventory](../ironwild-botanical/migration.md)

Use play.html?camp&botanicalV2=oak for an oak-only preview. Use botanical=oak for V1, or remove both options to restore the original. The legacyTree=oak override wins. The general botanical=all flag retains V1 unless V2 is explicitly selected. Approved Crownpine V4 is unchanged.

## Timing conditions

ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Laptop GPU (0x00002860) Direct3D11 vs_5_0 ps_5_0, D3D11). WebGL2, 800 × 450, fixed 55° camera at (0, 6, 0) facing (0, 4, −42), seed 66, 1024² shadow map. The same placements and camera were used for each pass. The mix cycles oak, broad, birch, maple, pine, fir, wisteria and cedar. Only oak changes between V1 and V2. Each trial ran 15 warm-up frames and 80 samples with shadows off and then on. GPU values come from available non-disjoint timer queries. CPU values measure submission. Scheduling and query variation prevent a general speed claim.

The layer proxy counts rasterized samples without depth rejection per covered pixel. It includes visible wood and opaque material regions. It does not measure GPU time spent testing alpha. Raw and masked counts use the material side setting. Check the coverage column alongside the layer means.

## Paired trials

| Stand | Count | Model | Shadows | Calls | Triangles | Geometry KiB | Covered px | Raw / masked layers | CPU p50 / p95 ms | GPU p50 / p95 ms |
|---|---:|---|---|---:|---:|---:|---:|---|---|---|
| Mixed | 100 | Original | Off | 22 | 58383 | 2092.3 | 152376 | 7.099 / 7.099 | 0.500 / 0.700 | 0.154 / 4.121 |
| Mixed | 100 | Original | On | 35 | 103967 | 2092.3 | 152376 | 7.099 / 7.099 | 0.600 / 0.900 | 0.186 / 4.301 |
| Mixed | 100 | V1 | Off | 22 | 79414 | 1337.7 | 171527 | 16.173 / 11.662 | 0.500 / 0.900 | 4.115 / 7.553 |
| Mixed | 100 | V1 | On | 35 | 124755 | 1337.7 | 171527 | 16.173 / 11.662 | 0.500 / 0.900 | 1.364 / 4.249 |
| Mixed | 100 | V2 | Off | 22 | 105207 | 1521.9 | 164255 | 14.876 / 10.939 | 0.400 / 0.600 | 0.239 / 4.464 |
| Mixed | 100 | V2 | On | 35 | 166637 | 1521.9 | 164255 | 14.876 / 10.939 | 0.500 / 0.700 | 0.286 / 4.110 |
| Mixed | 100 | V2 | Off | 22 | 105207 | 1521.9 | 164255 | 14.876 / 10.939 | 0.500 / 0.700 | 4.113 / 7.583 |
| Mixed | 100 | V2 | On | 35 | 166637 | 1521.9 | 164255 | 14.876 / 10.939 | 0.500 / 1.000 | 0.439 / 0.537 |
| Mixed | 100 | V1 | Off | 22 | 79414 | 1337.7 | 171527 | 16.173 / 11.662 | 0.600 / 0.900 | 1.488 / 5.104 |
| Mixed | 100 | V1 | On | 35 | 124755 | 1337.7 | 171527 | 16.173 / 11.662 | 0.500 / 0.800 | 0.315 / 3.984 |
| Mixed | 100 | Original | Off | 22 | 58383 | 2092.3 | 152376 | 7.099 / 7.099 | 0.500 / 0.800 | 0.161 / 4.262 |
| Mixed | 100 | Original | On | 35 | 103967 | 2092.3 | 152376 | 7.099 / 7.099 | 0.600 / 0.900 | 0.195 / 4.532 |
| Mixed | 500 | Original | Off | 30 | 99610 | 2092.3 | 153930 | 9.361 / 9.361 | 0.500 / 0.800 | 0.284 / 4.444 |
| Mixed | 500 | Original | On | 43 | 145194 | 2092.3 | 153930 | 9.361 / 9.361 | 0.700 / 1.100 | 0.556 / 3.825 |
| Mixed | 500 | V1 | Off | 30 | 195226 | 1337.7 | 173777 | 21.105 / 15.695 | 0.400 / 0.800 | 4.068 / 7.433 |
| Mixed | 500 | V1 | On | 43 | 240567 | 1337.7 | 173777 | 21.105 / 15.695 | 0.700 / 1.100 | 0.346 / 4.063 |
| Mixed | 500 | V2 | Off | 30 | 242399 | 1521.9 | 166385 | 20.180 / 15.056 | 0.700 / 0.900 | 0.285 / 2.451 |
| Mixed | 500 | V2 | On | 43 | 303829 | 1521.9 | 166385 | 20.180 / 15.056 | 0.800 / 1.200 | 0.368 / 3.169 |
| Mixed | 500 | V2 | Off | 30 | 242399 | 1521.9 | 166385 | 20.180 / 15.056 | 0.600 / 0.800 | 0.314 / 0.380 |
| Mixed | 500 | V2 | On | 43 | 303829 | 1521.9 | 166385 | 20.180 / 15.056 | 0.800 / 1.200 | 3.924 / 7.176 |
| Mixed | 500 | V1 | Off | 30 | 195226 | 1337.7 | 173777 | 21.105 / 15.695 | 0.500 / 0.800 | 0.331 / 0.399 |
| Mixed | 500 | V1 | On | 43 | 240567 | 1337.7 | 173777 | 21.105 / 15.695 | 0.800 / 1.100 | 3.974 / 6.956 |
| Mixed | 500 | Original | Off | 30 | 99610 | 2092.3 | 153930 | 9.361 / 9.361 | 0.400 / 0.700 | 0.203 / 4.305 |
| Mixed | 500 | Original | On | 43 | 145194 | 2092.3 | 153930 | 9.361 / 9.361 | 0.700 / 0.900 | 0.243 / 4.206 |
| Mixed | 1000 | Original | Off | 37 | 120050 | 2092.3 | 154074 | 10.361 / 10.361 | 0.700 / 1.000 | 4.070 / 7.618 |
| Mixed | 1000 | Original | On | 50 | 165634 | 2092.3 | 154074 | 10.361 / 10.361 | 0.500 / 0.800 | 3.745 / 8.177 |
| Mixed | 1000 | V1 | Off | 37 | 256761 | 1337.7 | 173897 | 23.220 / 17.534 | 0.800 / 1.100 | 0.427 / 0.986 |
| Mixed | 1000 | V1 | On | 50 | 302102 | 1337.7 | 173897 | 23.220 / 17.534 | 0.700 / 1.300 | 0.496 / 0.584 |
| Mixed | 1000 | V2 | Off | 37 | 298022 | 1521.9 | 166665 | 22.583 / 16.790 | 0.500 / 0.900 | 0.402 / 0.466 |
| Mixed | 1000 | V2 | On | 50 | 359452 | 1521.9 | 166665 | 22.583 / 16.790 | 0.800 / 1.200 | 0.466 / 2.720 |
| Mixed | 1000 | V2 | Off | 37 | 298022 | 1521.9 | 166665 | 22.583 / 16.790 | 0.600 / 1.000 | 0.987 / 2.847 |
| Mixed | 1000 | V2 | On | 50 | 359452 | 1521.9 | 166665 | 22.583 / 16.790 | 0.800 / 1.200 | 0.409 / 0.473 |
| Mixed | 1000 | V1 | Off | 37 | 256761 | 1337.7 | 173897 | 23.220 / 17.534 | 0.500 / 0.800 | 4.128 / 7.515 |
| Mixed | 1000 | V1 | On | 50 | 302102 | 1337.7 | 173897 | 23.220 / 17.534 | 0.900 / 1.200 | 0.435 / 0.442 |
| Mixed | 1000 | Original | Off | 37 | 120050 | 2092.3 | 154074 | 10.361 / 10.361 | 0.700 / 1.000 | 0.220 / 3.389 |
| Mixed | 1000 | Original | On | 50 | 165634 | 2092.3 | 154074 | 10.361 / 10.361 | 0.600 / 0.900 | 0.713 / 5.748 |
| Oak | 1000 | Original | Off | 6 | 120243 | 339.1 | 161682 | 14.738 / 14.738 | 0.400 / 0.600 | 0.172 / 4.223 |
| Oak | 1000 | Original | On | 8 | 165703 | 339.1 | 161682 | 14.738 / 14.738 | 0.500 / 0.900 | 3.495 / 4.931 |
| Oak | 1000 | V1 | Off | 6 | 195803 | 166.9 | 178867 | 31.159 / 24.021 | 0.300 / 0.600 | 0.379 / 4.147 |
| Oak | 1000 | V1 | On | 8 | 235539 | 166.9 | 178867 | 31.159 / 24.021 | 0.300 / 0.400 | 0.523 / 4.151 |
| Oak | 1000 | V2 | Off | 6 | 511308 | 351.0 | 177112 | 28.241 / 20.287 | 0.400 / 0.700 | 1.264 / 4.472 |
| Oak | 1000 | V2 | On | 8 | 647731 | 351.0 | 177112 | 28.241 / 20.287 | 0.500 / 0.700 | 0.327 / 4.348 |
| Oak | 1000 | V2 | Off | 6 | 511308 | 351.0 | 177112 | 28.241 / 20.287 | 0.300 / 0.400 | 0.275 / 4.125 |
| Oak | 1000 | V2 | On | 8 | 647731 | 351.0 | 177112 | 28.241 / 20.287 | 0.300 / 0.600 | 3.216 / 5.018 |
| Oak | 1000 | V1 | Off | 6 | 195803 | 166.9 | 178867 | 31.159 / 24.021 | 0.200 / 0.500 | 1.711 / 6.361 |
| Oak | 1000 | V1 | On | 8 | 235539 | 166.9 | 178867 | 31.159 / 24.021 | 0.200 / 0.400 | 3.694 / 5.638 |
| Oak | 1000 | Original | Off | 6 | 120243 | 339.1 | 161682 | 14.738 / 14.738 | 0.200 / 0.400 | 0.175 / 4.233 |
| Oak | 1000 | Original | On | 8 | 165703 | 339.1 | 161682 | 14.738 / 14.738 | 0.300 / 0.400 | 0.215 / 4.230 |
| Mesh-only mix | 1000 | V2 | Off | 37 | 397662 | 1576.1 | 166279 | 22.554 / 17.368 | 0.600 / 1.100 | 0.547 / 4.178 |
| Mesh-only mix | 1000 | V2 | On | 50 | 459092 | 1576.1 | 166279 | 22.554 / 17.368 | 0.800 / 1.500 | 0.466 / 3.250 |
| Mesh-only mix | 1000 | V2 | Off | 37 | 397662 | 1576.1 | 166279 | 22.554 / 17.368 | 0.600 / 1.300 | 0.340 / 0.401 |
| Mesh-only mix | 1000 | V2 | On | 50 | 459092 | 1576.1 | 166279 | 22.554 / 17.368 | 0.700 / 1.400 | 3.796 / 7.145 |
| Mesh-only oak | 1000 | V2 | Off | 6 | 1308711 | 405.3 | 176882 | 27.277 / 24.274 | 0.300 / 0.600 | 1.703 / 4.328 |
| Mesh-only oak | 1000 | V2 | On | 8 | 1445134 | 405.3 | 176882 | 27.277 / 24.274 | 0.300 / 0.700 | 3.766 / 6.120 |
| Mesh-only oak | 1000 | V2 | Off | 6 | 1308711 | 405.3 | 176882 | 27.277 / 24.274 | 0.300 / 0.500 | 0.465 / 4.246 |
| Mesh-only oak | 1000 | V2 | On | 8 | 1445134 | 405.3 | 176882 | 27.277 / 24.274 | 0.300 / 0.500 | 0.509 / 4.208 |

Geometry is the sum of indexed attributes across the five levels per tested species. Instance buffers and textures are separate. V2 reserves approximately 16 MiB desktop or 4 MiB compact for both oak sheets when decoded as RGBA8 with mipmaps. WebP reduces transfer bytes. These are estimates, not measured driver allocations.

The first full-mesh oak trial averaged 24.27 masked layers at 1,000 trees. The final trial with a simpler middle level, revised lower forks and two crossed atlas views measured 20.29 layers. Coverage changed too. Mixed coverage changed from 173,897 pixels in V1 to 166,665 in V2. The final mixed trial measured 16.79 masked layers. The original mixed baseline remains lower at 10.36 layers. V2 submits more triangles than V1.

## Traversal and shadows

The 1440 × 900 path follows a curved clearing for 120 frames at 1.68 m nominal eye height. The instancer recomputes LOD as the camera advances. The final two passes use the same night light with the near displacement shader removed and restored. These are browser-paced intervals, including rendering and scheduling. First 15 frames and the capture frame are excluded.

| Trail | Median ms | p95 ms |
|---|---:|---:|
| day | 4.100 | 4.300 |
| night | 4.200 | 4.300 |
| still | 4.200 | 4.300 |
| wind | 4.200 | 4.300 |

Desktop casts at levels 0 and 1. Touch substitutes the level 1 mesh at level 0 and disables subsequent live casters. A dedicated shadow-only mobile proxy is still pending. The last two levels reuse the same 16-triangle crossed views for each habit and season. Oblique views, slopes and transitions between seed-specific geometry and the canonical baked view require gameplay review. Terrain burial follows the existing slope heuristic. Each root does not sample terrain independently.

## Regression investigation

- The pot test at (16, 13) meets a box centered at (16.083, 12.817) and a cylinder at (15.73, 13.64). Neither has the trunk flag. The cache location cleared the same probe.
- The smith test at (−18.65, −9.45) meets the large Armory box centered at (−22.2625, −8). The aisle first contacts the narrow box centered at (−17.9065, −8).
- Sightlines to the upper signs hit Ironwild Tailor on the left and Ironwild Quartermaster plus an unnamed mesh on the right.
- WarTable.campSection maps command directly to play. The test expects hub, play, hub as a function of a second page argument.
- These five checks failed with the preview disabled. The oakWorld test compares the two layouts with only image loading stubbed in Node. Existing stores, scene props and navigation logic are unchanged.

The full suite before final fork and UV edits passed 4,305 checks, skipped one and reproduced these five failures. The final focused run passed all 34 checks. TypeScript and the local production build passed.

## Deferred work

Keep the individual landmark trees, Valen and Western miniatures, SkylineTree backdrops, breakable DynProps and falling Valley trees on their current paths. See the migration inventory for attachment and interaction constraints. All other V2 species await oak approval. Physical mobile hardware, networked play, WebGPU timings and release approval are outstanding.

## Reproduction

Start Vite with tools/crown-vite.mjs on 127.0.0.1 port 5792. Run node tools/oak-atlas.mjs for brush textures. Run node tools/oak-review.mjs with each of bake, all, gpu, forest, pure and bench in that order. Run node tools/oak-sheet.mjs and node tools/oak-report.mjs. Historical mesh-only captures remain frozen. Recheck the written interpretation after each trial.
