# Ironwood Oak V3 · Review measurements

[Visual review](index.html) · [Comparison](comparison.png) · [Foliage studies](prototypes.png) · [Illustrated leaf sheet](leaves.png)

Preview with play.html?camp&botanicalV3=oak. Omit the parameter to restore defaults. Use botanicalV2=oak or botanical=oak to view earlier studies. The legacyTree=oak override has priority over all three. V3 is confined to oak.

## Decision record

Keep the woodland plan in review. At 1,000 trees, masked layers changed from 16.79 to 17.17 for the mixed stand and from 20.29 to 20.71 for the oak-only stand. The mixed target of 12 to 14 remains open. Mixed draw calls stayed at 50 with shadows. Triangle counts fell but the mixed geometry footprint rose. The two V3 median GPU samples for the mixed stand, 0.424 and 0.423 ms, fall within the range of the two V2 medians, 0.385 to 0.473 ms. There is no established frame-time gain.

The first full V3 oak-only stand reached 40.27 layers. Reorienting leaf faces reduced that to 23.82. The middle-level bake measured 19.34, before the final widening of the outer clusters. The final oak-only screen coverage is about 6.9% below V2. The early bake preserves a detailed contour but sacrifices parallax. The depth prepass increased the single-species draw count from 8 to 13 and was left out. The mobile configuration retains only the nearest caster tier.

TypeScript, the production build and 45 focused tests passed. The full project suite was not rerun for V3. The prior five baseline failures tracked during V2 remain outside this oak-only review.

## A and B · Foliage laboratory

Each row uses 100 identical instanced modules, the same rotations, camera, 800 × 450 buffer and key light. The same 2048² texture is shared across prototype variants. Each timed run uses 12 warm-up and 64 sample frames. GPU times are medians of available non-disjoint WebGL2 timer queries in milliseconds. Coverage is counted in pixels. Compare raw layers with masked layers to see the effect of transparent space.

| Module | Triangles each | Coverage | Raw | Masked | GPU run 1 | GPU run 2 | Atlas MiB |
|---|---:|---:|---:|---:|---:|---:|---:|
| A | 324 | 138229 | 2.401 | 2.101 | 0.086 | 0.092 | 21.33 |
| B | 96 | 197393 | 1.659 | 1.558 | 0.116 | 0.116 | 21.33 |
| C | 274 | 200627 | 2.772 | 2.574 | 0.209 | 0.223 | 21.33 |
| D | 252 | 237669 | 3.037 | 2.279 | 0.255 | 0.272 | 21.33 |
| fitted | 80 | 177270 | 1.549 | 1.477 | 0.649 | 0.132 | 21.33 |
| rectangle | 48 | 201071 | 2.097 | 1.601 | 0.131 | 0.132 | 21.33 |
| core | 94 | 184621 | 2.132 | 2.092 | 0.144 | 0.145 | 21.33 |
| master | 72 | 232217 | 2.255 | 2.026 | 0.600 | 0.145 | 21.33 |
| shell | 60 | 181938 | 1.643 | 1.542 | 0.117 | 0.117 | 21.33 |

B provided the best masked-layer count of A through D. A exposed bare twigs, C hid the center at a substantial overlap cost, and D provided a stronger underside. B and rectangle vary the geometry around the same six sprays. Core and fitted isolate the interior volume on the five-spray treatment. The first combined study is named master. The final outward-facing module is named shell in the data. It contains leaf surfaces, with no solid core. The study uses a central module. Satellite sprays face outward with fewer leaves.

## C through G · Model and materials

| Habit | Near | Compact | Middle | Far | Horizon |
|---|---:|---:|---:|---:|---:|
| Young | 8857 / 249.072 | 2624 / 74.875 | 16 / 1.109 | 16 / 1.109 | 16 / 1.109 |
| Mature | 11329 / 328.525 | 3192 / 95.375 | 16 / 1.109 | 16 / 1.109 | 16 / 1.109 |
| Broad | 11329 / 328.525 | 3192 / 95.375 | 16 / 1.109 | 16 / 1.109 | 16 / 1.109 |
| Slender | 9759 / 277.326 | 2836 / 82.297 | 16 / 1.109 | 16 / 1.109 | 16 / 1.109 |
| Dense | 11329 / 328.525 | 3192 / 95.375 | 16 / 1.109 | 16 / 1.109 | 16 / 1.109 |
| Elder | 11586 / 334.461 | 3260 / 97.141 | 16 / 1.109 | 16 / 1.109 | 16 / 1.109 |
| Windswept | 9759 / 277.326 | 2836 / 82.297 | 16 / 1.109 | 16 / 1.109 | 16 / 1.109 |
| Hero | 11586 / 334.461 | 3260 / 97.141 | 16 / 1.109 | 16 / 1.109 | 16 / 1.109 |

Each entry is triangles / KiB of indexed geometry. The nearest two levels remain three-dimensional. Starting at level 2, crossed views share the silhouette atlas and retain the main crown colors. They are season- and habit-specific, baked at seed 66. Individual seed differences disappear at this distance. Check oblique views, overhead angles and silhouette changes on hardware.

The flared rings, exposed roots and smaller forks use model-space ground contact plus the existing placement slope offset. They do not individually conform to terrain samples. The knot lip and branch collars are overlapping sculpted geometry. Clay reveals some intersections. The review-only flower bed is excluded from gameplay and performance captures.

| Sheet | WebP KiB | Estimated RGBA8 MiB with mips |
|---|---:|---:|
| ironwood-2048.webp | 592.467 | 21.333 |
| ironwood-1024.webp | 241.594 | 5.333 |
| ironwood-crowns-2048.webp | 223.521 | 10.667 |
| ironwood-crowns-1024.webp | 76.053 | 2.667 |

Texture memory is estimated from dimensions. WebP is transfer compression. The full oak pair is approximately 32 MiB decoded and the compact pair 8 MiB. This excludes driver overhead, instance buffers, unrelated species and renderer targets.

## H · Controlled trials

ANGLE (NVIDIA, NVIDIA GeForce RTX 4070 Laptop GPU (0x00002860) Direct3D11 vs_5_0 ps_5_0, D3D11). WebGL2, 800 × 450, 55° perspective from (0,6,0) looking at (0,4,−42), 1024² shadow map. The fixed sequence cycles oak, broad, birch, maple, pine, fir, wisteria and cedar. V1, V2 and V3 share the seven non-oak species. The original baseline uses the original library throughout. Each pass tests shadows off and on with 15 warm-up frames and 80 samples, then repeats in reverse model order.

Raw and masked layers are additive, depth-disabled sample counts per covered pixel. This measure includes wood, counts backfaces for double-sided materials and saturates at 255. It is not a measure of actual fragment time. CPU times measure submission. GPU p50 and p95 use available non-disjoint timer queries. Timing variation prevents a general speed claim.

### Final trials

| Stand | Count | Model | Shadows | Calls | Tris | KiB | Pixels | Raw / masked | CPU p50 / p95 | GPU p50 / p95 |
|---|---:|---|---|---:|---:|---:|---:|---|---|---|
| Mixed | 100 | Original | Off | 22 | 58383 | 2092.304 | 152376 | 7.099 / 7.099 | 0.500 / 0.800 | 0.154 / 4.220 |
| Mixed | 100 | Original | On | 35 | 103967 | 2092.304 | 152376 | 7.099 / 7.099 | 0.500 / 0.900 | 0.185 / 4.252 |
| Mixed | 100 | V1 | Off | 22 | 79414 | 1337.732 | 171527 | 16.173 / 11.662 | 0.500 / 1.000 | 0.791 / 4.613 |
| Mixed | 100 | V1 | On | 35 | 124755 | 1337.732 | 171527 | 16.173 / 11.662 | 0.500 / 1.100 | 0.329 / 4.232 |
| Mixed | 100 | V2 | Off | 22 | 105207 | 1521.859 | 164255 | 14.876 / 10.939 | 0.500 / 0.800 | 0.260 / 4.024 |
| Mixed | 100 | V2 | On | 35 | 166637 | 1521.859 | 164255 | 14.876 / 10.939 | 0.500 / 0.900 | 0.307 / 4.249 |
| Mixed | 100 | V3 | Off | 22 | 94257 | 1598.059 | 162793 | 15.325 / 11.506 | 0.500 / 0.900 | 0.757 / 4.432 |
| Mixed | 100 | V3 | On | 35 | 156817 | 1598.059 | 162793 | 15.325 / 11.506 | 0.500 / 0.800 | 0.330 / 0.338 |
| Mixed | 100 | V3 | Off | 22 | 94257 | 1598.059 | 162793 | 15.325 / 11.506 | 0.500 / 0.800 | 0.280 / 4.368 |
| Mixed | 100 | V3 | On | 35 | 156817 | 1598.059 | 162793 | 15.325 / 11.506 | 0.600 / 1.100 | 0.331 / 0.409 |
| Mixed | 100 | V2 | Off | 22 | 105207 | 1521.859 | 164255 | 14.876 / 10.939 | 0.400 / 0.800 | 0.711 / 5.411 |
| Mixed | 100 | V2 | On | 35 | 166637 | 1521.859 | 164255 | 14.876 / 10.939 | 0.500 / 0.600 | 0.309 / 0.371 |
| Mixed | 100 | V1 | Off | 22 | 79414 | 1337.732 | 171527 | 16.173 / 11.662 | 0.500 / 0.800 | 0.279 / 4.463 |
| Mixed | 100 | V1 | On | 35 | 124755 | 1337.732 | 171527 | 16.173 / 11.662 | 0.500 / 1.200 | 3.985 / 7.560 |
| Mixed | 100 | Original | Off | 22 | 58383 | 2092.304 | 152376 | 7.099 / 7.099 | 0.500 / 0.700 | 0.415 / 6.424 |
| Mixed | 100 | Original | On | 35 | 103967 | 2092.304 | 152376 | 7.099 / 7.099 | 0.500 / 0.800 | 0.203 / 4.417 |
| Mixed | 500 | Original | Off | 30 | 99610 | 2092.304 | 153930 | 9.361 / 9.361 | 0.400 / 0.800 | 0.201 / 4.196 |
| Mixed | 500 | Original | On | 43 | 145194 | 2092.304 | 153930 | 9.361 / 9.361 | 0.600 / 0.800 | 0.238 / 0.249 |
| Mixed | 500 | V1 | Off | 30 | 195226 | 1337.732 | 173777 | 21.105 / 15.695 | 0.500 / 0.700 | 3.974 / 7.692 |
| Mixed | 500 | V1 | On | 43 | 240567 | 1337.732 | 173777 | 21.105 / 15.695 | 0.600 / 1.000 | 0.568 / 0.660 |
| Mixed | 500 | V2 | Off | 30 | 242399 | 1521.859 | 166385 | 20.180 / 15.056 | 0.500 / 1.100 | 0.336 / 2.483 |
| Mixed | 500 | V2 | On | 43 | 303829 | 1521.859 | 166385 | 20.180 / 15.056 | 0.700 / 1.100 | 0.388 / 0.456 |
| Mixed | 500 | V3 | Off | 30 | 201249 | 1598.059 | 164984 | 21.019 / 15.411 | 0.500 / 0.800 | 0.335 / 4.274 |
| Mixed | 500 | V3 | On | 43 | 263809 | 1598.059 | 164984 | 21.019 / 15.411 | 0.600 / 1.000 | 0.390 / 4.148 |
| Mixed | 500 | V3 | Off | 30 | 201249 | 1598.059 | 164984 | 21.019 / 15.411 | 0.600 / 0.900 | 0.678 / 2.417 |
| Mixed | 500 | V3 | On | 43 | 263809 | 1598.059 | 164984 | 21.019 / 15.411 | 0.500 / 1.000 | 4.056 / 7.284 |
| Mixed | 500 | V2 | Off | 30 | 242399 | 1521.859 | 166385 | 20.180 / 15.056 | 0.500 / 0.900 | 0.339 / 0.406 |
| Mixed | 500 | V2 | On | 43 | 303829 | 1521.859 | 166385 | 20.180 / 15.056 | 0.600 / 1.000 | 0.393 / 4.150 |
| Mixed | 500 | V1 | Off | 30 | 195226 | 1337.732 | 173777 | 21.105 / 15.695 | 0.500 / 0.800 | 0.598 / 2.474 |
| Mixed | 500 | V1 | On | 43 | 240567 | 1337.732 | 173777 | 21.105 / 15.695 | 0.600 / 0.800 | 0.350 / 4.189 |
| Mixed | 500 | Original | Off | 30 | 99610 | 2092.304 | 153930 | 9.361 / 9.361 | 0.400 / 0.700 | 4.086 / 7.622 |
| Mixed | 500 | Original | On | 43 | 145194 | 2092.304 | 153930 | 9.361 / 9.361 | 0.600 / 0.900 | 0.214 / 3.856 |
| Mixed | 1000 | Original | Off | 37 | 120050 | 2092.304 | 154074 | 10.361 / 10.361 | 0.600 / 0.900 | 4.066 / 7.198 |
| Mixed | 1000 | Original | On | 50 | 165634 | 2092.304 | 154074 | 10.361 / 10.361 | 0.500 / 1.000 | 0.367 / 3.120 |
| Mixed | 1000 | V1 | Off | 37 | 256761 | 1337.732 | 173897 | 23.220 / 17.534 | 0.500 / 0.800 | 0.431 / 3.381 |
| Mixed | 1000 | V1 | On | 50 | 302102 | 1337.732 | 173897 | 23.220 / 17.534 | 0.800 / 1.100 | 0.499 / 0.583 |
| Mixed | 1000 | V2 | Off | 37 | 298022 | 1521.859 | 166665 | 22.583 / 16.790 | 0.500 / 0.800 | 0.410 / 0.975 |
| Mixed | 1000 | V2 | On | 50 | 359452 | 1521.859 | 166665 | 22.583 / 16.790 | 0.700 / 1.100 | 0.473 / 0.551 |
| Mixed | 1000 | V3 | Off | 37 | 256872 | 1598.059 | 165235 | 23.431 / 17.168 | 0.500 / 0.800 | 3.842 / 8.050 |
| Mixed | 1000 | V3 | On | 50 | 319432 | 1598.059 | 165235 | 23.431 / 17.168 | 0.900 / 1.100 | 0.424 / 0.501 |
| Mixed | 1000 | V3 | Off | 37 | 256872 | 1598.059 | 165235 | 23.431 / 17.168 | 0.500 / 0.800 | 0.365 / 0.849 |
| Mixed | 1000 | V3 | On | 50 | 319432 | 1598.059 | 165235 | 23.431 / 17.168 | 0.600 / 0.800 | 0.423 / 0.426 |
| Mixed | 1000 | V2 | Off | 37 | 298022 | 1521.859 | 166665 | 22.583 / 16.790 | 0.600 / 1.200 | 4.260 / 7.541 |
| Mixed | 1000 | V2 | On | 50 | 359452 | 1521.859 | 166665 | 22.583 / 16.790 | 0.600 / 1.100 | 0.385 / 0.451 |
| Mixed | 1000 | V1 | Off | 37 | 256761 | 1337.732 | 173897 | 23.220 / 17.534 | 0.700 / 1.100 | 0.351 / 0.838 |
| Mixed | 1000 | V1 | On | 50 | 302102 | 1337.732 | 173897 | 23.220 / 17.534 | 0.500 / 0.700 | 0.409 / 0.411 |
| Mixed | 1000 | Original | Off | 37 | 120050 | 2092.304 | 154074 | 10.361 / 10.361 | 0.600 / 1.000 | 3.991 / 7.506 |
| Mixed | 1000 | Original | On | 50 | 165634 | 2092.304 | 154074 | 10.361 / 10.361 | 0.500 / 0.900 | 0.229 / 0.234 |
| Oak | 1000 | Original | Off | 6 | 120243 | 339.070 | 161682 | 14.738 / 14.738 | 0.400 / 0.800 | 0.173 / 4.278 |
| Oak | 1000 | Original | On | 8 | 165703 | 339.070 | 161682 | 14.738 / 14.738 | 0.600 / 0.900 | 0.218 / 4.354 |
| Oak | 1000 | V1 | Off | 6 | 195803 | 166.902 | 178867 | 31.159 / 24.021 | 0.300 / 0.600 | 0.889 / 4.262 |
| Oak | 1000 | V1 | On | 8 | 235539 | 166.902 | 178867 | 31.159 / 24.021 | 0.300 / 0.400 | 0.378 / 4.143 |
| Oak | 1000 | V2 | Off | 6 | 511308 | 351.029 | 177112 | 28.241 / 20.287 | 0.400 / 0.700 | 3.353 / 7.348 |
| Oak | 1000 | V2 | On | 8 | 647731 | 351.029 | 177112 | 28.241 / 20.287 | 0.400 / 0.600 | 0.337 / 4.213 |
| Oak | 1000 | V3 | Off | 6 | 155142 | 427.229 | 164958 | 34.157 / 20.705 | 0.300 / 0.500 | 0.251 / 4.296 |
| Oak | 1000 | V3 | On | 8 | 294779 | 427.229 | 164958 | 34.157 / 20.705 | 0.400 / 0.500 | 0.286 / 4.274 |
| Oak | 1000 | V3 | Off | 6 | 155142 | 427.229 | 164958 | 34.157 / 20.705 | 0.300 / 0.500 | 0.224 / 4.285 |
| Oak | 1000 | V3 | On | 8 | 294779 | 427.229 | 164958 | 34.157 / 20.705 | 0.300 / 0.500 | 0.290 / 4.323 |
| Oak | 1000 | V2 | Off | 6 | 511308 | 351.029 | 177112 | 28.241 / 20.287 | 0.300 / 0.500 | 0.895 / 4.070 |
| Oak | 1000 | V2 | On | 8 | 647731 | 351.029 | 177112 | 28.241 / 20.287 | 0.300 / 0.500 | 0.341 / 4.199 |
| Oak | 1000 | V1 | Off | 6 | 195803 | 166.902 | 178867 | 31.159 / 24.021 | 0.200 / 0.400 | 0.287 / 4.276 |
| Oak | 1000 | V1 | On | 8 | 235539 | 166.902 | 178867 | 31.159 / 24.021 | 0.400 / 0.500 | 0.360 / 4.176 |
| Oak | 1000 | Original | Off | 6 | 120243 | 339.070 | 161682 | 14.738 / 14.738 | 0.300 / 0.500 | 0.184 / 4.053 |
| Oak | 1000 | Original | On | 8 | 165703 | 339.070 | 161682 | 14.738 / 14.738 | 0.400 / 0.600 | 0.841 / 5.274 |

### One change at a time

| Stand | Count | Model | Shadows | Calls | Tris | KiB | Pixels | Raw / masked | CPU p50 / p95 | GPU p50 / p95 |
|---|---:|---|---|---:|---:|---:|---:|---|---|---|
| Oak | 1000 | V3 | On | 8 | 294779 | 427.229 | 164958 | 34.157 / 20.705 | 0.500 / 0.900 | 0.239 / 4.317 |
| Oak | 1000 | Near caster only | On | 7 | 211787 | 427.229 | 164958 | 34.157 / 20.705 | 0.500 / 0.700 | 0.230 / 4.253 |
| Oak | 1000 | Depth prepass | On | 13 | 449920 | 427.229 | 164958 | 34.157 / 20.705 | 0.500 / 0.700 | 0.607 / 5.585 |
| Oak | 1000 | Compact | On | 7 | 130417 | 194.078 | 165076 | 32.576 / 19.239 | 0.300 / 0.400 | 0.187 / 4.262 |
| Oak | 1000 | Compact | On | 7 | 130417 | 194.078 | 165076 | 32.576 / 19.239 | 0.400 / 0.600 | 0.208 / 4.319 |
| Oak | 1000 | Depth prepass | On | 13 | 449920 | 427.229 | 164958 | 34.157 / 20.705 | 0.500 / 0.700 | 0.316 / 4.455 |
| Oak | 1000 | Near caster only | On | 7 | 211787 | 427.229 | 164958 | 34.157 / 20.705 | 0.300 / 0.600 | 1.185 / 4.384 |
| Oak | 1000 | V3 | On | 8 | 294779 | 427.229 | 164958 | 34.157 / 20.705 | 0.400 / 0.700 | 0.254 / 4.334 |

The depth prepass clones only the visible static batches with color writes disabled and the original mask and wind. Its extra geometry and draws are included in frame costs. The layer proxy is measured before adding the depth pass. Near caster only removes level 1 shadows. Compact substitutes the lower-cost mesh and smaller texture pair and uses a single caster tier. It is a desktop emulation.

### Earlier construction trials

| Stand | Count | Model | Shadows | Calls | Tris | KiB | Pixels | Raw / masked | CPU p50 / p95 | GPU p50 / p95 |
|---|---:|---|---|---:|---:|---:|---:|---|---|---|
| First version | 1000 | V3 | On | 8 | 603907 | 525.385 | 167011 | 47.590 / 40.272 | 0.600 / 0.900 | 0.604 / 4.065 |
| First version | 1000 | Front only | On | 8 | 603907 | 525.385 | 161513 | 30.325 / 22.722 | 0.400 / 0.800 | 0.345 / 4.169 |
| First version | 1000 | Near caster only | On | 7 | 514675 | 525.385 | 167011 | 47.590 / 40.272 | 0.400 / 0.800 | 0.591 / 4.166 |
| First version | 1000 | Depth prepass | On | 13 | 1055936 | 525.385 | 167011 | 47.590 / 40.272 | 0.400 / 0.700 | 0.793 / 4.449 |
| First version | 1000 | Compact | On | 7 | 423705 | 255.984 | 165767 | 44.645 / 37.821 | 0.400 / 0.600 | 0.385 / 4.267 |
| First version | 1000 | Compact | On | 7 | 423705 | 255.984 | 165767 | 44.645 / 37.821 | 0.300 / 0.400 | 0.384 / 4.213 |
| First version | 1000 | Depth prepass | On | 13 | 1055936 | 525.385 | 167011 | 47.590 / 40.272 | 0.400 / 0.700 | 3.948 / 7.168 |
| First version | 1000 | Near caster only | On | 7 | 514675 | 525.385 | 167011 | 47.590 / 40.272 | 0.300 / 0.600 | 0.432 / 4.332 |
| First version | 1000 | Front only | On | 8 | 603907 | 525.385 | 161513 | 30.325 / 22.722 | 0.300 / 0.600 | 3.635 / 6.514 |
| First version | 1000 | V3 | On | 8 | 603907 | 525.385 | 167011 | 47.590 / 40.272 | 0.300 / 0.500 | 0.516 / 4.246 |
| Oriented leaves | 1000 | V3 | On | 8 | 605607 | 470.150 | 162385 | 31.735 / 23.821 | 1.800 / 2.300 | 1.974 / 10.236 |
| Oriented leaves | 1000 | Bake at L2 | On | 8 | 294779 | 427.229 | 161889 | 33.219 / 19.340 | 1.300 / 1.600 | 0.276 / 7.755 |
| Oriented leaves | 1000 | Near caster only | On | 7 | 522615 | 470.150 | 162385 | 31.735 / 23.821 | 1.100 / 1.600 | 6.526 / 8.070 |
| Oriented leaves | 1000 | Depth prepass | On | 13 | 1071576 | 470.150 | 162385 | 31.735 / 23.821 | 1.500 / 2.100 | 7.199 / 14.342 |
| Oriented leaves | 1000 | Compact | On | 7 | 441245 | 237.000 | 162762 | 30.273 / 22.729 | 1.000 / 1.500 | 0.310 / 7.721 |
| Oriented leaves | 1000 | Compact | On | 7 | 441245 | 237.000 | 162762 | 30.273 / 22.729 | 1.000 / 1.600 | 0.519 / 7.746 |
| Oriented leaves | 1000 | Depth prepass | On | 13 | 1071576 | 470.150 | 162385 | 31.735 / 23.821 | 1.200 / 1.700 | 7.209 / 14.306 |
| Oriented leaves | 1000 | Near caster only | On | 7 | 522615 | 470.150 | 162385 | 31.735 / 23.821 | 1.000 / 2.500 | 0.768 / 7.768 |
| Oriented leaves | 1000 | Bake at L2 | On | 8 | 294779 | 427.229 | 161889 | 33.219 / 19.340 | 0.900 / 1.600 | 0.264 / 7.644 |
| Oriented leaves | 1000 | V3 | On | 8 | 605607 | 470.150 | 162385 | 31.735 / 23.821 | 1.000 / 1.800 | 6.833 / 7.691 |

The initial combined tree placed two-sided leaves inside neighboring clusters. Front-only rendering reduced overlap but removed some undersides. The oriented version turns selected surfaces down and prunes inward fans. In the switch trial the same scaffold used a bake starting at level 2. The final crown widened its outer reach after that comparison. Historical JSON retains the earlier results.

### Field verification

Day and night field captures use the same mixed clearing and a 120-frame first-person path. The final two passes remove and restore the position shader at night. Browser-paced p50 / p95 frame intervals exclude warm-up and screenshot frames.

- day 4.100 / 4.300 ms
- night 4.200 / 4.400 ms
- still 4.200 / 4.300 ms
- wind 4.200 / 4.300 ms

Warcamp default and V3 matched for 2256 collider bounds, 3324 vegetation placements, blocked-cell and movement-cost hashes. The focused tests also compare the underlying collider and navigation data. WebGPU and WebGL2 studio images are included. Live multiplayer, physical mobile hardware and art approval remain pending.

### Reproduction

Start Vite on 127.0.0.1 port 5792 with tools/crown-vite.mjs. Run node tools/ironwood-atlas.mjs, node tools/oak-lab.mjs and node tools/oak-review.mjs bake --master. Run node tools/oak-master.mjs with no argument and again with gpu. Run tools/oak-review.mjs separately with forest, pure, bench and ablate, each followed by --master. Set OAK_MASTER=yes for node tools/botanical-camp.mjs desktop before. Finish with node tools/oak-v3-sheets.mjs, node tools/oak-v3-report.mjs and python tools/oak-v3-package.py. The frozen initial and switch files document earlier geometry.
