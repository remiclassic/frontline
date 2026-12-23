# Grand Campaign

From the Warcamp press **P** and choose **Grand Campaign**. In the classic menu use **Campaigns → Grand Campaign**. Pick one of three local slots and a faction. You can enter a seed from 0 to 4294967295 and select Casual, Normal or Veteran. The seed determines your rival, seasonal reports, battle seeds and Auto rolls. Difficulty affects enemy skill and reinforcement strength. A new run always gets its own companion history.

On **Frontier**, pick a highlighted region and a force. **Play battle** opens deployment with your side locked. **Auto** asks for confirmation and rolls the displayed odds without generating personal statistics, contract credit or new physical damage. Reopening the same turn and target gives the same roll. **Restart kingdom** asks twice and starts over with the same faction, seed and difficulty.

Hold Oakheart, Frostwatch and Sunstone simultaneously. Losing all territory ends the run. The rival pressures your most exposed border after a lost advance or on every third turn starting at turn two if advancing. A draw preserves ownership. Campaigns use a paired rival, a fixed starting border and nine connected maps. Castle battles use Siege, Iron District uses Crownfall and the coast uses Hidden Supplies. Other regions use Conquest.

Combined Arms is free. Other groups cost three stores at resolution. Gain one store per turn plus one each for the supplied coast and industrial district. Active trade routes add up to two stores per turn. The treasury holds twelve. Army strength recovers with land held and affects reinforcements and auto odds. Siege defenders already have unlimited tickets, so their local support reduces the attacking reinforcements instead. Recurring companions use the run ID and turn when enabled. Standalone battles remain independent.

## Beast sightings

A paw on the atlas marks a settlement asking for help. Select **Beast Hunt** beneath the map to open its
commission. Accept the marked creature’s contract and return with a harvest to clear any local shortage
and gain up to two units of the town’s specialty and one store. The hunt leaves the turn and army intact.
Ignoring the sighting costs nothing. A regular battle advances the season and refreshes the offer.
See the [hunt guide](hunts/README.md) for the available creatures and Hunter Mastery requirements.

## Settlements and trade

**Settlements** shows current holdings, production and shortages. Each territory produces food, timber, iron or herbs. Each good caps at twelve. The coming season’s report lists two extra goods awarded at the end of the turn. Upgrade a town or castle twice to raise local production and send reinforcements to nearby battles. Link neighbouring holdings for extra stores and eight reinforcements nearby. Losing either endpoint or a shortage interrupts the route. A restored route activates automatically.

Trade food for other goods or muster troops using food and herbs. This uses the same once-per-turn recruitment as buying troops for two stores. The cost is shown on each action. Projects save immediately.

## Returning to a region

Physical damage to walls, bridges, doors, panes, crates, trees and cover carries forward from completed battles. Up to six abandoned ground vehicles per region appear as wrecks outside base bays and objective centres. Operating a gate normally leaves it usable. A battle can create a one- or two-turn shortage. Production recovers as turns pass, while damage remains until you choose **Rebuild** for two timber.

Every turn advances one season. Spring brings rain, muddy tracks and higher rivers. Summer starts clear and yields extra food. Autumn brings fog, amber woods and falling leaves. In winter the land fills with snow and inland waterways freeze into walkable terrain. Maritime routes stay open. The weather and time settings still govern changes during the battle.

## Market errands and journal

Select a peaceful holding and **Visit market** to walk through that region without combat. Use WASD and arrows, or the touch stick and drag. **E** talks to a nearby resident. **V** changes view, **Market** brings you back to the stalls, and **Esc** returns to the atlas. Visit Mara, Pipkin, Rowan and Mara again to earn one store and two local goods, end a shortage and collect a page. Each market pays once. Leaving early resets the unfinished errand.

The **Journal** collects nine local stories in three parts each. Earn pages from market errands, upgrades and trade links or daily contracts. Completing all three castle market errands unlocks the remaining pages even after the final siege.

The optional daily contract appears on Frontier. Deploy in person and meet its service goal or score threshold in one battle. Your actions across soldier switches count. It pays two stores, three goods and a regional seal once a day per kingdom. A late match uses the local calendar day when you launched it. No connection is required.

Slots use frontline.realm.1.0 through .2 and participate in local JSON backup. Older kingdoms pick up the new economy on the first saved action. Settlement compares the original slot to current storage before writing. This catches stale results but does not lock concurrent browser tabs. Quitting before results abandons the tactical battle. Mid-match saves, diplomacy and strategic replay are unavailable.

Run `npm test -- tests/kingdom.test.ts tests/realm.test.ts tests/campaign9c.test.ts` for strategic saves, claims, seasonal damage, recovery and market paths. With Chrome and the optional Playwright tools, `node tools/kingdom.mjs` exercises the browser flow in a fresh profile. Add `--touch --webgl` for touch emulation on WebGL. The script shortens a battle by spending the opponent’s remaining tickets. A full human campaign is still pending.

![Campaign in landscape](phase9/kingdom.png)

## 0.9.5-alpha
Campaign turns now settle once per match. If the stored kingdom differs or the write fails, the turn grants no career, match-stat or bond progress. Storage writes across separate keys are still not atomic. Two taps on Archive and free slot copy unreadable data to a timestamped frontline.recovery key before clearing the original. The archive is included in local exports for diagnosis. It does not reconstruct a broken save. Quota failure or a changed slot aborts removal.

A scripted Chrome touch run restored the atlas after turn two and after a five-win campaign. It exercised actual deployment and results, with outcomes accelerated by ticket or capture changes. A separate stale-turn run left both stats and career untouched. Auto-resolution confirms price and no XP, resets unaffordable selections and now plays a short outcome cue on the UI channel.
