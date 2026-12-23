# Frontline Ascendant windmill review

Open [the comparison gallery](index.html) or [the live rotation recording](rotation.mp4). The original, rebuilt and reference images are labeled in the gallery. The first two rows use the actual Warcamp renderer, with the sole exception of the labeled concept. Black and gray studies use the game mesh generators under neutral studio lighting.

## Proportion refinement

The second pass widens the lower plaster radius from 2.48 to 3.45 and the upper radius from 1.84 to 2.13. The lower posts grow from 0.31 to 0.48 across. Eight shingle courses follow a flared profile over a curved timber fascia and projecting rafters. The front is recessed for rotor clearance. Both locations now use stone collision faces around the plinth and post feet, with a flat recessed doorway, a narrower upper cylinder and an updated navigation footprint. The gallery opens with fresh Warcamp WebGPU captures. The measurements, recording and studio studies below are from the first pass.

## Where to look

Launch the existing game with the Warcamp option at /play.html?camp. Walk toward the Training Grounds and look west toward world coordinates (−63, −18). The mill is decorative. The valley mill stays at its original village offset (−24, −2). No interaction, navigation or network protocol changed. The chart-scale Valen version retains the lightweight model.

The reference is wider and has a more expansive farmyard. The playable version keeps the tower height and a clear rotating plane at the original axle. Its lean-to is smaller and local plantings sit among the existing trees. The roof uses real separate lapped sections over a continuous skirt. Compared with the painting, seams, masonry weathering, canvas folds and flora are simpler. The cart, grain sacks, barrel, crate and lean-to have simple collision shapes at both locations. The cart is turned sideways to keep a walking lane beside the valley hay bale. The loaded storage bay and the space between the shafts use continuous contact surfaces to prevent trapping. The original windmill also had no interior. No extra lights, global bloom changes, tree replacements or imported concept textures.

## Code

- src/warcamp/Windmill.ts builds one fixed Architecture mesh and one indexed rotor. The shared hewn timber, stone, mechanical rim, barrel, crate, lamp and casement generators use the existing Ironwild artist and travel atlases. Vertex shade, indirect light, fabric and plaster UV projections, and local colors are generated here. No new runtime texture files. Cached primitive templates feed two geometry batches per site.
- src/warcamp/Settlement.ts and src/world/WorldBuilder.ts share millFooting for collision and navigation, including builds without rendered geometry. The miniature fallback remains unchanged.
- The existing Wildlife update applies the original 0.264 rad/s times wind and elapsed seconds about local Z. The water wheel remains unchanged. Game distance and quality settings choose the body index range with hysteresis. The rotor follows that level. Shadow passes use the far range when the game enables shadows.
- tests/windmill.test.ts checks actual generated worlds, 360 approach angles per site, a two-way perimeter route around the yard, cart and shelter sliding contacts, three entrance lanes, plinth and post vertices, axle locations, four tip directions at each LOD, sampled ground clearance, surrounding solid proxies and the tower envelope. It cannot detect every decorative leaf or guarantee freedom from every possible visual overlap.
- tools/mill.mjs and tools/mill-clay.js run local browser captures and geometry studies. The review camera is injected only by the Vite review tool. Gameplay still uses the standard camera.

## Measurements

[All 16 benchmark samples](benchmarks.csv) list frame interval, CPU render submission and engine GPU timing in ms at p50, p95 and p99, plus renderer counters. Each of the two runs per configuration discards 20 initial samples and uses at least 45 more. The raw logs also include p90. Short samples make the tail sensitive to outliers. GPU timestamps can repeat between frames. These are whole-scene observations. CPU submission excludes other game logic. Vegetation, fog and ranges use the same unmodified quality presets. Live weather time was set to 14 in clear conditions. The player remained in the loaded camp with a review camera at local (0, 6, 22), looking at (0, 7, 3) with 49 degree FOV. Background simulation and rotor phase were live.

| Chrome profile | Original median frame ms | Rebuilt median frame ms | Original median GPU ms | Rebuilt median GPU ms |
|---|---|---|---|---|
| WebGPU medium 1000×750 | 7.0 / 6.9 | 5.5 / 5.1 | 1.180 / 1.180 | 1.376 / 1.376 |
| WebGL2 medium 1000×750 | 5.9 / 5.4 | 5.8 / 5.3 | 1.412 / 1.390 | 1.476 / 1.477 |
| WebGPU touch low 844×390 | 4.6 / 4.4 | 4.1 / 4.0 | .524 / .524 | .459 / .459 |
| WebGL2 touch low 844×390 | 4.2 / 4.2 | 4.2 / 4.2 | .374 / .400 | .387 / .380 |

Desktop GPU cost increased. The lower frame intervals on WebGPU do not demonstrate a speedup. The touch checks emulate a mobile browser on the same computer. Physical mobile devices, multiplayer sessions and a complete playthrough were not tested.

| Geometry | Original triangles | Rebuilt near / middle / far | Original buffer bytes | Rebuilt buffer bytes |
|---|---:|---:|---:|---:|
| Fixed assembly | 912 | 25,486 / 19,630 / 5,916 | 98,496 | 3,791,964 |
| Rotor | 724 | 7,344 / 6,000 / 3,888 | 78,192 | 947,304 |

[Geometry log](geometry.log) counts isolated typed arrays before any scene batching. Original fixed geometry was part of a larger world batch. The rebuild retains all LOD buffers in memory. Scene draw calls matched run for run, as did texture bytes. Desktop WebGPU drew 375 / 378 calls and WebGL2 drew 231 / 234. Both touch runs drew 99. The same camera added roughly 42,700 submitted desktop triangles including shadows. At reduced detail the garden and stitching disappear first, then tiles and finer joinery. Forced-level captures show this visible change. The test traversed near, middle, far and near again.

The WebGPU caster comparison in [the rebuilt log](WebGPU-rebuilt.log) alternated enabled, disabled, disabled, enabled for both mill meshes. GPU medians were 1.245, 1.245, 1.114 and 1.114 ms. CPU submission medians were 3.7, 3.4, 3.0 and 3.0 ms. The first adjacent pair differed by 13,180 scene triangles. Background variation and the GPU timer resolution prevent a reliable isolated mill shadow time. The old tower was batched with surrounding architecture and could not be toggled independently. The rotation clip plays 32 live frames at 12 fps for review.

The local-Z Euler update took a median of 101 ns in both desktop WebGL2 microbenchmarks. Each measured five 100,000-update loops after warmup. This excludes GPU work and scene traversal. See [original rotor](rotor-original.log) and [rebuilt rotor](WebGL2-rebuilt.log). The original replay used the --legacy --bench flags and verified the absence of the rebuilt mesh.

## Verification and rollback

TypeScript passed. All 20 tests in windmill, architecture, warcampWorld and warcampFooting passed. See [test output](regressions.log). Vite printed existing public portrait import warnings. No production deployment or commit was made.

Run locally with Chrome and the project's Playwright Core install.

~~~sh
node tools/mill.mjs review --pair
node tools/mill.mjs reviewGL --pair --webgl
node tools/mill.mjs --clay
node node_modules/vitest/vitest.mjs run tests/windmill.test.ts tests/architecture.test.ts tests/warcampWorld.test.ts tests/warcampFooting.test.ts --maxWorkers=1
~~~

To switch both playable locations back, run these commands from the repository root. The patch restores only the two call sites and imports. It leaves the new, now unused generator, review files and test on disk. The redesign-specific tests require the new version. Reverse the patch with git apply -R to reinstate it.

~~~sh
git apply --check docs/warcamp/windmill/rollback.patch
git apply docs/warcamp/windmill/rollback.patch
~~~
