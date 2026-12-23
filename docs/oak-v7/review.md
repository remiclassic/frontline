# Ironwood Oak V7 • Volumetric crown

Local opt-in preview at play.html?camp&oakV7=master. Remove oakV7 for the earlier selection or specify legacyTree=oak for rollback. The master is under review. Crownpine and other species retain their existing selections.

## A • Foliage volume

The V6 scaffold still carries ten limbs in six families. The pendant arms lift into the middle canopy, higher secondary shoots lean across the rear, and outer sprays turn up while undershoots descend. The midrib depth is amplified in local coordinates. The first pass uses V6 pigment, then the same arrangement receives the V7 finish. The last pass removes selected redundant runners and tightens geometry.

The 640-square orthographic masks exclude structural wood. Each isolated family keeps the whole tree normalization. Mean height spans the highest to lowest surviving pixel over eight directions. This includes gaps and measures projected extent, not physical volume. Averaging the six percentage changes gives 32.80%. The mean of the six pixel extents changed by 26.06%. The 30–50% experiment was uneven across families. Combined projected area changed by 8.08% while overall height stayed fixed.

| Family | V6 height px | V7 height px | Change | V6 area px | V7 area px |
| --- | --- | --- | --- | --- | --- |
| Low west | 89.63 | 148.88 | 66.11% | 7920 | 12815 |
| Eastern reach | 183.00 | 159.50 | -12.84% | 20617 | 21371 |
| Rear saddle | 106.50 | 193.88 | 82.04% | 12572 | 14496 |
| Western shoulder | 144.00 | 169.13 | 17.45% | 21515 | 23633 |
| High east | 161.38 | 159.00 | -1.47% | 25776 | 27202 |
| Summit | 166.88 | 242.88 | 45.54% | 25049 | 32910 |

## B • Pigment and surface

Branch role, aspect, relative leaf height and tip exposure drive the teal-to-gold palette. Directed normals and baked root-to-tip gradients keep the folds readable. Local ridges and moss-colored patches break up the lower bark. Selected roots extend beyond the older flare. The separate dressing kit appears only on the landmark plate.

Against the supplied painting, V7 has a stronger sweep and more substantial summit than V6. The exposed lower west fork remains angular and the upper leader has a more visible straight section than the painting. The reference has rounder transitions between branches, fuller lateral shoulders and more continuous golden light along the upper leaf edges. The high eastern group still flattens from some directions. The rear view shows more individual drooping tips than the painting suggests.

## C • Distance and movement

The hero keeps folded blades and sculpted wood. Standard uses four triangles per fitted blade, simplified stems and illustrated inset fans. Forest uses a shallow 30-triangle relief baked from standard at a slight elevation. Distant uses an eight-triangle portrait. Mobile begins at the standard representation with the compact atlas and nearest-band shadows. Hero triangles changed from 15116 to 11766.

Static masks use a 29-unit RGB distance from the studio backdrop, with weighted display brightness. Overlap is silhouette intersection divided by union with the previous band, or hero for mobile. V6 values come from its matching studio review. Only the front camera is measured here.

| View | V6 overlap % | V7 overlap % | V7 pixels | V7 brightness / 255 |
| --- | --- | --- | --- | --- |
| front | 100.00 | 100.00 | 322011 | 94.97 |
| medium | 87.88 | 88.50 | 293574 | 95.22 |
| forest | 72.54 | 79.98 | 277671 | 99.27 |
| distant | 91.12 | 95.98 | 277867 | 99.30 |
| mobile | 87.86 | 88.45 | 293480 | 94.31 |

The video exercises the existing projected-size bands at 720p and 50° FOV, per-tree staggering and a 1.5-unit hysteresis margin. The distance is camera to tree origin. The last six seconds follow a mixed stand at first-person height. This is a frame-by-frame capture, not a real-time performance test.

| Frame | Active band | Distance m |
| --- | --- | --- |
| 0 | 0 | 16.70 |
| 51 | 1 | 31.94 |
| 76 | 2 | 59.89 |
| 121 | 3 | 151.50 |
| 169 | 2 | 145.76 |
| 214 | 1 | 55.42 |
| 242 | 0 | 27.94 |

Only one band is submitted per tree. No overlapping cross-fade is used, so it adds zero draws. The baked relief remains camera-facing and loses parallax. Switching from an oblique view and leaving the shadow-casting range can still reveal the change. Hysteresis reduces repeated switching at a boundary.

## Controlled profiling

ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Laptop GPU (0x00002860) Direct3D11 vs_5_0 ps_5_0, D3D11). WebGL2, 800 × 450, 55° vertical view from (0,6,0) toward (0,4,−42), key (−12,30,−2), 1024 shadow map, identical seed and transforms. Each condition runs 15 warmups then 80 frames, twice in opposite order. GPU samples use available non-disjoint elapsed queries. CPU measures update and submission. Timing pairs are milliseconds. The mixed stand contains 125 oaks and seven equally represented species. Original uses the historical library throughout. The other versions share the same seven non-oak species.

Raw and masked layers are additive fragments per occupied pixel with depth rejection disabled and a 255-layer cap. Light coverage measures casters separately. These metrics do not count hardware shader invocations. Triangle and draw counts include the shadow pass when enabled.

### Mixed, shadows enabled • first session

| Design | Triangles | Calls | Raw layers | Masked layers | Light layers | GPU p50 ms | GPU p95 ms | CPU p50 ms |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Original | 165634 | 50 | 10.36 | 10.36 | 3.26 | 0.26 / 0.25 | 14.52 / 13.64 | 2.30 / 2.40 |
| V4C | 310082 | 50 | 21.20 | 15.77 | 5.14 | 1.27 / 1.37 | 15.03 / 14.71 | 2.70 / 2.70 |
| V5C | 357640 | 50 | 24.42 | 18.09 | 6.46 | 1.44 / 3.61 | 14.58 / 18.91 | 2.60 / 2.80 |
| V6 | 342214 | 50 | 21.03 | 15.21 | 5.86 | 2.96 / 0.41 | 13.11 / 2.61 | 2.60 / 1.40 |
| V7 | 321434 | 50 | 21.36 | 15.45 | 5.37 | 3.27 / 3.92 | 14.62 / 5.81 | 2.60 / 1.10 |

### Mixed, shadows enabled • repeat session

| Design | Triangles | Calls | Raw layers | Masked layers | Light layers | GPU p50 ms | GPU p95 ms | CPU p50 ms |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Original | 165634 | 50 | 10.36 | 10.36 | 3.26 | 0.19 / 0.18 | 4.32 / 0.21 | 0.80 / 1.50 |
| V4C | 310082 | 50 | 21.20 | 15.77 | 5.14 | 0.27 / 0.29 | 3.41 / 0.33 | 1.10 / 1.80 |
| V5C | 357640 | 50 | 24.42 | 18.09 | 6.46 | 0.31 / 0.31 | 4.15 / 3.93 | 1.30 / 1.60 |
| V6 | 342214 | 50 | 21.03 | 15.21 | 5.86 | 0.31 / 0.32 | 3.91 / 0.34 | 1.20 / 1.80 |
| V7 | 321434 | 50 | 21.36 | 15.45 | 5.37 | 0.29 / 0.31 | 4.03 / 0.36 | 1.50 / 1.60 |

### Mixed, shadows disabled

| Design | Triangles | Calls | Raw layers | Masked layers | Light layers | GPU p50 ms | GPU p95 ms | CPU p50 ms |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Original | 120050 | 37 | 10.36 | 10.36 | — | 4.02 / 3.96 | 6.73 / 6.42 | 1.00 / 1.30 |
| V4C | 251717 | 37 | 21.20 | 15.77 | — | 0.25 / 0.26 | 0.29 / 0.29 | 1.00 / 1.50 |
| V5C | 275496 | 37 | 24.42 | 18.09 | — | 3.68 / 0.30 | 6.84 / 0.33 | 1.10 / 1.60 |
| V6 | 268091 | 37 | 21.03 | 15.21 | — | 3.70 / 0.28 | 6.86 / 0.30 | 1.10 / 1.70 |
| V7 | 257701 | 37 | 21.36 | 15.45 | — | 0.25 / 3.89 | 0.29 / 7.14 | 1.10 / 1.20 |

### 1,000 oaks, shadows enabled

| Design | Triangles | Calls | Raw layers | Masked layers | Light layers | GPU p50 ms | GPU p95 ms | CPU p50 ms |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Original | 165703 | 8 | 14.74 | 14.74 | 4.77 | 0.19 / 0.16 | 1.87 / 0.18 | 0.90 / 0.60 |
| V4C | 238861 | 8 | 24.66 | 16.23 | 5.32 | 2.38 / 0.17 | 6.81 / 4.17 | 0.60 / 0.60 |
| V5C | 510743 | 8 | 35.90 | 23.68 | 13.60 | 2.78 / 0.32 | 6.32 / 4.29 | 0.70 / 0.50 |
| V6 | 431221 | 8 | 27.14 | 16.81 | 10.30 | 0.31 / 0.34 | 4.01 / 0.36 | 0.60 / 0.80 |
| V7 | 306201 | 8 | 25.96 | 15.84 | 7.16 | 0.26 / 0.28 | 4.00 / 4.29 | 0.60 / 0.70 |

### 1,000 oaks, shadows disabled

| Design | Triangles | Calls | Raw layers | Masked layers | Light layers | GPU p50 ms | GPU p95 ms | CPU p50 ms |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Original | 120243 | 6 | 14.74 | 14.74 | — | 0.18 / 0.14 | 3.69 / 4.17 | 1.00 / 0.60 |
| V4C | 123307 | 6 | 24.66 | 16.23 | — | 0.12 / 0.12 | 0.16 / 0.16 | 0.80 / 0.60 |
| V5C | 259248 | 6 | 35.90 | 23.68 | — | 2.34 / 0.22 | 6.19 / 4.03 | 0.90 / 0.60 |
| V6 | 222105 | 6 | 27.14 | 16.81 | — | 0.25 / 0.27 | 4.17 / 0.29 | 0.60 / 0.80 |
| V7 | 159595 | 6 | 25.96 | 15.84 | — | 0.23 / 0.22 | 4.00 / 4.09 | 0.60 / 0.50 |

### 1,000 oaks, one change per trial

| Design | Triangles | Calls | Raw layers | Masked layers | Light layers | GPU p50 ms | GPU p95 ms | CPU p50 ms |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| V7 | 306201 | 8 | 25.96 | 15.84 | 7.16 | 2.30 / 0.63 | 15.05 / 12.69 | 1.80 / 0.90 |
| allModules | 413349 | 8 | 30.42 | 19.76 | 9.47 | 10.69 / 2.95 | 17.47 / 14.12 | 1.40 / 1.00 |
| singleSide | 306201 | 8 | 21.33 | 13.40 | 6.59 | 0.29 / 1.45 | 13.69 / 13.79 | 1.30 / 1.00 |
| solid | 306201 | 8 | 25.96 | 25.96 | 8.90 | 2.11 / 0.34 | 14.77 / 13.82 | 1.00 / 1.00 |
| nearCaster | 218425 | 7 | 25.96 | 15.84 | 5.76 | 1.27 / 0.38 | 13.55 / 14.23 | 1.10 / 1.00 |
| compact | 134525 | 7 | 24.65 | 14.62 | 4.56 | 0.93 / 0.22 | 13.80 / 12.30 | 1.00 / 0.90 |
| flat | 300965 | 8 | 27.48 | 15.83 | 7.16 | 1.81 / 1.31 | 15.21 / 13.99 | 0.90 / 0.90 |
| smallMap | 306201 | 8 | 25.96 | 15.66 | 7.13 | 1.30 / 1.04 | 16.45 / 14.43 | 1.00 / 1.00 |

Restoring inset modules and their full arrangements raises masked overlap. Disabling masking exposes empty texture area and disables the bark rejection. Single-sided rendering loses underside detail. Restricting shadow casters to the nearest band saves geometry but removes gameplay shadows. The compact trial changes geometry, atlas and caster range together. smallMap isolates the reduced material and atlas. flat changes only the relief to a portrait. These measure aggregate effects, without dedicated memory bandwidth or shader counters.

| Mixed forest | Raw fragments | Masked fragments | Covered pixels | Mean masked layers |
| --- | --- | --- | --- | --- |
| old | 1596320 | 1596320 | 154074 | 10.36 |
| C | 3795692 | 2712150 | 171936 | 15.77 |
| 5C | 4252404 | 3002837 | 165963 | 18.09 |
| 6 | 3990638 | 2759615 | 181469 | 15.21 |
| 7 | 3926897 | 2728836 | 176622 | 15.45 |

The V7 camera sees fewer covered pixels in the fixed mixed stand. The masked fragment total falls slightly while the average per occupied pixel rises. V7 misses the V6 layers baseline and the 12–14 goal. It improves on V6 triangles but remains over the 310,000 target. It retains 50 calls.

The initial V7 run is in first.json. GPU medians and tails vary between runs. The numbers do not establish a repeatable speedup or physical mobile readiness.

## Warcamp

The original, V6 and V7 browser snapshots matched all 3324 tree locations and species, 2261 colliders, collision fingerprints, blocked cells and navigation costs. The Warcamp and controlled trials use WebGL2. The WebGPU studio capture checks backend compatibility. Physical mobile and networked multiplayer validation remain open.

## Reproduce

Start node node_modules/vite/bin/vite.js --config tools/crown-vite.mjs --port 5792 --host 127.0.0.1. Run node tools/oak7.mjs TASK with area, bake, all, gpu, stand, bench, trial and video in sequence. Save bench.json as repeat1.json and run bench again before reporting. Video requires FFmpeg. Set OAK_V7=yes for node tools/botanical-camp.mjs 7 6 before. Run node tools/oak7-sheets.mjs --measure, node tools/oak7-report.mjs, node tools/oak7-sheets.mjs and python tools/oak7-package.py.
