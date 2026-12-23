# Ironwild Living World V3.2

Technical review of the existing Warcamp. The [V3.1 field guide and regional map](IRONWILD_V31.md) remain applicable. The [traversal audit and roadmap](IRONWILD_V4_PLAN.md) identifies the existing movement, animation, collision, network and terrain systems to extend. No boundary, art quality, progression or traversal change is authorized by this report.

## Reproducing the measurements

Start `node tools/living-lab.mjs`. The instrumented client uses the local development server on port 35183. Use only disposable browser profiles. For the production-format control keep the unmodified V3.1 build in `tmp/v31-review-build`. The test serves that directory locally on 35185. It does not connect to the deployed service. The Node practice room uses 35184. Run one harness at a time.

- Before runtime changes, run `python tools/region32.py base gpu/pair webgl/pair gpu/on webgl/on gpu/prod gpu/off gpu/onrec gpu/pairrec webgl/prod webgl/off webgl/onrec webgl/pairrec`.
- Repeat the first four conditions using `python tools/region32.py post gpu/pair webgl/pair gpu/on webgl/on`. This also reloads the solo clients using the same Chrome context.
- Generate [the benchmark table](../output/living-v32/bench.csv), [all recorded intervals over 100 ms](../output/living-v32/stalls.csv) and [slow graphics calls](../output/living-v32/slow-calls.csv) with `python tools/region32_report.py`. Prefixes distinguish the baseline and post-change runs. Each run has its own JSON file with frame, memory, position and event samples. Ignore the two early files prefixed “before”. A menu intercepted a return input in that discarded pilot.
- Use `python tools/region32.py trace gpu/pair webgl/on` for a separate Chrome timeline capture. Run `python tools/region32_trace.py trace-gpu-pair-join trace-webgl-on-turn` to extract stalls. A trace can be hundreds of MB. Keep it outside the benchmark timings. The WebGL diagnostic also ranks slow shaders into a temporary source archive. Rebuild against the original uncached client before updating the checked-in pack. Running the diagnostic with the pack enabled captures only the remaining misses.

Reference system — Intel Core i9-14900HX, RTX 4070 Laptop GPU, NVIDIA driver 32.0.16.1656, Intel UHD and Parsec virtual display present. Chrome, 960 × 540 viewport, High preset, automatic quality and dynamic resolution off, clear 14:00 start. Two-client cases use two isolated contexts on one machine. One client stays at spawn and the guest moves. Only the moving page is recorded in recording conditions. Regression jobs were excluded from the matrix. The site and simulation hooks remain enabled for measurement. Normal desktop activity and driver caches were not controlled at OS level.

Each condition starts a new Chrome profile with built-in game preparation. “First” is the first timed movement after boot, “repeat” the second walk within the same scene, “reload” a warmed browser reload and “leader” the stationary client's entire observation including guest startup. The second context can share browser GPU caches. These terms make no claim of a flushed OS or driver cache. Press S for five seconds then W for five seconds, with 300 ms after each release. The actual sampled seconds and coordinates capture missed frames and input delays. WebGL2 production and disabled controls reached z ≈ 41 and returned near z ≈ 19. They cannot be compared directly with the enabled path ending near z ≈ 26. Neither client count nor recording effects are isolated by one sample per cell. Use repeated randomized trials before attributing a throughput change.

Frame times are successive animation callback intervals. The game CPU, smoothed Living World CPU and available GPU timer report the most recent sample, which may lag the stall. Long-animation-frame scripts and driver calls can overlap. Avoid summing nested time. The network column is one client's cumulative JSON character difference between periodic samples, excluding transport overhead. Memory uses Chrome's approximate JS heap in decimal MB. It excludes driver allocations. Chrome trace events describe scheduled tasks inside Chrome. They cannot establish the source of every OS descheduling interval or GPU hardware queue delay.

## Findings and decisions

1. **GPU thread contention at join.** During [the WebGPU trace](../output/living-v32/trace-gpu-pair-join.json) a 992 ms leader gap overlapped 973.7 ms of WebGPU work on Chrome’s GPU thread and 11.1 ms of game work. The same client also stalled in the untraced recorded and unrecorded baselines. This reproduces a shared-process bottleneck. It does not prove that the historical 3.9 s and 8.2 s freezes had exactly this cause. Compiling every approach before its WebGPU draw produced a [1,464 ms gap](../output/living-v32/traceNew-gpu-pair-join.json). Removed that trial. Existing asynchronous preparation remains enabled.
2. **WebGL2 link checks.** The [first turn](../output/living-v32/trace-webgl-on-turn.json) blocked 617 ms on LINK_STATUS inside Three's direct draw path during a 645 ms frame. The existing Low pack was not being applied on High. The development-only High regional pack contains 36 measured shader pairs, about 42 kB compressed. The existing loader and primer check the Three revision, use KHR_parallel_shader_compile and match exact shader sources. Normal rendering owns used shaders. Unused programs and shaders are released at the end of preparation. Low and production behavior are unchanged.
3. **Residual delay.** With the pack, total slow program checks in the turn fell from 678 to 11 ms and during boot from 13,557 to 1,605 ms. Traced boot went from 28.3 to 30.3 s. The [686 ms worst frame](../output/living-v32/traceNew-webgl-on-turn.json) still included 649 ms of WebGL work on Chrome’s GPU thread. This is a reduction in synchronous main-thread waits only. An extra diagonal warmup produced a 662 ms gap and was removed. Keep the pack experimental. Re-evaluate cold startup on other GPUs before any public rollout.
4. **Remote rigs.** Three reconnections to the same seat created [four different roots](../output/living-v32/trace-gpu-pair-rejoin.json). After keeping hidden actors for up to 3.5 seconds, [one root served all four connections](../output/living-v32/traceNew-gpu-pair-rejoin.json). The room retains at most three dormant rigs and never lends one to a different seat. Explicit teardown clears both maps. A focused test verifies eviction and disposal. This change is limited to regional practice. Shared character geometry remains owned by the existing character systems.

## Authority boundaries

The Node and browser practice hosts now use [the same movement and reach rules](../server/live/regionGeometry.mjs). They advance toward movement targets at a bounded speed using a static survey, test terrain and blockers along the reach and require current object versions, seats, epochs and ownership. The Node checkpoint rejects a superseded writer before replacing its file. A stale guard after a hard crash can require operator recovery. The static survey still lacks dynamic and exact oriented collision. These practice poses are unsuitable for certifying V4 traversal.

The [private SQL candidate](../supabase/migrations/20261220220000_warcamp_settlement.sql) handles a limited south road participation receipt. A room lock, expected revision, unique requests, stage prerequisites and the existing official ledger protect a single transaction. Only the disposable [PGlite test](../server/live/warcampSettlement.check.mjs) enables credits. It exercises a forced ledger failure and rollback, two claimants, altered request reuse, old epochs, repeat receipts across rooms and role permissions. It does not prove an online account can reconnect and receive a real grant. No migration was deployed. No public client RPC grants rewards.

Shared state for a served meal or a repaired frame does not debit a player’s pack. Public rollout still needs a trusted session-to-Captain binding, complete inventory and recipe validation, wildlife and keepsake eligibility, dynamic object and quest validation, durable distributed failover and end-to-end recovery of official balances. Browser practice is inherently untrusted. Keep account grants off in both diagnostics.


## Timings on the reference laptop

The following measurements use the same unrecorded movement sequence. Values are mean / p95 / p99 / maximum in milliseconds. Coverage is one run per condition with one in-scene repeat. Each guest row measures the moving guest after both pages loaded. The leader's trace captures the additional startup contention.

| Run | V3.1 | V3.2 |
| --- | --- | --- |
| WebGPU solo first | 14.06 / 27.6 / 34.6 / 352 | 11.97 / 25.0 / 32.5 / 308.4 |
| WebGPU solo repeat | 13.22 / 27.1 / 30.5 / 34.6 | 14.06 / 28.6 / 35.1 / 49.5 |
| WebGPU guest first | 8.81 / 20.3 / 25.6 / 141.5 | 9.52 / 18.8 / 25.0 / 134.3 |
| WebGPU guest repeat | 7.50 / 16.5 / 21.8 / 25.8 | 9.69 / 22.5 / 32.6 / 48.1 |
| WebGL2 solo first | 28.27 / 37.3 / 53.1 / 353.4 | 20.32 / 32.7 / 38.3 / 216.4 |
| WebGL2 solo repeat | 23.97 / 33.3 / 37.2 / 56.7 | 16.30 / 21.8 / 25.3 / 41.2 |
| WebGL2 guest first | 29.75 / 45.3 / 58.7 / 224.9 | 32.82 / 48.9 / 66.1 / 211 |
| WebGL2 guest repeat | 29.87 / 47.5 / 59.8 / 65.7 | 33.16 / 51.6 / 60.2 / 71.9 |

WebGL2 solo startup went from 42.58 to 39.99 seconds, with slow LINK_STATUS time dropping from 20.56 to 2.14 seconds. Reload took 9.86 seconds with 26.2 ms p95. WebGPU solo startup went from 19.29 to 20.44 seconds. Reload took 19.40 seconds with 33.5 ms p95. No WebGPU device loss was reported by the matrix. The post-change WebGPU leader still had seven gaps over 100 ms including 1,112 ms during guest startup. WebGL2 leader had four, worst 220 ms.

The baseline WebGPU leader's largest pause was 1,294 ms unrecorded and 1,029 ms recorded. WebGL2 had 242 and 127 ms respectively. Solo recording repeats were sometimes faster than unrecorded runs. Variance and ordering prevent a meaningful estimate of recording overhead. Recording alone cannot explain the WebGPU join stall. Neither renderer demonstrated consistent target pacing. Test on two separate PCs and trace GPU driver work and OS scheduling before claiming the remaining delay is external.

## Multiplayer evidence

Both silent recordings use ordinary movement and interactions in the existing 3D Warcamp. No jump to coordinates, simulated state repair or inventory grant was used. The only forced interruptions are QA disconnects and host shutdowns. Same machine throughout.

- [Browser-hosted recording](../output/living-v32/browser-pair-webgl-b71abc.mp4) and [event history](../output/living-v32/browser-pair-webgl-b71abc.json). Two Chrome tabs used an ordered WebRTC data channel with local discovery, a Web Lock and a shared origin checkpoint. The late arrival received the first bell revision. A competing harvest resolved once. Both clients saw the meal, salvage and three repair steps. Closing the leader transferred authority to the guest at epoch 2. The guest dug and closed. A new tab restored the six changes at epoch 3. No grants. Requires the same Chrome profile and localhost QA origin. This does not validate internet signaling or cross-machine migration.
- [Dedicated recording](../output/living-v32/pair-webgl.mp4), [reconnect log](../output/living-v32/dedicated.log) and [state history](../output/living-v32/pair-webgl.json). Two Chrome contexts connected to the local Node Room. Disconnecting the guest socket after salvage preserved the four changed objects at epoch 1 on return. After the repairs the leader left. Restarting Node with the same file restored the five changes and the remaining client completed the dig. Closing a socket tests a clean transport loss. Packet loss, hard power loss and failover to a different server remain unverified.
- Run `python tools/browser-pair32.py webgl --video` or `python tools/region-pair31.py webgl --v32` separately. Both successful films use WebGL2. On WebGPU the first browser-hosted attempt reached synchronized bells but then one client failed to move after tab focus changed. The dedicated capture timed out on a screenshot. Input retries and focus settling were added to the harness. These failures remain distinct from the successful unrecorded WebGPU measurements.


## Sustained session and regressions

[Desktop endurance samples](../output/living-v32/desktop-endurance.json) were collected with `python tools/region32_endurance.py 30`. Fresh disposable Captain, WebGPU, 960 × 540, High preset, keyboard movement and normal menu input. The run included gathering, cooking, three repairs, opening the strongbox and digging, followed by repeated walks between z 28 and 87 with harvest attempts and weather cycling. No video capture, regression jobs or second client during this run. Combat and churn were separate tests. No 1, 2 or 4 hour session has been certified.

- Elapsed 1,812 seconds, 181 full sample windows of roughly ten seconds and 227,480 animation intervals. Weighted mean 7.96 ms. Median window p95 was 16.7 ms and median window p99 was 21.3 ms. These are window summaries, not pooled percentiles. Five gaps exceeded 100 ms, all in the first four minutes. Worst 348.3 ms. Last five minutes peaked at 22 ms. No reported device loss.
- Tracked renderer bytes ranged from 424.9 to 429.4 MB, including up to 222.8 MB textures and 204.2 MB geometry attributes. Near the crest with seven active sites, the geometry count went from 545 around minute 15 to 548 at the end. Programs and textures stayed at 217 and 85 over that interval. This is consistent with a plateau over this route. It cannot rule out slower leaks or account for all driver memory.
- DevTools JS heap ranged from 182 to 296 MB and ended at 208 MB. Its per-page measurements differ from the broader performance.memory estimate of 560 to 677 MB. DevTools saw 137–486 JS event listeners, ending at 205. Eight actor roots, 11 interaction items and ten loose objects persisted. Collider counts varied from 2,397 to 2,399. These counters do not enumerate every animation or sleeping physics allocation.
- TypeScript passed. Vite built 1,391 modules locally, warning about missing optional trailer media. Selected Vitest checks passed 758 with four skips across 110 files. Node passed 48 server checks. One additional isolated SQL check passed. No public migration or game deployment was performed.


## Input checks

The [Academy touch carry](../output/living-v32/touch-stone-carry.jpg) and [gamepad throw](../output/living-v32/pad-stone-thrown.jpg) used the existing rabbit from spawn. Both runs changed perspective, approached on foot, picked up a stone, moved with it and threw. Both lookouts entered investigation. The simulated standard pad used the left stick, both stick clicks for camera switching and Y to interact. Gamepad cooking used mouse selection and keyboard Escape in the panel. The [input log](../output/living-v32/input-checks.log) and [regression log](../output/living-v32/regressions.log) record the results. Reproduce with `python tools/region32_endurance.py 0 pad` or `touch`, appending `stone` for the Academy route.

No physical phone, tablet, gamepad or second computer was available. These are browser touch events and a simulated standard Gamepad API device. They cannot verify physical haptics, radio behavior, thermals or mobile GPU performance.


The [final touch-only walk](../output/living-v32/touch-endurance.json) used the stick, view buttons, contextual action prompt, ingredient buttons and the kitchen's visible Close button. It saved recipe 6, five discovery records, all three repair stages and the memorial dig. Earlier attempts targeted the hidden generic Use control or the background shade. The successful retry used the on-screen controls without keyboard fallback.

## Decision

Hold V4 implementation. Repeat startup and traversal on independent hardware, investigate the remaining GPU-thread delays and first-use effects, validate public account and quest authority, then extend the endurance matrix to multiplayer and multi-hour tests. Public rewards remain disabled.

