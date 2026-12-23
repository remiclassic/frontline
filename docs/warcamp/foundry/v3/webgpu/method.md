## What changed

The only game-code change is in src/warcamp/IronwildArchitecture.ts. The Foundry requests the existing cloth-only vertex path. The browser found 1,564 negative banner tags and no positive plant tags on its static mesh. The old plant displacement was therefore zero everywhere on that mesh. The new shader still computes the banner motion and the same distance fade. Other buildings, plants, both mech rigs, materials, shadow ranges, camera detail thresholds, resolution and draw distances keep their previous settings. The benchmark fails if future Foundry geometry includes a positive plant tag. [Original V3 shader source](original.ts.txt) is preserved for comparison.

The previous harness sampled the renderer's last completed GPU result on every frame. A result could be repeated until the next asynchronous readback. tools/foundry-v3.mjs now uses entries appended to gpuSamples during the retained frame window and records the count. This corrects weighting. It does not establish that stale readings alone produced the previous regression.

## Controls and limits

Two local headless Chrome sessions, WebGPU on NVIDIA Lovelace, 1152 × 648 medium, fixed resolution, clear 14:00 sky. Each session loaded the real Warcamp once. The same scene, renderer, player, walkers and vegetation stayed active. Only the static architecture batch or its shader switched. The comparison uses the V2 Foundry and Forge snapshots with the default architecture material. Separately batched objects such as signs stay common in this isolation test. The original V3 and optimized V3 use the exact same geometry. The street camera is closer than the original benchmark's front camera.

Each view warmed all three variants for 80 frames each. Each block discarded 35 settling frames, measured 160 frames and excluded the first two GPU completions to avoid carrying pending queries across variants. All six permutations of the three variants ran once per view per session. The second session reversed the order. CPU measures camera setup, the zero-delta rig update and render submission. Animation, nearby actors, machine load and power management continued throughout. GPU times are quantized in approximately 0.065536 ms steps. Timings include all render passes and are not isolated shader execution times.

## Reproduction

Run from the repository root with the same local dependencies and Chrome. The optional --clocks flag uses read-only NVIDIA telemetry. No GPU power or clock settings are changed.

    node tools/foundry-webgpu.mjs
    node tools/foundry-webgpu.mjs --reverse --clocks
    python tools/foundry-webgpu-report.py

[Forward samples](forward.json) · [Reverse samples and clock readings](reverse.json) · [All measured blocks](blocks.csv) · [Foundry suite](validation.txt)

Each raw frame array contains start time, CPU submission duration, draw calls, submitted triangles and active Foundry triangles. GPU completions have their own array. Only the reverse session collected clock telemetry and image checks. The CSV includes median observed clocks for that session. The shader can be rolled back by restoring streetMotion(garage) at the positionNode assignment. The benchmark changes have no effect on the game.
