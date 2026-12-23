# Offline AI behavior

The Match owns Assignments. Each job has one owner, one target, a squad, priority, destination, phase, progress and expiry. Eligibility is decided by the requesting behavior. A stale approach releases the target and places that specific pairing on cooldown. F3 reports counts. This is a shared reservation service, not a replacement for all commander orders.

Medics keep travel separate from hands-on treatment. Player patients get a distance preference. A working parked medical vehicle or nearby post can treat without an available medic. Low-stock medics can carry to a nearby compatible vehicle. Downed crew remain outside the driver role. Recovery releases the seat for an AI patient. Dedicated long-range ambulance dispatch remains open.

## Indoor routes

WorldBuilder registers compatible doorways and optional rear sections in DynamicWorld.indoor. A 16 m spatial index resolves a world position to a room. Ground and upper levels use authored threshold and stair stops in room coordinates, so rotated towers work. The outside approach uses the existing grid. A 650 ms renewable passage reservation meters entry, and a journey expires after 16 seconds. F3 shows local entrances, breaches and stairs. Rescue and follow use destination elevation, other ground destinations can route out. Roof ladders still run on the independent ladder controller. This is not a universal multilevel pathfinder. Crowds and off-axis furniture approaches need more stress testing.

## Recovery

Crewed Bisons check for nearby empty damaged transports once per second. Explicit requests get a distance bonus. The assignment tracks approach, return to the HQ service area and stationary repair. Travel failure releases the claim and temporarily avoids that pairing. A 65-second cap covers prolonged stalls. The player can retake the target. Dispatch uses existing crew and spawn rules. Cross-map pickup and alternate repair depots remain limitations.

## Tower rescue

Bastion ladders now identify the footprint of their own roof on all three castle maps. Assigned medics choose the outside landing for a high patient, yield to other climbers, suspend lookout behavior while treating and walk back to the ladder before descending. The final approach uses circle collision. A clear medical interaction checks elevation and occlusion. Assisted journeys time out. The existing cover and lookout systems still operate independently of the room graph. The three rooftop regressions check a rescue and descent at one tower per map and walk a collision probe along the last two metres at every marked ladder.

## Phase 9

Auto commanders can spend favour on low-stock courier runs or muster. A connected working lookout improves income. Delivery rechecks ownership and eligibility before applying supply. Crownfall redirects automatic squads to the next beacon after capture. Hidden Supplies tracks separate team discovery progress. AI search decisions are simplified. The strategic rival uses exposed borders and turn cadence, with no multi-turn economic planning. See [campaign rules](CAMPAIGN_SYSTEM.md).

## 9B · Survival
A stranded wave tracks time without active infantry. Ground crews return to foot and clear their destination cache. See [seeded trials](PHASE9B.md). Assignments still cover only a subset of tasks.

## 9B · Blocked paths and passages
A zero movement vector while queued in an interior passage or waiting on a partial path is deliberate. AI now suppresses running and resets the lateral recovery timer there. In the Frostwatch full 12v12 seed 93 team 0 run, repeated corrections clustered at x 126–138, z −14 to −5 while the nearest available path ended short. Recovery count dropped from 25 to 1. The seeded trial checks that the wait never accumulates stuck time. This does not guarantee a way out of a fully enclosed area.
