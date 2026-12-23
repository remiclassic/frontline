# Ironwood Oak V8 · Stage D

Review build only. Stage C remains the source for all 39 placements, bark and leaf paint. The gameplay mesh retains folds along visible edges. Medium and compact meshes use tapered two-triangle leaves. The forest uses a 20-triangle relief surface. Further bands use eight triangles. Both select one of 16 yaw views with angular hysteresis. Only one band draws per tree.

| Mesh | Triangles | Leaves | Packed bytes |
|---|---:|---:|---:|
| play | 9427 | 1449 | 226378 |
| standard | 3534 | 1356 | 121244 |
| mobile | 3367 | 1350 | 117314 |

## Transition checks

32 evenly spaced headings at 384 × 384, including halfway views. Intersection divided by union measures screen silhouette overlap. Area and brightness are ratios to the previous mesh. Compact is compared with gameplay. These static samples exclude temporal hysteresis.

| Version | Switch | Mean overlap | Minimum | Area | Luma |
|---|---|---:|---:|---:|---:|
| V7 | Near → medium | 88.97% | 86.36% | 91.63% | 99.91% |
| V7 | Medium → forest | 64.62% | 59.15% | 101.49% | 107.28% |
| V7 | Forest → far | 95.97% | 95.97% | 100.08% | 100.08% |
| V7 | Near → compact | 88.78% | 86.20% | 91.59% | 98.72% |
| V8 | Near → medium | 93.85% | 92.69% | 98.71% | 94.30% |
| V8 | Medium → forest | 89.16% | 83.88% | 98.80% | 98.32% |
| V8 | Forest → far | 97.61% | 97.28% | 100.84% | 99.18% |
| V8 | Near → compact | 93.52% | 92.35% | 98.32% | 94.50% |

## Fixed camera measurements

ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Laptop GPU (0x00002860) Direct3D11 vs_5_0 ps_5_0, D3D11)

Chrome WebGL2 at 800 × 450, 55° vertical field of view. Camera (0,6,0) aimed at (0,4,−42). Key (−12,30,−2), 1024² shadow map. The same 1,000 positions and rotations are used for pure oak and eight species with 125 oaks. Desktop casts two bands and the compact preset casts one. Both run on this laptop. Each scene uses V7, V8, V8, V7 in order with shadows off then on, 15 warmup frames and 80 samples per setting. Paired timings are separate runs in ms. CPU measures submission. GPU uses available non-disjoint timer queries.

Masked layers count fragments passing the material mask per covered pixel without depth rejection, capped at 255. They measure overlap, not GPU time. Raw JSON also contains fragment totals, coverage, frame intervals, light-view overlap and sample counts.

| Profile | Scene | Shadow | Oak | Calls | Triangles | Layers | CPU p50 | GPU p50 | GPU p95 |
|---|---|---|---|---:|---:|---:|---|---|---|
| Desktop | Mixed | On | V7 | 50 | 321434 | 15.45 | 2.50 / 2.40 | 3.60 / 1.06 | 5.62 / 3.57 |
| Desktop | Mixed | On | V8 | 50 | 317740 | 16.39 | 2.30 / 2.40 | 1.11 / 0.41 | 4.28 / 2.04 |
| Desktop | Mixed | Off | V7 | 37 | 257701 | 15.45 | 2.00 / 2.10 | 0.35 / 0.36 | 2.68 / 1.68 |
| Desktop | Mixed | Off | V8 | 37 | 255714 | 16.39 | 2.10 / 1.80 | 3.37 / 0.36 | 5.21 / 2.99 |
| Desktop | Oak | On | V7 | 8 | 306201 | 15.84 | 1.20 / 0.90 | 0.37 / 0.37 | 2.08 / 1.80 |
| Desktop | Oak | On | V8 | 8 | 288647 | 16.09 | 0.90 / 1.00 | 0.39 / 3.28 | 1.78 / 5.13 |
| Desktop | Oak | Off | V7 | 6 | 159595 | 15.84 | 1.30 / 0.80 | 0.28 / 0.29 | 2.66 / 4.38 |
| Desktop | Oak | Off | V8 | 6 | 149628 | 16.09 | 0.90 / 1.00 | 0.27 / 0.28 | 4.28 / 0.33 |
| Compact | Mixed | On | V7 | 42 | 246519 | 13.88 | 2.40 / 2.30 | 4.80 / 4.71 | 5.90 / 6.90 |
| Compact | Mixed | On | V8 | 42 | 246185 | 14.63 | 2.10 / 2.30 | 4.81 / 4.68 | 6.88 / 6.67 |
| Compact | Mixed | Off | V7 | 37 | 239579 | 13.88 | 2.30 / 1.90 | 4.76 / 4.82 | 6.26 / 7.08 |
| Compact | Mixed | Off | V8 | 37 | 239254 | 14.63 | 2.00 / 2.10 | 0.52 / 0.35 | 6.63 / 6.77 |
| Compact | Oak | On | V7 | 7 | 134525 | 14.62 | 1.00 / 0.90 | 0.23 / 0.23 | 5.60 / 5.54 |
| Compact | Oak | On | V8 | 7 | 131821 | 14.92 | 1.00 / 0.90 | 0.25 / 0.25 | 5.55 / 5.71 |
| Compact | Oak | Off | V7 | 6 | 117645 | 14.62 | 1.30 / 0.80 | 4.57 / 0.21 | 5.81 / 5.49 |
| Compact | Oak | Off | V8 | 6 | 114986 | 14.92 | 1.00 / 0.90 | 0.22 / 0.22 | 5.52 / 5.85 |

## Scope

The compact profile uses a 1024² paint sheet and reduced portrait resolution. The review harness preloads both profiles, so these measurements do not establish mobile memory use. Distant lighting is baked. Extreme elevations, side-on view changes and moving shadows may reveal the switch. The traversal is an offline capture. No physical phone, multiplayer or Warcamp sign-off.

## Repeat

From the repository root, run node tools/oak8-stage.mjs on port 5793. In another shell run node tools/oak8d-bake.mjs, then node tools/oak8d.mjs once per argument in this order — bake, plates, audit, stand, bench, mobile, video, gpu. Run node tools/oak8d-report.mjs last. Requires project dependencies, Playwright Core, Chrome and FFmpeg. Reuse the supplied mobile.webp or rebuild with ffmpeg -i docs/oak-v8-c/paint.png -vf scale=1024:1024 -quality 95 docs/oak-v8-d/mobile.webp.
