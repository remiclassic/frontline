# Warcamp V3 • survey and route plan

## Survey before edits

The development client reported 2,391 collision volumes. Captured the authored roads, 291 × 291 metre-height samples and collider extents in output/living-v3/terrain.json before adding sites. The 400 m tile has a ±145 m foot boundary. Preserve both. The southern arch at z 35.45 starts at y 9.9, leaving clearance above the y 4 avenue. Ground climbs from y 4 at z 48 to y 16 at z 90. West road rises from 4 to 24.5. Northwest Academy track climbs to 23.4. The east circuit stays near y 4 until the river centred near x 116. Keep the bridge and traps clear.

## Placement and constraints

Use the Crown Gate approach as the first continuous route. Put a relay bell at the gate, a foraging bivouac past the crossroads, an old recovery frame below the crest and a concealed keepsake on the rise. Use the western trail beyond Mill Grove for forest stories, the northwest Academy road for a nonlethal watch exercise and the eastern loop for river and convoy clues. No edits to central buildings, residents, existing harvest posts, match objectives, terrain, roads or quest triggers.

Retain Terrain streaming LOD, ColliderWorld grid, existing vegetation and Wildlife instance pools, CampActor rigs, MechView models, existing inventory transactions and CampMap road data. Stream nearby dressing in bounded batches. Sleep remote agents. Reuse cue propagation, sparring and gallery rewards. Never treat LiveCamp social transforms as authority. Gate all new gameplay with living plus region in development. Keep economic changes local.

## Reserves

Reserve the northern peaks near (-74,-112) and (74,-140) for climbing, gliders, caves, rare resources and weather. Keep the west ridge near (-131,72) free for hunting, mounts and cooperative expeditions. Preserve the ford near (116,65) for swimming and fishing, the southwest road end for large roaming encounters and the hill shoulders for archaeology. Future locations are planning envelopes only.

## Playtest and roadmap

Start `node tools/living-lab.mjs` and open [Warcamp V3](http://127.0.0.1:35183/play.html?camp&living&region). Use a disposable Captain for testing because local gathering, unlocks and crafts use the usual Hunter save. Removing region returns to V2. The regional fields are optional. No production server enables these experiments.

| Route | Playable behind the flag | Still experimental or planned |
| --- | --- | --- |
| Crownpine Approach | Walk south from the normal spawn, gather beside the road, take Last Toll, cook at the fire, salvage the tow cart and restore a support frame. Search the crest cairn. | The static frame raises a box. It cannot be piloted. Further sightline, collision and repair animation tuning is needed. |
| Academy Outskirts | Two nonlethal drill sentries share alerts. Approach from the Academy road, pick up the stone, throw it and read the night ledger while they investigate. | Patrol, rest, food, supply and rain routines use lightweight poses and local destinations. Full hostile combat, line-of-sight stealth and shelter navigation remain open. |
| Foxglove Ridge | Gathering, cooking, a cache and a dawn hare near the stones. The hare uses the existing wildlife pool. Berry feeding, sound and rain affect its destination. | Verify rare timing and habitat access in varied weather. |
| East Bridge Road and Riverlands | Salvage, a hearth west of the bridge, riverside roots, a chest and a memorial. | Full swimming, fishing expansion and co-op expeditions remain reserved. |
| Town | Town stations and Ink & Iron survey retained. Open the map and expand Beyond the gates to see visited sites and hearths. | Keep social play safe and keep reward-bearing changes out of live rooms. |

Twenty authored entries share eight interaction types. They are short field encounters with individual placement, text and links to existing keepsakes. Four fires use the same cooking and social emote systems. Find the two new fish and root or salt and root combinations and try berries with mushrooms. Repair kits consume existing supplies through the expedition crafting recipe. There is no new equipment durability system. Moonmuck remains a Copper Acorn ingredient. Fire pits are unavailable in rain.

The spatial index uses 32 m cells. Dressing enters within 48 m and exits after 57 m, at most one new site per 140 ms of simulation. Two patrol actors activate within 34 m and update at up to 30 Hz. Terrain, vegetation, geometry detail and the town draw distance are unchanged. New placement uses sampled ground and existing scenery. Additional collider work is needed around static props. The map diagrams use measured heights and collision extents. They show potential sites for review, whereas the player map hides visits until discovered.

## Evidence

[Before](../output/living-v3/valley.png) and [regional plan](../output/living-v3/region.png) use the same survey data. Replot with `python tools/region-survey.py`. [South walk](../output/living-v3/road-gpu-warm.mp4) and [Academy exercise](../output/living-v3/watch-gpu.mp4) are continuous, with Chrome capturing the Web Audio master bus. The spawn is x 0, z 27 inside Crown Gate. Both runs use normal keys and menu controls with no teleport. The fresh profile selected Clover and clear afternoon weather before capture. The south run saved sites 0–4, recipe 6, tow stage 3 and keepsakes 4, 21, 19, 8, 9 and 3. Both guards entered investigate on the second route. The ledger saved site 11 and keepsake 15. The south video includes the updated hydraulic jack and braced suspension at 960 × 540. The earlier comparison sheet and cold performance traces precede those visual refinements. See the [updated mech approach](../output/living-v3/road-gpu-warm-tow-view.jpg). Run `python tools/living-v3.py gpu road --warm` or `python tools/living-v3.py gpu watch` to capture the two routes. The WebGL2 equivalent with and without --warm records timings only.

## Desktop profiling

Chrome, high quality, 1280 × 720, automatic quality and dynamic resolution off. One continuous run per renderer. Both use nowarm to reproduce the earlier profiling conditions. WebGPU includes capture and stills. WebGL2 used call timing instrumentation without video. The timing JSON omits no stalls. Summary drops the initial partial sample. Memory is Chrome’s approximate JS heap in decimal MB, excluding GPU memory.

| South walk | Samples | Mean / p95 / worst frame interval (ms) | Smoothed Living update p95 (ms) | Heap start / peak / end |
| --- | ---: | --- | ---: | --- |
| WebGPU | 4,408 | 10.77 / 20.8 / 962.3 | 0.079 | 574 / 646 / 579 |
| WebGL2 | 2,239 | 21.36 / 29.2 / 2,516.5 | 0.061 | 584 / 611 / 565 |

The worst WebGL2 frame began about 2.12 seconds after sampling started. Five synchronous getProgramParameter calls consumed 428.2, 445.0, 391.3, 564.5 and 606.0 ms, about 97% of that frame. The renderer waited for shader program status during the initial turn. Neither route logged new browser resource requests in the sampling window. This reproduces the stall class. V2 lacks the trace needed to attribute the historical 2.79-second frame conclusively. The regional flag now extends the normal shader warmup to lateral and reverse views. A repeat with normal warmup and these additional views enabled recorded 3,579 intervals with 10.69 ms mean, 16.6 ms p95 and 658.1 ms worst. Intervals above 100 ms fell from 22 to four. Program status checks over 8 ms fell from 31 to four. The smoothed Living World cost was 0.044 ms p95, and JS heap moved from 583 MB to 587 MB with a 616 MB peak. These runs compare no warmup with the complete warmup path. They do not isolate the contribution of the new views or measure the additional startup cost. The WebGPU stall has a different profile and remains unresolved. These are desktop runs only.

## Multiplayer readiness

The diagnostic flag gateQA connects the existing game to a local Room host on 127.0.0.1:35184. Start both clients with `python tools/region-pair.py webgl` or `python tools/region-pair.py gpu` while the local Vite server is running. The harness uses two isolated Chrome contexts. No public account or production room participates. Movement intent advances a server-owned position at 30 Hz on the surveyed strip x ±1.8, z 21–29. Other locations have no authoritative movement model. The gate uses a versioned, single-process file checkpoint, a server-issued reconnect ticket, per-object revisions, rate limiting and a new authority epoch after the leader disconnects or the host restarts. The lab sends nearby gate occupants at 10 Hz and bell changes by revision. It permits four simultaneous clients and 32 retained seats per file.

Both clients walked up to the same bell and observed revisions 1 and 2. After the first client left, the second received epoch 2. A full process restart restored revision 2 at epoch 3. WebGL2 also confirmed a fresh strike at revision 3 after reconnect. The [WebGPU gate recording](../output/living-v3/pair-gpu.mp4) is silent and visibly stalls. The restart is verified by the state log in the test, without a debugging HUD on screen.

| Second client at 960 × 540 | Samples | Mean / p95 / worst interval (ms) | Living p95 (ms) | JS heap start / peak / end (MB) | Application traffic |
| --- | ---: | --- | ---: | --- | ---: |
| WebGPU | 47 | 694 / 3744 / 9928 | 4.00 | 1132 / 1132 / 870 | 30,119 bytes |
| WebGL2 | 629 | 31.6 / 62.5 / 2054 | 0.485 | 604 / 782 / 758 | 23,371 bytes |

These windows include reconnect and solo frames after the first client left. Traffic counts both directions of the diagnostic socket, excluding transport overhead. WebGPU had recording enabled and warmup disabled. Chrome reported dropped instances during popErrorScope. WebGL2 used warmup without recording after an earlier cold run timed out. Runs differed in setup and are unsuitable for ranking backends. Limited disk space and competing browser contexts were additional sources of uncertainty. No sustained memory or physical mobile certification.

Keep consequential shared rewards disabled. Server tests cover ownership, duplication and migration logic with controlled inputs. Player departure here advances the epoch on a dedicated host. There is no cross-machine authority transfer, shared economic transaction, persistent production identity, terrain-wide collision validation or general regional replication yet. Existing online rooms stay locked for these experimental changes.

TypeScript passed. The selected 19 game suites passed 144 tests. Six server suites passed 38 tests. Further work includes regional trusted navigation, persistent room-to-room authority, inventory integration, combat and patrol refinement, visual review of all field sites, normal-warmup profiling, physical phones and gamepads.

## Still comparisons

The [side-by-side sheet](../output/living-v3/comparison.jpg) places the earlier layout on the left. The following are stationary QA captures with the same camera placements on each side. Only these still tests position the walker at inspection points. The separate walking recordings use uninterrupted player controls.

| Viewpoint | Existing Warcamp | Region enabled |
| --- | --- | --- |
| Recovery frame | [Before](../output/living-v3/before-ridge.jpg) | [After](../output/living-v3/after-ridge.jpg) |
| Academy exercise | [Before](../output/living-v3/before-watch.jpg) | [After](../output/living-v3/after-watch.jpg) |
| Foxglove trail | [Before](../output/living-v3/before-woods.jpg) | [After](../output/living-v3/after-woods.jpg) |
| East Bridge bank | [Before](../output/living-v3/before-east.jpg) | [After](../output/living-v3/after-east.jpg) |
| Riverlands | [Before](../output/living-v3/before-river.jpg) | [After](../output/living-v3/after-river.jpg) |
