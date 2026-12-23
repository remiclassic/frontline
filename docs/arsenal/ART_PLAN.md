# Frontline weapon art upgrade

**Released 15 December 2026** · [Open the live Armory](https://remiclassic.github.io/frontline/play.html?armory) · [Compare the original and upgraded models](compare.html)

The upgrade covers 98 Armory designs, two field finds, the throwing prop and four Sword Arena designs. The local gallery shows the 101 non-Arena models in first person, from the side and at a three-quarter angle. The seven showcase designs appear first. The original proposal and its review checklist follow the results.

| Comparison | Original | Released |
| --- | ---: | ---: |
| Armory pairs with at least 95% silhouette overlap, out of 4,753 | 36 | 2 |
| Triangles in a batch of 32 visible handheld models | 149,404 | 107,500 |
| Geometry bytes for 16 distinct cached models | 9,860,664 | 7,095,000 |
| Draw calls for the batch | 2 | 2 |
| Median elapsed time | 3.4 ms | 3.4 ms |
| 95th percentile elapsed time | 4.4 ms | 4.4 ms |

The isolated WebGL 2 comparison used 144 samples at 800 × 450 on a GeForce RTX 4070 Laptop GPU. The timings cover the model batch alone. A full match also draws the world, characters, lighting and effects.

## Original proposal

**Proposal · 15 December 2026**  
[Browse all 105 current silhouettes and proposed designs](art-study.html) · [Armory catalogue](README.md) · [Art direction, sections 14 and 46](../ART_DIRECTION_MASTER.md)

Start with seven designs. Prove that a player can recognise each one in a small black silhouette, see what it is made of in first person and discover something new when turning it in the Armory. Then carry that standard across the collection.

## Where the biggest gains are

- **Shape.** Minnow, Rosehip and Blue Jay have identical side silhouettes in the baseline test. Mountain Cat and Stonemaw Guardian overlap by 98.3% despite belonging to different families. Across 4,753 Armory pairs, 36 pairs involving 31 designs overlap by at least 95%. Review these together first.
- **Craftsmanship.** The [Sentinel](armory.jpg) has broad, flat colour blocks. [Stormwing](stormwing.jpg) has a distinctive palette, yet its feathers barely affect the outline. Move the character of each piece into its large shapes, the places where materials meet and the surfaces closest to the camera.
- **Geometry.** The 98 stock models range from 596 to 7,376 triangles, with a median of 5,996. Already 69 exceed the art guide’s suggested 5,000 upper target. Simplify unseen faces and repetitive trim to make room for sculpted contours. Spend extra detail where it changes a visible edge, shadow or reflection. Check cost in the running game.

The [visual study](art-study.html) shows current models with written proposals. The comparison uses unpainted side silhouettes, centred and scaled uniformly by longest dimension on a 512 × 512 grid. Overlap is intersection area divided by union area. It flags pairs for inspection and misses differences in depth, colour and movement. Triangle counts include the default model’s child meshes and exclude arms, optional ornaments and effects.

## The first seven

| Pilot | Proposed character | First review |
| --- | --- | --- |
| KR-7 Sentinel | Walnut arch, hand-rubbed edges, recessed brass fox mask and oxblood leather | Can a starter feel valuable with all effects off? Check its separate third-person model too. |
| Minnow | Forked tail, overlapping pearl scales and a dark eye in sea-green enamel | Compare the three sidearms at card size with names and colour hidden. |
| Rosehip | Round petal lobes around a deep garnet, with fine rose-gold veins | Keep the petal shape clear even when the garnet is in shade. |
| Blue Jay | Two swept feathers, a clipped tip and bands of blue, white and ink | Preserve the feather gesture in silhouette and from the player’s angle. |
| Winterblade | Offset ice facets with a branching vein that catches a glint as it turns | Check both faces in motion and the still frame with reduced motion enabled. |
| Starfall | A broken star held between offset brass crescents, with a spark that settles into the centre | Leave open sky between the crescents. Keep the effect within the ornament. |
| Stormwing | Three tiers of violet flight feathers wrap around a storm-glass gem | Carry a pale current along the quills when the existing Hunt gift activates. |

Include **The Ironfang** as a finish on the pilot Sentinel. A carved ivory trophy and blackened maker’s seal should distinguish this named item from both its plain base and the separate Ironfang in the heavy family.

**Pilot review.** Capture matching before and after views in first person, on the turntable, on a nearby character and at actual card size. Present the three sidearms shuffled, without labels, next to their illustrated cards. If the shapes cannot be matched, revise the outline before adding finer decoration. If a design only works with glow enabled, revise its materials.

## How the collection should look

1. **Read the shape first.** Follow the project’s approximate 70% primary form, 25% secondary form and 5% fine detail split. Give each family a recognisable rhythm, then each item one distinguishing curve, opening or stepped edge. Leave some broad surfaces quiet.
2. **Make the materials distinct.** Use hand-shaped facets and vertex colours. Give timber a grain that follows the curve, leather a matte face and rolled seam, metal a narrow polished edge and darker recesses, enamel a deep pooling colour, and crystal a bright inner cut. Concentrate wear where the paws touch. Avoid uniform scratches and repeated gold stripes.
3. **Show the maker up close.** Fit one readable detail near the player’s view, such as a maker’s punch, a repaired stitch or an inlaid crest. Repeat its shape once on the opposite face for inspection. Use the six existing [woodland cultures](../../src/render/creatures/Culture.ts) for heraldry. Keep catalogue origin IDs, player dyes, charms and team markings intact.
4. **Give magic a purpose.** Everyday designs rely on workmanship. The eight pulse designs and two field finds get a contained light source. The twelve Hunt designs get a trophy silhouette and a brief reaction tied to their existing gift. Certain melee pieces catch a glint as they turn. Reserve the clearest effects for rare pieces.

| Existing Hunt gift | Motion within the piece | Designs |
| --- | --- | --- |
| Plate damage | A vein of light splits outwards once | Beastbreaker, Stonemaw Guardian, Thornback Aegis, Cragbell |
| Health | Light gathers into a central stone | Frostfang Repeater, Emberdrake, Rosehart, Bloodbloom |
| Stamina | A shimmer sweeps along a wing or plume | Stormwing, Galefeather, Nightglider, Skylark |

Use shape and movement as well as colour. Decorative motifs must remain distinct from the actual Ember, Frost and Shock loot indicators. Only show a gameplay reaction when the game reports it. Keep the centre of the screen clear. Use steady inlays for reduced motion and a readable static version for low settings and still previews. Avoid persistent particle clouds, full-screen flashes and extra lights on every actor.

## Production order

Each row adds new items. The first five rows cover all 98 Armory designs exactly once.

| Order | Added | Work and review |
| --- | ---: | --- |
| 1 · Pilot | 7 | Establish the seven designs above, the shared material treatment and matching cards. Test the named Sentinel finish. |
| 2 · Starters and sidearms | 10 | Complete the five other starter primaries and the five remaining pistols, including P9. Review all eight pistols together. |
| 3 · Other field primaries | 54 | Work in adjacent family pairs. Review assault with battle, carbines with SMGs, marksman with sniper, light with heavy, then the six shotguns together. Prioritise the high-overlap pairs in the visual study. |
| 4 · Melee | 9 | Complete the other nine handheld melee pieces. Check both sides, sweeping poses, paw clearance and distinct materials in motion. |
| 5 · Enchanted families | 18 | Complete seven pulse designs and eleven Hunt pieces. Compare each Hunt trophy to its closest ordinary counterpart. Check all three gift reactions. |
| 6 · Separate handheld models | 7 | Refine Emberwake’s ceramic dragon, Shatterbell’s silver flutes and the throwing prop. Carry the same craftsmanship to the four Sword Arena pieces while preserving team dyes, shields and glints. |
| 7 · Variants and mounted art | Separate pass | Verify rolled finishes, named loot, display racks and copies in other modes. Inventory vehicle, mech and Titan’s Reach models by renderer. Carry over large silhouettes, paint, heraldry and restrained light at their own viewing distances. |

The 105 illustrated entries cover handheld models. Named finishes and mounted art are separate from that count. Keep this work cosmetic. Preserve stats, abilities, balance, timing, progression, save keys and existing input behaviour.

## Implementation notes

- **Resolve art by item ID.** Keep the seven shared animation profiles in [Poses](../../src/render/viewmodel/Poses.ts). Give each catalogue ID an explicit outline, materials, emblem and optional effect in the art layer. The seven starters currently bypass item-specific decoration in [Equipment](../../src/render/viewmodel/Equipment.ts) and [LockerModel](../../src/render/LockerModel.ts). Route them through the same art selection as variants. Preserve their poses and existing animation anchors.
- **Share the look across views.** Build the close model through [ArsenalArt](../../src/render/viewmodel/ArsenalArt.ts) and [FieldArms](../../src/render/viewmodel/FieldArms.ts). Use explicit surface types for equipment so a dye cannot turn leather metallic through [Layer](../../src/render/viewmodel/Layer.ts)’s colour-based shading. Keep the hands unchanged. Check the separate [Locker](../../src/render/LockerStand.ts) material and [Armory](../../src/warcamp/Turntable.ts) lighting.
- **Control crowd cost.** Cache simplified versions for characters. [InteractionPose](../../src/render/InteractionPose.ts) has a separate Sentinel fallback. Match it deliberately. At distance keep the outline, largest colour breaks and crest. Remove fine decoration and magic first. Keep shared geometry and batching.
- **Keep customisation legible.** Reserve space for [loot ornaments](../../src/render/LootAppearance.ts), rarity, maker and actual elemental rolls. Test The Last Stand on Oxcart and The Stormcaller on Starfall alongside The Ironfang. Switch between two rolls of the same base to catch stale colours or duplicate effects. Preserve both field charge displays and [Arena](../../src/render/MeleeArt.ts) team colours.
- **Update small representations in each batch.** Match the silhouette and main accent in [Armory cards](../../src/ui/ArsenalArt.ts), [Locker art](../../src/ui/LockerArt.ts), practice, shop, the field display and the [housing rack](../../src/warcamp/housing/WeaponRack.ts). The smallest icons only need the outline and one identifying mark.

## What counts as finished

- [ ] Save matching first-person, three-quarter, side and card views for every design. Repeat the silhouette comparison. Resolve identical masks and review remaining pairs above 95% by eye. A clear difference at normal viewing size matters more than lowering the score.
- [ ] Check the [viewmodel studio](../viewmodel/README.md) across the eight characters, including movement, swapping and close animation frames. Verify paw contact, centre visibility, camera clearance and moving details. Review daylight, deep shade and snow with standard and custom finishes.
- [ ] Test still, reduced-motion and full-effect versions. No misleading status cues, runaway glow or effects left behind after a switch. Verify both WebGL 2 and WebGPU, desktop and landscape phone.
- [ ] Compare triangles, draw calls, memory and median and 95th-percentile frame time on the same machine, preset and camera before and after. Include a crowded match and repeated Armory browsing. Investigate a sustained frame-time increase above 5% as a proposed review threshold. Require evidence for any added render cost.
- [ ] Run the existing Arsenal, viewmodel, first-person clips, hand contacts, loot, field cache and Arena art tests. Extend coverage for all seven starters and mixed finishes. Run `npm run check`, then `node tools/arsenal.mjs` and its `--touch` pass. Record the comparisons alongside the batch.
