# V9 validation checkpoint

## Live duel

Chrome ran the live adaptive opponent on the local development server. The desktop runs used a 1280 × 900 viewport and keyboard. Touch runs used 390 × 844, DPR 2, mobile emulation and CDP touch presses on the actual controls. The fixed canvas backing resolution was 1152 × 648. Each run started combat, issued commands in real time, sampled the loaded game's player and enemy poses, captured a still and paused. The probe exposed the renderer and observed the existing update function. It left duel logic, combat timings and opponent decisions intact.

| Verified backend | Input | Evidence | Result |
| --- | --- | --- | --- |
| WebGPU | Keyboard | [Trace](webgpu-desktop.json) · [Still](webgpu-desktop.jpg) | Overhead, feint, thrust, reverse, slash, dodge and guard observed |
| WebGPU | Touch | [Trace](webgpu-touch.json) · [Still](webgpu-touch.jpg) | Same states observed |
| WebGL 2.0 | Keyboard | [Trace](webgl-desktop.json) · [Still](webgl-desktop.jpg) | Same states observed |
| WebGL 2.0 | Touch | [Trace](webgl-touch.json) · [Still](webgl-touch.jpg) | Reverse press recorded but no reverse windup during that exchange |
| WebGL 2.0 | Touch retest | [Trace](webgl-touch-reverse.json) · [Still](webgl-touch-reverse.jpg) | Opening reverse slash confirmed with side −1, release and recovery |

All five traces show a successful pause, no logged runtime errors, no horizontal overflow and otter palm-to-grip errors below 1 cm outside executions and death. Strike arrays track windup starts. Input counters count sampled ticks, including held values. A submitted input may be buffered or rejected. Different adaptive encounters cannot establish cross-backend determinism. Timing fields p50 and p95 in the live traces are animation callback intervals in ms. They do not measure GPU completion. The narrow screen's bottom prompt partially covers the rabbit's feet. Physical phones, simultaneous multi-finger combinations and hardware acceleration remain unverified.

## Browser crowd stress

[WebGPU](webgpu-crowd.json) · [WebGL2](webgl-crowd.json) · [100-character image](webgpu-crowd.jpg)

Medians below are milliseconds per 60 Hz simulation step including renderer submission and a synchronous completion wait. Raw data includes p95 and the CPU simulation plus pose subset. Each cell uses 20 measured samples following 4 warmups. These are diagnostic costs under forced serialization. A production renderer can overlap CPU and GPU work.

| Visible characters | WebGPU full | WebGPU mixed | WebGL2 full | WebGL2 mixed |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 3.7 | 5.9 | 1.5 | 1.2 |
| 8 | 10.3 | 9.4 | 5.5 | 6.5 |
| 32 | 24.6 | 22.6 | 12.6 | 10.8 |
| 64 | 50.6 | 21.0 | 37.6 | 14.7 |
| 100 | 78.9 | 41.9 | 58.6 | 34.6 |

Each pair uses a real duel and script with a simple stage. The 1-character case hides the rabbit but still simulates the pair. Full updates all rigs every step. Mixed is an isolated test harness experiment using the existing medium rig detail. The first 8 actors keep 60 Hz, the next 24 receive 30 Hz, and remaining actors receive 15 Hz skeletal updates with elapsed time accumulated. Combat simulation continues at 60 Hz. Assignment follows rows from front to back. This experiment does not ship a distance scheduler. For 100 visible actors, the mixed median pose and simulation slice fell from 18.2 to 4.2 ms on WebGPU and from 21.4 to 6.8 ms on WebGL2. The 100-actor drained measurements still exceed 16.67 ms on both backends. Further work should profile GPU draw cost and inspect distant grip updates at tier boundaries. This crowd pass preceded the new live input mapping.

## Terrain and network

[40 tests in seven suites passed](simulation.log). The stair and foot-placement suites exercise the shared character rigs, including 30/60/120 Hz climbing, traversal, pivots, changing pace and warp resets. The snapshot and latency suites exercise remote interpolation at 30/60/120 Hz, a simulated 20 Hz stream, packet drops, reordering and 30–140 ms delay with a 250 ms playback buffer. The other suites cover arena practice, combos and evasions. This does not validate networked sword damage reconciliation, combat on slopes or actual multi-client matches. The live duel itself uses a flat local arena.

## Reproduce from the workspace root

Start the existing lab server on port 5298. The probes use Chrome with the unsafe WebGPU and SwiftShader startup flags in an isolated headless process. No production files are changed. During this run, missing workspace packages required a separate temporary dependency installation for the runner. The test log includes a Vite configuration warning.

~~~powershell
node tools/ironwild-v9-live.mjs
node tools/ironwild-v9-live.mjs --reverse
node tools/ironwild-v9-crowd.mjs
node tmp/iwdeps/node_modules/vitest/vitest.mjs run --config tmp/iwdeps/vitest.config.ts ironwildLatency actorSnapshot footPlacement stairAscent arenaPractice arenaCombo arenaEvade --maxWorkers=2
~~~
