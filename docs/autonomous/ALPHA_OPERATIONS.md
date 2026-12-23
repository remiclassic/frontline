# Local alpha operations

Use a local development checkout. Build with `node server/live/build.mjs`, then run the normal server or a fixture. For synthetic accounts only, use the isolated `node tools/marathon-preview.mjs` and its four loopback client ports 44701–44704. Never distribute the preview as the public client.

## Operations console

Set `OPS_PORT=44900` before startup and open http://127.0.0.1:44900 on that machine. The console binds only to IPv4 loopback. Keep the port private. The JSON endpoint /stats returns aggregate counters without Captain names, account identifiers, credentials or microphone data. A foreign Host or Origin is rejected. The console is off by default. It is a process monitor and retains no long-term billing history.

| Control | Default | Effect |
|---|---|---|
| OFFICIAL_MATCH_LIMIT | existing worker and socket bounds | Positive integer limiting concurrent matches per process, including workers that are starting. Additional ready rooms wait. |
| CAMP_LIMIT | 8 | Public Warcamp capacity, can only be lowered |
| OFFICIAL_CONNECTION_LIMIT | 64 at standard cap | Lower the number of simultaneous game sockets. Voice uses separate sockets. |
| FIELD_WORKERS | 2 | Existing per-process battle worker pool. Keep the hosted setting unchanged. |
| VOICE_MAX_SPEAKERS | 4 | Per-listener limit from 1 to 4 |
| OPS_WARN_MBPS | unset | Display a warning when the five-second outbound rate exceeds this value |
| OPS_WARN_USD | unset | Warn on estimated monthly spend above this value |
| OPS_COMPUTE_USD | 3.69 | Assumed monthly machine charge |
| OPS_EGRESS_USD_GB | 0.02 | Assumed charge per decimal GB |

Budget notifications are advisory. No machine creation, paid scaling, or automatic cap increase occurs. Fly still uses suspension when idle. The console reports measured WebSocket bytes written including voice, without link-layer or provider overhead. UTC daily counters reset on restart. A short activity spike can inflate the continuous-use estimate. The lowest field tick rate is the change in authoritative tick over the last sampling interval. Waiting for reconnects can produce a low rate. Interrupted match counts cover server match exceptions, not process crashes.

## Boundaries

Public Warcamps on one process share authenticated identities and existing social relationships. The chooser filters ineligible rooms, counts reconnect reservations, and prioritizes friends and then guildmates. Private parties are excluded. Quick Play fills compatible waiting public infantry PvP or Team Deathmatch queues, excluding large experiments and story sessions. It does not take over an active seat. Results on the device are a display cache with no authority over rewards or ranking.

See [hybrid cost scenarios](HYBRID_COST.md), [mixed match findings](HOSTED_CAPACITY.md) and [CPU comparison](CPU_REVIEW.md). Public large access remains disabled. No paid topology, distributed matchmaking or cross-region failover has been provisioned.
