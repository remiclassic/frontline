# Frontline GameLift deployment

SDK 5.6.1 requires ProcessReady before GetComputeCertificate. A placement received during TLS startup waits for the initial game heartbeat. The installer skips executable files and only requests elevated chmod for the packaged executables if the managed installation account cannot set the required mode.

No AWS credentials, private certs, database service credentials or paid resources belong in either archive. Do not upload a live save, production signing key or operator key to the community host.

## Boundary and capacity

- A managed Linux process starts one adapter and one Node process. The Go SDK registers the port before requesting TLS. Initial health and placement wait for the authenticated listener pulse. The adapter validates the build, reports health, activates a GameLift game session, validates reservations against the current game and player, handles removal, and drains the game on termination. It expires a vacant active session after three minutes. One process is dedicated to one GameLift session. Two processes on distinct ports share a machine by default.
- The fleet holds at most eight players per session. Warcamp, private parties, stories, dungeons, raids and ordinary matches reuse existing Node rooms inside the same process. This first region does not transfer a party across fleet processes. A player or a party in a different camp may not be able to use a code on this process. Hosted play still needs cross-process routing, coordinated operators, and persistent checkpoints before a cutover.
- The restricted FlexMatch path places two equal teams of one to four in a separate process. The matchmaker roster uses SHA-256 of the verified owner and Captain identifiers. The same allocation order determines battlefield sides. The worker waits for the entire match before starting. No public ranked play, acceptance, backfill, party matchmaking or large-rule expansion has been enabled.
- Browser traffic goes directly to TLS WebSockets at the allocated DNS name and port. The game uses the returned player session ID only in the authenticated hello. It never goes in a URL. The game renews an existing socket reservation in memory on a reconnect within the grace window. A process exit loses live simulation state. No per-frame proxy, public REST server on the game port or automatic paid fallback is required.
- Voice remains a separate path. Cloudflare is independent of the host provider. Leave managed Cloudflare off until the shared ledger is available over private HTTPS. Set its service URL, dedicated server key and operator controls on the backend only. Without deployment secrets, online journal writes and synchronized cross-process features are not release-ready. Supabase remains the identity and save authority.

## Reproduce locally

Run from the workspace root with Node 24, Python 3, Go 1.27.5 and the server dependencies installed. Build generated game files in a separate checkout if a benchmark is running. Keep temporary archives outside the website.

```sh
node server/live/build.mjs
npm ci --prefix server/gamelift --ignore-scripts
(cd server/gamelift && go test ./... && CGO_ENABLED=0 GOOS=linux GOARCH=amd64 go build -trimpath -o ../../tmp/frontline-lifecycle .)
node --test server/gamelift/allocator.test.mjs server/gamelift/infra/qa.test.mjs
node server/gamelift/integration.mjs
curl -fsSL https://nodejs.org/dist/v24.24.0/node-v24.24.0-linux-x64.tar.xz -o tmp/node24linux.tar.xz
python server/gamelift/package.py
node server/gamelift/infra/qa.mjs > tmp/gamelift-release/qa.json
```

The package script checks the Node archive digest, runtime architecture and WebSocket version. The local integration test requires OpenSSL on PATH or an OPENSSL executable path, creates a temporary loopback certificate, and uses synthetic accounts and a stub lifecycle service. The Go tests use a fake SDK gateway. No local result qualifies as a hosted AWS result.

## Production and rollback

Generate the production template with node server/gamelift/infra/launch.mjs. Keep the same release label for the fleet, allocator and VITE_FLEET_BUILD. Set VITE_FLEET_ALLOCATOR from the stack output, including /qa/allocate. The stage name remains constant across tester and public access. Leave VITE_FLEXMATCH unset for in-game queueing. The fleet reads /frontline/live/config through its instance role. Keep both ZIP files under a unique release prefix in private S3.

1. Start with Audience=testers and the approved tester CIDR. Verify two real browser sessions, shared play, audio, reconnection and rewards. Check the capacity controller and the voice meter before opening public access.
2. Review a change set for Audience=public. Never replace a serving fleet during a permissions update. Publish the tested Pages game bundle and preserve the homepage and CNAME.
3. For a web regression, restore the previous compatible Pages assets using a new commit. For a backend regression, close admission, wait for active sessions to drain, scale to zero and restore the last tested AWS package and matching web build. Keep the voice ledger, save database and writer credentials. With a single fleet quota, backend replacement can require downtime. For the first release with no earlier AWS public version, disable official joining while repairing the deployment.
4. Verify two fresh joins after recovery. Check the fleet creation date before a rollback. The controller closes new admissions at 30 days and permits active games to drain. Budget alerts cannot stop charges.

## Regional cost model

US East (N. Virginia) on-demand Linux, USD. The [AWS regional catalog](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonGameLift/current/us-east-1/index.json) returned these November 10, 2026 rates during preparation. Recheck availability and rates before any deployment. [GameLift pricing](https://aws.amazon.com/gamelift/servers/pricing/) lists included transfer on generation 6 and newer. This applies to eligible GameLift traffic, not Cloudflare or the other services.

| Family | Per hour | 730 hours |
|---|---:|---:|
| c6i.large | 0.1090 | 79.57 |
| c7i.large | 0.1140 | 83.22 |
| c8i.large | 0.1193 | 87.09 |
| c6g.large | 0.0880 | 64.24 |
| c7g.large | 0.0940 | 68.62 |
| c8g.large | 0.1030 | 75.19 |

The present artifact targets amd64. The Arm prices require a new adapter, Node runtime and verification. At the c6i rate 200 instance hours cost $21.80. With a $5 target for other AWS charges that models $26.80 before taxes, existing services or overages. The $25 compute target buys about 229 hours before ancillary costs. Neither the $30 planning target nor a budget alert stops charges. A maximum of one instance bounds instantaneous capacity only. No measured player-per-instance figure is available.



## Isolated capacity options

Production keeps the normal lifecycle invocation with port, build, usage endpoint and role. It forces the eight-seat ceiling even if a stray LARGE_MATCH_CAP value is present. For a private direct-admission rehearsal, use the three arguments `7400 <distinct-staging-build> qa-16` with a matching allocator `FLEET_TEST_CAP=16`, a specific QA_OWNERS list and MATCH_CONFIG unset. Choose one tier per process. Valid values are 4, 8, 12, 16, 24, 32, 48, 64, 80 and 100. Never repoint the public allocator or use the production fleet for this procedure. A client request cannot choose the tier. A different capacity requires a new matching process and allocator configuration.

Larger tiers count reservations. To exercise one room above eight, join the explicit large duel queue on Dust or Valley with modern compressed-delta clients. Legacy camp rooms, party membership, cooperative maps, small arenas and FlexMatch remain independently limited. The public directory still validates an eight-seat response. Large queue sizes are advertised on the socket welcome. Voice packet limits, squad sizes, worker slots, ID byte widths, assignment indexes and eight-attempt polling loops are not interchangeable seat counts. Do not change them by numerical search and replace. No above-eight objective, spectator, AI replacement or public deployment capability is implied.

A private test needs an exclusive instance allocation distinct from the public runtime and 195 minutes of measured play plus activation, transitions and cleanup. Zero active instances at one instant is insufficient to reserve this window. Before each tier, verify public capacity cannot be displaced, active plus pending plus terminating counts across all fleets fit the shared one-instance limit, and runtime and total transfer projections fit the remaining authorized budget. Stop at the first unmet condition. No extra instance is authorized by these options.


### Maintenance interlock

`maintenance.mjs` is an operator library, outside the public Lambda handler. No scheduler starts it. Running tests never changes AWS. It requires explicit authorization and a finite deadline. The allocator version containing the qaUntil condition must be deployed before any lease. Both the autoscaling demand mark and idle shutdown lock check that condition. The control record uses the existing fleet capacity key only. Social, community and RTC records are untouched.

The operator supplies a read-only preflight adapter that checks the deployed allocator version and autoscaling path, correct table and fleet, compatible isolated build, budget, authorization expiry, outstanding placements, one-instance exclusivity and eight-seat public limits. It must return false or throw for unknowns. The update adapter sends a DynamoDB UpdateItem using the supplied conditional input. The read adapter accepts GameLift DescribeFleetCapacity and DescribeGameSessions. No endpoint exposes operator updates.

Once authorized, new official placement requests receive MAINTENANCE. Existing battles remain connected. After ten minutes from recent placement demand and two consecutive empty observations, each stage receives a cancellation signal, deadline, owner and requested population. The workload adapter must enforce that signal, terminate only its own isolated workloads, collect measurements, and attest elapsed time, stability and completion before the next stage. Do not use a public allocator to start test sessions. Authorized windows must include drain and cleanup. Lease heartbeat runs every twenty seconds. Normal completion or a thrown error removes only the matching lease. If the operator process crashes, the allocator ignores the expired lock after ninety seconds. An expired lease alone does not terminate an orphaned QA process or shut down an AWS instance.

No real workload or expense adapter is wired to production. The shipped eight-seat production build cannot run these stages. This orchestration is tested with deterministic doubles and cannot be treated as a hosted capacity measurement.
