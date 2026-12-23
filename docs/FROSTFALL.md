# Frostfall · The Forgotten City

Three districts share an untimed, offline expedition. Walking through a district boundary keeps the same squad, contract, weather, radio call and pack. Start from **Frostfall** at the Grand War Table in Warcamp, or open [the expedition screen](../play.html?frostfall) on a running FRONTLINE site.

[See the in-game gallery and compare the last two builds](frostfall/index.html)

## Your first ten minutes

1. Choose **Night shift** and **Lantern Yard**. Take an escort or set out alone. Visit the tailor at the west stall. Mara sells a quilted coat that slows exposure. Kit works opposite her. The tavern and noticeboard are inside the Yard.
2. Walk north to the first crossing. Turn west and enter Finch Infirmary. Use **E** beside the ground-floor cache to copy the register. Search the file drawer farther inside for building supplies and a keepsake. Every building has a ground-floor drawer in addition to its contract cache.
3. A call comes in over the radio as you explore. Press **M** and choose **Radio** to hear the details and mark the scene. The field clock stops while the map is open. Answer with **E** at the marker before the call expires. Use **Trip → Track contract** to get back on course.
4. Find Orchard House, one block north of Finch. Go inside, choose a floor and use **M → Home → Claim free**. A stove makes this your own protected shelter. A bed lets you rest free. A rescued neighbor can move in once you furnish a place for them.
5. Open **M** to choose an exit. Press **E** once inside the green ring and stay there until pickup. A successful extraction automatically settles the items you bring back and pays the bonus for a completed contract. Return to the Yard in your next expedition to see who moved in.

**Controls.** Use **E** for nearby interactions, **M** for the chart and **L** for your lantern. Touch players can use the contextual button, **Map** and the lantern control on the **Trip** or **Radio** page. The default controller buttons for the chart and interactions are **View** and **Y**. Use the ordinary movement, vault and climb controls on fire escapes and through broken panes.

## Passage to the New Lands

[Start a night rescue](https://remiclassic.github.io/frontline/play.html?frostfall&rescue). On **Trip**, select a passenger from the New Lands list or select the rescue card in their district. Confirm the departure button shows their name. New missions start at 23:00. An expedition already in progress keeps its contract and clock.

| Passenger | District | Hiding place | Rescue reward |
| --- | --- | --- | --- |
| Etta, night pharmacist | Outer Barricades | Keel Dispensary | 180 credits and 4 reputation |
| Soren, crane driver | Hollow Streets | Salt Exchange | 235 credits and 5 reputation |
| Miko, telegraph clerk | Frozen Mile | Crown Exchange | 290 credits and 6 reputation |

1. **Find the survivor.** The diamond leads to the hiding place. Listen for a knock, check the clue on your map and look for a green lamp on the ground floor. Get close with a clear line of sight and press **E** or **Use**.
2. **Stay together.** Each survivor retraces your path. They duck during nearby fighting and then catch up. If they fall behind, return along the route or wait. Use **Trip → Regroup** to find them. Working trains and lifts reserve space for a nearby passenger.
3. **Leave together.** Follow the compass to an open exit or mark another on your map. Bring the survivor into the green ring, call for pickup and hold until the countdown ends. You can use the East Convoy, North Beacon, Service Line or Last Bell. The airlift closes in whiteouts.
4. **Read their letter.** The report confirms safe arrival in the New Lands. The letter stays in your Locker. Each person can be rescued once per profile. Death or abandonment leaves their rescue available for another attempt. You can also suspend an expedition and resume with the same passenger.

The [escort simulation](../src/sim/FrostEscort.ts) keeps a bounded trail of the player's path and checks collisions while following it. A completely blocked path can require the player to double back. Rescue scenes use a [shared passenger gate and light batch](../src/render/FrostRescueView.ts) at the nearest open exit.

## Out after dark

Select **Nightfall** on the departure screen for a 23:00 start. [Open the night departure screen](https://remiclassic.github.io/frontline/play.html?frostfall&nightwatch). The normal clock carries you toward dawn unless the day cycle is disabled. A suspended trip resumes at the saved hour. Check the watch on the map before leaving cover.

Five patrols walk the city after dark. They use the same enemies you can meet in daylight. Watch for breath in the cold and a light on the lead member of a crew. The direction in the warning is relative to your view.

| District | Tell | How to slip past |
| --- | --- | --- |
| Outer Barricades | Glass underfoot. Gutter packs work both sides of the district. | Crouch and keep quiet. Sprinting draws attention from farther away. |
| Hollow Streets | Two whistles from Cinder Row or the Tin Masks. | Leave the intersection before the whistles stop. |
| Frozen Mile | The Brokers call to each other across the shop fronts. | Duck off the main avenue into a side street or a shop. |

You have four seconds in the Barricades and five in the other districts to avoid a pursuit. If the pack gives chase, break contact and keep away from its last sighting while it searches. Each district's first pursuit survived earns **35 credits on extraction**, up to **105** per expedition. Dodging the warning, stepping into protected shelter or waiting for sunrise to end a pursuit earns no new credit. A saved game keeps patrol routes, an active chase and pending credit.

When fighting breaks out, survivors make for nearby cover. Those without a clear route duck where they are. At night, people hear the disturbance from farther away and stay down longer. Follow a contact's marker or wait for the street to quiet down. These reactions are local to the current session.

## Left in the Old World

The liners sailed for the New Lands years ago. In Frostfall, people still listen for a ship that might come back. The missing boards, torn ferry tickets and last sailing times tell part of the story. Try a desk bell, piano, radio, projector, terminal or tap to discover a different trace of the evacuation at each address.

Open **M → Stories** and track a lead. Floor 1 means street level. Follow the compass, look for a sheet with a red seal and press **E** nearby. Select the same star on the map to switch back to that building’s supply case. On touch screens use **Map** and **Use**. The journal records your decisions even if you die or abandon a trip. A choice becomes permanent when you act at its destination. Read both outcomes in the journal before choosing.

| District | Starting point | Story |
| --- | --- | --- |
| Outer Barricades | Nell Ward, Mercy Ward, floor 1 | *The empty seats* follows a missing name on a school evacuation list. |
| Hollow Streets | Len, The Hartswell, floor 2 | *A room still ringing* begins with a breakfast order from an empty room. |
| Frozen Mile | Ada, The Winter Arcade, floor 1 | *One way, paid in full* uncovers the reason families kept their tickets hidden in coat linings. |

![Entering Finch Infirmary](frostfall/after/infirmary.jpg)

Seventy people shelter in the 48 buildings. The Outer Barricades have 32, Hollow Streets 24 and the Frozen Mile 14. Twenty-eight of the survivors are upstairs. They stay near their hiding places, change their posture and speak differently when frightened. Six have stories with two endings apiece. The remaining survivors offer local dialogue. They let you pass without blocking the aisle.

**If the ceiling starts cracking, move four metres away.** A marked circle gives you 4.5 seconds to get clear. A hit costs up to 24 health, drains stamina and adds 30 cold. The impact attracts patrols even if you escape. Loud activities speed up a collapse, especially in damaged buildings. Bellflower House and protected shelters are exempt. The clock stops while the map is open. The danger timer resets on reload. Falling debris leaves the route open.

## The Winter Post

Start with Pippa at the west side of Lantern Yard, or choose any of the nine senders in **Map → People**. Follow the envelope and talk to the resident. Accept a letter to mark the recipient on your compass. You can switch back to your contract and return to the delivery from the directory. Letters occupy no pack space and stay in your locker between expeditions. Read delivered letters and replies from the same page.

A delivery earns one supply. The ninth gives four supplies and three reputation. Each letter pays once. Fifty travelers follow daily routes among the 129 added residents. These civilians make room for passersby and have no blocking collision. The fixed contacts remain at work during shift changes.

![Walking through Glass Market](frostfall/after/promenade.jpg)

## Choosing a route

| District | Where to start | Places to investigate |
| --- | --- | --- |
| Outer Barricades | Lantern Yard or West Checkpoint | Finch Infirmary, The Matinee, Civic Archive, the school in Mercy Ward and the old police station at East Dispatch |
| Hollow Streets | North Gate or the northern avenues | Glass Market, the eight-storey tenements, the hotel, Bellflower House and Last Bell |
| Frozen Mile | West Checkpoint, then head west under the viaduct | The Winter Arcade, Argent Department Store, the nine-storey financial towers, Opaline Suites and the underground garage |

![The Winter Arcade and western viaduct](frostfall/after/tower.jpg)

- **Street.** Follow the central avenue toward the clock at North Gate. Five viaduct crossings lead west into the Frozen Mile. Selecting a district on the map changes the chart, without moving your character.
- **Above the street.** Four roof bridges connect the Outer Barricades to Hollow Streets. Survey Bureau leads to Winter Pantry, Aurora Institute to Willow Walk, Glass House to Glass Market, and Frost Turbines to Blue Dye Works. Use stairs, exterior ladders or powered lifts. At an intermediate lift landing, move left for down or right for up. The roof requires the final stairs or a fire escape.
- **Below the street.** Choose **Transit**. Two side galleries run under North Gate past a flooded inspection pit. Turn into the underground halls to reach the stations, the Undercroft shelter and a buried research wing. The separate Argent Garage has a driveway south of Mile Freight and a freight lift inside. A second freight lift in Aurora Institute reaches the research wing.
- **Electric train.** At Platform Seven, spend two supplies on the station breaker west of the tracks. Stand by a boarding sign and use **E**. The train transfers you and nearby available companions instantly, with departure animation at the station. You can walk the entire metro route without restoring service.

## What can change in the city

After a broadcast, the next local call favors your current district and avoids recently played jobs. Select **Map → Radio** for the timer, route and temporary services. Only one call runs at once. A local job that expires after you start it costs two standing. Completed services last two minutes.

| District | Call | What to do |
| --- | --- | --- |
| Outer Barricades | The last hot pot | Take soup to Finch or the Yard and keep warm. |
| Outer Barricades | Finch on reserve | Stay by the generator while it charges, then connect the field clinic. |
| Hollow Streets | Candles for Bellflower | Light three lanterns for quieter footsteps. |
| Hollow Streets | Thaw the mains | Restore the valves to open two warming spots. |
| Frozen Mile | One crate, two claims | Choose the Archivists or the Railway Union to earn a courier pass. |
| Frozen Mile | The stranded hauler | Reopen the mobile supply depot. |

**Radio calls.** A stranded courier, a ghost train, blackouts, auroras, a market takeover, fire, blizzards, freezing rain and river fog rotate during expeditions. Completed calls award 20 credits, supplies and faction standing. Distress calls can bring residents to the Yard. Ignoring a call can let another crew take control. A fire can close East Convoy and ice can halt Last Bell. Restore the route, wait for the event to end or use another exit.

**Factions.** The Factions page shows who controls six areas, current standing and neighborhood jobs. Pick one job per trip. Reach the marked drawer to earn 25 credits, two extra supplies and eight standing. Helping one faction can lower standing with another. At 12 standing, residents may provide aid in friendly territory or rival groups may leave you alone at a distance. A White Lantern victory at Glass Market reduces Kit’s prices by 15%. The western patrols also respond to the market’s owner.

**Shelter and weight.** Whiteouts have a 20-second warning. Cold limits stamina at 75% and drains health at 100%, down to 25 health. A coat, boots, hot stew and district heating slow exposure. Your first 15 kg carry no movement penalty. A porter frame raises that to 23 kg. Heavier packs slow you down by up to 32%. The eight-slot limit still applies. Resting costs one supply, once per building each trip. The last room you rested in stays protected for the rest of that trip. Keep a building’s wiring working through blackouts for one supply.

**Collecting and rebuilding.** Each new drawer gives two supplies and a keepsake. Repeat visits in later trips give one supply. Extraction gives one supply per secured item. New trips retain your projects, home, station repair, wiring, clothing, discoveries, rescued residents and faction standing. You can move home to another residential floor with all your furniture for two supplies. Furnishings occupy preset positions. The display cabinet fills from twelve collectible designs. Pip is a house cat. Up to twelve evacuees are recorded and the first four have individual places and dialogue in the Yard.

| Yard project | Supplies | Benefit |
| --- | ---: | --- |
| District heating | 4 | 20% less outdoor cold |
| Cloth exchange | 5 | Winter boots and a merchant discount |
| Community hall | 6 | Extra supplies from subsequent rescues |
| Emergency grid | 9 | Keep the city powered through blackouts |

**Investigations.** Follow **Clues** for two stories independent of the chosen contract. *The missing class* starts at East Dispatch and ends below Aurora Institute. *The night convoy* needs two shipping seals from western drawers before the garage manifest can be read. Each ending pays once. Returning to an already searched drawer for a newly discovered clue never pays out its supplies twice.

## Contracts and exits

| Contract | Records to copy | Extraction bonus |
| --- | --- | --- |
| Night shift | Finch Infirmary, street level | 45 credits, 1 reputation |
| The lost frequency | East Dispatch, floor 2 and Switch House, roof | 85 credits, 2 reputation |
| The last train | Platform Seven, underground and Aurora Institute, floor 3 | 140 credits, 3 reputation |
| Two little bells | Glass Market, floor 3 and Bellflower House, street level | 155 credits, 3 reputation |
| The eighth car | Hollow Station, Ashwater Pump and Flood Control, underground across both districts | 200 credits, 4 reputation |
| Above the smoke | Ashborn Heights and The Belfry, both on the roof | 235 credits, 5 reputation |
| Window shopping | The Winter Arcade at street level and Argent Department Store on floor 3 | 165 credits, 3 reputation |
| A room with a view | Mile Freight, floor 2 and Opaline Suites, floor 8 | 205 credits, 4 reputation |
| Closing bell | Crown Exchange, floor 9 and Gilt Trust, roof | 260 credits, 5 reputation |

| Exit | Hold | What changes |
| --- | ---: | --- |
| East Convoy | 10 s | The call attracts nearby enemies. |
| North Beacon | 16 s | Whiteouts, blizzards, blackouts and fog can prevent new airlift calls. |
| Service Line | 4 s | The pickup is quiet but the tracks are patrolled. |
| Last Bell | 8 s | Ring the bell on the northern road. Patrols can hear the call. |

## What comes home

- Each trip has 52 searchable addresses and an eight-slot pack. Items have stable IDs and rolls for the trip. A player who brings down a beast can collect a material if space is available. Dropping an item from the chart permanently discards it.
- At Lantern Yard, interact with the courier once per trip to bank the most valuable find immediately. Insurance protects the best remaining find on death. It starts at 30 credits and falls by one per point of Free Survivors reputation to a minimum of 18. Warcamp equipment is safe.
- Death replaces your previous lost pack. Recover the remaining items on the same floor within **30 real minutes**, including time away from the game. Nearby Ashborn may take items. Recovery fills available slots and leaves the rest behind. Recovered items are unsecured until banked. Abandoning a trip forfeits its unsecured contents without creating a pack.
- Gear goes through the locker’s normal inventory, stash and overflow rules. Trade goods become credits and crafting materials. A successful extraction grants 12 locker XP per secured item and 35 XP per point of contract reputation. The report includes items already delivered by the courier. It cannot be claimed a second time.
- **Save expedition & leave** returns to Warcamp. Resume the expedition on the same browser profile. Checkpoints save every 15 seconds and on interactions, pause and page hide. A failed settlement shows **Retry save**. Keep the results open until the write succeeds. The locker also includes Frostfall in its normal backup and save export.

## Scope and implementation

The [city data](../src/world/Frostfall.ts) defines a 600 m square terrain with 48 enterable buildings, 186 interior storeys, 48 accessible roofs, 26 rooftop bridges, eight covered walkways, four metro ramps and a garage ramp. Older addresses remain in order. The Frozen Mile appends six sites to the first 46. The skyline beyond the map is scenery. The taller office towers have nine playable floors.

The [building kit](../src/world/FrostfallWorks.ts) uses the game's doors, panes, climbing, collision and indoor routes. [Interior objects](../src/world/FrostfallRooms.ts) stream in within 54 m and release beyond 82 m. Reduced detail uses 44 m and 63 m. Shells, streets and navigation remain loaded. [Fixtures](../src/world/FrostfallVenues.ts) include working light switches, lifts, radios, a school piano and a projector. The projector plays a short stylized scene. Individual door, glass and switch states reset on a new world load.

[City calls and territory](../src/sim/FrostCity.ts), [the local economy](../src/core/FrostLife.ts) and [exploration](../src/FrostExploration.ts) share the existing [expedition session](../src/FrostfallSession.ts) and [locker](../src/core/Frostfall.ts). A solo run has 53 infantry slots including the player, merchants, residents and dormant actors. An escort adds two companions. The wildlife pool starts with eight beasts. Distant patrols update at 8–12 Hz. NPCs can use direct links between adjacent buildings. They do not plan optimal paths over chains of several bridges.

Trips run offline in a single browser profile. The city's clock stops when the trip is suspended. Saving preserves the current call and time remaining, opened sites, pack, inventory, restored buildings, field jobs, checkpoint, casualties, patrols and companion state. One active trip is supported. The city's economy and story progress carry over on a new trip. An interrupted pickup must be called again. There is no multiplayer in this build.

## Validation · 15 December 2026

The production build passed TypeScript and Vite. The Frostfall regression run passed **212 tests in 21 suites**, including a 30-minute simulation. Coverage includes the day/night transition, a suspended pursuit, fleeing civilians, story and mail contacts, and extraction pay. An older save with no clock uses its original start time and elapsed time where available.

[The browser test](../tools/frostnight.mjs) starts at 23:00, triggers a disturbance at Lantern Yard, follows Pippa to cover and checks the letter interaction. It then faces the West gutter pack, loses the pursuit, evades two other ambushes and extracts for 35 credits. The WebGPU path also quits to Warcamp and resumes an active warning. The harness moves between locations, simulates nearby noise and skips the interval between encounters. Touch input uses Chrome emulation. Physical phones and full journeys on foot remain unverified.

[Rescue checks](../tools/frostrescue.mjs) used Chrome at 1366 × 768 and an emulated 844 × 390 touch viewport. Both runs confirmed all three letters and separate credit payouts on a single profile per run. The desktop run also restored the passenger after quitting to Warcamp. The staged capture option protects the test player from damage and skips long stretches of the streets. Separate [movement tests](../tests/frostfallEscort.test.ts) check full route segments to North Beacon and Last Bell, the Service Line ramp, stairs, turning around a new obstruction and fear recovery. The [session tests](../tests/frostfallSession.test.ts) cover separation during the hold, lifts and interrupted saves.

### Earlier night rendering measurements

[Camera survey](../tools/hollow.mjs) in headless Chrome at High quality, WebGL 2, 1366 × 768 on an RTX 4070 Laptop GPU. Both builds used the same paused night cameras in snowfall. Eight views are shown in the [comparison gallery](frostfall/index.html).

| Camera | Previous draws | Current draws | Previous triangles | Current triangles |
| --- | ---: | ---: | ---: | ---: |
| Outer Barricades | 176 | 178 | 606,441 | 607,235 |
| North Gate | 177 | 192 | 584,810 | 589,138 |
| Lantern Yard | 277 | 280 | 702,030 | 702,816 |
| Glass Market | 149 | 151 | 561,383 | 562,411 |
| Tenements | 112 | 115 | 498,552 | 500,272 |
| Last Bell | 81 | 83 | 235,988 | 235,470 |
| Argent | 218 | 221 | 588,983 | 588,691 |
| Frozen Mile | 133 | 136 | 495,409 | 496,271 |

Across all 16 cameras, draw calls rose from 2,903 to 2,955 (+1.79%). Submitted triangles rose from 8,740,851 to 8,756,175 (+0.18%). Each of five repeat tours ended with 387 geometries and 49 textures. These counts describe rendering work only. They do not measure frame rate or live simulation cost.

[The night effects](../src/render/FrostNightView.ts) share a light batch with distance and view checks. Low detail skips sparks and breath. The [patrol director](../src/sim/FrostHunt.ts) uses existing actors and the [civilian response](../src/sim/FrostFlight.ts) spreads route planning across ticks.

### Earlier interior survey

[Interior survey](../tools/hollow.mjs) in headless Chrome at High quality, WebGL 2, 1366 × 768 on an RTX 4070 Laptop GPU. Both builds used the same paused cameras. Each camera had ten warm-up frames followed by 60 timed frames.

| Camera | Previous draws | Current draws | Previous triangles | Current triangles | Current median interval |
| --- | ---: | ---: | ---: | ---: | ---: |
| Finch Infirmary | 258 | 263 | 744,313 | 752,080 | 4.4 ms |
| Mercy Ward | 239 | 244 | 706,670 | 714,288 | 4.2 ms |
| Orchard House | 233 | 238 | 681,716 | 688,086 | 4.2 ms |
| The Hartswell | 97 | 109 | 460,028 | 470,560 | 4.2 ms |
| Winter Pantry | 101 | 113 | 396,798 | 404,305 | 4.2 ms |
| Argent Department Store | 142 | 147 | 500,799 | 510,194 | 4.2 ms |
| Gilt Trust | 90 | 95 | 318,862 | 327,107 | 4.2 ms |
| Opaline Suites | 89 | 101 | 325,491 | 332,057 | 4.2 ms |

Total submitted triangles increased by 1.55% across the eight views. Draw calls increased by 4.88%. Timing varies with browser scheduling and system load. Playing the game also adds simulation work. Five consecutive tours of 22 interiors each ended at 361 renderer geometries and 44 textures. These figures describe renderer resources only.

[Room decoration](../src/world/FrostRoomStories.ts) streams one floor per nearby building, covering 186 floors across all three districts. Printed material shares one atlas. [Window light, dust and falling plaster](../src/render/FrostRoomView.ts) reuse a single set of meshes. The personal lamp doubles as the nearby emergency light when stored.

[Street rendering](../src/render/FrostCrowd.ts) instances common body parts and batches faces, trim and parcels. Farther residents use simplified shapes. The city reuses the ground lighting atlas for shade and warm reflections, and one instanced draw handles the new flue smoke and blowing snow. [Block visibility](../src/world/FrostBlocks.ts) preserves sightlines through the five ramps and skips covered street geometry underground.

### Reproduce locally

Use PowerShell in the project root with dependencies installed. Browser checks need Chrome and the optional development package `playwright-core`. They use fresh profiles and write captures to `node_modules/.frostfall`. The before-and-after viewer is also included in the production output at `docs/frostfall/`.

```powershell
$env:FROSTFALL_DIST='node_modules/.frostfall/production'
npm.cmd run build -- --outDir $env:FROSTFALL_DIST
node node_modules/vitest/vitest.mjs run --maxWorkers=4
$env:FROSTFALL_SECONDS='1800'
node node_modules/vitest/vitest.mjs run tests/frostfall --reporter=verbose --silent=false --maxWorkers=1
node tools/frostfall.mjs --built --walk
node tools/hollow.mjs --gpu
node tools/hollow.mjs --life
node tools/hollow.mjs --life --touch
node tools/hollow.mjs --life --stories
node tools/hollow.mjs --life --art --repeat
node tools/hollow.mjs --life --art --profile
node tools/hollow.mjs --art --postcards
node tools/hollow.mjs --people --gpu
node tools/hollow.mjs --people --touch
node tools/hollow.mjs --art --rooms --postcards
node tools/hollow.mjs --art --rooms --repeat
node tools/hollow.mjs --art --rooms --profile
node tools/hollow.mjs --survivors --gpu
node tools/hollow.mjs --survivors --touch
node tools/hollow.mjs --night --gpu
node tools/hollow.mjs --night --touch
node tools/hollow.mjs --night --art --postcards
node tools/hollow.mjs --night --art --repeat
node tools/hollow.mjs --rescue --art --staged
node tools/hollow.mjs --rescue --touch --staged
```
