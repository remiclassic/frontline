# Quartermaster | Warcamp

[Open the comparison gallery](index.html) · [Full comparison](review-comparison.jpg) · [Supply models](newQ-props.png) · [Rendering measurements](performance.md)

The market now uses the Ironwild builder in the regular Warcamp scene. The left stall stocks provisions and expedition packs. The right counter pairs a uniform display with the requisitions ledger, maps and rope. Both routes lead to Fern's existing inventory. The stockroom aisle remains level. The rear doors, balcony, loft and supply chests are scenery. There is no second vendor, new loot or upstairs route.

## Art review

- [Silhouette](review-silhouette.jpg) and [clay](review-geometry.jpg) show the twin dormer caps, segmented slate roof, deeper balcony, corner baskets, projecting entrance and fluted awnings. The original is reconstructed from archived street batches. The clay review uses isolated geometry under neutral lighting.
- [Street and angle](review-exterior.jpg), [side and rear](review-elevations.jpg), [dormers, balcony and interior](review-details.jpg) and [counter approaches](review-workshop.jpg) use the same cameras for each version. The second pass strengthened the green diagonal braces, widened the flower clusters, lowered the lanterns away from the sign and aligned the right awning uprights to existing collision.
- [Lighting](review-lighting.jpg) compares clear day, sunset, night and the aisle after dark. The [concept comparison](review-comparison.jpg) uses clear afternoon gameplay renders alongside the supplied night illustration. The Warcamp sun gives the timber a lighter honey color. The dormer fittings are larger, the awnings sit farther back and nearby trees obscure more of the facade. The existing street and neighboring buildings were preserved.
- [Gameplay](review-gameplay.jpg) shows the normal camera and HUD. Inspection views hide the HUD and use custom near planes to see past foreground obstacles. The extra stock detail views clip the front uprights. Players see those posts in normal play. NPC positions can vary between runs.
- [Prop sheet](newQ-props.png) uses geometry from the shop. The open and closed chests share one design, including the exterior case. The flask, sack and rope remain visibly faceted up close. Small props use existing collision proxies, so a player can overlap decorative edges.

## Implementation and verification

Quartermaster.ts builds the shop once as an indexed Ironwild district with three distance budgets. IronwildKit.ts now shares the Tailor casement, adds cool glass and supports main store and dormer roofs. IronwildCloth.ts supports dyed stripes using the existing cloth path. IronwildSupply.ts provides the counters, chests, sack, pack, bedroll, flask, ledger, scrolls and coiled rope. Existing material atlases, seeded wear, local occlusion and lantern rendering are reused.

TypeScript passed. The 14-file regression run passed 132 of 134 tests, including warcampQuartermaster.test.ts. The two warcampWorld.test.ts failures for Burr's clearance and the Armory aisle also occurred with the archived builders. A separate world snapshot matched all 16 local collision records to six decimal places, including material and height. The browser walkthrough entered past world X 18.12 and backed out with zero floor rise. Use at the left approach opened inventory directly. Use at the right opened dialogue followed by inventory. [Fern's inventory](newQ-inventory.jpg) was also reached from the travel anchor. Multiplayer sessions and physical mobile hardware were not exercised.

The repeat WebGPU front view added 96,832 frame triangles, two calls and about 7.2 MiB of scene geometry. Texture bytes matched in the repeat. GPU medians changed direction across runs. Desktop WebGL 2 median GPU time increased from 1.619 to 2.148 ms. Touch emulation showed a higher GPU p99. Test on real devices before treating this as a mobile budget.

## Reproduction

Run from the repository root with Chrome and the project's Playwright tools installed.

~~~sh
node tools/quartermaster.mjs originalQ --original --hd --review --profile
node tools/quartermaster.mjs newQ --hd --review --props --profile --counters
node tools/quartermaster.mjs originalQ --original --stock --hd --skip-kit
node tools/quartermaster.mjs newQ --stock --hd --skip-kit
node tools/quartermaster.mjs oldRepeatQ --original --hd --bench --profile --skip-kit
node tools/quartermaster.mjs repeatQ --hd --bench --profile --skip-kit
node tools/quartermaster.mjs oldQgl --original --webgl --pair --bench --skip-kit
node tools/quartermaster.mjs newQgl --webgl --pair --bench --skip-kit
node tools/quartermaster-sheets.mjs
~~~

## Rollback

Use the [archived sources](original/) as a selective patch to preserve subsequent edits. In src/warcamp/Settlement.ts restore the market import and original market stall block before the windmill. In AvenueShops.ts replace the buildQuartermaster call with the archived market guild call and remove the Quartermaster import. Restore the two changes together to avoid missing or overlapping stalls. This is sufficient to switch builders. If retiring the library extensions, first check for new callers, restore the matching casement changes in Tailor.ts and IronwildKit.ts together, revert the canopy dye addition in IronwildCloth.ts and remove the unused Quartermaster and IronwildSupply modules. Recheck the walk and inventory in both directions.
