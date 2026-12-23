# WebGL2 street view under competing GPU load

The game now invalidates the HUD sampling framebuffer on context loss. It submits the HUD copy immediately and starts polling its fence after 1 ms instead of 8 ms. Only the HUD readback changes. Frame size, scene quality, detail ranges, vegetation and antialiasing are unchanged.

## What improved and what remains

The [96-pass comparison](early-gl.json) had 800 intervals per path and median competing 3D engine utilization of 90.6% and 91.2%. Game callbacks over 33.33 ms fell from 22 to zero. Slow framebuffer checks consumed 1,829 ms on the old path and were eliminated. Time in pixel collection calls longer than 2 ms fell from 952 to 616 ms. HUD samples finishing within 110 ms with active HUD history rose from 61/134 to 126/139.

The player still experiences browser and graphics scheduling delays. Median frame interval improved from 12.80 to 11.52 ms and p99 from 83.27 to 78.24 ms. The p95 was essentially unchanged at 71.90 versus 71.85 ms. Intervals over 33.33 ms increased from 266 to 281. There were 283 gaps over 22 ms after the new callback returned. The game cannot guarantee when the browser schedules its next callback under GPU saturation. No frames were dropped from these statistics.

The [24-pass desktop run](burst-gl.json) had about 72% competing utilization. Both paths recorded zero frames over 33.33 ms. Median went from 6.36 to 6.40 ms and p95 from 9.78 to 10.78 ms.

## Evidence and reproduction

[Results CSV](results.csv) uses 0 for control and 1 for candidate. Flush, heavy and profile tested flushing every frame, which was inconsistent and was rejected. Event changed only framebuffer validation. Early and burst test the retained changes against the preceding sampler. The control replays the synchronous validity query and restores the previous poll delay without explicit submission. The timer records calls above 2 ms only. Samples may span a block boundary.

Chrome on an RTX 4070 Laptop GPU runs a fixed V3 Foundry street camera with 37,168 static triangles. Desktop uses medium at 1152 × 648. Touch emulation uses low at 844 × 390 on the same GPU. A second local Chrome process repeatedly renders fixed 1920 × 1080 shader batches, with a one-pixel read to bound the queue. The game always draws normally. Windows engine counters estimate competing activity from the next half-second sample. Compare within runs since background demand varies. After warming up for 180 frames, consecutive 50-frame blocks alternate in ABBA BAAB order.

From the repository root in PowerShell, use new tags to preserve the recorded runs.

    $env:BLOCK_SIZE='50'
    $env:STALL_FRAMES='1600'
    $env:FOUNDRY_RUN='local96'
    $env:GPU_LOAD='96'
    node tools/foundry-contention.mjs gl
    $env:FOUNDRY_RUN='local24'
    $env:GPU_LOAD='24'
    node tools/foundry-contention.mjs gl
    node tools/foundry-contention.mjs touch
    python tools/foundry-contention.py
    node tools/check-gl-contrast.mjs

## Verification

[Emulated touch](burst-touch.json) at 82–84% competing utilization recorded no intervals over 33.33 ms on either path. Median went from 5.06 to 4.83 ms and p95 from 9.41 to 10.09 ms. TypeScript and 23 tests passed. The browser check passed orientation, resizing, GL state and simulated context loss and restoration with antialiasing on and off.
