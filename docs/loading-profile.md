# Loading and frame stalls

## Warcamp cold start and first frames

[Release 5aefc9aa](https://github.com/remiclassic/frontline/commit/5aefc9aa82c7e015e6f7bbf58342548e7741b27c) passed [deployment](https://github.com/remiclassic/frontline/actions/runs/50430775698) and [4,281 tests in 529 files](../tmp/r6-final-suite.log), including 30 opt-in peer simulations. The [public WebGL check](../output/trees/check-r6-5aefc9aa.json) loaded [Warcamp](../output/trees/r6-5aefc9aa-camp.png) in 9.792 s with a fresh profile and completed arrival flag. All 39 links were submitted by 1.994 s. The slowest of 600 subsequent intervals was 28.2 ms. It then reached an [active Green Valley match](../output/trees/r6-5aefc9aa-battle.png). All 104 inspected assets matched and no page exceptions or failed same-origin HTTP responses were observed. The check used a guest session and did not test live multiplayer.

The release build used Chrome 159 on an RTX 4070 Laptop GPU with a fresh browser profile per backend, an 844 × 390 touch viewport, Low quality and the completed arrival flag. These are local HTTP measurements with the laptop plugged in. They include shader preparation and the first HUD presentation. Character creation, interactive sign-in and internet latency are outside this benchmark. Earlier runs on battery were slower and much more variable. The timing difference from the previous release cannot all be attributed to code.

| Renderer and scene | Cold or first visit | Reload | Worst frame across both samples |
|---|---:|---:|---:|
| WebGL 2 Warcamp | 8.20 s | 2.72 s | 44.3 ms |
| WebGL 2 Green Valley | 4.87 s | 2.21 s | 25.8 ms |
| WebGPU Warcamp | 3.34 s | 2.53 s | 23.2 ms |
| WebGPU Green Valley | 2.09 s | 1.92 s | 45.1 ms |

Each visit sampled 600 animation intervals. No interval exceeded 50 ms in the final [WebGL](../output/trees/load-r6-final.json) or [WebGPU](../output/trees/load-r6-final-gpu.json) run. Valley followed Warcamp in the same browser. The WebGL camp used 39 programs and linked none during the sample. A separate [fallback check](../output/trees/check-r6-local.json) blocked the shader archive and opened Warcamp in 8.67 s, then started a six-per-side Valley battle with both combat lights restored.

Low detail omits actor noise only when its multiplier is zero. Camp lighting shares one paint graph with per-material bounce and rim values. Match lights are excluded in camp and restored during map transitions. The optional WebGL atlas builds when the chart first opens, using its chart preview. A trace found that the first HUD raster blocked the graphics queue even after the 3D pass returned. Startup now runs one zero-time update and waits for presentation before starting the simulation clock. Adaptive HUD contrast reads pixels in a worker when supported.

### Refreshing the WebGL source pack

The optional archive contains GLSL from the game's own Three r187 production build. WebGL compiles it on the player's actual context during scene setup. Only stages with identical source and identical linked pairs are adopted. Unsupported backends, cache misses and unavailable downloads use ordinary compilation. Unclaimed objects are released after warm-up. The driver controls its own binary cache.

Run `node tools/camp-programs.mjs dist --check` on a production build after shader changes. To update, run `node tools/camp-programs.mjs dist`, build again and repeat the check. The capture uses `noProgramCache` to prevent the prior archive from supplying the result. Before updating Three, review the guarded render pipeline handoff in `src/render/CampPrograms.ts`. A revision change disables it.

## Previous release checks

The [final test run](../tmp/r5-verified.log) passed 4,234 tests in 524 files. The one opt-in file passed all [30 peer simulations](../tmp/r5-peer-verified.log) separately. The [production build](../tmp/r5buildreuse.log) and TypeScript checks passed.

With normal navigation and no requested garbage collection, the [final WebGPU test](../output/trees/load-verified-gpu.json) recorded Warcamp at 4.28 s cold and 3.00 s on reload. Green Valley took 2.01 s and 1.89 s. Its first live frame took 101 ms on the first visit and 4.6 ms on the second. The [WebGL Warcamp test](../output/trees/load-reuse.json) took 23.29 s and 2.75 s, with no new program links during either 1,150-frame sample. Cold loading and isolated slow frames remain device-dependent.

GitHub Pages release [6c496ed9](https://github.com/remiclassic/frontline/commit/6c496ed989e5c54aa2564d6e943b9d7f83052708) included the startup, shader and tree-cache changes. On the [public game](https://frontlineascendant.com/play.html), [84 JavaScript files](../output/trees/live-check.json) matched that deployment byte-for-byte. A fresh touch-emulated Chrome session took 11.66 seconds to open the Dust menu over the network, then [entered a Green Valley battle](../output/trees/live-battle.png) with a 2.90 second shader warm-up. The check observed no page exceptions or failed same-origin HTTP responses.

## Third-load stalls

The previous 116.7 ms meadow and 120.5 ms aqueduct stalls both occurred on the third navigation in a single Chrome tab. The original recordings contained frame totals only. A [follow-up Chrome trace](../output/trees/round5-gc.json) reproduced a 45.8 ms pause on the third of four meadow loads. V8 spent 45.764 ms in major garbage collection, including 40.068 ms finishing compaction. Heap usage fell from 558,735,684 to 37,658,832 bytes. No other sample in that trace recorded a major collection.

This explains the reproduced stall. The two historical frames lack a trace that could establish their exact cause. Discarded page memory was a problem for repeatable measurement. The FPS harness now visits an empty page between runs and requests collection there via Chrome DevTools. It records the heap before and after. It never requests collection during play. This is a benchmark change only.

| Updated build, 600 frames per sample | Longest interval in B1 | Longest interval in B2 | p95 in both |
|---|---:|---:|---:|
| [Meadow](../output/trees/round5-meadow-controlled-fps.json) | 4.4 ms | 4.4 ms | 4.3 ms |
| [Aqueduct](../output/trees/round5-woods-controlled-fps.json) | 4.4 ms | 4.4 ms | 4.3 ms |

The earlier build also benefited from separating navigations. Its last samples still had a 25.0 ms and a 29.3 ms interval. See the [CPU investigation](tree-fps.md) for the separate variation in processor speed.

## What changed in the game

- The Captain selector can start checking the current session while the engine downloads. Save recovery, selection and the Captain lock still precede game construction.
- During loading, Three compiles the actual lighting materials against the world pass and its render targets. Compiling the plain scene missed the ink mask and created duplicate programs. WebGL uses parallel compilation when supported. The first visible draw and WebGPU queue wait stay behind the loading screen.
- The staged battle transition prepares pooled objects in parallel before the hidden draw. The hidden vegetation pass needs only one instance per batch to exercise its shader and buffers. Full instance counts, visibility and shadow refresh are restored before play.
- A bounded per-session cache keeps CPU copies of tree attributes, indices and bounds, keyed by species, seed, season and detail preset. It retains up to 6 MiB of compact vertex data or 16 MiB on desktop. Rebuilt maps own their own GPU resources. Each unique model consumes the same number of geometry UUIDs on a first or repeat visit so seeded simulations stay deterministic.

Browser and driver shader caches remain in charge of compiled code. The game does not persist device-specific shader binaries, change lighting quality, remove trees, lower resolution or cap frame rate.

### A separate hitch when Bramble entered view

In a longer WebGL test, a new lighting program linked about four seconds after Warcamp opened. A probe on the renderer pipeline identified a mesh under Bramble’s spine on one visit and under the pelvis on another. The live renderer limited new lighting variants to twelve objects per frame. A character entering with many new parts could cross that limit and use a fallback program even though the right material was prepared during loading.

The renderer now recognizes the prepared material across objects. It checks the source version and uses the cache for the matching lighting preset and camera layer. The ordinary budget remains in effect for unfamiliar variants. The [regression test](../tests/renderUpdates.test.ts) exercises a second set of 32 meshes sharing a previously prepared material.

The [pre-fix recording](../output/trees/load-check.json) went from 46 to 47 linked programs on both visits. The [replay](../output/trees/load-reuse.json) stayed at 46 in both 1,150-frame runs, with no new pipelines observed in the live renderer. The worst intervals were 96.7 ms and 21.4 ms. The previous single worst interval was 2,035 ms. CPU conditions varied between recordings, so the direct evidence is elimination of the extra program link. No frame samples were excluded.

## Production measurements

Chrome with RTX 4070 Laptop graphics, Low quality and 844 × 390 touch emulation. Each build used a fresh browser profile on localhost. Warcamp ran first, then the direct Green Valley link. The map therefore benefits from shared resources. Times include local network and engine startup, excluding an interactive account or character selection. The table records single runs, not guaranteed device speeds. The host CPU changed speed during this work.

| Test | Earlier build | Updated build |
|---|---:|---:|
| WebGPU Warcamp boot | 8.93 s | 3.13 s |
| WebGPU Green Valley boot | 2.04 s | 2.19 s |
| WebGPU Green Valley first live frame | 2,099 ms | 94 ms |
| WebGL Warcamp boot | 35.88 s | 21.54 s |
| WebGL Warcamp reload | 7.43 s | 2.43 s |
| WebGL Green Valley boot | 12.33 s | 2.73 s |
| WebGL Green Valley reload | 2.34 s | 1.76 s |
| WebGL Green Valley programs through 80 live frames | 65 | 24 |

The WebGL baseline map measurements overlapped test startup. Program counts are more informative than the speed ratio. A separate fresh WebGL program check still found 18.09 seconds in driver queries during cold Warcamp startup. Slow first visits remain possible. These measurements predate the final change to the staged battle transition and the deterministic tree cache fix. The latter changes which independent geometry object is returned on a cache miss.

Raw boot measurements for [earlier WebGPU](../output/trees/load-base-gpu.json), [updated WebGPU](../output/trees/load-ready-gpu.json), [earlier WebGL](../output/trees/load-base.json) and [updated WebGL](../output/trees/load-ready.json) include the renderer, program counts, map preparation and early frame intervals.

The corrected production build reached an active, six-per-team Green Valley battle from another map with both [WebGPU](../output/trees/battle-staged-gpu.png) and [WebGL](../output/trees/battle-staged-gl.png). The test waited for one second of match simulation. The entire transition including that second took 5.14 s and 10.15 s respectively. Shader warm-up within it took 1.34 s and 2.06 s. Concurrent test load makes those approximate. No physical phone or remote network was involved.

## Reproduction

Build with `npm run build`. The local review tools use Chrome and Playwright Core. Run `node tools/loading-review.mjs dist current webgl` or replace `webgl` with `gpu`. Add `--natural` for 600 frames per page and ordinary direct navigation without requesting garbage collection. Otherwise the tool checks 80 frames per page and clears discarded pages between runs. It writes screenshots and JSON under `output/trees`.

The fixed-view FPS comparison uses `python tools/tree-fps-windows.py node_modules/.tree-round5 meadow` or `woods` on this machine. The local snapshot must contain the earlier src directory. The normal scheduler variant uses `node tools/tree-fps.mjs` with the same arguments.
