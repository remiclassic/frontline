# Environment art review

Green Valley became the first test bed. The [original camp](before/camp.png) had little separation between tents. [Pass one](pass1/camp.png) raised and trimmed the command canopy, but the pennant concealed the antenna. [Pass two](pass2/camp.png) dressed breakable supplies and showed the mast, while the dish was still edge-on. [The revised camp](after/camp.png) turns the dish toward the road, adds the chart table, ground clumps and a stand of trees beyond the movement boundary.

[Winter pass two](pass2/winter.png) exposed detached deadwood and exaggerated notches. The next pass rejoined the upper limb and softened the branch pattern. Static and breakable trees now share the crown generator. Distant snow firs use a reduced mesh. The towers gained masonry arches, corbels, room supplies, sill details and regional roof trim. All new dressing is visual. No movement bounds, terrain heights, procedural gameplay random calls or destruction rules changed.

## Final conifer and renderer checks

The intermediate [patrol view](after/patrol.png) exposed stacked triangles in the Green Valley treeline. A [first pass](pine1/patrol.png) gave each crown a spiral of individual boughs. The [revised patrol](final/patrol.png) also corrects doubled vertical scaling and aligns branch tips with the central stem. The near, medium and distant pines now use 154, 66 and 24 triangles respectively. The [latest camp](final/camp.png) includes the new curtain folds.

| Final WebGL 2 sample | Calls | Triangles | Navigation to review image |
|---|---:|---:|---:|
| [HQ](final/camp.png) | 35 | 116215 | 4900 ms |
| [Frostwatch](final/winter.png) | 132 | 547644 | 1704 ms |
| [Patrol](final/patrol.png) | 178 | 426527 | 2904 ms |

The renderer changed concurrently, so counts do not isolate tree geometry. Elapsed times include page loading, initialization and scripted stepping. They vary with browser caches and shared system load. [WebGPU winter](checkgpu/winter.png) produced 132 calls and 546444 triangles in a separate run with 4501 ms from navigation to review image. Its cast shadows returned after the renderer fix. The earlier aftergpu folder records missing shadows and a GPU validation error. The checkgpu repeat monitored console errors. The friends scene is an extra randomized two-frame spawn check on default quality, outside the repeatable medium comparisons.

## Intermediate scripted comparisons

Use `node tools/environment10.mjs review` with Chrome and the project Playwright tooling installed. Append a comma-separated scene list to restrict the run. A sample name ending in gpu requests WebGPU. Check the backend reported in the JSON. FRONTLINE_REVIEW_URL can point to the root of a separately served checkout. Captures below compare the frozen baseline with a working development build including concurrent changes.

WebGL 2, medium, 1000 × 550, 12 stepped frames. Counts are renderer statistics for the captured frame. They do not measure FPS. The patrol view is the player camera with HUD. All other views use fixed review cameras.

| View | Prior | Revised | Draw calls | Triangles |
|---|---|---|---:|---:|
| HQ | [before](before/camp.png) | [after](after/camp.png) | 56 → 60 | 137635 → 161908 |
| Village | [before](before/village.png) | [after](after/village.png) | 144 → 149 | 311863 → 341821 |
| Treeline | [before](before/woods.png) | [after](after/woods.png) | 152 → 156 | 322993 → 352927 |
| Frostwatch | [before](before/winter.png) | [after](after/winter.png) | 159 → 171 | 820088 → 767466 |
| Oakheart | [before](before/oakheart.png) | [after](after/oakheart.png) | 161 → 167 | 360071 → 420614 |
| Courtyard | [before](before/court.png) | [after](after/court.png) | 112 → 117 | 236673 → 273005 |
| Sunstone | [before](before/sunstone.png) | [after](after/sunstone.png) | 130 → 140 | 504110 → 614256 |
| Patrol | [before](before/patrol.png) | [after](after/patrol.png) | 210 → 211 | 463523 → 492318 |

The largest triangle increase was Sunstone. Limiting the added perimeter grove to temperate pine maps saved around 30k triangles there in a second capture. The court and village still have broad open ground, distant trees still simplify, and the low-poly detail falls short of the painted reference. Physical device pacing, extended traversal and human visual review remain open. TypeScript and the 80 checks across world, maps, destruction9c and navigation9c passed locally.
