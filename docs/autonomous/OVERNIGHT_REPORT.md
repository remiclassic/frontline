# Multiplayer development report

Fly server v53 is healthy on one machine. The Pages release is 712b79e. Public rooms retain the eight-player cap. No new machines, remote builders, live transactions or homepage changes. Each status applies to the named checks. Untested scope prevents an overall completion percentage.

## Subsequent sustained checks

Both longer private 100-player matches with 100 voice sockets hit the automatic overload stop. Dust reached 213.1 seconds of simulation and Valley reached 2.9 seconds. **Keep eight public seats.** See [the mixed trial report](HOSTED_CAPACITY.md). The same-server public reconnect test passed with two Chrome clients. Two disk-backed campaign fixture journeys also recovered after four forced service restarts each. Re-forming a party and replaying the interrupted battle from deployment are still required. No public release followed these trials.

| Area | Prior estimate | Evidence and open checklist |
| --- | --- | --- |
| Captain accounts | 95% | 🟡 Partial. Two isolated Chrome clients preserved one Captain over seven simulated cloud revisions, offline play, both conflict choices and an edit during upload. Two real QA accounts restored a single cloud Captain apiece on fresh browsers. Public email delivery and conflicts across independent physical devices remain separate checks. |
| Battlefield | 85% | 🟡 Partial. Four isolated Chrome sessions played two concurrent matches, Green Valley Conquest and Wild Hunt. Each sent 42 or 43 forward-control packets. Machinery and specialist replication have automated coverage. Complete visual parity and sustained mobile play remain open. |
| Cooperative adventures | 85% | 🟢 Two complete automated journeys through 16 chapters and 12 dispatches won all 30 battles each using input controllers. Matching saves advanced together and a divergent visitor retained their own branch. Two authenticated Chrome sessions deployed to a shared story mission on Fly. No single uninterrupted two-human playthrough verified. |
| Competitive | 65% | 🟢 Implemented opposing operations. Agent exercised 397 map and mode combinations at startup with eight simulated seats. Enemy resource masking tested. Full matches, visibility restrictions and balance still need review. |
| Social | 70% | 🟡 Partial. Party queues, tactical messages, mute and block handling integrated. Persistent moderation and recovery after server restart remain open. |
| Infrastructure | 50% | 🟡 Partial. Two concurrent eight-seat local battlefield workers, queued third, reconnect and replacement tested. Two simultaneous real browser matches verified locally. Four follow-up private Fly trials passed the short 100-seat performance checks. Both local 50v50 battles finished with two real Chrome clients and 98 automated clients. Regional routing, failover and mixed-load public capacity remain open. |
| Store | 30% | 🟡 Partial. Local checkout, authenticated restore, replay, restart and refund verified. Provider integration and production entitlements remain open. |
| Voice | Unknown | 🟢 Relay deployed. Synthetic local Chrome audio, distance attenuation, mute, block and reconnect tested. See VOICE_CHAT_STATUS for channels and privacy controls. Private party and proximity playback verified with two Chrome sessions on Fly. An isolated local microphone meter, device picker, gain and saved browser mutes passed synthetic checks. Physical microphones and Bluetooth remain open. |

## December 17 follow-up release

- **Public release**. GitHub Pages reported 712b79e built. Two fresh Chrome profiles at https://frontlineascendant.com/play.html verified play-D_zY55Vc.js, restored one QA Captain apiece at revision 2, formed a private party and received 75 party and 65 proximity non-silent audio buffers. The local meter sent zero audio. Both players deployed to bell-fields, moved and fired (40 and 45 input packets), then disconnected. Fly health reported two workers and roomCap 8 with no largeCap.
- **100-seat combat**. Four [hosted tests](HOSTED_CAPACITY.md) on the existing machine recorded 140,000 ordered deliveries at 10 Hz, no skipped frames and no drops. Worker p99 was 19.75–26.52 ms and update gap p99 was 144–190 ms across the worst client processes. The short-probe thresholds are met. P99 ping peaks of 278 ms warrant longer testing across networks. These were private 35-second protocol runs. Public access remains at eight.
- **Rendering and voice**. Two local Chrome sessions with 98 active pilots agreed on the end of both full matches. Dust ended 121–85 after five minutes. Valley ended 150–92 after 8,358 ticks with 24 rotating synthetic speakers. Public-connection limits and long hosted voice performance still require separate review. The emulated touch smoke passed with no mic requests.
- **Story**. The [continuous automated replay](ADVENTURES.md) uses two sockets and actual combat workers with accelerated simulation and isolated authentication and storage. Both characters received credit for all 30 missions in each run. This does not establish that a pair of humans has played the whole game or recovered every save over the internet.
- **Release checks**. All 260 server tests and 4,025 client tests passed. The final microphone UI was added after the full client run and separately typechecked, built and tested in Chrome. Two staged clients restored their cloud Captains, verified the local meter sent no audio, decoded 75 party and 65 nearby audio buffers, and fired in the same cooperative mission. Desktop Chrome uses generated tones. No physical microphone was accessed.
- **Operations**. Fly version 53 uses image deployment-01MA1AFMCT92QHJSVBJKJGDVXQ. Pages commit 712b79e changes play.html and adds eight assets. Rollback references are Fly v52 image deployment-01MA18MNFH2Z5RVSG2BYF7DQJ7 and Pages 3475773. Drain sessions before server replacement. Source checkpoints 15256d8, 7d9b4f4 and 42eb9b6 on the local codex/multiplayer-marathon branch cover network and combat, campaign and sandbox, and voice respectively. Do not reset the working tree.
- **Next checks**. Review public admission and egress costs before any cap changes. Longer hosted mixed sessions need a new test allocation. Physical-device audio and touch, public edge capacity, persistent moderation beyond mutes and blocks, region failover and provider-backed purchases remain unverified or unfinished. The local shop uses synthetic keys and cannot grant live entitlements.

## Prior release 3475773 · public verification on December 17

Two clean Chrome sessions on the published play-QVFHHyv5.js each restored one revision-2 QA Captain. They formed a private party. The listener decoded 74 non-silent party frames and 64 proximity frames from synthetic audio. Both players entered bell-fields and sent 38 and 45 fire inputs. This verifies shared deployment and control, not mission completion.

To try it, open https://frontlineascendant.com/play.html in separate profiles with two accounts, continue from cloud, form a private party in camp and deploy together to the first Ninth Bell battle. Test party voice in camp with consenting players. Large queues are disabled.

Run `node tools/review-capacity.mjs docs/autonomous/hosted-trials.json` for the earlier offline performance check. A nonzero result is expected on this data. At 100 seats the optimized p99 gaps were 310 ms on Dust and up to 267 ms on Valley against a 200 ms target. Prioritize frame pacing, then repeat full rounds with voice and measure client render times. No tier may go public without owner review.

## December 17 release

- **Tests**. Client suite advanced from 4,016 to 4,024 passing tests at the last full client run. The final clean server suite passed 253/253, up from 200. Final TypeScript and browser compilation passed. Focused co-op, voice, queue and reconnect tests are included in TEST_RESULTS. QA uses synthetic media and two standalone test accounts.
- **Combat**. D08 now uses Pearl Sound on both sides and replicates the pier on arrival or reconnect. The 30 individual wins exercise ordinary controls through the authoritative game simulation. The test controllers use simulation knowledge and deterministic seeds. This does not measure typical player difficulty. Retests cover divergent story choices and reconnect during pending saves.
- **Capacity**. See [hosted measurements](HOSTED_CAPACITY.md), [raw readings](hosted-trials.json) and [deployment review](LARGE_ARENA_REVIEW.md). Local two-browser plus 98 automated participants completed a five-minute 50v50 match. Hosted 100-seat tests used protocol clients on a private tunnel, with no disconnects. At 10 Hz snapshots, payload fell to about 20 Mbps with simulation still at 30 Hz. RTT tails remain material. Public large queues remain disabled. No public connection settings changed.
- **Voice**. All seven channels exercised using synthetic sources in local Chrome. Private party and proximity audio verified on the hosted service. Roll-off, privacy checks, delayed-frame rejection, accessible hold controls, heartbeat timeout and four-speaker mixing for large rooms are covered separately. The tests did not open a physical microphone.
- **Operations**. Server image deployment-01MA18MNFH2Z5RVSG2BYF7DQJ7 uses the existing single Fly machine. Previous server v51 image deployment-01MA13C841RZ6E4J81RAS2YR8F and Pages 29fd71e are the rollback references. Drain before restarting. Keep the public cap at eight until owner review. Do not apply the review configuration to production by default.
- **Checkpoints**. Local source checkpoints fb3b38a, dacf90f, e9fc9e2, c909c95 and d046db1 cover the initial arena, voice, campaign, trial and reconnect work respectively. Release commit 3475773 changes play.html and adds 31 gameplay dependencies. Homepage and DNS files were preserved.

## Earlier verification history (superseded by the release above)

The initial clean server suite passed 185/185. Focused checks added since then overlap. The first client run passed 4,010 of 4,015. All five failures came from WildView assuming a roaming beast collection. Corrected pack selection and verified six focused cases including arena cleanup. See TEST_RESULTS for subsequent runs. No full human campaign or 100-person match has been verified.

The latest 60-second single-room loopback test delivered 90,000 snapshots to 100 automated sockets at 30 Hz. Nested changes reduced traffic from 31.70 to 22.62 Mbps. The earlier reference was 28.22 Mbps. RSS rose from 302 to 420 MiB across the two runs. Keep the eight-seat room cap. The 512 MiB shared host needs headroom for concurrent workers and separate voice connections. Additional machines, builder usage and outbound traffic could increase charges. No additional infrastructure approved here.

## Recovery and local verification

Local branch codex/multiplayer-marathon uses a separate index. 9359a6e captured scoped source, 7bffbee integrated workers, a75d112 added opposing operations and 96f65ae protected branch progress and voice revocation. These are source checkpoints within the existing project. Keep local assets and unrelated changes intact. Use git show on individual paths to compare or recover files. Previous server image for rollback is registry.fly.io/frontline-ascendant-live:deployment-01MA0ZXA9X4RT8VZQV7JT23MWH. Drain active matches before restarting the single machine.

Run npm.cmd --prefix server/live test then npm.cmd test -- --maxWorkers=4 from the repository root. Start node tools/marathon-preview.mjs locally after the server build. Open http://127.0.0.1:44701/ and http://127.0.0.1:44702/ in separate tabs. Choose Play, Live, Join shared Warcamp and Opposing teams. Compare objectives, movement and reconnect. Local identities are fixtures. Never publish preview tooling. For audio use Listen or the synthetic harness. Keep the microphone off during automation.

Prioritize final integrated tests, disposable hosted accounts and recovery validation. The relay and game server were released before the browser build. Verify public matches and solo play before widening capacity. See AUTHORITY, ADVENTURES, MULTIPLAYER_COMPATIBILITY, VOICE_CHAT_STATUS and PERFORMANCE_RESULTS for detailed limits.


Expanded server run passed 196/196 in 45.8 seconds. WildView recovery checkpoint b2dd40c. Voice v2 compatibility verified with synthetic clients and three routing checks.


Voice includes whisper, local and shout at 3, 20 and 50 world units plus party, squad, command and vehicle intercom. Position jumps temporarily suspend nearby audio. Plausible forged movement remains possible in camp. Blink tests used synthetic sources only. Build and TypeScript checks passed. Embedded PostgreSQL preserved choice and supply values through a local two-session resume. Fresh benchmark RSS includes simulated clients. Peak observed 425 MiB for 100 sockets, with 0.78 CPU cores across the combined local process over five seconds. No server-only capacity inference.

Further checkpoints 33364fd for relay compatibility, f77a38b for profiling, 4aca2e1 for jitter and local journal fixtures and ae5fc58 for camp position checks.


Full reruns passed 4,016/4,016 client checks in 475 files (316.82s) and 200/200 server checks (49.18s). TypeScript and production build passed. Hosted release pending.


## Hosted rollout and final verification

Fly v51 deployed with local Docker to the same machine 8d991d9b0d04d8. Health passed with two workers, eight seats, protocol 1 and voice/pose 2. Two Chrome contexts opened the hosted game and voice sockets and were rejected without valid credentials. Authenticated hosted gameplay subsequently passed on Pages 29fd71e. The tested client candidate is tmp/release51-final. No changes to billing plans, machine count, paid builders or real purchases. Existing hosting and bandwidth rates still apply.

Full rerun 4020/4020 client, 205/205 server and two further release checks. Typecheck and production compilation passed. Mobile emulation verified the first-person control panels, Fieldwork, Calls, voice selectors, joystick and pulse. A second session used desktop controls. Still outstanding are physical devices, genuine hosted accounts, voice under field load, complete unstaged campaign combat, durability after machine loss, commercial checkout and large human matches.

For local tests start node tools/marathon-preview.mjs in a fresh process. Run node tools/field-browser.mjs --four. Restart preview between runs to clear reserved seats, then run node tools/mobile-live-browser.mjs --pair. Run node tools/cloud-handoff-browser.mjs separately. Browser harnesses use playwright-core and installed Chrome. See SHOP_SANDBOX for payment simulation.


The browser release candidate is 29fd71e on codex/staged-multiplayer-v51. Only play.html and 31 added gameplay dependencies differ from aee33df. No changed existing assets, homepage or CNAME. A clean Chrome session reached the Captain register without page errors. Publication and authenticated gameplay verification completed on December 17. Source checkpoints include 1772522 for upload race handling, 3c89d66 for browser coverage and 11cd3b8 for touch controls.


December 17, 2026 — Published 29fd71e85473c89e2c10fd059837b84239cad433 via GitHub Pages run 49981034802 after a private hosted match passed. This supersedes prior staging and sign-in blockers. Fly v51 served both matches. Two dedicated Supabase QA accounts were created without email, with QA-only Windows user-protected credentials under LocalAppData/FrontlineQA-v51. No admin key is stored there. Each had one distinct Captain. Two fresh isolated Chrome sessions used password sign-in for QA, loaded the public play-BdjVlXgS.js client, chose Continue from cloud on revision 2, joined one private party and deployed opposing teams. Both received advancing snapshots and sent held movement inputs, then disconnected. The first harness check counted revisions instead of Captains. The corrected check uses the game's heads() function. No production game change was needed for that assertion. No physical device, email OTP, full battle outcome or large match claimed. Homepage and CNAME unchanged.
