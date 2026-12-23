# The Copper Acorn | Warcamp

[Interactive gallery](index.html) · [Matched night comparison](review-comparison.jpg) · [Props](newA-props.png) · [Performance](performance.md)

## From the street to the hearth

The central gable carries a copper acorn with a pointed nut, overlapping cap scales, a curled stem, an oxidized seam and carved oak leaves. A smaller projecting sign faces the clear side of the street. The original faction colors hang behind the counter and beside the tables. Eleven scalloped stripes shade the entrance. The new floor and single stone threshold stay at the original walk height.

The left chimney shares its location with the stone fireplace. This reverses the concept's hearth placement to preserve the old collision footprint. Two trestle tables and benches flank the central runner. Meals, tankards, crockery and a firewood basket occupy the edges. A cask, storage chest, shield and pinned notices fill the rear service corner. The marks on the notices are illustrative. They do not start quests.

The original lodge and its separately generated street frontage both contributed geometry. The new builder replaces both. The separate outdoor supper table, neighbors, street tree, paths and game systems remain in place. The side roof uses continuous burgundy courses in place of the two smaller original side dormers.

## Review

- [Silhouette](review-silhouette.jpg) and [gray clay forms](review-geometry.jpg) isolate the original street batches and the new full-detail mesh under identical cameras. Labels are excluded from the geometry review. Roof lips, irregular masonry, carved profiles, hanging hardware and the acorn are modeled.
- [Exterior](review-exterior.jpg) and [side and rear](review-elevations.jpg) show the roof, stone flue and wall bays. The existing tree and Quartermaster obscure part of the right eave. The building has a narrower opening and lighter wood than the painting. The illustration has stronger copper reflections and finer leaf contours.
- [Emblem, bar and interior](review-details.jpg) and [hearth and seating](review-hearth.jpg) show the walkable interior. [Day, sunset and night](review-lighting.jpg) use matched clear weather. The new windows retain visible mullions. Fire and lanterns still bloom at close range. The global bloom and ink settings are unchanged.
- [First and third person](review-gameplay.jpg) use the game HUD. The inspection views hide the HUD and adjust the camera near plane to see past obstructions. A thin foreground strip can appear at the bottom of the raw night inspection. NPCs continue moving between captures.
- [Tavern menu](newA-interaction.jpg) and [bar service](newA-service.jpg) show the existing separate activity scene. Pip hosts the street interaction. Oak is seated on the tavern stage, with Nell and Tess serving the bar. No role, dialogue or NPC placement changed. The illustration's waving bartender is not duplicated behind the street counter.
- [Clay contact sheet](review-props.jpg) shows twenty actual generated assemblies before placement. The service tray and wooden platter differ in shape. Small bottles, food and utensils retain simplified facets. Decorative pieces use the existing proxies and can overlap the player at the edges.

## Shared construction

Acorn.ts assembles the building once. IronwildTavern.ts exposes reusable table and bench sets, turned vessels, candles, trays, baskets, spoons, cooking pots, acorn reliefs, loops and oak leaves. The kit reuses Ironwild timber, roof courses, masonry, glazed bays, gardens, lanterns, cloth, heraldry, crates, casks and the supply chest. The district uses the existing illustrated material, trim atlases, vertex shading, ink pass and cumulative indexed detail ranges. Cloth motion, embers, smoke and lighting use existing systems. The hanging sign is static. There is no separate draw per prop.

## Verification

The browser walked from the street past world X 22.55 and back with zero floor rise, opened the tavern, verified Oak, Pip, Nell and Tess on stage, opened bar service and reached the piano request controls. No purchase or wager was made. The automated route test covers the aisle, service positions, benches, hearth and counter. A separate snapshot matched all 23 collider records in the surrounding rectangle at six decimal places, including position, extents, orientation, heights and material.

TypeScript passed. The 17-file regression run passed 147 of 149 tests, including all tavern tests. The archived scene reproduced both existing warcampWorld failures for Burr and the Armory aisle. Physical phones and multiplayer sessions were not tested. See [timings and limits](performance.md) for renderer costs.

The two WebGPU street samples added about 108,000 frame triangles and 8.2 MiB of scene geometry. Both showed about 0.26 ms more median GPU time. The scene used one fewer draw call, but the additional geometry still costs GPU time. Allow for other active changes in the workspace when interpreting modest differences.

## Reproduce

Run from the project root with Chrome and the project's Playwright tooling available. The original flag loads the archived builders in memory.

~~~sh
node tools/acorn.mjs originalA --original --hd --review --profile
node tools/acorn.mjs newA --hd --review --props --profile
node tools/acorn.mjs oldRepeatA --original --hd --bench --profile --skip-kit
node tools/acorn.mjs repeatA --hd --bench --profile --skip-kit
node tools/acorn.mjs oldAgl --original --webgl --pair --bench --skip-kit
node tools/acorn.mjs newAgl --webgl --pair --bench --skip-kit
node tools/acorn-sheets.mjs
node node_modules/typescript/bin/tsc --noEmit
node node_modules/vitest/vitest.mjs run tests/warcampAcorn.test.ts tests/warcampOffDuty.test.ts tests/warcampTavernGames.test.ts
~~~

## Rollback

Use [the preserved sources](original/) selectively if there are newer edits. In src/warcamp/Settlement.ts remove the buildAcorn import, restore the tavern site binding and replace the builder call with the archived lodge, chimney, bar and banquet block ending before the outdoor supper table. Restore the tavern storefront call after buildQuartermaster in AvenueShops.ts at the same time. This restores both geometry and collision. Acorn.ts and IronwildTavern.ts can be retired once there are no remaining imports. The activity scene, saves and network state need no migration.
