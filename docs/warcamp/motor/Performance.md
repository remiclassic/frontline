# Motor Pool performance

Chrome on the same Windows PC. Each row is one warmed sample. Frame, CPU submission and GPU columns give median / p95 / p99 in milliseconds. CPU measures the render call. Boot measures the whole game in milliseconds. Mesh and texture memory are renderer totals in MiB. Calls and triangles are whole-frame snapshots.

| Run | View | Frame | Submit | GPU | Calls | Triangles | Mesh | Texture | Lights | Casters | Boot |
|---|---|---|---|---|---:|---:|---:|---:|---:|---:|---:|
| control | Exterior | 6.7/10.5/11.6 | 4.1/5.5/7.4 | 1.245/1.311/1.376 | 432 | 1338025 | 143.76 | 93.76 | 3 | 393 | 9099 |
| control | Exterior | 7.2/11.4/12.9 | 4.4/6.3/8.3 | 1.245/1.376/1.573 | 435 | 1341518 | 144.08 | 93.79 | 3 | 396 | 9099 |
| control | Interior | 6.2/9.6/13.4 | 4.1/5.4/6.1 | 1.507/1.573/1.638 | 437 | 1294594 | 145.38 | 93.79 | 3 | 393 | 9099 |
| control | Interior | 6/8.2/11.7 | 4/5/5.5 | 1.442/1.507/1.573 | 438 | 1294773 | 145.38 | 93.79 | 3 | 393 | 9099 |
| measured | Exterior | 12.1/20.4/24.9 | 8.1/9/14.7 | 1.638/1.966/1.966 | 437 | 1384240 | 149.73 | 93.79 | 3 | 397 | 8152 |
| measured | Exterior | 12.6/19.6/21.5 | 8.5/9.2/10.1 | 1.638/2.294/3.211 | 436 | 1381667 | 149.73 | 93.79 | 3 | 394 | 8152 |
| measured | Interior | 12.3/18.7/20.4 | 8.7/9.8/11.4 | 1.442/1.835/1.966 | 441 | 1334400 | 151.03 | 93.79 | 3 | 391 | 8152 |
| measured | Interior | 12.5/19.7/22.3 | 8.6/9.9/12.7 | 1.507/2.294/2.556 | 465 | 1341709 | 151.32 | 93.82 | 3 | 415 | 8152 |
| old | Exterior | 13.9/21.2/23.5 | 7.5/10/11.5 | 1.114/1.704/1.769 | 437 | 1342022 | 144.09 | 88.46 | 3 | 396 | 11000 |
| old | Exterior | 12.9/18.6/20.4 | 7.4/9.5/10.4 | 1.049/1.311/1.376 | 434 | 1339267 | 144.09 | 88.46 | 3 | 393 | 11000 |
| old | Interior | 12.6/19.1/20.2 | 7.4/10/11.2 | 1.507/1.573/1.573 | 460 | 1296340 | 145.39 | 88.46 | 3 | 411 | 11000 |
| old | Interior | 29.7/52.1/62.9 | 18.2/22.4/29 | 2.687/8.978/12.386 | 460 | 1296202 | 145.39 | 88.46 | 3 | 411 | 11000 |
| final | Exterior | 18.1/26.2/28.1 | 11.4/13.5/16.3 | 1.638/1.704/1.901 | 436 | 1381765 | 149.74 | 88.46 | 3 | 394 | 11641 |
| final | Exterior | 16.7/27.1/31.1 | 10.8/14.6/15.8 | 1.638/1.769/1.966 | 436 | 1382005 | 149.74 | 88.46 | 3 | 394 | 11641 |
| glold | Exterior | 8.5/13.2/14.3 | 4.7/7.8/9.9 | 1.908/5.603/8.5 | 289 | 1341438 | 143.97 | 93.79 | 3 | 396 | 29453 |
| glold | Exterior | 9.7/14.8/18.6 | 5.9/9/11.7 | 2.464/4.162/8.068 | 288 | 1338761 | 143.97 | 93.79 | 3 | 393 | 29453 |
| glold | Interior | 7.8/11/13.6 | 4.6/7.2/9.3 | 2.134/4.316/5.285 | 292 | 1294773 | 145.22 | 93.79 | 3 | 393 | 29453 |
| glold | Interior | 7.8/10.3/12.6 | 4.7/6.5/8.2 | 2.064/3.449/5.344 | 293 | 1291698 | 145.22 | 93.79 | 3 | 390 | 29453 |
| gl | Exterior | 9.1/12.9/15.7 | 5.7/9.4/10.6 | 2.023/3.198/3.714 | 291 | 1384248 | 149.62 | 93.79 | 3 | 397 | 23709 |
| gl | Exterior | 8.7/12/14.5 | 5.8/8.4/10 | 2.048/3.178/5.03 | 290 | 1381507 | 149.62 | 93.79 | 3 | 394 | 23709 |
| gl | Interior | 10.2/15/16.5 | 7.3/10.7/11.2 | 2.588/3.962/6.688 | 293 | 1334368 | 150.88 | 93.79 | 3 | 391 | 23709 |
| gl | Interior | 9.2/13.3/15.2 | 6.2/9.6/10.2 | 2.641/4.446/8.327 | 295 | 1334428 | 150.88 | 93.79 | 3 | 391 | 23709 |
| touchold | Exterior | 5.6/11.3/12.3 | 3.1/5.4/6.1 | 0.393/0.393/0.393 | 143 | 490981 | 137.01 | 69.67 | 3 | 276 | 7348 |
| touchold | Exterior | 5.2/10.1/12 | 2.8/5/6.3 | 0.393/0.393/0.393 | 143 | 490981 | 137.01 | 69.67 | 3 | 299 | 7348 |
| touchold | Interior | 5.2/9.3/14.3 | 2.9/4.9/5.8 | 0.393/0.459/0.459 | 169 | 506746 | 139.37 | 69.73 | 3 | 359 | 7348 |
| touchold | Interior | 5/8.5/12.6 | 2.8/4.8/5.1 | 0.393/0.459/0.459 | 169 | 506746 | 139.37 | 69.73 | 3 | 336 | 7348 |
| touch | Exterior | 4.3/5.9/8.6 | 2.4/3.3/3.5 | 0.59/0.655/0.655 | 144 | 532679 | 142.66 | 69.67 | 3 | 277 | 7569 |
| touch | Exterior | 4.8/7.4/8.8 | 2.5/3.5/5.5 | 0.59/0.655/0.655 | 144 | 532687 | 142.66 | 69.67 | 3 | 300 | 7569 |
| touch | Interior | 4.3/6.2/8.5 | 2.4/3.2/3.9 | 0.655/0.721/0.721 | 170 | 548452 | 145.02 | 69.73 | 3 | 360 | 7569 |
| touch | Interior | 4.2/5.6/11.6 | 2.4/3.2/3.7 | 0.655/0.721/0.721 | 170 | 548452 | 145.02 | 69.73 | 3 | 337 | 7569 |
| live | Exterior | 4.5/6.3/8.3 | 2.5/3.8/5.1 | 0.59/0.655/0.655 | 144 | 532329 | 150.19 | 69.67 | 3 | 302 | 8468 |
| live | Exterior | 4.5/6.6/8.6 | 2.5/3.3/4.5 | 0.59/0.655/0.655 | 144 | 532337 | 150.19 | 69.67 | 3 | 302 | 8468 |
| live | Interior | 4.6/7.4/8.9 | 2.6/3.6/5.4 | 0.524/0.655/0.721 | 170 | 548102 | 152.20 | 69.70 | 3 | 339 | 8468 |
| live | Interior | 4.4/7/10.2 | 2.6/3.6/5.1 | 0.524/0.524/0.524 | 170 | 548102 | 152.20 | 69.70 | 3 | 339 | 8468 |

## Conditions

Use control and measured for the repeated desktop WebGPU comparison. Old and final are the earlier runs. Final also opened a separate WebGL clay renderer before measuring, so its numbers are shown separately. Other areas of the project changed during testing. Compare within pairs. Compare glold with gl for desktop WebGL 2, and touchold with touch for a Chrome mobile viewport and touch emulation. Live uses the current settlement. Desktop used 1152 × 648 medium. Touch used 844 × 390 low. Dynamic resolution was off.

The tool pins a review camera and clear afternoon weather in the running camp. The camera override runs after normal world culling. The garage receives the review distance, while the rest of camp follows the active player. Scene simulation continues. Each measurement discards 20 frames after warm-up and collects at least 80 more. The p99 estimate is especially sensitive to a single slow frame. These local runs share the computer with other tasks.

The original garage was part of wider scenery buffers. The redesigned indexed mesh has 6,097,448 bytes of attributes and indices and uses the existing atlas. Its four levels draw 42,790 / 35,150 / 9,928 / 3,492 triangles. A single structural shadow pass uses the skyline prefix. No new dynamic lights.

## Same-session checks

Columns give median frame interval, submission and GPU time in milliseconds, then draw calls and triangles. The noGarage control hides the new architecture batch, retaining the separate sign, ground, NPCs and truck. The noTruck control hides only the parked truck. NoShadow disables the garage caster. These differences include normal scene variance.

~~~
isolate full [11.8,8.2,2.294,436,1381747]
isolate noShadow [9.2,6.2,2.818,435,1378245]
isolate noGarage [8.2,5.5,2.097,452,1336534]
isolate noTruck [8.6,5.4,2.032,442,1354785]
isolate full [7.8,4.8,2.359,467,1380697]
isolate noTruck [8,5.4,1.769,445,1357724]
isolate noGarage [8.3,5.5,1.769,465,1334541]
isolate noShadow [8.1,5.4,2.359,466,1377331]
isolate full [7.3,5.5,1.835,449,1379654]
~~~
