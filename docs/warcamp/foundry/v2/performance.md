# V1 and V2 performance

Local Chrome, pinned top-level Warcamp TypeScript sources for the paired comparison, same Windows host and front camera at 14:00 in clear weather. Desktop is medium quality at 1152 × 648. Mobile is a desktop touch viewport at 844 × 390 on low quality. These are whole-scene numbers from separate sessions. Ambient actors, background load and shader compilation can vary. No vegetation, mech or district distance reductions were used.

Each row is the median of three runs. After waiting for 30 frames initially, each run discards 20 samples, then keeps 110 frames and 109 intervals. CPU measures render submission plus the camera harness visibility update. GPU uses the game timer. The rig column is the p95 time of that extra zero-delta update, a proxy for animation overhead. Boot measures one game load per session. Mesh memory counts scene geometry arrays. Texture memory uses renderer allocations.

|Renderer|Quality|Build|Frame ms median / p95 / p99|CPU ms|GPU ms|Rig ms|Calls|Triangles|Mesh MiB|Textures MiB|Boot ms|
|---|---|---|---|---|---|---|---|---|---|---|---|
|WebGPU|medium|V1|7.4 / 12.0 / 12.7|4.60|0.98|0.1|414|1,091,875|197.24|81.80|8303|
|WebGPU|medium|V2|7.1 / 11.5 / 13.9|4.10|1.38|0.1|415|1,133,983|197.79|81.80|9041|
|WebGL 2|medium|V1|6.1 / 7.3 / 7.8|3.90|1.82|0.1|268|1,094,950|197.19|81.80|19832|
|WebGL 2|medium|V2|6.7 / 10.0 / 11.3|4.20|1.84|0.1|263|1,131,130|197.57|81.77|19588|
|WebGL 2|low|V1|4.2 / 4.9 / 5.5|2.20|0.47|0.1|135|350,460|191.32|57.68|14906|
|WebGL 2|low|V2|4.2 / 5.3 / 6.1|2.30|0.54|0.1|135|351,558|191.87|57.68|15366|

## Lighting and geometry

The WebGPU lighting sweep first disables shadow casting, then hides the visible lights. Differences are whole-scene estimates and can be smaller than measurement noise. No new dynamic light was added.

- V1 GPU medians were 0.983 ms normally, 0.721 without shadows and 0.590 without lights. Far, medium and close geometry use 10,144, 25,860, 35,380 triangles. The foundry batch uses 4.30 MiB.
- V2 GPU medians were 1.376 ms normally, 0.918 without shadows and 0.721 without lights. Far, medium and close geometry use 12,544, 27,042, 38,996 triangles. The foundry batch uses 4.89 MiB.

[Raw samples](runs.json) · [Forced LOD comparison](distance.jpg). The existing district hysteresis is unchanged. V2 adjusts only the foundry low-quality detail scale from 0.27 to 0.23 because the paved apron extends the nearest bounding face toward the camera. The automated test crosses all four detail levels in both directions. The stills force the four index ranges for inspection. These runs do not measure hitching during continuous traversal.