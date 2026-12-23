# Crownpine • performance review

Desktop Chrome WebGL2 on ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Laptop GPU (0x00002860) Direct3D11 vs_5_0 ps_5_0, D3D11). Measurements are short headless samples. Browser scheduling, other activity and shader warmup affect the tails. Forward slash columns give median, p95 and p99 in milliseconds. CPU measures JS render submission, including any driver waits. GPU timing uses available non-disjoint timer samples. Frame time includes browser pacing. Raw [synthetic](bench.json) and [map](map.json) results include all rows.

## Generated Valley woodland

The game generated 6153 five-level instances. Both passes used the same 3718 evergreen slots, existing transforms, LOD membership, shadows and camera. The review harness temporarily assigned all pine, fir, cedar, snowpine and larch batches a fir or Crownpine template. The live map stays unchanged. Counts reflect instances in submitted batches and may include hidden or offscreen trees. Frustum bounds are those of the source groups. This comparison measures static rendering, excluding gameplay simulation. 20 warmup and 60 measured frames per pass.

| Model | Submitted / evergreen | Calls | Triangles | CPU | GPU | Frame |
|---|---:|---:|---:|---|---|---|
| fir | 2324 / 1386 | 152 | 676367 | 3.80 / 6.90 / 7.00 | 2.85 / 4.20 / 4.20 | 4.20 / 8.40 / 12.40 |
| crownpine | 2324 / 1386 | 152 | 850040 | 2.90 / 4.00 / 4.80 | 4.97 / 16.75 / 16.75 | 8.20 / 16.70 / 20.80 |

## Matched density sweep

800 × 450, 55° field of view. Each wedge uses an identical instanced placement and the regular VegLod distance selector. Shadow rows enable casting on the first two levels with one 1024² directional map. 15 warmup and 80 measured frames. Setup measures template creation and batch setup in milliseconds, excluding network, texture decoding and initial shader compilation. Counts include the shadow pass when enabled.

| Submitted | Model | Cast | Calls | Triangles | Setup | CPU | GPU | Frame |
|---:|---|---|---:|---:|---:|---|---|---|
| 1 | fir | no | 2 | 1456 | 22.40 | 0.90 / 6.10 / 46.80 | 0.07 / 3.34 / 6.44 | 4.20 / 22.90 / 45.60 |
| 1 | fir | yes | 3 | 2911 | 22.40 | 0.80 / 6.30 / 22.70 | 0.08 / 4.27 / 8.06 | 4.20 / 16.70 / 29.70 |
| 1 | crownpine | no | 2 | 4785 | 14.50 | 0.80 / 3.20 / 7.30 | 0.08 / 0.10 / 3.48 | 4.20 / 14.80 / 28.30 |
| 1 | crownpine | yes | 3 | 9569 | 14.50 | 0.80 / 4.00 / 8.90 | 0.09 / 3.89 / 4.24 | 4.20 / 15.50 / 31.20 |
| 25 | fir | no | 3 | 28216 | 11.10 | 0.60 / 1.60 / 7.10 | 0.10 / 4.16 / 5.86 | 4.20 / 12.20 / 66.60 |
| 25 | fir | yes | 5 | 56431 | 11.10 | 0.70 / 3.10 / 7.80 | 0.12 / 4.00 / 4.32 | 4.20 / 10.20 / 35.80 |
| 25 | crownpine | no | 3 | 67601 | 29.60 | 0.50 / 2.20 / 2.70 | 0.09 / 4.10 / 5.67 | 4.20 / 8.70 / 20.80 |
| 25 | crownpine | yes | 5 | 135201 | 29.60 | 0.50 / 3.60 / 22.20 | 0.12 / 4.07 / 4.85 | 4.20 / 13.30 / 28.50 |
| 100 | fir | no | 4 | 47539 | 6.80 | 0.60 / 3.20 / 6.20 | 0.30 / 3.23 / 4.89 | 4.20 / 8.80 / 24.00 |
| 100 | fir | yes | 6 | 82036 | 6.80 | 0.70 / 2.10 / 3.80 | 0.13 / 3.49 / 4.81 | 4.20 / 9.50 / 11.90 |
| 100 | crownpine | no | 4 | 128591 | 59.90 | 0.70 / 3.30 / 18.30 | 0.24 / 4.29 / 6.17 | 4.20 / 11.30 / 16.50 |
| 100 | crownpine | yes | 6 | 209295 | 59.90 | 0.70 / 2.60 / 5.50 | 0.15 / 4.25 / 4.43 | 4.20 / 10.90 / 12.60 |
| 500 | fir | no | 5 | 88258 | 10.40 | 0.70 / 2.60 / 6.60 | 0.12 / 3.98 / 7.19 | 4.20 / 11.00 / 62.10 |
| 500 | fir | yes | 7 | 122755 | 10.40 | 0.60 / 1.40 / 2.20 | 0.41 / 3.64 / 3.95 | 4.20 / 8.20 / 13.10 |
| 500 | crownpine | no | 5 | 277755 | 38.20 | 0.60 / 2.60 / 5.40 | 0.39 / 3.59 / 5.51 | 4.20 / 7.30 / 36.80 |
| 500 | crownpine | yes | 7 | 358459 | 38.20 | 0.70 / 2.90 / 6.00 | 0.17 / 3.89 / 6.77 | 4.20 / 9.00 / 14.70 |
| 1000 | fir | no | 6 | 107138 | 6.50 | 0.80 / 2.50 / 6.90 | 0.13 / 3.44 / 4.53 | 4.20 / 10.10 / 20.90 |
| 1000 | fir | yes | 8 | 141635 | 6.50 | 0.70 / 3.60 / 6.30 | 0.49 / 3.23 / 8.14 | 4.20 / 13.00 / 15.00 |
| 1000 | crownpine | no | 6 | 345150 | 10.90 | 0.60 / 1.50 / 2.50 | 0.42 / 4.23 / 13.26 | 4.20 / 14.20 / 91.70 |
| 1000 | crownpine | yes | 8 | 425854 | 10.90 | 0.60 / 2.30 / 91.80 | 1.33 / 7.11 / 10.53 | 4.20 / 14.50 / 91.90 |

## Cost and rollout

One five-level template uses 190,371 bytes for fir and 279,738 bytes for Crownpine including indices, before cache copies, instance arrays or driver overhead. The new 512² wash atlas adds about 1.33 MiB assuming RGBA8 and mipmaps. The garden references the Armory atlas and is excluded from forest tests. GPU allocation and full cold startup times were not measured.

The Crownpine has more geometry in every distance band. The original fir uses 189 and 38 triangles at levels 2 and 3. Crownpine uses 694 and 138. Those two levels alone account for 191,790 extra main-pass triangles at 1,000 instances (238 × 505 + 716 × 100). The largest measurable regression is GPU work, with unchanged draw counts. The test does not isolate the shader cost from the added geometry. At 1,000 instances, the five levels contain 5, 26, 238, 716, 15 trees respectively. The per-level batches preserve the original draw structure. Level 3 uses four boughs per whorl and level 4 uses a 31-triangle proxy. Inspect [the model transitions](lod-sheet.png) for the abrupt simplification near the horizon. The benchmark is static and does not quantify popping in motion.

Keep the pilot confined to Warcamp. The measured cost and lack of physical mobile data leave a forest rollout unapproved. WebGPU and touch-emulation checks are visual smoke tests only.
