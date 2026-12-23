# Frontline multiplayer capacity review · 17 December 2026

**Keep the public room limit at eight pending review.** The existing US East machine ran seven successful isolated gameplay trials. One further attempt found the machine suspended before the test could start. The connection limits for the public service stayed at 55 soft and 70 hard. No new machines or remote builders were used.

## Sustained gameplay with voice · December 17

**Hold public expansion.** Two longer private trials of the v53 gameplay and voice code on the existing Fly machine ended at the automatic overload cutoff. The four short game-only checks below still pass, but are insufficient evidence for full matches. Neither mixed trial produced a winner. Run `node tools/review-capacity.mjs docs/autonomous/hosted-mixed.json` to inspect the [recorded failures](hosted-mixed.json). Exit status 1 is expected.

Each trial used 100 active game sockets plus 100 voice sockets, in four local processes over two private tunnels. One synthetic speaker per team rotated every five seconds over the proximity shout channel. The control and voice clients checked ordering and opposing-team leakage. Users, production saves, public ingress, physical microphones and rendering were excluded. The trials used separate test identities inside the private runner. The public service continued to advertise eight seats.

| Check | Dust | Valley |
|---|---:|---:|
| Final simulation tick | 6,393 | 87 |
| Simulated time before stop | 213.1 s | 2.9 s |
| Last score | 94–104 | 0–0 |
| Decoded game snapshots | 213,100 | 2,900 |
| Estimated bytes incl. allowances | 586,562,030 | 14,722,140 |
| Estimated voice portion | 158,246,476 | 5,546,101 |

At 180 seconds Dust averaged 29.98 Hz, 27.97% of one CPU, 170.8 MiB peak process RSS and 170 MiB minimum machine memory available. Worker p99 was 14.33 ms with zero skipped deliveries at that point. The host loop subsequently exceeded the 1,800 ms lag guard. Valley reached 2,194 ms behind schedule in 4.79 seconds with 36% process CPU and 140 MiB RSS. Linux reported 33.82% CPU pressure over the preceding ten seconds. The Valley shards measured 146–582 ms p95 RTT. The guard terminated all clients in both cases, so there is no final audio delivery tally or full-round latency result. The client disconnects followed the deliberate stops.

[Fly CPU performance](https://docs.fly.io/machines/cpu-performance) documents a 5 ms baseline per 80 ms for a shared vCPU. Dust's average CPU demand was over four times that sustained allocation. This is consistent with burst depletion. We could not confirm the actual host throttle counters. A delay in the scheduling loop is established, and the relative contributions of voice, simulation and host contention are unresolved. Before any expansion measure CPU balance and throttling during comparable long game-only and mixed sessions. Do not loosen the overload guard to obtain passing results.

Two additional reservations of 1.5 GB brought the total reserved to 9 GB, leaving 1 GB for transfers and overhead. The server guard was 1.45 GB per match and the aggregate client guard was 1.42 GB. The estimated mixed usage was 601,284,170 bytes, bringing all measured trial batches to 1,654,761,722 bytes. These estimates exclude deployment traffic and separate Chrome checks. The tunnels were closed and the temporary trial directory and test key were removed. No additional capacity was purchased.

## December 17 follow-up · four 100-seat latency probes

The private runner used the same US East machine, with four client processes of 25 WebSockets each on the same workstation. The default eight-player public cap and 55/70 ingress settings stayed unchanged. Each replay ran for 35 seconds, excluding startup, with movement, aiming and shots. Every client decoded 350 ordered snapshots and confirmed its own weapon fired. The new client check also fails on a repeated or skipped simulation tick. All 140,000 snapshots were received, with no skips or disconnects.

| Map and attempt | Worker p99 ms | Fan-out p99 ms | CPU | Peak RSS MiB | Min free MiB | Payload Mbps | RTT p95 ms | Worst p99 gap ms |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Dust 1 | 19.75 | 19.92 | 28.2% | 156 | 257 | 11.53 | 104–122 | 190 |
| Valley 1 | 26.52 | 19.17 | 29.6% | 169 | 244 | 12.04 | 103–121 | 144 |
| Dust 2 | 22.97 | 16.21 | 27.7% | 156 | 260 | 11.70 | 106–114 | 172 |
| Valley 2 | 25.46 | 23.07 | 30.1% | 167 | 249 | 11.94 | 122 | 183 |

All four averaged 29.97–30.00 Hz simulation and 10 Hz snapshots. P95 RTT ranges and worst p99 gaps are across the four client processes. The earlier optimized Dust measurement used a single client process. Valley is a closer comparison with four processes in both versions. These are separate runs using scripted players and a shared private tunnel. Do not attribute all differences to one code change. The worst p99 ping still reached 278 ms. No provider billing, full public traffic, end-to-end rendering or hosted voice capacity was measured here.

The server now sends a worker snapshot on arrival, avoiding resampling its tick on an independent timer. Large matches use shared gait samples, fixed squad membership, reduced prompt work, integer movement differences, nested gait changes and recent shot reuse. Only visual suppression, aim blend and impact directions are rounded to thousandths. The large client restores a full baseline after a missed delivery, changed team or socket replacement. Old clients keep their existing decoder. A large queue remains unavailable in the public configuration.

Run `node tools/review-capacity.mjs` for the [new readings](hosted-trials-v53.json). Compare with `node tools/review-capacity.mjs docs/autonomous/hosted-trials.json` for the earlier gaps. The earlier command should report HOLD at 100 seats. Worker p99 must stay below 33.33 ms and client p99 gaps below two nominal snapshot periods. Passing short probes cannot authorize release.

The four additional runs used 330,096,346 estimated bytes including protocol allowances. Across both trial batches the estimate is 1,053,477,552 bytes. All twelve 500 MB reservations have been consumed. The private files and tunnel were removed. At 11.53–12.04 Mbps a full match would send roughly 5.2–5.4 GB per hour before voice and overhead. Actual service costs depend on usage.

## Earlier hosted measurements

The private trial opened one independent WebSocket per simulated player from this workstation through a private Fly proxy. Each seat sent active controls, fired and decoded server frames. The runner used the production Room, battlefield worker, transport encoding and team filtering with isolated in-memory seats. No ordinary player joined these matches. This measured the gameplay worker and network path. It excluded public login traffic, TLS termination at the public edge, cloud writes, live voice and rendering. See [raw metrics](hosted-trials.json).

Each row covers about 35 seconds after the field launched. CPU is the trial process as a percentage of one core during play. RSS is the process lifetime peak, including startup and the worker. Free memory is the lowest sampled available memory on the machine. Round trip measures WebSocket ping and pong through the tunnel. Tick p99 is the worker step time, including snapshot generation where applicable.

| Map | Seats | Updates/s | Sim Hz | CPU | Peak RSS MiB | Free MiB | Tick p99 ms | RTT p50 / p95 ms | Payload Mbps |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Valley | 16 | 15 | 29.97 | 11.2% | 175 | 235 | 6.54 | 69 / 78 | 1.56 |
| Dust | 32 | 15 | 29.97 | 16.5% | 151 | 261 | 9.03 | 68 / 78 | 4.57 |
| Valley | 64 | 15 | 30.03 | 26.4% | 159 | 255 | 28.20 | 78 / 93 | 14.42 |
| Dust | 100 | 15 | 30.03 | 36.2% | 158 | 255 | 31.92 | 105 / 371 | 28.05 |
| Valley | 100 | 15 | 30.03 | 37.8% | 161 | 253 | 31.78 | 105 / 320 | 29.56 |
| Dust | 100 | 10 | 30.00 | 35.2% | 153 | 261 | 26.93 | 93 / 225 | 20.17 |
| Valley | 100 | 10 | 29.97 | 36.7% | 179 | 234 | 35.81 | 73–75 / 179–187 | 20.48 |

All seven trials had zero dropped connections, zero skipped sends and exact agreement between sent and received snapshot counts. At 100 seats, reducing snapshot frequency while maintaining the 30 Hz simulation saved about 28% on Dust and 31% on Valley. Dust used the same client design in both runs. The optimized Valley test spread clients across four processes. The latency change there includes that difference. The worst optimized Valley step percentile exceeded the 33.3 ms tick budget. RTT also includes shared workstation and tunnel contention. Real players across different networks may see different results.

## Traffic accounting

The 10 GB authorization covers additional overnight test traffic. Each trial had a 35-second window, watchdogs, per-message accounting including input and output, and automatic cutoffs at 315 MB client-side and 320 MB server-side with protocol allowances. The orchestrator reserved 500 MB per attempt, limited to twelve reservations (6 GB). Eight reservations were made including the failed start. Actual outbound payload was 520,146,372 bytes across completed trials. Conservative application accounting including overhead estimates was 723,381,206 bytes. Neither number is a provider billing measurement. The remaining budget was held for overhead, small browser checks and transfers. The tunnel was closed and the private test directory removed.

At 20.17–20.48 Mbps a continuously full game could send roughly 9.1–9.2 GB per hour before voice or protocol overhead. Public cost depends on actual occupancy and provider billing. No unrestricted scaling was enabled.

## Activation checklist

1. Leave server/live/fly.toml unchanged until the owner approves a specific rollout. The default cap and social, private and campaign room limits are eight.
2. Generate a review-only candidate from the repository root with `node server/live/prepare-large.mjs 100 > tmp/review-large.toml`. Allowed tiers are 16, 32, 64 and 100. Run `flyctl config validate --config tmp/review-large.toml`. The generated 100-seat candidate was validated and was not applied.
3. A future operator should start with a controlled cohort. Require compatible clients, reserve room for separate voice sockets, keep one machine and two workers, and monitor end-to-end RTT, CPU throttling, memory and egress. Permit only one large arena concurrently. Avoid a public 100-seat opening before a longer multi-network playtest with voice.
4. The game presents the extra public queue only after the server advertises support and the client negotiates compression and nested updates. Choose Valley or Dust. Standard parties, ordinary deathmatch and campaigns retain their existing caps. A large arena has a 30-second gathering interval and ends at 150 downs or five minutes.
5. To roll back a future activation, drain the affected matches before restoring the default server configuration and verify /health reports roomCap 8 with no largeCap. In-memory matches cannot survive a restart.

