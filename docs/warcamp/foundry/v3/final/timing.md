# Measured timing

Each cell shows V2 → optimized V3 in milliseconds. CPU is renderer submission. The two schedules use separate launches.

## Frame pacing with GPU queries off

|Renderer|View|Frame median|Frame p95|CPU median|Median draws|
|---|---|---:|---:|---:|---:|
|WebGPU|Front|8.780 → 8.715|14.330 → 13.700|6.383 → 6.310|460 → 456|
|WebGPU|Street|9.482 → 9.658|15.030 → 15.720|6.740 → 6.928|423 → 419|
|WebGL2|Front|7.562 → 7.810|15.225 → 14.355|5.480 → 5.657|313 → 309|
|WebGL2|Street|12.010 → 12.307|19.365 → 19.285|8.938 → 9.145|306 → 302|
|Touch WebGL2|Front|5.353 → 5.400|6.290 → 6.605|3.325 → 3.360|143 → 139|
|Touch WebGL2|Street|5.843 → 5.740|7.090 → 6.880|3.855 → 3.795|164 → 160|

## GPU timing enabled

|Renderer|View|Frame median|Frame p95|CPU median|GPU median|
|---|---|---:|---:|---:|---:|
|WebGPU|Front|7.013 → 6.402|12.155 → 10.570|4.992 → 4.540|1.376 → 1.507|
|WebGPU|Street|7.808 → 8.928|13.615 → 13.990|5.798 → 6.460|2.359 → 1.901|
|WebGL2|Front|13.180 → 12.185|33.115 → 38.485|9.732 → 8.807|5.178 → 4.551|
|WebGL2|Street|13.015 → 12.818|59.740 → 25.315|9.900 → 9.928|5.301 → 5.040|
|Touch WebGL2|Front|4.360 → 4.195|7.135 → 5.815|2.640 → 2.475|0.592 → 0.605|
|Touch WebGL2|Street|4.575 → 4.697|6.700 → 6.930|2.940 → 3.038|1.030 → 0.643|

[Raw summary](summary.csv) · [Per block](blocks.csv) · [Protocol](method.md)