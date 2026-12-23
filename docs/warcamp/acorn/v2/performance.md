# Copper Acorn V2 performance

## Scope

The same desktop ran the Warcamp scene in Chrome from a Vite review server. WebGPU high used 1920 × 1080. WebGL 2 medium used 1152 × 648. WebGL 2 low used an 844 × 390 touch viewport. No physical mobile hardware was tested. All comparisons use matched game camera positions, times of day and view settings. For the original V1 run the player camera selected full geometry throughout the inspection. The final harness selects the tavern detail tier using the inspection camera. Other districts still use gameplay visibility settings.

Run A records several views and the lighting ablations. B repeats the street view without review geometry extraction. WebGL touch repeats are separate launches. The repeat on V2 used the same instanced geometry with a different small bottle material before the final baked highlight adjustment. The review build and the running game use the same tier selection code. The rear shelves are one instance batch with no extra shadow draw.

A warm-up of at least 75 draws precedes 170 or more measured samples. The first 20 are discarded. Groups show median / p90 / p95 / p99 in milliseconds. Interval measures time between render starts. CPU measures renderer submission and excludes most game logic. GPU timings come from the game renderer. Calls and triangle counts are whole-frame snapshots including shadows. NPCs, shader compilation, active changes elsewhere in the workspace, background traffic and GPU scheduling can affect results.


| Run | View | Calls | Triangles | Interval | CPU | GPU |
|---|---|---|---|---|---|---|
| V1 A | front | 492 | 1401873 | 6.7/8.1/10.8/13.5 | 4.1/4.6/4.9/6 | 2.753/2.949/3.015/3.146 |
| V1 A | angle | 512 | 1346872 | 6.1/7.8/9.7/11.3 | 4.2/5/5.5/6.4 | 2.49/2.687/2.687/3.867 |
| V1 A | inside | 516 | 1352352 | 6.2/7.3/10.4/13.3 | 4.1/4.5/4.8/6.1 | 3.08/3.277/3.342/3.342 |
| V1 A | bar | 532 | 1337276 | 6/7.1/10.5/12.2 | 4.1/4.6/5/5.7 | 3.277/3.736/3.736/3.932 |
| V1 A | right | 507 | 1342927 | 5.9/6.7/9.4/12.6 | 4/4.4/4.6/5 | 3.539/3.736/3.867/3.932 |
| V1 A | left | 488 | 1302686 | 6.5/9.4/11.5/12.8 | 4.3/5.3/6.1/9.1 | 3.473/3.736/4.063/4.063 |
| V2 A | front | 490 | 1437296 | 6.6/9.6/10.7/12.6 | 4.1/4.6/5/6.9 | 2.818/3.015/3.146/3.342 |
| V2 A | angle | 492 | 1381182 | 6.1/7.1/10.4/11.5 | 4.2/4.7/4.9/5.3 | 2.556/2.687/2.884/4.063 |
| V2 A | inside | 515 | 1390695 | 6/8.2/10.7/14.3 | 4/4.6/4.9/6 | 3.211/3.604/3.801/3.932 |
| V2 A | bar | 503 | 1379944 | 6.2/7.7/10.4/13.4 | 4.1/4.8/5.2/5.5 | 3.08/3.211/3.277/3.408 |
| V2 A | right | 493 | 1383635 | 5.9/6.9/9.5/12.3 | 4/4.4/4.7/6.2 | 3.67/3.867/3.867/5.308 |
| V2 A | left | 495 | 1347622 | 6.1/7.5/10.5/12.6 | 4.2/4.8/5.5/6.5 | 3.277/3.867/3.932/4.522 |
| V1 B | front | 492 | 1401873 | 7/8.9/11.3/13.1 | 4.4/5/5.4/6.5 | 2.621/2.753/2.818/2.818 |
| V2 B | front | 493 | 1440549 | 6.2/7.4/10.4/12.9 | 3.9/4.2/4.6/5.9 | 2.949/3.08/3.08/3.08 |
| V1 GL | front | 307 | 1261791 | 5.7/7/7.3/11 | 3.7/4.2/4.6/7.1 | 1.967/3.553/5.784/8.026 |
| V1 GL touch | front | 145 | 457937 | 4.1/4.8/5.2/5.4 | 2.1/2.4/2.5/2.7 | 0.541/0.64/0.645/1.803 |
| V2 GL | front | 305 | 1260094 | 6/6.8/7.2/8.5 | 3.8/4.3/4.8/5.7 | 2.051/2.755/3.449/3.943 |
| V2 GL touch | front | 146 | 444577 | 4.2/5.3/5.9/8.3 | 2.3/2.8/3.3/5.5 | 0.761/0.913/0.918/2.12 |
| V1 touch repeat | front | 145 | 469841 | 4.2/5/5.3/6 | 2.3/2.6/3/3.7 | 0.549/3.428/3.967/4.34 |
| V2 touch repeat | front | 146 | 444569 | 4.2/4.9/5.5/6.5 | 2.4/2.7/2.9/3.8 | 0.545/0.643/0.872/2.034 |

## Loading and memory

Boot is game-reported startup time, including development server and cache effects. The scene count sums index and attribute bytes once per geometry and excludes instance transforms, driver overhead and textures. Texture memory is the renderer estimate. Casters are visible objects flagged for shadow casting.

| Run | Boot ms | Scene bytes | Texture bytes | Casters |
|---|---|---|---|---|
| V1 A | 5813 | 166019405 | 137978082 | 434 |
| V2 A | 7540 | 168557049 | 137945314 | 431 |
| V1 B | 5636 | 166019405 | 129593432 | 434 |
| V2 B | 6306 | 168663465 | 137978082 | 434 |
| V1 GL | 17647 | 165867245 | 62359832 | 434 |
| V1 GL touch | 8438 | 158820440 | 53839284 | 355 |
| V2 GL | 17923 | 168431001 | 70711714 | 431 |
| V2 GL touch | 7684 | 161486100 | 53839284 | 355 |
| V1 touch repeat | 15471 | 158820440 | 45454634 | 355 |
| V2 touch repeat | 15980 | 161486100 | 53839284 | 355 |

V1 had 6,558 / 53,836 / 65,740 triangles and 9,896,888 bytes in the main mesh. V2 has 36,780 / 64,674 / 83,230 triangles and 12,543,540 bytes plus the separate shelf batch. V2 keeps much more of the landmark at distance. Its largest tier costs more memory and geometry. It reuses the compressed PNG trim and material atlases, which decode to GPU textures. No additional GPU texture compression or new atlas was introduced.

## WebGL 2 investigation

The previous V1 report measured a 2.058 ms median on touch emulation and a much lower 0.551 ms in another build. In this review, V1 showed substantial run-to-run differences at the tail even without changing its geometry. GPU timing alone cannot establish a single root cause.

Before tuning, medium and low selected the same 72,918-triangle V2 mesh from the street. The initial low run measured 477,019 frame triangles, a 1.89 ms GPU median and a 3.196 ms GPU p95. The sparse profile now chooses the 36,780-triangle tier, leaving roof edges, windows, the emblem, lanterns, awning, bar and hearth intact. Medium uses 64,674 triangles. Near inspection restores the high tier. The renderer switches index counts with hysteresis, without regenerating meshes. The street view and the interior are different workloads. The low setting still uses full detail at the counter.

The original instancing experiment exceeded the test WebGPU adapter's limit of 16 vertex output variables. The final shelf batch uses a vertex-colored material with baked highlights. The failed shader run is excluded. The desktop GL and physical mobile budgets need separate approval. A low median on desktop emulation is insufficient evidence for hardware readiness.

## Light and shadow costs

The front camera was measured again with shadow casting disabled and then with all visible lights hidden. Each difference subtracts the disabled median from the normal median. The latter includes shadow costs. These are scene-wide estimates including timing noise. The fire and lantern shading cannot be isolated by subtracting them.

| Run | Shadow lights disabled | Calls | Triangles | GPU ms | Difference ms |
|---|---|---|---|---|---|
| V1 A | 1 | 190 | 766391 | 2.425 | 0.328 |
| V2 A | 1 | 191 | 787517 | 2.49 | 0.328 |

| Run | Visible lights hidden | Calls | Triangles | GPU ms | Difference ms |
|---|---|---|---|---|---|
| V1 A | 3 | 190 | 766571 | 1.769 | 0.983 |
| V2 A | 3 | 191 | 787757 | 2.228 | 0.59 |
