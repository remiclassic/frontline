# Ironwood Oak V8 · Nighttime LOD review

Open index.html for the original and corrected forest, followed by V7 and corrected V8 from matched views. Select Day for the daylight controls.

## Correction

The forest and far meshes use two shared daylight texture sheets. The review material now multiplies their decoded linear RGB by a tint interpolated from white to (0.08, 0.14, 0.26) using the renderer's night weight. This responds to the existing lighting cycle without swapping textures. The correction leaves the alpha test, geometry, texture coordinates, silhouettes, approved paint and 3D materials unchanged. It is confined to the local review harness.

## Brightness across distance bands

Mean screen luma on a 0–255 scale under the controlled forest lighting rig. Each row averages 16 evenly spaced headings at 256 × 256. Each sample uses opaque tree pixels with alpha at least 200, excluding the background. This measures rendered brightness, not physical illumination.

| V8 representation | Original night | Corrected night | Day, both |
|---|---:|---:|---:|
| Medium 3D | 27.87 | 27.87 | 81.83 |
| Forest | 82.52 | 27.37 | 82.52 |
| Far | 80.68 | 26.64 | 80.68 |

The distant highlights no longer read as daylight along the left edge of the nighttime forest. Matching the average reduces a brightness discontinuity. Directional highlights are still baked, so individual trees can differ under local lamps and shadows.

## Scene controls

Warcamp used clear weather at noon and 23:00, high quality WebGL2, 1440 × 900. Six cameras per lighting condition include three walker views. The reverse view remains partly blocked by foreground trees. Both oak versions ran in a single paused Warcamp scene with oak batches reset. The review server used the earlier garage and medic tent in memory because concurrent building edits left imports unresolved. Both JSON records share one boot snapshot for collision and navigation. Tree placements were checked after capture.

The separate 1600 × 900 forest rig uses 1,000 trees across eight species, including 125 oaks. It includes two eye-height cameras and an elevated overview. Compare the original Stage E forest directly using before.webp. The forest day controls are compared byte for byte with the Stage E WebP files. Warcamp includes ambient animation, so its comparisons use matched camera, lighting and LOD records.

## Reproduction

With Stage D and Stage E assets present, start node tools/oak8-stage.mjs on port 5793. Run node tools/oak8night-forest.mjs and node tools/oak8night-audit.mjs. Stop that server, start node tools/oak8night-server.mjs on port 5794, then run node tools/oak8night-camp.mjs and node tools/oak8night-check.mjs from the project root. The server uses the Settlement module from the working tree with two temporary building substitutions. Subsequent map changes may alter the surroundings. The captures use Chrome and Playwright Core. Audit data and camera records are included. This review covers stills and controlled lighting endpoints. It does not test physical mobile devices, moving dusk transitions or frame times.
