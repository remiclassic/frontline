# Offline simulation reliability, Phase 10B

The baseline replay reproduced all 35 historical task arrays exactly before source edits. Each pass ran the 35-session rotation and eight more unforced six-minute Valley Conquest matches, 12 and 20 per team, seeds 93, 124, 203, 328. The latter enable recovery vehicles. All runs use deterministic 50 ms simulation steps. This is scripted CPU simulation. It does not measure rendering or constitute human playtesting.

## What changed

- Valley transfer and return traces show repeated reversals on the same segment. After a failed vehicle approach, a crew can try a lateral waypoint with clearance and a connected route. Keep the original short-range approach within 18 m. The initial wider use interfered with pickups in the 20 m lane regression fixture.
- Two Frostwatch approaches passed through congested stairs. Let the reservation holder move past other agents at a tighter separation on the connector. Three outdoor approach failures involved motion without closing progress. Allow a local passage search in the existing shared budget before the deadline. Do not reset squad paths or credit failed jobs.
- Seven tow losses in the original sample came from a rig moving at 5 m/s while its disabled trailer fell farther behind. Brake as the gap grows. The normal cable limit, obstacle checks and parked service requirements remain. A disconnected or blocked cable does not earn service credit.
- The first pass cut medical completions to three. Later passes keep a van driver for 75 seconds and permit 26 seconds of return travel before switching to field aid. The automatic commander now excludes trips that cannot reach the treatment radius even at maximum speed before the casualty expires. It includes stabilization time and leaves manual requests available.
- Scheduling avoids duplicate map lookups on crew duty changes. Infantry separation rejects distant teammates before vertical and queue checks. Local passage queries share the existing 100 ms throttle. Compare CPU data via the separate alternating sandbox runs. Per-session wall times here include tracing, concurrent machine load and garbage collection.

## Observed passes

Initial comparisons are diagnostic. Agent steering, order timing and concurrent world changes can change later seeded decisions. This sample cannot demonstrate a general win rate or guarantee no future stalls.

| Rotation | Scored endings | No progress | Of those indoors | Stalled transports | Interrupted returns | Empty returns without successful delivery |
|---|---:|---:|---:|---:|---:|---:|
| Baseline | 33/33 | 5 | 2 | 2 | 2 | 0 |
| First | 33/33 | 4 | 2 | 1 | 0 | 0 |
| Second | 33/33 | 5 | 0 | 3 | 0 | 2 |
| Third | 33/33 | 5 | 0 | 1 | 0 | 2 |
| Fourth | 33/33 | 5 | 0 | 1 | 0 | 2 |

| Natural runs | Demand | Eligible | Dispatches | Completed | Moving | At service | Cancelled | Failed | Unfinished | Connections lost |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Medical baseline | 742 | 40 | 40 | 9 | 7 | 3 | 27 | 3 | 1 | — |
| Medical first | 773 | 27 | 27 | 3 | 2 | 0 | 21 | 2 | 1 | — |
| Medical second | 728 | 37 | 37 | 8 | 7 | 4 | 25 | 3 | 1 | — |
| Medical third | 711 | 39 | 39 | 8 | 7 | 4 | 25 | 3 | 3 | — |
| Medical fourth | 730 | 33 | 33 | 5 | 5 | 4 | 23 | 3 | 2 | — |
| Recovery baseline | 48 | 29 | 29 | 6 | 6 | 6 | 16 | 1 | 6 | 7 |
| Recovery first | 54 | 25 | 25 | 9 | 9 | 9 | 10 | 1 | 5 | 0 |
| Recovery second | 43 | 34 | 34 | 10 | 10 | 10 | 14 | 5 | 5 | 0 |
| Recovery third | 42 | 35 | 35 | 11 | 10 | 10 | 15 | 5 | 4 | 0 |
| Recovery fourth | 40 | 34 | 34 | 10 | 9 | 9 | 15 | 5 | 4 | 0 |

The fourth pass excluded physically impossible automatic trips. Four completed rides reached a treatment area, up from three. Total medical completions fell from nine to five. Of 23 cancellations, 13 patients became unavailable and ten vehicles were destroyed. Three routes stalled. Recovery completions increased from six to ten with nine observed moving to service. Fourteen recovery vehicles or targets were lost and one assignment lost equipment. The five failures involved two stalls, a blocked connection, a blocked route and an expired deadline. These remain open reliability concerns.

The 57 targeted tests passed, including pickup, rescue on stairs, interruption and release, three loaded tow lanes with a stretched cable, and a test of stabilization extending the pickup window while a human override remains available. The full standard rotation still contains five unresolved approaches. One followed a Frostwatch outdoor detour. Two pairs stalled in Valley near (-132, -32) and (-13, -8). Standard-rotation rescue completions changed from 466 to 469, medical transport from six to two, supply from one to zero, engineering from six to zero and outpost construction from 43 to 35. In particular, a truck returning without ever delivering does not count as a successful trip. No guarantee of deadlock-free play is implied.

## Investigation after pass four

At (-132, -32) the coarse path went directly through an intact 1.05 m fence. The bounded local search could not find a closer point from inside the fenced area. A controlled Valley rescue failed before the fix. A stalled responder can now clear a low fence using the player vault impulse, stamina cost, gravity, collision and landing checks. It still uses normal paths for other movement. The test verifies sustained airborne movement and bounds displacement per step. No object or waypoint is removed to obtain success.

Drivers previously waited for the selected casualty to move out of the road. They now brake for pickup and preserve existing care in an emergency. Pass five tested this with the fence fix. The sixth pass also checked automatic pickup routes using at most two searches per dispatch scan, reused a selected path, and recorded cleared vehicle waypoints under the original hard deadline.

| Rotation | Scored endings | No progress | Stalled transports | Interrupted returns | Empty returns |
|---|---:|---:|---:|---:|---:|
| Fifth | 33/33 | 0 | 6 | 1 | 0 |
| Sixth | 33/33 | 0 | 2 | 1 | 0 |
| Extra fourth | 33/33 | 12 | 1 | 0 | 1 |
| Extra sixth | 33/33 | 6 | 0 | 0 | 0 |

| Natural runs | Demand | Eligible | Dispatches | Completed | Moving | At service | Cancelled | Failed | Unfinished | Connections lost |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Medical fifth | 751 | 45 | 45 | 11 | 8 | 5 | 26 | 7 | 1 | — |
| Recovery fifth | 47 | 31 | 31 | 5 | 4 | 4 | 18 | 5 | 3 | 0 |
| Medical sixth | 745 | 34 | 34 | 7 | 3 | 2 | 25 | 1 | 1 | — |
| Recovery sixth | 49 | 29 | 29 | 9 | 8 | 8 | 14 | 3 | 3 | 0 |
| Medical extra fourth | 757 | 44 | 44 | 6 | 5 | 3 | 34 | 1 | 3 | — |
| Recovery extra fourth | 50 | 19 | 19 | 4 | 3 | 3 | 8 | 4 | 3 | 0 |
| Medical extra sixth | 748 | 44 | 44 | 11 | 11 | 1 | 27 | 4 | 2 | — |
| Recovery extra sixth | 40 | 17 | 17 | 2 | 2 | 2 | 9 | 4 | 2 | 0 |

EXTRA_SEEDS=1 runs a second group. The rotation adds 326 to each original seed, preserving group and faction selections. Natural dispatch uses seeds 419, 521, 637 and 809 at both sizes. Extra fourth was recorded before the new movement and pickup changes.

The last controlled test starts a casualty in an ambulance's aid radius but beyond boarding reach. On the first simulation tick, an entering driver's position could still be beside the vehicle. Pickup now independently checks vehicle distance, so aid can continue in place. Tests also cover a low ceiling that prevents vaulting, and six Valley approach pairs. Test outcomes use actual task records, movement, seat state and treatment completion.

## Pickup and reachability results before pacing review

The pickup-distance correction passed 65 targeted tests across eight files. The final and extra runs repeated the sixth-pass aggregate counts in both tables. The final/ and extra/ directories preserve that checkpoint. All 66 scored matches reached an ending. Four sandboxes reached their observation limit.

Across both rotations, no-progress failures fell from 17 in the paired fourth passes to six. The original 35 sessions had none. The extra set still had six. Two medical approaches stalled across both sets and one supply return was interrupted.

Across the two sets of eight dispatch matches, medical completions rose from 11 to 18, including 14 rides compared with ten. Only three reached a treatment area compared with seven previously. Recovery completions fell from 14 to 11, including ten loaded trips compared with twelve. The original group improved medical completions from five to seven but lost one recovery. The extra group accounted for most of the medical gain. The vehicle service trade-offs remain open. There were no recorded cable losses in either final set. These seeded comparisons are sensitive to other changes in the simulation and world.

## Pacing regression review

The original default Conquest fixture failed at c2d3bff. It recorded 53 and 93 kills after eight minutes, a ratio of 0.570 below its 0.6 lower bound. A replay showed a difference in an already crewed ambulance's movement by 147 seconds, before reaching the first patient. The assignment reset both the route and the sample used to detect a stationary driver. Preserving the displacement sample allows a blocked driver to resume recovery on the existing schedule. Each new assignment still clears the old path, failures and reverse manoeuvre. The pickup brake at 0eaf669 also uses horizontal distance to the casualty and the ground braking rate, so an angled approach cannot switch braking on and off based solely on the steering angle.

The original 70 tests in nine targeted suites passed at 0eaf669, including default pacing, all six responder routes, low clearance and the three ambulance and recovery lanes. No test criteria, team-specific rules or random seeds changed. Eight independent fresh Valley maps reproduced the default idle-player setup. All lasted past the observed eight minutes. Seven of eight ratios fell within the existing bounds at c2d3bff and eight of eight at 0eaf669. The original fixture reached 75/81. Aggregate counts changed from 503/654 to 515/626. Seven of the eight still favoured the second team. This is a limited check of a seeded regression, not evidence that the teams have equal win rates.

Run `node docs/reliability10b/pacing.mjs 0eaf669` with the corresponding checkout for the eight records. Supply individual numeric seeds after the revision to restrict the replay. Output uses one JSON record per line. Only AI.ts and Commander.ts are substituted from the named revision. The rest of the simulation comes from the current checkout. The metrics count one-second samples of active, mounted, medical transport, stationary unassigned ambulance driver and rescue time, plus cumulative kills. PACING_JOBS=1 includes pickup observations.

## Candidate 0eaf669

The current candidate results are in `balance/` and `balanceextra/`. Each group contains 33 scored sessions, two time-limited sandboxes and eight separate dispatch matches. The isolated full suite passed all 584 tests. The reachability tests check six specified approaches and do not guarantee that every casualty on every map can be reached.

| Rotation | Scored endings | No progress | Indoors | Transport stalls | Interrupted returns | Empty returns |
|---|---:|---:|---:|---:|---:|---:|
| Standard | 33/33 | 0 | 0 | 3 | 1 | 0 |
| Extra | 33/33 | 7 | 0 | 0 | 0 | 0 |
| Both | 66/66 | 7 | 0 | 3 | 1 | 0 |

| Dispatch group | Demand | Eligible | Dispatched | Completed | Moving | At service | Cancelled | Failed | Unfinished |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Standard medical | 734 | 34 | 34 | 6 | 4 | 1 | 24 | 2 | 2 |
| Extra medical | 736 | 40 | 40 | 8 | 7 | 4 | 28 | 3 | 1 |
| Both medical | 1470 | 74 | 74 | 14 | 11 | 5 | 52 | 5 | 3 |
| Standard recovery | 43 | 22 | 22 | 5 | 5 | 5 | 12 | 4 | 1 |
| Extra recovery | 40 | 14 | 14 | 3 | 3 | 3 | 7 | 4 | 0 |
| Both recovery | 83 | 36 | 36 | 8 | 8 | 8 | 19 | 8 | 1 |

No cable losses were recorded. Compared with c2d3bff, the two groups together lost four medical completions and three recovery completions. Two more completed medical trips reached a treatment destination. One more approach failed for lack of progress and one more transport stalled. These costs remain open. A passing pacing regression does not establish better service reliability.

### Displacement sample comparison

The `sample/` and `sampleextra/` runs substituted AI.ts from c2d3bff in memory, retaining the commander change at 0eaf669. The default fixture reached 89/61 and all eight pacing ratios were within bounds. Combined sessions had 66 scored endings, eight no-progress failures outdoors, three transport stalls and one interrupted return. The 16 dispatch matches delivered 13 medical completions from 82 assignments, ten moving and five at destination. Recovery completed eight of 43 assignments, all eight moving and reaching service. Retaining the radius-based brake in 0eaf669 yielded one additional medical completion and one fewer outdoor no-progress failure across these groups. The comparison does not isolate the outcomes of individual trips because changes can affect all later decisions.

To reproduce the substitution on 0eaf669, use `node docs/reliability10b/pacing.mjs c2d3bff+0eaf669`. For rotation comparisons set REPLAY_AI=c2d3bff and use `docs/reliability10b/replay.config.ts` in the simulation command below. Use a fresh PASS name for each group. Leave EXTRA_SEEDS unset for standard runs.

## Reproduction

Run `npx vitest run --config tools/vitest.balance.config.ts tools/offline.sim.ts tools/reliability.sim.ts`. Set TRACE=true for diagnostic traces and PASS to a new lowercase directory name. The default output is final. The historical Phase 10 folder is never written by these tools.

Movement traces report sampled owner XYZ, path XZ, indoor stop XZ and index, and movement XZ, with -999 for missing fields. In dispatch.json unsuccessful trips include one-second vehicle XZ, target XZ, speed and remaining casualty time. Demand episodes can generate multiple dispatch checks. Eligibility counts a crew/target pair found on a dispatch scan. Completion requires actual revival or service. Loaded travel and arrival at a service area are separate outcomes. Do not infer a completed trip from stationary care or from an unfinished assignment.
