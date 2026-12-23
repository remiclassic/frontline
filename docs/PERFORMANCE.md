# FRONTLINE — performance

Version 0.4.0-alpha.

## Warcamp arrival

One cold Chrome session per version on an RTX 4070 Laptop GPU, WebGPU, High at 1366 × 768. Both runs used the development server with automatic quality and dynamic resolution disabled. The sample starts on the first visible frame of the descent and ends on the first settled frame.

| Camera descent | Duration | p95 frame interval | Longest interval | Intervals over 50 ms |
| --- | ---: | ---: | ---: | ---: |
| Before | 15.81 s | 262.5 ms | 6,411.8 ms | 17 |
| With both views warmed and revised culling | 3.70 s | 12.5 ms | 54.3 ms | 2 |

Later runs on the same laptop were slower across the board. A 12 s timeout let the camera start while the GPU was still busy. The current version starts as soon as the queue finishes and gives up after 45 s if the device stalls. The loader shows elapsed shader time. These two runs used the arrival profiler and include the first interval after the loader closes. System load varied between runs.

| Shader wait | Boot | Descent | p95 frame interval | Longest interval |
| --- | ---: | ---: | ---: | ---: |
| [12 s cutoff](warcamp/first-play-quiet/report.json) | 31.64 s | 18.05 s | 74.9 ms | 13,935.6 ms |
| [Current](warcamp/arrival/report.json) | 29.54 s | 3.91 s | 54.2 ms | 121.0 ms |

With Chrome and Playwright Core installed, run `node tools/warcamp.mjs --arrival` to record the descent in `docs/warcamp/arrival/report.json`. Add `--webgl` to measure the fallback. For a manual run, open `play.html?camp&gpu&notouch` with those settings in a fresh browser session and let the camera descend without skipping.

Measure the loading screen separately. The renderer now draws the landing and opening views under the loader so the driver can prepare the shaders before camera movement. Cold initialization can still take time, especially on WebGL 2. These samples describe one machine and camera route.

## Golden Fox Inn

Production Chrome samples on an RTX 4070 Laptop GPU. Medium quality, dynamic resolution disabled, evening service. Each sample waits 750 ms at the location and records 100 animation callbacks. Frame times cover the 99 intervals between callbacks. Draw calls and triangles are averages for the entire view. The WebGL 2 run uses an emulated touch viewport on the same computer.

| Renderer and viewport | Location | Mean ms | p95 ms | Calls | Triangles | JS heap MiB |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| WebGPU 1366 × 768 | Restaurant | 15.70 | 24.8 | 654 | 921,763 | 195 |
| WebGPU 1366 × 768 | Apartment 201 | 10.73 | 12.6 | 324 | 884,347 | 217 |
| WebGL 2 844 × 390 | Restaurant | 11.74 | 16.7 | 714 | 924,954 | 231 |
| WebGL 2 844 × 390 | Apartment 201 | 10.69 | 16.8 | 371 | 884,030 | 216 |

The dining room has the highest cost in these samples. Actors appear in small groups on approach. Room furnishings share one geometry batch per apartment plus a contact shadow, with a temporary mesh for the piece being positioned. Distant views omit the dining room and use simpler upper floors. The editor hides surrounding rooms.

In a separate WebGPU run, 240 warm-up frames and five visits preceded 100 additional visits with a chair preview and cancellation each time. At 25-visit intervals the renderer reported 484, 484, 485, 485 and 485 geometries including the baseline. Textures stayed at 19 and scene colliders at 2,240. Sampled JS heap ranged from 193 to 228 MiB. The counts cover a short repeatability test. They cannot predict battery use or sustained performance on a phone.

See [housing validation](HOUSING_VALIDATION.md) for reproduction commands, evidence and limits.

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

---

## Phase 5 (0.5.0-alpha): rendering optimisation and the profiler

Measured on the same machine as above (Intel UHD integrated graphics, 1600×950, WebGPU). The browser pane used for
these runs was hidden, so frames were stepped by script and **no real frame rate was measured**. Every figure below
is a time per frame, taken with the game waiting for the graphics card to finish each frame before starting the next.

### What the profiler showed

Open `play.html?profile` (add `&size=20` for 20 v 20, `&webgl` for WebGL 2). It freezes one frame of a battle and
redraws it with one part switched off at a time.

Before any change (valley, 12 v 12, medium preset): whole frame **31.5 ms**, of which CPU submit **2.6 ms**.

| Part switched off | Frame time saved | Draw calls |
|---|---|---|
| Three quarters of the pixels | 17.0 ms | — |
| Sky | 6.9 ms | 1 |
| Terrain | 6.7 ms | 32 |
| Vegetation | 2.9 ms | 49 |
| Shadows | 1.7 ms | 48 |
| Particles and decals | 1.5 ms | 4 |
| Buildings and props | 1.4 ms | 65 |
| Characters | 1.4 ms | 72 |
| Vehicles and field structures | 0.6 ms | 19 |
| Post-processing (colour grade) | 0.5 ms | — |

Conclusion: on this machine the game is limited by **pixel shading on the graphics card, not by draw calls or CPU**.
The Phase 4 report read 20–29 ms of "CPU" per frame; that was the submit call blocking while the graphics card
caught up. Measured with the card idle, a whole 12 v 12 frame costs about **3 ms of CPU** (simulation 0.2 ms,
posing 0.2 ms, render submit 2.6 ms).

### What was changed

| Change | Measured effect |
|---|---|
| Sky drawn after solid geometry, so covered pixels skip the cloud shader | Sky row 6.9 ms → below measurement noise in the same test |
| Terrain colour drift worked out per vertex instead of per pixel | Terrain row 6.7 ms → 1.2 ms (different frozen frame; whole frame 31.5 → 27.5 ms) |
| Soldiers, vehicles and field structures drawn through two batched meshes (`ActorBatch`) | Renderable meshes 570 → 356; frame throughput at a tiny picture size 8.7 ms → 4.3–6.6 ms per frame (A/B with `?nobatch`) |
| Shadow map redrawn every second frame (every frame on Ultra, every third below ~42 fps) | Removes the shadow pass (≈48 draw calls, 1.7–2.6 ms) from the frames in between |
| Adaptive resolution switched on by default when the device check suggests Medium or Low | Not measured as a frame rate; the profiler shows pixel count is the largest single cost |
| Renderer records released when meshes are removed (see below) | Stops unbounded growth across matches |

Draw calls reported by the self-test (medium preset): 208–238 on WebGPU and 164–196 on WebGL 2 across the five maps.
At the High preset, valley 12 v 12 averaged 291 draw calls (peak 346); Phase 4 recorded 343–380 for the same case.

Considered and not done, with the reason:

- **Distance-based animation rate.** Posing every soldier and vehicle takes 0.2–0.8 ms per frame in total. There is
  nothing worth saving yet.
- **Vehicle level of detail.** All vehicles together are about 4,000 triangles of a 450,000–900,000 triangle frame.
- **Merging world props further.** Buildings and props cost 0.9 ms of CPU submit for 65 draw calls.

### Memory across repeated matches

Evidence, not assumption:

1. `WeakRef`s to each finished match, its entity views and its world were all collected after the next match
   started. The simulation side does not leak.
2. The renderer's internal list of render objects grew from 288 at start-up to **5,114 after twelve matches** and
   never shrank; 5,200 of them belonged to meshes no longer in the scene. Each holds a GPU uniform buffer. Cause:
   three.js frees a mesh's record only when the mesh itself announces `dispose`; disposing its geometry is not
   enough, and the game's materials are shared and never disposed.
3. Fix: `release()` in `src/world/Geo.ts`, called wherever meshes are removed (map change, match end, sandbags,
   outposts, editor terrain patches, first-person weapon).
4. After the fix, the same twelve matches across all five maps: render objects **370–455, steady**, one leftover.
   JS heap after forced allocation pressure read 175–397 MB with no trend, ending at 257 MB; before the fix the same
   test ended at 757 MB.

The self-test now fails if render objects grow across four matches. `renderer.info.memory.attributes` still climbs
(345 → 4,683 over twelve map changes) but the renderer's own tracked set stays at about 670, so that counter is a
bookkeeping error in the library, not retained memory. Heap figures come from `performance.memory`, which is coarse;
no heap snapshot tool was available in this browser pane.

### Limits of these measurements

- No discrete graphics card was tested. The balance between CPU and GPU will differ there.
- Frame times varied by up to ±40 % between runs of the same case (the pane shares the graphics card with the desktop
  app). Only differences well outside that are reported as effects.
- The WebGL 2 renderer finishes background shader compilation through animation-frame callbacks, which a hidden tab
  does not get. The game now skips that step at start-up when no callback arrives within 0.3 s.

---

## Phase 5: battle sizes from 6 v 6 to 50 v 50

Same machine and method as the section above (Intel UHD integrated graphics, WebGPU, 1600×950, **High** preset,
adaptive resolution off, hidden pane with frames stepped by script). 150 measured frames per case after 50 warm-up
frames, each battle already about a minute old. **These are frame times, not frame rates: no real FPS was measured,
so no size is marked as recommended.** "Frame" runs from the start of a frame until the graphics card has finished it.

| Map | Size | Frame avg / p95 (ms) | CPU avg / p95 (ms) | Simulation + AI (ms) | Posing (ms) | Draw calls avg / max | Triangles | Vehicles |
|---|---|---|---|---|---|---|---|---|
| valley | 6 | 29.5 / 32.9 | 3.76 / 5.5 | 0.14 | 0.18 | 245 / 312 | 504k | 8 |
| valley | 12 | 22.2 / 25.0 | 3.29 / 5.1 | 0.17 | 0.29 | 235 / 300 | 367k | 16 |
| valley | 20 | 25.0 / 28.0 | 3.70 / 5.3 | 0.20 | 0.33 | 329 / 411 | 560k | 16 |
| valley | 32 | 26.5 / 29.7 | 3.91 / 5.8 | 0.21 | 0.45 | 384 / 487 | 500k | 20 |
| valley | 50 | 30.0 / 43.0 | 4.27 / 6.4 | 0.36 | 0.62 | 441 / 707 | 435k | 24 |
| coast | 6 | 30.0 / 32.6 | 3.43 / 5.1 | 0.14 | 0.20 | 243 / 294 | 776k | 10 |
| coast | 12 | 27.3 / 33.4 | 3.18 / 5.2 | 0.19 | 0.23 | 199 / 359 | 483k | 18 |
| coast | 20 | 32.7 / 43.3 | 3.64 / 6.0 | 0.20 | 0.41 | 354 / 492 | 681k | 18 |
| coast | 32 | 29.5 / 41.1 | 3.79 / 6.2 | 0.28 | 0.49 | 385 / 522 | 642k | 22 |
| coast | 50 | 32.3 / 40.1 | 3.82 / 5.8 | 0.31 | 0.48 | 318 / 585 | 617k | 28 |
| dust | 6 | 25.4 / 31.6 | 3.27 / 4.7 | 0.10 | 0.17 | 191 / 241 | 305k | 8 |
| dust | 12 | 23.9 / 28.6 | 3.05 / 4.9 | 0.11 | 0.17 | 185 / 213 | 275k | 16 |
| dust | 20 | 24.0 / 26.5 | 3.58 / 5.7 | 0.24 | 0.35 | 308 / 423 | 311k | 16 |
| dust | 32 | 24.7 / 28.6 | 3.73 / 5.6 | 0.39 | 0.37 | 292 / 413 | 306k | 20 |
| dust | 50 | 23.5 / 27.1 | 4.38 / 6.7 | 0.44 | 0.54 | 440 / 620 | 355k | 24 |
| iron | 6 | 26.8 / 32.5 | 2.99 / 5.1 | 0.13 | 0.15 | 172 / 205 | 248k | 8 |
| iron | 12 | 21.7 / 29.3 | 2.73 / 4.8 | 0.10 | 0.19 | 131 / 164 | 234k | 16 |
| iron | 20 | 21.8 / 27.1 | 2.84 / 4.4 | 0.13 | 0.21 | 145 / 198 | 243k | 16 |
| iron | 32 | 24.4 / 26.9 | 2.90 / 4.4 | 0.22 | 0.34 | 149 / 238 | 216k | 20 |
| iron | 50 | 24.5 / 31.4 | 3.51 / 5.3 | 0.36 | 0.54 | 261 / 410 | 262k | 24 |
| frost | 6 | 24.2 / 27.2 | 3.09 / 5.1 | 0.10 | 0.13 | 201 / 253 | 461k | 8 |
| frost | 12 | 25.6 / 31.1 | 3.01 / 4.6 | 0.13 | 0.21 | 230 / 290 | 410k | 16 |
| frost | 20 | 37.3 / 54.0 | 3.54 / 5.3 | 0.22 | 0.36 | 258 / 390 | 426k | 16 |
| frost | 32 | 26.9 / 33.0 | 3.23 / 4.9 | 0.25 | 0.38 | 308 / 434 | 422k | 20 |
| frost | 50 | 30.3 / 41.4 | 4.10 / 6.0 | 0.36 | 0.63 | 458 / 687 | 456k | 24 |

The 6 v 6 rows were measured while small battles fielded half of each side's vehicles; the rule was then changed to
one vehicle of each kind, so 6 v 6 now fields a few more vehicles than the table shows.

What the numbers support:

- **CPU is not the limit at any size.** 50 v 50 adds about 1 ms of CPU per frame over 12 v 12 (simulation and AI
  0.3–0.45 ms, posing 0.5–0.6 ms). Stepped on its own, a 50 v 50 simulation tick took 0.19–0.26 ms.
- **Frame time is set by the graphics card and the camera's view, not by head-count** on this machine: 22–37 ms at
  every size, with run-to-run differences as large as the differences between sizes (frost 20 v 20 is an outlier
  that the 32 and 50 runs on the same map do not repeat).
- **Draw calls rise with size** (valley 235 → 441 average, 707 peak) because each distinct visible body part is one
  sub-draw of the batch. That did not show up as CPU time here.

What they do not support: any statement about frame rate, about discrete graphics cards, or about slower CPUs.
32 v 32 and 50 v 50 therefore stay **experimental**. Custom Battle marks a size "Recommended here" only after the
in-game benchmark suite (Settings → Full suite, which now covers all five sizes on all five maps) has measured it
on screen on that device: 50 fps average and 30 fps 1% low or better on the worst map. Runs made in a hidden tab
are stored but never count.

How large battles scale (`src/sim/Scale.ts`): squads of 3 / 4 / 4 / 6 / 6 soldiers; tickets ×1 up to 20 v 20, ×1.5
at 32, ×2.5 at 50; one vehicle of each kind at 6 v 6, extra unarmed transports at 32 and 50; wider deployment areas;
capture speed based on the advantage relative to battle size; AI soldiers far from the player think 1.3–2.4× less
often; the fully articulated soldier rig is used within 62 m (48 m at 32 v 32, 38 m at 50 v 50).

Known limits: soldier names repeat above 15 a side; the squad list on the HUD shows five squadmates at the two
largest sizes; map vehicle pools were designed for 12 v 12, so the extra transports park in a row beside the
originals.

## 0.5.0-alpha release check (after milestones M3–M14)

Measured 11 December 2026 on the same machine (Intel UHD integrated graphics, WebGPU, **High** preset, adaptive
resolution off). Same method as the battle-size table above: a seeded AI battle (`startBench`) advanced one minute,
then 50 warm-up frames and 150 measured frames, each timed until the graphics card had finished it. Frames were
stepped by script. **These are frame times, not frame rates; no FPS was measured.**

The browser pane runs at a device pixel ratio of 1.25, which renders 1600×950 at 2000×1187 (56% more pixels). The
first runs at that size gave 34–37 ms per frame. The profiler (`?profile`) showed that shrinking the picture to a
quarter of its pixels saves 15.9 ms, so pixel count matters most on this machine. For a like-for-like comparison the
pixel ratio was pinned to 1 (1600×950 actual pixels):

| Map | Size | Frame avg / p95 (ms) | Before (M2 table) | CPU avg / p95 (ms) | Before | Simulation + AI (ms) | Before | Posing (ms) | Draw calls avg / max | Before | Triangles |
|---|---|---|---|---|---|---|---|---|---|---|---|
| valley | 12 | 28.6 / 35.5 | 22.2 / 25.0 | 4.23 / 5.9 | 3.29 / 5.1 | 0.21 | 0.17 | 0.37 | 285 / 353 | 235 / 300 | 499k |
| valley | 32 | 26.9 / 34.4 | 26.5 / 29.7 | 4.75 / 6.8 | 3.91 / 5.8 | 0.31 | 0.21 | 0.46 | 320 / 467 | 384 / 487 | 529k |
| valley | 50 | 32.2 / 46.8 | 30.0 / 43.0 | 5.77 / 8.0 | 4.27 / 6.4 | 0.43 | 0.36 | 0.76 | 563 / 666 | 441 / 707 | 594k |
| iron | 12 | 18.1 / 26.5 | 21.7 / 29.3 | 3.44 / 4.9 | 2.73 / 4.8 | 0.15 | 0.10 | 0.37 | 266 / 370 | 131 / 164 | 243k |

At the pane's own pixel ratio (2000×1187), valley: 12 v 12 34.3 / 38.9 ms, 32 v 32 36.0 / 44.7 ms, 50 v 50
37.1 / 42.9 ms.

What this shows:

- **Frame time**: no consistent change. Two cases are slower, one is the same and one is faster, and the spread is
  within the run-to-run differences already noted for the earlier table.
- **CPU per frame is up by about 0.7–1.5 ms** in every case. Simulation and AI account for 0.05–0.1 ms of that (the
  new systems: construction, vehicle components, scenario and mode rules). Posing is similar to before at 12 and 32
  and up 0.1 ms at 50. The rest is in drawing and the interface and was not split further.
- **Draw calls are higher in three of the four cases** (iron 12 v 12 doubled, 131 → 266). The faction insignia are
  merged into the existing body geometry and add no draw calls. The rest of the cause was **not isolated**: the
  seeded spectator camera now follows different action because the simulation changed, and AI engineers now put
  up field structures (0–5 in these battles), each drawn separately while it is being built.
- **Memory**: the browser self-test still finds that repeated matches release their render objects (462 / 422
  records after alternate matches, nothing left over). No longer-running memory measurement was made.

Browser self-test for this release: 19 of 19 checks passed on WebGPU and 19 of 19 on WebGL 2, including the three
new checks (Random Advance and Secure, Territory Control, scenario). Headless tests: 25 files, 245 tests, all passing.

## Phase 6 (0.6.0-alpha)

Same machine (Intel UHD integrated graphics). **No frame rate was measured**: the browser pane was hidden for every
run below, so these are frame times only and must not be read as FPS. 32 v 32 and 50 v 50 stay experimental.

### Shader cost (M1)

The 3D Perlin grain on terrain, the snow patch, the sky clouds and the stars was replaced by one shared 256 × 256
noise texture (four fractal octaves of the clouds became three texture octaves). GPU time per frame (WebGPU, High,
1280×960 at pixel ratio 1.25, 12 v 12 Green Valley, adaptive resolution off), three runs each:
**14.6 / 15.3 / 15.6 ms before, 10.1 / 9.9 / 10.4 ms after.**

Draw calls: on WebGPU the soldier BatchedMesh is drawn once per visible body part (no multi-draw). Instancing each
part shape separately was tried (52 shapes, 34 used once) and gave 74–78 draws instead of 46, so it was reverted.

### Large battlefields (M2)

Battlefields can be 400–1200 m. Terrain over 600 m is built from 100 m chunks with a half-detail level beyond 240 m;
grass and small ground cover are hidden beyond 150 m and scenery pieces beyond the fog distance. A 1200 m Frostline
built in 667 ms (196 terrain chunks; at the headquarters 217 of 356 scenery pieces were culled).

### Loading (M12)

- The battlefield editor is loaded the first time it is opened (59 KB, 21 KB compressed), and Three.js is a chunk of
  its own so a game update does not make browsers download the engine again. The game chunk went from 1.62 MB
  (492 KB compressed, everything in one file) to 692 KB (238 KB) plus Three.js 869 KB (235 KB).
- Changing battlefield shows real progress: shaping the ground, building towns, cover and vegetation, working out
  vehicle routes, drawing the map, deploying forces. Drawing pauses while a battlefield is half built.

### Benchmark, both renderers (M12)

`?bench&size=12&frames=240`, Green Valley, 12 v 12, default quality, pane hidden:

| Renderer | CPU avg / p95 (ms) | Simulation (ms) | GPU avg / p95 (ms) | Draw calls avg / max | Triangles | JS heap | Battlefield build |
|---|---|---|---|---|---|---|---|
| WebGPU | 3.39 / 4.8 | 0.21 | 11.1 / 13.4 | 167 / 224 | 378k | 178 MB | 300 ms |
| WebGL 2 | 3.78 / 5.1 | 0.24 | 14.3 / 19.3 | 138 / 182 | 387k | 156 MB | 712 ms |

### Cleanup (M12)

Seven battlefield changes in a row (Green Valley, Capital District, Alpine Divide, twice, then Green Valley) on
WebGL 2: geometry and texture counts stayed flat (19–20 textures), the collider count was the same each time a
battlefield was rebuilt, and the JS heap rose and fell with garbage collection between 156 and 375 MB without a
rising trend. A 30-minute session has not been measured.

### Self-test

19 of 19 checks passed on WebGPU and 19 of 19 on WebGL 2 after M12, including the editor check through the new
on-demand loading. Headless tests: 33 files, all passing (see the release notes for the count).

### Still to do on a real screen

Run `?benchsuite` (and `?benchsuite&webgl`) with the window visible: five battlefields at five sizes on each
renderer. Only that run can mark a battle size "Recommended here".

## 0.8.1-alpha · Phase 8B checkpoint

Chrome headless, WebGPU, reported NVIDIA Lovelace. Review scene Oakheart Siege with touch layout, low preset, DPR 1, HUD, fires and scripted rampart damage. Each row uses 120 rendered frames. GPU results only include returned timestamp samples. JS heap readings include browser effects and collection timing. No visible pacing or physical-device test. Larger configurations remain experimental.

|Per side|CPU ms|Animation ms|GPU ms|GPU samples|Draws|Triangles|Heap MB|
|---:|---:|---:|---:|---:|---:|---:|---:|
|6|2.662|0.162|1.514|50|165|344129|147|
|12|2.644|0.159|0.464|55|167|345661|227|
|20|2.738|0.212|0.384|57|167|345661|208|
|32|2.793|0.219|0.555|53|171|348725|287|
|50|2.872|0.287|0.946|54|190|353321|379|

[Render samples](phase8b/render.json) from /review.html?scene=play&map=oakheart&castle&siege&fires&stress&touch&quality=low&hud&timing&gpu&nowarm&size=6 and the other four sizes. One HTTP 404 appeared in console output during the series. All five timing records were returned.

[Simulation samples](phase8b/simulation.json) via `npx vitest run --config tools/vitest.balance.config.ts tools/sandbox.sim.ts`. Milliseconds per 50 ms fixed simulation step, 120 warmup steps and 600 measured per scenario. The following figures exclude rendering. Vehicle timing covers the vehicle loop. There is no separate full physics timer. Navigation column measures the local flush, with route search in AI. Medical, indoor and recovery trials seed one interaction at startup, including warmup. Stationary patient care can finish during warmup. They do not model sustained high volumes of those tasks.

|Combined per side|Mean|P95|AI|Vehicles|Nav flush|
|---:|---:|---:|---:|---:|---:|
|6|0.1128|0.331|0.0947|0.012|0.0006|
|12|0.1703|0.558|0.153|0.0112|0.0007|
|20|0.3535|1.428|0.3318|0.0126|0.0008|
|32|0.4279|1.454|0.4005|0.0155|0.0009|
|50|0.6695|2.224|0.6274|0.0242|0.0009|

These are short-run diagnostics. The 45 rows cover infantry, settlement, fleet, destruction, Siege, combined activity, upstairs rescue, Haven care and Bison pickup. Both indoor and recovery fixtures recorded a completed task at each size. Heap deltas include GC and cannot establish leak freedom.

### Reproduction note

The review page 404 was traced to /favicon.ico in Chrome. The page now links the existing icon.svg. The measured series above predates the later roof and cargo adjustments. The build check and browser self-tests were repeated after those adjustments.

## Woodland Realms · Phase 9 development sample

[Simulation raw data](phase9/simulation.json) covers twelve workloads at five sizes. Run `npx vitest run --config tools/vitest.balance.config.ts tools/sandbox.sim.ts`. Each seeded run warms up for 120 steps and samples 600 steps of 50 ms simulated time. Includes infantry, settlement, fleet, destruction, Siege, combined, indoor, medical, recovery, Crownfall, Skirmish and Hidden Supplies. Each finished the harness sanity check. Mean wall cost peaked at 0.669 ms per simulation step in combined 50v50, with 2.432 ms p95, 0.631 ms AI, 0.020 ms vehicle and 0.001 ms navigation flush means. Includes JS scheduling and GC. These short runs cannot validate whole matches or long-term heap stability.

[Chrome renderer samples](phase9/render.json) used headless WebGPU, 824×420 low, Oakheart, 120 frames each. Reproduce on the dev server with `review.html?scene=play&map=oakheart&castle&siege&fires&stress&touch&quality=low&hud&timing&gpu&nowarm&size=12`. CPU measures game frame work and GPU values come from available timestamp samples only. Heap is a single browser estimate per run.

|Per side|CPU ms|GPU ms|GPU samples|Calls|Triangles|Heap MiB|
|---:|---:|---:|---:|---:|---:|---:|
|6|3.06|0.77|48|165|344129|113|
|12|2.88|0.85|47|167|345661|197|
|20|2.86|0.62|53|167|345661|106|
|32|3.14|1.55|46|171|348725|112|
|50|3.14|0.55|52|184|352725|207|

Benchmarks preceded the final debrief and reputation changes. No visible frame pacing, 1080p result, integrated graphics test or physical phone measurement. Keep 32 and 50 per side experimental.

## Phase 9B · Local measurements

Intel Core i9-14900HX, 34,053,414,912 bytes physical memory, RTX 4070 Laptop GPU driver 32.0.16.1656, Intel UHD driver 32.0.101.6790, 2560 × 1600 display at 240 Hz. Visible Chrome 159.0.8154.59, WebGPU, high-performance adapter NVIDIA Lovelace, medium, 1920 × 1080 backing canvas, DPR approximately 1. Run Vite on 5173 and `node tools/pacing.mjs medium` with playwright-core and Chrome installed. This sample precedes the route optimization and uses the Oakheart starting view with HUD, hazards and staged rampart damage. Each load waits 2.3 seconds, then records focused visible animation callbacks during active play. [Raw results](phase9b/medium.json) include actual interval counts, heap and sampled rendering counters.

|Per side|ms sampled|FPS|p50 / p95 / p99 ms|CPU ms|GPU ms|Last draws / triangles|
|---:|---:|---:|---|---:|---:|---|
|6|4004|238.5|4.2 / 4.3 / 4.4|2.912|0.694|217 / 392924|
|12|4004|239.8|4.2 / 4.3 / 4.4|2.821|0.69|186 / 353061|
|20|4004|240|4.2 / 4.3 / 4.3|3.057|0.695|189 / 353361|
|32|4004|240|4.2 / 4.3 / 4.4|3.093|0.699|193 / 356413|
|50|4004|239|4.2 / 4.3 / 4.4|3.396|0.712|233 / 363090|

These short display-limited samples do not cover late battles, thermal throttling, every camera, or handheld performance. Counts 32 and 50 remain experimental.

### Fixed-step costs
Run `npx vitest run --config tools/vitest.balance.config.ts tools/sandbox.sim.ts`. 12 workloads × 5 sizes, 120 warm-up steps and 600 measured updates of 50 simulated milliseconds. [Before](phase9b/simulation.json) and [after](phase9b/retest.json) are CPU timings. Combined workload uses Oakheart, hazards, vehicles and 60 timed section removals. A dirty-grid flush previously triggered route checks for every crew even when lanes only opened. New blockages notify immediately for structures or at the clearance flush for colliders. Existing routes survive openings. Battle trajectories can change. Each row represents one run per revision.

|Per side|Combined mean before → after (ms)|Combined p95 before → after (ms)|
|---:|---:|---:|
|6|0.1973 → 0.0868|1.601 → 0.052|
|12|0.3127 → 0.1303|3.168 → 0.074|
|20|0.6393 → 0.2705|6.422 → 0.987|
|32|0.7791 → 0.3256|8.149 → 1.099|
|50|1.0607 → 0.5128|11.055 → 1.566|

All 60 retests passed simulation sanity checks. Valley covers infantry, fleet, destruction, medical transport, recovery and three modes. Iron covers settlements. Oakheart also covers indoor treatment and Siege. CPU timing includes JS runtime and GC. The heap deltas cannot prove long-session stability.

## Phase 9C · Renderer and repeated sessions

Used the same i9-14900HX and RTX 4070 Laptop system as 9B, Chrome 159.0.8154.59, WebGPU, 1920 × 1080 backing pixels, DPR approximately 1, medium graphics, Oakheart castle camera, HUD, hazards and staged rampart damage. Each row sampled 4,004 ms of focused, visible, real-time animation callbacks. Opening samples used battle seed 0. Phase 9B did not log the seed. Random camera surroundings and draw counts vary. These are refresh-limited observations, not a controlled comparison of identical frames. The renderer run precedes the final AI doorway and route-invalidation changes.

|Per side|9B FPS|9C FPS|9C p50 / p95 / p99 ms|Mean CPU / GPU ms|Final draw calls / triangles|
|---:|---:|---:|---|---|---|
|6|238.5|240|4.2 / 4.3 / 4.4|2.357 / 0.588|184 / 352021|
|12|239.8|239.8|4.2 / 4.3 / 4.4|2.446 / 0.589|219 / 395596|
|20|240|240|4.2 / 4.3 / 4.4|2.475 / 0.589|186 / 353553|
|32 experimental|240|239.8|4.2 / 4.3 / 4.4|2.543 / 0.588|229 / 399252|
|50 experimental|239|240|4.2 / 4.3 / 4.4|2.738 / 0.590|266 / 405704|
|12 late|—|236.8|4.2 / 4.3 / 8.3|2.613 / 0.616|352 / 375123|

Use `node tools/pacing.mjs medium` for the [opening run](phase9c/medium.json) and add `--late` for the [late run](phase9c/late-medium.json). Late sampling began at 137.35 of 180 seconds, seed 93, with no artificial clock advancement. Physical-device and extended thermal coverage are outstanding.

### Repeated browser sessions

`node tools/soak.mjs` uses a production preview, a new Chrome profile, WebGPU and emulated touch. The [24-cycle log](phase9c/soak.json) alternates Oakheart and Green Valley at 20 per side. Each session stages damage and renders briefly before quitting. Every fourth session saves a PNG and resumes. Post-quit references to match, controller, views and replay frames were checked. Across the last eight samples there were 81–88 renderer geometries, 16 or 20 distinct scene material references and 5094 or 4664 colliders by map. After forced GC the JS heap was 35.29 MiB after the first Oakheart exit, 47.14 after the last. The final four Valley measurements were 42.31, 42.37, 42.34 and 42.58 MiB. This short lifecycle stress test includes warm-up and cannot rule out slower leaks or GPU memory growth. Jobs were sampled very early, before sustained task traffic.

### Phase 9C · Simulation

`npx vitest run --config tools/vitest.balance.config.ts tools/sandbox.sim.ts` uses the same maps, 8400 + team-size seeds, 120 warm-up and 600 measured 50 ms updates as 9B. [Raw results](phase9c/simulation.json) include all 60 runs, AI, vehicle and navigation costs. These CPU timings are separate from the browser samples.

|Players per side|9B combined p95 ms|9C before local invalidation p95 ms|9C after p95 ms|9C after mean ms|
|---:|---:|---:|---:|---:|
|6|0.052|0.060|0.044|0.0432|
|12|0.074|0.088|0.076|0.0639|
|20|0.987|1.617|0.107|0.1144|
|32|1.099|1.659|0.244|0.1662|
|50|1.566|1.770|0.861|0.3020|

The intermediate profile at bc5ac36 showed expensive vehicle searches during concurrent destruction and hazards. NavGrid now tracks each clearance cell's latest closure revision. AI checks only newly closed cells since the route was last verified, including when a driver missed multiple updates. This costs four bytes per grid cell. Reopening a lane does not invalidate a valid path. tests/routeChanges9c.test.ts exercises separate closures, partial flushes and a full rebake. The measured gain varies by scenario, and 12v12 p95 was slightly higher than the older run. Single-seed timings include GC and should not set minimum device specifications.

## Phase 10 · Woodland Realms visual transformation

The original 9C record was 0.861 ms p95 at 50 per side. The comparison below uses the median p95 of three new alternating runs on this computer with the same 60 workloads, 120 warm-up and 600 timed fixed updates. Each update advances the simulation by 50 ms. Source data for the original build [1](phase10/before/simulation-1.json), [2](phase10/before/simulation-2.json), [3](phase10/before/simulation-3.json) and revised build [1](phase10/after/simulation-1.json), [2](phase10/after/simulation-2.json), [3](phase10/after/simulation-3.json). A [concurrent run](phase10/after/simulation-loaded.json) is excluded from the medians.

|Combined workload|9C p95 ms|10 p95 ms|
|---|---:|---:|
|6v6|0.047|0.049|
|12v12|0.066|0.064|
|20v20|0.104|0.168|
|32v32|0.247|0.249|
|50v50|0.848|0.927|

20v20 had the largest relative increase. In the first pair the mean update went from 0.113 to 0.128 ms and AI from 0.096 to 0.111 ms. Both ran with six crewed vehicles, 60 damage changes and eight smoke effects. Navigation flush stayed below 0.001 ms on average. Different AI decisions can change the subsequent work. The specific cause of the higher p95 remains unresolved.

### Visible frames

[Before](phase10/before/pacing.json) and [after](phase10/after/pacing.json) via `node tools/pacing10.mjs before` and `node tools/pacing10.mjs after`. Chrome 159, NVIDIA Lovelace laptop, 1366×768, Medium, fixed render scale, seed 93, Oakheart Siege with 20 sections staged for damage. Cameras cover the approach, inner court and elevated approach. The trial advances the simulation between samples. Each entry covers about 2.1 seconds of actual foreground requestAnimationFrame intervals with focus, visibility and active play checked. Start, 48% and 78% are separate samples. The 240 Hz ceiling limits comparisons. These are short measurements and do not measure a full-length session. Final patient clearance followed this comparison.

|Renderer and size|9C FPS, start / middle / late|10 FPS, start / middle / late|
|---|---|---|
|WebGPU 12|203.9 / 240 / 240|215.3 / 240 / 240|
|WebGPU 20|218.7 / 240 / 240|219.1 / 240 / 240|
|WebGPU 50|222 / 238.1 / 239.6|232.4 / 223.4 / 187.7|
|WebGL 2 12|197.7 / 240 / 239.1|206.3 / 240 / 240|
|WebGL 2 20|240 / 240 / 240|240 / 240 / 240|
|WebGL 2 50|240 / 239.6 / 240|240 / 236.7 / 238.6|

CPU work averaged 2.23–4.42 ms across the new WebGPU samples. GPU timestamps averaged 0.49–1.20 ms. WebGL 2 measured 2.31–3.44 ms CPU and 0.81–6.56 ms GPU. The slowest WebGL 2 GPU reading was the opening 12v12 sample, down from 8.92 ms. Page-to-match readiness took 3161–3817 ms on WebGPU and 758–3367 ms on WebGL 2, including dev module loading and browser caching. The JSON records resolution, seed, draw calls, triangles, heap, load time, p95 and p99 intervals and sample counts.

The high 50v50 WebGPU late sample recorded 3219 reported draws and 852824 triangles against 479 and 369964 on 9C. [Three additional runs](phase10/after/repeat.json) measured 237.2, 239.1 and 234.8 FPS late. One put 47 agents within rig range and reported 1968 draws compared with 615 and 667 in the two less crowded views. Live agent layouts differ with frame timing. The initial spike did not recur at its original size. Keep both large sizes experimental.

### Stability

[48 WebGPU teardown cycles](phase10/after/soak.json) alternated Oakheart and Valley with structural damage at 20 per side, forced garbage collection and 12 photo downloads. After quitting, Oakheart material count stayed at 17 and geometry counts ranged from 84 to 88. Valley held 21 materials and 87–91 geometries. Retained JS heap grew from 46.79 to 59.94 MiB on Oakheart and 37.41 to 47.99 MiB on Valley. Between visits 12 and 24 the increases were 0.87 and 0.80 MiB. This suggests warm-up followed by slower growth. Resource counts cannot exclude a GPU leak. The [four separate campaign rounds](phase10/after/turns.json) exercised settlement, replay and reload. Neither test replaces a multi-hour human session.

`node tools/shadows10.mjs before` logged 356 matching messages, including duplicate validation reports. After removal of delayed shadow target disposal the same sequence logged zero. The [fixed-camera comparisons](PHASE10.md) use a separate High setting and stepped frames. Never infer FPS from these captures.

## Phase 10B · 0.10.5-alpha

[Raw comparisons and summary](phase10b/metrics.md) · [Test conditions and limits](PHASE10B.md)

### Simulation

Three alternating pairs compared aad64fb and 0eaf669, with 12 workloads at five sizes, 120 warmup and 600 measured steps each. The final render-path change in 78e9a4a does not touch simulation. The combined workload's median 20v20 mean fell from 0.1583 to 0.1383 ms but its p95 rose from 0.212 to 0.229 ms. At 50v50 the mean fell from 0.3472 to 0.3257 ms and p95 fell from 1.012 to 0.993 ms. The earlier regression at 20v20 is unresolved. AI accounts for most of the measured update time. The navigation flush is just one part of routing. Task and local route work within an agent decision is included in AI time. Keep large teams experimental.

### Rendering

The fixed camera uses a grid of 24, 48 or 96 animated actors and a shadow pass every frame. A WebGPU batched mesh can submit a draw per part while WebGL 2 can use multi-draw. The experiment grouped repeated untinted geometries into shared instance buffers. The [first grouped run](phase10b/after/grouped.json) submitted 480 draws at 96 rigs. The [within-scene trial](phase10b/after/isolation.json) ran the same build in off, on, on, off, off, on order. The 96-rig medians were 58.52 FPS off versus 44.98 on. Despite the lower draw count, enabling it cost frame time. The release leaves the experiment off. Reproduce with `node tools/crowd10b.mjs after --isolate`. The original high draw count therefore remains a problem.

The visible measurements used 1366 × 768, medium quality. Focus, backend, counts and available GPU queries are in the JSON files. Oakheart uses three separate cameras and match phases. A median across them cannot describe every camera or the longest frame. Host contention was substantial. The [earlier loaded run](phase10b/after/crowd-loaded.json) illustrates the variability. The later paired passes ran without the other production test scripts, while the headless duration test was still active. Treat small timing differences cautiously.

### Stability

The fast cleanup loop alternates 20v20 matches, changes maps and exports a photo every fourth round. The separate duration test uses live 12v12 gameplay, not stepped frames. It periodically redeploys the player and samples the runtime. Reported material counts are distinct scene material references. Heap after requested GC and renderer object counts do not measure dedicated GPU memory. The longer run began during implementation and cannot certify the final build.

## Character animation and contact costs

[Reference profile](animation/before/pacing.json) · [Revised profile](animation/after/pacing.json) · [Crowd repeats](animation/refinement.json) · [Contact tests](ANIMATION_VALIDATION.md)

The 22 scenes ran in headless desktop Chrome 159 at 960 × 540, medium quality with dynamic resolution disabled. The profiles identify NVIDIA Lovelace through WebGPU and an RTX 4070 Laptop GPU through ANGLE. Each run checks the actual backend, focus, visibility and game state. The browser used live requestAnimationFrame callbacks for at least 2.2 seconds after a one-second settling period. No stepped capture contributes to the rates. These short windows include host scheduling, camera changes and variable simulation work. They do not measure physical display refresh or mobile performance.

Times are mean milliseconds per callback except for the p95 frame interval. Actor covers the entity-view update, including non-character views, or the camp resident and walker actor updates. Limb IK is an instrumented subset of that work. Physics samples player integration and AI movement, or camp walker advancement. The original AI lacked the same method, so the old probe used circle resolution as a proxy. Simulation includes player and match updates or the camp tick. CPU is the game's frame-work timer. These overlapping measurements must not be summed. GPU is the renderer's timestamp sample mean. Raw files include sample counts, median intervals, draw peaks and errors.

Draws and triangles include scene passes. kTri is thousands of triangles. Heap is a point sample of JS heap in MiB across successive navigations without forced collection. The last WebGL 2 sample reached 933 MiB and is worth a longer memory check. The independent packed-scene repeat provides another reading. Neither is a measure of dedicated graphics memory.

### WebGPU

| Scene | Actor old → new | Limb IK | Physics | Sim | CPU | GPU | Draws | kTri | Heap | rAF Hz | p95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 6v6 | 0.161 → 0.213 | 0.016 | 0.012 | 0.178 | 3.90 | 0.82 | 406 | 826 | 153 | 230 | 4.4 |
| 12v12 | 0.167 → 0.291 | 0.028 | 0.008 | 0.182 | 4.03 | 0.75 | 444 | 835 | 150 | 227.3 | 4.4 |
| 20v20 | 0.386 → 0.408 | 0.029 | 0.010 | 0.195 | 4.26 | 0.76 | 474 | 840 | 164 | 219.2 | 8.3 |
| 32v32 | 0.412 → 0.558 | 0.038 | 0.016 | 0.257 | 5.02 | 0.77 | 556 | 859 | 161 | 187.4 | 8.4 |
| 50v50 | 0.951 → 0.879 | 0.058 | 0.015 | 0.363 | 6.36 | 0.56 | 609 | 878 | 149 | 148.4 | 12.5 |
| Siege | 0.193 → 0.276 | 0.009 | 0.012 | 0.240 | 3.88 | 0.55 | 255 | 719 | 149 | 236 | 4.3 |
| Gallery | 0.161 → 0.259 | 0.011 | 0.018 | 0.236 | 2.72 | 0.62 | 193 | 553 | 152 | 240 | 4.3 |
| Motor pool | 0.406 → 0.675 | 0.057 | 0.013 | 0.241 | 4.41 | 0.52 | 449 | 587 | 272 | 211 | 8.3 |
| Ramparts | 0.352 → 0.431 | 0.012 | 0.021 | 0.312 | 3.57 | 0.43 | 241 | 635 | 157 | 237.3 | 4.3 |
| Warcamp | 0.489 → 0.487 | 0.021 | 0.010 | 0.581 | 5.77 | 0.63 | 429 | 754 | 244 | 80.8 | 8.4 |
| Packed 100 | 2.342 → 0.804 | 0.050 | 0.041 | 0.310 | 4.95 | 0.53 | 1754 | 686 | 164 | 191.5 | 8.4 |

### WebGL 2

| Scene | Actor old → new | Limb IK | Physics | Sim | CPU | GPU | Draws | kTri | Heap | rAF Hz | p95 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 6v6 | 0.250 → 0.338 | 0.019 | 0.010 | 0.193 | 6.49 | 1.31 | 272 | 832 | 153 | 147.5 | 12.4 |
| 12v12 | 0.275 → 0.440 | 0.026 | 0.013 | 0.224 | 7.14 | 1.55 | 272 | 842 | 389 | 133.9 | 12.5 |
| 20v20 | 0.397 → 0.732 | 0.051 | 0.015 | 0.281 | 7.39 | 1.80 | 272 | 850 | 387 | 130.2 | 12.5 |
| 32v32 | 0.589 → 0.793 | 0.077 | 0.013 | 0.312 | 7.13 | 2.02 | 272 | 869 | 620 | 134.5 | 12.5 |
| 50v50 | 0.685 → 1.037 | 0.093 | 0.030 | 0.386 | 8.25 | 2.38 | 272 | 899 | 816 | 116.6 | 12.6 |
| Siege | 0.251 → 0.403 | 0.013 | 0.019 | 0.298 | 6.09 | 0.78 | 193 | 724 | 380 | 156.1 | 8.4 |
| Gallery | 0.254 → 0.352 | 0.013 | 0.026 | 0.264 | 3.59 | 0.67 | 108 | 557 | 583 | 232.8 | 4.3 |
| Motor pool | 0.479 → 0.689 | 0.081 | 0.012 | 0.231 | 5.10 | 1.20 | 178 | 618 | 831 | 182.9 | 8.4 |
| Ramparts | 0.345 → 0.446 | 0.013 | 0.021 | 0.294 | 4.27 | 1.02 | 138 | 639 | 476 | 216.9 | 8.3 |
| Warcamp | 0.407 → 0.739 | 0.045 | 0.005 | 0.856 | 9.94 | 4.11 | 469 | 777 | 722 | 97.4 | 16.7 |
| Packed 100 | 1.353 → 1.314 | 0.068 | 0.056 | 0.428 | 8.01 | 3.10 | 198 | 694 | 933 | 119.3 | 12.6 |

### What changed in the packed formation

The existing batched meshes remain active. Earlier experiments in this file showed that grouping every repeated part into a separate instance buffer could cost frame time. This revision keeps that experiment disabled. The main changes reduce the number of detailed actors and the frequency of settled poses. The nearest characters keep articulated feet, expressive faces and layered motion. In a formation, camera distance and local population reduce the full-detail radius toward 10 m. The articulated range approaches 15.5–18 m with a stagger by actor ID and a 1.1 m exit margin. Priority actors keep their usual articulated range. Only a settled middle-distance figure with both feet planted can skip a pose update. One instanced draw supplies the nearby sole marks.

The formation places both teams near the camera and holds new AI decisions. Simulation and drawing remain live. On WebGPU, mean reported calls went from 2,637 to 1,754. An intermediate version eased into the crowd limit so slowly that the peak reached 4,072 calls. At that frame only half the adjustment had taken effect. A population-dependent minimum reduced the repeat peak to 2,371, also observed in the final profile. The original peak was 3,581. This remains a costly view. WebGL 2 already uses multi-draw and averaged about 198 calls in both versions.

Average packed actor work went from 2.342 to 0.805 ms on WebGPU and from 1.353 to 1.314 ms on WebGL 2. The independent packed runs varied considerably. For example, WebGL 2 recorded 1.722 ms on the reference and 0.853 ms on the second refinement. The data support a reduction in repeated pose work. They do not establish a universal increase in frame rate. Several ordinary battle and motor-pool views cost more after the extra probes, joints and hand solves. The largest sizes remain experimental.

The motor pool frames 11 actual vehicles, including the player's sidecar. The rampart scene damages up to 20 sections with hazards enabled. The indoor camera uses the Frostwatch gallery. Warcamp includes forward movement among active residents. These scenes stress different parts of the game. The profile predates the final visual correction to the tower cornice. The castle contact recordings were repeated after that change. Run the commands in [animation validation](ANIMATION_VALIDATION.md#run-locally) to repeat the measurements.

## Frame pacing in battles and Warcamp

The game now shares character transforms across render passes, skips hidden models and empty vegetation levels, and uploads only live particles and tracers. Warcamp batches rigid parts by shadow behavior. Animated cloth and faces retain their own meshes. The squad panel reuses portrait elements when a character's distance or health changes.

The table compares production builds before and after these changes in headless Chrome 159 on an RTX 4070 Laptop GPU. Both builds used the Medium preset at 1366 × 768 with adaptive quality and dynamic resolution disabled. FPS is the rate of animation callbacks. The p95 value is the time within which 95% of frame intervals finished. Lower times are better.

| Scene | Renderer | FPS before | FPS after | p95 before | p95 after | Mean CPU time before → after |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Valley, moving, 20v20 | WebGPU | 142.0 | 194.3 | 8.4 ms | 8.4 ms | 6.67 → 4.85 ms |
| Valley, packed, 50v50 | WebGPU | 194.6 | 238.4 | 8.4 ms | 4.3 ms | 4.84 → 3.77 ms |
| Warcamp gate | WebGPU | 111.1 | 190.4 | 12.6 ms | 8.4 ms | 8.44 → 4.81 ms |
| Valley, moving, 20v20 | WebGL 2 | 135.9 | 187.7 | 8.5 ms | 8.4 ms | 7.01 → 5.04 ms |
| Valley, packed, 50v50 | WebGL 2 | 197.9 | 234.4 | 8.4 ms | 4.3 ms | 4.76 → 3.91 ms |
| Warcamp gate | WebGL 2 | 98.8 | 167.1 | 12.6 ms | 8.4 ms | 9.64 → 5.58 ms |

A second comparison of the same builds measured WebGPU changes of 104.7 → 137.4 FPS in motion, 189.4 → 232.4 in the packed formation and 107.5 → 192.1 at the gate. On WebGL 2 the repeat measured 136.7 → 184.3, 158.2 → 153.8 and 108.9 → 153.0 FPS respectively. The packed WebGL 2 result varied in direction. Its p95 improved in both runs, reaching 6.2 ms from 8.3 ms in the repeat. Both builds predate the separate changes to distant walking and foot placement.

The 20v20 run holds forward movement in third person. The 50v50 run holds AI decisions in a fixed formation with live animation and a stationary camera. Warcamp skips the intro and looks through the gate. The latter two scenes isolate crowded views. Results depend on the machine, power state, display cadence and camera path. The test excludes initial loading, compilation and the first 140 ms of each measurement block.

### Repeat the comparison

Use a local Chrome installation and the same Playwright Core setup as the [animation checks](ANIMATION_VALIDATION.md#run-locally). Save the baseline before editing the game, then build the candidate and run the comparison from the project root.

```sh
node node_modules/vite/bin/vite.js build --outDir node_modules/.frame-check/before
# Apply the changes being measured.
node node_modules/vite/bin/vite.js build --outDir node_modules/.frame-check/candidate
node tools/compare-frames.mjs
```

The two builds share one browser tab. After 85 warm-up callbacks, the test switches rendering between them for six 1.08-second blocks per build, varying which goes first. This reduces the effect of laptop clock changes between runs. The browser supplies all frame timestamps. Only the active build advances its simulation during sampling.
