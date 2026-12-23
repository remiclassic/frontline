# Crownpine V4 · Warcamp evergreens

[Three-way comparison](optimization-sheet.png) · [Open the gallery](index.html) · [Repeated trials](benchmarks.md) · [Coverage samples](coverage.json)

Open `play.html?camp` for V4 by default. All 2,264 Warcamp evergreens use V4. Use `play.html?camp&crownV3` for the old valley trees and the V3 courtyard pilot, or `play.html?camp&legacyFir` for the original fir. The older `crownV2` courtyard override takes precedence over V3.

## Warcamp distribution

Release `128d8330` uses the original planting records, including rotation, tint and terrain placement. Windswept trees lean in a shared direction. Planting size, altitude and a stable hash of position select the growth habit. Broadleaf trees, wisteria and non-Warcamp maps retain their own assets.

| Profile | Trees |
|---|---:|
| Young | 140 |
| Mature | 19 |
| Slender | 312 |
| Dense woodland | 147 |
| Broad old growth | 233 |
| Windswept | 400 |
| Mountain | 679 |
| Weathered | 296 |
| Monumental | 38 |

Desktop and emulated touch checks matched every tree's horizontal coordinates against release `a9c378ab`. The nine evergreen batches share one cutout and one opaque material. Compact mode reuses LOD1 geometry for the closest slot and skips LOD0 during selection. Only the skipped slot has shadow casting enabled on touch. The earlier eight-draw measurement below is for a single-profile synthetic stand. Visible draw counts in Warcamp depend on the camera, active profiles and distance levels.

The Pages update uses the published renderer and a replacement Settlement module to isolate this change from unrelated work. Source builds apply the same grouping in WorldBuilder during Warcamp instance construction.

## Construction

Each growth profile sets branch heights, shoulder radius, lean, skirt and exposure. Groups of neighboring branches rise and fall together. Curved woody shoots carry folded, overlapping sprays with an occlusion gradient baked into vertex colors. The gradient approximates shade at joins. Branch palettes, raised normals and sun direction control tip warmth. The existing ink treatment stays on the batch.

The courtyard and monumental trees each have 4,332 near triangles at seed 66. The courtyard uses 1,336, 850, 152 and 59 triangles farther out. Five packed meshes occupy 163,854 bytes of attributes and indices. Near batches share the cutout shader, the lossless WebP spray sheet and the bark atlas. WebP compresses transfer size. The 1024 × 512 and 512 × 512 sheets would use about 4 MiB with RGBA8 mipmaps. The two skyline levels skip alpha sampling and wind.

## Reading the evidence

V4 crops the inner ends of fans and keeps the outer feather texture coordinates. The near tree retains all lateral fans. LOD1 rolls the primary sprays farther to close gaps and uses crosswise sprays on a smaller, seed-stable subset of branches. LOD2 drops the extra interior layer. Bark, palettes, lighting, alpha threshold and the feathered atlas are unchanged.

The [previous](previous/bench.json) measurements and portraits come from the first overdraw pass. The [initial](baseline/bench.json) runs predate both optimizations. Current V3 and V4 use fresh, interleaved trials. All three V4 versions use the same seed and placement.

Eight 600 x 600 orthographic masks at 22.5 degree intervals measure foliage alone. V4 averages 83,966 pixels, 31.7% above V3 and 1.2% below the previous V4. Scanline fill is 87.6% versus 88.5% previously. LOD1 and LOD2 are 3.5% and 4.1% below the current near view. Check the distance transitions in motion on target devices.

The [color check](color.json) measures green-dominant pixels above the bed in matched daylight portraits. Median HSV saturation changed from 54.8% to 54.5%. Median luma changed from 116.4 to 114.5 on a 0-255 scale. Each array lists p10, p50 and p90. The sample excludes some yellow tips. Inspect the branch and courtyard comparisons for local changes.

Both 1,000-tree shadow runs held eight draws and submitted 424,810 triangles versus 455,850 previously and 470,078 for V3. With depth rejection disabled, raw layers per covered pixel fell from 21.64 to 17.50. Alpha-masked layers fell from 18.77 to 15.07. V3 measured 20.07 raw and 13.98 masked. This closes 77% of the previous masked gap. The overlap test counts potential fragments, including solid wood. GPU timing varies by scene and run.

The WebGPU studio capture and WebGL2 game captures verify rendering on desktop. Chrome touch emulation at low quality used LOD1 without a live caster in the courtyard. Test on physical phones for sustained frame times, thermal throttling, shadow quality and shimmer during approach. No physical phone, multiplayer load or WebGPU timing results are included.

## Reproduce

Run Vite on 127.0.0.1 port 5792 with `node node_modules/vite/bin/vite.js --config tools/crown-vite.mjs --port 5792 --host 127.0.0.1`. With Chrome and playwright-core installed, run `node tools/crown-review.mjs TASK` separately for each line below. Close competing workloads during timing. Use `probe` for a quick untimed V4 check at 1, 25 and 1,000 trees. Generate the tables with `node tools/crown-v4-report.mjs`.

```
all
one gpu
one mobile
forest
forest v3
coverage
camp
camp v3
camp mobile
bench
map
map briarwood
sheets
```

Run `python tools/crown-color.py` with Pillow 12.1 or newer after capturing the portraits. Regenerate the V4 atlas with `python tools/crown-sprays.py --v4` and Pillow.
