# CURRENT STATUS

Development is on local codex/multiplayer-marathon via a separate Git index. Live release at intake was 6cf5eab. Fly v53 is deployed and Pages 712b79e passed staged and public Chrome checks. Four private 100-seat probes passed, but authorization remains restricted to eight public seats. See OVERNIGHT_REPORT.md for the latest results. Earlier entries below are historical.


Checkpoint 7bffbee added parallel workers, visitor safeguards, voice and opposing field integration. Follow-up hardening and compatibility checks in progress. Pilot tests are isolated and unpublished.


Local checkpoints a75d112, 96f65ae and b2dd40c. Server passed 196 checks. No overnight deployment. See OVERNIGHT_REPORT for coverage.


Full reruns passed 4,016/4,016 client checks in 475 files (316.82s) and 200/200 server checks (49.18s). TypeScript and production build passed. Hosted release pending.


Local code checkpoints 428358e for queue fairness, story tests and concurrent matches, 87774dc for the sandbox storefront, 1772522 for cloud parent tracking. Hosted cap stays at eight.


Fly v51 deployed with local Docker to the same machine 8d991d9b0d04d8. Health passed with two workers, eight seats, protocol 1 and voice/pose 2. Two Chrome contexts opened the hosted game and voice sockets and were rejected without valid credentials. No authenticated hosted gameplay verified for this revision. GitHub Pages remains on aee33df. The tested client candidate is tmp/release51-final. No changes to billing plans, machine count, paid builders or real purchases. Existing hosting and bandwidth rates still apply.


Client candidate 29fd71e on codex/staged-multiplayer-v51 changes play.html and adds 31 gameplay assets over aee33df. No homepage or CNAME changes. No push. Clean Chrome loaded the release build to the Captain register without page errors. Signed-in hosted testing still pending.


December 17, 2026 — Published 29fd71e85473c89e2c10fd059837b84239cad433 via GitHub Pages run 49981034802 after a private hosted match passed. This supersedes prior staging and sign-in blockers. Fly v51 served both matches. Two dedicated Supabase QA accounts were created without email, with QA-only Windows user-protected credentials under LocalAppData/FrontlineQA-v51. No admin key is stored there. Each had one distinct Captain. Two fresh isolated Chrome sessions used password sign-in for QA, loaded the public play-BdjVlXgS.js client, chose Continue from cloud on revision 2, joined one private party and deployed opposing teams. Both received advancing snapshots and sent held movement inputs, then disconnected. The first harness check counted revisions instead of Captains. The corrected check uses the game's heads() function. No production game change was needed for that assertion. No physical device, email OTP, full battle outcome or large match claimed. Homepage and CNAME unchanged.


December 17 · Hybrid multiplayer candidate c5e33d8. See [release handoff](HYBRID_ALPHA.md) for current scope. Local only. Existing public eight-player limit remains. No public community directory, SQL release, new paid services, hosted testing or payments.


December 17 · Cloudflare SFU, browser practice and relay safeguards integrated on codex/multiplayer-marathon. Local candidate with real staging provider exchanges. Production still serves the existing public game. Retain Fly and the eight-seat cap. No AWS fleet exists from this work. Physical mobile, inter-network trials, full simulation checkpoint restore, central usage coordination and sustained full-scale matches remain outside the verified results.


## December 17 · private staging

See [GameLift and browser staging handoff](GAMELIFT_HANDOFF.md). Public Fly stays at eight. Highest near-target automated trial was 64 seats for 30 minutes at 29.94 Hz. No paid AWS resources were created.
