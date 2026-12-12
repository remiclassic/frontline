# Phase 8 · offline development log

## Baseline c300c4b

The displayed release was 0.6.0-alpha. Source inspection found ten registered maps, eleven mode definitions, faction and battlegroup selection, campaigns, portable data packages, training and the editor. Phase 7 is present in code including the default class-driven animal rigs, first-person styling, close actor batching, foliage LOD, vehicle coachwork and review gallery. The version alone understates these changes. Species follow classes, and AI still treats most buildings as blocked footprints.

There were eight vehicle types across ground, water and rotorcraft logic. AI already used boat routes, ladders, medical dragging, path version checks and stuck recovery. Movement included vaults and water slowdown. Medical stations and parked medical transports already offered proximity treatment. Doors, glass, fences and barrels had discrete states. Construction already used counted navigation blockers. Vehicle navigation still rebaked the full map after local changes.

Clean baseline on main passed TypeScript, 376 tests across 37 files, Vite build and 19 browser self-tests in Chrome WebGL 2. Browser checks here use isolated profiles and scripted input. Stepped frames and renderer counters are not visible FPS. No physical phone, human playtest or live publication.

## Infantry and pack

Bracket keys toggle third person and shoulder side. Backspace opens the field pack. On mobile choose Pack under More. The standard gamepad shortcut combines View and D-pad down, then directional navigation and A to select. The pack pauses simulation. Class slots are preserved. Select a preferred slot for the next spawn, drop or collect a team parcel, share within four metres, or signal a nearby squadmate. Parcels share crate rendering and expire after two minutes. The 24-parcel cap is per match.

Surface swimming uses the existing costly water paths and sprint stamina. Close rigs use alternate arm strokes. A chase camera tests scene collision and returns to eye view during focused actions. Checked a real browser render in a valley river. TypeScript and build passed, 378 tests and 20 WebGL 2 self-tests passed after fixing the pickup button payload and an existing binding conflict.

Open work includes mission inventory, broader loadout editing, dedicated melee, more sophisticated climbing transitions, controller testing on hardware and a fuller swimming pose. Camera collision currently uses a single ray.
