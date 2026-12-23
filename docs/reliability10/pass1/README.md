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
| Other rescue approaches with at least 10 m owner travel but insufficient closing progress | 10 | 7 |

A carrier and casualty moved together while the old timeout measured separation. Timed pulls now end in treatment and fresh treatment renews progress. Arrival requires actual access. Stuck rescuers can take bounded local detours and a new reservation clears stale detours. Seven unresolved approaches still timed out after moving 10.7–35.4 m. These are symptoms, not proof of a particular obstacle. Failed pairs retain their retry delay and release the claim.

Additional revised failures were four construction sites too close to base, three with nearby opponents, two stalled transport approaches and two interrupted truck returns. Successful supplies now require the truck to return after delivering. The planner prioritizes outposts below spawn stock and can use partial loads. One complete supply trip was recorded. The dedicated lost-site and two-stop regression remains in tests/tasks9c.test.ts.

## Natural dispatch

dispatch.json covers eight Valley Conquest matches at 12 and 20 soldiers per side, six-minute limits, four seeds each, with the recovery transport variant enabled. The ordinary rotation uses standard vehicles. No injected damage, jobs, human orders or forced endings. AI drivers remain available for 45 seconds after dismounting passengers. Automated commanders may dispatch both teams in spectator simulations, while the human commander retains control.

| Service | Demand episodes | Dispatchable pairs found | Reservations | Complete | Cancelled | Failed | Active at end |
|---|---:|---:|---:|---:|---:|---:|---:|
| Medical | 748 | 36 | 36 | 11 | 22 | 2 | 1 |
| Recovery | 44 | 25 | 25 | 4 | 13 | 2 | 6 |

Demand counts each new unattended downed state or unoccupied, damaged vehicle with a compatible rig. Pair counts measure successful candidate selection at dispatch checks, after cooldown and ownership rules. One incident can generate more than one dispatch. Reservations are counted independently. Movement is sampled only while aboard or attached.

Five revivals were stationary aid. Six involved a ride, three reaching the designated treatment area (114.2, 172.9 and 209.3 m travelled). Three received parked care elsewhere. The driver can stop for field treatment after a blocked route or 18 seconds. Fourteen medical cancellations lost the patient, seven lost the vehicle and one lost equipment. Two approaches stalled. All four completed tows reached service after 96.8–273 m. Twelve recovery cancellations lost a vehicle and one lost the connection. Two recovery jobs timed out without progress. Outstanding work at match end has no completion credit.

## Reproduction and limits

Run `npx vitest run tests/dispatch10.test.ts tests/tasks9c.test.ts tests/phase8b.test.ts tests/phase9.test.ts tests/navigation9c.test.ts` for the 46 targeted checks. Dispatch fixtures set initial conditions on three lanes, then let AI drive and verify travel, service and release. Two more test a blocked connection and interruption after hookup. Existing navigation fixtures exercise queues and upstairs following. This is not comprehensive validation of underground routes, castle walkways or destruction.

Run `npx vitest run --config tools/vitest.balance.config.ts tools/offline.sim.ts tools/reliability.sim.ts` to regenerate matches.json and dispatch.json. Preserve baseline.json as historical evidence. Its source simulation was the pre-change checkout with the instrumented offline runner and BASELINE=true.
