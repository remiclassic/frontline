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

## Reproduction

Run `npx vitest run --config tools/vitest.balance.config.ts tools/offline.sim.ts tools/reliability.sim.ts`. Set TRACE=true for diagnostic traces and PASS to a new lowercase directory name. The default output is final. The historical Phase 10 folder is never written by these tools.

Movement traces report sampled owner XYZ, path XZ, indoor stop XZ and index, and movement XZ, with -999 for missing fields. In dispatch.json unsuccessful trips include one-second vehicle XZ, target XZ, speed and remaining casualty time. Demand episodes can generate multiple dispatch checks. Eligibility counts a crew/target pair found on a dispatch scan. Completion requires actual revival or service. Loaded travel and arrival at a service area are separate outcomes. Do not infer a completed trip from stationary care or from an unfinished assignment.
