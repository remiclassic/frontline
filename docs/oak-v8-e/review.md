# Ironwood Oak V8 · Stage E field review

**Recommendation — retain the approved close mesh. Address nighttime lighting on the distant canopy before rollout.** Production is unchanged.

Open index.html for the full comparison. Switch between Day and Night, select a location, or use Split slider to align both versions. The gallery includes 18 matched pairs. Each image opens at capture resolution.

## Findings

- Warcamp in daylight — In the northern canopy view, V8 separates the sunlit tips and shaded lower leaves into distinct groups. There is more sky between neighboring crowns. V7 forms a more continuous canopy here. The same locations do not imply the same amount of shade.
- Warcamp at eye height — The northern approach shows more of the path beyond the central trunk in V8. Close to the tree, overlapping branches still occupy the upper view. At night the base and the shaded ground are difficult to distinguish in both versions.
- Western grove — The approach shows tree spacing on a slope. The reverse camera is obstructed by existing foreground trees. Treat it as an occlusion check only.
- Mixed forest — At the trailhead V8's golden leaf groups and branch openings are distinct in daylight. Under the canopy the surrounding species dominate the view. Check the left edge and rear rows of the nighttime overview. Some V8 crowns look sunlit against the darker stand. The Stage D distant material uses baked color and does not follow the scene lights. The issue is more apparent at distance than at the trailhead.
- Next test — Apply a time-of-day tint to the distant material in review, then repeat the same forest views and a moving dusk transition. No changes were made to the approved asset during validation.

## Controls and limits

Warcamp used the local game running WebGL2 at high quality, 1440 × 900, clear weather at noon and 23:00. V7 was selected by query. V8 replaced only the oak render batches in the isolated browser session. The 52 oaks retained their original transforms. The first-person views used the Warcamp walker and the game camera without HUD. The comparison checks camera matrices and field of view. It does not synchronize ambient animation.

The two builds started from matching inventories of 3,324 five-band trees and 2,261 colliders. Collision geometry and navigation fingerprints were recorded at boot. Tree species and positions were rechecked after rendering. This does not establish collision fit for every visible root or branch.

The forest used a separate controlled WebGL2 scene at 1600 × 900, 55° vertical field of view, eight species with 125 trees each, a 1024² shadow map and fixed transforms. Day and night used separate lighting rigs. The forest ground is a test plane. Eye-height cameras are at 1.68 m. These are simulated views, separate from the Warcamp walker captures.

This is visual validation only. There was no new performance benchmark, physical phone run, network session or deployment.

## Repeat

From the project root, start node tools/oak8-stage.mjs. Once Vite finishes dependency optimization on port 5793, run node tools/oak8e-camp.mjs and node tools/oak8e-forest.mjs, then node tools/oak8e-check.mjs. Requires Stage D assets, Chrome and Playwright Core. The JSON files contain scene snapshots, poses and forest band counts.
