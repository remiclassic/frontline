# Phase 9B · Offline completion playtest

Baseline 59454b9, clean local branch codex/phase8-offline. Reviewed Phase 7 art direction, the Phase 8, 8B and 9 reports, system notes, earlier Phase 9 brief and gameplay source. The seven Phase 9 commits are present. Reproduced 479 tests, build and 38 scripted checks per renderer in separate headless Chrome contexts. See the [scope audit](OFFLINE_COMPLETION_MATRIX.md). No remote publication.

## Autonomous rotation

Run `npx vitest run --config tools/vitest.balance.config.ts tools/offline.sim.ts`. A fresh world and seeded simulation use an AI in the human slot and automatic commanders. All trials are 6v6 for five minutes except 12v12 eight-minute sieges, unlimited Survival waves with a 1,200 second watchdog and two explicitly open Sandbox sessions. No scripted objective ownership or instant verdicts.

[Original run](phase9b/baseline.json) finished 31/32 scored rounds. Survival 124 had one remaining driver in a stationary vehicle near the objective for over 15 simulated minutes. The baseline group field was the requested group and could fall back if the faction differed. [Follow-up](phase9b/matches.json) pairs compatible factions, records effective groups, preserves the failing fallback seed and adds a signature-group trial. No overall before/after balance inference.

When a wave has nobody on foot, a stopped ground crew disembarks after 25 seconds or immediately for the last survivor after the boarding wait. Excludes airborne, rail, floating and towing rigs. No timer win or artificial removal. All 33 scored trials finished, averaging 293 simulated seconds. Two Sandbox trials stayed open by design. All thirteen battlegroups represented. Survival 124 finished at 85 seconds. The browser and focused tests also verify the final driver rejoins the objective.

Across 35 sessions the sampled counters show 346 completed reservations, 51 failures, 99 reassignments, 346 revives, 17,105 logistics points and 144 builds. One-second sampling gave 13,103 occupied vehicle-seconds and 37,830 objective occupant-seconds. The stuck flag was set in 5,860 soldier samples. This flag persists between path checks and is not a precise duration. There were 50 navigation recoveries. Heap deltas include GC. These are simulation results, not frame rates or human enjoyment scores.

## 0.9.5-alpha · Woodland Realms — Offline Completion

Local development build on codex/phase8-offline. The release gates remain open. All gameplay verification below was scripted. No human ratings or physical phone tests were performed.

### Local checkpoints and changes

- 5894f67 · Modes and AI now release stranded Survival crews. Added the offline rotation and initial audit.
- 29672cb · Directional travel, vault and landing poses, seated riders, ears and cape motion. Compare [earlier](phase9b/stride-before.png) and [revised](phase9b/stride-after.png) staged renders and the [roster](phase9b/roster.png).
- 4564097 · Protected scenery respects destruction settings. Stacked crates have separate collision and damage, fragments distinguish materials and the map labels deck state. Commander dispatch avoids duplicate trips and prioritizes depleted stock. Towing and active reservations prevent idle return. Dropped a coarse short-wall change after it broke nearby routes.
- 9bad26d · Bounded deployment search around parked vehicles, campaign archiving and settlement guards, auto-resolution audio, spending feedback and landscape controls. See [spawn issue](phase9b/spawn-before.png), [retest](phase9b/frostwatch.png), [campaign](phase9b/kingdom.png) and [compact confirmation](phase9b/compact.png).
- 54903fa · NavGrid skips route invalidation on clearance-only changes. PhotoMode gained speed selection, touch rotation and static collision checks. Input preserves keyboard camera movement after slider focus. Highlights pauses on seek and distinguishes the local vehicle and friendly tickets.
- 5de395a · AI waiting at a closure or queued doorway no longer triggers running and recovery corrections. Added a Frostwatch regression check.

### Verification

- `npm run check` passed TypeScript, 495 tests across 46 files and the production build. Chrome self-tests passed 39/39 WebGPU and 39/39 forced WebGL 2 with touch emulation. These suites step frames.
- `node tools/campaign-smoke.mjs` with Vite on 5173, Chrome and playwright-core exercised archive, five deployed campaign victories and two reloads. Ticket and capture changes accelerated outcomes. A separate stale-turn check preserved career and stats. A 640 × 320 touch run confirmed the cost and advanced one turn. See [campaign notes](CAMPAIGN_SYSTEM.md).
- In an isolated production preview a damaged test profile retained 47 XP, a playlist launched, network access was disabled after load and external requests counted zero. Adjusted zoom and moved the camera with the match clock frozen, exported [this 733 × 373 PNG](phase9b/photo.png) and resumed. This checks loaded offline play. Cold startup still needs local files served. [Map replay](phase9b/highlights.png) held sample 1 after seeking at 2×. Its rolling 180 samples do not reconstruct a match.
- [Castle results](CASTLE_SIEGE_VALIDATION.md) include 54 timed trials. Frostwatch 93 with both sides automated fell from 25 to one recovery. [Performance](PERFORMANCE.md) details 60 simulation workloads before and after, plus visible Chrome pacing. The 50v50 combined update p95 fell from 11.055 to 1.566 ms. The visible sample reached 238.5–240 FPS in four-second Oakheart starting views on this computer only.

### Unfinished work

The [matrix](OFFLINE_COMPLETION_MATRIX.md) groups related requirements. It does not establish per-item acceptance. Additional work includes alternate routes during long closures, transport and medical task reliability, every interior and seated pose, loadout and companion depth, full input accessibility, device testing, save fault coverage, spatial sound review and long-session stability. See [known limitations](KNOWN_LIMITATIONS.md), [next tasks](NEXT_ITERATION.md) and [manual checklist](MANUAL_CHECKLIST.md). No beta designation, push or deployment.
