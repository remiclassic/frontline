# 9C navigation and deployment

## Reproduction

Run `npx vitest run --config tools/vitest.balance.config.ts tools/siege.sim.ts`. [Recorded trials](phase9c/siege.json) run through match outcomes with normal AI, including 12v12 seed 93, eight minutes, team 0, full AI. The short and idle-slot variants are separate controls. Older snapshots are in docs/phase9b/siege.json at the stated commits.

|Map|54903fa recoveries|f03cc0a recoveries reproduced|First 9C integration retest|Observations|
|---|---:|---:|---:|---|
|Oakheart|7|7|0|Six baseline recoveries near x123 z4 by overlapping thin geometry, one near x155 z8. Five local detours in the retest.|
|Frostwatch|25|1|2|Agents initially waited without owned tasks at x135 z−7. The baseline last gate at x129 z−21 was closed during those waits.|

All 54 integration trials ended. At the first three-system integration checkpoint, the Frostwatch path from (134,−6) to (43,43) was partial at 0.05 s and complete at 120.15 s when gate stage reached 3. There were two regroups, 4.1 aggregate waiting seconds and a longest wait of 2.05 s. The defense won at time. Recovery counts still vary with simulation changes. Compare the latest JSON before drawing balance conclusions. New searches on topology changes are diagnostic in the tool only.

## Evidence

|Requirement|Implementation and gameplay|Tests and limits|
|---|---|---|
|Route closure|AI.ts distinguishes partial searches, stationary waits and occupied passages. Untasked movers use a local path toward a held objective after 2 s. A navigation revision cancels it immediately.|navigation9c.test.ts exercises a defender waiting, walking toward a regroup point and resuming after gate opening. Prolonged closure can still limit reach.|
|Thin geometry|LocalPassage.ts checks a 25 × 25 local grid with the movement collision routine after repeated stalls. One search per 100 ms at most. Existing movement resolves contacts on every step.|Thin-wall corner test and castle trials. Local search assumes approximately level ground. The original last-resort recovery still exists.|
|Passage ownership|Indoor.ts and AI.ts give stairs, front door and rear opening separate leases. Renewal requires progress within two seconds. Dead, mounted or departing users cannot retain control.|Two followers queue, open the door and climb to the upper floor in all three castles. phase8b.test.ts also covers returning downstairs and reaching rooftop patients by ladder. Full walkway and underground coverage is outstanding.|
|Spawn search|Match.ts tests current vehicle footprints and 350 ms of travel in either direction. Exhausted local searches try HQ. A blocked HQ defers deployment with no resource charge.|navigation9c.test.ts checks blockage, retry, motion and reverse. Prediction assumes constant heading.|
|Shelter access|Match.ts disables shelters below 50% health and restores access once repaired.|construction.test.ts verifies damaged fallback, supplies preserved, repair and loss of the supporting outpost.|

These are scripted simulation checks. Browser verification is recorded separately by the integration pass. Human gameplay review remains pending.

## Retest after integrating damage and support changes

All 54 trials ended. The 12v12 full-AI team 0 seed 93 retest recorded 0, 2 and 1 recoveries at Oakheart, Frostwatch and Sunstone respectively. Oakheart took three local detours. Frostwatch opened at 120.15 seconds as above. The eight fully populated 12v12 trials per map returned 7, 1 and 6 attacker wins respectively. There were 92 regroup attempts across the entire sweep. Frostwatch 124, team 1 reached only two objectives, recorded 12 failed assignments and a maximum continuous wait of 32.65 seconds. Multiple agents can still queue across successive leases. Prioritize that case in further testing. These samples do not establish balance.
