# Inventory and migration order

[Measured mesh inventory and map slots](inventory.md) · [Raw bytes and bounds](inventory.json). The browser audit uses seed 66, both seasonal inputs, no preview flags. The map table lists biome defaults. Editor maps also use MapStore's ten TreeKind IDs.

1. Retain the original generators. Forest.speciesAt promotes pine or fir to cedar, broad to oak, maple or birch, and Briarwood fir to maple, broad or larch. Forest.landmarkTrees selects elderFig or wisteria on rainy, non-winter maps subject to spacing. Oakheart and Reactor default to autumn. Preserve season, plant records and hash order. No separate corrupted ID appears in TreeLevels. Dead snags, wetland trees, magical wisteria, ancient figs and their glow sites stay distinct.
2. Review oak and broad as Ironwood, maple as Amberleaf, elderFig as Ancient Ironwood, wisteria as Amethyst Willow. Keep birch, olive, cypress and jungle distinct. Orchard.blossomTree has static lilac, cherry and apple forms used in Settlement, Bellgarden, Vermilion and PilgrimApproach. Rosebloom must retain the existing Warcamp bed, shop clearance and cylinder. Do not substitute for hanging architecture decorations in Orchard.cascade.
3. Review palm, cactus, dead and the five wild conifers independently. Warcamp already has CampEvergreens V4. Retain original planted pine, fir, cedar, larch and snowpine keys. Preserve autumn larch and snow. Review the remaining custom landmarks separately before replacing their static geometry.
4. Gate each replacement by ID. Remove the ID and reload for rollback. Never alter the original procedural simulation, placement, trunk radius, paths, nav or gameplay random stream. Approve silhouettes, wind, timing and mobile hardware per biome before deployment.

## Existing rendering

WorldBuilder.addInst stores nine placement values. Its world tree cache snapshots five levels per species, season, seed and compact mode. Six sector variants plus special camp profiles feed VegLod. It uses instanced transforms, visibility bounds, projected distance and staggered thresholds. The nearest two levels normally cast, touch Crownpine skips the hero and live caster. Forest meshes are colored geometry using Look.treeMat. Crownpine uses UV cutouts, bark, packed normals, color and treeMotion, with opaque skyline meshes. Look drives world-phase sway, tip flutter and distance fade. Orchard uses static GeoAcc and street wind. Collision is built separately from the visuals. The Valen miniature and authored scenery do not necessarily use WorldBuilder's tree materials.

## Special locations to keep separate

- Conifer.evergreen, Forest.treeModel and TreeLevels are the regular paths. ScenicTrees feeds static Cairns snowpine and Silt palms. Oathstone embeds a snowpine mesh. FrostfallStreetArt.winterSpruce authors individual limbs.
- Inspect the green cone plantings in atlas/Chainhaven at lines 310, 350, 358, 371, 503 and 526 and DistrictGate near 220. SkylineTree covers AncientLands, BankWorldArt, QuayWorldArt, IsleTerrain and ascendant/Relief. Woodland.pine builds stacked lobed tiers for Showcase. Western has miniature pines. These use static material batches with no cutout UVs.
- DynProps.pine has breakable trunk stages. ValleyView and sim/Valley have fall animation and independent collision. PilgrimTree, WildWonders and the miniature landscape have individually authored landmark geometry. Preserve their interaction and attachment points. Do not alter roof cones, cartography, badge names or log props.


## Preview coverage after the audit

Orchard, ScenicTrees, the six Chainhaven placements, DistrictGate, Oathstone and FrostfallStreetArt can forward opted-in trees through BotanicalStamps into a registered world batch. Detached geometry falls through to the original builder. Verify attached scenery and animation individually before extending this path to miniatures, landmarks or breakable props. Removing the preview parameters and reloading restores the original placements.
