# The Copper Acorn V2

[Review gallery](index.html) · [Original, V1, V2 and concept](overview.jpg) · [Refinement passes](passes.jpg) · [Benchmarks](performance.md)

**Local review build. Production is on hold pending approval of the visuals and performance.**

## Visual assessment

[The street comparison](overview.jpg) uses the actual Warcamp at 23:00 in clear weather. The position, look target, 49° field of view and 1920 × 1080 resolution match across the game versions. The fourth image is the supplied painting. The inhabitants continue moving, so their positions vary. The review cameras use custom near planes to see past foreground geometry. A thin blue strip can appear along the bottom of the raw night view. [Normal approach views](play.jpg) restore the player camera and HUD.

**Pass A.** The straight roof became eight individually pitched courses per slope. The change in pitch flares the lower eaves over the supports. A cross roof, extended ridge, thick fascia, rafters, angled posts and stepped footings give the hall depth in [oblique and roof views](architecture.jpg). The first night capture still showed pale posts and an emblem that read as a flat shape.

**Pass B.** The seal now has a tapered copper body, two offset courses of cap scales, a curled stem, bronze underside, green patina at the stem socket, folded leaves and a segmented mounting ring. Its copper highlights are painted into the facets. The projecting sign repeats the motif. The lettering bevel uses offset strokes in the shared sign atlas. Gold hardware, seams, the scalloped awning, iron plates and bolt heads have geometric depth. The [close-ups](craft.jpg) show the difference. The old canopy still left the front supports looking thin at ground level.

**Pass C.** Masonry feet, reinforced posts, a supper board, trailing foliage and a narrow gold rug border anchor the entry. Aged timber, darker corners and lower window brightness separate the interior from the porch. The paired candle wheels light the tables visually. The left fireplace uses the existing flame and light pool. There are no new dedicated point lights. [Day, sunset and night](light.jpg) show how the same surfaces respond as the sun sets.

[Inside](interior.jpg), the counter stays opposite the aisle. The side tables have cushioned benches, hot food, mugs and candles. Pinned notices, the old shield and the faction banner frame the bar. The supper list and notices are illustrative. They add no quest triggers. The outdoor supper table stays beside the existing street. The bench, two roof units, seal, oak branches, serving pieces and chandelier are on the [25-item sheet](Final-props.png). [Clay and silhouettes](geometry.jpg) use isolated scene geometry with neutral materials. Sign lettering lives in the street atlas and is absent in clay.

### Remaining differences

- The street opening is narrower than the painting. The front awning uprights remain at their original collision positions. The adjacent tree obscures the right slope. The projecting acorn hangs on the clearer left side.
- The hearth follows the existing left flue. It is easier to see on approach than from directly across the street. The painting places it on the right.
- The emblem has a less glossy highlight than the concept. Embossing, the menu and oxidation rely on painted cues, and the illustrated leaves are more detailed than the game geometry. Lanterns still bloom in close views.
- The stage is separate from the walkable tavern. The shipped cast has Pip hosting, Oak seated, and Nell and Tess serving the bar. Those roles are preserved. No second bartender was added to the street scene.
- A preliminary C capture used the gameplay eye's detail selection even when the inspection camera was elsewhere. The corrected harness applies the district distance logic to the inspection eye. Passes A and B predate the new distance settings. The gallery uses the corrected final C frame.

## Gameplay and regression

The walkthrough entered beyond world X 22.55, returned to the street with zero rise, opened the tavern, confirmed Oak, Pip, Nell and Tess in the scene, opened bar service and the piano request controls. No wager or purchase was necessary. The gallery includes the activity interface and service screen.

All 23 collision records in the surrounding rectangle (X 15–27 and Z 3–15) match V1 to six decimal places, including dimensions, rotation, material and elevation. The tavern test covers level traversal, counter and table access, hearth collision, the three detail ranges, the sparse profile and shelf instancing. TypeScript passed. The 17-file regression run passed 147 of 149 tests.

Both failures in warcampWorld.test.ts reproduced with V1 loaded from the archive. At Burr's position (−18.65, −9.45) and the Armory aisle (−18.5, −8), the tests start at Y 4 with a 0.40 m step limit. The deck top is 4.42. Both points collide at 4 and clear at 4.42. The Armory and those assertions are unchanged. This establishes the source of the two static checks. It does not independently test every possible approach to the Armory.

No changes to NPC scripts, quests, saves, navigation data or multiplayer messages were required. Physical mobile hardware, live multiplayer sessions and a full quest playthrough remain unverified.

## Rollback

The [V1 source archive](v1/) and [first tavern archive](../original/) contain the recoverable builders. Restore only the relevant hunks to avoid losing unrelated work.

For V1, restore Acorn.ts and IronwildTavern.ts from the V1 text copies, and revert the tavern-only sign branch in Settlement.ts. AcornRoof.ts then has no caller. The optional tier helper and distance profile are dormant without V2. To remove those as well, revert tierSince in IronwildArchitecture.ts, restore adjustDetail from the V1 SceneryBatch.ts copy and remove the fourth argument from its call in Game.ts. The original call was adjustDetail(geo, camera.position, reach). Restore the original tavern test's route checks without the V2-only detail and bottle assertions.

For the pre-Ironwild tavern, follow the [original rollback notes](../README.md) after restoring V1. Both the lodge block and the separate AvenueShops frontage must return together. The activity scene and player data need no conversion.

## Reproduction

Run from the repository root with the project's Chrome and Playwright tools. Use the capture names below because the gallery references them. The original and V1 switches load sources from the archives in memory. Pass A and B are retained snapshots from the intermediate edits. The final code generates Pass C.

~~~sh
node tools/acorn-v2.mjs Original --original --hd --review --skip-kit
node tools/acorn-v2.mjs V1 --v1 --hd --review --profile
node tools/acorn-v2.mjs Final --hd --review --profile --props
node tools/acorn-v2.mjs V1repeat --v1 --hd --bench --skip-kit
node tools/acorn-v2.mjs FinalB --hd --bench --skip-kit
node tools/acorn-v2.mjs V1gl --v1 --webgl --pair --bench --skip-kit
node tools/acorn-v2.mjs FinalGL --webgl --pair --bench --skip-kit
node tools/acorn-v2.mjs ReadyFar --hd --far --skip-kit
node tools/acorn-v2-sheets.mjs
node node_modules/typescript/bin/tsc --noEmit
node node_modules/vitest/vitest.mjs run tests/warcampAcorn.test.ts tests/warcampOffDuty.test.ts tests/warcampTavernGames.test.ts tests/warcampWorld.test.ts
~~~

