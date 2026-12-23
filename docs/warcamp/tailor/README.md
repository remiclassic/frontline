# Needle’s Atelier · Ironwild Tailor

[Open the interactive comparison gallery](index.html) · [Full-resolution triptych](review-comparison.jpg) · [Performance and shadow samples](performance.md)

![Original Tailor, Ironwild and supplied concept](review-comparison-small.jpg)

## Art review

| Study | In-game evidence |
|---|---|
| Silhouette and structure | [Black silhouettes](review-silhouette.jpg) · [Neutral clay](review-geometry.jpg) |
| Shopfront | [Front and three-quarter](review-exterior.jpg) · [Side and rear](review-elevations.jpg) |
| Craftsmanship | [Bay and stockroom aisle](review-details.jpg) · [Sewing and textiles](review-workshop.jpg) |
| Isolated geometry | [Ten sculpted props and assemblies](newT-props.png) |
| Lighting | [Day, sunset, night and interior](review-lighting.jpg) |
| Player perspective | [Third and first person](review-gameplay.jpg) · [Sewing prompt](stationT-prompt.jpg) · [Recipe panel](newT-table.jpg) |
| WebGL 2 | [Desktop](newTgl-front.jpg) · [Emulated touch viewport](newTglMobile-front.jpg) |

The original and updated captures use matching camera poses. Inspection shots set the near plane to clear foreground props. Gameplay images use the player camera and normal HUD. Residents and particles can move between captures. The clay and silhouette studies isolate actual geometry in a separate neutral renderer with all district levels enabled. Canvas lettering, animated hands, atmospheric effects and nearby buildings are omitted. The supplied [concept](concept.png) is a review reference only.

The first review exposed a cross-roof intersection above the bay, a narrow gap at the side gable and steps hidden under the porch. The final structure moves the ridge back, closes the gable and extends the raised landing. Brackets and three independent leaded window faces give the bay depth. The workshop keeps a clear route from Needle to the red stockroom doors. The chimney, red porch, scissor loops and gold edge bands carry the silhouette. The interior includes a uniform display, pinned patterns, cutting surfaces, stock shelves, storage trunks, thread rails and an open order ledger.

The in-game street remains more crowded than the concept. Tree foliage and the cart can obscure the edges of the building, particularly in gameplay. The plaster and cloth have broader painted shapes and simpler wear than the concept. Small lattice, spool and floral details simplify at distance. The sewing machine is static. The original glove, thread, embroidery hoop, selected workpiece and recipe interactions remain active. Upstairs and the room behind the glazed doors remain inaccessible.

## Implementation

- [Tailor](../../../src/warcamp/Tailor.ts) owns the shop geometry, walkable floor, entry steps, local illumination and simplified colliders. Its static structure uses one indexed district mesh. The existing sewing table remains a separate interactive object.
- [Atelier](../../../src/warcamp/IronwildAtelier.ts) provides reusable cloth rolls, folded garments, the uniform form, shears and machine. [Bench art](../../../src/warcamp/BenchArt.ts) retains the bench origin, working height and tool area.
- [Ironwild kit](../../../src/warcamp/IronwildKit.ts) adds cross-roof, gable and canopy profiles. The flower box originally local to the Barracks is now shared, with optional trailing foliage. [Cloth](../../../src/warcamp/IronwildCloth.ts) supports different stripe counts. [Architecture](../../../src/warcamp/IronwildArchitecture.ts) projects the existing illustrated fabric atlas onto sculpted garments and rolls, with local contact shading for the atelier. Existing roof and garden defaults stay in use for the approved buildings.
- [Settlement](../../../src/warcamp/Settlement.ts) and [Avenue shops](../../../src/warcamp/AvenueShops.ts) route the Tailor through one builder. The market retains its own stall and loft. No changes were made to crafting rules, shop positioning, camera controls, AI, global renderer or faction identity.

## Checks

TypeScript passed. Of 112 automated checks, 110 passed. The two existing failures in warcampWorld concern Burr’s position and the Armory aisle. Both were previously reproduced in the [Barracks baseline](../barracks/README.md). The [Tailor test](../../../tests/warcampTailor.test.ts) covers the floor seam, stairs, three aisle paths, Needle and the sewing interaction. Craft table, wardrobe, garment, handcraft, stitching, pattern, visitor and walker suites passed.

The in-game movement check traversed the shop and returned to the street using walking input. The two steps rose 0.21 m in total. Talking to Needle opened the sewing station and displayed the Rowan Cape recipe. Direct interaction with E at the [workbench](liveT-prompt.jpg) also opened the station. The original recipe panel clipped the fixed wardrobe controls. A scoped [crafting stylesheet](../../../src/warcamp/crafting.css) exception restores them while the model preview is visible. The WebGPU check clicked Wardrobe, [Rotate right](liveT-wardrobe.jpg) and Tailor, then verified that Rowan Cape returned. Browser runs used disposable profiles. No player inventory or save was altered. No physical phone, multiplayer session or deployment was tested.

## Reproduction

Run in the repository root with Chrome and Playwright Core installed. The original switch loads archived source through Vite. The props switch records local coordinates during construction for the clay contact sheet.

~~~sh
node tools/tailor.mjs originalT --original --hd --review --profile
node tools/tailor.mjs newT --hd --review --props --profile
node tools/tailor-sheets.mjs
node tools/tailor.mjs liveT --hd --station
node tools/tailor.mjs oldTgl --webgl --pair --original --bench --skip-kit
node tools/tailor.mjs newTgl --webgl --pair --bench --skip-kit
node tools/tailor.mjs t-old --original --hd --bench --profile --skip-kit
node tools/tailor.mjs t-new --hd --bench --profile --skip-kit
node node_modules/typescript/bin/tsc --noEmit
node node_modules/vitest/vitest.mjs run tests/warcampTailor.test.ts tests/warcampCraftTables.test.ts tests/warcampFitting.test.ts tests/warcampGarments.test.ts tests/warcampWorld.test.ts tests/warcampBarracks.test.ts tests/warcampVisitors.test.ts tests/warcampWalker.test.ts tests/bench.test.ts tests/handcraft.test.ts tests/stitchCraft.test.ts tests/benchPatterns.test.ts
~~~

## Rollback

1. Merge the market and Tailor stall loop from [archived Settlement](original/Settlement.ts.txt) in place of the market-only block.
2. Remove the buildTailor import and replace its call with the former guild call in [archived AvenueShops](original/AvenueShops.ts.txt).
3. Restore the Tailor workbench branches and tailorBench function from [archived BenchArt](original/BenchArt.ts.txt) and remove the new atelier import. Retire the Tailor-specific geometry test when reverting the stairs.
4. For an exact UI rollback, remove the wardrobe lens exception at the end of crafting.css using [the snapshot](original/crafting.css.txt). This also restores the original clipping issue.
5. Shared roof and fabric profiles may remain. To roll back the library too, restore the corresponding hunks from the [snapshot](original/) including the Barracks flower-box function and its kit extraction together. Keep unrelated subsequent work intact. Repeat the walk and station checks.
