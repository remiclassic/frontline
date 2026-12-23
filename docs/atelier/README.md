# Woodland character studio

[Open the 15-plate gallery](index.html) in a browser. Left and right move between plates, F enlarges the view, and the mouse wheel or a pinch zooms in. The gallery works offline.

These WebGPU plates use the game's meshes, vertex colours, materials and skeletons. The studio has a warm key, cool fill and two edge lights. Camera-relative lighting keeps the back and face legible at the same exposure. A shadow catcher and small contact shadows ground the figures. The black test uses an unlit material override on the same geometry with the floor hidden.

| Plate | What to compare |
| --- | --- |
| [Roster](roster.webp) | Eight class poses in one frame at a common world scale |
| [Before and after](comparison.webp) | Previous and revised gameplay idle with matching camera, light, spacing and elapsed time |
| [Silhouettes](silhouettes.webp) and [profiles](profiles.webp) | Class silhouettes together, then individual side profiles in repose |
| [Turnarounds](turnaround.webp) | Front, three-quarter, side and rear in neutral stance |
| [Faces](faces.webp) and [equipment](equipment.webp) | Ear roots, facial planes, cloth and kit attachments |
| [Poses](poses.webp) | Neutral followed by class pose within each pair |
| [Walk](walk.webp) and [run](run.webp) | One stride cycle each, both with the real rig |
| [Seating](seating.webp) | Pipit driver's saddle, steering reach and pack clearance |
| [Arms](arms.webp) | The first-person vault animation with the camera crop lowered to show the cuffs |
| [Bracers](bracers.webp) | Static wardrobe samples with full-length gloves and bracers. The playable hands have articulated fingers, shorter cuffs and the same enamel motifs |
| [Distance](distance.webp) | The forest test set with an 8 m sightline, 1.62 m camera height and 75° vertical field of view |
| [Detail levels](detail.webp) and [counts](geometry.json) | Hero, near and far in gameplay idle. Counts include visible character triangles and mesh parts only |

The lineup preserves relative sizes. Individual views fit the frame to the species. The far model has a simple swinging gait and lacks the articulated seat and face rig. The seating study uses the open vehicle with visible occupants. Walking and running use fixed steps and a stationary camera. Use the timing report below to judge real-time frame pacing.

## What changed in review

The first pass separated the skeleton measurements and shaped the skulls, limbs and garments. The next passes used the black profiles, saddle studies and equipment views to find places where geometry overlapped or two characters still read alike.

| Character | What to look for |
| --- | --- |
| Hawthorn | The white-tipped brush fans away from the crimson cape. The commander's paw rests beside the suspended field glasses. |
| Bramble | A short pelvis, wide chest, thick forearms and brass shoulder caps give the badger a planted stance. The dark mask follows the cheek planes. |
| Clover | The ivory coat flares over narrow legs. A four-leaf enamel pin repeats on the satchel and cuff. The ears rebound after each step. |
| Rivet | A round muzzle under inset goggles, crossed straps, a tool loop and a long tapering tail distinguish the otter from Timber. |
| Oak | A longer neck clears the shoulder mantle. The antlers sit forward of the tall supply pack and head rotation narrows on the Pipit. |
| Wisp | A thick folded hood frames the facial disc. Wing feathers, talons and a long cape change the entire outline. |
| Acorn | A light forward stance and very short cape leave the spiral clear. Section angles follow the bend through the return of the tail. |
| Timber | Low hips, heavy gauntlets and a wide muzzle with inset incisors balance the supply harness. A twist presents the paddle broadside in the lineup. |

The gameplay skeleton still drives the transitions. Species dimensions are render-only. The simulation, hit volumes and camera height are unchanged. The close and near rigs share joints. The four-part far model uses the same hip height and shoulder spacing. Material response comes from signed roughness and contact shading on the vertices, with a neutral default for ordinary batched props. The straps, packs and cape panels use rigid attachment points. Extreme poses and optional pack combinations can still intersect.

The previous production pass includes [the original lineup](../characters10b/after-roster.webp), [faces](../characters10b/after-faces.webp) and [turnarounds](../characters10b/after-turnaround.webp). Those plates used a different camera, pose and lighting setup.

## Rendering budget

The gameplay idle samples span 3,367–3,750 visible triangles at hero detail, 1,183–1,379 at near detail and 280–340 at far detail. The geometry tests also count hidden eyelids. The previous per-character limits still apply.

At 24 local infantry within 25 m of the camera, the full-detail distance drops from 25 m to 10 m. It returns when the count falls below 18. A 0.75 m margin on either side of each distance keeps characters from swapping meshes on every step across a boundary. The local player keeps hero detail on the articulated rig. The near model still animates the body, clothing and tail.

The matched 50v50 stress test used Chrome on an RTX 4070 Laptop GPU, 1366 × 768, medium quality, Green Valley, seed 93. Both runs used the same game and camera with each generation of the character and batching code. The test placed 12, 24, 48 and 96 soldiers in formation 12–25 m from the camera, advanced their gait in place and updated shadows every frame. Each stage settled for 1.5 seconds and sampled animation frames for 3.7 seconds. Counts include the world, foreground and shadow passes. The final far-only adjustments fall outside this formation's detail range.

| 96 soldiers | Scene triangles before → after | Mean draws before → after | Mean animation time | 95th percentile frame interval | Longest interval |
| --- | ---: | ---: | ---: | ---: | ---: |
| WebGPU | 1,092,644 → 662,222 | 486.4 → 479.0 | 1.92 → 1.89 ms | 12.5 → 12.5 ms | 16.7 → 16.7 ms |
| WebGL 2 | 1,089,700 → 659,342 | 166 → 166 | 1.95 → 2.09 ms | 8.5 → 8.4 ms | 20.7 → 20.6 ms |

That saves about 39% of submitted triangles at the densest setting. Frame intervals were similar and animation time rose slightly on WebGL 2. In the 24-soldier WebGPU sample, mean frame work rose from 4.00 to 5.52 ms. This is a geometry saving with mixed timing results. Short desktop runs cannot rule out rare spikes. See the [previous measurements](crowd/before.json), [new measurements](crowd/after.json) and the [WebGPU](crowd/after-gpu.jpg) and [WebGL 2](crowd/after-webgl.jpg) frames.

A separate [live Oakheart 50v50 run](crowd/oakheart.json) used the three camera positions in the project's pacing test. It sampled 2.1 seconds at the start, 48% and 78% through the match on each backend. WebGPU frame intervals at the 95th percentile were 12.6, 12.5 and 12.6 ms. WebGL 2 recorded 8.5, 12.5 and 12.5 ms. Each match advanced normally during the sampling windows. The number of nearby soldiers varied, so the two runs are independent checks.

Chrome also rendered the [touch layout](crowd/mobile-layout.jpg) at 844 × 390 with a device pixel ratio of 2. The lineup, mounted Oak, a low-quality WebGL 2 match and all 15 gallery plates loaded without browser errors. This was desktop emulation. Phone GPU performance and thermal limits remain unmeasured.

## Reproduce

Run the Vite development server and open [the studio](http://localhost:5173/showcase.html). Select a pose or framing, drag to orbit and scroll to zoom. For example, open [the class lineup](http://localhost:5173/showcase.html?lineup), [Acorn in profile](http://localhost:5173/showcase.html?character=squirrel&pose=neutral&view=side&light=silhouette) or [Oak in the saddle](http://localhost:5173/showcase.html?character=stag&pose=seated). Change the port if Vite chose a different one.

With Chrome and Playwright Core installed, regenerate the plates from the repository root.

```sh
node tools/atelier.mjs http://localhost:5173/
```

WebGL 2 is the default for capture. Add `--webgpu` to require WebGPU, `--draft` to write smaller diagnostic sheets under `node_modules/atelier`, or `--portraits` to refresh the game's transparent 320 px portraits alongside a full pass.

Run `node tools/atelier-crowd.mjs current http://localhost:5173/` for another formation profile. Replace `current` with a fresh label to preserve earlier runs. The comparison tool takes two development server URLs in previous, revised order. Both servers need the same studio, with the class and neutral showcase call disabled on older rigs that lack it. It uses the common gameplay idle pose.
