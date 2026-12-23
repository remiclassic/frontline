# Crownpine V3 • natural evergreen sprays

[Gallery](index.html) · [Three generations](compare-sheet.png) · [Branch trials](bough-sheet.png) · [Geometry](form-sheet.png) · [Warcamp](camp-sheet.png) · [Daylight forest](forest.png) · [Performance](performance.md)

## Review status

V3 replaces the single V2 eastern courtyard pilot. All forest substitutions are confined to the review tools. The V3 brief came with no separate forest image. The available visual references were the earlier Warcamp concept and V2 captures. The [new grove](forest.png) can be compared with [V2 in the same clearing](../crownpine-v2/forest.png). A direct comparison to the requested external forest reference is still outstanding. This is a review candidate.

## Construction decision

| Study | Observation | Use |
|---|---|---|
| A · opaque | The sawtooth wings read as a repetitive row of chevrons. Low projected overlap, 307 triangles per branch. | Rejected for the pilot. |
| B · folded cutouts | Connected side shoots and the lowest triangle count of the three. Flatter at grazing angles. | Near and medium models with fewer folds. |
| C · hybrid | Strongest individual branchlets and readable woody attachments. Higher raw coverage and more expensive in the prototype WebGPU run. | Close model with one fewer central span than the initial trial. |

V2's comparison shoot used 88 triangles. V3's primary close shoot uses 83. The core is a tapered triangular wood section, running along a curved spine with a shallow initial slope and increasing terminal droop. Paired laterals start at staggered sockets. A central folded spray and six angled smaller sprays share a single indexed mesh. An extra set of shorter shaded shoots breaks up gaps along the stem. Lower boughs extend farther outward. The trunk retains V2's root flares with increased section irregularity and curvature.

The eight tiles of [the offline atlas](../../src/world/crown-sprays.png) include primary, lateral, young, mature, sparse, dense, fine and frost treatments. Run `python tools/crown-sprays.py` with Pillow to rebake. UV.x above 2 identifies spray triangles. Other UVs use the existing illustrated bark wash. The shader uses a hard alpha test with a derivative-based threshold that decreases from 0.48 to 0.24 as mip levels become coarser. This approximates coverage preservation. It does not guarantee identical coverage for every distance. No blended canopy surfaces are used. The prototype's additive material measures overlap only.

The shader uses upward-biased normals, baked socket shading, broad directional tint and low-cost backlighting. Emission is disabled. Branch and tip weights feed the existing world-position wind phase. The two distant skyline models skip cutout shading, wind and texture reads. The existing 0.05 foliage ink weight, distance fade, first-two-level shadow policy and 1.5 m LOD guard remain. The 854-triangle middle model costs more triangles than V2. Its enlarged view can reveal folds. The distant models lose fine sprays. Grazing views and camera motion can still reveal aliasing.

## Use and rollback

Use `crownpine(level, {habit:'mature', seed:66})` from src/world/Crownpine.ts and `crownpineMaterial(level)` from src/world/CrownpineMaterial.ts. Levels run from 0 through 4. Reuse the same seed and habit across levels. The game uses TreeCache, instancing and sector culling. Reuse a bounded set of templates. The [habit sheet](seed-sheet.png) shows young, mature, slender, broad, mountain, dense, elder and snow. The snow profile is static. The garden remains a separate asset.

- Load `play.html?camp&crownV2` to restore the saved generator and material in src/world/crownV2. Remove the flag and reload to return to V3.
- For a permanent V2 default, change useCrownV2 in src/world/Crownpine.ts to true and rebuild. Both geometry and material read this flag on initial load.
- `play.html?camp&legacyFir` restores the original pre-pilot fir and planter. No save conversion is involved.

No changes were made to the pilot placement, planter, collision cylinder, navigation, harvesting or networking code. Multiplayer, harvesting and navigation have not been separately playtested.

## Verification

[Backend captures](render-sheet.png) cover desktop Chrome WebGL2, desktop Chrome WebGPU and desktop Chrome with touch emulation and LOD 1 at 390 × 844. The mobile canvas is 390 × 585. Both backends ran the isolated branch trials. The full map and Warcamp captures use WebGL2. Physical mobile hardware, mobile Safari, sustained thermal limits and long moving-camera runs remain unverified.

With Vite serving the project on 127.0.0.1 port 5792 and Chrome plus playwright-core installed, run `node tools/crown-review.mjs` separately with these argument sets.

- `proto`, `proto gpu`, `proto mobile` for overhead, low and end-on branch captures and microbenchmarks.
- `all`, `forest`, `camp`, `one mobile`, `one gpu`, then `sheets` for final review. The comparison sheets also use the retained V1 and V2 captures.
- `bench`, `map`, `map briarwood` with no concurrent GPU tasks, then `node tools/crown-report.mjs`. The uncropped JSON files retain the earlier baseline.
- `node node_modules/typescript/bin/tsc --noEmit` and the Crownpine, treeLevels, treeTransitions, treeCache and forest Vitest suites for regression checks.
