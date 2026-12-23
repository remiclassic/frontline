# Quartermaster rendering measurements

Chrome on the same desktop, Vite development server, real Warcamp scene. A includes the review captures, B repeats the street camera without geometry capture. WebGPU high uses 1920 x 1080. WebGL 2 medium uses 1152 x 648 and low uses 844 x 390 with touch emulation. No physical phone or tablet was tested.

Each view warms for at least 75 draws. The recorder takes at least 170 samples and discards the first 20. Times in ms are p50 / p90 / p95 / p99. Interval measures time between render starts, CPU covers the render call only, GPU uses renderer timing. Counts are full scene snapshots including shadow passes. Crowd movement and machine load vary. Development startup includes compilation and cache effects. The first original run had much heavier CPU load, so use the repeats to judge variability.

## Frame samples

| Run | View | Calls | Triangles | Interval | CPU | GPU |
|---|---|---|---|---|---|---|
| Original A | front | 559 | 1135060 | 35.6/50.9/56.7/66.6 | 20.1/22.7/24.1/28.5 | 2.753/3.67/4.063/5.243 |
| Original A | angle | 581 | 1140703 | 31.1/48.3/54/73.9 | 20.5/22.6/23.6/28.8 | 2.294/3.08/3.801/3.932 |
| Original A | inside | 546 | 1212324 | 29.2/46.2/47.9/61.4 | 19.1/20.7/21.6/25.3 | 2.49/3.342/3.736/3.932 |
| Original A | right | 499 | 1127022 | 7.8/44.1/47/54.3 | 4.6/19.2/19.7/20.5 | 5.833/7.143/7.209/7.209 |
| Original A | left | 489 | 1126671 | 28.8/46/47.4/59.9 | 18.7/19.9/20.4/21.3 | 2.621/3.604/3.736/3.801 |
| Ironwild A | front | 512 | 1228818 | 8.1/10.1/13.8/16 | 4.6/5.2/5.5/7 | 3.015/3.867/3.932/4.26 |
| Ironwild A | angle | 535 | 1234437 | 7.3/11.6/13.4/19.4 | 4.9/6.8/8.7/10.4 | 2.097/2.228/2.294/2.49 |
| Ironwild A | inside | 509 | 1301982 | 7.1/8.4/11.9/13.4 | 4.7/5.3/5.5/5.9 | 2.949/3.146/3.146/3.211 |
| Ironwild A | right | 520 | 1223014 | 6.6/8.5/11.6/12.8 | 4.5/5.4/5.8/7.2 | 3.015/3.277/3.342/3.67 |
| Ironwild A | left | 516 | 1228917 | 7.7/10.9/13.5/14.4 | 4.9/6.4/7/9.4 | 3.146/3.539/3.736/3.867 |
| Original B | front | 510 | 1132054 | 8.5/12.3/15.4/18.5 | 4.8/6.1/6.9/8.2 | 2.818/3.342/4.063/4.325 |
| Ironwild B | front | 512 | 1228886 | 7.9/12.3/13.2/16.2 | 4.5/6.6/7/9.1 | 2.556/2.687/2.753/2.949 |
| Original GL | front | 307 | 996267 | 6.7/7.8/8.8/11 | 3.9/4.6/5/6.3 | 1.619/2.143/2.825/6.161 |
| Original GL touch | front | 145 | 368806 | 5.1/6.4/7.2/9.2 | 2.4/3.1/4.3/4.8 | 0.487/0.563/0.571/0.612 |
| Ironwild GL | front | 312 | 1096404 | 7.2/8.4/9.2/11.7 | 4.2/5.2/5.5/7.9 | 2.148/2.783/3.919/7.8 |
| Ironwild GL touch | front | 146 | 416878 | 5.3/6.5/6.9/7.7 | 2.5/3.1/3.7/4.1 | 0.508/0.605/0.845/5.792 |

## Loading and memory

Scene bytes count unique geometry buffers. Texture bytes come from renderer counters. Casters are visible objects marked to cast, including objects outside a shadow frustum. The original storefront shared street batches. Ironwild uses a separate 9,064,496-byte indexed district mesh with cumulative budgets of 9,804, 48,573 and 61,465 triangles. The surface atlases are shared.

| Run | Boot ms | Scene bytes | Texture bytes | Casters |
|---|---|---|---|---|
| Original A | 12237 | 149855497 | 138010850 | 470 |
| Ironwild A | 6007 | 157160001 | 137978082 | 437 |
| Original B | 6110 | 149620105 | 137978082 | 436 |
| Ironwild B | 5908 | 157160001 | 137978082 | 437 |
| Original GL | 18434 | 149366041 | 70711714 | 433 |
| Original GL touch | 8250 | 142421140 | 53839284 | 357 |
| Ironwild GL | 17826 | 157029441 | 70744482 | 437 |
| Ironwild GL touch | 7946 | 149961036 | 53839284 | 358 |

## Shadow cost

The second sample disables all shadow-casting lights at the front camera. The difference is the median GPU time with shadows minus the median without them. This estimates the scene-wide cost and cannot isolate the shop's contribution.

| Run | Lights switched off | Calls off | Triangles off | GPU off ms | Difference ms |
|---|---|---|---|---|---|
| Original A | 1 | 242 | 600376 | 2.49 | 0.262 |
| Ironwild A | 1 | 207 | 646060 | 2.228 | 0.786 |
| Original B | 1 | 219 | 598958 | 2.163 | 0.655 |
| Ironwild B | 1 | 207 | 646180 | 2.163 | 0.393 |
