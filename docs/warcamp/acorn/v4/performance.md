# The Copper Acorn · V4 local benchmark

The V3 archive was replayed using the same browser script and quality settings as V4. Local Chrome on Windows. GPU means WebGPU high at 1920 × 1080. GL means WebGL2 medium at 1152 × 648. Touch means WebGL2 low at 844 × 390 in desktop touch emulation. This is not physical mobile evidence.

## Geometry

Tier | V3 | V4 main | V4 including 32 battens | Change
--- | --- | --- | --- | ---
Street / coarse | 31,844 | 30,162 | 30,546 | −4.1%
Middle | 65,356 | 71,678 | 72,062 | +10.3%
Near | 82,536 | 90,678 | 91,062 | +10.3%

Index counts divided by three. Includes 384 triangles in the extra instanced draw and excludes identical cellar bottle instances and sign lettering in both releases. The main geometry buffer grows from 12,383,632 to 12,969,252 bytes. The growth pays for relief courses, angular corner cuts, articulated plants and joinery. The secondary seals are deferred at street distance. The new battens do not cast shadows. The atlas is 124,616 bytes on disk.

Run | Active tavern triangles | Boot ms | Scene geometry bytes | Texture metric | Casters | Lights
---|---|---|---|---|---|---
V3 GL | 65356 | 67301 | 168406225 | 62359832 | 463 | 3
V4 GL | 72062 | 69664 | 169322553 | 88563962 | 434 | 3
V3 GPU | 82536 | 23686 | 168138001 | 137978082 | 446 | 3
V4 GPU | 91062 | 22474 | 168641565 | 155797562 | 443 | 3
V3 Touch | 31844 | 30553 | 161232820 | 53839284 | 371 | 3
V4 Touch | 30546 | 31990 | 162302472 | 71658764 | 373 | 3

## Frame distribution

Milliseconds at p50 / p90 / p95 / p99 after omitting the first 20 samples in a run of at least 170 frames. Intervals include browser scheduling. CPU measures submission. GPU is the renderer timer. Counts cover the live scene including other actors. The runs are short and sequential. Host load, moving actors, shader compilation and thermal state are uncontrolled. No production speedup is inferred from triangle counts.

Run | Camera | Calls | Scene triangles | Frame interval | CPU submit | GPU
---|---|---|---|---|---|---
V3 GL | front | 312 | 1261714 | 29.4/36.1/38.3/54.8 | 19.2/20.7/20.9/22.3 | 7.085/14.44/16.913/24.664
V4 GL | front | 315 | 1279132 | 30.6/44.9/52.4/64 | 19.1/23.4/26.9/31.2 | 7.21/17.525/21.032/33.487
V3 GPU | angle | 557 | 1385895 | 30.8/49.7/51.5/59.1 | 20.4/22.6/24/27.1 | 6.488/7.995/12.059/12.452
V4 GPU | angle | 540 | 1401558 | 28.8/47.8/51.2/63.9 | 18.6/21/21.6/29.1 | 5.308/6.75/7.274/11.534
V3 GPU | bar | 527 | 1383326 | 29/47.8/51.5/65.4 | 18.7/20.6/21.4/24.3 | 4.588/6.423/8.782/12.78
V4 GPU | bar | 480 | 1388516 | 25.9/41.1/42.8/55.5 | 17.4/18.8/19.8/22.4 | 3.67/3.736/3.867/5.505
V3 GPU | front | 507 | 1433294 | 29.6/48.8/50.9/61.7 | 18.8/20.6/21.5/23.1 | 4.391/6.554/6.685/12.386
V4 GPU | front | 505 | 1446709 | 28.4/44/45.9/50.7 | 17.7/19.4/19.9/20.9 | 5.308/6.226/7.34/7.995
V3 GPU | inside | 518 | 1389946 | 29.9/48.6/50.6/56.3 | 19.8/22.8/23.6/25.4 | 6.423/7.93/8.323/11.403
V4 GPU | inside | 545 | 1414168 | 29.6/47.1/49.4/64.8 | 18.3/20.3/21.8/24.7 | 5.898/7.078/7.34/13.566
V3 GPU | left | 461 | 1363913 | 26.9/44.6/46.4/47.8 | 17.9/20.5/21.6/23.3 | 6.357/6.881/7.012/9.634
V4 GPU | left | 495 | 1379672 | 26.9/41.5/43.5/46 | 17.3/19.2/20.2/21.2 | 6.095/6.488/8.126/11.665
V3 GPU | right | 474 | 1353756 | 27.6/46.1/47.2/49.5 | 18.4/19.8/20.5/21.9 | 5.964/7.143/7.34/7.799
V4 GPU | right | 517 | 1377374 | 26/42.7/43.8/56.9 | 17/18/18.4/21.6 | 5.505/7.34/11.534/11.731
V3 Touch | front | 146 | 439641 | 17.3/20.4/22.8/31.3 | 10.1/11.4/12.2/13.5 | 0.8/8.573/8.823/12.465
V4 Touch | front | 147 | 438343 | 18.3/22.8/24.6/30.6 | 10.4/11.9/13.9/15.9 | 0.909/8.234/8.746/10.621

## Front diagnostic

GPU milliseconds from separate temporary toggles. Shadow and light effects can interact, so differences are not additive.

Edition | Full | Shadows off | Lamps off
---|---|---|---
V3 | 4.391 | 3.146 | 3.342
V4 | 5.308 | 3.867 | 2.425

## Reproduce

Use the capture commands in [review.md](review.md) and redirect standard output into tmp with the matching label and .log suffix. Also run node tools/acorn-v4.mjs MatchedGL --v3 --webgl --bench --pair --skip-kit for the archived fallback. Run node tools/acorn-v4-report.mjs to regenerate this file and [the machine-readable measurements](measurements.json).
