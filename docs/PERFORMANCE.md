# FRONTLINE — performance

Version 0.4.0-alpha.

## How to measure

The game has a seeded benchmark: an AI-only battle watched through the spectator camera, stepped at a
fixed 1/60 s, so every run simulates the same fight.

| What | How |
| --- | --- |
| One scenario, 30 seconds | Settings → Benchmark → **30-second benchmark**, or `play.html?bench&size=12&frames=1800` |
| Full suite: five battlefields at 12 v 12, then at 20 v 20 | Settings → Benchmark → **Full suite**, or `play.html?benchsuite` |
| WebGL 2 instead of WebGPU | add `&webgl` |
| Without shader warm-up, for comparison | add `&nowarm` |

**Keep the game in a visible, focused window while it runs.** Browsers pause or throttle frames in hidden
tabs. The benchmark detects that and leaves the frame-rate columns blank instead of reporting a wrong number.

Each run reports: average FPS, 1% low and minimum FPS, frame time (average, p95, p99, worst), CPU frame
time, simulation and AI time, animation and effects time, render submit time, GPU frame time (where the
browser grants timestamp queries), draw calls and triangles per frame (average and peak, all passes),
geometries and textures alive, frames over 50 ms and 100 ms (shader compilation shows here), JS heap, and
map build time. The suite also records start-up time, and stores the latest and the previous suite per
renderer in this browser, so a second run shows the change against the first.

## What has been measured so far

**No real frame rate has been measured yet.** The development environment could only run the game in a
hidden browser pane, where the browser delivers no animation frames. The figures below were collected by
stepping frames from a script. They are valid for CPU cost, GPU time per frame, draw calls, triangles and
memory. They are **not** frame rates, and the benchmark marked every run "not measured" for FPS.

Machine: Intel UHD integrated graphics (Intel Gen-12), 32 logical processors, 1600 × 950 render size,
**high** preset (2048 shadows, bloom and colour grade on). 300 measured frames per scenario after a
120-frame warm-up.

### WebGPU

| Map | Size | CPU ms avg | CPU ms p95 | GPU ms avg | Sim ms | AI ms | Draw calls avg / peak | Triangles avg | Map build ms |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| valley | 12 v 12 | 19.8 | 31.4 | 28.4 | 0.34 | 0.20 | 275 / 417 | 515k | 1026 |
| coast | 12 v 12 | 27.0 | 35.2 | 25.2 | 0.31 | 0.15 | 437 / 474 | 853k | 990 |
| dust | 12 v 12 | 24.2 | 32.0 | 24.1 | 0.31 | 0.16 | 302 / 309 | 381k | 786 |
| iron | 12 v 12 | 25.1 | 45.8 | 22.8 | 0.14 | 0.08 | 332 / 357 | 334k | 1101 |
| frost | 12 v 12 | 28.2 | 39.9 | 23.8 | 0.12 | 0.08 | 308 / 356 | 534k | 249 |
| valley | 20 v 20 | 26.4 | 49.2 | 23.9 | 0.14 | 0.08 | 441 / 493 | 610k | 278 |
| coast | 20 v 20 | 29.2 | 36.3 | 26.4 | 0.20 | 0.12 | 385 / 431 | 900k | 273 |
| dust | 20 v 20 | 22.3 | 40.2 | 22.2 | 0.18 | 0.12 | 284 / 365 | 349k | 339 |
| iron | 20 v 20 | 25.5 | 31.1 | 23.7 | 0.19 | 0.12 | 315 / 347 | 332k | 369 |
| frost | 20 v 20 | 26.5 | 33.0 | 26.9 | 0.35 | 0.24 | 455 / 475 | 576k | 257 |

### WebGL 2

| Map | Size | CPU ms avg | CPU ms p95 | GPU ms avg | Sim ms | AI ms | Anim ms | Draw calls avg / peak | Triangles avg | Map build ms |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| valley | 12 v 12 | 30.2 | 78.6 | 31.3 | 0.29 | 0.17 | 0.33 | 401 / 424 | 544k | 1622 |
| coast | 12 v 12 | 30.0 | 47.0 | 38.0 | 0.37 | 0.22 | 0.37 | 404 / 428 | 728k | 1098 |
| dust | 12 v 12 | 29.2 | 51.1 | 34.2 | 0.39 | 0.24 | 0.29 | 302 / 309 | 381k | 1001 |
| iron | 12 v 12 | 24.0 | 45.2 | 31.2 | 0.45 | 0.24 | 0.47 | 310 / 357 | 353k | 1217 |
| frost | 12 v 12 | 31.9 | 51.0 | 38.4 | 0.34 | 0.21 | 0.34 | 305 / 352 | 534k | 994 |
| valley | 20 v 20 | 29.5 | 45.2 | 33.6 | 0.43 | 0.29 | 0.41 | 457 / 494 | 636k | 1038 |
| coast | 20 v 20 | 30.6 | 43.8 | 36.7 | 0.55 | 0.35 | 0.40 | 421 / 489 | 894k | 937 |
| dust | 20 v 20 | 28.7 | 59.6 | 32.2 | 0.47 | 0.32 | 0.38 | 318 / 360 | 372k | 943 |
| iron | 20 v 20 | 28.5 | 59.1 | 37.5 | 0.44 | 0.26 | 0.38 | 334 / 346 | 329k | 1037 |
| frost | 20 v 20 | 30.7 | 42.6 | 34.0 | 0.47 | 0.32 | 0.40 | 400 / 428 | 551k | 978 |

(The WebGPU run was taken before animation time was counted correctly, so that column is left out there.)

### Reading these numbers

- **Simulation and AI are cheap**: under 0.6 ms per frame on average even at 20 v 20. Going from 12 v 12
  to 20 v 20 changes the frame cost very little. The frame is spent drawing.
- **On integrated graphics the high preset is too heavy**: about 22–28 ms of GPU time per frame on WebGPU
  and 31–38 ms on WebGL 2 at 1600 × 950. That points to roughly 35–45 FPS and 26–32 FPS at best on this
  class of hardware, before any real measurement. For this reason the game now starts on **medium** when it
  detects integrated graphics on a first visit, and on **low** for software rendering.
- **CPU render cost is high for the draw-call count** (about 15 ms for 340–380 calls when measured alone).
  Roughly 150 of those calls are the shadow pass and about 160 are soldier and vehicle parts. Merging
  soldier bodies into fewer draws is the clear next optimisation and has not been done.
- **Start-up** took 6.6–7.6 s to the menu in the development server (unbundled modules). The production
  build has not been timed.
- **JS heap** rose from about 100 MB to about 350 MB across ten consecutive battles in one page. GPU-side
  counts (geometries 108–187, textures 19) did not grow, and no forced garbage collection was possible, so
  this is unconfirmed either way. It is on the manual checklist as a 30-minute soak test.

### Shader compilation

WebGL 2 compiled shaders in the middle of battles: the first suite recorded single frames of 930–1450 ms.
The game now draws one warm-up frame behind the deploy screen with every pooled and hidden object switched
on. Measured on Frostline 12 v 12, WebGL 2:

| | Shader programs built before the battle | Built during the battle | Warm-up cost |
| --- | --- | --- | --- |
| Without warm-up (`&nowarm`) | 36 | 15 | — |
| With warm-up | 56 | 0 | 380 ms, once, behind the deploy screen |

Frame-time spikes in this environment were too noisy to compare directly (the hidden pane showed 9–47
frames over 100 ms per run regardless), so the program counts are the evidence here.

## Still to do in a visible browser

1. Run the full suite on WebGPU and on WebGL 2 and replace the tables above with real frame rates.
2. Repeat on a machine with a discrete graphics card.
3. Run the suite on the low, medium and ultra presets.
4. Time start-up from the production build.
