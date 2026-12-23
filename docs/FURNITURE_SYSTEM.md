# Furnishing a room at the Golden Fox

Enter your apartment and choose **Decorate**. The collection has 62 designs, each available in six finishes. The preview uses the same geometry as the object in the room. Search by name or placement, choose a category or rarity, or filter by items in storage, craftable pieces, locked pieces and awards.

Your first room includes a bed, trunk, rug, table, chair, standing lantern, fern, standard, candle, journals, bookcase, clock and two sets of curtains. Try hanging the **Moon moth study** from storage on a side wall. Put a second copy of the **Shelter journals** on top of the **Lending library**.

## Bringing things home

The 52 regular designs are available for Warcamp crowns or through guild materials. The item card shows the exact recipe. Crafting spends materials from the same stores used by the Artisans’ Guild. It adds one copy to housing inventory. Storing a placed piece makes that copy available to any of your apartments.

| Piece | Example recipe | Material source |
| --- | --- | --- |
| Ladderback chair | 2 Timber | Mill Grove |
| Hearthside bed | 3 Timber, 1 Cloth | Logging and weaving |
| Courier’s desk | 2 Hardwood, 1 Iron ingot | Logging and smelting |
| Briar throne | 1 Thornhide, 1 Ironwood | Thornback |
| Frostfang prism | 1 Frost crystals, 1 Hardwood | Frostfang and logging |
| Stonemaw brazier | 1 Living stone, 1 Iron crystals | Stonemaw |
| Stormwing silk | 1 Storm feathers, 2 Cloth | Companion expedition and weaving |
| Leviathan lantern | 1 Leviathan pearls, 1 Ocean scales | Tidebreaker expedition |

Ten additional displays use permanent progress. Open a card and choose **Claim keepsake** once the goal is met. A claim costs no materials or crowns. If the keepsake is already displayed elsewhere, return it to storage before moving it to another home.

| Display | Earn it by | Where it goes |
| --- | --- | --- |
| Thornback tusks | Defeat Thornback in Beast Hunts or Wild Frontiers | Wall |
| Frostfang crown | Defeat Frostfang in Beast Hunts or Wild Frontiers | Floor |
| Stonemaw idol | Defeat Stonemaw in Beast Hunts or Wild Frontiers | Floor |
| Stormwing plume | Defeat Stormwing in Wild Frontiers | Wall |
| Tidebreaker scales | Defeat Tidebreaker in Wild Frontiers | Wall |
| Worldbreaker reliquary | Defeat Worldbreaker in Wild Frontiers | Floor |
| Service medals | Earn a battle medal | Wall |
| Little Crown Keep | Win a campaign battle | Tabletop |
| Veteran’s cup | Finish ten battles | Tabletop |
| Hearthkeeper colours | Earn the Hearthkeeper achievement | Wall |

## Arranging and using furniture

- Floor pieces need clear space away from doorways and the central aisle. Rugs go under ordinary furniture. Outdoor pieces fit on a balcony if the whole footprint clears its railing.
- Wall hangings face into the room. Drapes can go across a window. Toggle them at home to draw or tie them back.
- Small objects need a supporting surface under their entire footprint. Tables, desks, the top of the bookshelf, dressers, cupboards with clear tops and the hearth mantel can support these pieces. The individual shelves behind the books and plates are decorative.
- Approach an object in normal play to sit, rest, open storage, change outfits, review records, read, inspect a display or switch a light. Use the joiner’s bench or baker’s counter to access crafting.

The armour stand and service medal frame are stylized displays. They use the room’s chosen dye and do not mirror the exact outfit or individual medals. The landscape painting is an authored scene. Importing a photograph into that frame is unavailable.

## Implementation and checks

`src/warcamp/housing/FurnitureCatalog.ts` defines stable save IDs, physical dimensions, actions, awards, prices and recipes without loading rendering code. Dimensions are metres. The origin is the centre of the base and local +Z points out of the front. Wall attachments use the same convention. A clear support has a `top` value.

`FurnitureArt.ts` builds faceted parts and fits their extremities to the catalog bounds. `stampFurniture` appends transformed vertices to a room or restaurant batch. `furnitureMesh` creates an independently disposable model for placement. The catalogue has 33,528 triangles across one of each piece. The largest, the china hutch, has 1,744.

`FurnitureIcon.ts` draws each requested design and dye into a software depth buffer. It uses one reusable 2D canvas to store a small PNG preview in memory. The browser can prepare previews during idle time. An isolated headless Chrome measurement for all 62 default previews took 118 ms from an empty cache and under 1 ms with the icons cached. Those times cover thumbnail markup generation alone. They exclude DOM layout, game rendering and display refresh.

Run `node node_modules/vitest/vitest.mjs run tests/furniture.test.ts` to check the inventory definitions, progression gates, model dimensions, orientation, colour changes, switch states, triangle budget and preview coverage.
