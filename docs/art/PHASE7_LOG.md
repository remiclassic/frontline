# Frontline · Phase 7 art log

Local review on 11–12 December 2026. Images below are browser captures of the game and its model viewers. The starting images for the world passes already include the first terrain and camp changes. No reliable capture of the unmodified world was available.

## 1 · Character silhouettes and motion

[Early lineup](review/phase7/lineup-before.png) · [Current lineup](review/woodland-lineup.png)

The eyes and cheek planes merged at squad distance. Reshaped the sockets, brows, cheek fur and muzzles, varied the ear and tail motion and staggered idle glances. Resting lids no longer sit above the eyes. The eight class silhouettes are easier to tell apart. They still share the same basic torso and much of the movement rig. Next priority is species-specific body weight in motion.

Default assembled triangle counts include both limbs, equipment and the near eyelids. Optional accessories can add geometry.

| Character | Near | Mid |
|---|---:|---:|
| Fox | 3663 | 1523 |
| Badger | 3450 | 1455 |
| Rabbit | 3482 | 1475 |
| Otter | 3744 | 1547 |
| Stag | 3718 | 1587 |
| Owl | 3567 | 1514 |
| Squirrel | 3506 | 1495 |
| Beaver | 3656 | 1535 |

## 2 · Valley and headquarters

[Camp before](review/phase7/camp-before.png) · [Camp after](review/phase7/camp.png) · [Village before](review/phase7/village-before.png) · [Village after](review/phase7/village.png)

Blank tent fronts, repeated walls and pale, vertical ridges dominated the first views. Gave the tents service counters, hanging lamps, ropes, boards and supplies. The counters fill the old solid footprint. Added shuttered back windows, irregular rubble caps and timber braces. Staggered ridge faces and reduced high-altitude haze. The settlement reads more clearly against the cooler peaks. The forecourt still needs denser low cover and more convincing folds in the canvas.

The second camp comparison at 942 × 444 held 54 calls and fell from 125,861 to 112,689 triangles. At 982 × 534 the village held 171 calls and fell from 312,849 to 289,616. Both added one resident geometry. These snapshots precede the final steep-slope filter.

## 3 · Vehicles, interface and battle readability

[Truck before](review/phase7/truck-before.png) · [Truck after](review/phase7/truck.png) · [Deployment before](review/phase7/deploy-before.png) · [Deployment after](review/phase7/deploy.png) · [Battle before](review/phase7/battle-before.png) · [Battle after](review/phase7/battle.png)

Boxy vehicles lacked the material contrast of the characters. Added inset hubs, shaped panels and brass, canvas and leather details to the existing assemblies. Rendered the class portraits from the actual models, switched display names to woodland cultures and fixed clipped class titles. The medical tent uses a green cross. The crewman remains the beaver. Existing class and faction identifiers stay intact. The vehicle damage preview is a tint study. Bespoke damage meshes and distinct faction architecture remain future work.

Reduced the brightness and length of pooled streaks and made the pine skirts overlap. World pine geometry now uses 108, 48 and 21 triangles from near to far. The middle tier keeps the underside of the lowest skirt. The 20v20 opening burst is still busy. Inspect it again after the pre-roll effects expire.

## 4 · First-person and coast inspection

[Sleeve before](review/phase7/sleeve-before.png) · [Sleeve after](review/phase7/sleeve.png) · [Alpine view](review/phase7/alpine.png) · [Harbour](review/phase7/harbour.png)

Waiting 46 simulation frames exposed an open sleeve against the ground. Extended the tapered cuff past the elbow, capped it and added edge stitching and studs. Rejected grass and flowers on steep faces after placement sampling. Reused existing wave normals and weather lighting for broken sun reflections. The original harbour review camera was under the dock, so the corrected harbour view is a standalone sample.

## 5 · Waterfront and sky

[Floating apron](review/phase7/harbour-before.png) · [Supported quay](review/phase7/harbour.png) · [Cloud study](review/phase7/valley.png) · [Sunset](review/phase7/dusk.png) · [Rain](review/phase7/forest.png)

The side view exposed a floating slab. Built terrain-following stone supports, timber fenders, cabin windows, pennants and braced gantries. The harbour went from 286,346 to 287,786 triangles at 160 calls and 88 geometries. The overhead cloud layer now uses a triangular field packed into the unused blue channel of the existing noise texture. Some cloud formations looked too large, so the following pass adjusted their projection and coverage. The harbour still has a steep, bare cliff face.

## 6 · Canvas and light

[Earlier evening](review/phase7/camp-late.png) · [Lit evening](review/phase7/camp-evening.png) · [Daylight](review/phase7/camp-final.png) · [Canvas detail](review/phase7/tent.png) · [Valley](review/phase7/valley-final.png)

The lanterns went dark at sunset and the tents had rigid roofs. Draped each roof between seams and used high-intensity glass in the world material. The lanterns glow without adding local shadow maps. They do not cast light on nearby surfaces. Camp now costs 113,097 triangles at 54 calls and the village costs 290,006 at 171. Shadows under the awnings could still use more reflected light.

## 7 · Weight and movement

[Earlier proportions](review/phase7/lineup-mid.png) · [Final studio lineup](review/woodland-lineup.png) · [Walking in outdoor light](review/phase7/walk.png) · [12v12](review/phase7/final-12.png) · [20v20](review/phase7/final-20.png)

The belt lines and shoulder silhouettes still repeated. Varied coat fullness and chest depth, shaping straps with the fabric. Broader characters transfer more weight through the shoulders while scouts rebound lightly. The underlying foot contacts and gameplay positions are unchanged. Triangle counts per character stay the same. The final High captures cost 300,059 and 303,154 triangles respectively at 156 calls. Shared limbs and pose language are still visible in the lineup. The first-person pair above uses the same frame count but a different spawn location, so it only demonstrates sleeve coverage.

## Art assessment

Subjective scores out of ten for the successive builds. Efficiency reflects measured complexity and test coverage. These are working judgments against the supplied references.

| Criterion | 1 | 2 | 3 | 4 |
|---|---:|---:|---:|---:|
| Reference match | 4 | 5 | 5 | 5 |
| Art direction | 5 | 6 | 6 | 6 |
| Silhouette | 6 | 6 | 7 | 7 |
| Geometry | 5 | 6 | 6 | 6 |
| Materials | 4 | 4 | 5 | 5 |
| Color | 5 | 6 | 6 | 6 |
| Lighting | 4 | 5 | 5 | 5 |
| Animation | 5 | 5 | 5 | 5 |
| Environmental richness | 3 | 5 | 5 | 5 |
| Consistency | 4 | 5 | 6 | 6 |
| Efficiency | 5 | 5 | 7 | 7 |

After passes 5–7 I rate environmental richness and lighting at 6, animation at 6 and all other criteria unchanged. The largest remaining gap is the foreground composition, especially broad stretches of empty ground between small clusters of props.

## Fixed-camera budgets

Green Valley, afternoon, clear, DPR 1, WebGL 2, seeded contact after 45 simulated seconds and five display steps. Values cover this camera only. The final two rows simulate smaller buffers on desktop Chrome. They do not certify phone or integrated hardware. Proposed ceilings leave room for changes at this view and are review thresholds only.

| Profile | Buffer | Calls | Triangles 12v12 | Triangles 20v20 | Resident geometries | Proposed ceiling calls / triangles |
|---|---|---:|---:|---:|---:|---|
| Earlier High | 982 × 534 | 156 | 316138 | 321821 | 85 | — |
| High, pass 3 | 982 × 534 | 156 | 299669 | 302764 | 86 | 170 / 325k |
| Medium | 982 × 534 | 124 | 274898 | 277993 | 79 | 140 / 300k |
| Low | 982 × 534 | 120 | 263518 | 265026 | 79 | 130 / 280k |
| Integrated proxy, Low × 0.8 | 785 × 427 | 120 | 263518 | 265026 | 79 | 125 / 275k |
| Mobile proxy, Low × 0.75 | 633 × 292 | 128 | 283946 | 285822 | 82 | 135 / 295k |

Wider framing brings extra objects into the mobile view. Reducing resolution alone saves no triangles at the same aspect. Keep 50v50 experimental. The fixed-step values cannot establish FPS.

## Real-time WebGPU observations

Headless Chrome, local development build, High, 982 × 534, DPR 1, no virtual time. The final runs collected the first 15 windows of 120 animation callbacks after two seconds of warmup. The game advances the seeded benchmark by a fixed simulation step. The table reports elapsed work sampled during native callbacks. No display frame rate is inferred.

| Size | CPU frame work | Animation and view update | GPU render timestamp | GPU samples | Peak sampled JS heap | Mean sampled draws | Mean sampled triangles |
|---|---:|---:|---:|---:|---:|---:|---:|
| 12v12 | 2.64 ms | 0.18 ms | 0.65 ms | 886 | 144.49 MiB | 243 | 303718 |
| 20v20 | 2.91 ms | 0.28 ms | 0.67 ms | 883 | 153.02 MiB | 377 | 318631 |

The CPU and animation columns average window means. GPU figures average available timestamp-query means per window and exclude presentation. Draws, triangles and JS heap are sampled once per window. Browser heap is approximate and excludes GPU memory. Earlier windows before the canvas and gait pass averaged 2.57 and 2.88 ms CPU. These differences are small relative to run variation. A later portion of a separate 20v20 run reached 656 draws, so the opening frame understates busy scenes. Revisit distant character batching and shadows before increasing the team size.

## Reproducing the review

Start the development server with `npm run dev`. Open these paths on that server.

- `showcase.html?lineup&pose=walk&light=battle` shows the roster. Try `showcase.html?character=fox&view=face` for expressions.
- `review.html?scene=camp` switches between locations, lighting and weather. `scene=vehicles` and `scene=equipment` offer drag rotation and wheel zoom.
- `review.html?scene=battle&size=20&quality=high&timing&gpu&clean` writes ART_TIMING windows to the console. Use `size=12` for the smaller fight. The separate game profiler owns `profile` and freezes the scene.
- `review.html?webgl&nowarm&step&scene=battle&size=20&quality=high&clean` captures the fixed structural comparison. Use `scene=play&hud&frames=46` without `clean` for the sleeve check. ART_REVIEW records buffer size, triangles, calls and geometry counts.
- `play.html?selftest&webgl&nowarm` exercises the game in WebGL 2. The final run passed all 19 checks, including five battlefields, the editor, backup round trip and repeated-match cleanup with zero remaining render records. `npm run check` passed type checking, all 374 tests across 37 files, and the production build.

No physical mobile test, full campaign visual sweep or sustained 50v50 certification was performed. Remaining priorities include vegetation and foreground variety, distinct faction buildings, character contact shadows, movement transitions, and device testing.
