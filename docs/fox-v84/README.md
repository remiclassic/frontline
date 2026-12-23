# Ironwild Fox · Ink V8.4

[Local Character Lab](http://127.0.0.1:18437/character-lab.html?renderStyle=ink-v84) · [Visual comparison](index.html) · [Turntable](turntable.webm) · [Movement](movement.webm) · [Local Warcamp](plaza.webm)

The center hero in [the supplied board](reference.png) guided the silhouette, layered crimson folds and ochre brass. All model views are rendered geometry. The illustration appears only in the comparison. The character keeps the original bones, stance, attachment transforms, expression controls and toe hinge. This pilot targets the standard fox in the dev lab. The existing local foxPilot opt-in was used for Warcamp checks. No live rollout.

## Review

V8.3C used 35,147 triangles. The collar and armor still came from a 16-section wrap and seven-point arches. Subdividing those faces retained straight edges. The lab now skips that source range before subdivision and builds continuous curved sections with shared vertices. It also skips the old foot surfaces. The new uniform uses the existing vertex paint channels. There are no new image textures, UV seams or sampler settings. Metal, leather, fabric and fur use distinct highlight widths and pigment modulation.

1. The initial arched plates flared out, folds looked evenly stacked and the enamel disc shaded black at its collapsed center. Adjusted the arch and fold paths and removed the degenerate center.
2. Added pouch flaps, harness keepers, hinge, rolled cuffs, leg stitching, toe panels and a leather welt. Reduced ring contrast and tucked the two exposed neck locks back into the ruff. Shared surface samples reduced vertex duplication.
3. The side and boot views exposed a second whole boot on the articulated toe. Split the replacement at the existing hinge. Added a test for both halves. Refined the knee borders and plate lining.
4. Added weighted tail locks and softened their lift after inspecting the rear. The underlying brush remains a single three-joint surface. The layered tufts are separate tapered shells. The mantle uses the original clearance correction after extra drape and ripple.

The shoulder returns are still prominent from the side. Fur groups, coat panels, fingers and some belt hardware remain simpler and more angular than the illustration. The original rigid upper-body mounts can intersect raised arms during aiming. Small trim details can alias at a distance. The original hand rig retains its finger weights. The fur and face changes do not reproduce every custom marking or alternate head. The original scarf is retained for nonstandard collar cosmetics.

## Geometry and performance

| Preset | Open-eye triangles | Vertices | Intended evaluation |
|---|---:|---:|---|
| 8.4A Sculpted Uniform | 12,596 | 27,186 | Garment shapes on the baseline portrait |
| 8.4B Painterly Craftsmanship | 22,032 | 40,939 | Local hero candidate |
| 8.4C Reference Hero | 58,899 | 78,799 | Inspection |
| C at G3.2 | 35,356 | 56,511 | Near portrait |
| C at G1.2 | 12,888 | 27,866 | Nearby |
| Auto distant | about 5,500 | 16,281 | Benchmark proxy |

Auto steps down at nominal 1.7, 4, 10 and 27 m with 8% hysteresis. The distant tier retains the base rig and low-resolution continuous brush. It exceeds the proposed 5k target. Earlier comparisons are available in the lab, including V8.2 and V8.3C. The gallery uses the same frozen pose for the studio comparisons. Focus controls change framing. Warcamp lighting and animation continue between captures.

| Independent rigs | WebGPU ms/frame | WebGL2 ms/frame |
|---:|---:|---:|
| 1 at G4.2 | 4.4 | 3.9 |
| 8 mixed | 18.7 | 20.3 |
| 16 mixed | 21.0 | 28.5 |
| 32 mixed | 52.7 | 55.6 |
| 64 mixed | 98.6 | 99.2 |
| 100 mixed | 148.8 | 165.0 |

[Benchmark](bench84.cjs) · [WebGPU samples](gpu.json) · [WebGL2 samples](gl.json). Run with playwright-core and Chrome against local Vite. Set GL=1 for WebGL2. Short desktop samples at 640 × 400, eight measured frames after warmup. Mixed synthetic distances of 5, 8, 13, 24 and 43 m exercise the lower tiers. Renderer counts include stage draws and vary with blinks. The test exercises independent animated portrait rigs. At 100 actors animation alone took 93.3 / 106.8 ms, with 2,404 WebGPU draw calls. V8.3C took 137.6 / 122.6 ms total in the same harness. Crowd performance needs animation scheduling and batching before rollout. No public match or mobile device was tested.

TypeScript passed. Vitest covered 20 files with 116 passed and 3 skipped. The motion reel samples walk, sprint, aim, reload, block, attack, pickup, dodge and speech. This is a visual spot check of the existing animations. It does not certify every clip, outfit or combination of cape and tail poses.

