# WebGL2 saturation and compositor timing

The browser delayed presentation even when the game had already returned control. No game runtime or quality settings were changed. These experiments are local diagnostics.

## Evidence

In the [96-draw stress run](normal-gl.json), 600 of 1,600 callback intervals exceeded 33.33 ms. For 599 of those 600, a MessageChannel probe ran within 3 ms of the game returning. The median slow interval contained 5.21 ms of game callback work and 65.66 ms outside the callback. Chrome also emitted 600 long compositor intervals. A timer that invokes the game more often would not guarantee more visible frames.

The [24-draw control](shortload-gl.json) had no long callback or compositor intervals. Median competing 3D engine utilization was approximately 72%, compared with 92% for the 96-draw run. This control changes load and does not demonstrate a game-side fix at saturation.

In the [alternating submission test](split-gl.json), additional flushes after large indexed draws did not improve pacing. There were 218 versus 220 long callback intervals out of 800 per condition. Chrome reported desynchronized=false after the [low-latency request](latency-gl.json), so this machine could not test that mode. Neither trial was applied to the game.

[Compositor and callback intervals](presentation.csv) · [Slow interval breakdown](callback-gaps.csv) · [Submission and HUD diagnostics](results.csv)

## Scope

Local headless Chrome, WebGL2, RTX 4070 Laptop GPU, 1152 × 648 medium, dynamic resolution off. Same fixed street camera and V3 Foundry geometry, 37,168 static triangles, 180 warmup frames then 1,600 consecutive intervals per launch. Other actors animate normally. Chrome Display::FrameDisplayed events are compositor signals, not measurements of a physical monitor. Swap-throttled counts include warmup. Each launch starts its own bounded competing Chrome GPU process. GPU engine utilization is sampled by Windows and includes other processes. Cross-launch comparisons are sensitive to machine load.

## Reproduce in PowerShell

    $env:BLOCK_SIZE='50'
    $env:STALL_FRAMES='1600'
    $env:GPU_LOAD='96'
    $env:FOUNDRY_RUN='control'
    node tools/foundry-saturation.mjs gl
    $env:FOUNDRY_RUN='submission'
    node tools/foundry-saturation.mjs gl --split
    $env:FOUNDRY_RUN='latencyTest'
    node tools/foundry-saturation.mjs gl --low-latency
    $env:FOUNDRY_RUN='short'
    $env:GPU_LOAD='24'
    node tools/foundry-saturation.mjs gl
    $env:FOUNDRY_RUN='groups'
    $env:GPU_LOAD='96'
    $env:LOAD_CHUNK='4'
    node tools/foundry-saturation.mjs gl
    python tools/foundry-saturation.py
    python tools/foundry-presentation.py

## Competing process experiments

Each batch still drew 96 passes. Only the competing process submitted partial batches with gl.flush(). These controls changed effective throughput and GPU share. They demonstrate a mitigation when the competing workload is controllable, not an equivalent-load fix for arbitrary external applications.

|Submission group|Callback p95 ms|Callback gaps >33.33 ms|Compositor p95 ms|Compositor gaps >33.33 ms|Median competing engine share|
|---|---:|---:|---:|---:|---:|
|[96](normal-gl.json)|74.77|600|79.08|600|92%|
|[16](groups16-gl.json)|26.67|13|29.10|16|17%|
|[4](chunk-gl.json)|15.60|4|16.62|3|26%|

Repeat the groups command with LOAD_CHUNK set to 16 and a new run name to reproduce the intermediate case. The optional chunk size defaults to zero, leaving the original stress test unchanged.
