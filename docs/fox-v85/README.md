# Ink V8.5 · Painterly surface and form

[Live local fox](http://127.0.0.1:18437/character-lab.html?renderStyle=ink-v85) · [Comparison gallery](index.html) · [Original art target](../fox-v84/reference.png) · [Motion](movement.webm) · [Warcamp](plaza.webm)

The experiment uses the standard fox and the existing local preview opt-in. No production character assets, animations, world lighting, default renderer or other species changed. Compare switches back to 8.4C. Select a version to restore its default detail. The V8.5 editions start at maximum detail. Auto retains the prior distance scheme for evaluation only.

## Controls and observations

- A preserves V8.4C geometry. The PNGs of [8.4C clay](v84Diag8.png) and [A clay](v85-aDiag8.png) have identical SHA-256 hashes. The [paint](control11.png) and [light response](control12.png) diagnostics isolate the tint and form terms over the existing shading. Diagnostics suppress ink. The [combined view](control0.png) includes the normal ink pass.
- B tests a denser sculpt. The side of the face is drawn out from the mask surface itself. The back of the neck has a continuous fur collar. The tail has weighted, broad longitudinal ridges and a broken cream gradient. The three original joint transforms drive one closed mesh. A separate test counts each edge twice and checks positions and normals through the bend.
- C keeps the B palette and form. It samples the head, ears, flat coat regions, turned trim, cuffs, boots and repeated small fittings less densely. The iris, cornea and eye glints retain their original detail. Compare [B](v85-bFace.png) with [C](v85Face.png) at full resolution. B buys a slightly smoother inner ear and raised trim at close range. The benefit is small at third-person size.

## Pipeline audit

| Area | Finding and treatment |
| --- | --- |
| Normals | The legacy smoother groups coincident coordinates by material and rejects steep creases. The face uses surface derivatives, softened toward a dome near the cheeks, with symmetric normals at the midline. Metal edges keep separate bevel normals. |
| Color, tone mapping and ink | The lab uses ACES Filmic at 1.05 exposure. A hemisphere light at 1.75, a warm key at 3.05 and a cool rim at 1.34 already fill the silhouette. Broad ramps and stacked highlight terms compressed material differences. The scene lights, exposure and ink settings remain at the existing studio values. |
| Shadows and contact | Original local socket/overlap masks, orbit shading, additional pigment under the yoke and at waist level and a softer shadow-side bounce. This is approximate rest-space occlusion. It cannot track every moving contact. Scene shadow-map softness is unchanged. |
| Direction and roughness | Reflected color follows the incoming scene shading. A broad view-normal response and grazing glints are gated by available light. Leather gets a broad soft lobe, cloth a lower one, brass a narrower response with worn edges. These are stylized response curves. The view-relative accent still shifts with the camera. |
| Paint and sampling | The model uses vertex pigment plus procedural object-space marks. There is no low-resolution character atlas or texture filtering setting to raise. Brush direction changes from forehead to cheek. A reusable leather tint adjusts grain, wear and walnut/chestnut variation. Cloth layers use a flatter roll profile, painted troughs and subtle weave. Brass has wider flat bevels. |
| Baking | A tangent-space normal bake would require a UV unwrap with consistent tangents across the procedural seams. A shared material atlas could replace some procedural work but would require mip-safe padding and separate layouts for moving parts. The experiment reuses existing paint, normals and AO instead. No new image maps. Fine marks can still shimmer at distance. |
| Hidden surfaces | The old scarf, armor, barrels and boot surfaces are excluded by the existing replacement paths. Separate cheek and tail shells were removed from B/C. Interior returns under the plates remain because they become visible from below and while aiming. Smaller flat panels and repeated rings use fewer subdivisions. |

## Iteration log

The first shading pass crushed the cream jaw in shadow. Raising the shadow floor and restoring reflected pigment helped. A broad cheek bulge erased the swept silhouette. A second test with separate locks looked like tubes when viewed from the side, so it was discarded. Three tapered ridges now follow one cheek surface. The final passes narrowed those ridges, smoothed the crown centerline, replaced pointed nape pieces and adjusted the back of the scarf. The result retains visible bands at grazing angles. The ear tips, simplified finger shapes and torso panels still have less painted variation than the illustrated target.

## Allocation

Counts use a fixed, open-eye pose with no rifle. Each row follows a rig attachment. The torso includes shoulder plates, collar, clasp, belt and equipment. The arm rows cover the sleeves, forearms and hands. Counts can increase during blinks or when equipment is drawn.

| Component | 8.4C and A | B | C |
|---|---:|---:|---:|
| Head and muzzle | 14350 | 14696 | 13284 |
| Eyes | 2084 | 2084 | 2084 |
| Ears | 5754 | 5754 | 3494 |
| Torso and equipment | 16191 | 16191 | 11993 |
| Upper arms | 1924 | 1924 | 1396 |
| Forearms and hands | 4960 | 4960 | 3776 |
| Thighs | 768 | 768 | 768 |
| Shins and guards | 3284 | 3284 | 2436 |
| Boots | 3632 | 3632 | 2796 |
| Tail | 4572 | 3004 | 3004 |
| Cape | 1284 | 1284 | 1284 |
| Other | 96 | 96 | 96 |
| Total | 58899 | 57677 | 46411 |

C removes 12,488 triangles (21.2%) and 20,091 vertices (25.5%) from V8.4C. B spends an additional 346 head triangles on continuous cheek shaping while removing 1,568 tail triangles. C reduces the torso alone by 4,198. The lab counter shows per-attachment counts on hover. Raw captures are [8.4C](v84.json), [A](v85-a.json), [B](v85-b.json) and [C](v85.json).

## Validation and limits

The lab uses the same frozen idle pose and default three-quarter view across profiles. [Movement](movement.webm) samples walking, sprinting, aiming, reload, sword guard, attack, gathering, dodge and speech. The clip tests motion on the fox rig. It does not cover every item, character customization or animation transition. Short intersections around the shoulders and hands remain possible. The cape still relies on its existing collision and drape system. The front, rear, profile, glove and tail stills are in the gallery.

The outdoor comparison uses the actual local Warcamp walker camera with UI hidden. It compares midday, 18.8 h, 23 h, overcast, rain, Mill Grove near the gathering trees and the Copper Acorn interior. The grove has partial tree shade. Its coverage varies with the sun. Weather, actors and animation continue between frames. No separate studio light was added. The dark cloak reads more clearly at midday than at night. The back view exposes the cape more often than the chest hardware.

[Benchmark script](bench85.cjs) · [WebGPU](gpu.json) · [WebGL2](gl.json). Run with Chrome and playwright-core against the local Vite service. Set GL=1 for WebGL2. One rig uses G4.2. Crowds use the existing Auto settings at 5, 8, 13, 24 and 43 m, simulating a few nearby characters and many distant ones. These are independent animated portrait rigs at 640 × 400 with simulated distances. A short warmup and eight sampled frames are insufficient to rank small differences. Desktop load affects these timings. These medians are frame intervals in ms. Draw totals include the stage and vary with eyelids.

The lower reference count does not guarantee a cheaper crowd. Some lower levels sample the continuous cheek more densely than V8.4. Total WebGPU triangles for 100 rigs increased from 836,533 to 863,253. The existing automatic transitions are experimental. No new multiplayer budgets were approved. Further work should focus on scheduling distant animation, batching and reducing distant face sampling. No mobile or public match was tested.

| Rigs | GPU 8.4C | GPU 8.5C | GL2 8.4C | GL2 8.5C |
|---:|---:|---:|---:|---:|
| 1 | 6.8 | 4.6 | 9.4 | 4.5 |
| 8 | 25.3 | 18.4 | 20.6 | 18.5 |
| 16 | 37.9 | 34.1 | 37.5 | 33.9 |
| 32 | 60.8 | 56.8 | 55.2 | 68.4 |
| 64 | 117.9 | 132.3 | 130.9 | 128.9 |
| 100 | 165.8 | 196.6 | 188.6 | 199.2 |

WebGPUBackend at 100 rigs used 2404 draw calls and 121.8 ms of animation per sampled median frame. WebGLBackend at 100 rigs used 2404 draw calls and 119.2 ms of animation per sampled median frame.

