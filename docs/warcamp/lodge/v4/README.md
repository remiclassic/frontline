# Huntsmaster’s Lodge V4

[Full-resolution gallery](index.html) · [Performance tables](timings.md) · [Raw crossover runs](validation/measurements.json)

Local review build. No deployment, save migration or new reward logic.

## Visual review

The roof now spans 9.82 local units across the last pair of stations, up from 9.23. The outer pitch starts to flatten earlier. A heavier ridge and exposed outriggers sit above the existing window bays. The gable infill and both roof halves use the same station heights. The taller highlight on each tile comes from its exposed lip. The underside and hidden root stay shaded.

At the door the paired hewn posts rise out of irregular, skewed stone courses. The first proof lost the upper blocks and the stone jaw in shadow. The second pass lifted their local values, brought the footing into the moss and added another broken row of paving. Brown timber, ivory forks, forest enamel and brass use the shared illustrated shader. No global exposure, ink, sky or shadow changes.

Thornback keeps its swept tusks and crown. Frostfang keeps its paired ice fangs. Stonemaw now uses the creature renderer’s actual beastHead geometry, scaled onto a brass plinth with amber accents. Only existing win IDs can install specimens. The trophy and concept shots simulate the three wins in a disposable browser session. The empty gallery is the normal starting state. The existing board, planning desk, bow rack, rolled pack and field chest are joined by a Quartermaster ration sack. Player routes and collider dimensions are unchanged.

The broad entrance is still constrained by the neighbouring shops. The reference has open woodland on both flanks, stronger rim light, finer painted wear and a larger owl in frame. This remains a faceted real-time model. The green roof can read very dark in shade. No terrain or neighbouring structure was moved to recreate the reference. Some architectural cameras clip foreground scenery. The street view retains it. The clay and black passes isolate the static mesh, excluding separate lettering, actors and trophy batches.

## Performance investigation

The original V3 report compared independent page loads. In the matched entrance runs V2 took 6.25 ms and V3 took 7.10 ms on WebGPU. CPU submission increased from 3.75 to 4.15 ms and reported GPU time rose from 1.25 to 1.90 ms. CPU and GPU overlap. Those deltas cannot be added. The earlier measurements cannot by themselves distinguish a mesh regression from changes in the rest of the frame.

The new capture harness builds archived V2 and V3 meshes in isolated collectors, then swaps geometry and shadow callbacks on the same live V4 mesh. The material, renderer, scene, camera, time of day, quality, resolution and visibility settings stay in place. Sampling order is 2, 3, 4, 4, 3, 2, 3, 2, 4 at each view. Each swap allows at least 30 warmup frames, then discards the first 20 of at least 130 samples. The tables take the median of three per-run statistics. The p99 values are sensitive to individual stalls. This tests the static Lodge contribution, not startup or the cost of changing saves. The camp continues to animate, so the total visible scene varies. The archived meshes add test-only memory overhead.

- One indexed opaque DistrictMesh, no material groups. All revisions use the same MeshStandardNodeMaterial and shared illustrated texture path. No extra transparent layer, shader variant, render target, lighting pass or material switch was added. Renderer counters include other scenery and moving actors. Raw results include programs, texture memory, scene bytes, JavaScript heap snapshots, render calls and shadow caster counts where exposed.
- The mesh is generated at construction. The update path changes draw ranges with distance and caps shadow draws at the far band. Existing lanterns, smoke, residents and ink behavior are retained. No new per-frame prop animation or dynamic lighting. The test harness allocates sample records. Heap snapshots are not allocation traces.
- All comparison cameras exercise the close range. Forced LOD captures and the navigation test cover the other ranges. The skyline prefix preserves supports for separately batched trophies. Submitting fewer indices at one range does not guarantee cheaper shading or fewer shadow triangles.
- The WebGPU three-view sweep preceded the last tied sack. The WebGL sweep and final WebGPU entrance check include it. The final entrance run also estimates projected front-facing triangle overlap at 320 × 180 before depth rejection. That CPU estimate measures potential overdraw, not hardware fragment invocations. Shader-level counters and exact GPU overdraw were unavailable.


## Findings

At the entrance, the V2 to V3 change was 23.3 to 23.4 ms on WebGPU and 6.7 to 6.7 ms on WebGL 2. The previously observed entrance median loss did not repeat at the same magnitude. On WebGPU, V3 CPU submission actually fell from 14.9 to 14.3 ms. The most important instability is in the long frames. V4 recorded 23.0 ms median but 123.0 ms p95 and 153.4 ms p99 in the first WebGPU entrance sweep. On emulated WebGL 2, V4 measured 6.1, 8.8 and 10.2 ms respectively. These backends use different quality and resolution settings and cannot be ranked by those numbers.

On this Windows host the WebGPU run used medium quality at 1152 × 648. Emulated touch WebGL 2 used low at 844 × 390. Both backends reported three lights. The first sweep reported 174 programs and four renderer frame calls for WebGPU, 123 programs and three for WebGL 2. The wider scene varied between 394 and 483 visible shadow casters on WebGPU. In the first two consecutive V4 front samples the same geometry returned very different GPU timers. The timing variation within one version and the size of the scene changes prevent assigning the old slowdown to any single cause. V3 did raise the far shadow cap from 2,668 to 3,216 triangles. V4 retains that cap. No additional Lodge draw or texture sampling path was found. No quality settings, trees or draw distances were reduced. Performance approval remains open.

Final static triangle counts by range

|Version|Skyline|Far|Medium|Close|Mesh bytes|
|---|---:|---:|---:|---:|---:|
|V2|420|2,668|10,756|23,900|3,090,240|
|V3|456|3,216|11,360|23,140|3,030,768|
|V4|456|3,216|11,648|24,388|3,207,568|

The last color correction confines moss to the outer stones and moves six thin crack marks to ground vegetation. It follows the three-view sweeps and keeps the same number of primitives. The final WebGPU check uses the corrected mesh. The WebGL images are from the three-view sweep.

## Reproduction

Use Chrome and Playwright Core from the project root. The test harness injects archived builders only for --swap. For clean capture, run the commands sequentially. The V2 and V3 inputs are the before directories in the v3 and v4 galleries respectively.

```powershell
node tools/lodge-v4.mjs baseline3 --base --mass --art
node tools/lodge-v4.mjs forest --mass --art
node tools/lodge-v4.mjs talk4 --visit --warden
node tools/lodge-v4.mjs notice4 --visit
node tools/lodge-v4.mjs gpu4 --bench --swap
node tools/lodge-v4.mjs gl4 --bench --swap --webgl --mobile
node tools/lodge-v4.mjs final4 --entrance --swap --coverage
node tools/lodge-v4-sheets.mjs
```

## Rollback

The [V3 source archive](before/) contains the original Lodge modules. The [rollback patch](rollback.patch) restores only the three changed source files. Check it from the project root before applying. If later edits cause a conflict, compare against the archive before merging. No server, save or database rollback is needed.

```powershell
git apply --check docs/warcamp/lodge/v4/rollback.patch
if ($LASTEXITCODE -eq 0) { git apply docs/warcamp/lodge/v4/rollback.patch }
```


## Final WebGPU entrance check

[Detailed runs](validation/final.json) with the final static geometry and identical camera, material and live scene within the check. Each cell is the median of three runs. The last column counts front-facing triangle samples before depth testing divided by covered pixels.

|Mesh|Median ms|p95 ms|p99 ms|CPU ms|GPU ms|Frame draws|Covered pixels|Layers|
|---|---:|---:|---:|---:|---:|---:|---:|---:|
|V2|9.4|13.9|18.3|5.7|1.31|443|19,452|5.47|
|V3|8.5|14.1|18.6|5.2|1.31|446|21,217|5.30|
|V4|9.7|13.8|17.4|6.1|1.25|430|22,605|5.38|

V4 covers 6.5% more of this frame than V3. The layer estimate rises slightly, but the measured GPU median is a little lower. The slower median coincides with higher CPU submission time. The median gap is smaller than the variation among runs of the same mesh. The same V3 mesh changed from 23.4 to 8.5 ms between the two WebGPU sessions. There is no reliable evidence of a persistent V3 entrance penalty caused by geometry alone. The data do not establish the original root cause. Verify on a quiet machine with a GPU frame capture before release.

## Gameplay and tests

The [Warden dialogue](talk4-visit.jpg) and [board](notice4-visit.jpg) led to [the same contract list](notice4-hunts.jpg) in separate WebGPU browser sessions. The harness positioned the walker at each target and used the normal interaction and menu actions. No hunt was accepted. Tests cover arrival, approach, both walking lanes, pedestal access, progression, existing saves and duplicate wins. Local co-op and persistence checks do not verify live multiplayer. Physical phone and live multiplayer performance and behavior remain unverified.

The additional sightline check casts a ray from the gate verge to the upper merchant sign. The [archived V2 diagnostic](../v3/validation/v3avenue.log) hits Ironwild Tailor at (-13.278, 6.985, 20.755). This is a pre-existing Tailor issue outside the Lodge area, not a V4 regression. The Tailor and its test were left unchanged. The wider suite remains red. Development runs also reported existing portrait import warnings. The isolated silhouette pass loads a separate Three renderer.

TypeScript passed with no emit. The [original regression group](validation/v4r-tests.log) passed 97/97. [Extended checks](validation/v4r-extra.log) passed 58/59. Total 155/156 targeted checks. [Commands](validation/v4-retest.ps1) and [exit codes](validation/v4r-tests.status) are included.
