# Frontier authority · local acceptance notes

No production deployment, external database, cloud migration or live grant. The account and GateWatch fixtures use different trust levels.

## PostgreSQL concurrency

The [prior account bridge](IRONWILD_V33_AUTHORITY.md) authenticates via the existing LiveCamp session, binds the active Captain, integrates movement from the survey and rejects stale sequence, epoch and revision values. The current change handles PostgreSQL bigint results that arrive as decimal strings. Only nonnegative safe integer counters are accepted. Normalizing driver results in the bridge avoids changing the rest of the application's database types.

The [PostgreSQL check](../server/live/warcampPostgres.check.mjs) creates a temporary private database bound to a random port on 127.0.0.1. It uses the existing migrations with synthetic users and the existing official ledger. A third connection holds the run lock until PostgreSQL reports two waiting writers. Both contend for the last site. One wins, the other receives a stale revision error. Retrying the winner gives the same revision and one ledger row. The winning fixture account has 25 XP and 2 scrap, the other stays at revision zero. A separate reward-disabled run starts with a durable harvest. Two simultaneous takeover attempts with the same previous epoch yield one successor. This is a local database race. It does not verify distributed failover or real identity providers.

[PostgreSQL result](../output/living-v5/postgres.txt) · [18 account and transport checks](../output/living-v5/accounts.txt)

Reproduce on Windows x64 with Node 24 from the workspace. Install only in disposable directories.

```powershell
npm install --prefix tmp/pg41 --ignore-scripts --no-save @embedded-postgres/windows-x64@17.12.0-beta.19 pg@8
npm install --prefix tmp/region32/pglite --no-save @electric-sql/pglite@0.6.3
$env:PGLITE_DIR=(Resolve-Path tmp/region32/pglite).Path
node --test server/live/warcampPostgres.check.mjs
node --test --test-concurrency=1 server/live/warcampSettlement.check.mjs server/live/warcampAccounts.check.mjs server/live/warcampWire.check.mjs
```

## Expedition practice

Run `node tools/living-lab.mjs` and start one host from the repository root in a second terminal. Use fresh browser profiles. The dedicated host uses port 35184.

```powershell
node --input-type=module -e 'import {serve} from "./server/live/regionLab.mjs";serve("tmp/expedition.json",{frontier:true})'
```

Open the [local shared route](http://127.0.0.1:35183/play.html?camp&living&region&gateQA&hunt&huntQA&frontierQA&prepareHud&gpu&notouch) on both clients. A profile holds its own session ticket. Use the same checkpoint filename for recovery. Close the host before running automated browser tests that require its port.

- Walk just south of Crown Gate. Repair the clockwork stag from beside the saddle. Only one seat can ride. Walk together, park and exchange riders. Leaving releases the mount. The shared stag uses stock tack. A session seat is a practice lease, not an account entitlement.
- From the dry bank north of East Bridge near (108, −48), face the current. Use the normal rod and wait for the float. The server starts a 1.8–4.2 second delay, opens a 2.5 second bite window, verifies the casting position at reel time and rolls the species and length itself. One accepted catch clears competing lines. A 90 second reach cooldown and the last catch persist with the checkpoint. No client bait charge or local inventory award. The other four solo reaches have no shared payout.
- Follow the [hunt route](IRONWILD_V5_HUNT.md). A shared camp, attack state, sightings and report belong to the room. Mounted attacks are excluded. The original V4 vertical course remains isolated. General remote climbing, flight, sliding and diving are disabled.
- Run `node --test server/live/frontierActions.test.mjs server/live/thornHunt.test.mjs server/live/verticalQA.test.mjs server/live/regionLab.test.mjs`. One test starts three actual loopback sockets at fixture checkpoints. Fixture positions are for protocol validation only. Gameplay recordings start at the normal spawn.

The local survey bounds motion but cannot reproduce every moving obstacle or animal size. Remote rider placement and speed correction need more testing at high latency. Mounted stamina and gait are client presentation constraints. Neither room tickets nor local saves authorize a shared production reward. The hunt, saddle, angling and bell puzzle still need full account-bound validation before live earnings. Physical-device and two-computer procedures remain in the [technical report](IRONWILD_V33.md).

