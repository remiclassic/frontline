# Frontline multiplayer staging handoff · 17 December 2026

**Decision — retain Fly and the eight-seat public limit.** This build is for local QA. Nothing here authorizes an AWS purchase or changes public DNS, accounts, matchmaking or Captain saves.

## Try it locally

Extract tmp/frontline-local-alpha.zip with Node 24 installed. Double-click Start Frontline.cmd. Open http://127.0.0.1:44701/ and http://127.0.0.1:44702/ in separate tabs. Each port supplies a separate test identity. Choose Play → Live → Join shared Warcamp, create a direct private server and join by code in the second tab. Start the match when ready. Ports 44703 and 44704 provide two more players. Keep the launcher open and the host active. This isolated edition omits paid services, public accounts and some optional assets. It runs on one computer. For a web deployment players need only a compatible browser.

## Coverage

| Environment | Implemented | Evidence and limits |
|---|---|---|
| Solo | Existing offline path retained | Client regression suite passed |
| Browser battles | 35 competitive maps for team deathmatch and Wild Hunt. 478 generated choices across 55 locations and 20 modes, 397 opposing-team choices | Three rendered Chrome clients on Castle Siege. Separate brief 4, 8, 12 and 16 client worker and WebRTC trials without rendering. 12 and 16 limited to experimental Green Valley and Dust team deathmatch |
| Browser adventures | 57 route missions, branching campaign battles, reserves and supplies within the room, dispatches and mountain hunts | D04 rendered takeover and branch tests. No durable rewards, narrative dialogue or puzzles. No comprehensive raid, custom training or exploration playthrough |
| Community | Existing independent Node servers, shared media accounting through trusted services | No privileged provider keys in community downloads. A sustained 100-person community match remains unverified |
| Official Warcamp, adventures and battlefields | Single-region GameLift candidate using existing authoritative simulation, one session per process, two ports per machine, up to eight seats per session | Same-process parties and existing rooms. No cross-process party transfer, durable restoration of running battles or hosted capacity claim |
| FlexMatch | Restricted two-team queue for 1–4 per side, status and cancellation | No real placement yet. No ranked play, party tickets or backfill |
| Voice | Independent Cloudflare transport, optional permission-based preparation and legacy comparison harness | Real provider baseline was brief. Long local comparisons do not measure public relay performance |
| Mobile | Browser diagnostics and reproducible [device checklist](MOBILE_AND_SUSTAINED.md) | Emulation only. Physical Wi-Fi, cellular handover, Bluetooth, thermal and battery testing remain open |

## Recovery and metering

[Host migration](PEER_HOSTING.md) keeps the simulated world in surviving browsers using ordered input increments. In the packaged three-client test a guest recovered between ticks 162 and 176. After host departure the successor advanced two ticks from a matching checksum, score and inventory. A vanished unreplicated tail, divergent engines, a full journal or losing every participant can still end or roll back practice. The checksum samples state. Exercise each destruction, mounted player, encounter and loot case before claiming lossless recovery.

[Central metering](CLOUDFLARE.md) uses one durable coordinator for every region. Six processes contended for the final allocation in local testing. Tests include shutdown, restart and UTC rollover. Set the shared opening balance before admission. At 500 GB notify operators, at 700 investigate, at 800 restrict intensive TURN, at 900 block new nonessential gameplay relay and at 950 stop nonessential media and relay. Reconcile the combined provider figure manually alongside automated TURN readings. Reporting delay, existing grants and unobserved traffic can exceed estimates. Alerts require a monitored destination. Never distribute the service key to untrusted operators.

## Verification and release gates

All 4,042 client tests and 307 combined live, community and GameLift Node tests passed. Type checking, Go adapter tests, template lint, default and fleet-flagged web builds passed. The private TLS fixture covered identity rejection, admission, reconnect and release. A network-isolated Amazon Linux 2023 container installed the Linux archive, checked a bad port, served health and drained. It did not register with AWS. See [sustained results](DEC17_CAPACITY.md) and [voice measurements](MOBILE_AND_SUSTAINED.md).

1. Follow the [infrastructure guide](../../server/gamelift/infra/README.md) with a scoped QA role in us-east-1, private S3 bucket, approved CIDR, staging origin, test Captain owners, budget recipient, authorized hours and named cleanup owner. Inject credentials through trusted server configuration. Supply a durable private HTTPS coordinator, the combined starting usage and account-scoped Cloudflare Account Analytics Read for automated TURN reporting.
2. Keep admission closed until the alarms, cap, approved identities, region and rollback client are verified. Check real TLS, placement, cancellation, two simultaneous games, reconnection, saves, moderation, draining and interrupted matches. Exercise new host recovery over real TURN. Verify media shutdown leaves gameplay available.
3. Resolve cross-process invitations, session recovery, remaining practice gaps and physical-device tests. Repeat isolated combat with voice variants, different networks and rendered players. Review actual compute and egress before raising any cap.
4. Follow the [cutover procedure](../../server/gamelift/README.md) for an approved cohort only. For rollback close new allocations, serve the previous unflagged Fly client, drain accepted games, verify a Captain on a second browser and check resource deletion and billing. The optional HTTP 503 fallback applies only to fresh Warcamp requests. Keep Fly until replacement and rollback have both been demonstrated.

## Planning cost in USD

At the [regional GameLift rate](https://pricing.us-east-1.amazonaws.com/offers/v1.0/aws/AmazonGameLift/current/us-east-1/index.json) of $0.109 per Linux c6i.large hour, 200 hours cost $21.80. Allowing $5 for other AWS services gives $26.80 additional per month. A continuous 730-hour month would cost $79.57 for compute alone. Existing Fly and Supabase charges continue. Cloudflare targets $0 within the shared 1,000 GB allowance and charges $0.05 per additional GB under the current subscription. Neither the application thresholds nor AWS budget alerts enforce a hard billing limit.

