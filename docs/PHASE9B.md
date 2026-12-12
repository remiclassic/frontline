# Phase 9B · Offline completion playtest

Baseline 59454b9, clean local branch codex/phase8-offline. Reviewed Phase 7 art direction, the Phase 8, 8B and 9 reports, system notes, earlier Phase 9 brief and gameplay source. The seven Phase 9 commits are present. Reproduced 479 tests, build and 38 scripted checks per renderer in separate headless Chrome contexts. See the [scope audit](OFFLINE_COMPLETION_MATRIX.md). No remote publication.

## Autonomous rotation

Run `npx vitest run --config tools/vitest.balance.config.ts tools/offline.sim.ts`. A fresh world and seeded simulation use an AI in the human slot and automatic commanders. All trials are 6v6 for five minutes except 12v12 eight-minute sieges, unlimited Survival waves with a 1,200 second watchdog and two explicitly open Sandbox sessions. No scripted objective ownership or instant verdicts.

[Original run](phase9b/baseline.json) finished 31/32 scored rounds. Survival 124 had one remaining driver in a stationary vehicle near the objective for over 15 simulated minutes. The baseline group field was the requested group and could fall back if the faction differed. [Follow-up](phase9b/matches.json) pairs compatible factions, records effective groups, preserves the failing fallback seed and adds a signature-group trial. No overall before/after balance inference.

When a wave has nobody on foot, a stopped ground crew disembarks after 25 seconds or immediately for the last survivor after the boarding wait. Excludes airborne, rail, floating and towing rigs. No timer win or artificial removal. All 33 scored trials finished, averaging 298 simulated seconds. Two Sandbox trials stayed open by design. All thirteen battlegroups represented. Survival 124 finished at 85 seconds. The browser and focused tests also verify the final driver rejoins the objective.

Across 35 sessions the sampled counters show 349 completed reservations, 49 failures, 104 reassignments, 349 revives, 17,545 logistics points and 146 builds. One-second sampling gave 13,298 occupied vehicle-seconds and 39,999 objective occupant-seconds. The stuck flag was set in 6,047 soldier samples. This flag persists between path checks and is not a precise duration. There were 61 navigation recoveries. Heap deltas include GC. These are simulation results, not frame rates or human enjoyment scores.
