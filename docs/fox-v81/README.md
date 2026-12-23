# Ink V8.1 · Fox study

[Open the tail](http://127.0.0.1:18437/character-lab.html?renderStyle=ink-v81&detail=tail) · [Full figure](http://127.0.0.1:18437/character-lab.html?renderStyle=ink-v81) · [WebGL 2](http://127.0.0.1:18437/character-lab.html?renderStyle=ink-v81&webgl)

**Keep G2 for the isolated hero preview.** Use Hold pose and switch G0 ↔ G2 to inspect the fix. Compare opens the V8 split. This is a local developer experiment for the fox. V7 remains the game default and V8 is still selectable.

| Original G0 | Sculpted G2 |
|---|---|
| ![Overlapping rigid sections](tail0.png) | ![One articulated surface](tail2.png) |

[Recorded tail comparison](brush.webm) · [Walking deformation](deformation.webm) · [Weights](weights.png) · [Tail clearance](clearance.png) · [Skeleton](skeleton.png)

The straight lip came from overlapping rings at the ends of three rigid meshes. G1–4 use one closed indexed surface with a curved centre line, shared rings, a staggered cream boundary and three smoothly blended joint transforms. The original chain still drives the cape clearance calculation. The first pass fixed the lip but made the tip too short in color. The second moved the cream boundary up the brush, varied the locks and used the source coat colors. The tail camera tracks the third joint. RGB dots show its three weights. Tan dots show rigid attachments. The cyan circles show the original tail clearance stations, while Bounds shows approximate mesh spheres.

| V7 | V8 | V8.1 |
|---|---|---|
| ![V7](v7.png) | ![V8](v8.png) | ![Final](final.png) |

[A · face](v81-a.png) · [B · silhouette](v81-b.png) · [C · pigments](v81-c.png) · [D · lighting](v81-d.png) · [Clean](v81-clean.png) · [Split](compare.png)

| Front | Three-quarter | Side | Rear |
|---|---|---|---|
| ![Front](front.png) | ![Three-quarter](final.png) | ![Side](side.png) | ![Rear](rear.png) |

| Face V8 | G2 | G4 |
|---|---|---|
| ![Original](face8.png) | ![G2](face.png) | ![G4](face4.png) |

[Front eyes](eyes.png) · [Tunic, gloves, binoculars and shoulder plates](Torso.png) · [Boots and knees](Boots.png)

The sculpt pass reshapes the orbital area, ears, cheeks, chin, toe and armor profiles. Longer edges receive curvature-aware splits. A second pass rounded the iris corners, broadened the shoulder and increased the animated mantle folds. Color comes from procedural vertex pigments, existing material data and shader accents. The final preset backs off the saturation of D slightly. G4 still has angular cheek tips and segmented fingers. The small gain over G2 did not justify multiplying geometry to an arbitrary budget. Belts, individual fingers, binoculars and fasteners retain the source construction. This is not a complete resculpt or a hand-painted texture atlas.

## Geometry and performance

| G0 | G1 | G2 | G3 | G4 |
|---|---|---|---|---|
| ![G0](g0.png) | ![G1](g1.png) | ![G2](g2.png) | ![G3](g3.png) | ![G4](g4.png) |
| ![Wire](wire0.png) | ![Wire](wire1.png) | ![Wire](wire2.png) | ![Wire](wire3.png) | ![Wire](wire4.png) |
| 5,499 tris | 8,098 | 10,983 | 13,532 | 15,780 |
| 16,281 vertices | 23,190 | 30,675 | 36,432 | 39,616 |
| 27 draws | 25 | 25 | 25 | 25 |

Counts use a held idle frame, including duplicate corners and excluding unused speech padding. Draws include the portrait pipeline. Blinking changes visible counts. The [LOD recording](lod.webm) sweeps simulated distance from 1 to 38 m and back at fixed framing. Auto changes at 2.5, 6, 13 and 32 m with 8% hysteresis. Coarse pointers cap Auto at G2. Far Auto retains the continuous G1 tail on G0. Manual G0 restores the defect for inspection. Transitions are discrete and can still be seen up close.

[WebGPU data](gpu81.json) · [WebGL 2 data](gl81.json) · [Benchmark](bench81.cjs) · [Replica data](arena81.json) · [Replica fixture](arena81.cjs)

| G2 foxes | WebGPU frame ms | WebGL 2 frame ms | WebGPU animation ms | WebGL 2 animation ms |
|---:|---:|---:|---:|---:|
|1|4.4|3.9|1.7|1.3|
|8|16.7|13.6|8.1|8.9|
|16|29.1|26.4|15.0|15.0|
|32|57.8|52.6|33.6|29.6|
|64|118.3|111.5|63.7|54.2|
|100|165.3|176.3|89.1|91.2|

Sequential Chrome runs at 640 × 400, four warmup frames and eight sampled frames per configuration. Raw rows report the upper median interval, CPU submission including animation, GPU render timestamps where available, CPU deformation, draws, triangles, sampled vertices, cached program counts and resident geometry and texture bytes. GPU timestamps are quantized and asynchronous. Memory includes cached prior levels. The hidden camera host can appear in root counts. Deformation covers the new tail and speech streams. Most other parts use rigid transforms. Timings are short local samples before final pigment tuning. G2 deformation alone took 16.8 ms for 100 WebGPU foxes versus 60.9 ms at G4. Avoid full-detail crowds. Run the scripts with playwright-core and Chrome against the local Vite server, setting GL=1 for WebGL 2.

The local LiveInfantry replica fixture with one enhanced fox measured V7 → G2 at 5.2 → 5.3 ms for 8 seats and 5.5 → 6.2 ms for 100 seats. Eight characters were near the camera. The larger roster used distance LOD. These fixtures exclude public networking and world simulation.

## Motion and Warcamp

[Walking, running, combat poses and speech](movement.webm) · [Strafing, turn, rifle, dodge, pickup, harvesting and guard poses](actions.webm) · [Warcamp recording](warcamp.webm)

| Day | Sunset | Night |
|---|---|---|
| ![Daylight](camp-daylight.png) | ![Sunset](camp-sunset.png) | ![Night](camp-night.png) |

[Talk](camp-talk.png) · [Sabre](camp-sabre.png) · [Rifle](camp-rifle.png) · [Gear](camp-gear.png) · [Keep](camp-interior.png) · [Firelight](camp-fire.png)

Warcamp was a local WebGPU development session with scripted time, teleport, voice, practice and gear changes. The crouch test injected a rig input. Movement was obstructed near the plaza NPC, so use the lab clip to judge running. During speech the game supplied a jaw weight of 0.22. V8.1 interpolates relative deltas onto new vertices and updates a per-instance position stream, avoiding the outdoor face shader fallback. The WebGPU validator caught an oversized G0 speech draw and the fix preserves the draw range. Some footage predates the final tip and lighting adjustments. Raw library clips play without props. Live parry contact, every grip, extreme cape intersections, physical mobile GPUs and network matches remain unverified.

TypeScript passed. Nine targeted test files passed with 58 tests passing and three skipped. Coverage includes closed tail edges, normalized weights, finite bent geometry, jaw transfer, baseline preservation, portraits and arena regressions. Desktop Chrome also rendered the narrow 390 × 844 layout.
