# Warcamp V3.3 · first-use rendering and shared authority

Development only. [V4 playable routes and recordings](IRONWILD_V4.md) · [Account checks](IRONWILD_V33_AUTHORITY.md) · [Dedicated traversal](IRONWILD_V4_VERTICAL_QA.md) · [Roadmap](IRONWILD_V4_PLAN.md) · [Benchmark CSV](../output/living-v33/bench.csv) · [Stalls](../output/living-v33/stalls.csv) · [Slow API calls](../output/living-v33/slow-calls.csv)

## What changed

One first-use stall follows the first interaction prompt south of the gate. In two independent Chrome traces the final paint before a long raster task identified the collect button. In [WebGPU](../output/living-v33/v33trace-gpu-on.json), a 205 ms gap included 192.8 ms in the GPU process ending a raster command and 10.3 ms game time. In [WebGL2](../output/living-v33/v33trace-webgl-on.json), a 219.4 ms gap included 199.2 ms raster and 18.4 ms game time. Nested trace durations overlap. These samples do not identify the cause of every stall, including the previous 992 ms event.

Initially the sixth streamed site looked suspicious. Raising the build radius from 48 to 54 m during the first three seconds put six sites and 2,397 colliders in place before walking. The pause still arrived near z 29.7 at 231.7 / 218.9 ms. Giving the prompt its own compositor hint still produced 226.8 / 209 ms. Both experiments were removed. The historical runs remain in the CSV under v33trial and v33hud.

The retained `prepareHud` experiment lets the existing hidden interaction button paint at 0.004 opacity, inert, during the existing startup presentation window. Its original style, classes, hidden state, interactivity and text return before gameplay. There is no additional startup timer. It stays opt-in and development-only. Check low-contrast flashes on physical displays. Existing WebGL2 shader preparation, rig reuse, character detail, vegetation and distances remain in place.

| Solo first walk | WebGPU peak / p95, ms | WebGL2 peak / p95, ms | Boot seconds, GPU / GL |
| --- | ---: | ---: | ---: |
| Later control | 220.4 / 16.3 | 313.3 / 30.4 | 13.10 / 25.39 |
| Prompt preparation | 30.3 / 16.9 | 37.0 / 21.8 | 14.39 / 24.63 |
| Prompt preparation repeated | 31.3 / 17.6 | 32.5 / 19.4 | 13.78 / 24.16 |
| V4 and regional systems | 268.0 / 29.1 | 295.4 / 27.5 | 14.44 / 29.12 |
| V4 and regional systems with preparation | 49.2 / 28.9 | 33.7 / 21.6 | 20.90 / 27.47 |

The verified solo peak fell by about 86% and 90%. Typical WebGPU p95 did not improve. Boot time varies, especially with V4. This is evidence for a narrower first-use fix. There is no universal frame-rate or loading-time claim.

## Baseline comparisons

One Windows machine, Chrome, fixed High and 960 × 540. Each configuration starts a new Chrome process and temporary profile. First and repeat walks use five seconds backward from spawn and five seconds forward with short releases. Reload revisits the same profile. OS and driver caches were not cleared. No regression suites ran during performance measurements. Each cell below gives first maximum / repeat maximum in milliseconds unless indicated. Use the CSV for positions and full precision. Recording applies to the walking client.

| Condition | WebGPU | WebGL2 |
| --- | ---: | ---: |
| Living World off | 45.7 / 39.5 | 805.9 / 62.2 |
| Current release served locally, V3.2 | 270.0 / 44.3 | 261.3 / 46.3 |
| Regional solo | 308 / 36 | 354.7 / 58 |
| Regional solo after reload, maximum | 36.7 | 68.4 |
| Regional solo recorded, first maximum | 327.1 | 298.7 |
| Dedicated guest | 198.5 / 46 | 197.8 / 59 |
| Dedicated guest recorded, first maximum | 138.6 | 147.5 |
| Browser-hosted guest | 180.9 / 33.9 | 196.6 / 49.9 |
| V4 alone | 25.7 / 24 | 564.3 / 80.5 |
| Dedicated guest with prompt preparation | 118.8 / 38.9 | 113.7 / 79.9 |

The off and V4-only WebGL2 runs hit synchronous program checks of 757 and 544 ms and covered less ground. Keep the regional shader warmup. The solo WebGPU control had 42 synchronous and 77 asynchronous render pipeline calls during boot. V4 with the region had 43 and 78. The two raster traces had no slow wrapped graphics calls overlapping the pause. Equipment, material, texture and weather first use remain candidates for other routes.

The dedicated guest with preparation counted 13,923 / 9,888 application bytes over about 10.7 s. Those counters omit transport overhead. WebGL2 p95 reached 67.1 ms and its first walk ended at z 29.73. The stationary dedicated client saw a 1,085.6 ms WebGPU gap during the longer observation including the guest join. Browser-hosted tests use a WebRTC connection between tabs in one context. That background host had roughly one-second p95 intervals on both renderers. Do not treat these as foreground frame rates or separate-machine measurements. Guest results cannot establish host smoothness. Recording and unrecorded values vary too much to infer a causal speedup.

## One-hour endurance

[Raw ten-second samples and checkpoints](../output/living-v33/desktop-60-endurance.json). Chrome WebGPU solo, High, fixed 960 × 540, regional gameplay with prepareHud, traversal off. Normal input covered gathering, cooking, repairs, treasure and repeated walks between the gate and crest in clear daylight, rain at night and dawn. Game weather was selected by the harness. No simultaneous regression runs, video recording or other benchmark clients.

- 3,619.91 seconds real elapsed. The 361 complete windows contain 392,157 animation-frame intervals averaging 9.21 ms. Median window p95 was 19.2 ms, worst window p95 was 31.2 ms. Two intervals exceeded 100 ms, at 120.4 and 314.6 ms in the first two windows. No GPU device loss was reported. The final partial window is excluded.
- Browser heap samples ranged from 559 to 634 MB and finished at 584 MB. The separate DevTools page heap measure fell from 251 to 194 MB across checkpoints. Documents went from three to one and event listeners from 291 to 152. These counters have different scopes.
- Renderer tracking rose from 425 to 429 MB with a 429.42 MB peak. Textures grew from 82 to 85. Geometry counts rose from 502 to 549. After four minutes the early segment had 531–544 geometries compared with 546–549 in the final ten minutes. Investigate the residual growth before asserting leak-free cleanup. There were eight tagged actor roots, 2,397–2,399 colliders, six or seven streamed sites, ten loose objects, twelve cargo objects and eleven items. This solo route has zero shared network bytes. Multiplayer traffic is measured above.
- The prior half-hour had five stalls in its opening four minutes. Different run durations and host load preclude attributing the change to one fix. Two- and four-hour tests remain open.

## Reproduction and acceptance

Run `node tools/living-lab.mjs` locally. Keep ports 35184 and 35185 free. Run the following separately with Python Playwright and Chrome. The production comparison expects the locally saved release under tmp/iw32public. Different phase names preserve the supplied evidence.

```powershell
python tools/region32.py v33new gpu/on webgl/on gpu/off webgl/off gpu/prod webgl/prod gpu/onrec webgl/onrec gpu/pair webgl/pair gpu/pairrec webgl/pairrec gpu/rtc webgl/rtc
python tools/region32.py v33newcompare gpu/v4 webgl/v4 gpu/v4only webgl/v4only
python tools/region32.py v33hudnew gpu/on webgl/on gpu/pair webgl/pair gpu/v4 webgl/v4
python tools/region32.py v33trace gpu/on webgl/on
python tools/region32_trace.py v33trace-gpu-on v33trace-webgl-on
python tools/region32_report.py v33
python tools/region32_endurance.py 60 v33 prepareHud
```

For 2 h and 4 h, repeat with 120 and 240 minutes, separately, using mains power, display awake, fixed settings and no other tests or recordings. Compare the same route segments, weather, thermal conditions, post-GC heap minima, scene roots, colliders, geometry, textures, device loss and renderer counters. Capture network separately with two clients. No claim of dedicated VRAM measurement.

### Hardware follow-up

1. On an actual Android phone and iPhone use a private development build on a trusted HTTPS origin, select touch controls and record OS, browser, actual backend, resolution, memory and thermal state. Check the [two routes](IRONWILD_V4.md), both views, simultaneous stick and jump, regripping after taps, orientation changes, safe areas, suspension and return. Repeat with recording disabled. Confirm no trapped swimmer, missing reward, second reward or stuck input.
2. Pair physical Xbox and PlayStation controllers via USB and Bluetooth. Check axis drift, both sticks, A or cross for jump, Y or triangle for use, view changes, drop, fold, reconnect while hanging and fallback to keyboard. Save input mapping and frame timings. CDP touch and the synthetic standard gamepad both completed the south route here. They are emulation.
3. On two separate computers, keep the authority and fixture bound to loopback. Use authorized private development tunnels for ports 35183 and 35184 to the same host and open the dedicated QA URL on each machine. Never expose the fixture publicly. Record both views, latency, traffic, guest arrival and correction counts. Disconnect at the lip, resume on support, restart with the same checkpoint and verify stale messages cannot change the new epoch. Repeat account testing separately on 35185 with two synthetic seats. Browser-hosted cross-computer work needs a supported signaling path. Do not infer it from the local tab test.

### Regression and authority

The broader run passed 789 tests across 112 files. Five tests were skipped across two files. The separate server selection passed 48 checks. The dedicated host and regional rerun passed 14, with some overlapping regional coverage. The isolated account selection passed 18, including synthetic rollback and recovery. Counts are separate, not additive. TypeScript and Vite builds passed. A build scan found no Windward route name, Ironwing deployment prompt, vertical ticket or prepareHud flag in the release JS. No cloud write, release push or permanent shared reward.

Two browser profiles exercised the normal supper patch interaction on the local credential fixture. Both observed revision 1 and spent state after retry. Only the acting account advanced its sequence. [Account report and limitations](IRONWILD_V33_AUTHORITY.md). Independent database connections, real identity tokens, production ledger settlement, automatic distributed handoff, physical devices and full shared traversal are still open.

