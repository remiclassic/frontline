# Frontline · Phase 8B offline

Started from 9a95f9a on codex/phase8-offline. Start with `npm run dev` and open /play.html. Run `npm run check`, then /play.html?selftest and /play.html?selftest&webgl&touch. Use disposable browser profiles. No publishing, editor changes or services.

## Audit

Reviewed PHASE8, KNOWN_LIMITATIONS, PERFORMANCE, MANUAL_CHECKLIST and README. Some of the older documents describe 0.6. The current registry has 12 modes, 13 maps, 8 classes, 6 factions, 8 vehicle types and 6 replacement transports. The existing 443 automated and 29 browser checks on 9a95f9a supersede the counts in the brief. The main loop wires infantry and vehicle cameras, tactical command, build and supply, progression, operations and training. Existing local companions, layered-looking towers and rescue mechanics are partial. A ladder controller does not constitute indoor routing. Existing destruction is selective. The [baseline](phase8b/baseline.png) shows Oakheart in Chrome WebGL 2 with touch emulation, 806 × 336, low, 134 calls and 350252 triangles. No physical phone or human play session.

## Prioritized backlog

Ratings are engineering estimates from code and scripted observations. Frequency is exposure, not measured incidence. H, M and L mean high, medium and low.

|Order and issue|Impact|Frustration|Severity|Frequency|Runtime risk|Complexity|
|---|---|---|---|---|---|---|
|1. Gait uses intended velocity against walls, shoulder camera has one ray|H|H|M|H|L|M|
|2. First parcel masks other supply types, conflicting nearby actions|H|H|M|M|L|L|
|3. Distant rescue claims cleared as if active treatment, aid posts ignore downed patients|H|H|H|M|L|M|
|4. Solid footprints hide indoor routes and roof access|H|H|H|H|M|H|
|5. Recovery has no autonomous dispatch, HUD covers vehicle|H|H|M|M|M|H|
|6. Closure, gate and collapse state agreement|H|H|H|M|M|H|
|7. Castle pacing, visual landmarks and squad feedback|H|M|M|H|M|M|
|8. Companions, training, accessibility and repeated match profiling|M|M|M|H|M|M|

See [iteration log](GAMEPLAY_IMPROVEMENT_LOG.md) for changes and evidence. Historical performance estimates remain in PERFORMANCE.md.

## Playable checkpoint · 0.8.1-alpha

This is an incremental offline build. Open [the local game](http://localhost:5173/play.html) with the Vite server running. If starting from a fresh checkout, install the locked dependencies with `npm ci` and run `npm run dev`. Use the port Vite prints. No external account is needed to play. For a focused tour use Training → Haven evacuation, Tower lookout, Opening the gate, Bison recovery and Outposts and supplies. Then start a Custom Battle on one of the three Siege maps. Try the third-person camera and distance adjustment, or watch an assigned medic navigate the stairs.

|Local checkpoint|What to inspect|
|---|---|
|99a7bde|Registry audit and [baseline](phase8b/baseline.png)|
|d63d17a|Gait, camera, step response and multi-item pickups. [Shoulder view](phase8b/shoulder.png)|
|b305629|Rescue ownership, treatment and station care. [Care](phase8b/care.png)|
|d220a38|Doors, breach routing and playable tower galleries. [Interior](phase8b/gallery.png) and [stairs](phase8b/stairs.png)|
|f5ce5e6|AI recovery and handling. [Bison](phase8b/recovery.png)|
|9cce7bc|Wrecks, winches, companion totals, contextual body language and profiling. [Bridge](phase8b/bridge.png)|
|70eb9fc|Medic ladder routes, exterior clearance and training. [Haven](phase8b/haven.png) and [lookout](phase8b/lookout.png)|
|c250c1b|Driver unloading, cargo integrity, full-roster comparison and emulated touch controls|

### Verification and handoff

The production check passed 461 automated cases in 40 files. Scripted Chrome self-tests passed 35/35 on WebGPU and 35/35 on WebGL 2 with the touch layout. Separate Chrome touch emulation exercised context actions in two drills at three phone dimensions. Human input, physical controllers, actual mobile thermal behavior and visible frame pacing remain unverified.

Read the [iteration log](GAMEPLAY_IMPROVEMENT_LOG.md), [AI](AI_BEHAVIOR.md), [structures](DESTRUCTION_SYSTEM.md), [vehicles](VEHICLE_VALIDATION.md), [castle trials](CASTLE_SIEGE_VALIDATION.md) and [performance](PERFORMANCE.md) reports. See [known gaps](KNOWN_LIMITATIONS.md) and the [manual checklist](MANUAL_CHECKLIST.md) before treating this as a broader release. No remote publication, networking or editor changes.
