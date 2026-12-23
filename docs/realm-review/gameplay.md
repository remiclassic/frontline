# Realm gameplay checks

## Desktop comparison

**Pilgrim Market kept the same average draw count on each renderer.** Frame p95 held at 5.4 ms on WebGPU and moved from 5.2 to 5.3 ms on WebGL 2. The biggest change in the first set was Green Valley on WebGPU, where both CPU and frame p95 rose by about 5 ms.

Original → updated, High at 1280 × 720, headless Chrome 159 on Windows, Core i9-14900HX and NVIDIA GeForce RTX 4070 Laptop GPU. Each test discarded 120 warm-up frames and measured 240 live callbacks. These short desktop samples measure renderer throughput and pacing. They do not establish sustained 60 FPS on other computers or phones.

| Scenario · renderer | Frame p50 ms | Frame p95 ms | Frame p99 ms | CPU p95 ms | GPU p95 ms | GPU samples |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Pilgrim · WebGPU | 4.3 → 4.3 | 5.4 → 5.4 | 5.9 → 5.9 | 5.0 → 5.2 | 1.18 → 1.11 | 83 → 88 |
| Pilgrim · WebGL 2 | 4.2 → 4.2 | 5.2 → 5.3 | 5.7 → 5.8 | 5.0 → 5.1 | 2.98 → 2.37 | 105 → 106 |
| Valley · WebGPU | 4.7 → 6.2 | 6.1 → 11.2 | 7.6 → 12.4 | 5.9 → 10.8 | 0.98 → 1.11 | 81 → 78 |
| Valley · WebGL 2 | 4.6 → 4.3 | 5.8 → 7.6 | 7.6 → 9.8 | 5.5 → 7.3 | 3.40 → 4.35 | 93 → 96 |
| Hunt · WebGPU | 4.5 → 4.3 | 5.6 → 5.4 | 6.4 → 6.6 | 5.2 → 5.0 | 3.01 → 4.26 | 76 → 78 |
| Hunt · WebGL 2 | 4.6 → 4.9 | 6.4 → 6.9 | 7.3 → 7.4 | 5.4 → 5.8 | 3.55 → 4.70 | 67 → 70 |

Frame intervals use elapsed time between game callbacks. CPU time covers the game frame including render submission. GPU queries resolve asynchronously and cover a subset of frames. The simulation advances 1/60 second per callback, giving four seconds of game action per sample.

- **Pilgrim** follows Kingsfall Citadel from the market road. Each run had 40 soldiers across 10 squads and up to eight moving vehicles with drivers. No shots occurred during those windows.
- **Valley** measures Green Valley combat with 40 soldiers across 10 squads and up to four moving vehicles with drivers. Shot counts were 72 → 65 on WebGPU and 23 → 44 on WebGL 2. These fights vary, so geometry alone cannot explain their timing differences. In both battle scenarios the test triggered six environmental section collapses a third of the way through each sample.
- **Hunt** starts four hunters in Big Valley and places the player near Thornback. The creature progressed through windup, attack and stagger in every run.

## Resource costs

| Scenario · renderer | Mean calls | Mean triangles (thousands) | Three.js MiB | Textures MiB | Map build ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Pilgrim · WebGPU | 479 → 479 | 1283 → 1293 | 169.0 → 170.4 | 65.9 → 65.9 | 839 → 837 |
| Pilgrim · WebGL 2 | 260 → 260 | 1283 → 1293 | 169.0 → 170.4 | 65.9 → 65.9 | 845 → 837 |
| Valley · WebGPU | 476 → 451 | 902 → 908 | 155.7 → 156.2 | 65.9 → 65.9 | 702 → 716 |
| Valley · WebGL 2 | 238 → 233 | 907 → 898 | 155.3 → 156.1 | 65.9 → 65.9 | 735 → 785 |
| Hunt · WebGPU | 223 → 223 | 1498 → 1500 | 138.6 → 139.3 | 66.0 → 66.0 | 599 → 599 |
| Hunt · WebGL 2 | 195 → 195 | 1498 → 1499 | 138.6 → 139.3 | 66.0 → 66.0 | 585 → 597 |

Draw calls and triangles count all submitted passes, including shadow refreshes. The Three.js allocation estimate includes textures. The browser does not expose physical GPU residency. Map build covers procedural generation and setup. The JSON reports also record boot, shader warm-up, JS heap and simulation costs.

After each live sample the tool froze the last view and timed 15 synchronized redraws per condition after four warm-ups. Removing tagged foliage in the updated Pilgrim view saved about 380,000 submitted triangles and 1.7 ms on WebGPU or 0.5 ms on WebGL 2. Reusing the shadow map saved about 419,000 triangles and 2.0 or 0.7 ms respectively. In the updated hunt view, foliage accounted for roughly 943,000 triangles. These measurements overlap and include synchronization overhead. Small timing differences can change sign between runs.

Raw captures for [Pilgrim and hunt before](gameplay-before.json), [Pilgrim and hunt after](gameplay-after.json), [Valley before](combat-before.json) and [Valley after](combat-after.json).

## Repeat checks and stalls

I repeated Valley and the hunt for 480 measured frames each, running the [updated build](recheck-after.json) first and the [original](recheck-before.json) second. The table still reads original → updated.

| Scenario · renderer | Frame p95 ms | CPU mean ms | GPU mean ms | GPU p95 ms | GPU samples |
| --- | ---: | ---: | ---: | ---: | ---: |
| Hunt · WebGPU | 5.8 → 6.7 | 4.08 → 4.37 | 2.18 → 2.19 | 4.19 → 2.69 | 161 → 160 |
| Hunt · WebGL 2 | 8.5 → 7.4 | 4.73 → 4.38 | 2.71 → 2.69 | 4.76 → 3.34 | 145 → 140 |
| Valley · WebGPU | 8.9 → 8.7 | 5.08 → 4.76 | 0.83 → 0.88 | 0.98 → 1.05 | 164 → 158 |
| Valley · WebGL 2 | 11.1 → 180.8 | 6.72 → 9.51 | 2.75 → 19.58 | 5.02 → 172.78 | 200 → 183 |

The initial hunt GPU p95 increase reversed in both repeats. The longer samples had nearly identical GPU means. The initial WebGPU Valley slowdown also failed to repeat.

**WebGL 2 in Green Valley showed an intermittent stall.** During the reversed run the updated build reached 241.3 ms for one frame. GPU p95 reached 172.78 ms. A separate 480-frame retest on the [original](webgl-before.json) and [updated](webgl-after.json) builds returned 9.9 → 9.3 ms frame p95 and 13.4 → 11.7 ms p99. Both builds still showed isolated CPU stalls, with the longest frames at 612.3 → 54.6 ms. The cause remains unresolved.

[NVIDIA telemetry](webgl-gpu.csv) sampled the final retest every half second, including launch and loading. The GPU ranged from 53 to 61 °C, 345 to 2190 MHz and 5.01 to 31.69 W. Software power and thermal flags appeared in 7 of 36 original and 14 of 35 updated readings. No hardware thermal or power-brake flags appeared. Telemetry began after the earlier severe stall, so it cannot establish its cause.

## Running the checks

From the project root, run `node tools/realm-profile.mjs --out gameplay.json` with Node 24, installed game dependencies, Playwright Core and Chrome. The script uses a temporary local Vite server and fresh browser contexts. Use `--backend webgl` or `--backend webgpu` for one renderer. It checks the actual WebGPU device or WebGL 2 context and fails on fallback. Use `--frames 900` for a longer sample or `--quality low` to check the lighter preset on the same hardware.

For a paired comparison, save the source snapshot before editing.

```sh
node --input-type=module -e "import fs from 'node:fs';import path from 'node:path';fs.writeFileSync('baseline.json',JSON.stringify(fs.globSync('src/**/*.ts').map(f=>[path.resolve(f).split(path.sep).join('/'),fs.readFileSync(f,'utf8')])))"
node tools/realm-profile.mjs --snapshot baseline.json --out before.json
node tools/realm-profile.mjs --out after.json
node tools/realm-profile.mjs --map valley --scenario battle --snapshot baseline.json --out combat-before.json
node tools/realm-profile.mjs --map valley --scenario battle --out combat-after.json
node tools/realm-profile.mjs --map valley --frames 480 --out recheck-after.json
node tools/realm-profile.mjs --map valley --frames 480 --snapshot baseline.json --out recheck-before.json
node tools/realm-profile.mjs --map valley --scenario battle --backend webgl --frames 480 --snapshot baseline.json --out webgl-before.json
node tools/realm-profile.mjs --map valley --scenario battle --backend webgl --frames 480 --out webgl-after.json
```

Keep the checkout path, dependencies, static assets, browser, power settings and viewport unchanged. Each report includes a hash of the TypeScript sources used by Vite. A snapshot covers the TypeScript modules only. Stop other graphics-heavy work before measuring.

## Physical phone check

No mobile device or local testing bridge was available. Phone frame pacing, touch controls, memory pressure and thermal behavior remain unverified.

1. On a physical phone with this build available, open `play.html?classic` in landscape. In Settings choose Low and record the resolution settings. Record the device, OS, browser version, power mode and whether it is charging.
2. In the same browser and origin open `play.html?bench&map=kingsfall&size=20&frames=1800`. The built-in benchmark follows the action with the spectator camera. Keep the tab visible and the screen awake through the result screen. Use **Copy result as JSON** to save it locally. Discard any run marked **Not measured**.
3. Repeat with `&webgl` appended. Check the renderer in each result. If both say WebGL 2, only that backend ran. Run the same pair again after at least 15 minutes of continuous play through Warcamp, Pilgrim Market and a Thornback hunt. Watch for browser reloads, missed touches, visible stalls or declining performance.
4. Compare cold and warm results at the same internal resolution. For 30 FPS, check the 33.3 ms frame budget against the median where available, p95 and p99. Record the 1% low and stalls above 50 ms. For an optional 60 FPS mode use 16.7 ms. Save results for each device separately. A desktop run at Low only tests preset behavior.
