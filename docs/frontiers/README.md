# Wild Frontiers

[Watch the 33-second sortie](sortie.mp4) · [Warcamp](gpu-warcamp.jpg) · [Mission setup](gpu-mission.jpg) · [Tactical map](gpu-map.jpg) · [Expedition Lodge](gpu-craft.jpg)

![Stonemaw closes on the landing zone as the extraction helicopter hoists the cargo](gpu-hover.jpg)

## Your first run

Run `npm run dev` in the repository and open `/play.html`. Choose **Wild Frontiers** in the Warcamp. Resource Wars starts with two armies of 12, a 30-minute limit, Veteran difficulty and automatic creature populations. A five-minute Recruit game on Green Valley is a quick way to learn the loop. For a boss encounter from the outset, try Titan Hunt.

1. Follow a gold diamond. **M** shows your squad, caches, nests, large creatures, extraction sites and four contracts. The nearest useful cache gets a field marker. Orange diamonds mark nests.
2. Press **E** at a cache, wreck or fallen beast and stay close until the progress bar fills. The controller equivalent is **Y**. On touch, tap **Gather**. You can carry 20 kg on foot, or 40 kg as Support. When you board a vehicle, cargo moves into its hold up to capacity. Face a parked vehicle to board it, or turn away to use the nearby cache or pad.
3. Stop in a friendly green ring. A driver banks the vehicle load. Set aircraft down first. A rival in the ring stops delivery and wild creatures slow it. Stay until you see the value secured. If you die, either army can recover the pack. A destroyed or abandoned transport can also spill its cargo.
4. Head back out or call the final evacuation. After a personal delivery, press **E** on foot at the pad, clear of loose cargo. Tap **Evac** on touch. The call brings the deadline forward to 55 seconds and draws beasts toward both armies. If you keep exploring, the last window opens automatically with 90 seconds left, or 69 seconds in the five-minute game.
5. Hold any friendly ring for **15 seconds** to board. Contesting enemies and knockdowns pause boarding. Leaving the ring resets it. A successful departure closes the match immediately. If you miss the ride or die with no reinforcements left, everything still in transit is lost.

The results show your personal escape and your army's outcome separately. Both armies retain banked goods even in defeat. Resource Wars scores only delivered value. A tie is a draw. A personal delivery unlocks the completed contract XP, with another 25 XP for getting out. A titan heart is worth 1,000 before operation bonuses. Both armies can track the carrier and recover a dropped heart.

[Deployment](gpu-arrival.jpg) · [Harvest](gpu-harvest.jpg) · [Delivery](gpu-extraction.jpg) · [Final wave](gpu-titan.jpg) · [After action](gpu-results.jpg) · [Touch controls](touch-harvest.jpg) · [Touch evacuation](touch-titan.jpg)

## Choose a risk

The HQ depot stays open. Airship docks open at the start, supply convoys join in the second phase, and sky lifts open with the migration. All pads reopen during the final wave. Convoys need three seconds for a clear delivery, lifts need 2.5 and the other pads need four. The forts and the coastal expedition keep their mission docks open.

The operations share the same harvesting, delivery and evacuation rules. Bonuses change the score on delivery. Your warehouse receives the actual number of items recovered.

| Operation | What matters |
| --- | --- |
| Resource Wars | Bring home the highest total value. Optional contracts pay Hunter Mastery XP. |
| Titan Hunt | Stonemaw arrives early. Fragments and hearts pay triple. Watch for Worldbreaker. |
| Crystal Rush | Both frost crystals and fire amber pay triple. Disturbing a seam alerts nearby packs. |
| Ancient Relic Hunt | Search the ruins for relics and moon pearls worth triple. |
| Monster Infestation | Drain nests to deprive the hive of spawning sites. Chitin, resin and silk pay triple. |
| Lost Expedition | A randomized caravan camp concentrates supplies and herbs. These and ghost silk pay fivefold. |
| Kingdom Salvage | Recover wrecks, iron ore, silver ore and mechanical parts. The three materials pay fivefold. |
| Hold the Kingdom | Defend the airship dock against raids. Timber and iron repair eight keep points per unit. A surviving keep beats a fallen one. Both can fall. If both survive, banked value decides. |
| Siege of the Beasts | Gates and battlements deteriorate as phases advance. Relics and living bark pay triple. |
| Leviathan Expedition | The southern beaches have pearl caches and Tidebreaker patrols offshore. Hearts and pearls pay triple. |
| The Long Night | Sunset gives way to night packs and new relics. Hides and tusks pay triple after dark. |
| Royal Expedition | Collect crystal, a relic and a fragment or heart for a one-time 1,500-point tribute. Choose 30 or 60 minutes. |

## Bring it home

Open **Crafting**, **Warehouse** or **Bestiary** from the briefing. Two units of lost supplies make a Trail Sling, adding 4 kg to the next pack. The 30 recipes use 20 materials for field upgrades, guild gear, provisions, vehicle finishes and kingdom orders. Field kit bonuses apply only in Wild Frontiers. The [illustrated bestiary](gpu-bestiary.jpg) records sightings, regions and kills. Select a defeated species to display its trophy at camp.

Progress uses the existing local hunter save. Each handoff checkpoints both armies' cumulative deliveries. A run receipt prevents retries from crediting the same goods twice. **About & saves** handles backups. The rival stock is tracked separately from the player's warehouse.

Look for [a relief offer](relief.jpg) in the Grand Campaign when a settlement needs supplies. Personally deliver at least 150 value and board the final ride to clear that town's shortage and earn up to two local goods and one store. [A completed delivery](relief-report.jpg) pays once per turn. The regular solo hunt remains available.

## Field gallery

| Ground | Hive | Sky and sea |
| --- | --- | --- |
| [Thornback](beasts/thornback.jpg) | [Ironclaw](beasts/ironclaw.jpg) | [Stormwing](beasts/stormwing.jpg) |
| [Night Stalker](beasts/nightstalker.jpg) | [Broodmother](beasts/broodmother.jpg) | [Tidebreaker](beasts/tidebreaker.jpg) |
| [Stonemaw](beasts/stonemaw.jpg) | [Worldbreaker](beasts/worldbreaker.jpg) | |

The other four species are Razorbug, Burrower, Spitter and Frostfang. The gallery uses live game models with a scripted camera, hidden HUD and accelerated encounter phases.

## Validation and limits

The [WebGPU video](sortie.mp4) follows an automated keyboard route with a seeded layout, scripted camera turns and the live match clock. It is a silent capture of the actual game at 1366 × 768 on Medium. A short opening sample with 17 beasts averaged 0.22 ms for simulation, 0.76 ms for view and animation work, and 5.41 ms for render submission. These are CPU timings. The browser smoke also crafted a sling, verified a 24 kg pack on the next deployment and checked HUD cleanup.

WebGL 2 checks included all operation menus, staged trips through their phases and results, a campaign delivery and return, and a separate touch run at 844 × 390. The touch run uses Chrome emulation. Physical mobile devices and gamepads still need hands-on testing.

The CPU-only 60-minute Green Valley run used 12v12, Veteran, seed 337 and 60 Hz simulation. The human slot stayed undeployed. Both armies collected and delivered cargo for the full hour. The score finished at 30,075 to 29,470 over 985 deliveries, including 16,275 points delivered by vehicle. Peak counts were 42 beasts and 159 sites including loose loot. The simulation averaged 0.063 ms per tick with a 0.125 ms 95th percentile in that run. Rendering and browser storage were excluded. Another synthetic test with 100 stationary targets at a 500-creature cap measured 0.86 ms mean and 1.36 ms p95 for creature simulation alone.

### Experimental population sweep

Use **Automatic** for ordinary play. The explicit swarm limits and 50v50 remain experimental. This WebGL 2 sample used a laptop RTX 4070, ANGLE D3D11, Medium at 1440 × 810, 100 soldiers and a fixed nest camera with HUD hidden. Each row covers 180 frames after 60 warm-up frames. Actors die and respawn. Only nearby visible actors use the detailed models. Performance varied considerably across runs and with other work on the machine.

| Cap | Mean live actors | Simulation ms | Creature view ms | CPU render submission ms | p95 frame interval ms | Elapsed FPS |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 50 | 48.61 | 0.93 | 0.48 | 11.65 | 32.9 | 59.9 |
| 100 | 91.42 | 3.18 | 0.94 | 21.45 | 48.7 | 28.9 |
| 200 | 191.31 | 2.78 | 1.22 | 20.19 | 47.1 | 30.5 |
| 300 | 289.93 | 2.94 | 1.27 | 21.18 | 121.4 | 26.7 |
| 500 | 471.83 | 3.96 | 1.66 | 21.12 | 47.7 | 27.4 |

The table above records a busy-host run before the last vehicle and helicopter changes. A repeat on the final build measured much shorter frame intervals. The two runs had different host load and encounter timing, so the gap cannot be attributed to the code changes. In the last row about 55 nearby Razorbug and Ironclaw bodies were detailed at once. These short headless measurements give no guarantee of sustained frame rate in a live battle.

| Final cap | Mean live actors | Simulation ms | Creature view ms | CPU render submission ms | p95 frame interval ms | Elapsed FPS |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 50 | 48.78 | 0.57 | 0.24 | 4.06 | 7.1 | 171.4 |
| 100 | 99.76 | 0.41 | 0.24 | 4.07 | 7.1 | 174.8 |
| 200 | 199.73 | 0.42 | 0.27 | 4.24 | 7.5 | 168.9 |
| 300 | 299.62 | 0.42 | 0.28 | 4.24 | 7.1 | 169.2 |
| 500 | 499.77 | 0.46 | 0.41 | 4.17 | 7.3 | 167.1 |

### Reproduce locally

The production build and all 1,080 tests passed. Both sides delivered goods in all 12 additional operation simulations at 20 Hz. Nine separate balance runs at 60 Hz covered army sizes, player sides, difficulty and session length.

The browser checks use an isolated Chrome profile, a locally available `playwright-core` and FFmpeg for video. They start and close their own loopback Vite server. By default, evidence goes under `node_modules`. Add `--evidence` to refresh the gallery.

```powershell
npm run build
npm test -- --maxWorkers=5
node tools/frontier.mjs --gpu --walk --record
node tools/frontier.mjs --touch
node tools/frontier.mjs --tour
node tools/wild-captures.mjs
node tools/wild-captures.mjs --profile
npm test -- --config tools/vitest.balance.config.ts tools/wild.sim.ts --silent=false --reporter=verbose
npm test -- --config tools/vitest.balance.config.ts tools/frontier.sim.ts --silent=false --reporter=verbose
$env:FRONTIER_RUNS='operations'
$env:FRONTIER_DT='0.05'
npm test -- --config tools/vitest.balance.config.ts tools/frontier.sim.ts --silent=false --reporter=verbose
```
