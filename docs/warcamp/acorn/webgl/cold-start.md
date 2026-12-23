# Cold-start investigation

Each launch starts a new Chrome process and browser profile. OS and driver caches may persist. Each round trip uses W and S on the route described in the [benchmark](README.md). All ten guest roots are checked at the end of each trip. Frame intervals start after 40 settling frames. Boot and the first 40 frames are recorded separately. Medium, 1152 × 648, scale 1, fixed resolution and ANGLE D3D11 on the RTX 4070 Laptop GPU throughout the walks.

## Sustained slowdown

The [historical launch](optimized-nowarm/runs.json) averaged 13.55 FPS across 9.0, 14.5, 16.0 and 14.7 FPS walks. Dropping the first walk still gives just 15.1 FPS. GPU time averaged 43.25 ms and CPU submission 28.9 ms. These timers can overlap. The original trace lacks system utilization and process counters.

* A [repeat with the original startup flags](isolated-1/runs.json) averaged 66.8 FPS. A [second renderer](contention/runs.json) and [concurrent Lodge and oak captures](simultaneous/runs.json) did not reliably reproduce the collapse.
* [Busy GPU](preset-after2/runs.json) averaged 15.7 FPS with GPU utilization 95–98%, about 55 W and 48.2 ms GPU time. After Chrome exited, utilization was still 93% and a Windows GPU counter showed Brave using 87.8% of the 3D engine.
* [Busy host](preset-after3/runs.json) averaged 14.0 FPS with GPU utilization only 13–34%. The test suite ran concurrently. The [next launch](preset-after4/runs.json) recovered to 52.6 FPS. Both used the same code. Pre-launch GPU load alone cannot qualify a result.

Both slow sessions had zero new program links during walking. The persistent slow state affects submission and GPU timings at similar scene complexity. External load is a confounder. The historical event cannot be uniquely attributed to any process from these records.

## First movement

The [detailed trace](preset-detail/runs.json) shows eight shader compiles and five program links on frame 5, at x = 15.83. Bootprints, dust and flakes were invisible during normal preparation. Warcamp now draws a transparent instance of each idle layer during WebGL2 warm-up and restores it in finally. This removed the links, but a [408 ms interval](preset-after4/runs.json) remained at x = 15.45 with only 7 ms in render. The first input also constructs the procedural sound bank.

The [audio-only control](audio-control/runs.json) kept footfall warm-up enabled. The first key spent 431 ms of a 462 ms interval in AudioManager.init. The game now builds that bank during normal WebGL2 Warcamp preparation, preserving the existing unlock on player input. In both [first](ready1/runs.json) and [second](ready2/runs.json) launches the context was suspended before input and running after input. Peak walking intervals fell to 121 and 166 ms, both near x = 21.9. The 40 settling frames still include a separate camera relocation stall. These changes move work to loading and cannot guarantee a faster boot.

## Reproduction

Use a different label for each new Chrome process. The first command disables both new preparations in Vite. The second disables audio preparation alone. The third exercises production startup. The last reproduces the historical diagnostic switches, which explicitly bypass warm-up.

    node tools/acorn-profile.mjs control-test --lazy-input --trace --nvidia
    node tools/acorn-profile.mjs audio-test --lazy-audio --trace --nvidia
    node tools/acorn-profile.mjs current-test --trace --nvidia
    node tools/acorn-profile.mjs historical-test --trace --nvidia --late-preset --nowarm

The optional --require-idle rejects a run if any of three pre-launch NVIDIA GPU 0 samples reaches 20%. This heuristic only checks pre-existing GPU demand. Keep concurrent tests and captures separate. With --trace and --nvidia the per-walk array reports mean utilization percent, graphics MHz, watts and degrees Celsius. Audio initialization time is cumulative since instrumentation began. The game uses the real input, animation, room and poker interaction throughout.

## Four round trips per launch

| Launch | FPS per trip | First trip peak ms | First trip links | Boot seconds |
|---|---|---:|---:|---:|
| [Before 1](preset-before/runs.json) | 46.0, 69.4, 75.3, 75.4 | 366 | 5 | 29.4 |
| [Before 2](preset-detail/runs.json) | 52.1, 66.2, 67.1, 68.2 | 375 | 5 | 21.4 |
| [Prepared 1](ready1/runs.json) | 50.3, 54.6, 54.6, 55.8 | 121 | 0 | 58.6 |
| [Prepared 2](ready2/runs.json) | 42.1, 55.1, 59.6, 60.2 | 166 | 0 | 21.7 |
| [Reverted in memory](input-control/runs.json) | 47.5, 61.5, 60.6, 18.5 | 379 | 5 | 68.3 |
| [Prepared 3](ready3/runs.json) | 14.2, 19.3, 25.0, 60.3 | 419 | 0 | 72.0 |

The final two launches ran consecutively. GPU load was 100% before the control, then eased. Between walks three and four it rose from 36% to 92%. Calls went from 405 to 408, submission from 7.2 to 23.5 ms and GPU time from 10.6 to 37.2 ms. The first walk separately shows 359 ms of audio initialization at frame zero and a 242 ms render at frame five.

In the final prepared launch [Windows 3D engine samples](ready3/engine.txt) show Brave at 89% around the first walk's start at 13:31:10 local. System GPU utilization averaged 84.4% on that walk and 16.5% on the fourth. Performance recovered in the same process. The 419 ms peak occurred near x = 22.09, well after first input. Neither the historical low nor sustained throughput is fixed by moving initialization. The profiler now warns at 90% mean GPU load without discarding slow samples.

TypeScript and 65 tests across 14 suites passed. [Aisle](ready1/aisle.jpg) · [Poker](ready1/poker.jpg)
