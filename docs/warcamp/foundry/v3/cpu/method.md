# CPU and frame comparison protocol

The scene is the local playable Warcamp running in headless Chrome with WebGPU, 1152 × 648 medium, fixed resolution, clear daylight at 14:00. GPU timestamp queries are disabled so asynchronous readback does not affect CPU measurement. Cross-origin isolation gives a high-resolution timer. Results describe this machine and these cameras.

## Scene controls

V2 uses the archived Foundry and Forge with the pre-batching rig. V3 uses the current Foundry, Forge and rig. All other scenery, signage, characters, lights, render settings and separately batched props stay common. This is a comparison of the changed batches within one running scene. It excludes startup and the different signs of separately launched builds.

The camera is set before the normal Foundry tick. Both rigs run once on the same delta with matching loadouts. Their tick order alternates in the main tests. Only the selected rig and static batch render. Both simulations contribute to frame intervals, so the absolute frame cost includes some harness overhead. The CPU submission timer covers the draw call and excludes the harness switch, camera setup and simulation. The rig timer is separate. No geometry was scaled back for a comparison. Both views kept all 38,996 V2 or 37,168 V3 static triangles active and both walkers visible.

## Measurements

1. In each paired trial a preparation render builds a shared shadow map. Then two direct scene color draws render the same simulation state, alternating which version submits first. This avoids measuring a cached postprocessing texture on the second draw. The paired timings exclude shadow construction and postprocessing. Draw and triangle counters check that each draw submitted the scene.
2. Live frames run the complete game renderer, including shadows and postprocessing. The interval is from one submission start to the next, assigned to the first build. After 96 warmup frames, each cycle contains eight 12-frame blocks in ABBA BAAB order. The reverse session swaps A and B and reverses the cameras. Each session includes 15 cycles per view. All frames including block transitions are retained. Moving actors and changing GPU clocks remain sources of noise.
3. The separate profile wraps Three's renderObject for stage measurements. Its timings are excluded from the main results. A second diagnostic runs against the current workspace. Timings with and without wrappers should not be pooled.
4. After each view, two synchronous scene renders hold V3 architecture and animation time fixed while swapping just the rigs. The image comparison counts any changed RGB pixel and the largest channel difference. These frames exclude UI and postprocessing.

## Reproduction

Use the repository root with Node, installed project dependencies, local Chrome, Playwright Core and Python. Run sequentially. The controlled runs use the prior local tmp/v3-pinned Warcamp snapshot, with the archived pre-CPU architecture shader and its cloth-only optimization. Other modules load from the working tree. If the snapshot is missing, the harness falls back to working files. The --live flag bypasses both sources of pinning.

    node tools/foundry-cpu.mjs profile --profile
    node tools/foundry-cpu.mjs forward
    node tools/foundry-cpu.mjs reverse --reverse
    node tools/foundry-cpu.mjs current --profile --live
    python tools/foundry-cpu-report.py
    node node_modules/vitest/vitest.mjs run tests/warcampFoundry.test.ts
    node node_modules/typescript/bin/tsc --noEmit

[Forward](forward.json) · [Reverse](reverse.json) · [Profile](profile.json) · [Workspace check](current.json) · [Cycles](cycles.csv) · [Tests](tests.txt)

Each raw row lists the version flag (0 V2, 1 V3), submission start, CPU duration, calls, total submitted triangles, active static triangles, rig duration, instrumented static submission duration and instrumented static call count. The last two columns are zero when profiling is off. Times are milliseconds. The last live row supplies only the end timestamp for its predecessor. The CSV includes per-cycle medians, interval p95 and mean. Paired draws are in the JSON.

## Source and rollback

src/warcamp/FoundryView.ts replaces the six independent lift meshes with two three-instance meshes. Their original geometry and materials stay intact. A conservative bounding sphere covers the lift travel, with the existing gantry visibility gate. tests/warcampFoundry.test.ts checks rail height, alignment, positive cable length and lift travel over a 12-second cycle for each frame.

To revert this optimization alone, restore [the saved FoundryView](FoundryView.ts.txt) to src/warcamp/FoundryView.ts after checking for subsequent edits. Remove the test named “keeps three lifting cables on their rail as each carriage opens and closes” from tests/warcampFoundry.test.ts. The earlier GPU optimization is independent.
