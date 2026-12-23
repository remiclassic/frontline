# Offline assistance and deliveries

These are fixed-step simulations at 50 ms per update. They measure task outcomes, not rendered frame rates or human play.

## Comparable rotation

The 35 task arrays in baseline.json match docs/phase9c/matches.json exactly. The baseline replay used the 9C simulation with extra observations every 200 ms. The 35 sessions in matches.json use the revised simulation. Both finished all 33 scored sessions and ran two open-ended sandboxes to the observation limit. Changes to decisions also change later random draws. Counts cannot establish that individual matches will improve.

For the 42 baseline failures with reason “no progress”, the following mutually exclusive classification uses the sampled owner trace. Distances are in world metres.

| Observed symptom | Baseline | Revised |
|---|---:|---:|
| Field service approach | 1 | 0 |
| Rescue in assistance, dragging sampled | 18 | 0 |
| Rescue within 3 m, failed reach check | 8 | 0 |
| Other rescue approaches with less than 10 m owner travel | 5 | 0 |
| Other rescue approaches with at least 10 m owner travel but insufficient closing progress | 10 | 5 |

Carriers and casualties moved together while the old timeout measured separation. Timed pulls now end in treatment and fresh treatment renews progress. Arrival requires actual access. Stuck rescuers can take bounded local detours and a new reservation clears stale detours. Failed pairs release their claim.

The first pass (pass1/) left seven approach failures and two transport stalls. trace.json samples those nine cases as comma-separated owner XYZ, path XZ, indoor stop XZ and index, movement XZ, with -999 for absent data. Frostwatch agents were climbing stairs or following bends away from the casualty. New waypoint progress now renews the stall window within a fixed deadline. Rescuers have more tolerance on landings and can pass stationary allies. Vans use the precise pickup point near the final navigation cell. Broad route resets worsened results and were discarded. Five approach failures remain including two indoor journeys, and two vans still stalled. Changes in route choice also affect subsequent encounters.

Additional revised failures were five sites too close to base, three with nearby opponents, the two transport stalls and two interrupted returns. Successful supply trips require returning after delivery. The planner prioritizes outposts below spawn stock and can use partial loads. One complete trip was recorded. tests/tasks9c.test.ts exercises rerouting and two stops.

## Natural dispatch

dispatch.json covers eight Valley Conquest matches at 12 and 20 soldiers per side, six-minute limits, four seeds each, with the recovery transport variant enabled. The ordinary rotation uses standard vehicles. No injected damage, jobs, human orders or forced endings. AI drivers remain available for 45 seconds after dismounting passengers. Automated commanders may dispatch both teams in spectator simulations, while the human commander retains control.

| Service | Demand episodes | Dispatchable pairs found | Reservations | Complete | Cancelled | Failed | Active at end |
|---|---:|---:|---:|---:|---:|---:|---:|
| Medical | 742 | 40 | 40 | 9 | 27 | 3 | 1 |
| Recovery | 48 | 29 | 29 | 6 | 16 | 1 | 6 |

Demand counts each new unattended downed state or unoccupied, damaged vehicle with a compatible rig. Pair counts measure successful candidate selection at dispatch checks, after cooldown and ownership rules. One incident can generate more than one dispatch. Reservations are counted independently. Movement is sampled only while aboard or attached.

Two revivals were stationary. Seven involved rides including three reaching a treatment area (171.8, 143.8 and 110.5 m travelled). Four received parked care elsewhere. Drivers can stop for field treatment on a blocked return or after 18 seconds. Twenty medical cancellations lost the patient, six lost the vehicle and one lost equipment. Three routes stalled. All six completed tows reached service after 84.3–273 m. Nine recovery cancellations lost a vehicle and seven lost the connection. One hookup was blocked. A 30-second crew-pair cooldown stops immediate retries after losing a connection. Multiple crews can still struggle with the same vehicle. Open jobs have no completion credit.

## Commander dispatch regression

The browser fixture starts a casualty 13 m west of the medical van on Valley, inside a tree trunk. Downed actors no longer ran movement collision checks. This made treatment depend on the angle of approach and frame timing. Downed, uncarried infantry now use the regular collision grid to keep their treatment point outside scenery. The unchanged starting overlap is asserted at 16, 33 and 50 ms steps in tests/manual10.test.ts.

The built game passed a scripted Chrome touch test at 824 × 420 in WebGL mode. The commander ordered help through the UI. The van carried the patient 70.9 m from pickup, returned to HQ and completed treatment 20.21 simulated seconds after dispatch. The test also required discharge, driver release and command handback. This was a synthetic casualty and an automated browser session. To repeat only this test, build the game and run `node tools/browser10.mjs` with ONLY_DISPATCH=true.

## Reproduction and limits

Run `npx vitest run tests/manual10.test.ts tests/dispatch10.test.ts tests/tasks9c.test.ts tests/phase8b.test.ts tests/phase9.test.ts tests/navigation9c.test.ts` for 53 targeted checks including three pickup lanes, three tows, interruption, blocked and lost connections, upstairs following and medics descending all three castles. Underground routes, walkways and destruction are not comprehensively validated.

Run `npx vitest run --config tools/vitest.balance.config.ts tools/offline.sim.ts tools/reliability.sim.ts` to regenerate matches.json and dispatch.json. The historical baseline and pass1 files are preserved separately. TRACE=true writes full diagnostic matches to trace.json instead of matches.json.
