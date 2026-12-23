# Ironwood Oak V6 • Master canopy

Use play.html?camp&oakV6=master for the local preview. Removing oakV6 restores the earlier selection. legacyTree=oak overrides the preview. No rollout, mobile hardware approval or multiplayer sign-off.

## A • Composition

Ten limbs feed six loose groups. Compared with the supplied painting the summit is broader and the lower right is more open. The left sweep exposes the elbow and the rear leader breaks the top edge. The eight-direction mean masked vertical extent rose by 13.72% at fixed height, just below the 15–25% experiment. Further lowering would crowd the visible root and trunk. The 640-square measurement isolates the foliage and shoot geometry, excluding the structural skeleton.

| Oak | Height px | Side area px | Overhead px | Hero triangles |
| --- | --- | --- | --- | --- |
| V4C | 310.88 | 98816 | 164840 | 9206 |
| V5A | 323.88 | 83953 | 181766 | 21607 |
| V5C | 318.00 | 84796 | 196215 | 21621 |
| V6 | 361.63 | 92203 | 206206 | 15116 |

## B • Light and pigment

The V5C leaf library retains its painted gradients. Hero foliage normals blend 57% toward a shared upward shoot direction. Height, aspect, branch family, tip exposure and inward growth bias the seven-step teal to gold palette. The lower right stays cooler than the summit. Root-to-tip vertex occlusion and the bright underside palette approximate diffuse fill without a transmission pass. Two-sided leaf shading remains. The mask rejects reverse-facing bark after rasterization, so it does not save the original texture fetch. Roughness stays at 0.96. The painting still has deeper pooled shadows and more selective rim light.

## C • Wood and dressing

Local changes strengthen collars, vary the bark ridges and warm patches, flare the base and bend the exposed roots. The optional dressOak helper in tools/oak6-ground.js accepts seed, biome and importance. It batches rocks, moss, grasses, white and purple flowers, ferns, leaf litter and mushrooms by geometry. Only the landmark plate uses it. The ground kit is excluded from all forest trials and Warcamp placements.

## D • Distance

LOD0 uses the V5 authored blade outlines with one intermediate station removed. LOD1 keeps young blades, uses a central fold and replaces selected inset runners with six-triangle fans. LOD2 uses a 30-triangle camera-oriented relief with a baked portrait, so it has limited side parallax. LOD3 and the last engine band share an eight-triangle portrait. Mobile starts at the gameplay mesh with 1024 atlases, fixed cutout threshold, simpler pigment math and nearest-band shadows.

Fixed front view, normalized to 9.8 units. Image masks use RGB distance over 29 from the backdrop on the 1000-square WebP plates. Brightness is weighted display RGB on that mask. Intersection over union compares each row to the previous band and mobile to hero. These are image estimates. They do not test temporal popping during movement. The greatest difference is at the first baked band, especially around the open lower limbs.

| View | Area px | Brightness / 255 | Overlap % |
| --- | --- | --- | --- |
| front | 308517 | 95.21 | 100.00 |
| medium | 296210 | 95.62 | 87.88 |
| forest | 286272 | 89.92 | 72.54 |
| distant | 287067 | 91.91 | 91.12 |
| mobile | 296129 | 94.74 | 87.86 |

## E • Controlled profiling

ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Laptop GPU (0x00002860) Direct3D11 vs_5_0 ps_5_0, D3D11). WebGL2, 800 × 450, 55° vertical view from (0,6,0) toward (0,4,−42), key (−12,30,−2), 1024 shadow map, identical seed and transforms. Each condition runs 15 warmups then 80 frames, twice in opposite order. GPU samples use available non-disjoint elapsed queries. CPU measures update and submission. Timing pairs are milliseconds. The mixed stand contains 125 oaks and seven equally represented species. Original uses the historical library throughout. The other versions share the same seven non-oak species.

Raw and masked layers are additive fragments per occupied pixel with depth rejection disabled and a 255-layer cap. Light coverage measures casters separately. These metrics do not count hardware shader invocations. Triangle and draw counts include the shadow pass when enabled.

### Mixed, shadows enabled

| Design | Triangles | Calls | Raw layers | Masked layers | Light layers | GPU p50 ms | GPU p95 ms | CPU p50 ms |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Original | 165634 | 50 | 10.36 | 10.36 | 3.26 | 0.24 / 0.24 | 0.27 / 0.25 | 1.20 / 1.30 |
| V4C | 310082 | 50 | 21.20 | 15.77 | 5.14 | 0.36 / 0.37 | 4.82 / 1.41 | 1.50 / 1.50 |
| V5A | 357292 | 50 | 23.77 | 17.71 | 6.61 | 0.38 / 0.39 | 1.01 / 0.46 | 1.50 / 1.40 |
| V5C | 357640 | 50 | 24.42 | 18.09 | 6.46 | 3.98 / 0.39 | 5.30 / 0.46 | 1.50 / 1.50 |
| V6 | 342214 | 50 | 21.03 | 15.21 | 5.86 | 0.42 / 0.40 | 4.13 / 1.14 | 1.50 / 1.50 |

### Mixed, shadows disabled

| Design | Triangles | Calls | Raw layers | Masked layers | Light layers | GPU p50 ms | GPU p95 ms | CPU p50 ms |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Original | 120050 | 37 | 10.36 | 10.36 | — | 0.21 / 0.20 | 0.26 / 4.22 | 1.10 / 1.10 |
| V4C | 251717 | 37 | 21.20 | 15.77 | — | 0.49 / 0.33 | 1.18 / 0.40 | 1.30 / 1.20 |
| V5A | 275322 | 37 | 23.77 | 17.71 | — | 0.32 / 0.33 | 0.39 / 0.67 | 1.20 / 1.30 |
| V5C | 275496 | 37 | 24.42 | 18.09 | — | 0.29 / 0.36 | 0.35 / 0.89 | 1.30 / 1.30 |
| V6 | 268091 | 37 | 21.03 | 15.21 | — | 0.28 / 0.39 | 0.35 / 0.46 | 1.30 / 1.20 |

### 1,000 oaks, shadows enabled

| Design | Triangles | Calls | Raw layers | Masked layers | Light layers | GPU p50 ms | GPU p95 ms | CPU p50 ms |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Original | 165703 | 8 | 14.74 | 14.74 | 4.77 | 0.23 / 0.22 | 4.05 / 4.24 | 0.70 / 0.50 |
| V4C | 238861 | 8 | 24.66 | 16.23 | 5.32 | 0.24 / 0.18 | 4.17 / 3.82 | 0.70 / 0.60 |
| V5A | 508523 | 8 | 34.94 | 22.98 | 14.10 | 0.54 / 0.41 | 1.29 / 4.06 | 0.60 / 0.60 |
| V5C | 510743 | 8 | 35.90 | 23.68 | 13.60 | 0.45 / 0.68 | 3.91 / 1.20 | 0.60 / 0.50 |
| V6 | 431221 | 8 | 27.14 | 16.81 | 10.30 | 3.08 / 0.60 | 6.76 / 1.15 | 0.50 / 0.60 |

### 1,000 oaks, shadows disabled

| Design | Triangles | Calls | Raw layers | Masked layers | Light layers | GPU p50 ms | GPU p95 ms | CPU p50 ms |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Original | 120243 | 6 | 14.74 | 14.74 | — | 1.23 / 0.18 | 6.75 / 0.22 | 0.80 / 0.50 |
| V4C | 123307 | 6 | 24.66 | 16.23 | — | 0.21 / 0.14 | 0.24 / 4.15 | 0.70 / 0.50 |
| V5A | 258138 | 6 | 34.94 | 22.98 | — | 0.36 / 0.70 | 0.69 / 4.43 | 0.40 / 0.50 |
| V5C | 259248 | 6 | 35.90 | 23.68 | — | 0.33 / 1.87 | 6.73 / 6.49 | 0.50 / 0.50 |
| V6 | 222105 | 6 | 27.14 | 16.81 | — | 2.90 / 0.39 | 4.92 / 3.54 | 0.50 / 0.50 |

### 1,000 oaks, one change per trial

| Design | Triangles | Calls | Raw layers | Masked layers | Light layers | GPU p50 ms | GPU p95 ms | CPU p50 ms |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| V6 | 431221 | 8 | 27.14 | 16.81 | 10.30 | 0.53 / 0.43 | 3.74 / 4.19 | 0.90 / 0.40 |
| allModules | 535629 | 8 | 29.61 | 18.88 | 12.36 | 0.79 / 3.52 | 4.26 / 6.30 | 0.60 / 0.40 |
| singleSide | 431221 | 8 | 22.08 | 14.06 | 9.50 | 3.25 / 0.27 | 6.42 / 4.24 | 0.70 / 0.40 |
| solid | 431221 | 8 | 27.14 | 27.14 | 13.04 | 0.32 / 3.57 | 4.36 / 4.73 | 0.50 / 0.50 |
| nearCaster | 297685 | 7 | 27.14 | 16.81 | 6.90 | 2.23 / 3.28 | 6.78 / 5.25 | 0.60 / 0.50 |
| compact | 197885 | 7 | 26.11 | 16.08 | 6.57 | 0.27 / 0.33 | 4.27 / 4.29 | 0.40 / 0.40 |
| flat | 425985 | 8 | 28.63 | 16.78 | 10.30 | 0.44 / 0.57 | 4.32 / 4.29 | 0.40 / 0.40 |
| smallMap | 431221 | 8 | 27.14 | 16.67 | 10.24 | 0.43 / 3.03 | 4.29 / 6.27 | 0.40 / 0.40 |

Restoring inset modules and their full arrangements raises masked overlap. Disabling masking exposes empty texture area and disables the bark rejection. Single-sided rendering loses underside detail. Restricting shadow casters to the nearest band saves geometry but removes gameplay shadows. The compact trial changes geometry, atlas and caster range together. smallMap isolates the reduced material and atlas. flat changes only the relief to a portrait. These measure aggregate effects, without dedicated memory bandwidth or shader counters.

The first 15.17-layer pass in first.json dropped more small leaves. The revised LOD1 retains them for better silhouette continuity. The final result clears the V4C masked baseline and keeps the 50 calls. Triangles remain above 310,082. Neither 12–14 layers nor a repeatable GPU speedup has been demonstrated.

## F • Warcamp

The original, V5C and V6 browser snapshots matched all 3324 tree locations and species, 2261 colliders, collision fingerprints, blocked cells and navigation costs. The Warcamp and controlled trials use WebGL2. The WebGPU studio capture checks backend compatibility. Physical mobile and networked multiplayer validation remain open.

## Reproduce

Start node node_modules/vite/bin/vite.js --config tools/crown-vite.mjs --port 5792 --host 127.0.0.1. Run node tools/oak6.mjs TASK with area, bake, all, gpu, stand, bench and trial in sequence. Set OAK_V6=yes for node tools/botanical-camp.mjs 6 5C before. Run node tools/oak6-sheets.mjs --measure, node tools/oak6-report.mjs, node tools/oak6-sheets.mjs and python tools/oak6-package.py.
