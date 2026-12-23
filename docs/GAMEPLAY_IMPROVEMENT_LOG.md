# Gameplay improvement log

## 0 · Audit

Fast-forwarded the offline branch to include the published paint repair. No unrelated changes. Reviewed the supplied docs, inspected current registries and simulated Oakheart in the game renderer. Baseline and priority estimates in PHASE8B.md.

## 1 · Movement, camera and supplies

PlayerController measures resolved displacement for footfalls and gait, brakes more quickly and damps small steps. Settings and UI expose a 2–5 m shoulder distance. Five collision probes and a terrain test retract the camera immediately and ease it out. Reduced motion disables smoothing and step offsets. Match checks distance, height and obstruction for parcel pickup and sharing. The pack offers each nearby supply type independently. New phase8b regression covers mixed drops, obstructions and conservation. Typecheck, 444 tests, Vite and [Chrome touch at Oakheart](phase8b/shoulder.png) passed. Step and shoulder feel still require a person.

## 2 · Care and assignments

Match, Soldier, AI, Assignments, PlayerController, UI and DebugOverlay now distinguish travel, treatment, transfer and cancellation. Nearby care has a single progress clock even with multiple vehicles. Interrupted hands-on care expires. Unattended recovery awards no self-revive points. Added deterministic medic replacement and critical station tests plus a browser check. Typecheck, 34 focused tests and build passed. [Aid station HUD](phase8b/care.png) shows actual progress on a simulated phone. Background camera can still intersect large props on incapacitation.

## 3 · Two-level buildings

Added Indoor.ts, registered doors and breaches, fitted the three castles with a timber gallery, and connected AI follow and rescue with doorway and stair waypoints. DebugOverlay labels the local levels. Typecheck, 38 focused tests and production build passed. Tests start a medic outside a closed door, recover an upstairs patient and follow the player back outside on each castle. [Stair view](phase8b/stairs.png) and [lower room](phase8b/gallery.png) captured with WebGL 2 touch emulation. Included a browser ascent check for the full run.

## 4 · Recovery and handling

Recovery originally had no driver task. Integrated requests and timed claims with normal vehicle routes and service. Reduced duplicate terrain samples and separated braking from reverse. TypeScript and 40 focused tests passed with a build, then 10 Phase 8B tests passed including the additional field return. Chrome WebGL 2 [recovery](phase8b/recovery.png) recorded 134 calls and 314,473 triangles. The preceding WebGPU self-test passed 31/31. Remaining risks include blocked returns and scarce crew. Next address wreck collision and lifecycle.

## 5 · Wrecks, gate cycles and 0.8.1-alpha

Ground wrecks now occupy local collision and routing until respawn. Endpoint breaches invalidate indoor routes. Castle winches preserve damage and reopen crowded routes. Added a folding gate animation and spatial clack, plus morale posture and persistent companion totals. Chose an incremental version given partial Phase 8B coverage.

Full check passed 457 tests and production build. Chrome WebGPU and forced WebGL 2 touch each passed 32/32 scripted browser checks. The [gate](phase8b/bridge.png) mid-animation notice prompted a wording change. See [castle trials](CASTLE_SIEGE_VALIDATION.md), [destruction](DESTRUCTION_SYSTEM.md) and [measurements](PERFORMANCE.md). Six pre-winch rounds and 45 simulation profiles completed, with five headless WebGPU timing series. Next address roof access and verify the training path.

## 6 · Roof rescue, real training inputs and clearance

A lookout held position after climbing, preventing treatment. The first browser test then found an obstructed tower approach. Moved ladders to the facade, cleared crates, shifted the keep annex and checked every bastion approach. Added explicit roof targets, controlled descent and treatment reach checks. Training now teaches [ascent and descent](phase8b/lookout.png), [Haven evacuation](phase8b/haven.png) and manual bridge operation. Touch text reflects the current action. Both screenshots were captured in Chrome at 806×336. The Haven view was angled down after the patient fell outside the initial frame.

Full check passed 460 tests in 40 files and Vite. Both browser backends passed 34/34 after the clearance fix. Eighteen seeded simulation rounds completed. See CASTLE_SIEGE_VALIDATION.md for the idle-side bias. Open questions include long-session traversal queues, player comfort, mobile performance and paired full-roster balance.

## 7 · Cargo integrity and full-roster simulations

The supply selector ignored trucks with only one remaining resource. The driver and AI now unload the selected truck. A parked driver can deliver without leaving the cab. The test issued B in a real browser, with separate simulation checks for movement, passenger role, excess cargo, a second truck and conservation. A convoy reset bug was also corrected.

Full check passed 461 tests across 40 files and the production build. Both Chrome WebGPU and WebGL 2 passed 35/35 scripted checks. Separate touch emulation tapped Drag, Carry, Release and Open on real review scenes at 640×320, 806×336 and 932×430. Repeated 640×320 after resolving a favicon 404. No physical device. The expanded Castle Siege comparison ran 42 rounds before the cargo fix, including 24 fully staffed by bots. See the castle report. Next priorities include long-duration navigation and broader controller testing.

## Phase 9 · 1 · Movement and observation

Verified 461 baseline tests and Vite. Added optional shared infantry pace, a 2×, 4× and 6× field optic with touch Zoom, explicit dispatch of nearby drivers, and vehicle entry clearance. Tactical preserves prior movement. The field optic incorrectly displayed repair text before this change. TypeScript, 19 focused tests, build and Chrome WebGL 2 touch 36/36 passed. The first scripted zoom check ran before the slow HUD refresh. Confirmed all three values in live Chrome and waited for the HUD cadence in the test. No secondary view rendering. Next address command and deployment.

## Phase 9 · 2 · Dispatch and waves

Commanders share a per-team favour budget between delayed couriers and accelerated reinforcement requests. Existing healthy completed towers connected to outposts speed income. The planner can aid low-stock sites. Eligibility is rechecked on delivery with refunds on cancellation. Optional waves use a shared clock. Blocked outposts explain shortages. TypeScript, 25 command, construction and phase tests and build passed. An initial scripted click missed the pointerdown handler. Added keyboard activation and checked Enter in Chrome command view. Favour fell to 30.5 and the waiting soldier had 1.95 s left. Full browser rerun follows.

## Phase 9 · 3 · Offline modes
Skirmish uses one clearing and a five-minute limit. Hidden Supplies uses seeded searches with faster Scout discovery. Crownfall breaks sequential beacons and releases their collision. Checked 472 tests, build and 38 Chrome WebGL 2 scripted checks including team support. See phase9/crown.png for the mobile HUD. Full match balance remains unverified.

## Phase 9 · 4 · Grand Campaign
Nine connected regional battlefields with paired rivals, force selection, local slots, auto resolution and turn recovery. Corrected a naming mismatch between the campaign board and woodland deployment. Added rollback for interrupted imports. 475 automated tests passed with build. Chrome emulated taps, reload and deployment passed.

## Phase 9 · 5 · Photography and playlists
Pause freezes weather scheduling and drill updates. Photo Mode frames the player, previews time and exposure, and exports the render canvas. Six playlist options advance at the results screen. Verified 476 tests and build, touch pause, screenshot downloads, resume and castle playlist deployment. Initial touch Escape gap corrected and default camera tilted down to fit feet. Compare phase9/photo.png and phase9/webgpu.png.

## Phase 9 · 6 · Debrief and performance
Added map playback bounded to 180 samples, campaign companion lines, procedural kingdom cue, service reputation and achievements. Fixed clipped replay controls at 824×420. Chrome scripted win, pause and seek, turn advancement and service record showed three reputation points. Web Audio context running, no listening assessment. 478 tests, production build and 38/38 browser checks per renderer passed. Recorded 60 simulation and five WebGPU workloads. See PHASE9.md for remaining work.

## Phase 9 · 7 · Field guide and offline recovery
Training and the shared manual now support search and a portrait drill. Profile loading skips incomplete rows and restores valid progress. TypeScript, 479 tests and production build passed. Both renderer suites passed 38 checks after the guide change. Follow-up storage guard checks used fresh isolated Chrome contexts. Quick Play started with storage blocked. The production build restored 47 XP from malformed data and resumed from Photo Mode disconnected with zero external requests.
