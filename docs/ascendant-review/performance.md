# Live match checks and frame costs

[Visual review](index.html) · [Scene assessments](report.md) · [Touch event log](play-checks.json)

## What changed

- Both districts cleared a 16.7 ms target at the 95th percentile on this PC. The longer stalls below preclude a claim of consistent 60 FPS. The test target is a frame-time reference for this review.
- **Green Valley** is the heavier of the two. High p95 went from 5.6 to 9.7 ms and then 8.8 ms on repeat. Low went from 5.4 to 9.1 and 7.6 ms. The unchanged High street camera issued 230 draws both times. It submitted about 61,000 more triangles during the new pass. The live battle also had more calls, including more shadow work. Actor and vehicle states differed between runs.
- **Capital** retained much of its original frame time despite the new palace. High p95 rose from 4.8 to 5.1 ms in both new runs. Low p95 stayed at 4.4 ms. Texture allocation was unchanged in each matched pair.
- The longest **WebGPU** interval was 958.6 ms in the first updated Capital test, dropping to 23.8 ms on repeat. Green Valley also had large gaps on the baseline and in both updated runs. In the Capital run with the largest stall the longest measured CPU frame was 26.1 ms and the largest GPU sample was 1.05 ms. The measurements do not isolate the cause of the gap between animation callbacks. This needs follow-up before shipping.
- Frozen-frame checks below separate shadow refresh and vegetation submission. In the first updated Valley High redraw, reusing the shadow map removed 240 calls and 438,047 triangles. Hiding vegetation in a separate redraw removed 106 calls and 317,930 triangles. The repeated High run also shows substantial shadow cost. The next optimization to investigate is the number of moving shadow casters and how their updates are scheduled during building damage. No scenery was removed to make these measurements look better.

## Method

Chrome 159 on Windows with an Intel Core i9-14900HX and GeForce RTX 4070 Laptop GPU. The benchmark in `tools/realm-profile.mjs` runs the live 20 versus 20 scenario at 1280 × 720, 120 warm-up and 420 measured frames. It uses the same camera within each map, 40 soldiers, vehicles and six scripted structural failures, with combat active and seven simulated seconds per run. See the JSON for simulation time, action counts, source hashes and timing samples. The simulation advances independently of display refresh. The repeat run records run-to-run variance. No physical phone timings were taken.

All time columns are milliseconds. FPS includes callback stalls. CPU and GPU are mean measured time and mean available timer sample. The last three columns are peak measured times, not estimates for the missing callbacks.

| Scenario | FPS | Median | p95 | p99 | CPU | GPU | Longest interval | Peak CPU | Peak GPU |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Valley High · before](before-valley-webgpu.json) | 150.1 | 4.2 | 5.6 | 7.6 | 3.99 | 0.89 | 698.3 | 21.6 | 1.25 |
| [Valley High · after](after-valley-webgpu.json) | 117.7 | 6.8 | 9.7 | 13.7 | 6.7 | 1.06 | 443.1 | 31.5 | 1.44 |
| [Valley High · repeat](repeat-valley-webgpu.json) | 155.2 | 5.5 | 8.8 | 10.2 | 5.45 | 0.93 | 270.1 | 19.5 | 1.31 |
| [Valley Low · before](before-valley-webgl.json) | 234.4 | 4.2 | 5.4 | 7.3 | 3.65 | 0.94 | 8.9 | 8.7 | 3.04 |
| [Valley Low · after](after-valley-webgl.json) | 142.5 | 7.3 | 9.1 | 10.2 | 6.66 | 1.17 | 12.8 | 12.4 | 5.99 |
| [Valley Low · repeat](repeat-valley-webgl.json) | 200.1 | 4.7 | 7.6 | 9.1 | 4.68 | 0.78 | 10 | 9.6 | 2.17 |
| [Capital High · before](before-capital-webgpu.json) | 239.5 | 4.2 | 4.8 | 5.9 | 3.48 | 0.64 | 6.4 | 6.2 | 0.85 |
| [Capital High · after](after-capital-webgpu.json) | 152.8 | 4.2 | 5.1 | 6.4 | 3.7 | 0.75 | 958.6 | 26.1 | 1.05 |
| [Capital High · repeat](repeat-capital-webgpu.json) | 237.3 | 4.1 | 5.1 | 6 | 3.52 | 0.71 | 23.8 | 23.5 | 0.92 |
| [Capital Low · before](before-capital-webgl.json) | 239.4 | 4.2 | 4.4 | 4.7 | 2.28 | 0.61 | 10.4 | 10.2 | 3.52 |
| [Capital Low · after](after-capital-webgl.json) | 240 | 4.2 | 4.4 | 4.6 | 2.78 | 0.82 | 6.7 | 6.5 | 3.27 |
| [Capital Low · repeat](repeat-capital-webgl.json) | 239.5 | 4.2 | 4.4 | 5.2 | 2.67 | 0.67 | 12 | 11.7 | 3.31 |

## Scene and loading costs

Draws and submitted triangles are frame means, including shadow passes. Memory values are renderer estimates in MiB, not full device allocations. Boot includes the local development server and shader setup.

| Scenario | Draws | Triangles | Textures MiB | Attributes MiB | Boot ms | Map build ms | Shader warm-up ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Valley High · before](before-valley-webgpu.json) | 427 | 955040 | 65.85 | 97.02 | 6033 | 802 | 186 |
| [Valley High · after](after-valley-webgpu.json) | 527.51 | 1031350 | 65.87 | 104.37 | 7898 | 987 | 301 |
| [Valley High · repeat](repeat-valley-webgpu.json) | 525.62 | 1025713 | 65.85 | 103.47 | 9404 | 970 | 777 |
| [Valley Low · before](before-valley-webgl.json) | 168.22 | 613137 | 16.88 | 97.54 | 6483 | 775 | 2949 |
| [Valley Low · after](after-valley-webgl.json) | 168.89 | 638715 | 16.88 | 103.81 | 7031 | 785 | 3013 |
| [Valley Low · repeat](repeat-valley-webgl.json) | 168.7 | 644543 | 16.88 | 103.82 | 7245 | 902 | 2830 |
| [Capital High · before](before-capital-webgpu.json) | 186.35 | 432093 | 65.85 | 91.90 | 7404 | 785 | 176 |
| [Capital High · after](after-capital-webgpu.json) | 197.7 | 488556 | 65.85 | 96.61 | 9601 | 818 | 198 |
| [Capital High · repeat](repeat-capital-webgpu.json) | 164 | 480140 | 65.85 | 96.43 | 8608 | 888 | 214 |
| [Capital Low · before](before-capital-webgl.json) | 80.34 | 250257 | 16.88 | 91.59 | 5984 | 727 | 2272 |
| [Capital Low · after](after-capital-webgl.json) | 82.63 | 282055 | 16.88 | 96.64 | 7033 | 766 | 2593 |
| [Capital Low · repeat](repeat-capital-webgl.json) | 81.49 | 280110 | 16.88 | 96.64 | 18148 | 2068 | 2558 |

## Diagnostic redraws

The same pose is redrawn synchronously with a full shadow refresh, cached shadows, and separately without vegetation. Timings include synchronization. Differences of a few tenths of a millisecond are noisy. Low does not run the High shadow refresh.

| Scenario | Full ms | Cached ms | No plants ms | Shadow calls | Shadow triangles | Plant calls | Plant triangles |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Valley High · before](before-valley-webgpu.json) | 5.9 | 5 | 5.7 | 192 | 382634 | 106 | 317968 |
| [Valley High · after](after-valley-webgpu.json) | 9.4 | 8.5 | 7.8 | 240 | 438047 | 106 | 317930 |
| [Valley High · repeat](repeat-valley-webgpu.json) | 8.3 | 6.2 | 8.1 | 270 | 442941 | 106 | 317930 |
| [Valley Low · before](before-valley-webgl.json) | 3.4 | 3.6 | 3.2 | 0 | 0 | 69 | 145864 |
| [Valley Low · after](after-valley-webgl.json) | 7.3 | 7.4 | 6.1 | 0 | 0 | 69 | 145826 |
| [Valley Low · repeat](repeat-valley-webgl.json) | 5.4 | 5.4 | 4.3 | 0 | 0 | 69 | 145826 |
| [Capital High · before](before-capital-webgpu.json) | 8 | 7.2 | 4.9 | 156 | 216891 | 34 | 53380 |
| [Capital High · after](after-capital-webgpu.json) | 7.4 | 6.8 | 7 | 153 | 279438 | 35 | 79340 |
| [Capital High · repeat](repeat-capital-webgpu.json) | 6.6 | 6.1 | 5 | 146 | 274425 | 35 | 79340 |
| [Capital Low · before](before-capital-webgl.json) | 2.6 | 2.6 | 2.3 | 0 | 0 | 22 | 19010 |
| [Capital Low · after](after-capital-webgl.json) | 2.9 | 2.9 | 2.7 | 0 | 0 | 22 | 25702 |
| [Capital Low · repeat](repeat-capital-webgl.json) | 2.8 | 2.5 | 2.5 | 0 | 0 | 22 | 25702 |

## Playable checks

[Capital](live-capital.jpg) · [Green Valley](live-valley.jpg) · [Pilgrim Market](live-kingsfall.jpg) · [Iron District](live-iron.jpg)

Desktop Chrome emulated touch on WebGL 2 Low at 844 × 390. The test moved through the populated Warcamp, checked moving residents and visitors, deployed from camp five times including a return to Green Valley, moved the player to a test road, walked using the virtual stick, crouched and stood using the touch controls, verified rendering and returned to camp. The live screenshots include the normal controls. The automated approach placement is for reproducibility.

## All primary views

These fixed-camera counters are individual review frames. Only the two reference districts have the separate timed 20 versus 20 tests above. [Full High](high.json) and [full Low](low.json) contain all 272 positions.

| Scene | Before High triangles | High triangles | High draws | Low triangles | Low draws |
| --- | ---: | ---: | ---: | ---: | ---: |
| [The Warcamp · Golden Crown](index.html#warcamp) | 1283302 | 1318234 | 895 | 605630 | 285 |
| [Green Valley · Market street](index.html#street) | 1004342 | 1065262 | 230 | 564544 | 144 |
| [Green Valley · Pasture](index.html#woods) | 876363 | 925865 | 209 | 355054 | 122 |
| [Dust Basin · Trading post](index.html#dust) | 611739 | 647465 | 155 | 356842 | 97 |
| [Frostline · Village square](index.html#snow) | 831443 | 856935 | 170 | 458247 | 109 |
| [Green Valley · Field hospital](index.html#camp) | 651560 | 680792 | 246 | 196760 | 94 |
| [Broken Coast · Tropical coast](index.html#coast) | 914887 | 941833 | 181 | 502953 | 107 |
| [Emerald Jungle · Sunbird shrine](index.html#jungle) | 873831 | 893033 | 145 | 364648 | 69 |
| [Iron District · Factory road](index.html#iron) | 898656 | 1002804 | 173 | 432853 | 104 |
| [Oakheart Keep · Temperate farmland](index.html#castle) | 1293019 | 1315985 | 243 | 756184 | 162 |
| [Briarwood Cut · Autumn grove](index.html#autumn) | 899341 | 924293 | 201 | 397265 | 119 |
| [Green Valley · Footbridge](index.html#bridge) | 770659 | 818606 | 172 | 367415 | 103 |
| [Alpine Divide · High mountains](index.html#alpine) | 508895 | 529280 | 154 | 240316 | 83 |
| [Sunspire · Riviera port](index.html#sunspire) | 574956 | 587300 | 146 | 348736 | 51 |
| [Mediterranean Coast · Breakwater](index.html#harbour) | 550826 | 567208 | 146 | 339625 | 93 |
| [Kingsfall Citadel · Pilgrim Market](index.html#market) | 1647709 | 1683759 | 295 | 937297 | 184 |
| [Capital District · Capital city](index.html#capital) | 573821 | 650687 | 138 | 286028 | 83 |
| [Emberfall · Volcanic caldera](index.html#emberfall) | 400143 | 413471 | 145 | 239184 | 94 |
| [Reactor Zone · Abandoned industrial](index.html#reactor) | 523328 | 532306 | 206 | 275619 | 132 |
| [Frostwatch Citadel · Snowy mountains](index.html#frostwatch) | 1204333 | 1221189 | 173 | 689120 | 122 |
| [Sunstone Fortress · Desert](index.html#sunstone) | 1035781 | 1048781 | 176 | 673534 | 119 |
| [Ironwood Valley · Forest and farmland](index.html#ironwood) | 909347 | 945883 | 321 | 507979 | 235 |
| [Shattered Coast · Tidal inlets](index.html#shattered) | 612448 | 626756 | 188 | 416318 | 140 |
| [Twinfang Canyon · Red sandstone gorge](index.html#twinfang) | 495491 | 510153 | 141 | 245127 | 79 |
| [Frostbite Pass · Station in snow](index.html#frostbite) | 552477 | 576560 | 175 | 321936 | 120 |
| [Ashwick City · Canal district](index.html#ashwick) | 711023 | 772921 | 147 | 375829 | 88 |
| [Blackhammer Works · Foundry yards](index.html#blackhammer) | 425283 | 444839 | 136 | 238931 | 81 |
| [The Hollowlands · Old-growth basin](index.html#hollowlands) | 726339 | 776097 | 237 | 335275 | 137 |
| [Ravenspike Trenches · Churned woodland](index.html#ravenspike) | 682121 | 700765 | 157 | 315916 | 88 |
| [Greywatch Heights · Mountain fortresses](index.html#greywatch) | 805974 | 827742 | 183 | 373935 | 112 |
| [Mourning Bells · Brick canal district](index.html#mourning) | 669698 | 729510 | 130 | 365199 | 88 |
| [Titan’s Reach · Alpine foundries](index.html#titans-reach) | 621331 | 643147 | 380 | 390687 | 303 |
| [Bellgarden · Mountain temple](index.html#bellgarden) | 547379 | 572211 | 165 | 311784 | 64 |
| [Dreadmarsh · Moorings](index.html#wetland) | 799757 | 853361 | 192 | 347012 | 112 |
| [Rimeworks · Glacial dockyard](index.html#rimeworks) | 382842 | 388650 | 159 | 220883 | 46 |
| [The Brassworks · Autumn forge](index.html#brassworks) | 395539 | 398075 | 113 | 224106 | 70 |
| [Starfrost Pass · Alpine observatory](index.html#starfrost) | 340414 | 345032 | 103 | 181890 | 59 |
| [The Shatterpeaks · Mountain shrine](index.html#shatterpeaks) | 274618 | 299232 | 110 | 165390 | 62 |
| [Frostfall · Lantern Yard](index.html#frostfall) | 1006608 | 1008432 | 202 | 651744 | 123 |
| [Ember Pass · High pass](index.html#ember-pass) | 439892 | 509999 | 132 | 285468 | 81 |
| [Big Valley · Windmill farm](index.html#big-valley) | 376310 | 402292 | 120 | 198007 | 78 |

