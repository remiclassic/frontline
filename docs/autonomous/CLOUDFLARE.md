# Frontline Cloudflare Realtime staging

The Frontline domain owner's Cloudflare account has a metered Realtime subscription. Both Serverless SFU and TURN Server use the name frontline-ascendant-staging. No DNS updates are required.

From the repository root on the original Windows account run `pwsh -NoProfile -File tools/cloudflare-check.ps1`. This creates an empty session and a temporary TURN credential. The live smoke check returned 201 for both. Keys are Windows user encrypted at %LOCALAPPDATA%\FrontlineRTC-staging57.dpapi. Keep the vault off source control. Losing the Windows profile requires reissuing the credentials. Disable the apps or rotate keys in Cloudflare Realtime if compromised.

Backend secrets are CF_SFU_ID, CF_SFU_SECRET, CF_TURN_ID and CF_TURN_SECRET. Never put these in client variables, public builds or community host packages. The private server requires BIND_HOST=127.0.0.1 and CF_REALTIME_STAGE=1. CF_STAGE_OWNERS is a comma-separated set of allowed official account IDs. CF_STAGE_GRANTS defaults to zero and allows at most 16 issuance attempts per process. Only authenticated private camp seats may request stageIce. Credentials expire after 300 seconds. Restart resets the counter. This does not enforce a traffic or cost ceiling.

The public release still uses existing voice. The staging client negotiates Cloudflare audio over the authenticated voice socket. The backend owns the SFU session and track identifiers, evaluates current social, faction, proximity and radio rules and closes revoked tracks. The browser applies gain, panning, filtering and individual mute controls. No track is required to play. A failed media connection shuts down voice independently. Only private browser practice requests TURN. Official game traffic stays on its game socket.

## Deployment boundary

Use the same Node modules on Fly, a GameLift process or a standalone operator host. The game sends no provider secrets to browsers. Supply environment secrets at process startup outside any public image or release archive. A community operator needs their own Realtime account and keys. Never copy official credentials to an operator. Set COMMUNITY_SFU=1 there. The private practice relay uses the authenticated central signaling service.

For isolated loopback use CF_REALTIME_STAGE=1 with BIND_HOST=127.0.0.1, CF_STAGE_OWNERS, CF_STAGE_GRANTS, CF_SFU=1 and LOCAL_PEERS=1. Never run independently budgeted staging processes against the fleet account. Set the shared coordinator variables below on any staging worker using that account. Start with the owner allowlist. CF_ALLOW_AUTHENTICATED=1 broadens eligibility and must stay off for private staging. CF_SFU=1 enables SFU negotiation. ENABLE_PRIVATE_PEERS=1 admits private practice rooms. CF_STAGE_GRANTS remains an explicit credential issuance ceiling per process even in managed mode. Managed mode supports at most 10,000 grants per process. No hosting service is provisioned by these flags. No public flags were changed.

## Shared usage coordinator

Use **one database per Cloudflare billing account** for all regions. Run Node 24 on a private machine with durable local storage. Set CF_LEDGER_FILE to an absolute path inside an operator-only directory and CF_USAGE_KEY to a random secret of at least 32 characters. Initialize once with the fleet stopped. Record the current combined month-to-date GB from Cloudflare before admitting users. Replace 12.5 and YYYY-MM with actual values in the current UTC month.

```
node server/live/rtcLedger.mjs init
node server/live/rtcLedger.mjs report YYYY-MM 12.5
node server/live/rtcLedger.mjs serve
```

The service listens on 127.0.0.1 port 45880 by default (CF_LEDGER_PORT). Provide private HTTPS ingress with access limited to your workers. Set CF_REALTIME_MODE=managed, CF_USAGE_URL to that HTTPS origin with no path and CF_USAGE_KEY to the same secret on every worker. Only 127.0.0.1 permits HTTP. The worker API accepts status and reservation POSTs on /v1/rtc. Keep these settings out of browsers, community distributions and logs. Region labels come from FLY_REGION or AWS_REGION. Player and session names in the ledger are keyed hashes. Protect the ledger, backups and generated dashboards as private data.

All processes on the coordinator host serialize reservations using SQLite immediate transactions. Do not clone the database across regions or use network filesystems. Missing database files require explicit initialization. Use SQLite-consistent backups, keep workers stopped during recovery and reconcile against provider totals before resuming. This is a single availability dependency. Missing configuration, failed requests or worker snapshots four seconds old block managed grants and trigger shutdown. No per-region file takes over.

Run operator commands on the coordinator host with the same CF_LEDGER_FILE. Each control replaces the prior mode across the fleet. Use off to disable both services. Switching to normal leaves monthly thresholds in effect. Dashboard writes a new private HTML file with monthly, daily, regional and top player and session graphs. Regenerate under a new filename to refresh.

```
node server/live/rtcLedger.mjs status
node server/live/rtcLedger.mjs dashboard private-usage.html
node server/live/rtcLedger.mjs control off
node server/live/rtcLedger.mjs control stopTURN
node server/live/rtcLedger.mjs control stopSFU
node server/live/rtcLedger.mjs control normal
```

## Usage and shutdown

Use OPS_PORT on loopback for /stats. The following optional commands apply to a single worker only. Local controls may further restrict access and cannot restore access denied centrally. Set CF_CONTROL_FILE before these commands. The first file creation defaults to stopped unless the command explicitly resumes. Missing or malformed configured controls fail closed. Keep the file writable only by the operator.

```
node tools/rtc-control.mjs stop
node tools/rtc-control.mjs report 12.5
node tools/rtc-control.mjs resume
node tools/rtc-control.mjs turn off
node tools/rtc-control.mjs sfu off
```

Replace 12.5 with observed combined month-to-date GB. Use turn on and sfu on to clear individual stops. CF_EMERGENCY=1 overrides the file. Stop blocks grants, tells connected voice clients to stop, closes SFU tracks, requests revocation of known TURN usernames and ends relay-dependent practice rooms. A direct session without a relay grant can continue. Provider responses and already allocated flows may lag. Revocation handles are process-local. Restart loses them. In an incident disable provider credentials at Cloudflare as well.

| UTC monthly high water | Action |
|---|---|
| 500 GB | Operator log warning and dashboard threshold |
| 700 GB | Investigation warning and one active speaker per listener |
| 800 GB | Refuse new relay grants for rooms with four or more seats in the roster |
| 900 GB | Refuse new gameplay relay grants |
| 950 GB | Stop SFU and TURN, including pending and known relay sessions |

Estimates assume 96 kbps per subscribed track and 2 Mbps over each five-minute TURN credential lifetime. Each grant adds 0.075 GB plus an equal temporary margin for outstanding allocations. These assumptions do not police actual relay throughput. A report carries forward local traffic since the previous observation. The optional CF_ANALYTICS_ACCOUNT and read-only CF_ANALYTICS_TOKEN query account-level TURN egress every five minutes via [Cloudflare GraphQL](https://developers.cloudflare.com/realtime/turn/analytics/). No account analytics token was provisioned. Report combined SFU, TURN and MoQ totals manually. Dashboard percentages use recent client route reports and are advisory.

Provision a dedicated API token in Cloudflare with **Account → Account Analytics → Read** scoped to the single billing account. Set CF_ANALYTICS_ACCOUNT to its account ID and CF_ANALYTICS_TOKEN to that token on the coordinator only. No DNS or edit permissions are needed. TURN egress from callsTurnUsageAdaptiveGroups is a lower bound. Use the report command repeatedly with current combined [shared usage](https://developers.cloudflare.com/realtime/sfu/platform/pricing/) including SFU and MoQ. The ledger retains the largest observed totals and keeps estimated reservations since the previous increasing observation. Declining reports cannot reset a tier. UTC rollover carries overlapping grants forward.

Managed SFU reserves 30 seconds per subscription set, renewing five seconds early. Unused and ambiguous grants remain charged. Active TURN counts reflect unexpired credentials reserved, including potentially unused grants. These estimates can overcount routine traffic and undercount unusually high throughput. They cannot guarantee a zero bill. The dashboard uses aggregate reservations, while active stream counts and route percentages in /stats describe that worker. No automatic scaling, DNS change, GameLift deployment or production cutover occurred.

## Verification

See [real SFU browser measurements](SFU_BROWSER.md) and [private gameplay](PEER_HOSTING.md). The relay smoke in tools/turn-browser.ps1 verified relay-only candidates in two Chrome contexts and two HTTP 204 revocations. The 100-socket transport benchmark in server/live/rtcBench.mjs used 24 synthetic senders, 400 listener streams and a simulated provider. Its 10-second off, legacy and SFU samples measured 0.62%, 29.38% and 2.03% of a core, 52.07, 63.17 and 59.19 MiB RSS and 0, 25.28 and 1.73 Mbps server outbound. It excludes battlefield simulation and provider media. It cannot establish 100-player game capacity.

Cloudflare checkout included 1,000 GB monthly shared between SFU, TURN and MoQ and USD 0.05 per extra GB. Other products have separate usage rates. Billing continues until cancelled in account billing. No provider hard limit was shown.

