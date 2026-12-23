# Frontline Ascendant multiplayer alpha readiness

17 December 2026 · Private release candidate · No production cutover

## Decision

Invite two to four testers for a supervised rehearsal after deploying matching client and server builds in a private environment. Keep the public ceiling at eight per room and eight per official battlefield. Use two seats for Blackwake. Do not advertise 100-player service or unrestricted adventure parity. The existing public game does not include these candidate changes.

## Release risks

| Severity | Finding | Gate |
| --- | --- | --- |
| Critical for expansion | GameLift lifecycle code refuses sessions above eight. The live fleet has one slot and is also the fallback for real players. | Use an isolated private build and an exclusive maintenance window within the existing budget. Leave public admission at eight. Verify 16, 32, 64 and 100 in order with live monitoring and shutdown. |
| High | Independent domain registration used simulated DNS, a pinned test certificate and fixture accounts. | An external operator must demonstrate public TXT resolution, normal browser TLS, registration, listing, guild access, two-player play, renewal and revocation on their own machine and domain. |
| High | Checkpoint branch handling has server tests. No full two-device production recovery playthrough exists. | Interrupt each of story, route and Blackwake, reconnect on another device, promote a guest and verify both personal saves and official inventory remain intact. |
| High | An initial Chrome voice test received no packets. Later runs recovered. One concurrent load run took 16.48 and 16.99 seconds to join. | Repeat on separate hardware and networks, including first push and background/resume. Preserve a playable local camp. |
| High for mobile | No physical microphone, Bluetooth headset, phone or tablet was available. | Check permission denial, headset removal, privacy after reconnection, touch aiming, heat, battery, audio routing, landscape controls and app switching on real devices. |
| Medium | Dashboard aggregates live in process memory. Voluntary activity samples can be missed on disconnect or reload. | Review completeness after a rehearsal. Do not use these numbers for billing, progression, moderation or exact retention. |
| Medium | Smoother angle and velocity blending and speaking labels cover camp avatars. | Review mounted weapons, visible equipment, spectator poses, squad markers, packet loss and high-latency motion with human observers. |
| Medium | Campaign automation covers rules and selected outcomes. | Run full human playthroughs of alternative branches, raids, hunts, dungeon bosses and late rejoins. Verify tutorial comprehension without coaching. |

## Measured capacity

| Environment | Population | Observation | Recommended limit |
| --- | --- | --- | --- |
| Production Lightsail Warcamp | Two authenticated Chrome clients per candidate run | Most recent desktop welcomes at 2.805 and 2.750 s. Menus ready at 3.020 and 3.004 s. Touch emulation pair welcomed at 3.092 and 3.172 s. | Keep eight. Three seconds is not consistent. |
| Previous isolated Warcamp soak | 8, 32, 64, 100 simulated, one hour each | 11.99 Hz minimum average per client. 100 seats used 2.33 Mbps outbound. 64 seats increased median RSS by 56 MiB between the first and last ten minutes. | No sustained Lightsail-equivalent maximum established. |
| Local battlefield | Two Chrome contexts plus 98 synthetic WebSocket clients | Dust, two teams of 50. Both Chrome clients sent held controls, with 23 and 42 held packets. Each pilot sent at least 128 packets. Short exercise only. | Keep eight public. |
| Official GameLift | Zero running at check time | No new hosted large-session measurement. MAXIMUM 1, ACTIVE 0, DESIRED 0. | Keep eight. |
| Independent server package | Two Chrome contexts, isolated TLS host | Self-service, discovery, join, combat, return and revocation passed. | Start at two. Up to eight configured. |

### One-minute local Dust deathmatch runs

| Simulated players | Worker Hz | p99 worker step ms | CPU % of one core | Peak sampled MiB | Payload Mbps |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 16 | 30 | 1.47 | 5.75 | 169.13 | 1.45 |
| 32 | 30 | 2.22 | 9.16 | 171.77 | 4.26 |
| 64 | 30 | 2.60 | 11.14 | 175.11 | 13.16 |
| 100 | 29.3 | 4.23 | 15.73 | 199.73 | 18.79 |

All shooters fired. These Windows loopback tests shared the workstation with other tests. They exclude account authentication, TLS, media and internet latency. Worker time excludes much of the end-to-end path. They do not establish sustained capacity with AI, vehicles, projectile effects, destruction and abilities active at once. Earlier Warcamp data is in [the soak results](../server/warcamp/soak-2026-12-17.json). [Battlefield data and light-load AWS samples](alpha-capacity.json) include the raw measurements.

Production Lightsail samples from 17:10 through 17:25 local time averaged about 0.94% total CPU. Burst time rose from 504 to 586 seconds and the reported balance rose from 5.83% to 6.78%. The four network samples totaled 1.44 MB outbound and 1.38 MB inbound. They describe light traffic. The production host was not load-tested or resized. No new infrastructure or additional spending commitment was made. The $7 monthly plan, $85 target, Cloudflare safeguards and January 16, 2027 authorization review remain in place.

## Evidence and scope

- The server and community suite passed 327 tests. After guest-branch and feedback changes the focused server suite passed 24 tests. TypeScript and the candidate Vite build passed.
- Adventure regression passed 166 tests. The gated combat file ran separately and passed all 30 input-driven encounters. The journey tests covered 16 chapters and 12 dispatches. The map matrix checks launch, initial replay and guest promotion, not complete matches on every map. No assertion that every human choice or boss has been exercised across the network.
- The latest hosted Chrome rehearsal resumed The Ninth Bell, deployed, promoted the guest, restored proximity audio and returned without a GameLift request. First received packets arrived after 992 ms, 790 ms after simulated microphone recovery and 1,107 ms after returning. One active receiver was observed per push. The microphone was synthetic.
- The desktop and emulated-touch Blackwake run verified companion-to-Captain handoff and return. Browser tests used local candidate assets with authenticated QA accounts against the existing Warcamp. The new checkpoint and dashboard server code was tested separately in isolation.
- A separate registration fixture used the packaged dedicated server and two independent browser contexts. Guild membership, succession and credential expiry also have automated server tests. Public third-party DNS was not exercised.
- Practice remains separate from official inventory, XP and rewards. The account and Captain select a personal practice slot and a separate latest guest branch per adventure. Checkpoints are milestones, not live snapshots. The last guest checkpoint can be replaced by later guest play. An interrupted action since the last checkpoint may need replaying.

## First-session audit and rehearsal

| Journey | Expected action | Human observation needed |
| --- | --- | --- |
| Captain and camp | Create or select a Captain, link the account, enter Warcamp and use Live to open the menu. | Can a new player recognize local fallback, connection progress and human nameplates? |
| Voice and party | Open Voice, choose Listen or Enable mic, hold Talk or F9, then invite a friend or create a party. | Can both identify the speaker, mute and recover a disconnected headset? |
| Browser practice | Choose Create Game, activity, privacy and Copy invite link. Use Join by Code if necessary. | Can a guest distinguish a browser invite from an official party code and resume the guest branch? |
| Community | Review the server, privacy, rules and verification status. Choose Join. | Can a player explain why practice grants no permanent rewards? |
| Official | Use official Quick Play or create a party and launch an adventure. | Do players understand the startup wait, cancellation and eligible rewards? |
| Return | Leave practice or select Return to Warcamp. | Verify the same Captain, no duplicate slot, no stale playback and no official start for community play. |
| Feedback | Open Playtest in Live, submit a category, check acknowledgment, refresh or export diagnostics. | Verify accessibility and readability on a narrow screen. |

## Operations and privacy

The private operations page uses the existing loopback listener. The /alpha endpoint returns aggregate JSON. Keep it private. A process-random keyed digest deduplicates owners for up to seven previous days. Restarting clears that history. Counts roll at UTC midnight. A session is a socket, so a reconnect counts as a new session. Failure counts cover attempted admissions that closed before success. Disconnects count selected abnormal close codes. Crashes are self-reported. Participation counts are client reports, not a trusted match ledger.

Optional sampling is off by default. Exports contain a format version, connection time, estimated FPS, failed joins, microphone state, touch capability, WebRTC support and online state. The browser test verified the exact field list. No names, account tokens, device labels, chat, audio, URLs or free text are needed. The dashboard displays the fixed Warcamp plan. Variable GameLift usage, provider overages and actual invoices still require reconciliation.

## Release sequence

Back up checkpoint data, deploy a matched server and client privately, then run the two-device and independent-domain gates above. Keep existing production endpoints and the previous release intact. If a rehearsal loses progress, fails authorization or wakes GameLift for practice, stop the rollout, restore the prior client and server together, and preserve practice files for investigation. Never import practice data into the official journal.
