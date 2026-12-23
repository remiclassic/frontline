# Production polish measurements


## Combined fixed-step workload in milliseconds

| Per side | Mean | p95 | AI | Vehicles | Navigation flush |
| --- | --- | --- | --- | --- | --- |
| 6 | 0.0496 → 0.0531 | 0.0610 → 0.0690 | 0.0332 → 0.0354 | 0.0107 → 0.0109 | 0.0005 → 0.0005 |
| 12 | 0.0739 → 0.0662 | 0.1050 → 0.0840 | 0.0549 → 0.0490 | 0.0122 → 0.0125 | 0.0006 → 0.0005 |
| 20 | 0.1583 → 0.1383 | 0.2120 → 0.2290 | 0.1335 → 0.1170 | 0.0149 → 0.0129 | 0.0007 → 0.0006 |
| 32 | 0.2305 → 0.2028 | 0.4520 → 0.3570 | 0.1943 → 0.1738 | 0.0222 → 0.0173 | 0.0008 → 0.0008 |
| 50 | 0.3472 → 0.3257 | 1.0120 → 0.9930 | 0.2938 → 0.2804 | 0.0248 → 0.0216 | 0.0009 → 0.0010 |

## Fixed poses at 1366 × 768

| API | Rigs | Draws | Triangles | Animation ms | GPU ms | Frame interval p95 ms | Focused FPS |
| --- | --- | --- | --- | --- | --- | --- | --- |
| WebGPU | 24 | 1002 → 1009 | 528104 → 569626 | 0.67 → 0.6 | 0.58 → 0.56 | 4.3 → 4.3 | 237.9 → 240.04 |
| WebGPU | 48 | 1798 → 1809 | 699028 → 739590 | 0.87 → 0.79 | 0.61 → 0.59 | 4.3 → 4.3 | 238.33 → 240.04 |
| WebGPU | 96 | 3388 → 3399 | 1040590 → 1079072 | 1.33 → 1.22 | 0.68 → 0.66 | 8.4 → 8.3 | 206.47 → 220.92 |
| WebGL 2 | 24 | 151 → 162 | 528168 → 569754 | 0.59 → 0.55 | 1.96 → 2.09 | 4.3 → 4.3 | 238.34 → 238.75 |
| WebGL 2 | 48 | 151 → 162 | 699028 → 739590 | 0.84 → 0.86 | 1.5 → 1.63 | 4.3 → 4.3 | 240.05 → 239.17 |
| WebGL 2 | 96 | 151 → 162 | 1040622 → 1079104 | 1.41 → 1.42 | 2.01 → 2.07 | 8.3 → 8.3 | 209.86 → 215.83 |

## Oakheart phase medians at 1366 × 768

| API | Per side | Draws | Triangles | Frame interval p95 ms | Focused FPS |
| --- | --- | --- | --- | --- | --- |
| WebGPU | 12 | 191 → 491 | 411066 → 454382 | 4.3 → 4.3 | 234.8 → 240 |
| WebGPU | 20 | 235 → 254 | 475263 → 491614 | 4.3 → 4.3 | 234.8 → 239.6 |
| WebGPU | 50 | 235 → 514 | 411798 → 515199 | 8.3 → 4.3 | 224.8 → 234.8 |
| WebGL 2 | 12 | 146 → 190 | 386277 → 508676 | 4.3 → 4.3 | 239.1 → 240 |
| WebGL 2 | 20 | 146 → 191 | 390774 → 530647 | 4.3 → 4.3 | 238.2 → 240 |
| WebGL 2 | 50 | 146 → 156 | 485661 → 458440 | 8.4 → 4.3 | 194.9 → 237.7 |

## Collected heap after match teardown

| Map | Cycles | First MiB | Last MiB | Geometry range | Material range |
| --- | --- | --- | --- | --- | --- |
| oakheart | 24 | 53.63 | 66.49 | 98–105 | 17–17 |
| valley | 24 | 48.4 | 59.13 | 98–103 | 21–21 |

Active run lasted 3603.491 wall seconds with 0 recorded errors.

## Headless session samples

| Round | Map | Latest clock s | Post-GC MiB | Geometries | Textures | Materials | Max jobs | Max nav queue | Max grenades |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | oakheart | 599 | 53.57–54.37 | 93–93 | 13–13 | 21–21 | 4 | 0 | 3 |
| 2 | valley | 596 | 45.55–46.61 | 94–94 | 13–13 | 25–25 | 4 | 0 | 2 |
| 3 | oakheart | 600 | 55.39–56.01 | 88–88 | 13–13 | 21–21 | 3 | 0 | 5 |
| 4 | valley | 590 | 46.82–47.42 | 94–94 | 13–13 | 25–25 | 3 | 0 | 2 |
| 5 | oakheart | 591 | 55.38–55.89 | 88–88 | 13–13 | 21–21 | 4 | 0 | 5 |
| 6 | valley | 461 | 46.78–47.44 | 93–105 | 13–13 | 25–25 | 4 | 9 | 2 |

Each arrow reads from the baseline to the revision. FPS is omitted when the browser did not have focus for a complete sample. The fixed pose run overrides simulation. Oakheart uses three short gameplay windows. Timing varies with concurrent host work. The headless session samples include map changes and warmup. See [test conditions](../PHASE10B.md).
