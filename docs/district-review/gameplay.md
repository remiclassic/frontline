# Playability and performance

[Gallery](index.html#street) · [Visual checklist](report.md) · [Touch log](play-checks.json) · [High frame counters](high.json) · [Low frame counters](low.json)

## Results and limits

On the final build, the WebGPU High 20v20 run measured 152.1 FPS with a 6.3 ms p95 interval. WebGL 2 High measured 160.2 FPS at 6.5 ms p95. These desktop runs have ample typical headroom for 60 FPS but the longest intervals exceeded 500 ms on both backends.

The best paired control is the 3,600-frame WebGL 2 Low battle. The old and new builds both measured 6.2 ms at p95. The longest intervals were **512.4 ms before and 507.9 ms after**. The final Low run's longest measured CPU frame was 32 ms and its longest GPU sample was 7.58 ms. The gap between callbacks remains unresolved. It also appears in the earlier build. It would be misleading to infer uninterrupted play or a speedup from averages alone.

The new environment added approximately 42,000 submitted triangles and 7.5 MiB of attribute buffers in that paired Low run. The texture estimate was unchanged. Preparing more of the character shaders during deployment increased shader warm-up from 1.73 s to 2.84 s in the pair.

[Diagnostic traces](shader-trace.json) identified separate blocking WebGL shader calls of 259–315 ms for the first near character, followed by another for a facial animation. The WebGL deployment pass now includes one reusable articulated actor, a populated cape buffer, skinned wrists and a cached jaw animation shader. The final WebGL High and Low runs had maximum frame submission times of 28.8 ms and 27.7 ms respectively. This addresses the observed compilation work. The separate callback gaps still need investigation.

A physical mid-range phone was unavailable. The mobile 30 FPS target remains unverified. Low touch captures are for visual comparison. The four-match control test completed without page errors or graphics context loss, including movement from a camp with 41 residents and eight visitors.

## Routes and interaction

- Green Valley keeps objectives A through E and their capture radii. The well remains at C (0, −10) and the clock at (7, −3). The gate centre is (4.3, −12.6). Wall collision follows the two sides and the arch overhead. The new shop floors have solid foundations and counter edges. Small display objects share those footprints.
- The existing enterable houses are now at approximately (−23.64, −31.4) and (−26.05, 4.55). Both are reachable down the cross alleys. Closed-door collision and open-door entry were tested separately. The other buildings in the original village retain their positions.
- The two low walls that obstructed the approach and bridge turn now run from (−18, 3) to (−8, 3) and from (5, −24) to (11, −28). One crate group moved to (17, −14), barrels to (−6.4, 4.6) and the decorative flag to (3.5, −6.65). These moves change the distribution of cover around C.
- Seven navigation checks sample standing collision every 10 cm on the routes to the arch, around the well and toward the bridge, including the full turn from (−45, −18) to (32, −48). With destruction off, a simulated player drove the widest ground vehicle from x = −40 past x = 10 at z = −14. The AI uses a coarser, conservative vehicle grid and can take a route around the street. The test confirms physical clearance for a controlled vehicle.
- During iteration, the new frontage in Frostline blocked a door, the Blackhammer works obstructed a route, and the jungle arcade crowded the approach. The plots or supports moved. In Green Valley the cottage selection was narrowed and the walls moved after a walk test found the obstructed turn.
- Chrome touch emulation ran play.html in a fresh landscape context at 844 × 390, scale 1, WebGL 2 Low. The script walks in camp, observes resident and visitor movement and deploys into Green Valley, Kingsfall, Iron District and Green Valley again. Each 6v6 match starts the player on a road approach, tests movement, release, crouching and standing, then returns to camp. This checks controls and repeated loading. It does not measure touch latency on a phone.

## How to read the timings

All timed runs are **desktop** Chrome 159.0.8154.59 on Windows with an Intel Core i9-14900HX and NVIDIA GeForce RTX 4070 Laptop GPU. WebGL 2 reported ANGLE D3D11 and WebGPU reported NVIDIA Lovelace. Canvas and viewport are both 1280 × 720. Dynamic resolution and automatic preset changes are off. These are headless browser animation callbacks, so the rates describe frame throughput on this machine. They are sensitive to driver state, browser scheduling, workload and power conditions.

The battle camera overlooks the Green Valley market. The built-in benchmark seeds a 20v20 match with five squads per side, advances into contact, then samples after 120 warm-up frames. The player spectates. The run includes moving vehicles and infantry. Six nearby breakable sections receive scripted damage one third of the way through the recording. Shot and hit counts vary. The separate empty tour moves a standing-height camera along the street without a match. Durations in simulated seconds use the fixed match step, so the two-minute run is a stress sample, not a long thermal soak.

The profiler reads live frame intervals, CPU wall time inside the frame, and available asynchronous GPU timestamp samples. Draws and triangles include all passes. Texture and attribute sizes are renderer estimates, excluding driver overhead. Map build and shader warm-up are separate engine counters. Browser startup, setup, simulation, AI and submission times are in the linked JSON. Startup includes local development server module work. The recorded checkpoints cover the previous build, initial street, integrated environment and WebGL deployment change. There is no independent timing run for each asset or a full performance sweep of every map.

## Live frame times

All times are in milliseconds. The CPU and GPU columns are averages. Links include individual sample counts, peaks, activity and source hashes.

| Checkpoint | Preset | Frames | FPS | Median | p95 | p99 | Worst | CPU | GPU |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [Baseline](before.json) | WebGPU High | 240 | 197.1 | 4.6 | 8 | 9.2 | 11.2 | 4.76 | 0.87 |
| [Baseline](before.json) | WebGL 2 High | 240 | 123.1 | 8.5 | 11.2 | 13.5 | 18.4 | 7.82 | 2.88 |
| [Baseline Low](low-before.json) | WebGL 2 Low | 1200 | 238.6 | 4.2 | 4.5 | 5.7 | 14.4 | 3.3 | 1.01 |
| [Baseline 60 s](control-low.json) | WebGL 2 Low | 3600 | 156.2 | 5.6 | 6.2 | 6.7 | 512.4 | 3.13 | 1.67 |
| [Street stage](street-stage.json) | WebGPU High | 240 | 229.2 | 4.3 | 5.3 | 5.9 | 10.1 | 4.06 | 0.83 |
| [All districts](after.json) | WebGPU High | 240 | 216.5 | 4.5 | 5.9 | 7.2 | 7.7 | 4.33 | 0.87 |
| [All districts](after.json) | WebGL 2 High | 240 | 225.2 | 4.3 | 5.5 | 6.7 | 9.8 | 4.18 | 1.84 |
| [120 s battle](extended.json) | WebGPU High | 7200 | 234.6 | 4.2 | 5.1 | 6 | 29.2 | 3.82 | 0.87 |
| [Empty tour](tour.json) | WebGPU High | 540 | 240 | 4.2 | 4.3 | 4.5 | 5.4 | 2.35 | 0.82 |
| [First Low](low-battle.json) | WebGL 2 Low | 480 | 182.6 | 4.2 | 4.7 | 5.5 | 271.8 | 4.41 | 3.06 |
| [Low repeat](low-repeat.json) | WebGL 2 Low | 1200 | 212.9 | 4.2 | 4.4 | 4.9 | 645.4 | 3.56 | 1.19 |
| [Rig warm-up](low-warm.json) | WebGL 2 Low | 1200 | 239.6 | 4.2 | 4.4 | 4.7 | 12.6 | 3.03 | 1.33 |
| [Rig 60 s](low-extended.json) | WebGL 2 Low | 3600 | 239.4 | 4.2 | 4.4 | 4.9 | 40.1 | 3.08 | 1 |
| [Rig warm-up](final.json) | WebGPU High | 240 | 228.4 | 4.3 | 5.5 | 6.3 | 7.5 | 4.08 | 0.85 |
| [Rig warm-up](final.json) | WebGL 2 High | 240 | 180 | 4.3 | 5.6 | 6.6 | 279.7 | 5.32 | 1.92 |
| [Cloth ready](warmed-high.json) | WebGL 2 High | 1200 | 165.2 | 5.7 | 6.4 | 6.9 | 318.7 | 4.75 | 3.18 |
| [Cloth ready](warmed-low.json) | WebGL 2 Low | 1200 | 151.2 | 5.7 | 6.3 | 6.6 | 500.1 | 3.3 | 2.5 |
| [Cloth 60 s](warmed-extended.json) | WebGL 2 Low | 3600 | 162 | 5.6 | 6.2 | 6.6 | 495.9 | 2.96 | 1.75 |
| [Cloth repeat](verified.json) | WebGPU High | 480 | 172.8 | 5.8 | 6.5 | 7.1 | 14.1 | 4.21 | 1.28 |
| [Cloth repeat](verified.json) | WebGL 2 High | 480 | 172.2 | 5.8 | 6.4 | 7.8 | 16 | 4.39 | 2.63 |
| [Cloth repeat](verified-low.json) | WebGL 2 Low | 1200 | 173.2 | 5.7 | 6.2 | 6.6 | 38.5 | 3.27 | 1.42 |
| [Final battle](deployment-high.json) | WebGPU High | 1200 | 152.1 | 5.7 | 6.3 | 6.6 | 510.7 | 3.87 | 1.4 |
| [Final battle](deployment-high.json) | WebGL 2 High | 1200 | 160.2 | 5.7 | 6.5 | 8.3 | 514.4 | 4.45 | 2.73 |
| [Final 60 s](deployment-low.json) | WebGL 2 Low | 3600 | 162.1 | 5.7 | 6.2 | 6.6 | 507.9 | 2.88 | 1.53 |

## Rendering and loading

Draws and triangles are frame averages. Storage is in MiB. Build and warm-up are in milliseconds. The last two columns come from separate synchronized redraws of the final frozen frame. They show median wall time with shadows refreshed versus cached and the extra draw count. Negative differences in time can occur due to measurement noise. Low disables this shadow pass.

| Checkpoint | Preset | Draws | Triangles | Textures | Attributes | Build | Warm-up | Refresh / cache | Extra draws |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [Baseline](before.json) | WebGPU High | 420 | 901,188 | 65.85 | 89.35 | 952 | 233 | 7.5 / 6.3 | 252 |
| [Baseline](before.json) | WebGL 2 High | 233 | 910,412 | 65.85 | 89.44 | 929 | 2614 | 8.5 / 7.8 | 65 |
| [Baseline Low](low-before.json) | WebGL 2 Low | 165 | 556,382 | 16.86 | 89.14 | 715 | 1903 | 3.7 / 3.4 | 0 |
| [Baseline 60 s](control-low.json) | WebGL 2 Low | 165 | 570,097 | 16.88 | 97.07 | 714 | 1729 | 3.8 / 3.6 | 0 |
| [Street stage](street-stage.json) | WebGPU High | 484 | 922,096 | 65.85 | 93.10 | 754 | 180 | 7.3 / 5.5 | 224 |
| [All districts](after.json) | WebGPU High | 606 | 995,172 | 65.85 | 97.36 | 771 | 179 | 6.7 / 7.1 | 261 |
| [All districts](after.json) | WebGL 2 High | 230 | 959,725 | 65.85 | 97.16 | 769 | 2444 | 4.5 / 4.2 | 60 |
| [120 s battle](extended.json) | WebGPU High | 468 | 971,035 | 65.85 | 104.81 | 763 | 175 | 7.5 / 6.6 | 271 |
| [Empty tour](tour.json) | WebGPU High | 195 | 812,780 | 65.69 | 70.87 | 770 | 0 | 6.6 / 4.4 | 41 |
| [Final battle](deployment-high.json) | WebGPU High | 482 | 969,392 | 65.85 | 97.36 | 754 | 167 | 7.4 / 6.9 | 233 |
| [Final battle](deployment-high.json) | WebGL 2 High | 241 | 985,784 | 65.87 | 104.43 | 761 | 3377 | 5.1 / 4.5 | 64 |
| [Final 60 s](deployment-low.json) | WebGL 2 Low | 163 | 611,696 | 16.88 | 104.61 | 795 | 2844 | 3.6 / 3.5 | 0 |

## Verification

TypeScript checking passed. Vite built 296 outputs in memory. The focused set covered 675 tests in 70 suites across world building, map navigation, scenery, lighting, collision, destruction, gameplay, Warcamp, Frostfall and animation. The deployment and actor checks were repeated after the last shader change. This is a targeted test selection. The gallery proof decodes all four frames for all 48 cameras, checks map IDs, renderer, touch and dimensions, exercises the selector, lightbox and split slider, and checks the layout at 390 px wide.

## Reproduction

Run these commands from the project root in a checkout with the project dependencies and Chrome. The captures overwrite the current review images. The old High and concept panels live in the neighbouring realm-review directory. The four extra baseline cameras require the earlier source snapshot to regenerate. Their rendered images are included.

```sh
node tools/realm-capture.mjs --dir=docs/district-review
node tools/realm-proof.mjs --district
node tools/district-play.mjs
node tools/realm-profile.mjs --map valley --scenario battle --frames 1200 --out battle-repeat.json
node tools/realm-profile.mjs --map valley --scenario battle --backend webgl --quality low --frames 3600 --out low-repeat.json
node tools/realm-profile.mjs --map valley --scenario explore --backend webgpu --frames 540 --out empty-repeat.json
```

The optional `--trace` switch records long WebGL calls and frame submissions. It adds instrumentation overhead and is excluded from the timing tables. The full JSON for each checkpoint includes its source hash. The camera table is in [views.js](views.js).
