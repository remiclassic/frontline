# Warcamp Barracks · Ironwild

[Original, new and concept at full resolution](review-comparison.jpg)

![Matched exterior and concept](review-comparison-small.jpg)

## Review gallery

| Review | Captures |
|---|---|
| A · massing | [Black silhouette](review-silhouette.jpg) · [Neutral clay](review-geometry.jpg) |
| B · construction | [Front and three-quarter](review-exterior.jpg) · [Side and rear](review-elevations.jpg) |
| C · materials | [Awning, sign and interior](review-details.jpg) · [Full exterior](new-hero.jpg) |
| D · light | [Day, night and interior at night](review-lighting.jpg) |
| E · occupation | [Quarters](new-inside.jpg) · [Hazel at the entrance](new-first.jpg) · [Roster](new-roster.jpg) |
| F · game view | [Third and first person](review-gameplay.jpg) · [Supplied target](concept.png) |
| G · cost | [Measurements and sample conditions](performance.md) · [Touch viewport](glBMobile-front.jpg) |

The exterior and interior images come from the game. The inspection camera uses a fixed lens and near plane per angle to see past foreground buildings. Third and first person use the camp camera, HUD and world occlusion. Passing villagers and particles can differ. The ground-level view shows why the open doorway and the red runner need to read from a distance. The upper windows and flowers retain more detail than the original blown-out glass.

The silhouette and clay plates render the real triangles in isolation with replacement materials and no scenery. The legacy builder writes across two street batches. Both are included. The new plate uses the indexed district at full detail. Separate canvas lettering, residents and effects are excluded.

## Construction and review findings

- The old lodge and storefront now have one builder. The local origin stays at Hazel's walk-up point. Three 105 mm steps lead to a 315 mm floor. The gate-side spear rack moved inboard after a clearance probe detected a blocked road.
- The gable uses hewn structural members, cut slate, a smaller cross-gable, deep reveals, gold fasteners and the camp sign renderer. The loft lost its extra finial during review so the center reads first. The rear got a stone course and bracing after the yard view showed a broad blank wall.
- The eleven canvas panels use curved sections with a stitched hem. The actual faction artwork is divided at the pleats so the embroidery tracks the cloth. Both use the existing wind and detail controls.
- The lanterns and windows use the shared illustrated material. Local shading under the bunks, eaves and canopy separates the beds and walls. Two entrance glow anchors use the existing camp system. No new global lighting pass or NPC update loop.
- Four double bunks surround a clear aisle. Bedrolls, packs, boots, lockers, notices, a common table and benches, a map and writing desk occupy the room. The rack uses the existing drill rifle. The desk and equipment are scenery. Hazel keeps her original study activity, dialogue and roster.
- The game retains its existing environment and view distance. The surrounding buildings crowd the facade more than in the concept. The dormer is smaller, the flowers more faceted and the painted wear more regular. Fine props and tile layers simplify at distance. The concept remains a reference image outside the runtime.

## Shared code

[Roof and joinery](../../../src/warcamp/IronwildKit.ts) now support an optional Barracks roof treatment. [Furnishings](../../../src/warcamp/IronwildProps.ts) contains the Armory's crate, barrel, shield and armor display. [Textiles](../../../src/warcamp/IronwildCloth.ts) contains the pleated standard and canopy. [Architecture](../../../src/warcamp/IronwildArchitecture.ts) adds quarters-specific bounce and contact shading, and skips DOM texture loading for headless geometry tests. The Armory keeps its browser rendering defaults. [Barracks](../../../src/warcamp/Barracks.ts) owns placement, construction, dressing and collision proxies.

## Regression checks

- Chrome WebGPU high, real movement input from the street into the quarters and back. The floor rise measured 0.315 m. E opened Hazel's dialogue. The Barracks action opened the roster and Make main switched the selected character to Rifleman in an isolated browser profile.
- The dedicated [Barracks test](../../../tests/warcampBarracks.test.ts) checks one merged shell, stair surfaces, the floor joint, three lanes and Hazel's clearance. The gate-width test also passes.
- Of 75 tests across Barracks, world, fitting, building preview, walker, visitors and footing, 73 passed. The two failing world assertions concern Burr's position and the Armory center aisle. Both reproduce with the archived shop builders and the same DOM-free material fallback. Those checks probe from terrain level with a 0.40 m step allowance. The Armory floor rises 0.42 m. Its colliders and these checks were left unchanged.
- No physical mobile hardware check, multiplayer session, exhaustive save migration or deployment was performed.

## Reproduce locally

Run from the repository root with Chrome and Playwright Core installed. The original switch substitutes the archived Barracks blocks in memory. The screenshot script sets the same legacyFir option for both to hold neighboring planting constant. The game itself uses its normal settings.

~~~sh
node tools/barracks.mjs original --original --hd --review
node tools/barracks.mjs new --hd --review
node tools/barracks-sheets.mjs
node tools/barracks.mjs glB --webgl --pair --bench --skip-kit
node node_modules/typescript/bin/tsc --noEmit
node node_modules/vitest/vitest.mjs run tests/warcampBarracks.test.ts tests/warcampWorld.test.ts tests/warcampFitting.test.ts tests/warcampBuildingPreview.test.ts tests/warcampWalker.test.ts tests/warcampVisitors.test.ts tests/warcampFooting.test.ts
~~~

## Rollback

1. In [Settlement](../../../src/warcamp/Settlement.ts), remove the buildBarracks import. Replace its call with the barracks site binding and the block starting at const bunks=lodge and ending immediately before const museum=lodge from [the original](original/Settlement.ts.txt).
2. In [AvenueShops](../../../src/warcamp/AvenueShops.ts), restore the Barracks storefront call immediately before the tavern as shown in [the original](original/AvenueShops.ts.txt).
3. Retire the new Barracks-specific test if reverting the stairs. Leave shared helpers used by the Armory in place. For a full library rollback, merge only the related hunks from [the snapshot](original/) to preserve concurrent work. Repeat the walkthrough and gate checks.
