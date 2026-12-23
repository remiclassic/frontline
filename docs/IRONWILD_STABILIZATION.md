# Warcamp V4.1 and V5 stabilization review

Development only. V6 remains on hold. The production room and reward switches are unchanged. The new expedition host accepts only loopback development clients. No deployment or database migration was performed.

## Reproduce the review

Run `node tools/living-lab.mjs` and `node tools/warcamp-expedition.mjs` in separate terminals from the project root. Use the [expedition link](http://127.0.0.1:35183/play.html?camp&living&region&traverse&mastery&gateQA&hunt&huntQA&frontierQA&prepareHud&frameGuard&gpu&notouch) in two separate browser profiles. The room checkpoint is tmp/warcamp-expedition.mastery. For the [solo build](http://127.0.0.1:35183/play.html?camp&living&region&traverse&mastery&frontier&prepareHud&frameGuard&gpu&notouch) only the game server is required. Replace gpu with webgl for WebGL2. Remove frameGuard for the ordinary animation clock. These URLs use the existing game and inventory. Shared trials cannot issue persistent personal rewards.

## Five regressions

| Test | Change |
|---|---|
| windmill | Moved the Academy annex palisade 0.8 m inward, aligned both art variants and split the 23 m collider into one-metre sections. The swept rotor and walking routes pass. |
| mobileGrove | Reset detail-band history on quality changes and discontinuous camera jumps. Preserve ordinary transition hysteresis. |
| meadowVisibility | Restored two displaced Green Valley broadleaves outside the east clearing, including physical trunks. The original counts, no rejected visible crowns and fewer than 40 draws remain required. |
| movementCamera | Start free look at the collision-swept distance when the camera boom is uninitialized. The failure had been intermittent. |
| lootEffectsView | Supplied terrain and collision ground to the academy test fixture. The actual range, loadout and inventory assertions remain unchanged. |

[Full suite](../output/living-stable/suite.txt) covered 4,943 passing tests and six skips across 639 files. [Server checks](../output/living-stable/room.txt) passed 29 of 29. The optional frame clock was added afterward. Its [focused rerun](../output/living-stable/final-checks.txt) passed all 32 tests in six files. [TypeScript and local build](../output/living-stable/status.txt) passed. The release asset scan found none of the sampled experimental strings.

## Multiplayer changes and limits

The existing regional host now accepts the mastery option. It integrates steering at 30 Hz, replicates positions within 48 m, suppresses identical snapshots between heartbeats, validates timed interactions and stores dry return points. The original vertical course and non-expedition rooms retain separate handshakes. The shared geometry includes oriented footprints, cylinders and the northern grotto. Regenerate the expedition data only after a geometry review with BAKE_EXPEDITION set to 1 when running tests/expeditionSurvey.test.ts.

- [Two-client hunt recording](../output/living-v5/hunt-mastery-gpu-final.mp4) and [state log](../output/living-v5/hunt-mastery-gpu-final.json). Two Chrome contexts reported victory at Crown Gate. The two seats ended at action sequences 11 and 4 and received zero grants. The observer checked the companion's attack and direction. Combat cues follow accepted actions. Class changes, facing, pitch, grips, strike timing and remote weapon poses use the existing character rig.
- [Rider](../output/living-v5/party-rider.mp4) and [observer](../output/living-v5/party-watcher.mp4). One saddle lease, shared acceleration and stamina rules, remote seat placement and parking. These recordings are silent. The server also tests simultaneous claims, disconnection, casting and catch races.
- [Climb and flight](../output/living-v41/expedition-path.json), [ridge and slide](../output/living-v41/shared-ridge-gpu-probe.json) and [river, dive and cave](../output/living-v41/shared-dive-gpu-probe.json). These routes used one browser connected to the private host. No position resets were required in the successful runs. The server recorded the flower press, cairn, submerged arch, ledger and three timed chimes. The cave route checked that no solo keepsakes were added. The recorded routes use normal controls.
- [Shared discovery and migration tests](../server/live/frontierActions.test.mjs) include a seeded socket fixture. Host handoff here means a new epoch on the same service. There is no production account clearance or multi-machine failover evidence.

The server uses sampled terrain and static geometry. Moving supports, arbitrary climbable faces, per-client weather and wind, personal cosmetics and every field journal entry are not fully authoritative. The host models the surveyed launch faces and slopes and uses clear-weather thermal strength. Physical phones, controllers and separate computers remain unverified. Re-test these before a release decision.

## Frame pacing

[Benchmark runs](../output/living-stable/benchmark.txt) · [Raw timings](../output/living-v5/perf/bench.csv) · [Long frames](../output/living-v5/perf/stalls.csv)

High quality at 960 × 540 with adaptive quality and dynamic resolution off. The route uses the south road in both directions. The first interaction now warms the opaque, full-size button behind the loader and prepares the stag geometry. On the first matched repair run, combined first-pass callback peaks changed from 114.1 to 25.5 ms on WebGPU and from 116.9 to 30.2 ms on WebGL2. Combined repeat peaks were 23.4 and 39.5 ms. These are callback intervals, not measured display presentation times.

The later matrix varied sharply. Combined first/repeat maxima reached 140.4/25.5 ms on WebGPU and 50.3/41.3 ms on WebGL2. Even the V4-only WebGL2 first pass reached 168.4 ms. The moving expedition guest reached 96.3/137.1 ms on WebGPU and 59.9/43.5 ms on WebGL2. Waiting clients during a second local browser startup experienced up to 2.73 s on WebGPU and 10.68 s on WebGL2 in that expedition run. The receiving window includes peer loading and GPU contention. Neither splitting WebGPU compilation nor stacking another render queue improved the result reliably. Neither change was kept.

[Four-hour WebGPU log](../output/living-v5/endurance/desktop-240-stable-endurance.json) · [Two-hour checkpoint](../output/living-v5/endurance/desktop-240-stable-at-120.json) · [GPU samples](../output/living-v5/endurance/desktop-240-stable-gpu.csv)

The continuous 14,426-second walk completed without page errors or GPU device loss. It recorded 1,082,175 browser frame callbacks and 694,566 observed scene submissions. Gaps over 100 ms numbered 10,815 and 10,818 respectively. The longest reached 981.2 ms. Renderer memory medians held near 548 MB with 90 textures. The later three hours each had a median ten-second window draw p95 around 17.6 ms but frequent half-second gaps. This is a failed pacing check despite stable resource counts.

A subsequent [blank Chrome page](../output/living-stable/blank.json) also lost 19 animation callbacks for more than 100 ms in 25 seconds. In [Warcamp](../output/living-stable/gpu.json) the independent 10 ms timer and worker had no gaps over 80 ms, while the animation callback paused 22 times. The exact OS, browser or display cause remains unknown. The blank page explains why a game-only profiler cannot determine the cause of every gap.

The development-only frameGuard option schedules normal game updates when the visible roaming scene receives no frame for 44 ms. It cancels the timer when rendering resumes or the player leaves active play. It never submits a replacement GPU draw. A direct timer-driven render experiment caused more short stalls and was removed. [WebGPU control](../output/living-stable/gpu-before.json) and [guarded run](../output/living-stable/gpu-guard2.json) measured a drop from 22 to zero game-update gaps over 100 ms in 25 seconds. The [WebGL2 run](../output/living-stable/gl-guard2.json) had one. Scene submissions still paused on both. These results apply to headless Chrome on one Windows laptop.

The [guarded 625.8-second route](../output/living-v5/endurance/desktop-10-stable-guard-endurance.json) logged 39,726 camp updates and 36,224 observed draws. All five update gaps above 100 ms were in the second ten-second window around cooking and salvage, with a 525.9 ms maximum. Draw gaps above 100 ms numbered 257 with a maximum of 585.4 ms. No page errors or GPU losses were reported. Input automation used ordinary controls with earlier key release and corrective walking for delayed browser input. This is a separate short run, not a repeat of the entire four-hour test. The four-hour data predates the optional clock. No physical screen presentation rate was measured. Keep the fallback experimental until desktop, mobile and controller playtests can assess control while presentation is delayed.

[Previous field guide](IRONWILD_V5.md) · [Preserved roadmap](IRONWILD_V4_PLAN.md)
