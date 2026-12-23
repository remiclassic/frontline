# Controls and reproduction

## Comparison

Local Chrome with an NVIDIA GeForce RTX 4070 Laptop GPU. Desktop runs use WebGPU or WebGL2, medium quality and 1152 × 648. Emulated touch uses WebGL2, Chrome mobile layout, 844 × 390, a touch-capable viewport, DPR 1 and low quality on the desktop GPU. No physical phone, mobile thermals or multiplayer session was tested.

The timing harness alternates the saved V2 Foundry, Forge and original six-mesh lift rig with the current V3 architecture, instanced lifts and two armor batches. V2 uses the current default shared materials. V3 uses its dedicated material. Each launch keeps surrounding scenery, signs, weather, actors and player loadout common. This compares the changed geometry and rigs inside the playable game, not two historical builds of the entire project. Both rigs advance once per simulation step in rotating order. Only the selected rig and architecture draw. Both simulations contribute overhead to absolute frame time. The separate memory test loads only one variant.

The camera is set before the normal station tick. The front and street lenses use 45° and 62° vertical fields of view. Weather is clear at 14:00. Dynamic resolution is off. All measured frames must match the expected static triangle count. V2 and V3 respectively use 38,996 and 37,168 triangles at full detail, or 27,042 and 25,942 at medium detail for the mobile front camera. Both mobile schedules begin at the front to avoid the LOD hysteresis discrepancy seen after retreating from the street. This checks fixed cameras, not all streaming transitions.

## Measurements

- **Frame pacing.** No GPU timestamps. Each view warms both variants for 80 frames and settles for 60 more. Eight 12-frame blocks form a balanced cycle. Twelve cycles yield 576 intervals per build per camera. The front and street schedules use opposite build orders. The interval runs between adjacent submission starts. CPU time is elapsed renderer submission, excluding camera setup and rig simulation. No slow frames are filtered. The primary session contributes 6,912 intervals across all three configurations.
- **GPU.** A separate launch uses asynchronous timestamp queries with opposite build order. Each view has eight blocks of 30 settling frames and 120 measured intervals, 480 intervals per build. Only completed GPU readings count and two initial completions are dropped per block. This adds 5,760 intervals. Different launches, power states and workload make the two schedules unsuitable for direct overhead estimates.
- **Visuals.** The timed sessions save native canvas captures of both views and versions. The full-scene street check holds the V3 building and animation time constant and swaps the moving rig between V2 and V3, so it includes the instanced lifts as well as armor batching. It counts differing pixels and maximum absolute RGB channel differences before UI and postprocessing. The gallery captures are separate gameplay frames with moving actors. The automated transform test verifies both 13-part mech assemblies through all four refits.
- **Station visit.** After removing the comparison rig and restoring the normal render loop, the harness places the walker at the viewing apron and invokes the KeyE interaction handler. It clicks Yard, Assembly, Stride Trials and Yard, sets 22:00, sends Escape and checks the walker, menu and view offset. The same keyboard entry and exit are used in touch emulation.
- **Clearance.** A temporary copy of the regression suite adds logging before the original assertions. Each of four stock frames is swept through both roles at 121 poses spaced 0.1 seconds apart. These are sampled mesh vertex bounds. They do not guarantee between-sample clearance or cover arbitrary custom fits.
- **Memory.** Each build and renderer gets a fresh browser launch with a single rig. The street camera warms for 120 frames. After each refit, 20 frames settle before recording allocations. V8 collection is requested before sampling the heap on each Assault return. The memory launches are separate from every timing run.

## Reproduce in PowerShell

Use the repository root with the local Node, Python, Playwright Core and Chrome installations. Run sequentially. These commands replace the current evidence in this folder.

    $env:ARMOR_CHECK='1'
    node tools/foundry-final-sweep.mjs
    foreach ($mode in 'gpu','gl','touch') { node tools/foundry-final.mjs $mode --short }
    foreach ($mode in 'touch','gl','gpu') { node tools/foundry-final.mjs $mode }
    foreach ($mode in 'gpu','touch','gl') {
      foreach ($build in 'v2','v3') { node tools/foundry-memory.mjs $mode $build }
    }
    node tools/foundry-final.mjs gl --short --repeat
    python tools/foundry-final-report.py
    python tools/foundry-armor-report.py
    Remove-Item Env:ARMOR_CHECK

Timing rows store submission start, submission duration, draw calls, submitted triangles, active static triangles and selected rig update time. Times are milliseconds. The last start closes the preceding interval. The touch memory pair was collected V3 first. GPU and desktop GL memory pairs ran V2 first.

|Configuration|Queries off|Queries on|Station|
|---|---|---|---|
|WebGPU|[Raw](gpu-short.json)|[Raw](gpu.json)|[Visit](gpu-visit.txt)|
|WebGL2|[Raw](gl-short.json) · [Repeat](gl-short-repeat.json)|[Raw](gl.json)|[Visit](gl-visit.txt)|
|Emulated touch|[Raw](touch-short.json)|[Raw](touch.json)|[Visit](touch-visit.txt)|

[Summary CSV](summary.csv) · [Block CSV](blocks.csv) · [Memory](memory.md) · [Tests](tests.txt) · [TypeScript](tsc.txt)
