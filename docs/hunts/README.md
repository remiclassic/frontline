# Frontline · Beasts of the Wild

Select **Beast Hunts** in the [Warcamp](../warcamp/README.md) or walk to the Huntsmaster’s Lodge just north of the Hall of Champions. Speak to Warden Lark and choose **Hunting contracts**. Each hunt is an offline outing with three AI companions. You can bring recruited members of your company by assigning them to active duty before leaving.

![Thornback charging the hunting party in Green Valley](thornback.jpg)

## Bring back a harvest

The [contract board](contracts.jpg) shows your next unlock and the materials each beast drops. You keep your current Warcamp class. Hunts start in third person. Press the left bracket key to change perspective or the right bracket key to switch shoulders.

Choose a portrait and **Accept hunt**. Your party arrives at a trailhead overlooking the beast. The paw on both maps marks its position. The top bar shows the distance, phase and remaining time. Each creature rests, feeds or roams until you draw its attention.

| Hunt | Hunting ground | Mastery required | Time | Field notes |
| --- | --- | ---: | ---: | --- |
| Thornback | Green Valley | 0 XP | 12 min | Step clear of the charge lane. In later phases, the boar can follow with a sweep. |
| Frostfang | Frostline | 100 XP | 10 min | Leave the landing circle and avoid the frost cone, which slows the party. |
| Stonemaw | Alpine Divide | 250 XP | 8 min | Clear the slam zone. Jump the expanding shock wave and watch for a second wave in phase three. |

Breaking armor briefly staggers the beast. Each of its three plates grants an extra material and 15 bonus XP on a successful return. A wounded beast can retreat and change its attack pattern. If you need to regroup, look for supplies at the trailhead. The clock keeps running during redeployment.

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
