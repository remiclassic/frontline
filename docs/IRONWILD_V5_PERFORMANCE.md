# Warcamp review • Timing and stability

**Hold release.** The region stayed playable through a four-hour automated walk, but long frames, inconsistent WebGL2 results and five open regression failures remain.

## Matched passes

Chrome desktop, High, 960 × 540, auto quality and dynamic resolution disabled. Each launch used the existing Warcamp, resource preparation, the same south-road route from z 27 with five seconds back and five forward, then a repeat. No recording or test suite ran alongside these measurements. Each individual feature adds one switch to the V4 traversal baseline. Combined enables mastery and frontier. This measures the route cost, including nearby mount rendering. It does not simulate a simultaneous hunt, dive and fishing trip. Paired tests instead use the regional GateWatch baseline with a second local browser client, without traversal or frontier. Pair rows describe the moving guest. All times below are milliseconds.

| Trial | WebGPU mean / p95 / max | WebGL2 mean / p95 / max |
|---|---:|---:|
| v4 first | 8.96 / 16.8 / 29.7 | 15.77 / 20.6 / 44.1 |
| v4 repeat | 8.48 / 15.9 / 22.5 | 15.5 / 19.9 / 38.5 |
| mastery first | 9.62 / 17.4 / 29.7 | 17.15 / 26.6 / 56.6 |
| mastery repeat | 9.45 / 16.8 / 30.1 | 16.87 / 23.9 / 52.8 |
| mount first | 10.01 / 17.4 / 111.9 | 16.6 / 22 / 115 |
| mount repeat | 9.46 / 16.8 / 29.7 | 16.54 / 24.4 / 49.6 |
| hunt first | 9.73 / 21.1 / 54 | 15.91 / 20.9 / 45.1 |
| hunt repeat | 13.59 / 29.2 / 44.9 | 15.06 / 19.5 / 39.5 |
| habitat first | 9.3 / 19.4 / 29.1 | 17.19 / 23.7 / 46.2 |
| habitat repeat | 12.47 / 25.6 / 33.9 | 15.77 / 20.6 / 37.5 |
| angling first | 10.39 / 22.4 / 34.5 | 18.32 / 26.6 / 37.8 |
| angling repeat | 11.41 / 23.2 / 33.5 | 18.05 / 28.7 / 52.1 |
| journal first | 9.18 / 17.3 / 27 | 19.46 / 31.2 / 61.1 |
| journal repeat | 9.02 / 16.7 / 21.8 | 18.75 / 30.2 / 53.8 |
| combined first | 9.92 / 17.2 / 111.5 | 23.34 / 35.3 / 286.9 |
| combined repeat | 9.31 / 16.5 / 27.1 | 31.17 / 66.3 / 190.3 |
| pair first | 11.64 / 25.6 / 125.4 | 25.19 / 37.1 / 125.5 |
| pair repeat | 10.6 / 25.6 / 41.9 | 17.64 / 24.9 / 33.9 |
| confirm first | — | 23.52 / 36 / 153.3 |
| confirm repeat | — | 23.61 / 34.8 / 56.1 |

The original WebGL2 combined passes had 19 gaps over 100 ms. A new launch in reverse order had one. The worst gap of 286.9 ms overlapped a 146.1 ms getProgramParameter call. This warrants shader tracing, but does not explain all long frames. The older HUD preparation remains enabled. Earlier best-case peaks of 31 and 33 ms are not reliable ceilings for the new configurations. An extra run named combined2 used an unrecognized switch and is excluded from comparisons.

Paired first passes transferred 16,610 and 16,605 measured bytes respectively on WebGPU and WebGL2. The waiting WebGPU client recorded a 1,900.5 ms gap during the longer window that includes peer startup. The WebGL2 leader peaked at 165.7 ms. Separate instrumentation measured guest remote actor tick p95 of 0.4 and 0.5 ms, with inclusive GateWatch p95 of 0.4 and 0.6 ms. These nested times cannot be added. The sampled CPU calls alone do not account for the large stalls. Rendering, compilation, scheduling and browser contention remain open. There was no GPU device loss reported.

[Full matrix](../output/living-v5/perf/bench.csv) · [Long frames](../output/living-v5/perf/stalls.csv) · [Slow calls](../output/living-v5/perf/slow-calls.csv) · [Runner](../tools/region32.py)

## Continuous desktop session

One WebGPU run with all solo flags and preparation, no capture, no live room. The character gathered, cooked, repaired, dug and repeated the south road under alternating clear daylight, rainy night and dawn. This measures a sustained walking workload with nearby assets. It does not establish multiplayer endurance or four hours of active climbing. The checkpoints are cumulative. The p95 column reports the median of ten-second window p95s. The mean is frame weighted.

| Checkpoint | Frames | Mean ms | Window p95 ms | Gaps over 100 ms |
|---|---:|---:|---:|---:|
| 1 h | 297,658 | 12.11 | 24.4 | 9 |
| [2 h](../output/living-v5/endurance/desktop-240-at-120.json) | 432,616 | 16.65 | 52.5 | 117 |
| 3 h | 757,869 | 14.28 | 46.1 | 169 |
| [4 h 29 s](../output/living-v5/endurance/desktop-240-endurance.json) | 904,573 | 15.94 | 49.1 | 356 |

Worst gap 444.1 ms. No page errors or WebGPU device losses. Median window means were 8.34 ms over the first ten minutes and 24.54 ms over the last ten. Hour three recovered substantially before another slowdown. No power or thermal trace was collected. No cause can be assigned from this run.

Opening and closing ten-minute medians held at 90 textures, 8 actors, 144 scene roots and 2,410 colliders. Geometries moved from 573 to 582 and programs from 219 to 221. Renderer estimates rose from 546.8 to 547.7 MB, distinct from physical VRAM. DevTools heap median over the first and last 20 samples moved from 214.1 to 207.7 MB. Event listeners peaked at 591 and ended at 198. These endpoints do not prove leak freedom. Reproduce with `python tools/region32_endurance.py 240 frontier prepareHud`.

## Regression and input coverage

TypeScript and the local release build passed. The release asset search found no sampled experimental markers. [Full Vitest run](../output/living-v5/full-suite.txt) across 634 files produced 4,914 passes, six skips and five failures. The cave tests passed after separating journal discovery from earlier keepsake ownership. No clean pre-change full-suite comparison exists. Open failures include a missing terrain dependency in the free-practice fixture, a two-tree meadow count discrepancy, mobile grove restoration counts, third-person orbit distance and a mill walkway collision on lane 3 step 41. Assertions were left intact.

[48 server checks](../output/living-v5/server.txt), [20 room checks](../output/living-v5/room-tests.txt) and [18 account checks](../output/living-v5/accounts.txt) passed in separate, overlapping runs. [Authority boundaries](IRONWILD_V5_AUTHORITY.md) apply.

[Touch emulation](../output/living-v5/touch-checks.json) and [synthetic gamepad](../output/living-v5/pad-checks.json) covered the mount, view changes and dismount. Touch also opened the journal. [Rider](../output/living-v5/party-rider.mp4) and [observer](../output/living-v5/party-watcher.mp4) show the local room with two Chrome contexts, without audio. Shared fishing was checked at protocol level. No physical phone, controller, independent second machine or live account was verified.
