# Mech Foundry V3

Local review build. [Open the comparison viewer](index.html) or inspect the [three builds](progression.jpg), [concept](../v2/concept.png), [empty architecture](live-comparison.jpg) and [both walkers](live-assembly.jpg). The two 1536 × 1024 yard views share a 46° vertical field of view. The comparison camera clips foreground obstructions. The empty view hides the walkers in the capture harness only. [Station views](gameplay.jpg) show the player interface.

## Visual review

- [Isolation](materials.jpg) holds V2 geometry, clear weather, sun and camera fixed. The middle column enables the Foundry material and drops the old vertex shading pass. It includes both changes. The purple paving persists there, which is why V3 also changes the underlying stone colors and normals. Actor poses can vary.
- [Clay](forms.jpg) separates modeled changes from shading. The roof uses 108 broader slates in place of 132. The lantern cap, stepped stone feet and staggered paving read differently in silhouette. The drive, piston, deck and rail retain much of their V2 shape. [Surface details](construction.jpg) show the timber joints, iron, rear drive, hook, table and trial lane.
- [Day, sunset and night](light.jpg) show the deeper eaves and warmer pools beside the cooler iron. The smaller sign leaves more room for the crest. The red hull still overlaps the rear drive from straight ahead. The blue walker has open space above the lane. Bright background trees remain prominent, especially against the blue mech. The game retains its own terrain, daylight, Foundry name and castle layout. Sunset still pushes the wood toward red. Hanging pendants retain the camp design.
- Local vertex shading approximates contact and warm spill. Fine fittings can lose cast shadows with the structural shadow mesh. Lighting and foliage settings elsewhere are unchanged.

## Cost and evidence

[CPU and frame-time follow-up](cpu/README.md) covers the latest instanced lift rig, phase-matched timing and 13 tests. See its [rollback section](cpu/method.md) to restore the earlier FoundryView as part of a full V2 restore.

[Updated WebGPU investigation](webgpu/README.md) supersedes the original timing comparison below. It includes interleaved tests, separate launches and image equality checks.

[Benchmark table](performance.md) · [36 samples](runs.json) · [V2 coverage](v2-coverage.json) · [V3 coverage](v3-coverage.json)

The close batch fell by 1,828 triangles (4.7%). Its shadow pass fell from 38,996 to 11,284 (71%). Both use one indexed static batch. Disabling this caster reduced whole-frame median submissions by about 38k and 11k triangles respectively. Animated actors account for some variation. This leaves full detail in the camera draw. Neither mech nor surrounding vegetation was simplified.

The paired WebGPU result regressed by 0.328 ms GPU and 0.5 ms CPU submission at equal draw count. Whole-frame p95 improved by 0.2 ms. The GPU gap persisted with the Foundry caster off and narrowed to 0.066 ms with all shadows off. The V3 caster-off result was slower than normal. Timer steps of about 0.066 ms, session load and separate browser starts limit attribution. The earlier V2 result of 1.38 ms was itself above this rerun's 1.05 ms. These runs cannot establish a cause for the historical V1 to V2 difference or a reliable V3 speedup.

The dedicated material still samples the same two atlases. It changes tint, trim luminance, glint and roughness math. WebGPU reported 200 to 206 resident programs and median 85 to 85 scene materials. Resource counts cannot measure actual pipeline switches or instruction cycles. The Foundry uses one material per static draw. WebGL texture allocations differed substantially across sessions, particularly desktop (94 to 131 MiB). No new texture asset was introduced. The WebGL sessions had different load times and were run separately. Treat the faster emulated intervals cautiously.

Software rasterization at the front camera counted 4.028 to 3.998 front-facing samples per covered pixel before depth rejection. This small change suggests similar geometric overlap. It excludes other actors, shadows and early depth rejection. Actual fragment invocations and GPU hardware counters were unavailable.

## Gameplay

[12 passing tests and browser log](validation.txt) cover navigation, camera release, interactions, equipped parts, walk cycle, LOD hysteresis, planar stone normals and shadow range restoration. The live visit opened Yard, Assembly and Stride Trials and restored the walker with the view offset disabled.

|Frame|Assembly|Stride Trials|
|---|---|---|
|Scout|Pass|Pass|
|Assault|Pass|Pass|
|Support|Pass|Pass|
|Siege|Pass|Pass|

Each role used 121 samples at 0.1 s per frame type. [V2 measured envelopes](../v2/clearance.md) are the reference dimensions. V3 reran the bounds assertions. Continuous contact between samples and arbitrary custom fits remain unverified. Low quality used Chrome touch emulation at 844 × 390 on desktop. Physical mobile hardware, network synchronization and live multiplayer visits were not tested.

## Source and reproduction

- src/warcamp/Foundry.ts wires the kit, sign, crest, platform fittings and shadow range.
- src/warcamp/FoundryForge.ts builds the roof, plinths, hoist, machinery finishes, paving and planting.
- src/warcamp/IndustrialLantern.ts supplies cached desk and lane lights.
- src/warcamp/IronwildArchitecture.ts gates the material and contact shading behind the Foundry option.
- tests/warcampFoundry.test.ts adds the normal and shadow checks.

From the repository root run npm run typecheck and node node_modules/vitest/vitest.mjs run tests/warcampFoundry.test.ts. For captures use node tools/foundry-v3.mjs followed by the arguments below. The optional --pin reads a local snapshot of top-level src/warcamp TypeScript files from tmp/v3-pinned. Omit it to use the working tree. Run sequentially.

    v1 --trees --art
    v2 --mass --art
    v3 --mass --art
    isolation --sample --art
    live --rig --visit
    v3 --bench --effects
    v2 --bench --effects
    v2GL --webgl --bench --pair
    v3GL --webgl --bench --pair

Save both WebGPU logs and both GL logs as separate UTF-8 files. Pass their paths to python tools/foundry-v3-report.py to rebuild the sheets and table. For each FOUNDRY_PASS environment value v2 and v3 run node node_modules/vitest/vitest.mjs run --config tools/foundry-v3-coverage.config.mjs for the overlap estimates.

## Rollback to V2

Back up any subsequent edits before restoring these files from the repository root in PowerShell.

    $saved = 'docs/warcamp/foundry/v3/v2'
    Copy-Item "$saved/Foundry.ts.txt" src/warcamp/Foundry.ts
    Copy-Item "$saved/FoundryForge.ts.txt" src/warcamp/FoundryForge.ts
    Copy-Item "$saved/warcampFoundry.test.ts.txt" tests/warcampFoundry.test.ts

This leaves the opt-in shader dormant and the new lamp module unused. For a source-level restore, compare the shared IronwildArchitecture.ts with its saved copy first, preserving any unrelated changes, and remove IndustrialLantern.ts only if still unused. Restart the local server and rerun typecheck and the Foundry suite.


