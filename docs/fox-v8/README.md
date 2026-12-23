# Ink V8 — Painterly Adventure

[Open the local character lab](http://127.0.0.1:18437/character-lab.html?renderStyle=ink-v8) · [Full lab](v8-lab.png) · [Mobile layout](v8-mobile.png) · [Face comparison](split.png)

Choose **Hold pose**, then switch profiles. **Compare** splits the current frame against approved V7. The fox starts in idle. **Replay** plays the signature action. Drag the model to turn it or scroll to inspect the eyes. **Save tuning** writes a separate local fox slot. **Load saved fox** restores it. Use **Export JSON** to keep multiple revisions. Reloading the isolated page starts from defaults. Other species use the existing presets.

## Same frame, same lights

| Original | V7 Complete | V8 Painterly Adventure | V8 without strokes |
|---|---|---|---|
| ![Original](original.png) | ![Approved](ink-v7.png) | ![Painterly](ink-v8.png) | ![No strokes](ink-v8-clean.png) |

| A · Tune V7 | B · Normals and light | C · Material response | D · Hero geometry |
|---|---|---|---|
| ![Tuning](ink-v8-a.png) | ![Normals](ink-v8-b.png) | ![Materials](ink-v8-c.png) | ![Geometry](ink-v8-d.png) |

**A** uses the requested numeric starting values on the stock model. The outline becomes noticeably quieter. The muzzle still shows triangular lighting changes. **B** uses area-weighted normals and a wrapped three-band ramp. The largest change is in the lower face and tail. **C** adds directional paint variation, curvature wear, colored reflections, fabric shading, contact accents and distinct eye, horn and metal responses. **D** shapes the cheek locks, muzzle, ears, tail, shoulder line, cuff, knee, boot, clothing and hardware. The full preset builds on D with softer transitions, lower saturation, slightly lower exposure and less lavender in the world grade. The no-ink variant uses the same tuning with stroke opacity suppressed. Eye rims, pupils and seams painted into the mesh remain visible.

The pilot keeps the original Captain silhouette. The shoulder caps, fingers and boot soles remain more angular than the reference. Fur locks are broad and the tail tip still has a geometric color break. The material classifier uses authored finish data first and part and palette heuristics where a surface lacks an identifier. Unusual dyes may need explicit artwork tags.

## What changed in the renderer

- **CelRenderer** already controls lighting bands, their transition width, contrast, saturation, exposure, rim and specular. V8 reuses its lighting model, real shadow attenuation, variant caches and warm budget. Per-material wrapping changes the shadow threshold. A shared four-channel vertex attribute carries the material class, local contact, curvature and facial region. Shader controls are uniforms. There are no per-fox paint textures.
- **Sculpt, GeoAcc and Faces** generate disconnected corners, face normals and face colors procedurally. The actor material has a separate normal path for outline hulls. Edge smoothing in the post pass cannot repair these normals. The pilot blends normals spatially on compatible faces while retaining separate vertices, UVs and skin attributes. Hardware stays hard. Only long edges on eligible rigid fur meshes are split. Grouped, indexed, skinned and morphing geometry retain topology. The speech mesh pads positions to 2048 and keeps a shorter draw range. The normal pass uses only drawn attributes. Live cloth retains the solver's streams.
- **Finish and Look** already encode roughness, metal and ambient occlusion. V8 adds local contact gradients at overlaps, including the chin, neck, cuffs, waist, boots and brush. The mask is an approximation of self-contact. The portrait uses its contact disc and baked shading. The full world additionally has screen-space AO.
- **IllustratedInk and LivingWorld** retain screen-space edge smoothing, distance widths and falloff, projected caps, atmospheric blending, weapon and actor masks, hatch, scratches, detail lines, surface detail, contact shading and rim. The V8 line treatment mixes warm pigment into the silhouette. The legacy world grade applies warmth, lavender, midtone, saturation and vibrance mostly outside the actor mask. The lab’s plain background does not exercise foliage, scenery or first-person arm strokes.
- **Animation** preserves the existing lid, gaze, eyebrow, ear, jaw and tail systems. Hero mode adds small attention-driven movements and an asymmetric blink. Hold pose freezes rig updates for comparison. The main game continues to default to Ink V7. The lab uses V7 as a settings carrier for the experimental profiles. The new choices only appear in the local character lab or when explicitly enabled for development testing.
- **Diagnostics** include view-space normals, diffuse base color, key-light bands, material classes, baked contact, silhouette strokes and wireframe. These are visual debugging passes with the scene's display conversion. The band view uses the portrait key. The contact diagnostic excludes screen-space AO.

## Warcamp checks

| Day | Dawn | Sunset | Night |
|---|---|---|---|
| ![Day](final-daylight.png) | ![Dawn](final-dawn.png) | ![Sunset](final-sunset.png) | ![Night](final-night.png) |
| Rain | Campfire | Keep interior | Cape swap |
| ![Rain](final-rain.png) | ![Fire](final-fire.png) | ![Keep](final-interior.png) | ![Gear](final-gear.png) |
| Walk | Run | Crouch input test | Range |
| ![Walk](final-walk.png) | ![Run](final-run.png) | ![Crouch](final-crouch.png) | [Sabre](final-sabre.png) · [Rifle](final-rifle.png) |

Local Chrome testing used the game’s Warcamp and range with the development preview enabled. Lighting and weather were set through the photo-mode system. The kit check swapped the cape to Dawnfire. The range registered one sabre action and one KR-7 shot. Warcamp sets crouch to zero, so the test temporarily fed the rig a crouch gait and crouch input. Its blend reached 0.99. This does not add a crouch command to the game.

Outdoor WebGPU testing exposed black frames when the morph-enabled camp face used the extra shader. A part-by-part test isolated the head. Warcamp’s speaking head keeps the existing prepared face material for beauty rendering while using V8 normals, sculpt and vertex color. The portrait uses the full V8 material. The exact GPU cause remains unresolved. All final Warcamp captures used the compatibility path. Dev world tests use the lab's shared grade settings, so the environment can change in those test sessions. No production preset, world detail setting, save or live service was updated.

## Local measurements

Headless desktop Chrome, 640 × 400. Each count used independently animated hero rigs, one shared camera, the existing portrait lights and an idle pose with a fixed sample time. Each row reports the median of 30 frame intervals after 14 discarded frames. Animation is wall time spent updating the rig group. Render counters include the portrait pass. V7 ran first at each count. These short measurements include frame pacing and cache effects.

| Foxes | WebGPU frame ms V7 → V8 | WebGPU animation ms V7 → V8 | WebGL 2 frame ms V7 → V8 | WebGL 2 animation ms V7 → V8 | Draws both | Triangles V7 → V8 |
|---:|---:|---:|---:|---:|---:|---:|
|1|4.2 → 4.2|0.8 → 0.9|4.2 → 4.2|1.2 → 0.9|27|5,500 → 6,055|
|8|8.8 → 8.6|6.2 → 5.9|7.4 → 9.7|4.6 → 5.2|209|43,993 → 48,433|
|16|15.8 → 15.3|11.2 → 10.8|18.1 → 14.3|10.4 → 8.0|417|87,985 → 96,865|
|32|29.5 → 30.2|21.5 → 21.9|24.3 → 25.3|15.6 → 15.5|834|175,985 → 193,745|

[Raw renderer counters](metrics.json) include visible source material counts and cumulative shader caches. The portrait had two source materials. The first V7 sample had 10 cached fragment programs and 7 textures using 5,590,589 bytes. The first V8 sample had 17 and 8 using 5,623,357 bytes. After 8 foxes the shared cache stabilized at 18 fragment programs and 8 textures through 32 foxes on both backends. Counts include previously loaded variants. A hidden host rig supplies the camera. The roots counter can include this hidden rig and stale references between switches.

The local multiplayer renderer test used the project's LiveInfantry team deathmatch configuration and EntityViews for 8 and 100 seats, with eight close characters and distance LOD on the large roster. One fox was released from the rigid batch for both modes. Each test exercised the replica layout locally with no connection to a public match. Both modes measured about 4.2 ms per frame. At 8 seats, V8 drew 58,653 triangles in 180 draws, up 977 triangles. At 100 seats, V8 drew 87,861 in 456 draws, also up 977. These are rendering fixtures without network latency, world rendering or AI cost.

[Valley battle counters](valley.json) cover a separate seeded 12 versus 12 AI benchmark at 800 × 480, Ultra, WebGPU, one visible pilot fox. Over 80 measured frames the average was 9.79 ms with 16.7 ms p95, 0.9 ms mean animation, 408 draws and 1,320,840 triangles. The game recorded 11 stalls above 100 ms during warm-up, including one of 4.6 seconds. The test cannot attribute those stalls to a specific shader. Warm-up needs further profiling before rollout. Mobile layout was checked at 390 × 844 in desktop Chrome. Actual mobile GPUs and live network matches remain unverified.
