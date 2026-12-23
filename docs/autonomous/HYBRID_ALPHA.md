# Hybrid multiplayer handoff · December 17, 2026

Local candidate only. The hosted eight-seat build is unchanged. No production SQL, directory admission, payment provider, additional hosting, public deploy or increase in bandwidth allowance was applied.

| Milestone | Evidence | Remaining release work |
|---|---|---|
| Alpha 1 · official play | Existing accounts, solo saves, battlefield and co-op paths. Local official locker, journal rewards and encrypted recovery. Saved party retries check current membership. | Review and stage both migrations against a restored database. Rehearse rollback and recovery. Confirm account flows and full campaign parity on independent devices. |
| Alpha 2 · Phase 9 | Two Chrome clients entered and left an isolated community battle. Standalone package for Valley and Dust team deathmatch, 2–8 seats. Explicit enrollment, access codes, signed tickets, seat waits, local sanctions. | External DNS and TLS, fresh image build, signing key rotation drill, sustained operator availability, more modes and safe population growth. |
| Alpha 3 · social | Three Chrome clients used guilds, chat, leadership, camps and private parties. Single-process persistence and local operator tools. | Shared durable storage and operator permissions across processes, full physical Warcamp destinations, housing, guild exhibits and server associations. |
| Alpha 4 · scale | Local dashboard, capacity limits, measured trials and cost model. | Longer hosted mixed loads failed. Revisit sustained CPU, regional routing, failover and large-match admission before any expansion. |
| Beta 1 · commerce | Local cosmetic sandbox with simulated transactions and recovery. | External provider sandbox, authoritative fulfillment, disputes and chargebacks. Real payments disabled. |
| Beta 2 · competitive | Unranked Quick Play and local recent results. | Competitive integrity review, durable ranking, seasons, leaderboards and population thresholds. |
| 1.0 | No release candidate approved. | Physical devices, real microphones, public network recovery, backups, moderation operations, gameplay parity and launch cost review. |

## Important boundaries

- The [official locker](OFFICIAL_ECONOMY.md) credits verified cooperative results. Legacy solo inventory stays separate. Official hunt bonuses require a verified equipped trophy on reconnect. If the RPC is unavailable the server grants no hunt bonus.
- A community operator sees the public Captain appearance, name and connecting IP. Joining requires explicit consent. No global rewards or account credentials go to the operator. Latency checks contact only the chosen host. A player can prefer measured latency or filter for available seats.
- Reconnect hints are in memory. A surviving match reservation takes priority. Party recovery after process loss does not reconstruct a live battlefield.
- Voice isolation used two simultaneous local hosts, eight gameplay sockets, eight voice sockets and synthetic audio. Replayed and foreign tickets were denied. The other server and opposing seats received no matching payload.
- The [operator guide](../../server/community/README.md) covers setup. The [operations console](ALPHA_OPERATIONS.md) runs on loopback. [Guild moderation](GUILDS_AND_MODERATION.md) remains local. Host cost alarms are advisory.
- [Earlier performance measurements](CPU_REVIEW.md) include a five-minute local Valley match ending 129–84 at tick 9000 with two Chrome clients and 98 automated seats. The [hosted trials](HOSTED_CAPACITY.md) remain the constraint. [Cost scenarios](HYBRID_COST.md) model 10 through 10,000 players and exclude community operator bills.

