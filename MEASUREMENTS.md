# Local Valley training runs

Intel UHD Graphics (ANGLE D3D11, WebGPU gen-12lp), headless Chromium 1223. Low preset, 1280×720 buffer, render scale 1, automatic quality and dynamic resolution disabled. Each run uses a fresh browser context within one browser process. No profile, account, microphone or network service. Order varies, so OS and shader caches and other desktop work can affect results. The first WebGL run paid Vite compilation costs. These are development builds.

- native uses the procedural path, old uses the frozen 2048 R07 candidate, new uses the warm-up build, final uses the expanded candidate. Ready is navigation to playing with a player rig, attach is first observed visible R07 (or native ready). Timings in seconds for ready and attach, milliseconds for prewarm and frame statistics. Spawn three same-team Engineers beside the local player on attach. Frames measured from next animation callback, including normal game updates and stalls. N is frame count. Rigs counts peak near R07 groups attached, regardless of camera culling.
- Renderer and texture sizes are Three estimates in MiB. Heap is Chromium used JS heap in MiB without forced GC. Neither is process RSS or hardware VRAM. Samples every five seconds. Stalls count frame intervals exceeding 100 and 500 ms. Raw waitGL arrays contain startup and runtime WebGL calls over 100ms. Soaks respawn the three AI teammates every 15 seconds.

| Run | Backend | Ready | Attach | Warm | N | FPS | p50 | p95 | p99 | Worst | >100 | >500 | Peak renderer | End renderer | Textures | Heap | Rigs |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| native-gl-12-a | WebGL 2 | 6.81 | 6.87 | 1013 | 358 | 29.8 | 32.5 | 49.9 | 58.9 | 73.7 | 0 | 0 | 227.2 | 227.2 | 94.7 | 323.3 | 0 |
| native-gl-12-b | WebGL 2 | 20.77 | 20.78 | 8973 | 370 | 30.8 | 28.1 | 61 | 72 | 313.2 | 1 | 0 | 227.2 | 227.2 | 94.7 | 360.7 | 0 |
| native-gpu-12-a | WebGPU | 6.95 | 6.95 | 793 | 858 | 71.5 | 9.2 | 35.7 | 47.4 | 62.5 | 0 | 0 | 227.1 | 227.1 | 94.6 | 361.6 | 0 |
| native-gpu-12-b | WebGPU | 7.5 | 7.5 | 822 | 831 | 69.2 | 9.1 | 37.8 | 51 | 245.2 | 1 | 0 | 227.1 | 227.1 | 94.6 | 350.0 | 0 |
| new-gl-12-a | WebGL 2 | 19.02 | 19.03 | 1670 | 346 | 28.8 | 33.2 | 51 | 62.4 | 177.5 | 1 | 0 | 249.0 | 249.0 | 115.3 | 355.1 | 4 |
| new-gl-12-b | WebGL 2 | 13.95 | 13.96 | 2354 | 352 | 29.3 | 29.8 | 63.4 | 76.1 | 125.5 | 2 | 0 | 249.0 | 249.0 | 115.3 | 341.2 | 4 |
| new-gpu-12-a | WebGPU | 7.66 | 7.74 | 1544 | 791 | 65.9 | 9.4 | 38.5 | 58.8 | 178.1 | 1 | 0 | 249.0 | 249.0 | 115.3 | 363.0 | 4 |
| new-gpu-12-b | WebGPU | 7.88 | 7.96 | 1582 | 797 | 66.3 | 9.2 | 38.7 | 57.7 | 252.3 | 1 | 0 | 249.0 | 249.0 | 115.3 | 388.4 | 4 |
| old-gl-12-a | WebGL 2 | 6.54 | 7.22 | 1010 | 341 | 28.4 | 32.8 | 52.3 | 67.2 | 458.2 | 2 | 0 | 316.8 | 316.8 | 183.3 | 345.2 | 4 |
| old-gl-12-b | WebGL 2 | 7.54 | 8.2 | 1280 | 362 | 30.1 | 31.1 | 50.2 | 61 | 94.4 | 0 | 0 | 316.8 | 316.8 | 183.3 | 607.6 | 4 |
| old-gpu-12-a | WebGPU | 7.68 | 9.87 | 828 | 706 | 58.8 | 10.4 | 44.9 | 63.3 | 491.4 | 2 | 0 | 316.7 | 316.7 | 183.2 | 412.5 | 4 |
| old-gpu-12-b | WebGPU | 8.63 | 10.76 | 813 | 644 | 53.6 | 12.6 | 48.6 | 71.1 | 477.1 | 2 | 0 | 316.7 | 316.7 | 183.2 | 394.0 | 4 |
| final-gl-120-soak | WebGL 2 | 14.72 | 14.72 | 1374 | 5307 | 44.0 | 22.1 | 28.9 | 35.6 | 176.4 | 1 | 0 | 249.0 | 249.0 | 115.3 | 328.4 | 4 |
| final-gpu-120-repeat | WebGPU | 9.11 | 9.12 | 1486 | 7894 | 65.3 | 10.8 | 40 | 58.8 | 103.1 | 1 | 0 | 249.0 | 249.0 | 115.3 | 329.9 | 4 |
| final-gpu-120-soak (incomplete) | WebGPU | 7.43 | 7.43 | 1369 | 6449 | 80.4 | 8.5 | 31.4 | 42.4 | 89 | 0 | 0 | 249.0 | 249.0 | 115.3 | 417.4 | 4 |

## final-gl-120-soak

| Seconds | Renderer MiB | Heap MiB | Rigs |
|---|---|---|---|
| 0.0 | 248.9 | 592.3 | 1 |
| 5.0 | 249.0 | 609.9 | 4 |
| 10.0 | 249.0 | 612.4 | 4 |
| 15.1 | 249.0 | 615.7 | 4 |
| 20.1 | 249.0 | 631.0 | 4 |
| 25.1 | 249.0 | 638.3 | 4 |
| 30.1 | 249.0 | 357.7 | 4 |
| 35.1 | 249.0 | 349.5 | 4 |
| 40.2 | 249.0 | 354.9 | 4 |
| 45.2 | 249.0 | 336.6 | 4 |
| 50.2 | 249.0 | 335.4 | 4 |
| 55.2 | 249.0 | 360.0 | 4 |
| 60.3 | 249.0 | 353.1 | 4 |
| 65.3 | 249.0 | 358.6 | 4 |
| 70.3 | 249.0 | 331.8 | 4 |
| 75.4 | 249.0 | 355.6 | 4 |
| 80.4 | 249.0 | 326.9 | 4 |
| 85.4 | 249.0 | 348.3 | 4 |
| 90.5 | 249.0 | 344.5 | 4 |
| 95.5 | 249.0 | 342.0 | 4 |
| 100.5 | 249.0 | 340.5 | 4 |
| 105.6 | 249.0 | 337.6 | 4 |
| 110.6 | 249.0 | 336.9 | 4 |
| 115.7 | 249.0 | 357.0 | 4 |
| 120.7 | 249.0 | 328.4 | 4 |

## final-gpu-120-repeat

| Seconds | Renderer MiB | Heap MiB | Rigs |
|---|---|---|---|
| 0.0 | 248.9 | 588.4 | 1 |
| 5.0 | 249.0 | 350.0 | 4 |
| 10.0 | 249.0 | 345.0 | 4 |
| 15.1 | 249.0 | 343.5 | 4 |
| 20.1 | 249.0 | 357.1 | 4 |
| 25.1 | 249.0 | 368.5 | 4 |
| 30.1 | 249.0 | 354.3 | 4 |
| 35.2 | 249.0 | 361.9 | 4 |
| 40.2 | 249.0 | 367.5 | 4 |
| 45.2 | 249.0 | 369.2 | 4 |
| 50.3 | 249.0 | 380.9 | 4 |
| 55.3 | 249.0 | 383.1 | 4 |
| 60.3 | 249.0 | 387.2 | 4 |
| 65.4 | 249.0 | 389.1 | 4 |
| 70.4 | 249.0 | 390.1 | 4 |
| 75.5 | 249.0 | 390.9 | 4 |
| 80.5 | 249.0 | 408.7 | 4 |
| 85.6 | 249.0 | 391.7 | 4 |
| 90.7 | 249.0 | 402.2 | 4 |
| 95.7 | 249.0 | 413.2 | 4 |
| 100.8 | 249.0 | 398.0 | 4 |
| 105.9 | 249.0 | 331.7 | 4 |
| 111.0 | 249.0 | 335.3 | 4 |
| 116.1 | 249.0 | 336.6 | 4 |
| 121.2 | 249.0 | 329.9 | 4 |

## final-gpu-120-soak

| Seconds | Renderer MiB | Heap MiB | Rigs |
|---|---|---|---|
| 0.0 | 248.9 | 333.6 | 1 |
| 5.1 | 249.0 | 348.6 | 4 |
| 10.1 | 249.0 | 348.1 | 4 |
| 15.1 | 249.0 | 358.0 | 4 |
| 20.1 | 249.0 | 356.6 | 4 |
| 25.2 | 249.0 | 376.6 | 4 |
| 30.2 | 249.0 | 367.9 | 4 |
| 35.2 | 249.0 | 379.2 | 4 |
| 40.2 | 249.0 | 387.1 | 4 |
| 45.3 | 249.0 | 391.9 | 4 |
| 50.3 | 249.0 | 394.1 | 4 |
| 55.3 | 249.0 | 395.4 | 4 |
| 60.4 | 249.0 | 395.3 | 4 |
| 65.4 | 249.0 | 396.5 | 4 |
| 70.4 | 249.0 | 396.1 | 4 |
| 75.5 | 249.0 | 394.7 | 4 |
| 80.5 | 249.0 | 417.4 | 4 |
