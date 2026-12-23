# Copper Acorn • WebGL2 walkthroughs

See the [13.6 FPS follow-up](cold-start.md) for fresh launches, hardware load, first-input stalls and the updated profiler. To reproduce the older preset timing, append `--late-preset` to the commands below.

[Walking view before](warm-before/aisle.jpg) · [Walking view after](optimized/aisle.jpg) · [Poker before](warm-before/poker.jpg) · [Poker after](optimized/poker.jpg)

## What changed

The private tavern stage had become a child of the outdoor scene. Its characters still submitted rigid parts individually, and the camera continued to draw districts hidden behind the closed end of the building.

* Warcamp now shares the existing WebGL2 crowd batch with the ten tavern guests and the seated player. Each guest retains the same rig and animation. Dynamic cloth remains separate. The batch updates during activity camera shots and releases its entries on appearance changes and teardown.
* AcornPipeline tightens the CPU visibility test only for the walking camera inside the hall when all four corner rays point away from the open front. Its 16 m range encloses the entire interior. Turning toward the entrance, crossing the threshold or switching cameras restores ordinary visibility. The real projection, window panels, lighting and shadow cameras are unchanged.
* The gallery walkthrough now uses ordinary WebGL startup. It previously opted out of precompilation and the shader cache. The profiler supports both paths so that changing the harness cannot be mistaken for a rendering improvement.

## Measurement

Chrome via Playwright Core, WebGL2 on ANGLE D3D11, NVIDIA GeForce RTX 4070 Laptop GPU. The viewport and drawing buffer are 1152 × 648. Medium quality, render scale 1, automatic quality and dynamic resolution off. The run starts in first person in clear daylight. After 40 rendered frames the test walks from x = 15.45 to beyond 22.55 and backs out past x = 16 using W and S at z = 9. Screenshots are outside the measured legs. The game clock caps simulation steps, so a stall can also increase the time spent walking.

Results below are arithmetic means of individual round trips, including the first trip. P95 is the average of each trip’s 95th percentile time between render calls. Submission time measures CPU wall time inside the render function and can include driver waits. Draw calls and triangle counts cover all passes. Each completed trip checks ten visible guest roots. The player is additional. The benchmark does not change models or lower any detail settings.

## Results

Each row covers four round trips. The same-session comparisons are the primary measurement. Both paths shared a browser, renderer, cast and shader cache. The order was original, optimized, optimized, original, optimized, original, original, optimized. There were 20 settling frames between legs of the comparison. The first walk can cost more as new scenery appears. In the normal paired run, excluding the first walk for each path gives 61.4 versus 70.5 FPS.

| Startup and path | FPS | P95 ms | Calls | Triangles | Submit ms | GPU ms | Walk seconds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Normal, original](paired/runs.json) | 57.8 | 19.45 | 734.5 | 1,516,574 | 8.88 | 10.88 | 3.328 |
| [Normal, optimized](paired/runs.json) | 69.9 | 17.68 | 400.2 | 1,346,832 | 6.08 | 9.40 | 3.171 |
| [Warm-up disabled, original](paired-nowarm/runs.json) | 52.0 | 23.38 | 736.5 | 1,518,695 | 9.82 | 12.05 | 3.364 |
| [Warm-up disabled, optimized](paired-nowarm/runs.json) | 69.1 | 18.90 | 398.5 | 1,345,756 | 5.97 | 8.95 | 3.179 |
| [Separate browser, original](warm-before/runs.json) | 51.2 | 22.30 | 727.1 | 1,530,319 | 10.12 | 12.50 | 3.345 |
| [Separate browser, optimized](optimized/runs.json) | 50.9 | 22.98 | 395.5 | 1,358,048 | 8.65 | 12.20 | 3.360 |
| [Separate browser, warm-up disabled, original](control-nowarm/runs.json) | 48.3 | 26.48 | 727.1 | 1,528,485 | 10.60 | 12.28 | 3.374 |
| [Separate browser, warm-up disabled, optimized](optimized-nowarm/runs.json) | 13.6 | 131.30 | 402.1 | 1,373,206 | 28.90 | 43.25 | 5.105 |

Separate Chrome launches varied substantially. The optimized run with warm-up disabled fell to 13.6 FPS, with 43.25 ms average reported GPU time. The original ran in a separate process later. Those runs cannot distinguish background load from shader stalls. GPU samples are asynchronous and may repeat between updates. No timed trip hit the original 40-second limit. The prior timeout was not reproduced under controlled conditions.

To repeat the paired test without shader warm-up, use `node tools/acorn-profile.mjs comparison-cold --paired --nowarm`. The paired harness toggles only the drawing pipeline and guest batch membership. It restores the same guest meshes to ordinary rendering in the control, including the player.

## Regression coverage

TypeScript and 34 tests in seven suites passed. Coverage includes all ten guest rigs, walking and seated poses, changing the player model, hiding the room, releasing batch entries, turning toward the street, shadow and alternate cameras, collision, game rules and the room lifecycle. Walking and poker captures were also checked visually.

## Reproduction

Run from the repository root with Chrome and Playwright Core available. Each label names a report folder. The baseline switch uses an in-memory Vite transform and leaves source files untouched.

    node tools/acorn-profile.mjs comparison --paired
    node tools/acorn-profile.mjs original --baseline
    node tools/acorn-profile.mjs current
    node tools/acorn-profile.mjs original-no-warmup --baseline --nowarm
    node tools/acorn-profile.mjs current-no-warmup --nowarm

The initial exploratory folders before and after compare the pre-edit implementation with batching alone, with warm-up disabled. The warm-after folder also measures batching alone. The final implementation adds occlusion. These desktop measurements do not establish mobile performance or isolate every possible cause of past startup delays.
