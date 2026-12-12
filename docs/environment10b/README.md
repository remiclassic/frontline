# Environment review for 0.10.0-alpha, pass B

The baseline server ran aad64fb. Reproduce the fixed cameras with `node tools/environment10b.mjs review` in a checkout with Chrome and Playwright installed. Set FRONTLINE_REVIEW_URL to a separately served build to compare it. A comma-separated second argument restricts the run to named scenes. Use an output name ending in gpu to request WebGPU. Inspect each samples.json for the backend, draw calls, triangles and time to first captured image including page load. These are scripted captures and do not establish FPS or human acceptance.

## Matched views

WebGL 2, 1000 × 550, medium preset and 12 script steps. Patrol, room and rubble use the game HUD. The other frames use fixed eye positions. Counts include concurrent renderer work.

| View | Baseline | Revision | Calls | Triangles |
|---|---|---|---:|---:|
| camp | [Before](before/camp.png) | [After](after/camp.png) | 35 → 36 | 118223 → 126741 |
| village | [Before](before/village.png) | [After](after/village.png) | 116 → 121 | 275571 → 301691 |
| woods | [Before](before/woods.png) | [After](after/woods.png) | 121 → 126 | 281807 → 307927 |
| winter | [Before](before/winter.png) | [After](after/winter.png) | 133 → 142 | 552490 → 573462 |
| oakheart | [Before](before/oakheart.png) | [After](after/oakheart.png) | 137 → 145 | 378269 → 407601 |
| court | [Before](before/court.png) | [After](after/court.png) | 89 → 95 | 216875 → 237283 |
| sunstone | [Before](before/sunstone.png) | [After](after/sunstone.png) | 110 → 111 | 423528 → 447494 |
| patrol | [Before](before/patrol.png) | [After](after/patrol.png) | 183 → 195 | 439119 → 475809 |
| forest | [Before](before/forest.png) | [After](after/forest.png) | 24 → 25 | 76343 → 76583 |
| room | [Before](before/room.png) | [After](after/room.png) | 146 → 156 | 378407 → 400175 |
| rubble | [Before](before/rubble.png) | [After](after/rubble.png) | 99 → 109 | 229729 → 248577 |
| watch | [Before](before/watch.png) | [After](after/watch.png) | 59 → 63 | 159602 → 168668 |
| yard | [Before](before/yard.png) | [After](after/yard.png) | 41 → 42 | 128791 → 137155 |

TypeScript and 92 focused checks passed, covering maps, world, dispatch, navigation and destruction.

## Decisions from rendered comparisons

- [Camp baseline](before/camp.png) and [first pass](pass1/camp.png). The tents lacked the approach and skyline of the concept painting. Timber paths connect them. The rear lookout lies beyond the playable boundary. The radio frame uses the existing antenna. [The workshop](pass1/yard.png) still looked flat, so the [second pass](pass2/yard.png) added a pitched roof, a chimney, indoor work surfaces, a path and planting.
- [Village baseline](before/village.png) and [settlement pass](pass2/village.png). Corner plants, shutters, window boxes, lamps and roof details use existing wall anchors. Central open ground stays available for vehicles. Empty plazas and repeated cottage forms remain apparent at distance.
- [Oakheart](pass3/oakheart.png), [Frostwatch](pass3/winter.png) and [Sunstone](pass3/sunstone.png) use a timber bell tower, split northern peaks and a lower colonnade with terracotta domes. The first Oakheart moss strip crossed the heraldry. The revision clears the central pennant. [Guard rooms](pass3/room.png) gained map rails, joinery, light and textiles using existing furniture positions.
- Conifer spread, lean and hue respond to the same position hash at each detail level. Snow branch depths vary by tier. Branch and stone clumps concentrate around the forest edge. Wind remains subject to the existing renderer.
- Damage uses the existing state transitions. The masonry batch has space for six additional material-specific pieces on up to forty damaged sections. Other damaged sections retain their original four slots. The detail pool clears during world synchronization. Gable trim now ends at the fixed truss. No extra physics bodies or navigation obstacles were added.

Gameplay floor plans, collision dimensions, spawn search, route rules and terrain heights were kept. Remaining human checks include actual devices, doorway clipping at oblique angles, long-range transitions and sustained pacing under simultaneous destruction.
