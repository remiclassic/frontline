# Pink flowering wisteria · V1 rendering study

Review only. No changes to game assets or production selection.

| Representation | Triangles | Packed mesh bytes |
| --- | --- | --- |
| Approved master | 99413 | GLB |
| Gameplay | 8916 | 224464 |
| Medium | 3535 | 120866 |
| Mobile | 3317 | 114230 |
| Forest | 20 | Generated |
| Far / horizon | 8 | Generated |

The approved GLB remains intact. The bake ranks whole leaf blades using 60 directions, simplifies trunk geometry and retains all 44 racemes on paired crossed cards. The shared atlas contains 88 separate raceme projections, 241 crown blossoms and 60 folded spray stamps. Their colors come from the original mesh. Flower depth is reduced at close range. The tree uses the Ironwood painted shader with a 3072 × 2048 desktop atlas and a 1536 × 1024 compact atlas.

At distance, each instance selects one of 16 azimuths using the source rotation. The forest uses a shallow relief mesh and a 2048² sheet. The far bands and compact portraits use a 1024² sheet. Angular hysteresis and a 1.5 m distance margin reduce switching. The night tint follows the V8 setting. Desktop portraits use 42% of the original linear intensity when the adjacent 3D band casts shadows. Compact uses an unshaded portrait because its medium band does not cast. The projected ground shadow still ends at the caster boundary. Distant shading is baked and local light changes, angular jumps or steep viewing angles may still be visible.

## Silhouette checks

| View | Compared with | Mean overlap | Worst overlap | Area vs master | Luma vs master |
| --- | --- | --- | --- | --- | --- |
| Gameplay | Master | 94.32% | 92.69% | 98.80% | 101.13% |
| Medium | Gameplay | 96.51% | 95.35% | 97.67% | 97.84% |
| Forest | Medium | 87.81% | 80.42% | 98.06% | 100.97% |
| Far | Forest | 97.94% | 97.30% | 98.94% | 100.19% |
| Mobile | Gameplay | 95.96% | 94.61% | 97.31% | 99.48% |

The studio comparisons use shadows off. 32 headings spaced by 11.25° include views between atlas samples. Orthographic captures at 384² use the same scale and studio rig, with a screen RGB distance threshold of 29 from the backdrop. Overlap is intersection divided by union. Area and luma are averages of per-view ratios. The GLB is rendered with the game shader for comparison. The legacy tree is fitted separately only in studio images.

## Controlled trials

ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Laptop GPU (0x00002860) Direct3D11 vs_5_0 ps_5_0, D3D11)

| Profile | Scene | Shadows | Model | Calls | Triangles | Masked layers | CPU p50 ms | GPU p50 ms | GPU p95 ms | GPU samples |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Desktop | Mixed | On | Legacy | 50 | 164190 | 8.00 | 1.10 / 1.10 | 0.22 / 0.23 | 0.25 / 0.24 | 80 / 80 |
| Desktop | Mixed | On | V1 | 50 | 167930 | 9.82 | 1.00 / 1.10 | 3.73 / 0.26 | 7.27 / 0.29 | 80 / 80 |
| Desktop | Mixed | Off | Legacy | 37 | 119238 | 8.00 | 0.80 / 1.10 | 4.07 / 0.20 | 6.98 / 0.24 | 80 / 80 |
| Desktop | Mixed | Off | V1 | 37 | 114142 | 9.82 | 1.00 / 1.10 | 0.22 / 0.33 | 0.79 / 3.53 | 80 / 80 |
| Desktop | Wisteria | On | Legacy | 8 | 300843 | 15.68 | 0.60 / 0.50 | 0.29 / 0.29 | 4.13 / 4.35 | 80 / 80 |
| Desktop | Wisteria | On | V1 | 8 | 283589 | 18.48 | 0.60 / 0.50 | 0.50 / 0.39 | 4.26 / 4.13 | 80 / 80 |
| Desktop | Wisteria | Off | Legacy | 6 | 213543 | 15.68 | 0.60 / 0.40 | 0.24 / 0.24 | 4.12 / 4.31 | 80 / 80 |
| Desktop | Wisteria | Off | V1 | 6 | 147099 | 18.48 | 0.60 / 0.50 | 0.25 / 2.76 | 4.10 / 6.22 | 80 / 80 |
| Compact | Mixed | On | Legacy | 42 | 118075 | 7.77 | 0.80 / 1.00 | 0.17 / 0.16 | 0.19 / 0.18 | 80 / 80 |
| Compact | Mixed | On | V1 | 42 | 107845 | 9.06 | 0.70 / 0.80 | 0.19 / 0.19 | 0.21 / 0.22 | 80 / 80 |
| Compact | Mixed | Off | Legacy | 37 | 112052 | 7.77 | 0.70 / 0.80 | 4.08 / 4.27 | 7.35 / 7.14 | 80 / 80 |
| Compact | Mixed | Off | V1 | 37 | 101205 | 9.06 | 0.70 / 0.60 | 0.18 / 0.17 | 4.03 / 0.52 | 80 / 80 |
| Compact | Wisteria | On | Legacy | 7 | 223443 | 15.63 | 0.60 / 0.40 | 0.26 / 0.39 | 4.12 / 4.43 | 80 / 80 |
| Compact | Wisteria | On | V1 | 7 | 130021 | 17.21 | 0.50 / 0.50 | 0.23 / 0.23 | 4.24 / 4.28 | 80 / 80 |
| Compact | Wisteria | Off | Legacy | 6 | 209943 | 15.63 | 1.00 / 0.50 | 0.25 / 0.35 | 0.33 / 4.10 | 80 / 80 |
| Compact | Wisteria | Off | V1 | 6 | 113436 | 17.21 | 0.50 / 0.50 | 0.78 / 0.21 | 3.81 / 4.22 | 80 / 80 |

Chrome WebGL2, 800 × 450, 55° vertical field of view. Camera (0,6,0) aimed at (0,4,−42). Directional light (−12,30,−2), target (0,0,−18), 1024² shadow map. The same 1,000 positions and rotations are used for pure wisteria and mixed scenes. Mixed has 125 of each species including wisteria. Only wisteria changes within a pair. Legacy is the existing treeLevels wisteria with seed 66. The 99,413-triangle art master is a visual reference and was not instanced 1,000 times.

Each scene uses Legacy, V1, V1, Legacy order. Shadows off then on, 15 warmup frames and 80 measured frames each. Desktop uses two shadow bands and compact one. Timing pairs show separate runs. CPU measures submission and GPU uses disjoint timer queries. Masked layers count material-mask fragments per covered pixel with depth rejection disabled and a 255-layer cap. This is a coverage diagnostic. Raw JSON contains totals, shadow-view counts, percentiles and frame intervals.

Compact is a desktop simulation. The studio loads both profiles. The individual timing scenes load only their own V1 profile. The measurements exclude loading and do not establish device memory cost. The video is an offline render. No physical phone, multiplayer or Warcamp validation.

## Repeat

From the project root start node tools/oak8-stage.mjs. In a second terminal run node tools/wist-bake.mjs, then node tools/wist.mjs once per argument in order — bake, plates, audit, stand, gpu, bench, mobile, video. Finish with node tools/wist-report.mjs. Requires the approved wisteria GLB, Stage C paint sheet, project dependencies, Chrome, Playwright Core and FFmpeg.
