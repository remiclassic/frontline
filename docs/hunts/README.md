# Frontline · Beasts of the Wild

Select **Beast Hunts** in the [Warcamp](../warcamp/README.md) or walk to the Huntsmaster’s Lodge just north of the Hall of Champions. Speak to Warden Lark and choose **Hunting contracts**. Each hunt is an offline outing with three AI companions. You can bring recruited members of your company by assigning them to active duty before leaving.

In Big Valley, follow the grid hint and listen for cracking pines. A falling trunk can knock you down. Crowns on the map mark three pack leaders worth 75 field credits each. Shoot the five cave mouths marked with arches to stop new arrivals. You can skip these targets, but the first clash calls in surviving packs from the flanks.

A cave that spots you from 90 metres away sends out a wave of up to four boars. Seal the mouth to cut the wave short. Watch the tusks of a pack leader sheltering behind the herd. When it scoops up dirt, leave the marked impact circle. A lone leader has to rush you instead. Thornback can throw dirt from behind his herd too.

Blue diamonds mark crystal boulders. While Thornback tracks you, stand in the blue ring. Once the orange lane appears, his aim is locked. Move sideways out of it. A charge can also trample his own herd. A collision gives you six seconds to attack. The green pools trap him for four seconds, but they also catch hunters and smaller boars. Fire at the marked plate while the green timer runs. Exposed spots take extra damage.

Your companions defend both flanks and the rear, then join in during damage openings. Watch for **Covering fire** in the squad list. You control which objectives to clear and land the final hit on each boss. Broken caves leave supplies that replenish ammo and bandages. Smaller boars snort and mark their rush with arrows. Sidestep and hit them while they recover.

## Bring back a harvest

The [contract board](contracts.jpg) shows your next unlock and the materials each beast drops. You keep your current Warcamp class. Hunts start in third person. Press the left bracket key to change perspective or the right bracket key to switch shoulders.

Choose a portrait and **Accept hunt**. In Big Valley, your party starts west of the forest. The paw marker appears on both maps once your quarry engages. In the mountains, the arrow beside the boss name points toward its den. The top bar shows the phase and remaining time. Each creature rests, feeds or roams until you draw its attention.

| Hunt | Hunting ground | Mastery required | Time | Field notes |
| --- | --- | ---: | ---: | --- |
| Thornback | Big Valley | 0 XP | 12 min | Dodge beside a boulder or lure him into a swamp. His golden hide deflects damage until he is stunned or bogged down. |
| Frostfang | Ember Pass | 100 XP | 10 min | Ignite the braziers and bait a leap into a gold circle. Stay warm to withstand frost breath. |
| Stonemaw | The Shatterpeaks | 250 XP | 8 min | Shatter pillars to strip the armor. Jump the shock wave as it reaches you. |

Breaking a plate earns an extra material and 15 bonus XP on a successful return. Regroup at the trailhead or look for the supplies left by each completed objective. The clock keeps running during redeployment.

Approach within six metres when the beast falls. Use **E**, gamepad **Y** or the touch **Use** button when the harvest prompt appears. The harvest completes the contract. A timeout keeps field observations, with no materials or XP. Quitting early abandons the contract.

## Ember Pass

Wolves stalk both sides of the trail. Step out of their leap paths and look for the larger alphas. Shoot the ice around a brazier to ignite it and scatter its defenders. The three fires stay lit. Stand in a gold ring to shrug off frost breath. When Frostfang locks onto the landing circle, dodge out of it. A landing inside the fire stuns the wolf for six seconds. Aim at the marked plate while the timer runs.

## The Shatterpeaks

Step sideways when a rockling curls up for a roll. Jump or back away when a guardian raises both fists. Breaking any of the three amber pillars weakens Stonemaw. Breaking one within 22 metres of the elder also stuns it. A missed slam gives you a short opening. Jump as the expanding ring reaches you for a longer one. A missed jump can bring a second wave late in the fight.

In both mountain hunts, every unfinished objective sends reinforcements when the boss engages. You can still clear one mid-fight to send its defenders fleeing.

## Back in camp

- **Hunter Mastery** awards 100, 150 and 200 base XP respectively. Your first harvest from each species is enough to advance to the next contract. Ordinary tactical matches have separate stats and career XP.
- **Blacksmith** lets you forge a matching cape, scarf, pauldrons and gloves. One completed hunt supplies the first set. Removing the set restores the underlying outfit. All three sets are cosmetic.
- **Apothecary** trades one spare material for a trail tonic. Sage reserves the ingredients for your first set. The tonic restores 30 health when you survive a hit with 50 health or less during a hunt. An unused dose stays packed.
- **Bestiary** records the habitat, materials, encounters, harvests and fastest return. Complete the research by finishing an outing, harvesting once and breaking each distinct plate across any number of attempts. First harvests also put physical trophies on display at the Lodge.
- **Grand Campaign** offers one [optional commission](../CAMPAIGN_SYSTEM.md#beast-sightings) per turn. Start from the atlas to help the marked settlement. Standalone contracts leave campaign slots alone.

## Local saves and verification

The hunter record lives in `frontline.hunter.v1` on the current browser origin. **About & saves** includes this record in backup and restore. Campaign rewards use the selected kingdom slot and check that the turn has not changed.

Run `npm run check` for type checking, tests and the production build. With Chrome and the project’s Playwright test tools installed, run `node tools/hunts.mjs` or `node tools/hunts.mjs --touch --webgl`. The browser check runs in a disposable profile. It advances the simulation, applies test damage and moves the player to the fallen creature to exercise the complete reward flow quickly.
