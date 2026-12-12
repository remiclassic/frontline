# Woodland character review

The baseline is commit `82b724e`. Both passes use the actual studio rig and the game’s Green Valley match. The formation in the two field shots is scripted for comparison. The three allies are placed at fixed offsets from the player, then the simulation advances two or 38 frames. During this interval, allies can turn or move. Squad names come from the existing companions preview and can differ from the default species names. These captures include concurrent environment and HUD work.

| View | Baseline | Revised |
| --- | --- | --- |
| Hawthorn | [Portrait](before-hawthorn.webp) | [Portrait](after-hawthorn.webp) |
| All eight | [Lineup](before-roster.webp) | [Lineup](after-roster.webp) |
| Faces | [Close-ups](before-faces.webp) | [Close-ups](after-faces.webp) |
| Front, three-quarter, side and rear | [Turnarounds](before-turnaround.webp) | [Turnarounds](after-turnaround.webp) |
| Green Valley, two steps | [Patrol](before-patrol.jpg) | [Patrol](after-patrol.jpg) |
| Green Valley, 38 steps | [First person](before-field.jpg) | [First person](after-field.jpg) |
| WebGPU studio | [Lineup](pass-gpu-before-roster.webp) | [Lineup](pass-gpu-after-roster.webp) |

## Iteration

The reference fox has a compact muzzle, sweeping cheek locks, dark ear tips, a high collar, a broad white-tipped tail and a balanced stance. The original side profile stretched the nose, the collar left a long neck exposed, and the narrow legs repeated across the entire cast.

- [First pass](pass1-faces.webp) shaped the eye sockets, brows, muzzle pads and whiskers, enlarged the rounded ears and introduced the owl’s feather fringe. Cheaper pouch flaps and shoulder studs freed geometry for these details.
- [Second pass](pass2-roster.webp) layered scarves, trim, clasps and boot cuffs. Antler tips and the hood lining needed further adjustment in the portrait crop.
- The final pass shortened long snouts, separated Hawthorn’s nose from the pale jaw, changed the silhouettes of long ears and antlers, bound the first-person cuffs, and gave stockier characters a broader planted stance. Limb width is baked into cached geometry to preserve joint transforms. The sidecar pose gathers the cape and lifts the tail. Existing hitboxes and collision remain unchanged.

The hero roster still reads as strongly faceted in close-up. Human review should check fur overlap during motion, cape clearance on the sidecar, seated dismounts, and the readability of the smallest portraits on physical phones. The shared pack, hand and boot constructions remain recognizable across the cast.

## Reproduce

With Chrome, Playwright Core and the two Vite servers running, run these commands from the project root. The capture script uses a test-tab-only route override for the transparent studio surface and formation. The `after` pass writes the eight transparent 320-pixel WebP portraits into `public/portraits`. Names starting with `pass` capture the studio alone.

```sh
node tools/characters10.mjs before http://localhost:5193/
node tools/characters10.mjs after http://localhost:5173/
node tools/characters10.mjs pass-gpu-before http://localhost:5193/ --webgpu
node tools/characters10.mjs pass-gpu-after http://localhost:5173/ --webgpu
npx tsc --noEmit
npx vitest run tests/characters.test.ts tests/poses.test.ts tests/artReview.test.ts
```

TypeScript and 32 focused tests passed, including the original per-species triangle limits across three detail levels. Both studio backends reported the same front-view triangle counts, including the stage and render passes. Hawthorn fell from 3,968 to 3,906. The largest increase was 12 triangles each for the squirrel and beaver. These scripted captures measure geometry only. They do not establish frame rate or physical device performance.
