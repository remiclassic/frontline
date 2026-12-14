# Frontline · Beasts of the Wild

Select **Beast Hunts** in the [Warcamp](../warcamp/README.md) or walk to the Huntsmaster’s Lodge just north of the Hall of Champions. Speak to Warden Lark and choose **Hunting contracts**. Each hunt is an offline outing with three AI companions. You can bring recruited members of your company by assigning them to active duty before leaving.

In Big Valley, follow the grid hint and listen for cracking pines. A falling trunk can knock you down. Crowns on the map mark three pack leaders worth 75 field credits each. Shoot the five cave mouths marked with arches to stop new arrivals. You can skip these targets, but the first clash calls in surviving packs from the flanks.

Blue diamonds mark crystal boulders. While Thornback tracks you, stand in the blue ring. Once the orange lane appears, his aim is locked. Move sideways out of it. A charge can also trample his own herd. A collision gives you six seconds to attack. The green pools trap him for four seconds, but they also catch hunters and smaller boars. Fire at the marked plate while the green timer runs. Exposed spots take extra damage.

Your companions fire on attacking boars and join in when Thornback is vulnerable. Watch for **Covering fire** in the squad list. You must help take down leaders, seal caves yourself and land the final hit on Thornback. Broken caves leave supplies that replenish ammo and bandages. Smaller boars snort and mark their rush with arrows. Sidestep and hit them while they recover.

## Bring back a harvest

The [contract board](contracts.jpg) shows your next unlock and the materials each beast drops. You keep your current Warcamp class. Hunts start in third person. Press the left bracket key to change perspective or the right bracket key to switch shoulders.

Choose a portrait and **Accept hunt**. In Big Valley, your party starts west of the forest. The paw marker appears on both maps once Thornback engages. The other hunts start within sight of the beast. The top bar shows the phase and remaining time. Each creature rests, feeds or roams until you draw its attention.

| Hunt | Hunting ground | Mastery required | Time | Field notes |
| --- | --- | ---: | ---: | --- |
| Thornback | Big Valley | 0 XP | 12 min | Dodge beside a boulder or lure him into a swamp. His golden hide deflects damage until he is stunned or bogged down. |
| Frostfang | Frostline | 100 XP | 10 min | Leave the landing circle and avoid the frost cone, which slows the party. |
| Stonemaw | Alpine Divide | 250 XP | 8 min | Clear the slam zone. Jump the expanding shock wave and watch for a second wave in phase three. |

Breaking armor briefly staggers Frostfang and Stonemaw. Each of its three plates grants an extra material and 15 bonus XP on a successful return. A wounded beast can retreat and change its attack pattern. If you need to regroup, look for supplies at the trailhead. The clock keeps running during redeployment.

Approach within six metres when the beast falls. Use **E**, gamepad **Y** or the touch **Use** button when the harvest prompt appears. The harvest completes the contract. A timeout keeps field observations, with no materials or XP. Quitting early abandons the contract.

![Frostfang mid-leap in the northern pass](frostfang.jpg)

## Back in camp

- **Hunter Mastery** awards 100, 150 and 200 base XP respectively. Your first harvest from each species is enough to advance to the next contract. Ordinary tactical matches have separate stats and career XP.
- **Blacksmith** lets you forge a matching cape, scarf, pauldrons and gloves. One completed hunt supplies the first set. Removing the set restores the underlying outfit. All three sets are cosmetic.
- **Apothecary** trades one spare material for a trail tonic. Sage reserves the ingredients for your first set. The tonic restores 30 health when you survive a hit with 50 health or less during a hunt. An unused dose stays packed.
- **Bestiary** records the habitat, materials, encounters, harvests and fastest return. Complete the research by finishing an outing, harvesting once and breaking each distinct plate across any number of attempts. First harvests also put physical trophies on display at the Lodge.
- **Grand Campaign** offers one [optional commission](../CAMPAIGN_SYSTEM.md#beast-sightings) per turn. Start from the atlas to help the marked settlement. Standalone contracts leave campaign slots alone.

![Stonemaw winding up a slam in the Alpine Divide](stonemaw.jpg)

## Local saves and verification

The hunter record lives in `frontline.hunter.v1` on the current browser origin. **About & saves** includes this record in backup and restore. Campaign rewards use the selected kingdom slot and check that the turn has not changed.

Run `npm run check` for type checking, tests and the production build. With Chrome and the project’s Playwright test tools installed, run `node tools/hunts.mjs` or `node tools/hunts.mjs --touch --webgl`. The browser check runs in a disposable profile. It advances the simulation, applies test damage and moves the player to the fallen creature to exercise the complete reward flow quickly. Captures in this guide come from that run.
