# Copper Acorn rendering measurements

Chrome on the same desktop, Vite development server, real Warcamp scene. A includes the review captures, B repeats the street camera without geometry capture. WebGPU high uses 1920 x 1080. WebGL 2 medium uses 1152 x 648 and low uses 844 x 390 with touch emulation. No physical phone or tablet was tested.

Each view warms for at least 75 draws. The recorder takes at least 170 samples and discards the first 20. Times in ms are p50 / p90 / p95 / p99. Interval measures time between render starts, CPU covers the render call only, GPU uses renderer timing. Counts are full scene snapshots including shadow passes. Crowd movement and machine load vary. Development startup includes compilation and cache effects. Startup and tail latency are sensitive to concurrent workstation activity. WebGL rows show one complete compatibility pass per version. Background workload and concurrent vegetation development affected the scene during the runs.

## Frame samples

| Run | View | Calls | Triangles | Interval | CPU | GPU |
|---|---|---|---|---|---|---|
| Original A | front | 490 | 1290697 | 6.4/7.3/10.1/11.6 | 4/4.3/4.5/6.9 | 2.49/2.687/2.687/2.753 |
| Original A | angle | 506 | 1235344 | 5.8/6.8/7.4/10.8 | 4/4.5/4.7/4.8 | 1.901/2.032/2.097/2.097 |
| Original A | inside | 510 | 1237889 | 5.4/6.4/8.1/10.4 | 3.7/4.1/4.2/4.6 | 2.556/2.687/2.753/2.884 |
| Original A | bar | 498 | 1226804 | 5.8/6.5/9.3/13.6 | 4/4.4/4.5/5.3 | 2.556/2.687/2.753/2.753 |
| Original A | right | 491 | 1233692 | 6/7.1/7.5/11.6 | 4.1/4.5/4.9/5.1 | 2.556/2.621/2.621/2.753 |
| Original A | left | 482 | 1191300 | 5.5/6.5/8.9/10.3 | 3.7/4.1/4.3/4.5 | 2.687/2.818/2.884/2.949 |
| Ironwild A | front | 489 | 1398560 | 6.7/8.4/11.3/12.2 | 4.2/4.8/5.1/5.5 | 2.753/2.949/2.949/3.015 |
| Ironwild A | angle | 526 | 1347599 | 7.3/10/13.8/19.7 | 4.9/6.5/7.4/10.5 | 2.228/2.556/2.687/2.753 |
| Ironwild A | inside | 540 | 1359463 | 7.3/9.9/12.6/14.9 | 4.7/6/6.8/7.8 | 2.949/3.146/3.146/3.211 |
| Ironwild A | bar | 519 | 1339217 | 6.5/9.2/11/13.7 | 4.5/5.8/6.1/7.5 | 3.08/3.473/3.604/3.604 |
| Ironwild A | right | 529 | 1344215 | 6.4/7.8/11.2/12.9 | 4.4/5.1/5.5/6.8 | 3.342/3.604/3.604/3.801 |
| Ironwild A | left | 517 | 1310238 | 7/9.4/12.7/13.8 | 4.6/5.7/6.2/8 | 3.277/3.67/3.736/3.801 |
| Original B | front | 490 | 1290689 | 6.7/8.6/11.2/14.2 | 4.2/4.7/5/6.7 | 2.359/2.556/2.621/2.687 |
| Ironwild B | front | 489 | 1398680 | 7.8/10.8/12.6/16.4 | 4.8/5.9/6.6/7.8 | 2.621/2.818/2.884/2.949 |
| Original GL | front | 305 | 1150547 | 5.6/6.5/6.7/9.5 | 3.5/4/4.1/4.5 | 1.705/1.97/2.242/3.409 |
| Original GL touch | front | 144 | 414351 | 4.1/4.9/5.3/5.8 | 2.2/2.5/2.6/2.8 | 0.493/0.588/0.68/1.553 |
| Ironwild GL | front | 307 | 1261723 | 5.7/6.6/7.2/10.4 | 3.7/4.1/4.2/6.5 | 2.098/2.358/3.453/7.603 |
| Ironwild GL touch | front | 145 | 457937 | 4.1/4.9/5.2/5.8 | 2.2/2.5/2.7/2.8 | 2.058/3.185/3.625/4.409 |

## Loading and memory

Scene bytes count each geometry's index and attribute arrays once. Texture bytes come from renderer counters. Casters are visible objects marked to cast, including objects outside a shadow frustum. The original storefront shared street batches. Ironwild uses a separate {mesh:,}-byte indexed district mesh with cumulative budgets of {lod[0]:,}, {lod[1]:,} and {lod[2]:,} triangles. The surface atlases are shared.

| Run | Boot ms | Scene bytes | Texture bytes | Casters |
|---|---|---|---|---|
| Original A | 5579 | 157306437 | 137978082 | 433 |
| Ironwild A | 6982 | 165869789 | 137945314 | 431 |
| Original B | 5729 | 157306437 | 137978082 | 433 |
| Ironwild B | 7065 | 165891389 | 137945314 | 431 |
| Original GL | 40674 | 157175877 | 62359832 | 433 |
| Original GL touch | 8425 | 150129072 | 53839284 | 354 |
| Ironwild GL | 19364 | 165867245 | 70744482 | 434 |
| Ironwild GL touch | 7920 | 158820440 | 53839284 | 355 |

## Shadow cost

The second sample disables all shadow-casting lights at the front camera. The difference is the median GPU time with shadows minus the median without them. This estimates the scene-wide cost and cannot isolate the shop's contribution.

| Run | Lights switched off | Calls off | Triangles off | GPU off ms | Difference ms |
|---|---|---|---|---|---|
| Original A | 1 | 189 | 710849 | 2.163 | 0.328 |
| Ironwild A | 1 | 190 | 766331 | 2.425 | 0.328 |
| Original B | 1 | 189 | 710849 | 2.228 | 0.131 |
| Ironwild B | 1 | 190 | 766443 | 2.228 | 0.393 |

## Lighting cost

The third sample hides visible scene lights including the sun. The difference includes shadow rendering, excludes baked vertex illumination and does not isolate the fireplace or the shader's pooled lights. Do not add these figures to shadow cost. GPU timing noise can exceed small differences.

| Run | Lights hidden | Calls off | Triangles off | GPU off ms | Difference ms |
|---|---|---|---|---|---|
| Original A | 3 | 189 | 711089 | 1.638 | 0.852 |
| Ironwild A | 3 | 190 | 766571 | 2.621 | 0.131 |
| Original B | 3 | 189 | 711149 | 1.507 | 0.852 |
| Ironwild B | 3 | 189 | 766503 | 1.638 | 0.983 |

## Reading the results

WebGPU front GPU medians increased by about 0.26 ms in both runs. Desktop WebGL 2 increased from 1.705 to 2.098 ms. Touch emulation was much more variable. The final median was 2.058 ms versus 0.493 ms originally. An earlier revision with almost the same frame triangle count measured 0.551 ms. Treat the final result as a regression risk until it can be repeated on representative phones. No physical device was profiled.
