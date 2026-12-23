# The Copper Acorn V5 · Warcamp

[Comparison](overview.jpg) · [V4 and V5 details](details.jpg) · [Touch comparison](mobile.jpg) · [Play](https://frontlineascendant.com/play.html?camp)

The entrance, foundation footprint, seating locations, bar, fireplace, tree and player routes retain V4 coordinates. The cross roof and chimney rise higher behind the main gable. The flue collider and smoke outlet follow the masonry. The eaves turn up at the tips. Each shingle has a dark uphill end and lifted lip. Stone shoulders pick up warmer light above cooler, deeper course joints. The concept still shows more roof behind the gable and gives the hanging sign more open sky.

## Touch study

Desktop Chrome emulating WebGL2 touch at 844 × 390, two runs per version at the same front camera, low quality. Times in ms. Frame intervals include browser scheduling.

| Sample | Median frame | p95 frame | Median GPU | p95 GPU |
|---|---:|---:|---:|---:|
| V4 A | 4.0 | 5.3 | .573 | 1.157 |
| V5 A | 4.2 | 4.9 | .528 | 2.053 |
| V4 B | 4.3 | 5.3 | .534 | .632 |
| V5 B | 4.1 | 5.1 | .528 | .636 |

Touch street geometry falls from 30,546 triangles (30,162 plus 384 instanced strips) to 27,246, down 10.8%. Both exclude the unchanged cellar bottles. Full scene calls fall from 147 to 146 and main mesh storage from 12,969,252 to 12,599,432 bytes. Touch uses simpler furniture at the same anchors, batched roof trim, and a 512 × 384 painted sheet (36,144 bytes) in place of 1536 × 1152 (124,616 bytes). Base wash texture storage is shared. Median frame times were effectively unchanged and high-percentile GPU samples varied. No physical phone or sustained thermal test.

## Verification and release

TypeScript passed. 157 of 159 tests passed. The two known Armory ground-height probes still fail at Burr and the aisle. The V5 walk reached X 22.63 with zero rise. Oak, Pip, Nell and Tess appeared in the activity, with bar and piano controls available.

GitHub Pages release [af1ccf40](https://github.com/remiclassic/frontline/commit/af1ccf40bb01f9591ec46ef5036d3a9acc7e679f) follows 128d8330. The isolated Pages index contains play.html and 83 new hashed dependencies. The build integrates all nine Crownpine profiles and excludes the concurrent botanical preview. Staged WebGPU and WebGL2 checks confirmed the Armory, Barracks, Tailor, Quartermaster and Copper Acorn. V4 generator snapshots are under v4/. No live multiplayer session was exercised.
