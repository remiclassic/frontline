# V2 and V3 performance

Local Chrome, pinned top-level Warcamp TypeScript sources for the paired comparison, same Windows host and front camera at 14:00 in clear weather. Desktop is medium quality at 1152 x 648. Mobile is a desktop touch viewport at 844 x 390 on low quality. These are whole-scene numbers from separate sessions. Ambient actors, background load and shader compilation can vary. No vegetation, mech or district distance reductions were used.

Each row is the median of three runs. After waiting for 30 frames initially, each run discards 20 samples, then keeps 110 frames and 109 intervals. CPU measures render submission plus the camera harness visibility update. GPU uses the game timer. The rig column is the p95 time of that extra zero-delta update, a proxy for animation overhead. Boot measures one game load per session. Mesh memory counts scene geometry arrays. Texture memory uses renderer allocations.

|Renderer|Quality|Build|Frame ms median / p95 / p99|CPU ms|GPU ms|Rig ms|Calls|Triangles|Mesh MiB|Textures MiB|Boot ms|
|---|---|---|---|---|---|---|---|---|---|---|---|
|WebGPU|medium|V2|6.5 / 10.5 / 12.3|4.00|1.05|0.1|421|1,267,902|197.05|131.08|7633|
|WebGPU|medium|V3|7.0 / 10.3 / 12.0|4.50|1.38|0.1|421|1,238,916|196.78|131.12|7949|
|WebGL 2|medium|V2|7.8 / 11.3 / 13.5|4.90|1.68|0.1|272|1,268,612|197.04|93.76|38737|
|WebGL 2|medium|V3|6.9 / 10.0 / 11.4|4.50|1.69|0.1|272|1,239,004|196.65|131.12|21307|
|WebGL 2|low|V2|6.4 / 9.6 / 11.4|3.50|0.50|0.1|136|460,304|191.86|69.67|18385|
|WebGL 2|low|V3|4.2 / 5.1 / 6.3|2.20|0.49|0.1|136|458,752|191.19|75.00|16237|

## Lighting and geometry

The WebGPU lighting sweep first disables shadow casting, then hides the visible lights. Differences are whole-scene estimates and can be smaller than measurement noise. No new dynamic light was added.

- V2 GPU medians were 1.049 ms normally, 1.049 without the static foundry caster, 0.852 without shadows and 0.655 without lights. Far, medium and close geometry use 12,544, 27,042, 38,996 triangles. The foundry batch uses 4.89 MiB.
- V3 GPU medians were 1.376 ms normally, 1.573 without the static foundry caster, 0.918 without shadows and 0.590 without lights. Far, medium and close geometry use 11,284, 25,942, 37,168 triangles. The foundry batch uses 4.57 MiB.

[Raw samples](runs.json) · [Forced LOD comparison](distance.jpg). The existing district hysteresis is unchanged. Frames are forced to each detail level. This does not measure traversal hitches.