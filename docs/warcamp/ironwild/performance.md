# Warcamp measurements

## Matched comparison

Chrome on the development PC, WebGL 2, fixed Armory front view, dynamic resolution off. These numbers include all rendered Warcamp scenery and passes. Each test starts a fresh browser context. The script discards 75 warm-up frames and 20 additional samples, then measures at least 149 intervals. CPU submit measures the synchronous renderer call only. GPU readings are the latest available asynchronous render timestamps and can repeat. Frame time is the interval between render calls. All three columns give medians in milliseconds.

| Profile | Frame | CPU submit | GPU | Draw calls | Triangles |
| --- | ---: | ---: | ---: | ---: | ---: |
| V1 medium 1152 × 648 | 5.20 | 3.30 | 1.260 | 269 | 959,656 |
| V2 medium 1152 × 648 | 5.90 | 3.70 | 1.353 | 271 | 991,848 |
| V1 low 844 × 390 touch emulation | 4.20 | 2.10 | 0.495 | 128 | 413,248 |
| V2 low 844 × 390 touch emulation | 4.20 | 2.00 | 0.500 | 129 | 419,430 |

The desktop run added 32,192 submitted triangles, two calls and 0.70 ms of median frame time. The low profile added 6,182 triangles and one call. These short, sequential runs include other animated scenery, host load and cache effects. They cannot establish sustained performance, battery use or frame pacing on a physical phone.

| Profile | Visible lights | Shadow casters | Materials | Programs | Texture bytes |
| --- | ---: | ---: | ---: | ---: | ---: |
| V1 medium | 3 | 405 | 63 | 172 | 53,942,404 |
| V2 medium | 3 | 406 | 65 | 178 | 59,533,411 |
| V1 low | 3 | 329 | 56 | 121 | 37,069,974 |
| V2 low | 3 | 330 | 57 | 125 | 42,660,981 |

The atlas adds about 5.33 MiB with mipmaps and occupies 73,164 bytes on disk. The illustrated material adds one texture lookup to the existing world lighting and keeps the street motion path. The dynamic draw uses vertex displacement. Program counts are renderer totals. Instruction counts were unavailable.

## Iteration log

Development checks used shorter samples of about 90 frames per version, with means in milliseconds. The last column counts only the static Armory batch at full detail. Use the matched comparison above to assess the final change.

| Pass | Draws | Scene triangles | Frame | CPU submit | GPU | Static Armory triangles |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| First rebuild | 269 | 959,536 | 8.59 | 5.16 | 2.03 | Shared district |
| Geometry | 271 | 996,305 | 8.93 | 5.36 | 2.04 | 44,260 |
| Materials | 268 | 987,786 | 6.62 | 3.99 | 1.93 | 41,612 |
| Lighting | 268 | 989,826 | 6.24 | 3.81 | 1.60 | 42,820 |
| Props | 268 | 1,000,826 | 6.93 | 4.19 | 1.91 | 48,248 |
| Optimization | 268 | 984,170 | 6.16 | 3.80 | 1.48 | 39,852 |
| Street review | 268 | 986,482 | 6.02 | 3.74 | 1.66 | 41,076 |

The final static index ranges contain 7,104, 32,150 and 42,136 triangles from distant to near. The medium and far counts exceed the initial exterior-only targets. These ranges include interior pieces and the exterior together. The moving assembly, district lettering and NPC are separate.

For historical context, the generic lodge before the first rebuild measured 265 calls and 918,386 scene triangles at medium, and 127 calls and 391,951 triangles under touch emulation. Those early runs lacked GPU timestamps and used shorter captures.

## Reproduce

Use Chrome and playwright-core available to the project or installed under node_modules/.phase8-tools. Run from the repository root. Use WARCAMP_CAPTURES to select another output directory.

```sh
node tools/ironwild.mjs review --compare --webgl --pair
node tools/ironwild.mjs webgpu --hd
```

The comparison tool injects the preserved V1 module in memory, reloads V2 and verifies the expected batch is present. With the player camera restored it walks the central aisle, initiates conversation at the entrance, enters the equipment menu and selects another kit in a disposable browser context. No online purchases or shared-world mutations are part of this test.

## WebGPU check

The final Chrome WebGPU run used 1920 × 1080 at high quality. Median frame interval was 5.90 ms, CPU submission 3.70 ms and GPU timing 2.36 ms. The full scene submitted 462 calls and 1,143,323 triangles. This is a separate compatibility and visual check at another resolution. Both renderers passed the walk-in, conversation, Armory and kit-equipping test. Development logs also contained Vite portrait-import warnings and a Three.js shader variable rename warning when the equipment preview opened.

## V3 check

The 1920 × 1080 high-quality WebGPU run recorded an 8.0 ms median frame interval, 5.1 ms CPU submit and 3.01 ms GPU time. It submitted 462 draws and 1,154,887 triangles across the scene. The V3 static batch has 8,268, 36,066 and 47,828 triangles across its three detail levels. The regenerated lossless atlas is 77,684 bytes, with unchanged dimensions. Compare V2 and V3 timings cautiously because they were captured in different sessions.

The WebGL 2 development run and final WebGPU run both walked up and down the steps, measured a 0.42 m change in height, opened the shop through Burr and equipped the Aid kit. The last revision after the WebGL 2 check changed the apron paving, stone top faces and rafter ends. The final WebGPU capture includes these refinements. No physical phone or multiplayer session was tested. To capture this revision without replacing earlier review images, use the following command.

```sh
node tools/ironwild.mjs v3final --hd
```
