# Standalone Warcamp

Set `WARCAMP_ONLY=1` when starting `node server/live/index.mjs`. The process rejects fleet credentials, skips progression reads for campaigns and never enters the battlefield queue. The existing origin allowlist, Supabase user and Captain verification, room protocol, saved loadouts, social permissions, community directory and voice tickets still apply. No GameLift allocation is made by this process. Browser practice uses server signaling. Players choose whether to follow a party leader to a separate official session.

## Configuration

| Setting | Behavior |
|---|---|
| WARCAMP_HZ | 10–15 updates per second, default 12 |
| CAMP_LIMIT | 1–100 public seats per instance, default 32. Private parties still cap at 8 |
| OFFICIAL_CONNECTION_LIMIT | Maximum simultaneous game sockets across all camps, up to 100 |
| TRUST_WARCAMP_PROXY | Set to 1 only with BIND_HOST=127.0.0.1 behind a loopback proxy that overwrites X-Real-IP with the verified client IP |
| GUILD_FILE | Durable single-writer file on the loopback service. Restrict to the service user and back it up |
| COOP_WRITER | Existing server-only proof for saved friends, blocks and parties. Without it these relationships stay process-local |
| MODERATION_FILE and MODERATION_KEY | Local report queue and sanctions through the existing loopback moderation service |
| OPS_PORT | Loopback dashboard and /stats. Its traffic figures cover outbound socket data |

Use TLS at the reverse proxy. Preserve upgrades for /live, /voice and /peer-voice. Configure Cloudflare and community trust separately. Live browser hosting requires ENABLE_PRIVATE_PEERS=1, managed Realtime and the shared usage service. Keep credentials out of logs. Do not enable LOCAL_PEERS, TEST_LARGE, TEST_ORIGINS or other fixtures on a public service. /health reports warcampOnly, hz, roomCap and workers.

Use protocol 1 hello with the existing account token and source Captain. Set peer, camps, guild, social, signals, chat, community, delta and motion true and peerDirectory to 1 for current clients. A welcome includes warcampOnly=true. Room chat reaches opted-in members only, respects blocks and sanctions, and permits 160 characters every 1.5 seconds. No message history is stored. Party rally codes are restricted to the current private leader, delivered only to eligible teammates and require a separate join action. The receiving game server validates membership and admission independently.

Movement uses a bounded speed allowance with an initial spawn sample. It is cosmetic. The social service grants no loot, purchases or rewards. Merchant, housing and training interactions remain local where supported by the game. Pose rows include animation and emote data. Public camps above nine connected players send self plus up to eight nearest other players within 45 world units, with a retention margin to reduce flicker. Roster and party relationships cover the whole room. Unchanged poses refresh roughly once per second. The service coalesces roster broadcasts, skips backed-up sockets and sends full pose baselines across interest changes and reconnects.

## Local loopback measurements

Run `node --test server/live/warcampOnly.test.mjs`. To repeat the load test set WARCAMP_SECONDS=12 and run `node server/live/warcampOnlyBench.mjs` on Node 24. Optional numeric arguments select populations. Every size launches a fresh child process and one crowded camp with all clients continuously moving at 15 inputs per second, exercising animation state, real WebSockets, room chat, battle rejection and decoding. Authentication uses process-local fake Supabase responses. The benchmark sends no real credentials and requires no cloud resources.

| Clients | CPU % of one core | Join burst CPU % | Peak RSS MiB | Join p95 ms | Ping p95 ms | Min Hz | Frame p99 ms | In / out Mbps | 30d out GB | 30d both GB |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 8 | 2.34 | 2.57 | 91.96 | 33 | 1 | 11.99 | 95 | 0.10 / 0.17 | 56 | 88 |
| 16 | 3.13 | 16.41 | 93.29 | 29 | 2 | 11.99 | 95 | 0.20 / 0.36 | 117 | 182 |
| 32 | 5.07 | 10.93 | 105.90 | 76 | 3 | 11.97 | 97 | 0.40 / 0.72 | 234 | 363 |
| 50 | 7.16 | 20.39 | 108.18 | 88 | 1 | 11.92 | 97 | 0.63 / 1.13 | 367 | 571 |
| 64 | 9.23 | 31.89 | 112.31 | 106 | 5 | 11.99 | 96 | 0.81 / 1.47 | 476 | 738 |
| 100 | 18.07 | 54.64 | 119.86 | 239 | 5 | 11.98 | 101 | 1.26 / 2.28 | 740 | 1,149 |

Join burst CPU averages admission and the first 1.2 seconds. Steady CPU excludes the load generator. RSS is sampled every 100 ms. Frame p99 measures intervals at the receiver. A separate instrumented 100-player run observed zero WORKER creations through Node async hooks. Generated files loaded were bell.mjs, study.mjs, choices.json and campaigns.json. The lightweight worker launcher module is still imported, while field.mjs and battlefield AI stayed unloaded. The harness now checks this on each run.

The 30-day estimates multiply measured traffic by 2,592,000 seconds at constant occupancy. They exclude TLS, IP overhead, churn, cloud authentication, voice audio, system updates and outside services. At 100, the initial join wave alone sent 4.23 MB. This is a short Windows loopback test. It cannot establish sustained Linux performance, available Lightsail CPU burst credits, internet latency or actual billed traffic.

## Hosted follow-up on December 17

See [the deployment notes](../../server/warcamp/README.md) and [measurements](../../server/warcamp/benchmarks.json). Both temporary hosts were removed. Keep the public cap at eight.
