# Tree rendering by map

Registry audit of 55 entries in src/world/maps/index.ts. Species columns show configured inputs before Forest.speciesAt and landmark promotions. A scatter route does not guarantee trees on any particular patch of terrain. The inventory describes code paths, not visual test coverage.

| ID | Map | Inputs | Rendering route |
| --- | --- | --- | --- |
| valley | Green Valley | pine / broad | Shared scatter |
| dust | Dust Basin | palm / cactus | Shared scatter |
| frost | Frostline | snowpine / dead | Shared scatter |
| iron | Iron District | broad / dead | Shared scatter |
| coast | Broken Coast | palm / broad | Shared scatter |
| alpine | Alpine Divide | fir / pine | Shared scatter |
| reactor | Reactor Zone | broad / dead | Shared scatter |
| medcoast | Mediterranean Coast | cypress / olive | Shared scatter |
| jungle | Emerald Jungle | jungle / palm | Shared scatter |
| capital | Capital District | broad / cypress | Shared scatter |
| oakheart | Oakheart Keep | pine / broad | Shared scatter |
| frostwatch | Frostwatch Citadel | snowpine / dead | Shared scatter |
| sunstone | Sunstone Fortress | palm / cactus | Shared scatter |
| ironwood | Ironwood Valley | fir / broad | Shared scatter |
| shattered | Shattered Coast | palm / jungle | Shared scatter |
| twinfang | Twinfang Canyon | dead / cactus | Shared scatter |
| frostbite | Frostbite Pass | snowpine / dead | Shared scatter |
| kingsfall | Kingsfall Citadel | broad / cypress | Shared scatter and Pilgrim Market wisteria |
| ashwick | Ashwick City | broad / cypress | Shared scatter |
| blackhammer | Blackhammer Works | broad / dead | Shared scatter |
| hollowlands | The Hollowlands | fir / broad | Shared scatter |
| dreadmarsh | Dreadmarsh | cypress / dead | Shared scatter |
| emberfall | Emberfall | dead / pine | Shared scatter |
| ravenspike | Ravenspike Trenches | dead / fir | Shared scatter |
| briarwood | Briarwood Cut | broad / fir | Shared scatter |
| greywatch | Greywatch Heights | fir / pine | Shared scatter |
| mourning | Mourning Bells | broad / dead | Shared scatter |
| titans-reach | Titan’s Reach | pine / fir | Shared scatter |
| oathstone | Oathstone Hall | snowpine / dead | Shared scatter and planted snow firs |
| vermilion | Vermilion Steps | broad / pine | Shared scatter |
| silt | Silt Gardens | palm / cactus | Shared scatter and Silt Gardens date palms |
| meridian | Noon Meridian | palm / cactus | Shared scatter |
| longnight | Long Night Station | snowpine / dead | Shared scatter |
| reedlight | Reedlight Ferry | dead / broad | Shared scatter |
| cinder | Cinder Crossing | dead / dead | Shared scatter |
| hollow | Hollow Cathedral | dead / broad | Shared scatter |
| glacier | White Rib Glacier | snowpine / dead | Shared scatter |
| cairns | Antler Cairns | snowpine / dead | Shared scatter and scenic snowpines |
| understep | Understep | snowpine / dead | Shared scatter |
| exchange | Nine Lift Exchange | broad / dead | Rural scatter disabled |
| ebbgate | Ebbgate | palm / cypress | Shared scatter |
| ledger | Ledger Steps | palm / cypress | Shared scatter |
| loft | Smugglers' Loft | palm / broad | Rural scatter disabled |
| windlass | Windlass Cay | broad / pine | Rural scatter disabled |
| chainhaven | Chainhaven | palm / broad | Rural scatter disabled |
| lanternfleet | Lantern Fleet | broad / pine | Shared scatter |
| farlantern | Far Lantern | palm / broad | Rural scatter disabled |
| whirlpool | Great Whirlpool | palm / broad | Rural scatter disabled |
| sounding | Sounding Line | palm / broad | Rural scatter disabled |
| sunspire | Sunspire | cypress / olive | Shared scatter |
| bellgarden | Bellgarden | broad / fir | Shared scatter |
| rimeworks | Rimeworks | snowpine / snowpine | Shared scatter |
| brassworks | The Brassworks | fir / broad | Shared scatter |
| starfrost | Starfrost Pass | snowpine / snowpine | Shared scatter |
| amber | Amber Crucible | fir / broad | Rural scatter disabled |

## Other routes

- Warcamp uses the shared forest and the hand-placed Settlement planting callback. TrainingValley builds its fixed stands from treeModel.
- Big Valley uses shared forest outside the hunt area. ValleyView scales shared fir and pine models to the original falling length. The simulation retains the pivot and collision. Ember Pass and the Shatterpeaks use WorldBuilder scatter.
- Frostfall keeps its leafless winterElm street trees in the city mesh and uses planted conifers. The bespoke Frostfall street spruce and winter elm retain their scenery batches and gain flared foundations. Oathstone bakes shared snowpine geometry into its scene.
- Bellgarden pots and Orchard blossom trees use shared foliage lobes. WildDistricts and WildWonders already use lobes. Their trunks, flowers, architecture and hand-placed landmarks stay in the local scenery batches. The Pilgrim Market specimen retains its custom boughs and hanging flowers.
- BankWorldArt, QuayWorldArt, Ranges, AncientLands, IsleTerrain and the Ascendant relief use shared lightweight skyline conifers for background or miniature scenery. Relief broadleaves use shared lobes. These static batches do not get individual LOD or wind. The sculpted AncientLands landmark tableau remains bespoke.
- Cairns and Silt keep their original collision declarations, with map-local CPU templates stamped from treeModel into architecture batches.
- Editor-created fields retain MapStore tree inputs and follow the same WorldBuilder path. Atlas offshore and indoor exclusions remain in place.

## Bridge landmarks and inspection

Green Valley's two framing trees are hand-placed elders in WildDistricts. Their anchors at (-139, 137) and (-120, 124), reserved ground, lantern rig and gameplay boxes remain in place. Their twisting boles use the high-detail ring path, root tips sample the hillside and paired branch tips use the shared oak foliage banks. The existing scenery shader reads their height tags for wind. These elders stay in their scenery batches at all distances.

Run the development server and open [the inspector](../trees.html) through Vite. Add `?webgl` to force WebGL2. Choose a species, variant and season, then orbit or zoom. Auto uses the preset distances and the camera projection. Manual LOD overrides the distance choice. The wireframe shows the selected mesh. The collider overlay represents a unit-scale wild tree cylinder, so it cannot stand in for the custom landmark boxes or falling hunt trees.

The five slots share geometry where a silhouette already meets the next budget. Bare trees, palms and cacti reuse their nearest mesh for the first two slots. Cacti and snags retain their open silhouettes at the horizon. Ordinary sectors select one of six map-local templates deterministically. The sparse elder fig and wisteria batches use one seed apiece per world. The low and touch paths skip the most expensive slot. The shader receives normalized two-byte wind data per vertex. Ordinary roots use selective burial determined by the local grade.

## Mobile rendering

Touch builds skip construction of the highest-detail slot and reuse the same geometry for both close slots. Normal vectors use signed normalized bytes. Color channels use native half floats where available, retaining the original float data on other browsers. Position remains full precision.

Every instance retains its original transform for re-entry. On low quality or touch, a radial limit follows fog distance with outward rounding, a motion allowance and a margin for crown extent. Each batch has an occupied box and sphere. For the two most distant tree levels, surviving batches check cached instance spheres and stop at the first intersection. Bounds are rebuilt only when instance data changes. Near and middle-distance placements return unchanged after a camera or weather transition.

## Regression checks

Run `npx vitest run tests/meadowVisibility.test.ts tests/mobileGrove.test.ts tests/treeLevels.test.ts tests/treeTransitions.test.ts tests/forest.test.ts tests/foliage.test.ts tests/veglod.test.ts tests/valleyForest.test.ts`. Set `TREE_PROFILE=1` and add `--disableConsoleIntercept` for a headless CPU sample. This exercises 100 alternating five-metre camera steps per map after warm-up. It excludes cover streaming, draw submission and GPU work.

In the first pass on the development machine, the two Green Valley runs took 0.159 and 0.146 ms median, 0.652 and 0.256 ms P95. Frostline took 0.228 ms median and 0.426 ms P95. The same valley view returned 66 tree batches and 224,207 triangles both times. Both passes produced the same instance counts from nearest through horizon (18, 57, 257, 689 and 1,603). The disposal test observed release notifications for every shared geometry and instance mesh. GPU driver reclamation and long-session memory use still require separate measurement.
