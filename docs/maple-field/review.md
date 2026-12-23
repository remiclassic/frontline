# Autumn Maple V1 · Warcamp and forest review

The gallery shows 20 matched pairs at noon and 23:00. The left frame uses the current local game maple. The right uses the refined V1 in the same browser scene. The comparison uses the desktop WebGL2 high-quality preset. No production files were changed.

## Observations

- Gate road and hillside. The crown reaches higher and spreads farther across the skyline. The trunk is wider and leans visibly. The road is still visible in both approaches. The existing tree placements and collision shapes were retained, so the visible trunk width warrants a collision check before release.
- First person. Strong scarlet shading dominates under the canopy. Amber is clearest on the sun-facing upper leaves. In moonlight the darker branches and shaded leaf clusters merge in places, especially directly under the crown.
- Dense grove. The orange upper canopies stand apart from green foliage. Overlapping crowns conceal some of the background in the grove-floor view. In the controlled forest the more distant trees lose individual leaf detail.

## Checks and scope

The Warcamp run swapped only the maple render batches at all 241 placements. The scene contained 3,324 trees. Camera transforms, field of view, night state, per-level counts and tree positions matched between versions. The first-person views used the game walker with its first-person state asserted. Ten Warcamp camera positions were captured per lighting condition. The gallery omits three obstructed positions per condition (west, walkpine and walkridge). The raw frames remain alongside these notes.

The separate mixed stand uses 125 maples among 1,000 trees, eight species and fixed transforms. Two cameras are at eye height (1.68 m) and one is elevated. All camera positions and instance counts by species and level matched. These are fixed test views, not a playable level.

This review covers rendered frames. It does not measure frame time, physical mobile behavior or collision clearance. For reproduction use the local review server in tools/oak8-stage.mjs, then run tools/maple-field-camp.mjs, tools/maple-field-forest.mjs and tools/maple-field-check.mjs with Node.
