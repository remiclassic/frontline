# Ironwood Oak V5 • Art review

Opt-in study only. Open play.html?camp&oakV5=A, B or C. Remove oakV5 for the previous selection. legacyTree=oak restores the original. Other species and live Crownpine retain their existing selection.

## Artistic read

V5C is the strongest starting point for the branch silhouette. Its low sweeping arm opens onto the twisting trunk and the outer leaves split into smaller tips. The high rear shoot still stands apart. The concept has deeper shadow masses, clearer separation between adjacent leaf groups and less angular bark. V5A has a looser edge. V5B conceals folded spines beneath its fans but adds overlap. The mobile profile preserves the broad outline with fewer folds. The fixed distant portrait softens the edge and loses parallax.

The six standalone studies preceded tree assembly. All six expose a continuous stem and folded leaves in the underside and wire views. The dense module is used at selected forks. Ten illustrated shapes and four multi-leaf tiles share a WebP sheet with bark and moss. Smaller lobes and multi-leaf illustrations target the requested apparent size reduction. No calibrated per-leaf percentage is established.

V5A alternates seeded shoots along the branch directions. V5B places opaque folded interiors and flanking fans. V5C uses authored compositions for ten primary forks and independent secondary angles. Each grows from the existing woody scaffold. Offline components are merged into shared indexed tree meshes, then instanced by tree and LOD. They require no separate per-shoot draw. Desktop and compact use 2048 and 1024 atlases. WebP reduces transfer size. GPU texture compression has not been verified.

## Isolated modules

Retention is masked fragments divided by raw fragments. Area counts unique masked pixels. Stems are included. See modules.json for peaks and raw counts.

| Branch | View | Full / compact triangles | Area | Retained % | Layers |
| --- | --- | --- | --- | --- | --- |
| Terminal flush | front | 114 / 36 | 48050 | 52.68 | 1.40 |
| Terminal flush | rear | 114 / 36 | 26020 | 61.15 | 1.73 |
| Terminal flush | top | 114 / 36 | 92777 | 57.88 | 1.32 |
| Terminal flush | under | 114 / 36 | 66781 | 61.30 | 1.38 |
| Terminal flush | side | 114 / 36 | 22691 | 63.10 | 1.93 |
| Outward bough | front | 136 / 32 | 69970 | 63.38 | 1.49 |
| Outward bough | rear | 136 / 32 | 30856 | 63.74 | 1.85 |
| Outward bough | top | 136 / 32 | 114593 | 67.33 | 1.33 |
| Outward bough | under | 136 / 32 | 73853 | 70.78 | 1.40 |
| Outward bough | side | 136 / 32 | 30196 | 65.81 | 1.84 |
| Horizontal arm | front | 190 / 44 | 54063 | 64.48 | 1.50 |
| Horizontal arm | rear | 190 / 44 | 32614 | 67.53 | 1.66 |
| Horizontal arm | top | 190 / 44 | 97555 | 68.98 | 1.32 |
| Horizontal arm | under | 190 / 44 | 74404 | 72.50 | 1.26 |
| Horizontal arm | side | 190 / 44 | 28729 | 64.42 | 1.74 |
| Dense overlap | front | 184 / 48 | 70066 | 66.76 | 2.03 |
| Dense overlap | rear | 184 / 48 | 39937 | 66.63 | 1.60 |
| Dense overlap | top | 184 / 48 | 104357 | 68.99 | 1.73 |
| Dense overlap | under | 184 / 48 | 73206 | 71.43 | 1.48 |
| Dense overlap | side | 184 / 48 | 37171 | 64.67 | 1.74 |
| Drooping lateral | front | 136 / 36 | 91708 | 62.64 | 1.38 |
| Drooping lateral | rear | 136 / 36 | 36273 | 59.89 | 1.59 |
| Drooping lateral | top | 136 / 36 | 85071 | 66.39 | 1.35 |
| Drooping lateral | under | 136 / 36 | 34156 | 70.69 | 1.44 |
| Drooping lateral | side | 136 / 36 | 26991 | 61.45 | 1.93 |
| Broken crown edge | front | 158 / 36 | 43035 | 62.14 | 1.60 |
| Broken crown edge | rear | 158 / 36 | 23778 | 67.52 | 1.59 |
| Broken crown edge | top | 158 / 36 | 80942 | 67.78 | 1.33 |
| Broken crown edge | under | 158 / 36 | 61158 | 71.73 | 1.27 |
| Broken crown edge | side | 158 / 36 | 28540 | 65.98 | 1.59 |

## Crown coverage

640 square. Mean across eight azimuths and one separate overhead sample. The measurement excludes the structural skeleton but includes V5 module stems. Broad overhead coverage coexists with larger side gaps than V4A. Compare the undecorated gallery plates first.

| Design | Mean side pixels | Overhead | Near triangles |
| --- | --- | --- | --- |
| V2 | 82551 | 159551 | 8575 |
| V3 | 93073 | 183002 | 11329 |
| V4A | 107621 | 182014 | 10793 |
| V4B | 104285 | 195148 | 12054 |
| V4C | 98816 | 164840 | 9206 |
| V5A | 83953 | 181766 | 21607 |
| V5B | 82744 | 190785 | 21531 |
| V5C | 84796 | 196215 | 21621 |

## Controlled renderer trials

ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Laptop GPU (0x00002860) Direct3D11 vs_5_0 ps_5_0, D3D11). WebGL2, 800 × 450, 55° camera at (0,6,0) toward (0,4,-42), key at (−12,30,−2), 1024 shadow map. Fixed 1,000 positions with 125 oaks in the eight-species mix. Original uses legacy versions for every species. V4C and V5 share the other seven species. Each condition has 15 warmups then 80 frames, repeated in reverse design order. Pairs show the individual runs. GPU timestamps reflect available non-disjoint queries. CPU measures update and submission. Timing scatter prevents a speed claim.

Layers are additive fragments per covered pixel without depth rejection, clamped at 255 per pixel. Light layers use the caster projection separately. These estimates differ from hardware fragment invocations. Triangles and calls include shadow work when enabled.

### Mixed • shadows on

| Design | Triangles | Calls | Raw layers | Masked layers | Light layers | GPU p50 ms | GPU p95 ms | CPU p50 ms |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Original | 165634 | 50 | 10.36 | 10.36 | 3.26 | 3.98 / 0.22 | 7.70 / 0.23 | 0.60 / 0.60 |
| V4C | 310082 | 50 | 21.20 | 15.77 | 5.14 | 0.37 / 0.35 | 4.04 / 0.42 | 1.20 / 0.60 |
| V5A | 357292 | 50 | 23.77 | 17.71 | 6.61 | 0.43 / 0.42 | 4.37 / 4.41 | 1.10 / 0.70 |
| V5B | 358964 | 50 | 24.46 | 18.28 | 6.72 | 0.41 / 0.49 | 0.49 / 3.19 | 1.20 / 1.40 |
| V5C | 357640 | 50 | 24.42 | 18.09 | 6.46 | 0.41 / 0.48 | 4.09 / 4.20 | 1.40 / 1.30 |

### Mixed • shadows off

| Design | Triangles | Calls | Raw layers | Masked layers | Light layers | GPU p50 ms | GPU p95 ms | CPU p50 ms |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Original | 120050 | 37 | 10.36 | 10.36 | — | 0.21 / 3.99 | 4.18 / 7.39 | 0.60 / 0.50 |
| V4C | 251717 | 37 | 21.20 | 15.77 | — | 0.80 / 0.31 | 3.14 / 0.37 | 0.90 / 0.80 |
| V5A | 275322 | 37 | 23.77 | 17.71 | — | 0.37 / 0.90 | 0.84 / 4.63 | 1.10 / 0.70 |
| V5B | 276158 | 37 | 24.46 | 18.28 | — | 0.76 / 0.41 | 4.19 / 0.91 | 1.00 / 1.30 |
| V5C | 275496 | 37 | 24.42 | 18.09 | — | 3.56 / 0.41 | 6.11 / 4.08 | 1.20 / 1.00 |

### Oak only • shadows on

| Design | Triangles | Calls | Raw layers | Masked layers | Light layers | GPU p50 ms | GPU p95 ms | CPU p50 ms |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Original | 165703 | 8 | 14.74 | 14.74 | 4.77 | 0.22 / 0.23 | 4.26 / 4.24 | 0.50 / 0.40 |
| V4C | 238861 | 8 | 24.66 | 16.23 | 5.32 | 0.86 / 1.10 | 4.10 / 4.33 | 0.40 / 0.40 |
| V5A | 508523 | 8 | 34.94 | 22.98 | 14.10 | 0.55 / 0.55 | 4.30 / 4.21 | 0.40 / 0.30 |
| V5B | 519619 | 8 | 36.57 | 24.43 | 14.78 | 1.39 / 0.53 | 4.14 / 4.51 | 0.30 / 0.30 |
| V5C | 510743 | 8 | 35.90 | 23.68 | 13.60 | 0.43 / 0.62 | 4.25 / 4.29 | 0.30 / 0.40 |

### Oak only • shadows off

| Design | Triangles | Calls | Raw layers | Masked layers | Light layers | GPU p50 ms | GPU p95 ms | CPU p50 ms |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Original | 120243 | 6 | 14.74 | 14.74 | — | 0.18 / 0.19 | 4.21 / 4.20 | 0.50 / 0.30 |
| V4C | 123307 | 6 | 24.66 | 16.23 | — | 0.19 / 0.16 | 4.26 / 4.23 | 0.40 / 0.30 |
| V5A | 258138 | 6 | 34.94 | 22.98 | — | 0.37 / 0.37 | 4.25 / 4.33 | 0.40 / 0.30 |
| V5B | 263686 | 6 | 36.57 | 24.43 | — | 0.31 / 0.46 | 4.28 / 4.21 | 0.30 / 0.30 |
| V5C | 259248 | 6 | 35.90 | 23.68 | — | 0.28 / 0.27 | 4.25 / 4.15 | 0.30 / 0.30 |

### Diagnostic changes • oak only

| Design | Triangles | Calls | Raw layers | Masked layers | Light layers | GPU p50 ms | GPU p95 ms | CPU p50 ms |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| V5C | 510743 | 8 | 35.90 | 23.68 | 13.60 | 0.39 / 0.50 | 4.27 / 4.28 | 0.50 / 0.30 |
| singleSide | 510743 | 8 | 26.62 | 15.64 | 12.41 | 2.96 / 3.03 | 6.09 / 5.89 | 0.50 / 0.30 |
| crossed | 518495 | 8 | 40.55 | 25.08 | 13.60 | 3.39 / 0.67 | 5.71 / 4.27 | 0.40 / 0.30 |
| solid | 510743 | 8 | 35.90 | 35.90 | 16.50 | 0.28 / 3.50 | 4.23 / 6.45 | 0.30 / 0.30 |
| nearCaster | 367353 | 7 | 35.90 | 23.68 | 9.70 | 0.27 / 0.37 | 4.31 / 4.26 | 0.40 / 0.30 |
| compact | 206293 | 7 | 34.08 | 22.85 | 9.08 | 0.26 / 0.29 | 4.39 / 4.21 | 0.30 / 0.30 |
| V5B | 519619 | 8 | 36.57 | 24.43 | 14.78 | 0.45 / 0.53 | 4.24 / 4.34 | 0.30 / 0.30 |
| noCore | 504739 | 8 | 35.77 | 23.59 | 14.08 | 0.45 / 0.47 | 4.16 / 4.22 | 0.30 / 0.30 |

Controls use V5C except noCore which removes the V5B spine. singleSide culls back faces and risks losing foliage from below. crossed adds distant planes. solid disables alpha masking. nearCaster restricts shadows to the closest band. compact substitutes cheaper geometry and a shorter shadow range. These are isolated experiments. The preview keeps double-sided leaves and the normal shadow range. V5 misses the 12–14 mixed-layer goal. The excluded run in cold.json showed inconsistent V4C masked coverage before all species were preloaded. The report requires matching covered pixels and fragments in both directions. The initial pass before widening and tilting the lateral fans is archived in initial.json and initial-area.json.

## Integration

Warcamp compared 3324 tree positions and species plus 2259 colliders. Positions, collision fingerprints, blocked navigation cells and costs matched the original in all three previews. Local checks cannot establish multiplayer synchronization or physical mobile performance. Both remain required alongside art approval before release.

## Reproduction

Run node tools/oak5-author.mjs and node tools/ironwood-atlas.mjs --v5. Serve the project with node node_modules/vite/bin/vite.js --config tools/crown-vite.mjs --port 5792 --host 127.0.0.1. Run node tools/oak5-modules.mjs and inspect the branch plates before assembly. Run node tools/oak4.mjs TASK --v5 for area, bake, all, gpu, stand, bench and trial separately. Set OAK_V5=yes for node tools/botanical-camp.mjs 5A 5B 5C before. Run node tools/oak5-report.mjs, node tools/oak5-sheets.mjs and python tools/oak5-package.py.
