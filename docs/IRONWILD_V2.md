# Warcamp Living World V2 playtest

Start the local server with `node tools/living-lab.mjs` and use [the existing camp](http://127.0.0.1:35183/play.html?camp&living). Add `&livingDebug` only for diagnostics. Use a test profile. Discoveries and inventory costs use the existing local hunter save. Nothing was deployed.

## Routes and evidence

Local captures are in [output/living-v2](../output/living-v2). Chrome used a fresh context with Clover, clear afternoon weather and the arrival tour skipped. The harness sets the starting position once before warmup. Startup is trimmed. Movement and interactions within each continuous clip use W, E, V and menu clicks. The clips are silent.

- Echo.mp4 shows picking up a stone and hitting the practice bell. The save recorded Briar’s echo (14). The stone rebounds before landing.
- Garden.mp4 follows a harvest at Sorrel’s Garden, the walk to Fennel, mushroom and root stew and equipping Sorrel’s pin. The save recorded finds 4 and 19, belt 4 and recipe 0.
- Timber.mp4 shows the tree fall. The timber crate broke and the verge crate remained intact.
- comparison.mp4 pairs V1 on the left with V2 on the right. Both players pick up a stone, walk, throw, switch to first person and use the bell directly. The two recordings have independent frame timing. The comparison predates the final midair rebound and equipment refresh adjustments.
- Reproduce with `python tools/living-v2.py echo gpu`, substituting garden, timber or after for the route and webgl for the alternative renderer. The before files were captured on V1. The route label alone does not restore older code.

## Frame timing

One desktop Chrome recording per version and renderer at 1280 × 720, high quality, automatic quality and dynamic resolution disabled, nowarm enabled. Milliseconds. The raw JSON arrays contain browser frame interval, game frame CPU, GPU when available and smoothed Living World update time. The first sample is discarded because the initial timestamp uses a different clock origin within the frame. All subsequent stalls are included.

| Renderer | Build | Frames | Mean interval | p95 interval | Worst interval | Over 100 ms | CPU p95 | GPU p95 | Living p95 |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| WebGPU | V1 | 713 | 14.93 | 16.7 | 908.1 | 13 | 11.8 | 3.44 | 0.036 |
| WebGPU | V2 | 712 | 15.00 | 16.7 | 895.6 | 14 | 11.6 | 3.36 | 0.057 |
| WebGL2 | V1 | 432 | 34.53 | 29.3 | 2807.9 | 14 | 15.2 | unavailable | 0.038 |
| WebGL2 | V2 | 473 | 31.31 | 20.9 | 2786.9 | 13 | 13.9 | unavailable | 0.064 |

Rare long pauses skew the average. The measured Living World update cost increased on both backends. This timer excludes rendering. These runs cannot establish a general speedup or certify sustained performance. Profile first-use stalls with normal warmup and without video capture before release.

## Validation and remaining work

TypeScript passed. The selected 18 Vitest files passed 141 tests. Five server suites passed 36 tests. The final focused rerun passed five tests, including checks for a live-room transition during timber impact, save conflicts, recipe order, inventory costs, valid display ownership and finite geometry for 30 meshes.

The optional host adapter tests use a controlled store and trusted positions. They cover ownership conflicts, reward receipts, reconnects, late joins, migration and policy restrictions. Social rooms permit only ringing in that adapter, exploration permits registered actions and competitive rooms deny them. No live room enables the adapter. Client-reported social poses cannot safely authorize rewards. Trusted positions, durable transactions, replication to real clients and end-to-end migration tests remain required.

Cooking is available at the hearth and Copper Acorn. Read a Moonmuck book to use Nell’s fictional cellar ingredient at the tavern. Wilderness cooking remains open. The thirty keepsakes use variations on shared carved forms. Only the belt selection was demonstrated in the garden run. Other mounts, each discovery route, physical mobile and controller feedback, audio, hostile enemy reactions and broader mech interactions still need playtesting or implementation. The current recordings cover selected interactions and camera changes only.
