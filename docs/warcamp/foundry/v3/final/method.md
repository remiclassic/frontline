# Final Foundry comparison protocol

Local headless Chrome on an NVIDIA GeForce RTX 4070 Laptop GPU. Desktop runs use 1152 × 648, medium quality. Touch emulation uses Chrome mobile viewport behavior at 844 × 390, DPR 1, touch enabled, low quality and WebGL2. Dynamic resolution stays off. No device clocks were changed. The comparison does not model mobile thermal limits, OS scheduling, physical touch input or a phone GPU.

## Controls

Each renderer and protocol launches a fresh Warcamp. Within one launch the game alternates the archived V2 Foundry and Forge with optimized V3. Each uses its own rig, with the saved pre-instancing FoundryView for V2. Both rigs update on the same simulation step in alternating order. Only the chosen rig and architecture batch draw. The camera is set before the normal tick. Time of day is 14:00 with clear weather. The two views use the same front and street camera parameters as the prior CPU comparison.

Scenery, shadows, signs, other separately batched props and actors stay common to the two variants. This isolates changed meshes and their rigs. It does not measure startup, navigation hitches or isolated build memory. Updating the hidden rig costs some time in both variants. There are no benchmark-specific reductions to mech detail, vegetation or LOD distances. The low preset uses its normal detail selection. The game and surrounding actors continue to animate.

## Two sampling schedules

- With GPU queries enabled each view warms both builds for 80 frames each. Eight blocks follow, in ABBA BAAB order at the front and reversed at street level. Each block discards 30 settling frames, records 121 starts for 120 intervals and drops the first two asynchronous GPU results. The report counts completed readings independently of frames. Timestamp resolution and clock changes limit small comparisons.
- With queries disabled the second session reverses the build order and, on desktop, the camera order. After warmup it alternates every 12 frames, retaining all transitions across 12 balanced cycles per camera. This is the primary schedule for frame pacing and CPU. Only the first schedule supplies GPU timings.
- CPU means elapsed time inside the renderer submission call. This can include waits. Frame intervals run between submission starts and include simulation and browser scheduling. The last start closes the preceding interval. Figures are pooled medians and nearest upper p95 samples, in milliseconds. No slow frames were filtered. The different schedules and separate launches prevent attributing differences between sessions solely to timestamp overhead.

### Mobile detail control

An initial street-first mobile repeat returned to the front camera with V2 at close detail (38,996 triangles) and V3 at medium (25,942). The normal LOD logic uses prior distance to prevent flicker. The comparison batch and the active district can have different histories. The [transition run](touch-transition.json) is retained separately and excluded from the main numbers. For mobile both main schedules start at the front for a matching approach. Every retained frame is checked for the expected static tier. This comparison does not establish equivalent transition distances in normal traversal.

## Verification

For each renderer the harness records the actual canvas at both cameras with each build. It then removes the comparison rig, restores the normal game renderer, places the walker at the station and invokes the existing KeyE handler. It clicks Yard, Assembly, Stride Trials and Yard, sets the time to 22:00, then uses Escape and checks that the station closed, the walker is visible and the view offset is disabled. Touch emulation uses that same keyboard entry and exit path. This checks local station interactions, not an entire multiplayer session.

The sweep tool runs a temporary copy of the Foundry suite with a single log statement before the existing clearance assertions and deletes that copy. Each stock frame is evaluated in both roles at 121 poses spaced 0.1 seconds apart. Measurements use visible mesh vertices relative to the yard floor. They do not guarantee every cosmetic permutation or continuous clearance between samples.

## Repeat locally

Run sequentially from the repository root using the project's Chrome, Playwright Core, Node and Python environment. The tools write the current results into this folder.

    node tools/foundry-final.mjs gpu
    node tools/foundry-final.mjs gl
    node tools/foundry-final.mjs touch
    node tools/foundry-final.mjs touch --short
    node tools/foundry-final.mjs gl --short
    node tools/foundry-final.mjs gpu --short
    node tools/foundry-final-sweep.mjs
    python tools/foundry-final-report.py

[Summary CSV](summary.csv) · [Block CSV](blocks.csv) · [Regression log](tests.txt) · [TypeScript](tsc.txt)

Each raw frame row contains submission start, submission duration, draw count, total submitted triangles, active static Foundry triangles and the corresponding rig update duration. The GPU array contains separate timer results.

|Renderer|GPU queries enabled|Queries disabled|Interaction result|
|---|---|---|---|
|WebGPU|[Raw](gpu.json)|[Raw](gpu-short.json)|[Visit](gpu-visit.txt)|
|WebGL2|[Raw](gl.json)|[Raw](gl-short.json)|[Visit](gl-visit.txt)|
|Touch emulation|[Raw](touch.json)|[Raw](touch-short.json)|[Visit](touch-visit.txt)|

