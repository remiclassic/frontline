# Ink V8.2 · Fox sculpt review

[Open the local Character Lab](http://127.0.0.1:18437/character-lab.html?renderStyle=ink-v82) · [WebGL 2](http://127.0.0.1:18437/character-lab.html?renderStyle=ink-v82&webgl) · [Rotate a held pose](turntable.webm) · [Walking turntable](animated.webm)

**Use G2.1 for the hero at gameplay distance.** It adds 948 triangles over G2, with the same 25 draws in the single portrait test. G3.1 is useful at face distance. G4.1 gives a small improvement in the fur curves for inspection at a considerably higher deformation cost. Keep all three experimental.

## Same pose and camera

| V7 | V8 | V8.1 | V8.2 |
|---|---|---|---|
| ![v7](v7.png) | ![v8](v8.png) | ![v81](v81.png) | ![v82](v82.png) |
| ![v7Face](v7Face.png) | ![v8Face](v8Face.png) | ![v81Face](v81Face.png) | ![v82Face](v82Face.png) |
| ![v7Nape](v7Nape.png) | ![v8Nape](v8Nape.png) | ![v81Nape](v81Nape.png) | ![v82Nape](v82Nape.png) |
| ![v7Rear](v7Rear.png) | ![v8Rear](v8Rear.png) | ![v81Rear](v81Rear.png) | ![v82Rear](v82Rear.png) |
| ![v7Armor](v7Armor.png) | ![v8Armor](v8Armor.png) | ![v81Armor](v81Armor.png) | ![v82Armor](v82Armor.png) |

The studio light and pose were held across presets. The shading and grading belong to each edition. Use Hold pose and Compare for the V8.1 split. Turntable works while the pose is held or animated.

| Front | Left | Right | Right three-quarter |
|---|---|---|---|
| ![front](front.png) | ![left](left.png) | ![right](right.png) | ![right34](right34.png) |

| Rear three-quarter | Tail | Gloves and fittings | Boots |
|---|---|---|---|
| ![back34](back34.png) | ![tail](tail.png) | ![Torso](Torso.png) | ![Boots](Boots.png) |

[First face](first.png) · [First nape](firstRear.png) · [First profile](firstSide.png) · [Material masks](materials.png)

The first pass replaced the flat cheek fans with swept, tapered sections. The rear view still showed an abrupt orange patch. The next pass added a central nape lock and redistributed the side locks, adjusted the muzzle planes and ear lining, then softened the strongest highlights. The two original sets of triangular fans live on separate pieces. The replacement checks the expected cuts before removing them.

The glove pass changes the radius of each bind-space cross section while preserving finger length, curl depth, bone indices and weights. Toe sections bow across the front of the sole. Shoulder and knee shaping, broad waist folds, brass highlights, warm leather and burgundy shadow colors use existing materials. The cape uses the original embedded emblem, pinning, ripple and clearance solver with additional vertical folds and hem weight. The brush retains three blended joints, with more volume at the root and a longer cream transition.

## Profile comparison

| G2.1 | G3.1 | G4.1 |
|---|---|---|
| ![g2](g2.png) | ![g3](g3.png) | ![g4](g4.png) |
| ![close2](close2.png) | ![close3](close3.png) | ![close4](close4.png) |
| ![wire2](wire2.png) | ![wire3](wire3.png) | ![wire4](wire4.png) |
| 11,931 triangles | 15,130 | 17,914 |
| 33,089 vertices | 40,636 | 46,018 |
| 5.3 ms WebGPU | 5.9 ms | 6.6 ms |
| 4.9 ms WebGL 2 | 4.2 ms | 5.1 ms |

[LOD sweep](lod.webm) used a fixed camera with simulated distances of 1, 4, 8, 16, 38, 29, 11, 5 and 2 metres. Auto selected 4.1 → 3.1 → 2.1 → 1 → 0 and back. The first two far cuts are simplified models and retain a continuous brush. The thresholds use 8% hysteresis. The switch into the most distant cut can be seen during close inspection. Coarse pointer mode caps Auto at G2.1.

## Local gameplay and motion

| V7 | V8 | V8.1 | V8.2 |
|---|---|---|---|
| ![play-v7](play-v7.png) | ![play-v8](play-v8.png) | ![play-v81](play-v81.png) | ![play-v82](play-v82.png) |

[Warcamp walk](play-walk.png) · [Plaza recording](plaza.webm) · [Warcamp with HUD and weapon practice](warcamp.webm) · [Pose reel](movement.webm) · [Rifle grip](grip.png) · [Reload](reload.png)

The plaza comparison uses the same third-person spawn and time of day. The world continues to animate. The local session exercised the explicit fox preview flag, with the HUD hidden for the plaza captures. No environment settings were lowered. The reel covers idle, walk, jog, sprint, crouch, jumping and landing, strafe, turning, rifle handling, sword, block, harvest, carry, throw, climb and speech. Library clips demonstrate the poses without the carried props. The rifle and separate melee rig use equipped geometry.

| Sabre | Release | Block | Parry reaction |
|---|---|---|---|
| ![sabre12](sabre12.png) | ![sabre48](sabre48.png) | ![sabre121](sabre121.png) | ![sabre159](sabre159.png) |

[Guard fixture](guard82.cjs) drove the game's melee preview with scripted impacts. It checks grip and guard responses without a live opponent. No recurring sleeve seam was visible in the inspected frames. The tests do not guarantee zero intersections during all combinations of equipment and poses. Check especially the edge of the cape against a raised elbow. Small fasteners, pouch shapes and the existing eye silhouette remain relatively angular. Material painting is procedural and vertex-based.

## Load tests

[WebGPU rows](gpu82.json) · [WebGL 2 rows](gl82.json) · [Grid fixture](bench82.cjs) · [Replica fixture](arena82.cjs) · [Replica rows](arena82.json)

| G2.1 foxes | WebGPU frame ms | WebGL 2 frame ms | WebGPU animation ms | WebGL 2 animation ms | WebGPU deformation ms | WebGL 2 deformation ms |
|---:|---:|---:|---:|---:|---:|---:|
|1|5.3|4.9|1.8|1.8|0.3|0.4|
|8|20.7|18.5|10.7|8.2|1.6|1.2|
|16|34.7|31.3|20.4|16.3|4.2|2.5|
|32|96.7|66.7|45.7|34.5|8.3|6.0|
|64|163.5|116.6|90.3|65.2|17.2|12.3|
|100|255.4|203.6|139.7|109.2|26.1|17.4|

| Eight V8.1 | Eight V8.2 | 100 V8.1 | 100 V8.2 |
|---|---|---|---|
| ![ink-v81-8](ink-v81-8.png) | ![ink-v82-8](ink-v82-8.png) | ![ink-v81-100](ink-v81-100.png) | ![ink-v82-100](ink-v82-100.png) |

The grid contains independently animated local portrait rigs. These are deliberately expensive, with no networking, AI or world rendering. At 100, automatic detail reduced triangles from about 1.19M to 570k. WebGPU frame interval improved to 205.6 ms, while WebGL 2 measured 221.2 ms. LOD alone is insufficient for full hero crowds. Use the existing batching and lower animation update rates at distance before considering wider use.

Sequential desktop Chrome runs at 640 × 400, four warm-up frames followed by eight samples, upper median. Run the scripts with playwright-core and Chrome, setting GL=1 for WebGL 2. Raw data includes CPU submission, asynchronous GPU timestamps, draw and triangle counts, animation, CPU jaw and brush skinning, material and shader counts and tracked memory. GPU skinning of the hands is included in the render pass. No separate GPU hand timer was available. GPU timestamps were quantized. Short samples and startup effects make small differences unreliable.

The grid reported two source materials and 5,590,589 texture bytes. WebGPU reported 9.81 MB of tracked resources at one G2.1 fox and 84.66 MB at 100. Totals include earlier cached variants and exclude driver allocations. These are renderer counters, not physical VRAM usage. The hidden camera host can appear in root counts.

| Local replica roster | V7 | V8 | V8.1 | V8.2 |
|---|---|---|---|---|
| 8 seats | ![seats-8-ink-v7](seats-8-ink-v7.png) | ![seats-8-ink-v8](seats-8-ink-v8.png) | ![seats-8-ink-v81](seats-8-ink-v81.png) | ![seats-8-ink-v82](seats-8-ink-v82.png) |
| 100 seats | ![seats-100-ink-v7](seats-100-ink-v7.png) | ![seats-100-ink-v8](seats-100-ink-v8.png) | ![seats-100-ink-v81](seats-100-ink-v81.png) | ![seats-100-ink-v82](seats-100-ink-v82.png) |

The multiplayer renderer fixture uses one enhanced fox with standard characters, eight near seats and distance LOD for a larger roster. WebGPU measured 4.6 → 4.8 ms for 8 seats and 5.1 → 6.0 ms for 100 from V8.1 to V8.2. These were simulated seats. No public match or physical mobile GPU was tested.

TypeScript passed. Across the two targeted runs, 99 tests passed and three were skipped. Tests include nondegenerate fur sections, finite tail bends, normalized weights, jaw transfer, glove weights, original presets, portraits and arena pose and wrist checks. No deployment or game default change.
