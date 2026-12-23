# Phase 8 · offline development log

## Baseline c300c4b

The displayed release was 0.6.0-alpha. Source inspection found ten registered maps, eleven mode definitions, faction and battlegroup selection, campaigns, portable data packages, training and the editor. Phase 7 is present in code including the default class-driven animal rigs, first-person styling, close actor batching, foliage LOD, vehicle coachwork and review gallery. The version alone understates these changes. Species follow classes, and AI still treats most buildings as blocked footprints.

There were eight vehicle types across ground, water and rotorcraft logic. AI already used boat routes, ladders, medical dragging, path version checks and stuck recovery. Movement included vaults and water slowdown. Medical stations and parked medical transports already offered proximity treatment. Doors, glass, fences and barrels had discrete states. Construction already used counted navigation blockers. Vehicle navigation still rebaked the full map after local changes.

Clean baseline on main passed TypeScript, 376 tests across 37 files, Vite build and 19 browser self-tests in Chrome WebGL 2. Browser checks here use isolated profiles and scripted input. Stepped frames and renderer counters are not visible FPS. No physical phone, human playtest or live publication.

## Infantry and pack

Bracket keys toggle third person and shoulder side. Backspace opens the field pack. On mobile choose Pack under More. The standard gamepad shortcut combines View and D-pad down, then directional navigation and A to select. The pack pauses simulation. Class slots are preserved. Select a preferred slot for the next spawn, drop or collect a team parcel, share within four metres, or signal a nearby squadmate. Parcels share crate rendering and expire after two minutes. The 24-parcel cap is per match.

Surface swimming uses the existing costly water paths and sprint stamina. Close rigs use alternate arm strokes. A chase camera tests scene collision and returns to eye view during focused actions. Checked a real browser render in a valley river. TypeScript and build passed, 378 tests and 20 WebGL 2 self-tests passed after fixing the pickup button payload and an existing binding conflict.

Open work includes mission inventory, broader loadout editing, dedicated melee, more sophisticated climbing transitions, controller testing on hardware and a fuller swimming pose. Camera collision currently uses a single ray.

## Casualty assistance

J starts a drag. E lifts the patient or transfers them to a parked friendly Haven, J releases. A loaded casualty occupies a passenger seat and receives the existing parked care. AI can hand off a casualty when its drag crosses a medical vehicle. It does not yet dispatch dedicated transport. The carry pose uses the existing rig and may clip accessories. Crew selection excludes active rescuers and allows the player's squad to fill explicit requests while the player is awaiting deployment. Out-of-bounds logistics orders are refused. TypeScript, build, 379 tests and 21 WebGL 2 browser checks passed. The 12-a-side mobile carry review drew 146 calls and 355,009 triangles.

## Local navigation

Collider edits enqueue cells through the existing spatial hash. Up to 64 cells per simulation tick are recomputed with the same margins as the full vehicle bake. Construction still applies counted infantry blockers immediately. Vehicles and soldiers check active paths after revisions. F3 shows refreshed cells, invalidation count and stuck labels. A regression compares a local edit and removal with a fresh bake. Passed 380 tests, type check, build and 22 browser checks. The pack review exposed one stale frame of touch controls, so pause now clears them immediately. Building interiors remain coarse, without a continuous multilevel mesh.

## 5–6 · Section damage

Custom Battle can disable structural damage. Rear bays of small houses, selected walls, barriers and crates use four stages and shared instanced fragments. Broken doors stay open. Vehicle clearance refreshes locally. Coarse infantry footprints of houses remain, so a new breach is not yet an AI entrance. Roofs, window and shutter damage, bridge loss, trees, hazards and new furniture are outstanding.

381 tests, typecheck and build passed. The cleanup test now counts absent destroyed sections and verifies the fresh match actually restores all sections and the collider total. 23/23 WebGL 2 browser checks. Stepped rubble view at low quality, 806×336, 99 calls and 208260 triangles.

## 7 · Fleet interactions

H sounds the horn and I controls lenses on ground vehicles. Touch uses More. Cab panels swing on entry and exit on trucks and medical carriers. Supply pallets reflect the existing logistics stock in thirds. Optional ground fuel defaults off, refills at HQ, and leaves a slow return speed. Existing convoy rules remain. No independent cargo physics, separate cabin interiors or extra wreck lifetime yet.

382 tests, typecheck and build passed. Inspected the boarded Mule at 806×336 in Chrome. Moved duplicate touch seat actions into More and removed the inactive Fire button from transports after spotting overlap.

## 8a · Pipit

Custom Battle → HQ transport substitutes variants in existing Lynx bays, preserving map limits and team ownership. Pipit has two exposed riders and a sidecar. W/S and A/D drive, Space brakes, C switches camera. Typecheck, 383 tests, build and stepped WebGL 2 boarding with AI passenger passed. Moved first-drive hints away from the touch seat list. Rider pose uses the crouch animation, without bespoke hand placement. Variants reuse engine sounds and default AI transport behavior.

## 8b · Otter

Automatic flotation on the six-seat Otter Ferry uses ground clearance to distinguish decks from the channel. Same driving controls on land and water, Afloat HUD status, nearby shore exit. 385 tests, typecheck and build passed including river, deck, land and passenger checks. Inspected a stepped 806×336 WebGL 2 river render, 89 calls and 185488 triangles. AI retains its land route preference.

## 8c · Bison

Park near an empty friendly ground vehicle and press R or More → Tow / Release. Stationary towing repairs the follower. Distance, crew, equipment and vehicle loss checks release it. Typecheck, 387 tests and build passed. Inspected a stepped WebGL 2 view of the attached truck at 62% health. Uses a simplified slack link without a cable mesh or autonomous recovery dispatch.

## 8d · Swift

Biplane uses the shared flight path with assisted departure, forward glide and low speed descent. Space climbs and Ctrl descends, with UP/DOWN on touch. Tests include takeoff and landing. 389 tests, typecheck and build passed. Inspected a stepped WebGL 2 view at 30 m and corrected air hints and ground effects. Simplified hull clearance excludes wingtips.

## 8e · Ironwood Express

Green Valley supports one short supply spur per side. W/S runs the express, the first arrival awards five tickets in respawning battles and AI drivers unload at the end. Fixed track following ignores cross traffic. No imported rail paths yet. The first render exposed a truck in the route. Moved the station forward and verified the clear route ahead. 391 tests, typecheck, build and WebGL 2 boarding passed. Passenger check now verifies the actual rider while allowing additional AI to board.

## 8f · Cloudberry

Eight-seat airship shares the aerial transport AI with reduced climb and turn rates. 393 tests, typecheck and build passed. Verified lift, hover and disembarkation in simulation and inspected a stepped airborne WebGL 2 render with a passenger. Balloon and cockpit use a simplified collision envelope. Variant-specific audio, complete drills and detailed seating are outstanding.

## 9 · Routes and supply

On failed A* searches that encountered a dynamic closure, agents receive a reachable prefix and retry when navigation changes. F3 shows REROUTE. A general change also affected static footprints on Iron District and scaled maps, so the original local steering fallback remains for those. Support AI shares spare bandages on the existing one-second aura tick. Typecheck, 394 tests, build and stepped Chrome WebGL 2 play render passed. Path tests include a full closure and reopening. No new vertical graph or autonomous recovery jobs.

## 10 · Morale and operations

Optional Custom Battle morale influences the existing cautious, steady, bold and lone profiles. Squad losses, nearby allies, tickets, revives and captures affect morale. Operations use recurring names and traits by squad slot when enabled in Settings. Field Pack lists biographies, teamwork bonds and recent mission counts. Separate versioned local storage tolerates missing or corrupt entries. Species and kit still follow class, with no persisted cosmetics or dialogue tree. 395 tests, typecheck and build passed. Inspected a WebGL 2 touch pack with three companions.

## 11 · Castle kit

Independent ladder-accessible bastions, destructible merlon walls, timber bridge decks and gatehouses use the existing frames, heraldry, shared geometry, room interiors, collision and counted navigation cells. A breach removes the gate collider and navigation cells. A new battle restores both. 396 tests, typecheck and build passed. A test grove obscured the gate so the review scene now uses an explicit clearing. Inspected at 806×336, 139 calls and 304024 triangles. Bridges remain down, and there are no underground passages, round towers or dedicated tower LOD yet.

## 12 · Castle Siege

Sequential banner captures lift gates even when structural damage is off. Commanders retask on capture, explicit orders remain in effect. The HUD shows the current sector and progress. Typecheck, 398 tests and build passed, including the existing five-minute AI mode check. Inspected the scripted capture and gate opening in WebGL 2. The rules also work on standard battlefields as sequential capture without gates.

## 13 · Fortresses

Oakheart Keep, Frostwatch Citadel and Sunstone Fortress each have four sectors, three gates, team HQs, different approaches and terrain, and a library scenario. Selecting Siege from an ordinary battlefield suggests Oakheart. Select a fortress for its layout. 429 tests, typecheck and build passed after adding scenarios for every new map. The seeded automated 6 per side Oakheart match with a three-minute clock finished, gained territory and cleared a gate without player input. All three WebGL 2 touch approaches inspected. The layouts use matching kits and the same objective sequence.

## 14 · Editor and service points

Castle palette with six props, court site, gate and wall starting damage, placement footprints and Siege mode. Imported state is normalized. Medical posts and gold-striped supply chests serve either team within 5 m on the existing aura tick, capped at 32 posts. 430 tests, typecheck and build passed. Found placement warnings and dense labels in the first browser preview. Adjusted corners, bridge joins and zoom label density, then verified Oakheart shows Ready to play. Rail authoring, AI profile editing, interactive interiors and hazard tools remain open.

## 15 · Training

Added Field Pack, river, gateway and all six ride drills, with touch hints. Restore eye origin before updating third-person interactions. Typecheck, 430 tests and build passed. WebGL 2 touch 25/25, including starting all vehicle drills, swimming and opening a gate. Removed the Quick Play banner from training and rechecked the render. Browser exercises enter the drills, not every completion step.

## 16 · Sound and environment

Engine presets, horn, whistle, kit and gate cues use the existing procedural audio. Six decorative birds use batched meshes, update at most 24 times per second and have no gameplay entities. Optional localized fires use the smoke pool and map warnings, take no health, block AI routes temporarily and expire sooner in rain. Typecheck, 431 tests and build passed. After inspecting a low-detail render, replaced the oversized white puffs with small ember and smoke particles. Audio routing was checked in code only. No flooding, civilian simulation or tree felling.

## 17 · Bridges, repeatability and performance

The middle span of a road bridge can now lose both rails and its deck. A map warning and a counted route closure remain until match reset. The regression suite checks an alternate crossing. Restoring colliders in arbitrary order caused a seeded replay to diverge after a previous match. Sorting the contact bins at match start resolved that divergence. Typecheck, 432 tests, production build and 25/25 browser checks on each of WebGPU and WebGL 2 passed.

Run `npx vitest run --config tools/vitest.balance.config.ts tools/sandbox.sim.ts` for [simulation samples](phase8-simulation.json). Six scenarios at 6, 12, 20, 32 and 50 per side. Fixed 50 ms simulation steps, 120 warmup and 600 recorded steps per run, no renderer. Highest mean was combined 50 per side at 0.637 ms per tick (p95 2.199 ms, AI 0.593, vehicle update 0.027, localized navigation flush 0.0007 mean). Vehicle cost excludes other physics. Heap deltas include garbage collection.

[Chrome WebGPU samples](phase8-render.json) used review.html?scene=play&map=oakheart&castle&siege&fires&stress&touch&quality=low&hud&timing&gpu&nowarm&size=6 with the same five sizes, headless at 824 × 420. Across 120 callbacks each the reported mean CPU frame cost ranged from 2.31 to 2.58 ms and GPU samples averaged 0.44 to 0.88 ms (61–64 samples per run). End snapshots ranged from 165 to 193 calls and 339497 to 349036 triangles. The page heap estimates (104–200 MiB across navigations) are not isolated allocations or evidence of leak-free cleanup. No visible FPS, thermal or real mobile claims. 32 and 50 per side remain experimental.

## Contact and reactions

Use the standard Use action when Paw tag appears, including TAG on touch. A timed reach and a surprised reaction accompany a 0.65-second slow, with no health loss. AI uses the same check. Existing interactions take precedence. The binding is remappable and there is no forced camera motion. Typecheck, 433 tests, build and WebGL 2 touch render passed.

## Castle approach trees

Up to 48 pines per map on court sites can fall. A single shared foliage batch and a short list of moving trunks keep idle trees out of the update loop. The fallen log is decorative. Other forest trees stay static. Typecheck, 434 tests including collision and rematch, build and a WebGL 2 render of Oakheart passed.

## 18 · Alpha regression

Marked local preview 0.8.0-alpha. Checked both mode and vehicle grids at 640 × 300. Selecting Castle Siege picks Oakheart on a map without a gatehouse. Changing back to a normal map exits Siege. Selecting a different castle keeps compatible rides. Green Valley rail switches back to the standard ride when leaving the map. Typecheck, build, 434 tests, WebGL 2 touch and WebGPU desktop (27/27 each) passed.

## Tower rooms and traversal

Castle bastions add a chart that opens the tactical map, a three-use cabinet and a switchable lantern. Use the standard interaction while facing them. These reset with the match. Lights change appearance without dynamic illumination. Bunks and shelf dressing are static. Vault assist keeps its initial direction, handles clear ledges up to 1.95 m and shows prompts. Ladder release briefly suppresses reattachment. Render checked in Oakheart. Typecheck, 435 tests, production build, WebGPU 28/28 and touch WebGL 2 28/28 passed including simulated key input at the lantern and ladder.

## Drawbridges and final local checks

Matching gatehouses lower a planked drawbridge when captured or broken. In the editor, put the bridge centre 5 m forward of the gate in the same orientation (local negative Z). Unpaired decks remain down. The simulation swaps collision immediately and the visual motion lasts 0.75 seconds. Standing on the bridge during this transition does not move the character with it. Checked breach, capture, collider counts and restart on all three maps. Inspected the lowering deck at Oakheart. The measurements above were refreshed after this change.

| Per team | Combined simulation mean / p95 (ms) | WebGPU CPU mean (ms) | GPU mean (ms) | Calls | Triangles |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 6 | 0.1058 / 0.304 | 2.419 | 0.534 | 165 | 339497 |
| 12 | 0.1633 / 0.309 | 2.391 | 0.840 | 167 | 341029 |
| 20 | 0.3299 / 1.47 | 2.307 | 0.444 | 167 | 341029 |
| 32 | 0.422 / 1.457 | 2.561 | 0.884 | 177 | 344733 |
| 50 | 0.6373 / 2.199 | 2.581 | 0.487 | 193 | 349036 |

TypeScript, 438 tests in 38 files, Vite production build, 30 fixed-step profiles, Chrome WebGPU and forced WebGL 2 touch (28 checks each) passed. The dev review page requests an absent favicon. Automated local browser runs do not establish human playability or sustained frame pacing. No publication.

## What remains in the alpha

- Broad indoor routing, new AI multi-floor connections and deliberate autonomous rescue, recovery and ferry dispatch. AI uses existing ladder logic and local avoidance. The timed AI test checks a match conclusion and sector progress, not consistent attacker wins.
- Wider roof, shutter, sign and multi-storey collapse coverage, persistent wrecks, flooding, full interior visibility management and larger castle kit including tunnels. Guard rooms have interactive fixtures, ordinary houses retain their existing furniture.
- Full saved inventory presets, mission-item workflows, advanced animated seating and cargo manipulation, more ambient species and companion cosmetics and conversation. Several controls share existing vehicle and interaction bindings.
- Additional editor tools for rails, aviation, companions, hazards and navigation. Full compatibility and accessibility review with physical touch devices and controllers, human balance and audio sessions, sustained memory checks and per-workload GPU measurements remain open.
