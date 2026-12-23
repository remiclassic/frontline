# Crownpine • Ironwild pilot

[Open the capture gallery](index.html) · [Warcamp](camp-sheet.png) · [Shape and paint](form-sheet.png) · [Growth studies](seed-sheet.png) · [Distance models](lod-sheet.png) · [Performance](performance.md)

## Placement and rollback

The playable courtyard uses one Crownpine at (12.483, −11.426). The old fir, its planting code and the western garden remain available. `play.html?camp&legacyFir` restores the old eastern garden for that load. Remove the Crownpine conditional inside `gardens` in `src/warcamp/Settlement.ts` for a permanent rollback. No save migration is involved. The Valen miniature and headless world generation keep their existing garden. The collision cylinder stays at radius 0.277 × size and top 3.922 × size above ground. The tree rises from the new soil surface. The art extends past the cylinder, particularly at the roots. Walking clearance and combat sightlines have not had a full playtest.

## Generate and reuse

```ts
import {crownpine} from './src/world/Crownpine'
import {worldTrees} from './src/world/TreeCache'
import {crownpineMaterial} from './src/world/CrownpineMaterial'
import {crownBed} from './src/warcamp/CrownBed'

const study = crownpine(0, {seed: 67, height: 11.2, tiers: 7, bend: 1, roots: true})
const levels = worldTrees.get('crownpine', false, 67, false)
const material = crownpineMaterial()
const garden = crownBed(false)
```

Use a small bounded set of seeds. The single-level builder returns owned indexed geometry. Dispose it after use. The world uses TreeCache snapshots and groups instances in VegLod sectors. Each tree uses one material across its five levels. Do not call the builder per frame. For standalone models use the game's renderer, LOOK uniforms and the shared material. The independent bed is an accent for a garden, with three draws, outside the per-tree budget. Its geometry should stay out of forest batches.

Height is in game units. Girth, spread, density, volume, bend, asymmetry and wind are factors with a default of 1. Tiers defaults to 7. Use the option names `girth`, `spread`, `density`, `volume`, `bend`, `asymmetry`, `wind`, `tiers`, `roots` and `palette`. Palette accepts six sRGB integers ordered shadow through highlight. Stick near the defaults for consistent clipping and budgets. The six profiles vary shoulder, sag, split, twist, depth and pitch. Only the standard form has been evaluated. Age, snow and damage forms are gated on art approval.

The indexed surfaces carry baked color, UVs and paired bend/flutter weights. The shared tree position node handles world wind. Far levels are rigid. Tree material keeps the game's snow and rain color response, with illustrated directional bands and a roughness split. The generated 512² RGB wash atlas uses mipmaps. Run `python tools/crownpine-paint.py` with Pillow to regenerate it. The garden uses the Armory quarry cutter and existing masonry atlas. Art relies on the game ink pass plus painted edge darkening that fades from 12 to 43 units. There is no separate vegetation outline pass or per-polygon stroke. Low/touch uses the game's earlier transitions and omits the hero on touch. Ultra and High share the main geometry.

## Review

Run Vite at 127.0.0.1 port 5792. With Chrome and playwright-core installed in the project or under node_modules/.tree-tools, run `node tools/crown-review.mjs` with each argument set below. Outputs overwrite their corresponding review files.

- `all` captures the studio, fixed-camera comparisons, profiles and levels.
- `one gpu` and `one mobile` capture the WebGPU studio and a touch-emulated Chrome viewport.
- `camp` and `camp old` use the game renderer and the same camera sequence. The original placement passes through the existing biome selector. The studio reference is a fixed seed fir.
- `sheets` assembles the gallery captures.
- `bench` and `map` run the synthetic and generated-world comparisons. Run separately with the machine idle.

The studio uses controlled lights and no camp postprocessing. Use Warcamp frames for actual lighting and scale. Relative to the reference, the game tree is narrower, the branches more angular, the planter smaller and the bark more regular. The bed uses approximated moss, trailing leaves and flowers. No dedicated petal or needle litter system was added. The horizon model is a coarse silhouette. Level changes are discrete. The last wind cleanup removed residual motion on distant wood and tips after studio capture. Physical mobile hardware remains unverified.
