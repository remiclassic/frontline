# The Forty Stitches • Player guide

From **Warcamp → Customize → Armour collection**, use the arrows above the model to choose a character. Drag the model or select **Spin** to see the back. Anyone can try on all 40 sets and 12 individual pieces from the start.

[Open the wardrobe](https://remiclassic.github.io/frontline/play.html?armour) · [Dye studio](https://remiclassic.github.io/frontline/play.html?dyes) · [Weapon skins](SKINS.md) · [Browse all recipes and unlocks](README.md#all-40-sets) · [See the cloaks](cloaks.jpg)

![Hawthorn trying on Sorrel’s Page in the Armour collection, with the Tailor’s recipe and ingredient counts](wardrobe.jpg)

## Your first outfit

| Start with | How to get it | What to try |
|---|---|---|
| **Sorrel’s Page** | Visit Sorrel’s Garden once. Weave 2 Cotton into 3 Cloth. Spend the cloth, 2 Flax and a bunch of Wildflowers at the Sewing Table or in the collection. | Turn the model around to see the scalloped green cape. |
| **Tin Kestrel** | Gather at Copper Cut. Smelt 2 Iron ore and 2 Coal into 4 Iron ingots. Use the ingots and 2 Copper at the Blacksmith or in the collection. | Look for the beak above the brow and folded wing shoulders. |
| **King’s Post** | Finish the Crown Courier errand and report back to Reed. | Pair the Post Cap and Dispatch Coat with the Petal Pads and Herbarium Cape from Sorrel’s Page. |
| **Mint Sprig and Button Brigade** | Craft the supplied Rowan Cape and Sunwheel Guards in the introductory lessons. Each lesson gives you a separate accessory. | Mix the headpiece and shoulders with any coat. |

**Craft set** shows the cost before you confirm. If an ingredient is missing, open **Design & directions**. Guild recipes spend gathered inventory. The two Wild Frontiers commissions spend recovered stock at the Lodge. Laurel purchases draw from the same balance as the Armour Shop and celebrations.

## Dye your armour

Open **Warcamp → Customize → Dye studio**. Pick **Equipped** to work on a mixed outfit or open a design from the Armour collection. Choose a piece, then **Main**, **Trim** or **Accent**. Pick a swatch and use **View saved** to compare it with the current colour. You can preview locked colours and designs. **Apply colour** saves one change to an owned piece.

| Palette | How to unlock it |
|---|---|
| 5 starter colours | Raw Linen, Storm Slate, Banner Crimson, Guild Cobalt and Deep Pine are ready immediately. |
| 15 craftable colours | Choose **Craft** to see recipes and inventory counts. Start with [Briar Rose](https://remiclassic.github.io/frontline/play.html?dyes=rose). Gather 2 Berries and a bunch of Wildflowers in Sorrel’s Garden, select **Craft dye** and confirm. |
| 12 earned colours | **Earn** shows each goal and your progress. Earn Bronze in Basics for Drill Bronze, revive 25 teammates for Field Poppy or earn Gold in all seven training sections for Crown Gold. Existing achievements count. |

Unlocked colours are permanent and reusable across the squad. Each character remembers the colours of each specific piece, even when you take it off. **Original** restores one channel when you apply it. **Reset piece** restores all three after confirmation. Presets and **Copy to squad** include the colours of the equipped pieces.

![Hawthorn wearing a pink hood, cobalt shoulders, a crimson coat and a slate cape in the Dye studio](dyes.jpg)

## Build a look

1. Pick a card. On a locked design, click a named piece to preview just that piece over your current outfit. **View worn** shows what you have equipped.
2. On an owned design, choose **Equip full set** or select pieces one at a time. **Head**, **Shoulders**, **Plate** and **Cloak** can all come from different designs. Plate includes gloves, legs and boots. Cloak includes the scarf.
3. Select a worn piece again to remove it. **Clear armour** restores that character’s underlying outfit. **Copy to squad** asks before replacing the other seven fittings, including empty slots. The characters keep separate fittings after the copy.
4. **Pin goal** keeps one design handy. Open the collection from a match report to check progress or try on a new reward. The pin clears when you unlock the design.

[See Clover on the victory podium](podium.jpg) wearing the Post Cap and Dispatch Coat from King’s Post with the Petal Pads and Herbarium Cape from Sorrel’s Page.

Each unlock is available to all eight characters. Unlocks never change what you wear automatically. The designs affect appearance only. Your hunt protection, class abilities and equipment stay in place. An equipped Hollow Night transformation can cover your armour. Remove it at the Tailor to reveal your outfit.

![Eight playable characters wearing different combinations of armour made with the game’s 3D models](characters.jpg)

## Work towards a rarer design

Use the level filter to move from **I · First steps** to **V · Prestige**. There are 14 craftable sets, 16 earned sets, eight mastery sets and two Laurel purchases. The **Solo** filter includes eight individual rewards and four rumours.

- **Rumours** start at Warden Lark, Burr, the empty chair and the blank map. Visit the indicated place, accept the clue and return to collect the piece. A completed objective still counts if you discover the clue later.
- **Clean Sweep** needs a successful hunt with all three plates broken and every site completed for each beast. Each species can be finished separately. A plate from one run and a site from another cannot be combined.
- **The Forty Stitches** unlocks when you own any 30 of the first 39 sets. The reward itself fills stitch 31. Each missing set leaves its own open loop on the cloak. The ring closes at 40. Individual pieces do not count.

![Backs of the eight outfits, including the collector cloak and its forty stitches](cloaks.jpg)

## Saves and older characters

Progress is local to the browser and game address. Use the game’s save export and import when changing browsers or moving to a different address. Existing milestones are credited when their records contain enough evidence. Three new challenges start tracking with this update because earlier saves did not record distinct piano requests, played Azure 2–0 Arena wins or all sites and plates in the same successful hunt. The three-brazier win for Burr also needs a newly recorded hunt.

Resetting Career removes its Laurel purchases. Earned designs, crafted pieces and any remaining fitted groups stay in the hunter record. Export a backup before resetting progress.

## Running locally

After `npm run build`, run `node tools/dye-studio.mjs` and repeat with `--touch` to check crafting, earned colours, mixed outfits, squad copies and persistence in disposable browser profiles.

Start the project with `npm run dev` and open `/play.html?armour` on the printed server address. Use `?armour=06` to preview Orchard Breaker or `?armour=S09` to go directly to Lark’s rumour. Opening a link never spends materials or equips an item.

The models are assembled from [native 3D geometry](../../src/render/creatures/stitches/) on the existing character rigs. [The catalogue](../../src/core/StitchDesigns.ts) holds stable IDs, shapes, materials and unlock text. [Fitting and reward reconciliation](../../src/core/StitchWardrobe.ts) is separate from functional equipment.

For browser regression checks, run `node tools/stitch-bench.mjs`, `node tools/stitch-bench.mjs --touch --webgl` and `node tools/stitches.mjs` from a checkout with Chrome and Playwright Core available. Each uses a disposable browser profile. The bench checks gather and forge from scratch. The collection check also uses a returning-player fixture and an accelerated match to verify the unlock and return flow.
