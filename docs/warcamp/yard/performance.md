# Yard performance review

## WebGPU · medium · 1152 × 648

**Original** · boot 10923 ms · 174.93 MiB scene geometry · 81.80 MiB textures (37) · 3 lights · 413 shadow casters.

|View|Calls|Triangles|Frame ms|CPU submit ms|GPU ms|
|---|---:|---:|---|---|---|
|front|391|990787|19.90 / 26.50 / 39.90|13.00 / 15.70 / 16.30|1.25 / 2.16 / 3.21|
|street|423|1035155|8.40 / 11.80 / 12.60|5.20 / 7.70 / 8.20|0.98 / 1.05 / 1.11|
|inside|404|1009262|9.40 / 13.10 / 13.80|6.40 / 9.00 / 9.40|1.18 / 1.25 / 1.31|
|machine|344|980248|7.30 / 10.70 / 13.70|4.80 / 6.90 / 7.10|1.05 / 1.11 / 1.11|
|night|395|1021498|7.50 / 10.00 / 10.80|4.90 / 7.10 / 7.60|0.98 / 1.05 / 1.05|
|service|537|1131622|7.80 / 11.50 / 12.40|5.70 / 8.70 / 9.60|1.25 / 1.31 / 1.31|

**Redesign** · boot 8332 ms · 177.27 MiB scene geometry · 81.77 MiB textures (36) · 3 lights · 414 shadow casters.

Yard shell 3.26 MiB. The two rotor callbacks together averaged 14.4 µs per rendered pair. Shell shadow submissions totaled 3044 through the night view, averaging 412 triangles each.

|View|Calls|Triangles|Frame ms|CPU submit ms|GPU ms|
|---|---:|---:|---|---|---|
|front|376|1011454|8.50 / 12.50 / 15.20|5.20 / 7.90 / 8.20|1.38 / 1.44 / 1.44|
|street|403|1050362|7.30 / 10.90 / 11.70|4.80 / 7.00 / 7.50|1.05 / 1.11 / 1.18|
|inside|422|1032690|7.50 / 10.60 / 11.10|4.90 / 7.20 / 8.10|1.70 / 1.83 / 2.03|
|machine|391|1014154|7.60 / 10.60 / 13.40|4.90 / 7.30 / 8.10|1.11 / 1.44 / 1.44|
|night|395|1040469|6.50 / 10.20 / 12.10|4.00 / 6.10 / 7.10|1.25 / 1.38 / 1.44|
|service|507|1149781|7.40 / 11.30 / 11.90|5.70 / 8.80 / 9.50|1.64 / 1.70 / 1.70|

## WebGL 2 · low · 844 × 390 touch emulation

**Original** · boot 49634 ms · 169.35 MiB scene geometry · 52.34 MiB textures (32) · 3 lights · 337 shadow casters.

|View|Calls|Triangles|Frame ms|CPU submit ms|GPU ms|
|---|---:|---:|---|---|---|
|front|90|273416|7.40 / 9.50 / 10.90|4.20 / 5.60 / 6.00|0.40 / 1.16 / 2.18|
|street|99|281767|6.60 / 8.10 / 8.50|4.00 / 5.00 / 5.10|0.46 / 0.97 / 2.01|
|inside|101|298475|7.20 / 9.30 / 10.80|4.30 / 5.60 / 6.70|0.43 / 0.94 / 2.85|
|machine|87|272135|6.70 / 8.30 / 8.50|4.00 / 4.80 / 5.10|0.40 / 0.96 / 2.46|
|night|90|258912|5.00 / 7.30 / 7.50|2.90 / 4.50 / 4.60|0.52 / 0.91 / 3.08|
|service|140|394102|8.50 / 11.30 / 12.10|5.80 / 7.90 / 8.30|0.57 / 0.67 / 0.70|

**Redesign** · boot 19021 ms · 171.41 MiB scene geometry · 57.68 MiB textures (33) · 3 lights · 306 shadow casters.

Yard shell 3.26 MiB. The two rotor callbacks together averaged 6.6 µs per rendered pair. Shell shadow submissions totaled 0 through the night view, averaging 0 triangles each.

|View|Calls|Triangles|Frame ms|CPU submit ms|GPU ms|
|---|---:|---:|---|---|---|
|front|93|292560|4.50 / 6.80 / 7.70|2.30 / 3.70 / 4.50|0.37 / 0.46 / 1.61|
|street|98|300921|4.50 / 7.20 / 7.50|2.40 / 4.30 / 4.40|0.36 / 0.50 / 1.55|
|inside|104|324933|4.40 / 6.70 / 7.10|2.30 / 4.10 / 4.40|0.39 / 0.49 / 1.56|
|machine|90|291477|4.50 / 7.20 / 7.60|2.40 / 4.30 / 4.60|0.40 / 0.73 / 1.87|
|night|93|278254|4.40 / 6.40 / 7.20|2.20 / 4.00 / 4.40|0.34 / 0.66 / 1.59|
|service|145|394776|4.20 / 5.30 / 5.70|2.60 / 3.50 / 4.30|0.60 / 2.25 / 2.79|

## Method

Timings show median / p95 / p99. Each cell takes the middle result of three runs. Each run discards 20 startup samples and uses the next 110 frames. Cameras warm up before sampling. CPU covers render submission. GPU timing comes from the game renderer and may lag the camera. The frame interval includes other work. Calls and triangles are the frame counters at the end of each run. Memory is a front-view snapshot. Boot measures a single page load per configuration.

The same Windows machine and Chrome installation ran all captures. The fixture pins the original settlement layout, the local workshop implementation, time, weather and camera poses. Resident motion and concurrent development workloads varied. These are whole-scene observations, with no dedicated GPU isolation. Touch emulation tests browser layout and low settings on desktop hardware. Physical phone thermals and memory limits remain unmeasured.

No new dynamic lights or unique textures are allocated for the Yard. Lantern anchors reuse the existing light budget. The scene counters include the castle, other shops, crowds and effects. One shadow caster uses only the structural prefix, while the shafts cast no live shadows. Callback times include distance checks and timing instrumentation. The original workshop shared scenery batches, so an isolated original mesh size and original Yard-only shadow cost are unavailable. No per-light or per-pass GPU timestamps were available. See samples.json for the individual results and service-menu frame samples.
