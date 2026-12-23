# Memory verification

All sizes are MiB. Each row comes from a fresh launch with one build and one pair of walkers. The first street measurement follows 120 warmup frames with Assault and Scout. Renderer totals are from Three. The JS figure is used V8 heap after a collection. Backing storage includes typed arrays. These counters overlap and should not be summed.

|Renderer|Build|Static arrays|Rig arrays|Armor subset|Uploaded buffers¹|Scene renderer|Scene textures|JS heap|Backing storage|
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
|WebGPU|V2|4.889|3.199|0.0|8.085|342.933|164.233|162.178|310.337|
|WebGPU|V3|4.573|6.777|3.578|8.368|343.313|164.235|161.813|313.719|
|WebGL2|V2|4.889|3.199|0.0|8.085|342.889|164.233|164.096|310.278|
|WebGL2|V3|4.573|6.777|3.578|8.368|323.065|142.927|163.208|315.155|
|Emulated touch|V2|4.889|3.199|0.0|8.085|255.653|86.855|161.139|306.175|
|Emulated touch|V3|4.573|6.777|3.578|8.368|256.026|86.857|160.411|309.55|

¹ Uploaded buffers are Foundry geometry and instance buffers with a backend allocation, deduplicated by buffer object. Matrix textures, programs and uniform buffers are outside this column. The static and rig columns count unique backing arrays referenced by the Foundry mesh and gantry scene graph, including transform carriers. They exclude unrelated scenery and separately batched signs. The armor column is part of the rig total. These measurements do not cover all process RAM, driver overhead or hardware VRAM.

## Repeated refits

Each cycle switches Assault → Siege → Support → Scout → Assault. The renderer has 20 frames per refit. The same frame and loadout are compared at steps 0, 4 and 8. Geometry totals in the first column include all scene-referenced Foundry vertex and index arrays.

|Mode|Build|Foundry arrays|Scene renderer|Scene geometries|JS heap|
|---|---|---:|---:|---:|---:|
|[WebGPU](gpu-v2-memory.json)|V2|8.088 → 8.088 → 8.088|342.933 → 342.931 → 342.933|416 → 416 → 417|162.178 → 162.064 → 163.248|
|[WebGPU](gpu-v3-memory.json)|V3|11.35 → 11.35 → 11.35|343.313 → 343.288 → 343.291|398 → 399 → 400|161.813 → 162.845 → 163.148|
|[WebGL2](gl-v2-memory.json)|V2|8.088 → 8.088 → 8.088|342.889 → 342.889 → 342.892|416 → 417 → 418|164.096 → 164.833 → 164.802|
|[WebGL2](gl-v3-memory.json)|V3|11.35 → 11.35 → 11.35|323.065 → 323.039 → 323.042|378 → 379 → 380|163.208 → 164.355 → 164.493|
|[Emulated touch](touch-v2-memory.json)|V2|8.088 → 8.088 → 8.088|255.653 → 255.651 → 255.654|350 → 350 → 351|161.139 → 161.645 → 162.043|
|[Emulated touch](touch-v3-memory.json)|V3|11.35 → 11.35 → 11.35|256.026 → 256.002 → 256.008|332 → 332 → 334|160.411 → 161.602 → 161.87|

[All 54 observations](memory.csv). The first cycle can allocate additional materials and programs. Other actors, transient effects and cache lifetimes can change scene totals. Two cycles do not establish long-session leak freedom.