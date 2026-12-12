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
