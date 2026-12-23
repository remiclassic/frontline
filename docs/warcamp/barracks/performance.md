# Barracks performance

Chrome, local Vite development build, fixed street-facing inspection camera. Dynamic resolution off. High quality WebGPU at 1920 × 1080. Clear afternoon. The two benchmark pairs reverse the order to reduce warm-cache bias. Only the Barracks builder and storefront are swapped. The recorded base scene includes other buildings, agents, UI and shadows. Variations in visible actors and shared machine load affect the measurements.

Each process boots a new page. Camera warm-up lasts at least 75 frames. A second sample records at least 170 frames and discards the first 20. The groups of four numbers are p50 / p90 / p95 / p99 in milliseconds. CPU is time inside the renderer submission call. GPU is the engine timing sample. Frame interval includes work between render calls. Boot is the game boot counter in milliseconds, including unrelated assets. Counts are end-of-run snapshots. Geometry counts attribute and index array bytes across unique scene geometries. Texture bytes come from renderer statistics. Neither number represents total device memory.

| Run | Boot | Calls | Triangles | CPU | GPU | Frame interval | Geometry B | Texture B |
|---|---:|---:|---:|---|---|---|---:|---:|
| Original A | 33288 | 482 | 1229241 | 10.2/36.3/96.8/101.7 | 2.294/3.211/4.194/6.029 | 17.9/105.7/119.4/129.7 | 136000229 | 121208782 |
| Ironwild A | 29059 | 468 | 1324093 | 9.6/12.9/15.9/19.6 | 4.719/5.112/5.571/6.291 | 15.9/26.2/29.2/38.5 | 142915221 | 121208782 |
| Ironwild B | 8117 | 471 | 1326948 | 5.4/6.4/6.7/7.6 | 3.211/3.604/3.67/3.67 | 8.9/13.5/14.9/15.9 | 142987425 | 129593432 |
| Original B | 8044 | 469 | 1230864 | 5/5.8/5.9/6.7 | 2.294/2.359/2.425/2.49 | 8.3/12.8/14.7/16.8 | 135686453 | 137978082 |

## Compatibility samples

Chrome WebGL 2 medium at 1152 × 648 and an emulated touch viewport on low at 844 × 390. GPU timings unavailable when the backend reports null. This is a desktop compatibility check. Mobile thermals, touch ergonomics and device-specific GPU drivers remain unverified.

| View | Boot | Calls | Triangles | CPU | GPU | Frame interval | Geometry B | Texture B |
|---|---:|---:|---:|---|---|---|---:|---:|
| Medium | 22905 | 277 | 1168794 | 9/19.6/102.9/113.4 | 3.305/14.731/16.131/18.177 | 15.7/39.3/112/138.4 | 142784661 | 70744482 |
| Touch | 38495 | 121 | 501842 | 4.8/11.2/32.6/47.9 | 0.831/8.052/8.662/9.368 | 9.4/26.8/55.5/97 | 136178280 | 37069984 |

## Interpretation

The two pairs added 94,852 and 96,084 submitted triangles and 6.59 and 6.96 MiB of scene geometry. Median GPU time increased by 2.425 and 0.917 ms. The less variable second pair recorded a 0.6 ms increase in median frame interval and a 0.2 ms increase at p95. Texture counters matched in pair A and differed by about 8 MiB in pair B. They include unrelated scene resources. No new texture atlas was introduced.

The indexed building contains 7,608 / 42,276 / 55,448 triangles across its three cumulative detail levels. Its index and attribute arrays occupy 8,166,844 bytes. One shadow-casting district mesh shares the existing Armory material and two texture atlases. Original geometry was embedded in street batches, so the useful before/after memory comparison is the scene delta. Shadow passes can submit the same geometry again. Animated cloth uses the existing vertex displacement path. There is no per-frame mesh rebuild.

The performance cost is clearest in triangles and geometry memory. Treat timings as samples on a shared workstation. Earlier development captures during competing workloads reached a 199.7 ms p95 frame interval on the redesign and 96.4 ms on the original. Those captures had different background load and do not establish a causal difference. No frame rate guarantee follows from these numbers.

## Repeat

Run each command from the project root after the previous process exits. Save the console output to preserve the renderer counters.

~~~sh
node tools/barracks.mjs oldA --original --hd --bench --skip-kit
node tools/barracks.mjs updateA --hd --bench --skip-kit
node tools/barracks.mjs updateB --hd --bench --skip-kit
node tools/barracks.mjs oldB --original --hd --bench --skip-kit
node tools/barracks.mjs glB --webgl --pair --bench --skip-kit
~~~
