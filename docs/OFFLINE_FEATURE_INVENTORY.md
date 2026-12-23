# Offline feature inventory · Phase 9

## Audited 0.8.1-alpha, commit 9cfbd8f

Checked the active registries, gameplay loops, README, Phase 8 and 8B reports, architecture notes, performance records, art direction, known limitations and manual checklist. Counts refer to the shipped definitions, excluding player-authored content.

|Area|Implemented at baseline|Still partial|
|---|---|---|
|Battles|13 maps including three castles, 12 rule sets, 30 included example scenarios|Large battle validation and continuous rotation|
|Teams|6 factions, 13 battlegroups including Combined Arms and 6 signatures|Faction identity relies on visuals, roster and voice|
|Characters|8 classes and 8 woodland rigs. Fox, badger, rabbit, otter, stag, owl, squirrel and beaver|Limited species selection and social reactions|
|Vehicles|8 base chassis plus 6 optional replacements, seating, cargo, repairs, ground wrecks|Limited dispatch, clearance, towing and crew behaviors|
|AI|Command plans, squads, local obstacle updates, indoor waypoints, rescue and recovery reservations|Special-case ladder routing, limited replanning and queueing|
|World|Doors, glass, designated walls, ramparts, gates, decks, trees and props. Fire closures and dynamic collision|Selective staged damage, limited weather interaction|
|Persistence|Six branching campaigns plus two early operations, career, companion history, training, local exports|No territorial campaign at baseline|
|Rendering|Three.js WebGPU and WebGL 2, actor batching, scaled quality, touch HUD|Physical phones, controllers, prolonged thermal testing and human comfort checks outstanding|

Baseline automatically tested with npm run check. TypeScript and 461 tests across 40 files passed and the production build succeeded. The previous phase recorded 35 browser checks per backend, 45 fixed-step workloads and five headless GPU samples. See [historical measurements](PERFORMANCE.md). These records do not establish real-device frame rates.

[Phase 9 status](PHASE9.md) tracks additions and outstanding work separately.

## Phase 9 changes

The local alpha now has 15 modes, six playlist choices, a three-slot Grand Campaign using nine existing regions, campaign service recognition, a free photo camera and a bounded tactical replay. It adds no new species, maps or chassis. See [implementation and gaps](PHASE9.md), [campaign rules](CAMPAIGN_SYSTEM.md) and [timing samples](PERFORMANCE.md).
