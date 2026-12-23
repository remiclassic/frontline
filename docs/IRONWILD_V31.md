# The Warcamp field guide • V3.1

Run `node tools/living-lab.mjs` and open [the local region](http://127.0.0.1:35183/play.html?camp&living&region). The extra `livingDebug` parameter reveals the optional developer controls. V3.1 uses the original character slot, so use a spare local Captain for repeatable discoveries. Neither development flag authorizes public rewards. The earlier [V1](IRONWILD_LIVING_WORLD.md), [V2](IRONWILD_V2.md) and [V3](IRONWILD_V3.md) reports remain available.

[Regional survey](../output/living-v31/region.png) • [Five matching viewpoints](../output/living-v31/comparison.jpg) • [Recovery walk](../output/living-v31/road-gpu-movie-warm.mp4) • [Watch exercise](../output/living-v31/watch-gpu-movie-warm.mp4)

## Regional feature matrix

Numbers follow the developer survey. In the player map, expand **Beyond the gates**. The local map displays names after a visit and retains the original numbered town directory.

| Location | What to try | Current status |
| --- | --- | --- |
| Central Warcamp | Talk to residents, visit the military facilities, visit the market, housing, smith, tavern and Academy | Existing game and protected social space |
| Copper Acorn and Hearth Plaza | Throw the cracked pot, retrieve the key, read Moonmuck books, ask Nell about the cellar, cook with Fennel | Existing quest stages and experimental cooking |
| Sorrel’s Garden, Mill Grove and Copper Cut | Pick plants and mushrooms, mine, chop a tree onto a crate, disturb bees, feed the hare and uncover the Quartermaster cache | Local, progression and gathering timers retained |
| Academy and western lane | Carry and throw a stone, distract Yew, strike a bell, push the loose boulder, break containers, collect scrap, light designated kindling, try rain | Local, bounded physics and five burnable tufts |
| Breaker’s Yard, East Bridge, smith | Salvage components, haul traps, fish and repair the Little Quartermaster | Existing facilities |
| Captain, firearms, cockpit and owned inn room | Inspect the carved keepsakes in the journal and pin or stow a find. Some mount changes appear at the next fitting. | 30 local finds, four display slots |
| Crownpine Approach 01–02 | Follow the south lane, forage beside the spoon, find Last Toll and cook mushrooms with berries at the bivouac | Local cooking, rest and expedition repair kits |
| Crownpine Approach 03–06 | Follow the red standards. Salvage the tow cart, fit a gear with two scrap, prime the pump with one component, recover the winch record, dig at the memorial and ring the crest bell | Continuous local recovery chain, fixed support frame |
| Foxglove Ridge 07–10 | Gather cuttings, rest at the Woodcutters’ halt, find the forester’s carving and look for the dawn hare at the stones from 05:00 to 09:00 | Berry feeding, movement to the stones, sound and rain reactions. Wildlife is optional |
| Academy Outskirts 11–12 | Try the signal post or a thrown stone. Avoid the lookouts and read the ledger. Interact again to start the optional first-touch sabre exercise | Patrol, guarding, sleep, eating and supply poses, sight, suspicion, ally response, investigation, search and return. Leave the ring to exit |
| Academy Outskirts 13–15 | Search the false stores, camp at Rain Watch and find the old marker above the patrol | Local keepsakes and stories |
| East Bridge Road 16–17 | Salvage the convoy and follow the bank to the ferrymen’s hearth | Gather and cook away from the fishing approach |
| Riverlands 18–20 | Search the reed bed, recover the blade from the flood chest and inspect the homeward stones | Harvest, cache and memorial |
| Regional room QA | Ring at Crown Gate, compete for the south patch, serve one meal, salvage and stage the lift, reconnect, then dig | Loopback test only, no shared inventory grants |
| Battlefields | Existing mech movement, scenery collisions and vegetation disturbance | No new battle map or region transferred |

## What the discovery changes

The journal records the expedition in the same Hunter write as the interaction. An older V3 save can revisit the repaired frame after scavenging. Collecting the sunburst earlier does not duplicate it. The story stays local to this crew and leaves the broader saga open. The repair physically raises the winch box. The frame stays in place and uses the existing support mech rig. The sabre exercise reuses Academy sparring and has no kill, loot or town damage path.

## Roadmap and land reservations

| Stage | Preserved scope | Readiness |
| --- | --- | --- |
| V1–V2 | Interaction prompts, first and third person, grip and momentum, digging, fire and weather, material reactions, resident and wildlife cues, camera and haptics, gathering, cooking, Moonmuck, keepsakes, housing and the optional overlay | Local experiments alongside existing gameplay |
| V3–V3.1 | Five corridors, 20 sites, sight and sound, nonlethal encounter, recovery chain, campsites, bounded site streaming, Journal displays, regional authority and performance work | Reviewable in development. Shared rewards and release are blocked |
| Before public co-op | Verified navigation and collision, region-wide item and quest validation, durable account transactions, reconnect and migration across workers, browser-host compatibility, grief controls and physical device testing | Pending |
| V4 traversal | Climbing and mantling on northern rock faces, mechanical Ironwing gliders at elevated viewpoints, swimming, diving and vertical exploration | Preserve cliff faces A, launch ridge B and river access D |
| Water and underground | Expand existing fishing, reserve caves, rare resource gathering, archaeology and weather-dependent discoveries | Keep bridge, ford, ledges and old markers accessible |
| Wilderness | Mechanical mounts, wildlife ecosystems and trust, monster hunting, Wandering Colossi, dynamic weather encounters and cooperative wilderness expeditions | Leave western hunting grounds C and the broad southwest approach E open |
| Regional life | More collectible attachments and discoveries, persistent settlements, guild activities, cooperative camps and deeper cooking and alchemy | Extend existing inventories and social systems |
| Wider Ascendant | Gradual introduction into existing regional maps after performance, authority and creative review | Warcamp remains the validation region |

No extension to the ±145 m walking bounds, no new playable map and no production deployment.


## Review evidence

In the comparison sheet the left column shows V3 and the right shows V3.1. From top to bottom the rows cover Crownpine, Academy, Foxglove, East Bridge and Riverlands.

Both solo films use the actual rabbit, keyboard and mouse from spawn, with game audio and no repositioning. The [Crownpine walk](../output/living-v31/road-gpu-movie-warm.mp4) ends with six site records, recipe 6, the sunburst, a raised winch and the completed roll call. The [Academy approach](../output/living-v31/watch-gpu-movie-warm.mp4) includes the thrown distraction, ledger and first-person parry and counter. These captures predate the last shelter and room synchronization adjustments. Only stationary comparison shots use fixed QA camera placement. The map is a developer survey from terrain and collision data, with letters for reservations.

### Two-client recovery test

[WebGL2 recording, silent](../output/living-v31/pair-webgl.mp4) · [Event log](../output/living-v31/pair-webgl.log) · [Client samples and revisions](../output/living-v31/pair-webgl.json)

Two Chrome clients joined the local Node Room. The gate reached revision 2. Competing harvests yielded one spent patch. Both clients saw the meal, salvage and three repair revisions. Closing the leader advanced the epoch to 2. Restarting the Node process advanced it to 3. On reconnect the remaining client saw the same five changed objects and then dug at the cairn. That checks continuity across a local process restart and seat change. It does not demonstrate transfer between independent hosts.

The loopback host advances positions at bounded speed against a static terrain survey, checks reach and object revisions and persists a checkpoint by file replacement. Its catalog covers the 20 sites, gate and test stone. A shared meal or repair records world state only. The static survey omits exact moving and rotated collision and needs refreshing after terrain edits. Quest rules, wildlife, AI state, all loose and destructible props, ingredient consumption and account rewards still need authoritative end-to-end coverage. Browser-hosted practice does not currently support Warcamp. Keep public interaction and reward paths closed until collision, economic transactions, reconnection across workers and supported peer hosting have been validated.

### Measuring the walks

Run `python tools/living-v31.py webgl road --warm --soak` and repeat with `gpu`. Run `python tools/region-pair31.py webgl` or `gpu` separately. Regenerate [the complete sample summary](../output/living-v31/measurements.csv) with `python tools/region31-report.py`. Each solo session starts a fresh browser with shader disk caching disabled and in-game preparation enabled. The first southbound trip includes interaction waits. Later trips walk back and repeat the same outbound stretch at 14:00 clear, 22:00 rain, 06:00 clear and 14:00 clear. Compare the two afternoon repeats for equivalent movement. Frame times are animation callback intervals, including browser scheduling. Living CPU is the game's smoothed tick measurement. Heap samples are Chrome JS estimates in decimal MB, including recording and instrumentation. These short sessions cannot establish long-term leak freedom. Pair traffic counts both directions of one client's JSON strings, excluding WebSocket and transport overhead.


| Desktop run | Seconds | Mean / p95 / p99 / maximum ms | Over 100 ms | Living p95 ms | JS heap start / peak / end MB |
| --- | ---: | --- | ---: | ---: | --- |
| [WebGPU solo](../output/living-v31/road-gpu-soak-warm.json) | 169.7 | 8.26 / 20.8 / 21.0 / 445.8 | 3 | 0.060 | 979 / 1042 / 577 |
| [WebGL2 solo](../output/living-v31/road-webgl-soak-warm.json) | 172.0 | 12.87 / 20.9 / 25.1 / 754.0 | 6 | 0.045 | 596 / 634 / 622 |
| [WebGPU pair](../output/living-v31/pair-gpu.json) | 60.1 | 13.02 / 20.9 / 29.4 / 3924.5 | 16 | 0.406 | 551 / 787 / 783 |
| WebGL2 pair | 62.6 | 22.25 / 25.1 / 66.6 / 8161.5 | 23 | 0.383 | 974 / 988 / 583 |

Startup took 14.0 seconds on WebGPU and 29.9 seconds on WebGL2. The initial interaction legs averaged 8.79 and 15.56 ms respectively. Afternoon repeats went from 7.64 to 8.81 ms on WebGPU and 10.32 to 13.33 ms on WebGL2. All eight repeated outbound legs stayed below 34 ms, including rain and dawn. There is no demonstrated sustained mean improvement. V3's 2516.5 ms unprepared WebGL2 peak and 658.1 ms prepared peak used a shorter route. These runs do not isolate a version change or measure a second browser launch with persistent caches.

WebGL2 still spent 896 ms across five slow program checks, including 705 ms in a single call, plus 85 ms on one texture upload. WebGPU created 42 synchronous and 77 asynchronous render pipelines before play and five more synchronous pipelines during play. Neither solo run logged new resource requests during the route or a WebGPU device loss. The WebGL2 pair exchanged 53,890 payload characters. The longest callback gap coincided with 64.7 ms of reported game CPU. Browser scheduling, GPU contention, garbage collection and driver waits remain unresolved. Capturing a browser and GPU system trace across the second client's arrival is the next diagnostic step.

These runs used desktop Chrome at 1280 × 720 solo and 960 × 540 per multiplayer client. No physical mobile or gamepad verification. Full multi-hour profiling, all weather and encounter combinations, art and collision review beyond the sampled paths and production multiplayer validation remain open.


### WebGPU recovery and regressions

[Two-client WebGPU recording, silent](../output/living-v31/pair-gpu.mp4) · [Recovery log](../output/living-v31/pair-gpu.log)

The WebGPU repeat also restored all five changed objects and accepted a sixth after restart. No device loss or uncaptured GPU error was logged on either client in this run. Leader and follower recorded 188 and 190 synchronous pipeline creations respectively and 77 asynchronous each. The follower exchanged 39,885 payload characters and reported 62.1 ms game CPU alongside its 3924.5 ms worst interval. The test suite ran concurrently. Neither the difference from WebGL2 nor the difference from V3 establishes an improvement. The WebGL2 recording predates the final shared stone changes.

TypeScript passed with no emit. Vite built 1,380 modules into a local review directory with missing optional gallery media warnings. The selected 94 Vitest files produced 630 passes, three skips and zero failures. The six Node server suites passed all 42 checks. These include save compatibility and rejected writes, single-award recovery, streaming cleanup, patrol behavior, object ownership and checkpoint recovery. The Academy shared throw has automated coverage only. No production deploy.

