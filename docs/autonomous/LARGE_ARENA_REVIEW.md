# Large arena deployment review

**December 17, 2026 · No-go for public 100-player matches. Keep eight.** The private runner sustained 100 active protocol clients for 35 seconds. The checked-in public service has a hard limit of 70 connections, and the trial bypassed that service. Recommend a supervised 16-seat trial through the normal application next, subject to approval for any added spend. Leave the public configuration unchanged.

## Follow-up

The [four repeat trials](HOSTED_CAPACITY.md) passed the short latency checks on both maps. Public activation still needs owner approval and longer mixed voice, rendering and public-ingress measurements. The default offline review now reads hosted-trials-v53.json.

## Earlier evidence

Paired logs in `tmp/trial-<run>.server` and `.client` from [privateTrial.mjs](../../server/live/privateTrial.mjs) and [privateClients.mjs](../../server/live/privateClients.mjs). These are one-off Fly private-network trials with scripted WebSockets, each firing and decoding the complete roster. All seven completed runs averaged 29.97–30.03 simulation Hz and reported zero drops or skipped sends. Every client received every emitted snapshot. The empty e100 server file has a suspended-machine diagnostic in its stderr and no matching client result. Exclude it.

| Run | Seats / map | Snapshots/s | Worker p99 ms | Process CPU % of one core | Peak RSS MiB | Payload Mbps | Ping p95 ms | Frame gap p99 ms |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| a16 | 16 Valley | 15 | 6.54 | 11.2 | 175 | 1.56 | 78 | 83 |
| b32 | 32 Dust | 15 | 9.03 | 16.5 | 151 | 4.57 | 78 | 83 |
| c64 | 64 Valley | 15 | 28.20 | 26.4 | 159 | 14.42 | 93 | 92 |
| d100 | 100 Dust | 15 | 31.92 | 36.2 | 158 | 28.05 | 371 | 394 |
| f100 | 100 Valley | 15 | 31.78 | 37.8 | 161 | 29.56 | 320 | 344 |
| g100 | 100 Dust | 10 | 26.93 | 35.2 | 153 | 20.17 | 225 | 310 |
| h100 | 100 Valley | 10 | 35.81 | 36.7 | 179 | 20.48 | 179–187 | 260–267 |

The first five snapshot rates follow from minimum frames divided by elapsed time. The last two are explicit. h100 split 100 clients into four processes of 25. Ranges show the four individual percentiles. Client measurements include proxy and local scheduling. WebSocket ping is not input-to-screen latency. The clients target 15 inputs/s, while FirstBattle can send 25/s. The launch clock skips the matchmaking wait. CPU covers the play window, RSS covers the runner process lifetime. No trial exercises browser rendering, account checks, public TLS ingress, simultaneous ordinary matches, voice or a full five-minute round.

At 10 snapshots/s the measured payload falls by about 28–31% versus 15 on the same maps. A sustained full room would send roughly **0.76 GB per five minutes**, or **9.1–9.2 GB/hour** of application data before transport, voice, lobby or reconnect overhead. The runner's `charged` field is a conservative test traffic counter, not a bill. Confirm bandwidth and compute costs before enabling any larger tier. Valley's 35.81 ms worker p99 exceeds the 33.33 ms tick budget. Even on four client processes some decoded frame gaps exceeded a quarter second.

## Admission and availability

* [fly.toml](../../server/live/fly.toml) specifies one shared CPU, 512 MB and connection thresholds of 55 soft / 70 hard. Game, hub and voice traffic share this service. Even 64 game sockets leave only six connections at the hard limit. Check actual deployed settings before any change. Additional machines need explicit room routing and reconnect ownership because the queue and simulation live in one process.
* [index.mjs](../../server/live/index.mjs) defaults to eight seats. The optional large cap accepts 9–100. The game socket ceiling is max(64, large cap + 16), or 116 at 100. This leaves just 16 game sockets for other rooms, reconnects and queues when one room is full. No slots are reserved for those users. The combined 40-upgrades-per-IP/minute limit can affect shared networks. Test a reconnect surge without removing abuse protection.
* [rules.mjs](../../server/live/rules.mjs) separates opt-in public Valley and Dust team deathmatch, requiring compatible clients. The 30-second clock starts with two eligible players. A room can launch far below its cap and has no late fill. Two maps can split a small population. Disconnected players leave a waiting large queue immediately. During play, verify the 120-second reservation, stale-seat expiry, team balance after departures and return to Warcamp.
* [squad.mjs](../../server/live/squad.mjs) reserves at most one large worker plus one ordinary worker through actual worker exit. An older blocked large ticket allows an ordinary match to take the free slot without losing its own priority. This protects worker allocation only. Pre-match sockets and roster broadcasts consume resources before the pool admits a room. Pool tests passed for the one-, two- and four-worker configurations tested. A separate Windows 100 + 8 local exercise reached 386 MiB server RSS over 30 seconds. Recheck mixed load on the intended host.

## Remaining risks and decision gates

1. Exercise public-equivalent admission in a controlled environment. Include Captain validation, queued roster changes, reconnect churn, an ordinary battle and voice. Roster fan-out sends the whole room to each peer on joins and changes. Measure its bytes and send backlog, and prevent queued rooms from exhausting all sockets. Keep server-side input limits, origin checks and account exclusivity. Private trial seats use a test credential and skip these checks.
2. Review enemy visibility before competitive release. [rules.mjs](../../server/live/rules.mjs) masks enemy ammunition and exact health, but still transmits enemy locations and shot timing outside line of sight. [broadcast.mjs](../../server/live/broadcast.mjs) shares compressed snapshots by team. Test visibility filtering, reconnect baselines and slow-client recovery before offering ranked rewards. Retain server authority for movement, hits and progression.
3. Test 16, then 32, 64 and 100 on both maps with multiple real browsers. Measure local frame times, memory, input-to-screen latency, remote motion and spawn correctness under packet delay. [FirstBattle.ts](../../src/warcamp/FirstBattle.ts) reduces distant rig detail and teammate labels in large arenas. Headless view checks establish model selection only. Include physical touch devices before claiming mobile readiness.
4. Proposed gates for each increase are repeated full rounds plus consecutive room teardown/relaunch, no crashes or lost reservations, sustained 30 Hz, worker p99 below 33.33 ms, p99 decoded gaps below two snapshot intervals and at least 100 MiB machine memory available under mixed load. Check browser results and bandwidth against the approved budget separately. Keep public large entry disabled until these gates and the connection budget are resolved. If a trial fails, stop new large admissions and let active matches drain before restarting with the default cap.
