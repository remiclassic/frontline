# Needle's Atelier · rendering measurements

On the two matched front-view runs, scene geometry rose by roughly 6.4 MiB. High-detail rendering submitted about 84,000–87,000 extra triangles across passes. Median GPU time rose by 0.26–0.39 ms. Timing varied with system load. These measurements do not establish a speedup or guarantee a target frame rate.

## Test conditions

Local Chrome on the same Windows workstation, Vite development server, dynamic resolution off, clear weather. WebGPU at 1920 × 1080 high, WebGL 2 at 1152 × 648 medium and touch emulation at 844 × 390 low. The same fixed camera and time are used for each pair with the neighboring district visible. Real residents and effects vary between runs. The capture harness uses the legacyFir option in both versions. The normal game settings remain unchanged.

Each view warms up for at least 75 frames, records at least 170 more, then drops the first 20. Groups are p50 / p90 / p95 / p99 in ms. CPU measures renderer submission. GPU uses the game's reported GPU timing. Frame interval is time between render starts including other game work. Boot is the whole game boot counter in ms. Calls and triangles are renderer snapshots. Geometry is unique scene attribute and index array bytes, and texture memory is the renderer's scene texture counter. These are scene-wide estimates.

| Camera | Boot | Calls | Triangles | CPU ms | GPU ms | Frame interval ms | Geometry B | Textures B |
|---|---:|---:|---:|---|---|---|---:|---:|
| Original A | 5675 | 479 | 1206551 | 4.2/4.8/5.3/6.5 | 2.228/2.49/2.49/2.556 | 7.4/10.1/11.2/15.1 | 142797893 | 137978082 |
| Ironwild A | 7119 | 478 | 1290074 | 4.5/5.5/6/9.2 | 2.621/2.753/2.818/3.146 | 7.9/11.1/12.5/13.9 | 149492089 | 137945314 |
| Original B | 6262 | 479 | 1206611 | 4.7/5.9/6.9/10.1 | 2.359/2.556/2.687/2.753 | 8.3/11.9/13.4/15.2 | 142819493 | 137978082 |
| Ironwild B | 5833 | 481 | 1293275 | 4.3/5/5.6/6.9 | 2.621/2.818/3.015/3.277 | 7.6/10.4/11.7/12.6 | 149620105 | 137978082 |
| Original angle | – | 550 | 1357920 | 18.9/19.9/20.3/23.2 | 2.687/4.194/5.308/5.767 | 30.3/46.6/47.2/49.1 | 142894773 | 129593432 |
| Ironwild angle | – | 541 | 1445330 | 4.9/6.6/7.5/9.1 | 2.49/2.753/2.884/3.08 | 7.6/11.1/12.5/15.8 | 149436301 | 137945314 |
| Original inside | – | 469 | 1248037 | 4.6/17.6/18.2/19.1 | 2.425/44.302/45.351/56.164 | 7.2/91.9/111.6/136.7 | 142903353 | 129593432 |
| Ironwild inside | – | 495 | 1344542 | 4.4/5.9/6.6/8.8 | 2.753/2.884/3.015/3.211 | 6.9/10.2/12/14.6 | 149600221 | 137978082 |
| Original sewing | – | 505 | 1323402 | 3.9/4.2/4.4/4.6 | 3.539/3.736/3.867/3.932 | 5.8/6.7/7.1/12.3 | 142889229 | 129593432 |
| Ironwild sewing | – | 492 | 1411817 | 4.1/4.8/5/5.8 | 3.736/4.063/4.456/4.588 | 6.2/7.2/8.3/13.6 | 149585545 | 138010850 |
| Original WebGL 2 | 18070 | 285 | 1054401 | 3.6/4.1/4.4/5.2 | 1.485/1.893/2.802/3.193 | 6.3/7.1/7.8/11.3 | 142688933 | 70744482 |
| Ironwild WebGL 2 | 17737 | 287 | 1141185 | 4.3/5.2/5.7/8.6 | 1.713/2.899/3.87/8.579 | 7.4/8.8/9.9/12.3 | 149467945 | 70744482 |
| Original Touch | 8199 | 121 | 507384 | 2.1/2.4/2.4/2.6 | 0.535/0.611/0.696/1.418 | 4.4/5/5.3/5.7 | 135620528 | 53839284 |
| Ironwild Touch | 7781 | 122 | 550402 | 2.5/3.6/4.2/4.9 | 0.507/0.562/0.608/2.756 | 5.3/6.9/7.8/9.1 | 142421140 | 53839284 |

## Shadow cost estimate

For the same front view, the harness temporarily disables the scene light's shadow casting, discards 45 frames and samples at least 80 more before restoring it. These differences include the entire camp and timing noise. They measure the shadow workload indirectly. A subtraction cannot isolate one mesh or provide an exact GPU pass duration.

| Run | Calls with / without | Triangles with / without | Median GPU with / without (ms) | Difference (ms) |
|---|---|---|---|---:|
| Original A | 479 / 176 | 1206551 / 716311 | 2.228 / 2.163 | 0.065 |
| Ironwild A | 478 / 189 | 1290074 / 760335 | 2.621 / 2.294 | 0.327 |
| Original B | 479 / 188 | 1206611 / 717317 | 2.359 / 1.966 | 0.393 |
| Ironwild B | 481 / 177 | 1293275 / 759337 | 2.621 / 2.294 | 0.327 |

## Mesh budget and caveats

The new building has one indexed district mesh with cumulative levels of 9,466, 45,382 and 57,134 triangles and 8,379,476 bytes of geometry. The original was embedded in street batches. The functional bench is still a separate interactive object in both versions. The Tailor uses existing Ironwild atlas assets and cached geometry profiles. No extra atlas or per-frame cloth simulation was added.

Original A and B are repeat runs of the original builder. Ironwild A includes capture instrumentation. Ironwild B omits it. The extra angle, inside and sewing samples were taken in the full comparison runs. Background workload was especially high in parts of these runs, so frame stability figures for those views are descriptive. WebGL 2 samples are single compatibility runs. A physical phone or tablet was not tested.
