# Support tasks, Phase 9C

## Match integration

- Reservations (src/sim/Assignments.ts). One owner per target, one job per owner, a separate twelve-second retry exclusion per failed pair, and optional reporting at release. tools/offline.sim.ts writes each owner, team, target ID, duty, stage, seconds, observed access, prior release reason, outcome and wait estimate in [matches](phase9c/matches.json). An active job at match end is not counted as a failure. Waiting counts sampled queue, partial-route and departure intervals. Access describes observed progress, not proof of reachability. No growing event list is retained during normal play.
- Medical transport (Commander.ts, AI.ts, Match.ts). Command can dispatch a van to an unclaimed casualty. Existing parked treatment runs in the simulation and the driver resumes ordinary duties. Other responders can still carry to a compatible stationary van. The commander does not arrange patient transfers between vehicles. Existing revives, body movement and automatic aid remain separate.
- Recovery (AI.ts, Match.ts). A requested crew can approach and attach, select an available nearer repair point or fall back to headquarters, and release the target after service. Changing seats, loss of crew and destroyed targets cancel ownership. Long trips, obstructed bridges and slopes still need validation.
- Engineering (Commander.ts, AI.ts). An available engineer travels to a damaged empty vehicle and uses the normal field repair limit. Medical, engineering and recovery calls consume 25 favour and share the 30 second support cooldown. Automatic calls remain subject to planner ownership.
- Logistics (Commander.ts, AI.ts). Supply trucks check site ownership, stock, parcel duplication and cargo before transferring. Drivers may redirect to another depleted friendly outpost and return home. A delivery order completes only on a real transfer. A builder reports actual build validation. The planner does not optimize entire routes.

## Evidence

tests/tasks9c.test.ts covers van treatment, service, interrupted recovery, an HQ-area multi-stop fixture with a lost destination, and independent retry delays. Existing tests/phase8b.test.ts covers two medics, upper-floor treatment, and successful recovery at base. Rotation records distinguish deaths and interrupted care from stalled approaches. A scored match ending is insufficient evidence of all job types succeeding. Browser and human interactions require separate checks. No manual sign-off.

## Final rotation and dispatch

The [rotation](phase9c/matches.json) recorded 758 task records across 35 battles. Completed work included 397 rescues, 37 forward bases, one resupply and one engineering job. The sole medical transport assignment was cancelled and no recovery dispatch was recorded. An unfinished record can include cancellation or the end of a round. These counts cannot establish a general transport success rate.

In a separate [scripted dispatch](phase9c/dispatch.png), the browser started a medical crew 13 m away. The casualty received treatment and the job released after 8.84 s. This checks the actual command and simulation path in a controlled situation. It does not establish repeatability in ordinary battles.
