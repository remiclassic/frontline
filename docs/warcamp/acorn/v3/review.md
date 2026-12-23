# The Copper Acorn · Ironwild V3

Local playable candidate. [Gallery](index.html) · [Comparison](overview.jpg) · [Floor plan](plan.svg) · [Timings](performance.md)

## Art review

The brief's strongest image is a bright open room inside a heavy dark frame. The [massing study](massing.jpg) tests the gable and open bay before surface work. A squeezes the crest, C leaves too much blank wall. B has the closest ratio of gable to public room. The lower frontage spans roughly 12.5 m versus 9.6 m. The two porch posts leave 6.835 m clear compared with about 4.5 m previously. The rear narrows between the gate road and the adjacent market.

[Iteration record](passes.jpg)

- C. The taller frame and curved overhanging roof gave the hall weight. V2's small awning, seal and closely spaced furniture still left the center visually pinched.
- D. The larger copper body, overlapping scales, lobed leaves, ring and mounting studs project forward between paired windows. A deeper striped canopy spans the opening. The X braces across the old counter still read as a barrier.
- E. Recessed cabinet doors replace the X braces. The bar and cellar shelves move left, the fire, flue and smoke move right. Offset benches flank a continuous runner. The street view still lost the right gable to pink leaves.
- F. The lilac, planter and collision move together beyond the plaza bench. More subdued glazing, hearth shading and copper highlights separate the materials. Warm wood and cool masonry share the existing Ironwild material system. The highlights on the seal are painted into vertex colors and stay fixed as the camera moves.
- G. The plaza changed the distance to the mesh bounds. Reduced LOD distances keep close details out of the street view. Distant flowers and barrels simplify away. Keep shelves under the instanced bottles and retain roof, sign and acorn. Recessed awning scallops were deepened after checking street height.

## Remaining differences

The concept shows a brighter rim on the stone and individually articulated roof edges, more abundant trailing flowers and a cleaner outline against the sky. The playable street has a close neighbor, cart, wandering visitors and residual leaf overlap at the outer right eave. The hanging sign is less visible. The forward gable hides more of the cross roof and flue. The fire is more angular and the awning underside darker. The room has longer shared tables and the actual host stands near the entrance. The interactive staff appear in the tavern activity. No duplicate bartender was placed behind the counter. Art and physical mobile approval remain open.

## Validation

TypeScript passed. The 18-file regression run passed 157 of 159 tests including the Acorn, world quests and tavern systems. The Acorn test probes the gate edge, entry width, the central route, staff clearance, seating, tree, bench, counter, stove and quality transitions. A browser walk reached world X 22.65 from the street with zero measured rise, returned and opened the tavern. The activity showed Oak, Pip, Nell, Tess, beer and piano. Quest, save and network protocols are unchanged. No live multiplayer session or complete story playthrough was run.

Separate Armory investigation reproduced the two existing failures in warcampWorld.test.ts. Burr at (-18.65, -9.45) and the aisle at (-18.5, -8) intersect the deck from Y 4 with a 0.40 m step. Ground probing at 0.50 m finds Y 4.42 and both probes clear there. Verify stair traversal from the preceding tread before changing those assertions. No Armory code or tests changed.

## Reproduction and recovery

Run from the project root with Chrome installed. The comparison camera uses local (-0.35, 2.48, 12.59), target (0, 4.03, -1), 43 degree field of view and night lighting. The reference is the supplied artwork with its own framing. Characters move during capture. The intermediate studies use the same framing at mixed resolutions.

```
node tools/acorn-massing.mjs
node tools/acorn-v3.mjs Original --original --hero --hd --skip-kit
node tools/acorn-v3.mjs V1 --v1 --hero --hd --skip-kit
node tools/acorn-v3.mjs V2 --v2 --hd --review --profile
node tools/acorn-v3.mjs V2gl --v2 --webgl --bench --skip-kit --pair
node tools/acorn-v3.mjs Copper --hd --review --props --profile
node tools/acorn-v3.mjs CopperGL --webgl --pair --bench --skip-kit
node tools/acorn-v3.mjs CopperFar --hd --far --skip-kit
node tools/acorn-v3-sheets.mjs
```

The capture tool substitutes snapshots in memory. Original sources live in ../original, V1 in ../v2/v1 and V2 in ./v2. To revert just this reconstruction, compare Acorn.ts, AcornRoof.ts, IronwildTavern.ts and Settlement.ts in src/warcamp and tests/warcampAcorn.test.ts with the matching V2 .txt snapshots. Restore only the tavern changes, preserving unrelated work in shared files. No production deployment.

