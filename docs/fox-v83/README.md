# Ink V8.3 · Fox portrait study

[Character Lab](http://127.0.0.1:18437/character-lab.html?renderStyle=ink-v83) · [WebGL 2](http://127.0.0.1:18437/character-lab.html?renderStyle=ink-v83&webgl) · [Turntable](turntable.webm) · [Walking turntable](animated.webm)

**Inspect C at G4.2. Use G2.2 for the player at ordinary game distance.** In the lab, select Hold pose and Compare for V8.2 on the same frame. The Portrait and Eyes cameras are in the Detail menu. A and B start at G2.2. C opens at G4.2, and the four cuts are selectable independently.

## What was causing the faceting?

| V8.2 Ink | Neutral clay | Smooth neutral | Normals | Base color |
|---|---|---|---|---|
| ![original](original.png) | ![audit8](audit8.png) | ![audit9](audit9.png) | ![audit1](audit1.png) | ![audit2](audit2.png) |

The initial audit isolated three effects.

1. The polygonal eye rim survives in clay. The old eye uses an eight-point lens, triangular discs and a four-corner highlight. These shapes are colored vertices. There is no iris texture whose filtering or resolution could fix the straight edges. The portrait renders through an offscreen pass without multisampling. Tiny highlights and trim can still alias at a distance.
2. The old forehead appears much smoother in clay. The previous smoother groups coincident vertices by material and uses weighted adjacent normals with angle cutoffs. This preserves seams and metal edges, but a broad planar face with color changes between triangles still looks faceted under Ink. The lighting ramp amplifies those jumps. More cuts with interpolated normals do little to change that.
3. The cheeks, nose, ear lining, mouth strip and barrel rims were silhouette problems. Changing the shader alone left those in place. The study replaces selected components while retaining the rig, jaw weight, ear pivots, gaze and lid controls. No new texture atlas or global subdivision was needed.

## Versions

| V8.1 | V8.2 | A · sculpt | B · paint | C · hero |
|---|---|---|---|---|
| ![v81](v81.png) | ![v82](v82.png) | ![v83-a](v83-a.png) | ![v83-b](v83-b.png) | ![v83](v83.png) |
| ![v81Face](v81Face.png) | ![v82Face](v82Face.png) | ![v83-aFace](v83-aFace.png) | ![v83-bFace](v83-bFace.png) | ![v83Face](v83Face.png) |
| ![v81Torso](v81Torso.png) | ![v82Torso](v82Torso.png) | ![v83-aTorso](v83-aTorso.png) | ![v83-bTorso](v83-bTorso.png) | ![v83Torso](v83Torso.png) |

The sequence holds the character and camera in the studio and keeps the light sources fixed. Each preset retains its own grading. A uses the reconstructed face with base pigments. B adds localized color and directional shading. C increases patch resolution and the contribution of the painterly finish. For an equal-budget comparison use the level buttons after selecting each preset.

| V8.2 extreme close-up | V8.3C extreme close-up |
|---|---|
| ![v82Eye](v82Eye.png) | ![v83Eye](v83Eye.png) |

| Clay | Smooth | Paint without ink | Normal field | Wireframe |
|---|---|---|---|---|
| ![v82Diag8](v82Diag8.png) | ![v82Diag9](v82Diag9.png) | ![v82Diag10](v82Diag10.png) | ![v82Diag1](v82Diag1.png) | ![v82Diag7](v82Diag7.png) |
| ![v83Diag8](v83Diag8.png) | ![v83Diag9](v83Diag9.png) | ![v83Diag10](v83Diag10.png) | ![v83Diag1](v83Diag1.png) | ![v83Diag7](v83Diag7.png) |

## Iteration notes

| First sculpt | Revised gaze | Layered cheeks | Ear lining |
|---|---|---|---|
| ![pass1](pass1.png) | ![pass2](pass2.png) | ![pass3](pass3.png) | ![pass4](pass4.png) |

A longitudinal spline cage defines the crown, muzzle, mask, lips and jaw. Separate pigment boundaries sample the same curvature field. The face now uses indexed patches, so the speech buffer retains the index and draw range while updating positions. The first eyes stared outward, and the first ear sheets separated in side view. Later passes narrowed and angled the eyes, brought the irises inward, joined the ear edges and shaped the lining. The swept cheek locks share the previous nape construction. The continuous tail retains the three original joints with revised taper and cream boundary.

The seven-sided field glasses were replaced with turned sections on the same mount. New brass rings and a recessed buckle sit alongside the original straps and fittings. The pouches have additional curvature and short stitch accents. Folds, pigmentation and glints are procedural and vertex-based. This is a targeted reconstruction. The underlying shoulder plates, boots, fingers and cape still use much of V8.2's construction. The torso silhouette is still more angular than the supplied painting.

| Front | Left | Right | Rear |
|---|---|---|---|
| ![front](front.png) | ![left](left.png) | ![right](right.png) | ![rear](rear.png) |

| Three-quarter | Rear three-quarter | Ear | Nape |
|---|---|---|---|
| ![right34](right34.png) | ![back34](back34.png) | ![ear](ear.png) | ![nape](nape.png) |

| Tail | Boots | Rifle | Reload |
|---|---|---|---|
| ![tail](tail.png) | ![boots](boots.png) | ![grip](grip.png) | ![reload](reload.png) |

## Local in-game light

| V8.1 | V8.2 | A | B | C |
|---|---|---|---|---|
| ![play-v81](play-v81.png) | ![play-v82](play-v82.png) | ![play-v83-a](play-v83-a.png) | ![play-v83-b](play-v83-b.png) | ![play-v83](play-v83.png) |

| Dusk | Night | Walking |
|---|---|---|
| ![play-dusk](play-dusk.png) | ![play-night](play-night.png) | ![play-walk](play-walk.png) |

[Warcamp recording](plaza.webm) · [Motion checks](movement.webm) · [Conversation](expression.webm) · [LOD transitions](lod.webm)

Local Warcamp used the development flag and the same plaza position at noon. The HUD was hidden. NPCs, exposure and idle poses continue to move. The lab reel covers idle, walking, jogging, sprinting, crouching, jump, landing, strafe, turning, rifle use, sword and block poses, harvesting, carrying, throwing, climbing and conversation. Some library clips play without props. The recorded motion studies were made during refinement. Use the matched stills for the final surface finish.


| Open | Half closure | Full closure |
|---|---|---|
| ![lid0](lid0.png) | ![lid0.5](lid0.5.png) | ![lid1](lid1.png) |

Forced lid weights exposed a strip of sclera at full closure. The revised lid overlaps the opening, tapers back to the rim and follows the existing blink scale. The first pass of the motion reel predates that correction.

| Sabre ready | Release | Block | Parry |
|---|---|---|---|
| ![sabre12](sabre12.png) | ![sabre48](sabre48.png) | ![sabre121](sabre121.png) | ![sabre159](sabre159.png) |

[Guard check](guard83.cjs) uses a local melee rig with scripted impacts. It tests the poses and attachment alignment without a network opponent.

## Geometry

| G1.2 | G2.2 | G3.2 | G4.2 |
|---|---|---|---|
| ![g1](g1.png) | ![g2](g2.png) | ![g3](g3.png) | ![g4](g4.png) |
| ![wire1](wire1.png) | ![wire2](wire2.png) | ![wire3](wire3.png) | ![wire4](wire4.png) |
| 12,501 triangles | 18,577 | 25,028 | 35,147 |
| 29,217 vertices | 38,799 | 46,926 | 57,369 |

Counts use the open-eye idle pose. The extra geometry in G4.2 resolves curved fur, nose, eyelids and instrument rims in extreme close-up. At third-person scale the difference from G2.2 is small. Auto uses camera distance with 8% hysteresis around 1.7, 4, 10 and 27 m. The far cut falls back to the V8.2 baseline head with the continuous brush. Automatic mode on coarse pointer devices caps detail at G2.2. Transitions remain discrete. The lab slider simulates distance while keeping the camera fixed.

## Measured load

[WebGPU data](gpu83.json) · [WebGL 2 data](gl83.json) · [Harness](bench83.cjs)

| Visible foxes | WebGPU frame ms | WebGL 2 frame ms | WebGPU animation ms | WebGL 2 animation ms | WebGPU deformation ms | WebGL 2 deformation ms |
|---:|---:|---:|---:|---:|---:|---:|
| 1 at G2.2 | 4.2 | 4.2 | 1.1 | 1.0 | 0.3 | 0.2 |
| 8 | 10.9 | 10.7 | 5.7 | 5.8 | 0.8 | 0.7 |
| 16 | 19.1 | 20.1 | 10.4 | 10.9 | 1.3 | 1.1 |
| 32 | 35.8 | 36.3 | 21.2 | 21.9 | 2.0 | 1.8 |
| 64 | 69.8 | 73.1 | 44.2 | 45.2 | 3.6 | 3.8 |
| 100 | 107.9 | 112.7 | 65.9 | 68.2 | 5.3 | 5.2 |

| 8 V8.2 | 8 V8.3 | 100 V8.2 | 100 V8.3 |
|---|---|---|---|
| ![ink-v82-8](ink-v82-8.png) | ![ink-v83-8](ink-v83-8.png) | ![ink-v82-100](ink-v82-100.png) | ![ink-v83-100](ink-v83-100.png) |

These are **simulated independent rigs**, arranged in a grid to keep the actors visible. Synthetic distances put the first fox at 5 m, the next three at 8 m, the next twelve at 13 m, the next sixteen at 24 m and the remainder at 43 m. The 100-actor run has four G2.2, 28 G1.2 and 68 far rigs. The raw distances array holds the distribution. The actual field records the last cut, not the whole crowd.

Sequential desktop Chrome runs at 640 × 400 used four warm-up frames and eight samples per configuration. Values are upper medians. One hero measured 4.0–4.2 ms across the four budgets. That spread is too small to rank them on frame interval alone. The brush and jaw CPU cost increased from 0.1 to 0.5 ms. Hand skinning is part of the GPU pass. GPU timestamps are quantized. Lids add one draw when visible, explaining the 25–26 draws at one character. The lab recorded two source materials and 5.59 MB of textures. The WebGPU renderer tracked 11.66 MB of resources at one G2.2 and 52.25 MB at 100 mixed rigs, including cached variants. The counters do not include all driver memory. The hidden camera host can contribute to the root count. The harness requires playwright-core, Chrome and the local Vite server. Set GL=1 to force WebGL 2.

**Keep this as a hero pilot.** At 100 the independent animation updates alone take about 66–68 ms. Wider rollout needs the game’s existing actor batching and reduced update frequency. Physical mobile hardware, public matches, bespoke cosmetics and every combination of grip and cloth collision remain unverified. The procedural portrait targets the standard pilot head. Other topology falls back to the prior sculpt. Fine markings and custom eye pigments would need explicit transfer before broader use.

TypeScript passed. The focused Vitest run covered 18 files with 104 tests passed and 3 skipped.

