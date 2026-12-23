# Autumn Maple V1 · night and clearance review

## Shading

The local WebGL2 comparison covers eight matching Warcamp cameras at noon and 23:00. Camera transforms, field of view, tree positions, per-level counts and night state match. The first-person cameras use the game walker. Whole frames can vary with animated surroundings.

A night-only fill uses the existing painted color and vertex shading to reveal trunk grooves and separate the inner red leaves. The forest and far materials receive a matching night adjustment. The contribution falls to zero at noon. No new geometry, atlas fetches, passes or shadow casters were added. The refined meshes, directional views, masks and shadow fade remain intact. The darkest inner forks still read as silhouettes. This is visual validation, not a new timing or physical-device test.

## Clearance failed

All 241 maples were inventoried. The walker is bounded to ±145 m on each horizontal axis. All 39 in-bounds stems have a matching trunk collider. The other 202 stem centers are outside this area. The static screen included a 4 m margin, with 82,486 accepted player positions across 32 directions per tree at 5 cm spacing. This screen used terrain, ground height and the game's circle resolver.

The movement check started 4 m from each stem, excluding blocked or out-of-range starts. The actual Walker.advance method took 54 steps at 60 Hz toward each tree at 4.6 m/s. The test checks the standing player disc (34 cm radius) against packed wood triangles clipped to 0.40–1.76 m above the feet and separately to the 1.05–1.35 m torso band. The gameplay, medium and mobile meshes were checked offline against the same paths.

All 39 trees allowed torso contact. 1,212 of 1,219 approaches intersected wood in the torso band for each mesh. These are deliberate approaches from nearby starting positions, not a probability of contact in ordinary play. The test checks modeled wood surfaces and does not simulate clothing, animation or wind.

At gate road (−45.65, 47.95), all 32 approaches intersected wood. The original cylinder radius is 0.424 m. See gate.svg and entry 94 in clearance.json. Before rollout, fit collision to the offset, tapering trunk and retest nearby paths. A single enlarged radius based on the widest roots risks blocking open ground.

## Reproduction

With tools/oak8-stage.mjs running, run tools/maple-night-camp.mjs and tools/maple-night-walk.mjs with Node. Then run tools/maple-clearance.mjs, tools/maple-night-section.mjs and tools/maple-night-check.mjs. All changes are local to the review. No collision, navigation or production data was modified.
