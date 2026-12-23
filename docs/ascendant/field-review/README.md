# Frontline · Ascendant field review

**Fifth environment review · December 16, 2026**

[Open the visual comparison](index.html). Choose a field and a camera to compare the concept sheet with the previous build and the latest desktop captures. Choose **Compare with slider** to slide the boundary between the atlas and the current high preset. Select an image for the full frame or a renderer label for raw metrics. All images of gameplay come from the running game. Early and later views sometimes use different angles. A second capture alone does not establish an art revision.

## How to play

Run `npm run dev` and open `play.html` on the server Vite prints. In Custom Battle, choose New and select the location. The menu applies the featured rules. Amber Crucible is separate under Mech Battles → Mech Control. A direct link such as `play.html?field=oathstone` opens the relevant setup on that server. Use the field identifier in the table to substitute any other map. Quit to camp and select the same field to retry.

The six single-crew expeditions use the existing Survival configuration slot with their own rules, no opposing roster and a Solo choice. The other two special Survival selections are Reedlight Ferry extraction and Hollow Cathedral’s Hollow Night. A standard local battle has a player and bots. The atlas capacities remain planning targets. Multiplayer sessions, physical phones, sustained frame rates and full campaign playthroughs remain unverified.

## Terrain and rescue changes

The strongest changes in relief are at [White Rib Glacier](index.html#glacier), [Cinder Crossing](index.html#cinder) and [Vermilion Steps](index.html#vermilion). The first two now have a deep drop beneath the walkable crossings. Vermilion has a cut below the waterfall. Chainhaven has a lower crossing beneath the southern bridge. In Sounding Line the central bench remains continuous, with a trench on either side. Some of the surrounding high banks are scenery. They do not all contain accessible rooms or routes.

At [Reedlight Ferry](index.html#reedlight), reaching D starts two travellers across the boardwalk. They take about 41 seconds to reach A. Arrive before them and the status shows how many are still en route. The next boarding window opens every 90 seconds and lasts 24 seconds. The [three checkpoints](rescue/reedlight.json) place the player at D and advance the match clock to show the crossing and the wait at A. Set `ATLAS_RESCUE=1` and run `node tools/atlas-fields.mjs high reedlight` to repeat this sequence. Clear the variable afterwards. At [Sounding Line](index.html#sounding), players can now return early to A for three seconds after the first reef. The crew gets a fresh supply of oxygen and a new attempt without receiving the street plate.

The high preset uses relief on stone surfaces and directional grain on timber. Static scenery contributes to vertex shading near walls. Ebbgate and Ledger use a height texture for approximate skyline reflections. The reflection cannot reproduce moving boats or the backs of buildings.

## Implementation status

All 22 locations have authored geometry, launch integration and three matched views at both presets. All remain in art and gameplay development. No secondary-mode list has complete certification. The interactive review includes each proposed secondary mode and a route to the main mechanic. The 38 alternate-mode checks start the additional modes exposed by the game and simulate half a second. The atlas also proposes modes that the game does not offer. Neither short launches nor scripted scoring checks certify full matches.

The review includes three frames from a moving player camera for Oathstone Hall, White Rib Glacier, Nine Lift Exchange, Hollow Cathedral, Chainhaven and Sounding Line. The tool places the player at a route checkpoint, then holds forward or lets a lift carry them for 5.5 seconds. These are local route checks. Sounding Line also has a separate simulation that travels to each regulator and returns. The moving review caught a third-person camera that stayed at sea level. The corrected capture tracks the diver below the surface.

[Long Night Station](index.html#longnight) also shows one doorway through three power states. The capture advances the Survival rules by 76 seconds, places the player at the fuel rack and boiler, then checks the visible snowbank after each transition. The door test checks collision and navigation separately. This is a scripted recovery check. Use `ATLAS_OUTAGE=1` with `node tools/atlas-fields.mjs high longnight` to repeat it, then clear the variable.

[Understep](index.html#understep) includes three views of a live follower. The tool places the leader on the upper floor and the follower in the plaza, then issues one follow order. From there the AI controls movement. The [log](follow/understep.json) shows boarding at 4.12 m, rising through 8.02 m and stepping onto the 16 m gallery. To repeat it, set `ATLAS_FOLLOW=1`, run `node tools/atlas-fields.mjs high understep`, then clear the variable.

[The bot tests](../../../tests/atlasRoutes.test.ts) check nine maps. They cover all nine Exchange lifts, a central capture post, the Understep freight and railway lifts, garden stairs, both Ebbgate banks, the Chainhaven berth, the Loft galleries, the Lantern Fleet pilot deck, both Vermilion approaches and both moving Windlass crossings and both Cinder footbridges. Most checks drive individual followers through the movement system with a selected destination. Two use the regular match update through the lift transfer, including one group of three. An additional crossing test follows a bot down one Ebbgate gallery, over the lower avenue and up the opposite gallery in both directions. A scripted pass cannot establish that squads can reach every floor during a full match.

The first panel pairs the concept with the new landmark. The second row shows the prior build and the current low preset. The image labelled Earliest landmark capture is the initial reference run. On Amber Crucible the first two views hide the cockpit to inspect the foundry. The third shows the cockpit. Most images use a fixed review camera. They retain gameplay, terrain, lighting and environmental effects.

| Field and evidence | Launch identifier | Featured rules | High median / p95, ms | Low median / p95, ms | Remaining work |
|---|---|---|---:|---:|---|
| [Oathstone Hall](index.html#oathstone) | oathstone | Siege | 12.7 / 25.0 | 4.2 / 4.2 | The valley settlement is smaller than the concept. Kitchens, barracks and stable interiors still need differentiation. |
| [White Rib Glacier](index.html#glacier) | glacier | Open-world expedition | 4.2 / 8.4 | 4.2 / 4.3 | The surface trail has a grade check. Underground branches and longer blizzard runs still need work. |
| [Long Night Station](index.html#longnight) | longnight | Survival | 4.2 / 8.4 | 4.2 / 4.3 | The heating loop and snowdrift have route tests. The migration records basement and longer wave tests remain open. |
| [Understep](index.html#understep) | understep | Conquest | 4.2 / 4.3 | 4.2 / 4.3 | Three followers can share the freight lift. Multiple squads competing for space and mixed cargo remain unverified. |
| [Antler Cairns](index.html#cairns) | cairns | Great Hunt | 16.7 / 29.1 | 4.3 / 8.4 | The calf respects obstacles. The larger herd still follows authored paths. |
| [Nine Lift Exchange](index.html#exchange) | exchange | Underground Conquest | 8.4 / 16.5 | 4.2 / 8.3 | Individual bots can use the lifts and a guard can take an upper post. Multi-squad queues and vehicle transfers remain unverified. |
| [Noon Meridian](index.html#meridian) | meridian | King of the Hill | 4.2 / 4.4 | 4.2 / 4.3 | The dial and mirror angles follow simulation time. The reflections and shadow are stylized. The distant city still lacks the density of the atlas. |
| [Silt Gardens](index.html#silt) | silt | Conquest | 8.2 / 8.5 | 4.2 / 4.3 | The choice applies to the current battle. Permanent seed distribution and return visits have no campaign state. |
| [Lantern Fleet](index.html#lanternfleet) | lanternfleet | Naval Assault | 8.3 / 12.5 | 4.2 / 4.2 | The passenger evidence survives reloading. Free boarding of drifting wrecks and large-crew transfers remain open. |
| [Ebbgate](index.html#ebbgate) | ebbgate | Siege | 8.3 / 12.5 | 4.2 / 4.3 | Both banks pass follower and collision checks. Sustained play through multiple tides with groups still needs verification. |
| [Ledger Steps](index.html#ledger) | ledger | Expedition | 4.2 / 4.2 | 4.2 / 4.3 | The local notebook stores the matching records. Cooperative play and integrating the discovery into campaign choices remain open. |
| [Amber Crucible](index.html#amber) | amber | Mech Conquest | 4.2 / 4.3 | 4.2 / 4.3 | The first two views omit the cockpit for inspection. The third retains it. Moving maintenance access and full team counts remain open. |
| [Cinder Crossing](index.html#cinder) | cinder | Convoy Escort | 16.5 / 25.0 | 4.2 / 8.4 | The crossing corridor uses a square map. More train states, hazard variations and bot traffic checks remain open. |
| [Hollow Cathedral](index.html#hollow) | hollow | Hollow Night | 4.2 / 4.3 | 4.2 / 4.3 | The featured survival run takes place at night. Additional daytime ruins, a deeper crypt and full escape playtests remain open. |
| [Reedlight Ferry](index.html#reedlight) | reedlight | Extraction | 4.2 / 8.3 | 4.2 / 12.5 | The two passengers use a fixed boardwalk route. Dynamic river depth and rerouting around obstructions remain open. |
| [Chainhaven](index.html#chainhaven) | chainhaven | Airship Assault | 4.2 / 8.3 | 4.2 / 4.2 | Scoring uses Conquest. Moving dock transfers, free gliding and fleet boarding require more testing. |
| [Windlass Cay](index.html#windlass) | windlass | Skyfall | 4.2 / 8.4 | 4.2 / 4.3 | The two transfer routes move. The remaining islands are fixed, with no whole-network bridge failures. |
| [Smugglers' Loft](index.html#loft) | loft | Team Deathmatch | 4.2 / 4.2 | 4.2 / 4.2 | Both approaches have clearance checks. More explorable rooms and a complete contraband storyline remain open. |
| [Vermilion Steps](index.html#vermilion) | vermilion | Siege | 4.2 / 8.3 | 4.2 / 25.0 | The waterfall and harbour are visible from separate angles. Dynamic weather and the campaign scene remain open. |
| [Great Whirlpool](index.html#whirlpool) | whirlpool | Naval Expedition | 8.4 / 16.6 | 8.2 / 12.5 | Launch recovery and the current are simulated. Independent underwater entry and extended rough-water trials remain open. |
| [Sounding Line](index.html#sounding) | sounding | Deep-Sea Expedition | 4.2 / 4.4 | 4.2 / 4.2 | A small survey pod is pilotable. The large vessel and marine giant still follow scripted paths. Interior controls and larger crew missions remain open. |
| [Far Lantern](index.html#farlantern) | farlantern | Naval Survival | 4.2 / 8.4 | 4.2 / 8.4 | Rescue transfers are launch-specific. A full convoy encounter and sustained storm testing on real devices remain open. |

## Evidence and limits

The table uses the landmark view only. The capture tool measures browser animation callbacks in desktop Chrome at 1600 × 900 for 25 intervals after four warmup intervals per view. Quality scaling is disabled. Low requests WebGL 2 with an emulated touch input device. Some capture jobs overlapped. Scheduling, shader compilation, caching and background activity can dominate such short measurements. Do not use these samples to promise a frame rate or rank platforms. JSON files include actor counts, camera pose, scene time, render calls, triangles, map loading time in ms and browser JS heap samples in bytes. Heap values are snapshots of the browser process and may include earlier scenes. GPU and peak memory were not measured.

Across 22 landmark views, the median of the per-map medians was 4.2 ms at both presets. The median of their p95 values was 8.4 ms on high and 4.3 ms on low. Antler Cairns had the largest high landmark p95 at 29.1 ms. Vermilion had the largest low landmark p95 at 25.0 ms. Median scene load was 1,039 and 943 ms. Vermilion drew the most high-preset triangles at 1,901,005. The capture tool rejects blank frames. A separate size and contrast check passed for all 132 current images.

The five last fields to change were Reedlight, Vermilion, Chainhaven, Glacier and Meridian. Their first samples overlapped with work in other processes. Vermilion reached a p95 of 133.3 ms on high during that run. The [earlier samples](parallel-samples.json) record both presets for all five fields. The table includes a repeat of the five in sequence on each renderer, after other rendering jobs stopped. Vermilion recorded 8.3 ms at the same high view on the repeat. These short samples are sensitive to system load. Neither run establishes performance under a full player load.

For the original baseline, the test harness constructed existing fields with seed 44 and 24 actors, then simulated five seconds at 20 Hz. Frostwatch Citadel took 2,043 ms to construct and 188 ms to simulate, with 7,093 colliders. Dust Basin took 1,598 ms and 55 ms with 2,415 colliders. These were headless tests without a renderer.

The heavier run used 50 actors on each side, seed 44 and five seconds of simulation at 20 Hz. Each row had 100 local actors. No network clients participated. Build and simulation columns are elapsed milliseconds. The first two rows repeat the reference fields at the same load. Results represent one run during concurrent work.

| Field | Build | Simulation | Colliders |
|---|---:|---:|---:|
| Frostwatch Citadel | 5,560 | 1,321 | 7,093 |
| Dust Basin | 4,522 | 300 | 2,415 |
| Oathstone Hall | 4,866 | 1,621 | 5,267 |
| Vermilion Steps | 10,244 | 1,018 | 5,680 |
| Silt Gardens | 4,222 | 303 | 1,862 |
| Noon Meridian | 4,775 | 512 | 1,776 |
| Nine Lift Exchange | 4,010 | 358 | 948 |
| Ebbgate | 6,068 | 361 | 3,086 |

## Verification outcome

The production TypeScript and Vite build passed. The combined run passed 317 tests in 38 suites. It covers saves and campaign regressions, movement, cameras, route clearance, transitions, alternate launches and specific activity outcomes. The separate 100-actor run passed all eight cases. The production browser check launched the glacier with one living solo player, returned to camp and switched through five other setups. The offline page loaded all 345 image slots across the three camera selections, including repeated images. A simulated passage or a successful launch covers only that path. Full campaign integration, long matches, network sessions, peak GPU memory and physical phones remain unverified.

## Reproduction

- Use `npm run build` followed by `node tools/atlas-launch.mjs` for the production launch check. It uses Chrome with a disposable profile, launches White Rib Glacier solo, returns to camp and switches setups.
- Set `ATLAS_HD=1` for the paired 1600 × 900 views. Use `node tools/atlas-fields.mjs high oathstone vermilion` and repeat with `low`. Each field reads three camera poses from the poses directory and overwrites the corresponding images and metrics. Set `ATLAS_OUT` to keep a separate pass. Clear `ATLAS_HD` and set `ATLAS_WALK=1` for the six movement routes described above. Clear both variables after the run.
- Use `node tools/atlas-review.mjs` to verify matching cameras, update menu portraits and refresh the review and metrics table.
- The focused command was `node node_modules/vitest/vitest.mjs run tests/atlasActivities.test.ts tests/atlasAlternates.test.ts tests/battlefieldSetup.test.ts tests/mapsize.test.ts tests/saves.test.ts tests/mechArenas.test.ts tests/campaigns.test.ts tests/skydrop.test.ts tests/atlasBenchmark.test.ts tests/cinder.test.ts tests/exchange.test.ts tests/glacierStorm.test.ts tests/hollowCathedral.test.ts tests/longNightStation.test.ts tests/oathstone.test.ts tests/reedlight.test.ts tests/siltRestoration.test.ts tests/soundingDive.test.ts tests/understep.test.ts tests/valeMeridian.test.ts tests/vermilion.test.ts tests/windlass.test.ts tests/movementCamera.test.ts tests/cameraSweep.test.ts tests/chainhaven.test.ts tests/smugglersLoft.test.ts tests/lanternfleet.test.ts tests/seaExpeditions.test.ts tests/atlasDetail.test.ts tests/cairnsRescue.test.ts tests/atlasRoutes.test.ts tests/ai.test.ts tests/ai2.test.ts tests/navigation9c.test.ts tests/routeChanges9c.test.ts tests/curtainAI.test.ts tests/battlefields.test.ts tests/atlasBasins.test.ts --maxWorkers=2 --reporter=verbose --testTimeout=180000`.
- For the heavier simulation set `ATLAS_FIELDS` to `frostwatch,dust,oathstone,vermilion,silt,meridian,exchange,ebbgate` and `ATLAS_SIDE` to `50`. Run `npm test -- tests/atlasBenchmark.test.ts --reporter=verbose`.

## Integration notes

The atlas shares the game’s terrain, geometry batches, navigation, actor simulation, boats, airships, mech control, capture and convoy rules. The Custom Battle list keeps existing campaign indices and editor templates stable. The [local notebook](../../../src/core/AtlasNotebook.ts) stores four discoveries in a separate browser save. The two passenger records and the two Meridian observations can be found in either order. Export, import and clear include the notebook. A session fallback is used when storage is unavailable. The irrigation decision stays with the current battle. The notebook leaves campaign choices, chapters and rewards unchanged.

## Current checkpoint

The location modules live in [the atlas directory](../../../src/world/atlas/). [Elevated routes](../../../src/sim/AtlasRoutes.ts) work with the regular squad AI. Related changes cover terrain, the game and match loops, dynamic visibility, masonry materials and geometry batches. The capture and review scripts are in [tools](../../../tools/). The review keeps the earliest landmark, previous three angles and latest paired captures. Look under `poses` for camera inputs and `high` and `low` for recorded results.

The largest visual gaps are the amount of city behind the harbour in Chainhaven, deck clutter and rigging in Lantern Fleet, the surrounding glacier walls, water movement and storm light at sea, and distant buildings and surface wear across the atlas. The engine still uses stylized procedural meshes. Compare the approach to the Grand Anchor from the south bridge first, then walk along the rim to inspect the cliff gardens. Test several simultaneous follow orders under changing objectives and high water. Remaining navigation work includes broader coverage of transfers between separate route networks, crowd recovery at moving platforms and free boarding from moving vehicles.
