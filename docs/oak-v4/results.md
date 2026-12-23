# Ironwood Oak V4 · Art and rendering review

[Open the gallery](index.html) · [Lineup](comparison.png) · [Presentation](presentation.png) · [Raw forest trials](bench.json) · [One-change trials](trial.json)

The oak is a local opt-in. Use play.html?camp&oakV4=A, play.html?camp&oakV4=B or play.html?camp&oakV4=C. Earlier selections botanicalV2=oak and botanicalV3=oak remain available. Removing the new flag restores the previous selection. legacyTree=oak takes priority over all three.

## Three options under matching conditions

All six studio models use seed 66, a 9.8 m displayed height, fixed 13.84 m orthographic framing, camera distance 32 m, identical sun, skylight, renderer exposure, background and 1,000 × 1,000 resolution. The concept is cropped from the supplied painting. Its original lighting and perspective remain intact. The studio bed is optional scenery. The canopy light gradient uses the eight supplied colors.

The 1,000-tree stands use the same sequence and transforms as the V2 and V3 trials. The mixed stand cycles oak, broad, birch, maple, pine, fir, wisteria and cedar. Only the oak changes among V2, V3 and the three V4 trials. Original uses the original library throughout. The mixed stands hold 125 oaks.

| Model | Oak layers | Mixed layers | Mixed draws | Mixed triangles | Visible crown vs V3 |
| --- | --- | --- | --- | --- | --- |
| Original | 14.74 | 10.36 | 50 | 165,634 | — |
| V2 | 20.29 | 16.79 | 50 | 359,452 | -11.3% |
| V3 | 20.71 | 17.17 | 50 | 319,432 | 0.0% |
| V4A | 17.85 | 16.21 | 50 | 314,056 | 15.6% |
| V4B | 18.07 | 16.52 | 50 | 317,818 | 12.0% |
| V4C | 16.23 | 15.77 | 50 | 310,082 | 6.2% |

### What the trials show

All three keep the 50-draw limit and the preferred 320,000-triangle ceiling in the mixed stand. None reaches 12–14 layers. A is the only option within the 15–25% range on the eight-view coverage proxy. B has the largest overhead projection and the clearest grouped edge leaves. C minimizes both triangle count and masked overlap, with less visible leaf separation on the compact mesh. The painting still has less regular shoulders and a more irregular root line.

On B, restoring buried surfaces takes the oak-only proxy from 18.07 to 20.03 layers. Enabling two-sided surfaces raises it to 28.39. Restoring two crossed distant planes raises it to 19.25. Removing the sculpted blades reduces it to 16.78 and loses detail on the edges. The shadow-camera proxy falls from 6.67 to 4.24 on compact. The seven non-oak species in the mixed test are unchanged from the botanical comparison and contribute to the remaining cost.

The two mixed-stand median GPU times in milliseconds were A 2.70 and 7.02, B 7.37 and 7.23, C 7.33 and 7.30. V3 recorded 0.44 and 8.48. These swings make a speed ranking unreliable. The overdraw and triangle counts were stable across repeats.

### Shape and coverage

The coverage study isolates foliage by removing the wood index range. It counts alpha-tested pixels in eight 640 × 640 orthographic projections at 45° intervals. The overhead projection is recorded separately. This does not measure physical volume, softness, or perceived depth. All V4 designs use ten principal crowns. Smaller clusters fill selected seams. V4A emphasizes round shoulders, V4B uses the most folded blades in directional groups, and V4C relies on continuous painted surfaces.

| Model | Near triangles | Mean canopy px | Overhead px | Change vs V3 |
| --- | --- | --- | --- | --- |
| V2 | 8575 | 82551.3 | 159551 | -11.3% |
| V3 | 11329 | 93072.6 | 183002 | 0.0% |
| V4A | 10793 | 107621.1 | 182014 | 15.6% |
| V4B | 12054 | 104284.5 | 195148 | 12.0% |
| V4C | 9206 | 98815.8 | 164840 | 6.2% |

### Performance and interpretation

ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Laptop GPU (0x00002860) Direct3D11 vs_5_0 ps_5_0, D3D11). The WebGL2 test uses an 800 × 450 buffer, 55° perspective, eye at (0,6,0) looking at (0,4,−42) and 1,024² shadow map. Models run in forward and reverse order with 15 warm-up and 80 timed frames per setting. CPU measures submission. GPU medians and p95 use available non-disjoint elapsed-time queries. The two repeats are shown separately. Driver and browser variance is large. No general speedup is established.

Masked layers count surviving raster samples per covered pixel with depth rejection disabled. Raw layers skip the alpha test. Counts saturate at 255. The light column repeats the masked proxy using the directional shadow camera and caster tiers in the same 800 × 450 analysis buffer. It is a proxy for shadow overlap, not GPU time for the shadow pass. The performance rows with shadows enabled include actual shadow rendering.

The final distant oak uses one upright portrait baked from the near tree for each habit and season. Its orientation refreshes on vegetation sorts, so it has less parallax and can turn in small increments. Moving the camera incurs extra matrix writes compared with the stationary trials. The compact profile uses the second mesh, reduced sheets and a single casting tier. Hardware testing remains open. Root tips curve below ground, using existing slope-dependent burial. Individual roots do not resample the terrain. Branch collars and bark ridges blend visually but are not a watertight union.

### Matched stands

| Stand | Option | Shadows | Draws | Triangles | KiB | Covered px | Raw / masked | Light | CPU ms p50 / p95 | GPU ms p50 / p95 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Oak | Original | Off | 6 | 120243 | 339.07 | 161682 | 14.74 / 14.74 | — | 0.500 / 0.800 | 0.183 / 0.229 |
| Oak | Original | On | 8 | 165703 | 339.07 | 161682 | 14.74 / 14.74 | 4.77 | 0.500 / 0.900 | 0.224 / 4.252 |
| Oak | V2 | Off | 6 | 511308 | 351.03 | 177112 | 28.24 / 20.29 | — | 0.500 / 0.900 | 0.364 / 4.094 |
| Oak | V2 | On | 8 | 647731 | 351.03 | 177112 | 28.24 / 20.29 | 8.07 | 0.300 / 0.500 | 0.380 / 4.193 |
| Oak | V3 | Off | 6 | 155142 | 427.23 | 164958 | 34.16 / 20.71 | — | 0.300 / 0.500 | 0.222 / 4.166 |
| Oak | V3 | On | 8 | 294779 | 427.23 | 164958 | 34.16 / 20.71 | 13.60 | 0.400 / 0.600 | 0.285 / 4.283 |
| Oak | V4A | Off | 6 | 133842 | 345.56 | 179348 | 26.09 / 17.85 | — | 0.300 / 0.500 | 1.018 / 4.487 |
| Oak | V4A | On | 8 | 259931 | 345.56 | 179348 | 26.09 / 17.85 | 5.97 | 0.400 / 0.500 | 3.295 / 6.460 |
| Oak | V4B | Off | 6 | 144177 | 386.10 | 178145 | 26.78 / 18.07 | — | 0.300 / 0.500 | 0.212 / 4.173 |
| Oak | V4B | On | 8 | 280601 | 386.10 | 178145 | 26.78 / 18.07 | 6.67 | 0.300 / 0.500 | 0.285 / 4.185 |
| Oak | V4C | Off | 6 | 123307 | 292.83 | 178346 | 24.66 / 16.23 | — | 0.300 / 0.600 | 1.029 / 4.457 |
| Oak | V4C | On | 8 | 238861 | 292.83 | 178346 | 24.66 / 16.23 | 5.32 | 0.300 / 0.700 | 0.278 / 4.376 |
| Oak | V4C | Off | 6 | 123307 | 292.83 | 178346 | 24.66 / 16.23 | — | 0.300 / 0.500 | 0.193 / 4.236 |
| Oak | V4C | On | 8 | 238861 | 292.83 | 178346 | 24.66 / 16.23 | 5.32 | 0.300 / 0.400 | 0.266 / 4.229 |
| Oak | V4B | Off | 6 | 144177 | 386.10 | 178145 | 26.78 / 18.07 | — | 0.300 / 0.400 | 0.217 / 4.232 |
| Oak | V4B | On | 8 | 280601 | 386.10 | 178145 | 26.78 / 18.07 | 6.67 | 0.300 / 0.600 | 1.054 / 4.202 |
| Oak | V4A | Off | 6 | 133842 | 345.56 | 179348 | 26.09 / 17.85 | — | 0.300 / 0.400 | 0.185 / 4.173 |
| Oak | V4A | On | 8 | 259931 | 345.56 | 179348 | 26.09 / 17.85 | 5.97 | 0.300 / 0.600 | 0.252 / 4.265 |
| Oak | V3 | Off | 6 | 155142 | 427.23 | 164958 | 34.16 / 20.71 | — | 0.400 / 0.600 | 0.241 / 4.132 |
| Oak | V3 | On | 8 | 294779 | 427.23 | 164958 | 34.16 / 20.71 | 13.60 | 0.300 / 0.700 | 0.309 / 4.327 |
| Oak | V2 | Off | 6 | 511308 | 351.03 | 177112 | 28.24 / 20.29 | — | 0.300 / 0.400 | 0.432 / 4.184 |
| Oak | V2 | On | 8 | 647731 | 351.03 | 177112 | 28.24 / 20.29 | 8.07 | 0.900 / 1.100 | 4.547 / 8.659 |
| Oak | Original | Off | 6 | 120243 | 339.07 | 161682 | 14.74 / 14.74 | — | 0.800 / 1.000 | 0.194 / 7.768 |
| Oak | Original | On | 8 | 165703 | 339.07 | 161682 | 14.74 / 14.74 | 4.77 | 0.900 / 1.200 | 0.155 / 4.367 |
| Mixed | Original | Off | 37 | 120050 | 2092.30 | 154074 | 10.36 / 10.36 | — | 1.800 / 2.200 | 0.143 / 4.219 |
| Mixed | Original | On | 50 | 165634 | 2092.30 | 154074 | 10.36 / 10.36 | 3.26 | 2.000 / 2.300 | 0.174 / 4.236 |
| Mixed | V2 | Off | 37 | 298022 | 1521.86 | 166665 | 22.58 / 16.79 | — | 2.100 / 2.600 | 0.389 / 3.928 |
| Mixed | V2 | On | 50 | 359452 | 1521.86 | 166665 | 22.58 / 16.79 | 5.58 | 2.400 / 2.900 | 0.439 / 4.052 |
| Mixed | V3 | Off | 37 | 256872 | 1598.06 | 165235 | 23.43 / 17.17 | — | 2.100 / 2.600 | 0.391 / 4.233 |
| Mixed | V3 | On | 50 | 319432 | 1598.06 | 165235 | 23.43 / 17.17 | 6.52 | 2.500 / 2.800 | 0.441 / 3.843 |
| Mixed | V4A | Off | 37 | 253704 | 1516.39 | 172416 | 21.59 / 16.21 | — | 2.000 / 2.700 | 3.715 / 5.858 |
| Mixed | V4A | On | 50 | 314056 | 1516.39 | 172416 | 21.59 / 16.21 | 5.23 | 2.400 / 3.000 | 2.702 / 5.226 |
| Mixed | V4B | Off | 37 | 255585 | 1556.93 | 170095 | 22.11 / 16.52 | — | 2.300 / 2.800 | 6.888 / 8.064 |
| Mixed | V4B | On | 50 | 317818 | 1556.93 | 170095 | 22.11 / 16.52 | 5.34 | 2.600 / 3.300 | 7.368 / 8.326 |
| Mixed | V4C | Off | 37 | 251717 | 1463.66 | 171936 | 21.20 / 15.77 | — | 2.200 / 2.900 | 4.853 / 7.820 |
| Mixed | V4C | On | 50 | 310082 | 1463.66 | 171936 | 21.20 / 15.77 | 5.14 | 2.700 / 3.400 | 7.326 / 7.850 |
| Mixed | V4C | Off | 37 | 251717 | 1463.66 | 171936 | 21.20 / 15.77 | — | 2.300 / 3.300 | 6.803 / 7.791 |
| Mixed | V4C | On | 50 | 310082 | 1463.66 | 171936 | 21.20 / 15.77 | 5.14 | 2.700 / 3.500 | 7.300 / 7.865 |
| Mixed | V4B | Off | 37 | 255585 | 1556.93 | 170095 | 22.11 / 16.52 | — | 2.400 / 3.000 | 2.286 / 7.714 |
| Mixed | V4B | On | 50 | 317818 | 1556.93 | 170095 | 22.11 / 16.52 | 5.34 | 2.800 / 3.400 | 7.228 / 7.836 |
| Mixed | V4A | Off | 37 | 253704 | 1516.39 | 172416 | 21.59 / 16.21 | — | 2.300 / 2.900 | 5.226 / 7.693 |
| Mixed | V4A | On | 50 | 314056 | 1516.39 | 172416 | 21.59 / 16.21 | 5.23 | 2.700 / 3.100 | 7.025 / 7.755 |
| Mixed | V3 | Off | 37 | 256872 | 1598.06 | 165235 | 23.43 / 17.17 | — | 2.400 / 2.900 | 7.866 / 8.838 |
| Mixed | V3 | On | 50 | 319432 | 1598.06 | 165235 | 23.43 / 17.17 | 6.52 | 2.800 / 3.400 | 8.482 / 8.901 |
| Mixed | V2 | Off | 37 | 298022 | 1521.86 | 166665 | 22.58 / 16.79 | — | 2.300 / 2.700 | 5.652 / 10.321 |
| Mixed | V2 | On | 50 | 359452 | 1521.86 | 166665 | 22.58 / 16.79 | 5.58 | 2.800 / 3.300 | 8.592 / 10.017 |
| Mixed | Original | Off | 37 | 120050 | 2092.30 | 154074 | 10.36 / 10.36 | — | 1.900 / 2.400 | 0.222 / 8.705 |
| Mixed | Original | On | 50 | 165634 | 2092.30 | 154074 | 10.36 / 10.36 | 3.26 | 2.200 / 2.600 | 0.285 / 8.761 |

Each diagnostic changes one part of B except compact, which is a combined mobile preset. allFaces restores buried surfaces and hidden leaf geometry. allShoots restores internal shoots. rectangle uses full-width margins around the leaf atlas. noLeaves removes individual folded blades. twoSided disables culling. crossed restores V3-style crossed portraits. solid bypasses alpha testing and fills all holes, so its visual coverage changes. nearCaster disables the second casting tier. Compact uses the smaller sheets and mesh with one caster tier. The geometry KiB sum counts per-level buffers. Texture and instance memory are separate.

### Isolated changes on V4B

| Stand | Option | Shadows | Draws | Triangles | KiB | Covered px | Raw / masked | Light | CPU ms p50 / p95 | GPU ms p50 / p95 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Oak | V4B | On | 8 | 280601 | 386.10 | 178145 | 26.78 / 18.07 | 6.67 | 1.700 / 2.500 | 0.246 / 10.783 |
| Oak | allFaces | On | 8 | 309139 | 424.71 | 178372 | 29.14 / 20.03 | 7.94 | 1.300 / 1.800 | 0.258 / 10.850 |
| Oak | allShoots | On | 8 | 288465 | 398.40 | 178178 | 26.90 / 18.19 | 6.72 | 1.200 / 1.700 | 0.247 / 10.849 |
| Oak | rectangle | On | 8 | 280601 | 386.10 | 178149 | 27.65 / 18.09 | 6.70 | 1.100 / 1.600 | 0.246 / 10.800 |
| Oak | noLeaves | On | 8 | 244729 | 284.35 | 175685 | 24.85 / 16.78 | 5.28 | 1.100 / 1.600 | 0.233 / 10.651 |
| Oak | twoSided | On | 8 | 280601 | 386.10 | 180041 | 38.31 / 28.39 | 10.24 | 1.200 / 1.700 | 7.828 / 11.201 |
| Oak | crossed | On | 8 | 288353 | 386.24 | 177906 | 31.16 / 19.25 | 6.67 | 1.100 / 1.500 | 0.264 / 10.775 |
| Oak | solid | On | 8 | 280601 | 386.10 | 186546 | 26.78 / 26.78 | 7.48 | 1.000 / 1.500 | 0.213 / 10.620 |
| Oak | nearCaster | On | 7 | 204447 | 386.10 | 178145 | 26.78 / 18.07 | 6.47 | 1.000 / 1.500 | 0.212 / 10.905 |
| Oak | compact | On | 7 | 113197 | 153.34 | 172672 | 26.03 / 17.61 | 4.24 | 1.000 / 1.300 | 0.176 / 10.401 |
| Oak | compact | On | 7 | 113197 | 153.34 | 172672 | 26.03 / 17.61 | 4.24 | 0.900 / 1.300 | 0.177 / 10.363 |
| Oak | nearCaster | On | 7 | 204447 | 386.10 | 178145 | 26.78 / 18.07 | 6.47 | 0.900 / 1.100 | 0.210 / 10.692 |
| Oak | solid | On | 8 | 280601 | 386.10 | 186546 | 26.78 / 26.78 | 7.48 | 1.000 / 1.200 | 0.214 / 10.790 |
| Oak | crossed | On | 8 | 288353 | 386.24 | 177906 | 31.16 / 19.25 | 6.67 | 1.000 / 1.100 | 0.275 / 10.684 |
| Oak | twoSided | On | 8 | 280601 | 386.10 | 180041 | 38.31 / 28.39 | 10.24 | 1.000 / 1.300 | 10.143 / 10.990 |
| Oak | noLeaves | On | 8 | 244729 | 284.35 | 175685 | 24.85 / 16.78 | 5.28 | 1.000 / 1.200 | 0.234 / 10.606 |
| Oak | rectangle | On | 8 | 280601 | 386.10 | 178149 | 27.65 / 18.09 | 6.70 | 1.000 / 1.300 | 0.256 / 10.673 |
| Oak | allShoots | On | 8 | 288465 | 398.40 | 178178 | 26.90 / 18.19 | 6.72 | 1.000 / 1.700 | 0.253 / 10.695 |
| Oak | allFaces | On | 8 | 309139 | 424.71 | 178372 | 29.14 / 20.03 | 7.94 | 1.000 / 1.200 | 0.264 / 10.898 |
| Oak | V4B | On | 8 | 280601 | 386.10 | 178145 | 26.78 / 18.07 | 6.67 | 1.000 / 1.300 | 0.248 / 10.717 |

### Shared materials

The desktop pair uses a 2,048² foliage and bark sheet plus a 2,048 × 1,024 silhouette atlas. Compact halves both dimensions. Estimated decoded RGBA8 memory with mipmaps is 32 MiB desktop or 8 MiB compact for one active design. WebP reduces transferred bytes. These figures exclude driver overhead.

- oak4-2048.webp · 701.22 KiB
- oak4-1024.webp · 274.69 KiB
- oak4-A-2048.webp · 221.67 KiB
- oak4-A-1024.webp · 77.25 KiB
- oak4-B-2048.webp · 229.90 KiB
- oak4-B-1024.webp · 78.41 KiB
- oak4-C-2048.webp · 208.38 KiB
- oak4-C-1024.webp · 74.54 KiB

### Gameplay checks

All three preview builds matched the default Warcamp for 2256 collider bounds, navigation cells, movement costs and 3324 vegetation placements. The Footbridge camera looks along the existing crossing at (116, −40). Time-of-day and first-person studies use an existing woodline near (−35, −105). No scenery was moved to clear those views. The 1,000-tree grove is a separate controlled scene.

The TypeScript check, production build and 51 focused tests passed. The full project suite was not rerun. The gallery includes WebGPU studio checks, WebGL2 field captures and emulated mobile settings. Physical mobile, networked multiplayer, sustained WebGPU performance and artistic approval are outstanding.

### Reproduce

Run Vite on 127.0.0.1 port 5792 with tools/crown-vite.mjs. Run node tools/ironwood-atlas.mjs --v4 and node tools/oak4.mjs bake. Run tools/oak4.mjs with all, gpu, area and stand. With OAK_V4=yes run node tools/botanical-camp.mjs before A B C. Run node tools/oak4.mjs bench and then trial on an idle machine. Regenerate the gallery with node tools/oak4-report.mjs, node tools/oak4-sheets.mjs and python tools/oak4-package.py. Files prefixed first- record the previous crown layout.
