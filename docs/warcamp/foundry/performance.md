# Mech Foundry performance

Chrome on this Windows host. The same settlement snapshot, clear 14:00 sky and scripted camera path were used for both passes. The original loads from the saved source, with its static vertex positions also copied for the clay review. Desktop is 1152 × 648 medium. Mobile is desktop Chrome touch emulation at 844 × 390 low. Each row takes the median of three runs after warm-up. Each run drops 20 frames and measures 109 frame intervals. The game keeps running between cameras. Other work on this machine, actors and browser scheduling can affect frame times.

Times in ms. CPU measures renderer submission plus a forced visibility update. GPU comes from the in-game timer. Rig is the p95 cost of a zero-delta foundry update, a proxy for transform cost. Boot is one game load per browser configuration. Counts include the whole scene. Mesh and texture columns report scene geometry arrays and renderer texture allocations in MiB.

|Backend / quality|Camera|Build|Frame median / p95 / p99|CPU|GPU|Rig p95|Calls|Triangles|Mesh|Textures|Boot|
|---|---|---|---|---|---|---|---|---|---|---|---|
|WebGL 2 low|front|original|7.7 / 9.7 / 10.5|4.70|0.41|0.1|131|329,946|168.87|52.34|13728|
|WebGL 2 low|front|final LOD|5.8 / 8.6 / 9.3|3.10|0.43|0.1|132|354,998|172.58|57.68|25847|
|WebGL 2 low|front|before LOD tuning|9.4 / 12.2 / 13.7|5.20|0.53|0.2|132|364,826|172.92|52.34|14830|
|WebGL 2 medium|front|original|13.2 / 16.3 / 20.1|9.30|1.88|0.1|269|1,038,365|175.93|76.46|26428|
|WebGL 2 medium|front|rebuild|13.0 / 17.4 / 19.3|9.10|1.74|0.2|267|1,065,280|179.50|76.46|29380|
|WebGPU medium|desk|original|7.2 / 12.4 / 13.2|4.50|1.05|0.1|341|992,271|176.30|76.46|10453|
|WebGPU medium|desk|rebuild|6.7 / 10.5 / 12.9|4.10|1.11|0.1|357|1,019,415|179.86|76.46|8923|
|WebGPU medium|front|original|8.6 / 15.4 / 18.1|5.40|1.25|0.1|415|1,035,112|175.93|76.43|10453|
|WebGPU medium|front|original (lighting test)|9.5 / 15.6 / 17.5|5.80|0.98|0.1|418|1,038,239|174.54|81.80|7987|
|WebGPU medium|front|rebuild|8.3 / 13.7 / 16.2|5.00|1.05|0.1|419|1,066,157|179.64|76.46|8923|
|WebGPU medium|front|rebuild (lighting test)|8.9 / 14.8 / 19.9|5.50|1.05|0.1|422|1,068,786|178.17|81.80|7659|
|WebGPU medium|noLights|original (lighting test)|5.4 / 9.1 / 12.0|2.70|0.52|0.1|149|409,112|174.39|73.80|7987|
|WebGPU medium|noLights|rebuild (lighting test)|4.8 / 8.9 / 11.8|2.50|0.72|0.1|150|441,828|177.80|73.80|7659|
|WebGPU medium|noShadows|original (lighting test)|6.1 / 9.6 / 11.9|3.60|0.66|0.1|150|410,826|174.39|73.80|7987|
|WebGPU medium|noShadows|rebuild (lighting test)|5.4 / 9.4 / 10.0|2.80|0.72|0.1|151|443,542|177.84|73.80|7659|
|WebGPU medium|street|original|9.9 / 18.3 / 24.5|6.40|1.31|0.1|463|1,056,334|176.11|76.43|10453|
|WebGPU medium|street|rebuild|6.9 / 10.7 / 14.3|4.50|1.11|0.1|449|1,086,800|180.01|76.46|8923|
|WebGPU medium|table|original|7.6 / 14.2 / 19.2|4.50|1.11|0.1|356|894,915|176.10|76.46|10453|
|WebGPU medium|table|rebuild|6.5 / 10.7 / 12.3|4.10|1.11|0.1|358|921,591|179.71|76.46|8923|
|WebGPU medium|track|original|6.4 / 10.7 / 14.3|4.10|1.05|0.1|370|942,694|176.11|76.46|10453|
|WebGPU medium|track|rebuild|6.9 / 10.6 / 12.6|4.30|1.18|0.1|374|968,917|179.79|76.46|8923|

The new close batch uses 35,380 triangles and about 4.30 MiB. The old version was embedded in the district. Both versions reuse the camp lights. Shadow and light costs are included in total GPU time. The counters in [runs.json](runs.json) include lights and shadow casters. The lighting test uses separate sessions with the same front camera. The noShadows condition disables shadow casting on the visible lights. The noLights condition also hides those lights. Differences are whole-scene estimates, sensitive to timer granularity and changing system load. They cannot isolate an individual building in the shared shadow map.

On low quality the near threshold now uses the district lowDetailScale of 0.27. At the tested distance the foundry passes 25,860 triangles instead of 35,380. The follow-up run was separate and had a longer boot. This confirms a geometry reduction. The timing change cannot be attributed entirely to the new threshold. Desktop results were captured during active work on the machine, with small LOD grouping changes between the paired views.

The benchmark harness overrides the game camera and freezes stationary rig updates at zero delta for visibility checks. The video steps the actual animation clock separately. Physical devices and online sessions remain untested.