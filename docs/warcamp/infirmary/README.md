# Sage's pavilion • local review

## Baseline before construction

Places sets Sage at the Infirmary site (-14, -19). Residents uses the medic model with the study pose. Warcamp opens the trainer, field supplies, Medic lesson, First aid and Apothecary. Conversations and Clover’s lantern discovery are independent. The cot is scenery with a solid frame. No bed use action, healing timer or chest inventory binding was found. GuildWorks adds clinic and alchemist displays separately.

The original tent is centred at (-14, -25.9). WorldBuilder owns its roof and navigation mask. CampDetails defines the side, back and entrance walls, two stacked cases on the right, a cot on the right, left shelves and a rear counter. Keep these proxies and the 2.08 m opening. The aisle and steps have no separate Warcamp floor collider.

## Art review

[Open the local gallery](index.html) • [Front](final-front.jpg) • [Three-quarter](final-angle.jpg) • [Clay and silhouettes](geometry.jpg) • [Medical studies](medical-props.jpg) • [Cloth capture](fabric.mp4)

The taller ridge makes room for a separate gold-rimmed shield. The original sign hid the green cross. Rolled hems, shaped curtains, the suspended lamps, the linen stack and the front cases now frame the central aisle. Sage stands at the original resident offset of +1.45, −1.65 from the interaction point and keeps the study gesture. The framed lettering still uses the camp sign atlas. The concept's illustrated rabbit, deep violet sky and exaggerated lantern halos were not carried into the game. The supplied image is included locally for review.

The first material review exposed a rafter piercing the roof and a blanket clipping through the mattress. Both were adjusted. Review camera placement now precedes district detail selection. The overhead camera, side, rear and three-quarter views use the game renderer. Some angles use a near clipping plane to see through the tree or adjacent wall. The black and clay studies use an isolated orthographic rig. The legacy study approximates the sign backing and excludes separate hanging fixtures. A clean, directly comparable capture of the old scene was made using the retained branch after correcting the camera. The pre-edit run used a narrower crop and is excluded from matched statistics.

## Implementation

- `src/warcamp/Infirmary.ts` builds the settlement-only district. The miniatures and other maps retain the previous tent. The old wall, furniture and crate proxies are reproduced. The builder still supplies grass, roof collision and nav blocking.
- `src/warcamp/IronwildMedical.ts` exports the kit for a local artisan batch. It uses the shared hewn profiles, lathed sections, lofts, cloth swatch, lanterns, brass and ink shading. Cases take width, height and depth. The local palette, lighting callback and plant variation require no new runtime texture generation.
- Vertex shading supplies the lamp pools, cavity shading and ambient lift. There are no additional point lights. Cloth and flower tags use the existing wind shader, its quality range and reduced-motion controls. The four-second video is 56 in-game frames at 14 fps. The stationary posts provide a reference for the small movement of the lower banner.
- A single indexed district shares the architecture material. Close, medium and far passes submit 38,720, 28,232 and 20,412 triangles respectively. Skyline keeps the roof, walls, cloth and insignia. The shadow pass uses at most the far range. The close mesh occupies 5,862,292 bytes including indices. The legacy objects were distributed across shared meshes. The isolated old study contains approximately 3,954 triangles.
- No character, dialogue, training, inventory, economy or multiplayer logic changed. The left cases, apron and wildflowers are decorative. They have no new collisions or pickup prompts.

## Reading the measurements

Chrome on Windows, i9-14900HX machine with Intel UHD and RTX 4070 Laptop adapters. The active browser GPU was not independently identified. Same front camera, clear weather at 15:00, dynamic resolution disabled. Desktop uses 1152 × 648 medium, touch emulation uses 844 × 390 low. Each condition ran twice after warm-up. The harness waits for at least 75 frames before the first reset, collects at least 100 samples per window and excludes the first 20. It measures the whole active camp. CPU is the duration of the renderer call, frame interval includes simulation and scheduling, and GPU uses the engine's asynchronous timestamps. Consecutive frames may reuse one GPU sample. Boot is per page load, including the rest of the game and dependency cache effects.

[Detailed benchmark table and measurements](benchmarks.md)

The new pavilion increases vertex memory and submitted triangles. The first pair reported a 27.96 MB scene texture difference. The warm control and profile both reported 120,679,486 bytes on their first window. Touch controls both reported 73,056,516 bytes. The change adds no texture files to the game's asset set. Treat cache state and other activity in this shared workspace as confounders. The timing results do not establish a speedup or equivalent performance.

The profile alternates live, disabled pavilion shadow and a cloned material without the street motion node. Each window discards 65 frames and measures 100. The two live GPU medians were 1.245 and 1.114 ms, shadow disabled 1.180 and 1.114 ms, motion disabled 1.114 and 1.114 ms. Removing the shadow saved one draw and approximately 20,400 triangles in the first pair. The motion change also affects nearby flowers. Its timing difference is within variation. All desktop WebGPU runs retained three visible lights. No separate dynamic lighting pass was added.

## Review limits

The illustration has richer bounced light, softer fabric shadows and denser planting than the runtime view. Ink follows the existing material. The cloth keeps the same underlying folds across detail levels to prevent gaps. Smaller props and structural details drop out by range. Movement uses the shared wind system with no independent lantern flicker. Additional recovery furniture was omitted to protect the aisle. The supplied concept is the only attached image used. The original comparison comes from the actual game.

Tests exercise local navigation, collision, Sage's identity, dialogue access and the available menu. Full lesson playthroughs, spending materials, every upgraded guild combination, physical mobile devices and live multiplayer are unverified. The review camera and dialogue checks use debug access. Mobile emulation cannot establish mobile performance.

## Repeat or roll back

From the project root with Chrome, Playwright Core and the existing dependencies installed, run the following commands. Set WARCAMP_CAPTURES to a scratch directory to avoid replacing review files.

```powershell
node tools/infirmary.mjs original --legacy
node tools/infirmary.mjs final --motion
node tools/infirmary.mjs profile --profile
node tools/infirmary.mjs control --legacy --pair
node tools/infirmary.mjs glcontrol --legacy --webgl
node tools/infirmary.mjs gl --webgl
node tools/infirmary.mjs touch --mobile
node tools/infirmary.mjs clay --clay
node node_modules/vitest/vitest.mjs run tests/infirmary.test.ts tests/warcampWorld.test.ts
node node_modules/typescript/bin/tsc --noEmit
```

For an immediate local rollback in `src/warcamp/Settlement.ts`, remove the Infirmary import and the line `if(!w.miniature) infirmary(w,sign);`. Replace the following `else {` with `{` so the three original calls always run. Leave the surrounding yard and garage calls untouched. The optional WorldBuilder argument defaults to the original behavior and the new indirect-light helper has no effect on other callers. The two new art modules can remain unused. No save migration is required. The dedicated new-geometry test expects the redesign to be enabled. No publish, commit or push was performed.

## Regression results

On December 19, 2026, TypeScript finished with exit code 0. All 10 tests in the Infirmary and Warcamp world suites passed. The focused tests compare the original solid boxes against the new world by coordinates, dimensions, orientation and material, check the aisle and bedside approaches, and confirm the index ranges and Sage's routine. Browser runs located Sage from the approach and opened the conversation and station through the game methods. The harness checked Field supplies, Medic lesson, First aid and Apothecary labels. All four were present on desktop WebGPU, desktop WebGL2 and the touch viewport.

[Comparison board](comparison.jpg) • [Platform captures](platforms.jpg) • [Original pre-edit log](before.log)
