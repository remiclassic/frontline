# Ink V9.2 · Authored hand study

[Open the lab](http://127.0.0.1:18437/character-lab.html?renderStyle=ink-v89&hands=v92&detail=hand). This adds a hand branch to the [V9 plan](../fox-v89/V9-hands.md). The existing V8.9 and V9 options and the live character remain available. Approval is still pending.

## Review

Use **Stage** to see the uniform, weapon, cuff and hand together. Choose **Left hand** or **Right hand**, then Palm, Back, Edge, Three-quarter or Thumb to isolate that wrist. **Animation** follows the chosen clip. The other presets override the fingers for inspection. **Curl cycle** needs Freeze off. The Original option stays in the supplied modeling pose, oriented and uniformly scaled to fit. H1 preserves those proportions and enables motion. H2 applies 52% of the heroic fitting. H3 applies the full wrist taper, broader palm, knuckle relief and digit thickness. Glove adds a fitted leather surface and a separate painted atlas. Bare studies use neutral clay.

- [H1, H2, H3 and leather on Hawthorn](body.jpg)
- [Modeling pose and shape comparison](study.jpg)
- [Both hands, thumb close-up and palm](close.jpg)
- [Wireframe, joints and skinning](rig.jpg). The surface colours blend the four strongest influences. Grey marks the palm, blue the index, green the middle, gold the ring, pink the little finger and orange the thumb. Darker shades mark later joints. The wireframe shows render triangles.
- [Pose comparisons](curl.jpg) and [animated flexion](flex.mp4)
- [Rifle, pistol and reload](equipment1.jpg) · [ladder, glide, swim and climb](equipment2.jpg) · [locomotion and library clips](equipment3.jpg) · [throw, pickup, driving and supplies](equipment4.jpg)
- [Equipped sabre and shield](equipmentmelee.jpg)

The bare library clips differ from the equipped Sabre grip and Shield guard modes. The latter use the field MeleeRig, a sabre, a kite shield and the game's fighter simulation. Equipment captures are visual samples. They do not certify continuous contact. The pickup and throw clips do not verify specific stones or pots. Ledge and ladder clips lack physical scenery. Drive is a generic vehicle pose. Bow and string, fishing tools, mechanical mount controls and cockpit hands still need equipped validation. The first-person viewmodel has a separate hand system.

## Provenance and rights

[Human Hand Base Mesh](https://sketchfab.com/3d-models/human-hand-base-mesh-eaaa6a35c6bb48bda6524de748695be4) by [ferrumiron6](https://sketchfab.com/ferrumiron6). The Windows download origin identifies the same model ID as the [Sketchfab metadata](https://api.sketchfab.com/v3/models/eaaa6a35c6bb48bda6524de748695be4). Download SHA-256 is `2238576f643e1ac593d1ea3c69169de4934da603faf0cc785f5963b5acdf5704`. The source archive and local master copy match byte for byte.

The listing reports Free Standard, with commercial and derivative use. The creator also allows personal and commercial work. [Sketchfab's license](https://sketchfab.com/licenses), particularly sections 2.1–2.7, restricts seats, sublicensing, standalone access, extraction and redistribution. Keep the original, baked data and unwrap private. Before shipping, confirm the account entitlement, contributors' access, product terms and protection of embedded assets, particularly for downloadable browser resources. Neither the temporary JSON nor the OBJ is a distribution format for this game.

## Import and fitting

The nested archive contains Blender, FBX, OBJ, MTL and GLB. This pipeline reads the OBJ. The GLB contains one mesh with position, normal and UV streams and no skin, joint weights or animations. The OBJ has 984 positions, 984 normals, 305 placeholder texture coordinates, 973 quads and 4 triangles. One 16-edge boundary sits at the wrist. The MTL is a single brown diffuse material without maps. No rig or usable unwrap was present in the interchange mesh. Native Blender and FBX internals were not used.

The OBJ spans approximately 0.817 × 1.470 × 0.334 source units. Fingers run along +Y, the thumb lies toward +X and +Z faces the palm. Units are unspecified. H1 uses 0.134 metres per source unit for about 197 mm overall length, including the wrist. The hand frame maps the fingers to −Z. The other hand reflects X, reverses winding and recomputes tangents. Both use the same non-directional leather chart layout. The quad source stays archived. Triangulation retains the source face boundaries. UV splitting yields 1,389 render vertices across 27 islands with identical paired skin weights. Original normals are replaced with normals accumulated before UV splits. There is no global subdivision or mesh relaxation.

Run from the project root on the licensed workstation. Use Python with NumPy, SciPy, Pillow and xatlas 0.0.11, and the repository's meshoptimizer dependency.

```powershell
python tools/hand92/prepare.py
node tools/hand92/distant.mjs
```

The importer accepts the ZIP path as an optional argument and checks the source hash. Outputs are private under tmp/h92. Use a loopback-only development server. The lab requests the compiled mesh and texture only in local development. No production hand registration or roster migration is included.

Landmarks and weights are authored in the import script against this topology. The source graph limits weight blending to neighbouring vertices. AuthoredHand.ts maps the palm and 15 phalange bones and temporarily replaces their bind translations and local transforms during the lab draw. The existing wrist and equipment transforms remain in control. Directional creases, seams, stitches and palm reinforcement are baked to a 1024-square colour map. Use separate fit profiles, wrist measurements, material variants and grip reviews for other species after approval.

## Cost

Each close hand uses 1,950 triangles. The G0-only derivative uses 540 triangles and 279 vertices with a locked wrist rim and a skinning-aware simplification cost. Inspection always uses full topology. A frozen G4.2 character measured 51,921 triangles for V8.9, 53,849 for V9 and 49,205 for the authored glove. Counts vary slightly with animated accessories.

[WebGPU samples](timing-gpu.json) · [WebGL2 samples](timing-gl.json). Each row gives backend, simulated distance in metres, model, character counts, draw calls, median and mean browser frame interval in milliseconds. Headless Chrome, 1036 × 759 lab canvas, automatic geometry selection, one animated character, 30 intervals per case after warm-up. Distances 1, 6, 18 and 40 m selected G4.2, G2.2, G1.2 and G0. The glove median was about 4.2 ms throughout, near the browser cadence limit. These measurements do not isolate GPU time or represent a multiplayer crowd.

Tests in tests/foxHand92.test.ts run when the local import exists. They check mirrored attributes and winding, wrist boundaries, skin weights, seam continuity, bounds, edge lengths and pinch proximity on both sides. They do not rule out every self-intersection or prove prop contact.
