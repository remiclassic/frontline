# Measured timing

Each cell shows V2 → optimized V3 in milliseconds. CPU is renderer submission. The two schedules use separate launches.

## Frame pacing with GPU queries off

|Renderer|View|Frame median|Frame p95|CPU median|Median draws|
|---|---|---:|---:|---:|---:|
|WebGPU|Front|8.295 → 7.890|13.160 → 12.865|5.952 → 5.585|460 → 456|
|WebGPU|Street|6.497 → 6.155|10.950 → 9.845|4.580 → 4.215|435 → 431|
|WebGL2|Front|8.565 → 8.200|44.545 → 44.525|6.320 → 5.987|314 → 262|
|WebGL2|Street|12.877 → 12.412|48.795 → 66.130|9.600 → 9.270|305 → 253|
|Touch WebGL2|Front|8.312 → 7.697|11.575 → 11.395|5.170 → 4.683|143 → 115|
|Touch WebGL2|Street|9.090 → 8.690|14.060 → 13.580|6.098 → 5.553|163 → 135|

## GPU timing enabled

|Renderer|View|Frame median|Frame p95|CPU median|GPU median|
|---|---|---:|---:|---:|---:|
|WebGPU|Front|6.520 → 6.178|11.110 → 10.470|4.572 → 4.195|2.163 → 2.163|
|WebGPU|Street|6.482 → 6.310|13.145 → 11.430|4.620 → 4.412|2.556 → 2.294|
|WebGL2|Front|9.450 → 9.252|13.160 → 13.515|6.960 → 6.660|3.560 → 3.237|
|WebGL2|Street|11.890 → 11.438|17.535 → 15.935|9.115 → 8.717|4.148 → 3.699|
|Touch WebGL2|Front|8.490 → 7.795|12.745 → 11.065|5.270 → 4.758|0.938 → 0.765|
|Touch WebGL2|Street|8.040 → 8.005|11.015 → 11.250|5.298 → 5.240|0.748 → 0.840|

[Raw summary](summary.csv) · [Per block](blocks.csv) · [Protocol](method.md)