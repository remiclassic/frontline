# Mech Foundry · Street performance

The new rig reduced street median frame time and p95 against both controls on this machine. The prior V3 penalty relative to V2 was small and inconsistent in this repeat. Grouping the armor parts produced a more consistent improvement than the earlier gap alone would suggest.

[Compare the images](index.html) · [Summary CSV](summary.csv) · [WebGPU frames](gpu.json) · [WebGL2 frames](gl.json) · [Tests](tests.txt)

## Street results

Local Chrome at 1152 × 648, medium, clear 14:00. Times in milliseconds, GPU queries off. Each row covers 720 frame intervals. CPU measures renderer submission and may include synchronization. Rig is the update duration of the selected walker pair. Calls are whole-scene median draw counts reported by Three.

|Backend|Version|Frame median|Frame p95|CPU median|Rig median|Calls|
|---|---|---:|---:|---:|---:|---:|
|WebGPU|V2|9.485|15.265|6.785|0.035|424|
|WebGPU|Prior V3|9.385|15.450|6.663|0.035|420|
|WebGPU|New V3|9.070|14.630|6.408|0.050|420|
|WebGL2|V2|8.625|13.295|6.278|0.035|306|
|WebGL2|Prior V3|8.690|13.105|6.403|0.030|302|
|WebGL2|New V3|8.178|12.105|5.888|0.035|254|

The new rig beat prior V3 in 45 of 60 adjacent three-build groups on WebGPU and 51 of 60 on WebGL2, using each group's median frame intervals. Against V2 it won 40 and 41 groups respectively. The front camera also improved. Its median moved from 9.895 to 9.295 ms on WebGPU and from 5.875 to 5.588 ms on WebGL2 across 288 intervals per version.

## Change and fidelity

In src/warcamp/FoundryView.ts each displayed mech now uses one Three BatchedMesh for its 13 moving armor meshes. The original hierarchy still poses the limbs, lamps, standard and hook anchors. The batch receives the original geometry and enamel material, including finish attributes. The frame's nonuniform scale stays outside the local joint transforms. Each piece retains frustum testing, shadow casting and receiving. Replacement and disposal free the batch. No other facilities, mech combat code, scenery, resolution, foliage or distance settings changed.

Three's WebGPU backend still issues separate draws within a batch. It can reuse submission state and avoid repeated object work. WebGL2 reports 48 fewer draws than prior V3 across camera and shadow passes. Pose synchronization now takes slightly longer. The summary includes all versions to make that tradeoff visible.

The new test in tests/warcampFoundry.test.ts verifies the two sets of 13 parts, vertex counts, shadow flags and world transforms through all four refits. All 14 tests passed, including the four clearance sweeps. [TypeScript](typecheck.txt) passed.

The gallery uses direct RGB scene captures from the same pose before and after batching, outside the timing windows. They exclude UI and postprocessing. WebGPU changed 259 of 746,496 street pixels, with 56 exceeding eight channel levels. WebGL2 changed 68, with 41 exceeding eight levels. At the front 10 and 5 pixels changed respectively. The views are not pixel-identical. Mech silhouettes, lamps, joints and distant vegetation remained intact on visual inspection. The street camera crops part of the blue walker in both versions.

## Controls and reproduction

Each backend loaded one local Warcamp and switched between V2, the previous optimized V3 and the new V3. The two V3 variants share the same static mesh. The V2 control uses the saved V2 architecture and pre-instancing rig. Other props, signage and actors remain common. All three rigs advance on the same simulation delta, in rotating order. Only one draws. This adds harness overhead to absolute frame times. Every interval checks the static detail level, 38,996 triangles for V2 and 37,168 for both V3 builds.

The primary runs warm each build for 60 frames per view and settle another 60 after the image checks. Blocks alternate every 12 frames through all six version permutations, repeated 10 times for the street and four for the front. All intervals including transitions are retained. The separate timer pass reverses the order, discards 24 settling frames per block, measures 96 intervals and skips the first two asynchronous GPU completions. Raw frame arrays list start, submission time, calls, triangles, active static triangles and rig time. The final start closes the preceding interval. Results do not predict every device or session.

Run sequentially from the repository root with local Chrome and the installed dependencies.

    node tools/foundry-street.mjs gpu
    node tools/foundry-street.mjs gl
    node tools/foundry-street.mjs gl --queries
    node tools/foundry-street.mjs gpu --queries
    python tools/foundry-street-report.py
    node node_modules/vitest/vitest.mjs run tests/warcampFoundry.test.ts
    node node_modules/typescript/bin/tsc --noEmit

For rollback compare [the prior rig](prior.ts.txt) with src/warcamp/FoundryView.ts and revert the armor batching changes. Remove the matching transform test if reverting. Preserve any later edits.

## Separate timer and memory checks

|Backend|Version|GPU median ms|Resolved readings|Frame median ms|Frame p95 ms|
|---|---|---:|---:|---:|---:|
|WebGPU|V2|1.409|188|12.103|18.845|
|WebGPU|Prior V3|1.376|190|12.335|18.645|
|WebGPU|New V3|1.376|189|11.660|17.750|
|WebGL2|V2|4.466|260|13.455|15.720|
|WebGL2|Prior V3|4.459|247|13.080|15.455|
|WebGL2|New V3|4.136|248|13.123|15.065|

[WebGPU timer data](gpu-timer.json) · [WebGL2 timer data](gl-timer.json)

These were independent launches with 576 intervals per version per backend. In the WebGL2 timer run the new frame median was 0.043 ms above prior V3 even though the CPU, GPU and p95 measurements were lower. The two armor batches hold 3,751,440 bytes (3.58 MiB) of vertex attributes for the tested pair in addition to the original model arrays. This measures CPU-side batch attributes, excluding driver allocations and matrix textures. Physical mobile devices and multiplayer are unverified.

## Station visit

In a separate WebGPU launch the station opened with the interaction binding, switched between [Yard](live-lens0.jpg), [Assembly](live-lens1.jpg) and [Stride Trials](live-lens2.jpg), returned to [Yard at night](live-night.jpg) and closed with the walker visible and camera offset disabled.
