# Ascendant world atlas and destination register
[Integration plan](INTEGRATION_PLAN.md) · [Campaign](CAMPAIGN.md) · [Engineering](ENGINEERING.md) · [World bible, pp. 4–10, 27–32 and 34–44](Frontline_Ascendant_World_and_Narrative_Bible.pdf)

**Design goal.** At any scale the player can answer three questions. Where am I? Who is waiting for me? How can I get there? The answer may be an assignment, a voyage or a story that has no playable destination yet.

## The playable build

Press **Shift + M** or choose **World map** in Frontline. **Esc** returns to the previous screen. The [offline atlas](../../output/Ascendant-World-Map.html) opens independently in a browser with WebGL 2 or WebGPU. Its Esc key returns to the overview.

The [opening view](../../output/Ascendant-World-Map.jpg) follows the two opposing Worldwardens in the [page 5 reference](atlas-reference.jpg). The [Western Theater](../../output/Ascendant-Western-Theater.jpg) occupies Valen itself. Zoom over the Valen Kingdoms or choose **Valen Kingdoms** in the toolbar to frame all nine territories. Their roads, rivers and buildings stay in place at every zoom level. You can pan across the strait into the Heartlands or scroll back out to see Ascendant.

Select the gold crown between Oakheart Keep and Frostline to fly into [Golden Crown Warcamp](../../output/Ascendant-Warcamp.jpg). The same landmark appears at the top of **Places**, alongside the sixteen regions and nine territories. Use **Crown Gate**, [**Hearth Plaza**](../../output/Ascendant-Hearth-Plaza.jpg) and **Citadel** to move along the stone avenue. **Overview** frames the whole camp again.

The atlas builds the camp in place using the [playable courtyard](../../src/warcamp/Settlement.ts), including the streets, shop signs, palace and gates. The surrounding hills blend into Valen. The figures follow illustrative routes. The map leaves the playable camp, travel and save data unchanged.

| Action | Controls |
|---|---|
| Turn and tilt | Drag, or use Q / E and Page Up / Page Down |
| Pan | Shift + drag, right drag, arrow keys or the pan button |
| Zoom | Wheel, pinch or + / − |
| Show or hide names | L |
| Frame all nine territories | Valen Kingdoms |
| Return to the world overview | Home, 0, Ascendant or the zoom readout |

The [3D models](../../src/render/ascendant/) use the same terrain primitives as Training. The [viewer](../../src/ui/ascendant/) shares the game renderer while the map is open. The reference image is for comparison only. Run `node tools/export-world-map.mjs` to rebuild the single offline file and `node tools/world-map.mjs` to test the in-game controls.

## Planned campaign integration

### Three scales, one way back

| Scale | What belongs here | Player action |
|---|---|---|
| Ascendant | Sixteen regions, named waters, changing travel links, evidence of the Sundering. Political, underground, sky and historical layers appear as the player learns about them. | Select a known region or read a rumor. A dim coast can suggest land beyond the chart without offering a fake launch. |
| Regional | Western Front at first. Show towns, local routes and destinations. A named Grand Campaign slot may provide an explicitly labeled optional overlay. | Pick a destination or follow a link to the existing strategic board. Issuing a strategic move stays inside that board. |
| Destination | Activity, person, last confirmed change, travel method, availability and the actual session that owns the launch. | Resume, open a briefing, track a person or read a record. Return to the prior selection, zoom and input focus. |

A first-time player sees Oakheart, familiar regional landmarks and a reason to go. Blackwake adds a maritime chart, Frostfall an Old World survey, IV a subterranean section, VII the island anchors and VIII the deep routes. Unlocked layers can be hidden. Provide a compact list with the same actions, breadcrumbs and search by known names. Under reduced motion, change scale immediately. Use icons and labels for status as well as color.

**Track knowledge and access separately.** Unknown, rumored, known and visited describe knowledge. Active, available, blocked by a specific story step and reference-only describe access. A person can hear about the Forbidden Peaks without having a mission there. Someone who played Bellgarden in Skyfall retains the arena and gains no false voyage to Jadewind. Older saves without evidence of a visit show a known place. They never lose an available mode. Keep late titles out of the search index, tooltips, accessibility labels and thumbnails until known.

## The sixteen regions

These are the first useful connections to build. The book numbers indicate a recommended story introduction. A cultural connection can precede physical travel by several books.

| Region | First connection | First playable addition or later use |
|---|---|---|
| Valen Kingdoms | I · Golden Crown Warcamp, Oakheart and Green Valley | Western relief routes, Graft’s official return and the Hall that carries the saga. |
| Northborn Homelands | I · A pass keeper’s winter story and Wisp’s chart | VI · A Frostborn shelter request introduces a relay that can run independently. |
| Frostreach | III · Frostfall, an Old World city | Restore a street and open the Archivists’ survey. Keep the frozen primordial silhouette unexplained. |
| Great Tundra | III · A rail line leaving the survey | VI · A contained station expedition checks why heat is vanishing from the line. Keep larger settlements on the chart until built. |
| Heartlands | I · Ashwick traders and their upstream records | VI · Cross a contested bridge to convene delegates at the old political center. Let the old capital’s drowned districts emerge in VIII. |
| Durn Mountains | IV · A link beneath the Iron District | Ride a service tram into one occupied underground district. Give its inhabitants their own government. |
| Southern Expanse | I onward · The Dust Basin sun seal | IV–VII · Reconstruct a solar observatory’s calibration from two local times. Show a limited anomaly. |
| Wreckers Coast | II · A chart aboard a funeral ship | VIII · Search an evacuation wreck and recover a passage through the outer fleet. Keep Gull Quay local. |
| Sunken Vale | II · A tidal annotation beside the lighthouse | VIII · Reach a drowned civic archive during a low-water interval. Give a missed tide a safe retry. |
| Eldren Woodlands | I · Ironwood Valley and Emerald Jungle’s forest traditions | VI · An ecological survey changes the route of a supply convoy. Establish a link to the larger territory through the western frontier. |
| Forbidden Peaks | I · A maker’s mark on the Colossus | VII · Restore an industrial sanctuary, reconnect a tether and recover the emergency account. |
| Ashkin Wastes | I · Fire amber traded through Emberfall | VII · A forge crew explains the maintenance history of the Titans. The Wastes remain distant from the four-day thaw. |
| Black Marsh | V · A repeated phrase from Mourning Bells | Follow memory resonance into the Hollow Cathedral. Its reflected tower can be seen before the entrance is found. |
| Shattered Isles | II · A navigator’s sketch | VIII · Approach a chained air harbor by ship or airship, with a playable deck route. |
| Jadewind Isles | Early visual introduction through Bellgarden | VIII · Meet a pilot who reads the old mountain-temple navigation marks. Existing arena access stays independent. |
| Abyssal Sea | II · The lights beyond the Undertow | VIII–IX · Cross to the submerged capital and locate the governing chamber. The full extent of the sea stays unknown. |

The **Old World** and **New Lands** are historical names on the same planet. Overlay evacuation routes from northern and eastern settlements toward western and southern communities. Show a documented departure separately from a confirmed arrival. Do not assign a refugee history to an existing character merely because a name recurs.

## Western campaign register

The nine rows below retain the save order from [Realm](../../src/core/Realm.ts), [Kingdom](../../src/core/Kingdom.ts) and [the regional drawing](../../src/ui/Atlas.ts). Keep the 3 × 3 network with twelve orthogonal links, supplies, reconstruction, seasonal turns, threats and three keeps. A strategy run currently starts with indexes 0, 3 and 6. Winning it never resolves the nine-community Bell Day roll.

| Index and region | Industry and custom | Existing discovery and suggested later use |
|---|---|---|
| 0 · Oakheart Keep · castle | Royal sawmill, Bell Day | The Ivory Standard · compare the old stitch with the survey. Keep its disappearance open. |
| 1 · Frostline | Wintergreen garden, first thaw | Under a Blue Sun · let the lens reveal a reflected line in V. |
| 2 · Frostwatch Citadel · castle | Silver forge, silver vigil | The Wolf Transfer · trace the unopened cells through a relief request. |
| 3 · Green Valley | Orchard, orchard week | The Walking Orchard · compare golden sap with Eldren field notes. |
| 4 · Iron District | Foundry, lamp parade | A Thousand Volts · a second entrance into IV. |
| 5 · Alpine Divide | Fir mill, pass opening | Skybreak Run · match the first brass wing to a sky route. |
| 6 · Broken Coast | Apothecary quay, tide market | The Empty Lighthouse · the sea lamp can illuminate a submerged inscription. |
| 7 · Dust Basin | Canyon mine, water oath | The Sun Beneath · the compass mark can be observed early. Its authority is explained much later. |
| 8 · Sunstone Fortress · castle | Sun terraces, saffron feast | A Knife for Vesper · take a recording to the cathedral. Leave consciousness unresolved. |

Keep the 27 [regional manuscript pages](../../src/ui/Chronicle.ts) and 27 [expedition discoveries](../../src/core/TideAtlas.ts) independent. Show references to each from a place, with clear source and slot. Knowing a local tale through Elm does not pay for a strategic errand. An alternate map shares its trail’s original three receipts.

## Environment reconciliation

**The bible’s 32 named views resolve to 29 distinct registered field IDs.** Four Green Valley cameras explain the difference. The game has 33 registered battlefields. The field and camera names below follow [the review register](../realm-review/views.js), [world detail gallery](../world-detail/index.html), [map exports](../../src/world/maps/index.ts) and [Book I definitions](../../src/core/StoryChapters.ts). Treat the bible’s placement as art or regional context where it conflicts with a real destination. Do not create map IDs from the labels.

| Concept view | Actual ID | Existing activity or Book I reference | Integration decision |
|---|---|---|---|
| Street | valley | 05 region | Green Valley market street. Printer Street is elsewhere. |
| Woods | valley | 05 region | Pasture and woodland approach. |
| Dust | dust | D11 | Water stop and sun observatory clues. |
| Snow | frost | D04 region | Frostline village. Distinct from Frostfall. |
| Camp | valley | 05 region | Field hospital. Keep separate from the Golden Crown Warcamp. |
| Coast | coast | D08 | Broken Coast. Pearl Sound uses its own maritime variation. |
| Jungle | jungle | D06 | Emerald Jungle and Eldren references. |
| Iron | iron | D03 | Iron District. Entry into the buried-city thread. |
| Castle | oakheart | 01 | Oakheart Keep and the Bell Day stalls. |
| Autumn | briarwood | D01 | Briarwood Cut and the trestle. |
| Bridge | valley | 05 region | A Green Valley footbridge. Alpine can share the visual language. |
| Alpine | alpine | D05 region | Alpine Divide and the pass. |
| Sunspire | sunspire | Skyfall | A port arena. Its architecture does not settle sovereignty. |
| Harbour | medcoast | D07 | Mediterranean Coast. Separate from Gull Quay. |
| Market | kingsfall | 12 | Pilgrim Market is in Kingsfall Citadel. |
| Capital | capital | 13 | Assembly Square. Keep sovereignty open. |
| Emberfall | emberfall | 14 | Western volcanic outcrop and Ashkin trade link. |
| Reactor | reactor | D12 | Reactor Zone. Separate from Ironwood Valley. |
| Frostwatch | frostwatch | D09 | Frostwatch Citadel. |
| Sunstone | sunstone | D10 | Sunstone Fortress and fountain courts. |
| Ironwood | ironwood | 04 | Ironwood Valley and relay. Distinguish location from faction. |
| Shattered | shattered | 09 | Shattered Coast. Coastal quests have separate sessions. |
| Twinfang | twinfang | 15 | Canyon detour. A Skybreak trail does not relocate it. |
| Frostbite | frostbite | 08 | Frostbite Pass and Switchback. Graft is a story location without its own field ID. |
| Ashwick | ashwick | D02 | Western trade connection to the Heartlands. |
| Blackhammer | blackhammer | 10 | Foundry and casting bed. |
| Hollowlands | hollowlands | 07 | Old-growth basin. Separate from Hollow Night. |
| Ravenspike | ravenspike | 03 | The ruined chapel. Preserve its Skyfall story launch. |
| Greywatch | greywatch | 11 | Heights and watchers. |
| Mourning | mourning | 02 | Printer Street and the Hollow Night setting. Link to the Marsh by resonance. |
| Titans Reach | titans-reach | 16 | Hanging Citadel is sector E and Titan Sanctuary sector G of the same field. |
| Bellgarden | bellgarden | Skyfall | Jadewind design tradition. |

**Four additional registered fields**

| Field | Activity | Treatment |
|---|---|---|
| dreadmarsh | 06 · Half a river | Mandatory crossing and Drowned Priory. Include in the Western story path even though the sheets omit it. |
| rimeworks | Skyfall | Glacial dockyard. Keep its arena rules. |
| brassworks | Mech arena | Retain the specialized mech picker and its rules. |
| starfrost | Mech arena | Retain the observatory arena. A highland chart reference can come later. |

### Routing details that matter

- Chapters 05, D04 and D05 have general map references but deploy through [hunt orders](../../src/HuntSession.ts) to **Big Valley**, **Ember Pass** and **the Shatterpeaks**. D08 sets up Pearl Sound on the coast. Never replace a chapter’s configuration with a generic field launch.
- Warcamp, Frostfall, training, tournaments, the Golden Fox Inn and the Copper Acorn use their own contexts. Frostfall needs an expedition order. Last Boat, The Unlit Bank and Blackwake enter through Warcamp. The coast on the chart is a parent place, not a universal launch target.
- Separate geographic parent, display grouping, trail membership and mode. For example, Kingsfall contains Pilgrim Market, shares Oakheart’s Ivory Standard trail and hosts chapter 12. A single “region ID” field cannot safely represent all three relationships.
- Keep Capital District politically unassigned in the global atlas. [Operation Iron Capital](../../src/core/Campaigns.ts) places a Karst advance against Coalition positions. The Sunstone grouping on p. 27 alone cannot establish territorial ownership.
- Preserve four days of travel in I. A distant cultural connection can arrive through a passenger, trade good or chart. Do not stretch the current route across sixteen world regions.

## Ecology and the eight major encounters

Use the Lodge, naturalists’ notes and changing habitats to tell this history. Start by showing an animal’s routine. Give the player a reason to notice when it changes. Save the possible ancient cause for a later comparison. Keep current [hunt records](../../src/core/Hunts.ts), [expedition routes](../../src/core/Economy.ts) and [existing creature rewards](../../src/loot/BeastPatterns.ts) intact. The following connections are proposed.

| Encounter | What players can observe | Where that observation pays off |
|---|---|---|
| Thornback | The ironwood boar brought down the ledger loft. Count the thorns it grew over successive winters. | In VI compare the latest growth with the forest survey before rerouting a convoy. |
| Frostfang | Map the glacier wolf’s freezing effect beside the normal snow line. | A northern shelter keeper can distinguish a moving animal from a failed regulator. |
| Stonemaw | A mountain of living rock has shifted its range. | In IV compare its trail with vibrations from an active underground station. |
| Stormwing | Cloudbreak observers sketch where the thunderbird circles. | In VII a return flight traces the energy of a failing island anchor. |
| Tidebreaker | Compare the leviathan’s Pearl Sound sightings with a growing shipping schedule. | In VIII a pilot can choose a quieter crossing and show where the underwater disturbance began. |
| Broodmother | Find an expanding colony in a disused transit line. | In IV open a different route for passengers and restore service without eliminating the colony. |
| Worldbreaker | A volcanic giant repeats a damaged movement. | In VII compare it with the Colossus’s original duties. Establish its altered mechanical function through the forge record. |
| The Undertow | More lights rise after Blackwake’s encounter. | In VIII a second station confirms a much wider disturbance. The extent of abyssal life stays uncertain. |

The **Worldwardens** predate recorded civilization. An immense ridge might contain mineralized remains. Show the same curve on a miner’s sample and a highland survey. In VII let an engineer demonstrate the gravitational property of one material used in an anchor. Leave the origins of other minerals and living beings open. A recovered part, a hunting trophy and an eyewitness account each prove different things. Offer a resident’s observation as an alternate clue for anyone missing a study.

## Art, travel and field production

**Look.** Use p. 36 of the bible as the production style and pp. 34–35 for composition. Use p. 37 to review the level of detail. Prioritize a readable skyline, one useful foreground object, layered architecture, sculptural trees, matte material separation and open playable routes. Keep concept renders labeled as visual references.

**Build in families.** Start with Valen timber, limestone and red banners. Reuse a winter station kit for Frostreach and the Tundra, Durn machinery for lifts and pumps, a tidal masonry kit for the coast and Sunken Vale, anchor components for the Peaks and islands. Give each an activity-specific feature, such as frozen arrivals boards in Frostfall or a tide mark on a Vale doorway. Preserve distinct Eldren, Ashkin and Jadewind designs.

**For each destination.** Name its resident, need, clue, route, fallback, aftermath and exit. Capture the same view before and after on both renderers and on a phone. Check landmark visibility, traversal, coverage by navigation, indoor lighting, objective readability, load time and resources released on return. Keep art changes separate from changes to collision, simulation or seeded terrain.

**Travel rule.** Use existing train, ferry, airship and rescue sequences where supported. Offer a short chart transition on repeat journeys. Keep an accessible, deterministic return after an interrupted transition. One active playable environment at a time keeps the wider world feasible in the browser.
