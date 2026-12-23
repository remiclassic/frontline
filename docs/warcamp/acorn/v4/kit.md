# Ironwild · Artisan kit

The Copper Acorn opts in with `new Architecture(true)`. Other shops retain the original material and UV packing. All dimensions are local meters before building placement. +Y points up, +Z faces the street. Supply the same accumulator to `architectureKit`, `artisanKit` and `tavernKit`. Use a vertex marker and transform the returned assembly as a unit. Keep the gameplay pass above the geometry-enabled guard.

## Shape catalogue

Source files are in [src/warcamp](../../../../src/warcamp/). [IronwildArtisan.ts](../../../../src/warcamp/IronwildArtisan.ts) contains the solid templates, [AcornRoof.ts](../../../../src/warcamp/AcornRoof.ts) the course layout and [IronwildTavern.ts](../../../../src/warcamp/IronwildTavern.ts) the interior pieces and crest. The solid cache holds unit geometry and is independent of the renderer. Chisel sections use hard normals, with 16 triangles per section interval plus 12 for the two ends.

| Module | Size and attachment | Paint | Detail and collision |
|---|---|---|---|
| Shingle 0 / 1 | Two field cuts. Center on a pitched course. Length equals pitch run + .239, width .883 for a full cut, thickness .274–.321 | Burgundy | 44 triangles per cut, middle tier. No individual collider |
| Shingle 2 / 4 | Lifted eave and clipped corner. Mirror with the side argument. Seat on the last row or exposed side | Burgundy | Same template cost. Main verge remains at distance |
| Shingle 3 / 5 | Ridge runs on Z at .874 spacing, .769 × .527 × 1.064. Flared verge sits .271 above the course center | Burgundy, brass | Coarse. Use the hall overhead box |
| Edge battens | Rotate to local pitch and apply the front flare. .052 × .064 cross section | Crimson | 32 rigid instances of 12 triangles in one draw, no shadow or collision |
| Tenon | Centered post, .695 × 3.789 × .759, seat in the upper pier. Shoulder at about one third of the half span from each end | Walnut, oak | 92 triangles before pegs. Coarse. Keep structural post proxy |
| Ferrule | Z-facing collar, .883 × .709 × .94 at head, .207 high at foot | Iron, brass | 60 triangles before rivets. Coarse. Shares post |
| Ashlar | Center at course height. Lower porch stone 1.174 × .532 × 1.227, step each successive course inward. Four cuts | Stone | 60 triangles per block. Combined pier or hearth proxy. Paving is nonblocking |
| Seal | Local stem reaches .984 above center, body tip .739 below. Main body scaled 1.29 before mounting to a 2.147 diameter backplate | Copper vertex ramps, green blades, brass ring | Main crest coarse, tiny secondary copies middle. Overhead only |
| Lantern | Origin at glass, hood at +.382, finial at −.36. Porch scale 1.436 | Iron, brass, amber | Coarse porch pair. Reuse existing pendant locations |
| Valance | Attach the 5.368 wide pattern under the sign at local Y 3.63. Porch width 8.27, projected depth 2.99, eleven scallops | Dyed cloth, brass shoes | Coarse. Keep lower edge above the 1.76 player height |
| Planter | Box origin at center, depth .48. Width 1.432 for five pairs of blossoms | Oak, foliage, petals | Middle front, close rear. Avoid blocking sight or movement |
| Cask | Floor anchor, radius .489, height 1.168 for exterior | Staves, iron and brass | Middle. Retain cylinder at placement |
| Fireplace | Floor origin at (3.087, −6.957) in XZ. Center flue and smoke above it | Stone, iron, oak, ceramic | Fire and opening coarse, mantle seal middle. Hearth and flue boxes |
| Supper | Center at floor, top 2.764 × 1.105. Bench axes ±.983. Rotate assembly 90 degrees in the hall | Oak, walnut, leather | Coarse table and seats, close dishes. Keep one table and two bench proxies |

## Painted sheet

[ironwild-artisan.webp](../../../../src/warcamp/ironwild-artisan.webp) is 1536 × 1152, 124,616 bytes compressed on disk. Regenerate with `node tools/ironwild-paint.mjs`. The source uses drawn vector paths, edge ribbons and washes. This is WebP transfer compression. GPU texture storage depends on the renderer. Each 384 × 384 swatch uses an inset so its neighbor cannot bleed through at normal viewing distances. Atlas rows below run from the top of the file.

| Row | 0 | 1 | 2 | 3 |
|---|---|---|---|---|
| 0 | 0 Walnut | 1 Oak | 2 Burgundy roof | 3 Lavender stone |
| 1 | 4 Brass | 5 Copper | 6 Iron | 7 Plaster |
| 2 | 8 Woven cloth | 9 Leather | 10 Ceramic | 11 Foliage |

Use `finish` on a kit primitive or `Architecture.paint(first,cell,project)` for a loft, returning UVs centered on zero in the range −.5 to +.5. The neutral weave modulates the underlying dye. Preserve the unpainted origin for glass, fire and freehand metal gradients. The existing V6 wash and derivative ink remain separate. The artisan material substitutes the trim sampler and shares the vertex layout. Batched shapes keep their local color, deformation and contact shading. The instanced battens and cellar bottles are separate unshadowed child meshes.

See [benchmarks](performance.md) for the assembled cost. Treat the LOD cutoffs .09 and .054 as tavern-specific, since camera reach is measured from the nearest edge of the combined bounds.

