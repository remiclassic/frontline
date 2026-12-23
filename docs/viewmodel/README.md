# First person studio

Run `npm run dev` and open [/viewmodel.html](http://localhost:5173/viewmodel.html). Add `?webgl` to force WebGL 2. The studio uses the playable rig and stays out of the production bundle.

Choose a character, item, and animation. Drag the time slider to pause on a frame. Enable Orbit view to rotate around the rig and scroll to zoom. The axes mark the two hand origins. Joints shows the arm and finger chains. Finger crossings marks a joint segment in red where its ray enters an equipment face. Use the wireframe view to check the rest of the glove. The probe samples centrelines, so it can miss surface contact or a segment that lies entirely inside a mesh.

Composition edits use millimetres and degrees. Save locally stores the item adjustments and shared equipment FOV in the current browser. Start a fresh match on the same origin to pick them up. Reset item restores the authored pose and default 54° FOV in the editor. Save to keep that change. Save PNG captures just the canvas.

## Implementation

- `src/render/viewmodel/Poses.ts` holds the per-item transforms, weights and left and right contacts. These use metres and radians. Each equipment mesh and both contacts follow one camera-relative transform.
- `Tailoring.ts`, `Paws.ts` and `Equipment.ts` build the faceted geometry from profiles in millimetres. Each arm caches its hand shapes. Paired joint paths generate matching closed and open finger geometry.
- `Arm.ts` solves wrist-to-shoulder reach with an outward elbow pole. `Motion.ts` reads the existing gameplay timers and events. `Layer.ts` provides the near camera and lights. `Renderer.ts` combines the layer with the world using isolated depth and linear colour.
- The 13 entries in `WEAPONS` plus the temporary treatment dressing give 14 presentations. Orders and spotting have no separate radio model in the inventory. There is no selectable melee item.

## Visual checks

[Before](before.webp) and [after](after.webp) use the same Valley camp eye position, rotation, world FOV, Bramble loadout and 1440 × 900 WebGL 2 high preset. The simulation continues to populate the camp, so background actors may vary.

[Studio](studio.png) · [Roster](roster.webp) · [Equipment](equipment.webp) · [Motion](movement.webp)

The three WebGPU sheets each show every character with all 14 items. The small square marks screen centre.

[Desktop](desktop.webp) · [Ultrawide](wide.webp) · [Landscape phone](mobile.webp)

## Repeat the checks

Run `npm run check` for type checking, tests and a production build. The two viewmodel test files sample all poses, animation inputs and camera modes, verify the wrist transforms and moving reload contacts, and check finger centrelines at rest. Scope and third-person visibility are also checked separately.

The following tools use the project's existing Chrome and optional Playwright Core setup. Start the Vite server first. Set `VITE_URL` if it is on a different port. Captures go to `node_modules/viewmodel` unless `--publish` is supplied to the studio or fixed camera script.

```sh
node tools/viewmodel.mjs gl
node tools/viewmodel.mjs gpu --gpu
node tools/viewmodel-studio.mjs --full
node tools/viewmodel-studio.mjs --full --gpu
node tools/viewmodel-input.mjs
```

The fixed camera exercises the low and high rendering paths. The input check drives keyboard and mouse in a WebGPU match and taps Swap in an 844 × 390 WebGL 2 touch session. Its timing measures a warmed loop of viewmodel updates only. Browser touch emulation and CPU timings do not establish sustained performance on a physical phone.
