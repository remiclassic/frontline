# Copper Acorn V3 timing notes

Local Windows Chrome with desktop graphics. GPU uses WebGPU high at 1920 x 1080. GL uses WebGL2 medium at 1152 x 648. Touch uses WebGL2 low in an emulated 844 x 390 viewport. No physical phone or thermal data. Hold mobile approval.

Main indexed tavern mesh, excluding the separate instanced bottles and lettering. Draw counts use index count divided by three.

LOD | V2 | V3
--- | --- | ---
Touch street | 36,780 | 31,844
Middle | 64,674 | 65,356
Close | 83,230 | 82,536
Mesh bytes | 12,543,540 | 12,383,632

The touch capture selected 95,532 indices, down 13.4%. The middle tier adds 682 triangles for the wider portico, plaza and fully wrapped crest. At medium GL the frame median increased from 28.1 to 29.4 ms while p95 fell from 70.9 to 66.9 ms. These short runs include other work on the host. They cannot isolate a change this small or establish a speedup.

## Full scene

Times in milliseconds show p50 / p90 / p95 / p99 after omitting the first 20 samples from at least 170 frames. Intervals include browser scheduling. CPU is submission time. GPU is the renderer timer. The same cameras were used across versions.

Run | View | Calls | Triangles | Interval | CPU | GPU
--- | --- | --- | --- | --- | --- | ---
V2 GPU | front | 493 | 1440909 | 11.9/16/17.5/22 | 7.6/9.6/10/10.7 | 3.211/3.539/3.867/3.932
V2 GPU | angle | 551 | 1385027 | 30.8/49/52.7/65.8 | 20.3/21.9/22.5/24.3 | 6.619/7.799/11.928/12.255
V2 GPU | inside | 536 | 1393988 | 31.5/51.2/52.1/68.4 | 20.2/22.2/23.2/25.7 | 4.915/12.648/17.76/30.474
V2 GPU | bar | 503 | 1378786 | 27.3/45.5/47.5/62.1 | 18.6/20.1/20.5/22.1 | 6.423/8.258/10.355/15.991
V2 GPU | right | 527 | 1361528 | 28.6/46/47.2/49.8 | 18.5/20.5/21.3/22.5 | 4.194/7.34/7.537/10.945
V2 GPU | left | 476 | 1367521 | 9.3/31.5/43/46.1 | 6/18.8/19.3/21.7 | 6.423/7.537/7.733/7.864
V3 GPU | front | 493 | 1438029 | 8.5/12.7/14.1/17.5 | 5.1/6.9/7.3/8.4 | 2.621/2.884/2.949/3.277
V3 GPU | angle | 527 | 1383890 | 6.6/8.1/11.7/13.7 | 4.5/5.2/5.7/6.2 | 2.556/2.687/2.753/2.753
V3 GPU | inside | 511 | 1385272 | 6.6/7.9/10.7/12.8 | 4.4/5.2/5.5/5.8 | 2.949/3.08/3.211/4.194
V3 GPU | bar | 473 | 1366964 | 6.5/10/11.3/13.9 | 4.4/5.4/6.6/9 | 2.884/3.08/3.146/3.211
V3 GPU | right | 472 | 1355468 | 6.2/7.9/10.2/12.5 | 4.2/4.9/5.4/6.8 | 3.015/3.342/3.408/3.539
V3 GPU | left | 458 | 1359262 | 6/6.8/9.9/12.5 | 4.1/4.7/5/6.3 | 3.211/3.67/3.736/3.932
V2 GL | front | 316 | 1262994 | 28.1/65.6/70.9/88.5 | 18/19.8/20.6/25 | 23.489/30.224/34.213/67.672
V2 GL touch | front | 146 | 444577 | 4.5/5.6/6.3/8.2 | 2.5/3.2/3.9/4.6 | 0.535/0.636/1.435/1.707
V3 GL | front | 326 | 1274375 | 29.4/61.3/66.9/80.5 | 18.4/20.1/20.4/28.7 | 23.722/30.65/37.185/66.365
V3 GL touch | front | 146 | 439641 | 4.1/4.8/4.9/5.2 | 2.1/2.4/2.5/2.6 | 1.052/1.227/1.263/2.802

Run | Boot ms | Geometry bytes | Texture metric | Casters
--- | --- | --- | --- | ---
V2 GPU | 8954 | 168685065 | 121208782 | 434
V3 GPU | 7027 | 168525157 | 137978082 | 434
V2 GL | 23052 | 168128937 | 70744482 | 468
V2 GL touch | 30605 | 161486100 | 53839284 | 355
V3 GL | 19197 | 168378625 | 70810018 | 477
V3 GL touch | 30147 | 161311936 | 53839284 | 332

Shadow disabled for a diagnostic sample at the front camera. Single-run differences are noisy.

Run | Pass metric | Calls | Triangles | GPU ms | Delta ms
--- | --- | --- | --- | --- | ---
V2 GPU | 1 | 188 | 787477 | 2.294 | 0.918
V3 GPU | 1 | 191 | 785759 | 2.359 | 0.262
