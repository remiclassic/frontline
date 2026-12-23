# Motor Pool | local review

**Optimization update** · [Matched frame times and image review](parity/index.html) · [Technical notes](parity/README.md) · [Raw summary](parity/Results.md). The captures and initial performance discussion below document the first rebuild, before optimization.

![Original, redesign, concept and night](comparison.jpg)

## Art review

- [Silhouettes and clay](massing.jpg) isolate the static garage. The original collection records the primitives submitted while constructing the garage. The new collection uses the full index buffer. The independent vehicle, sign lettering, residents and ground are excluded.
- [Exterior and roof](exterior.jpg) includes front, quarter, course side, rear, roof and street views. [Full front](final-front.jpg) and [night](final-night.jpg) show the existing truck.
- [Workshop details](details.jpg), [clay equipment sheet](equipment.jpg) and [interior](final-inside.jpg) show the gear train, service trolley, bench, tool rail, spare wheels, hoist and drawing board.
- [Day, sunset and night](lighting.jpg) use the camp weather controls. [Four detail levels](distance.jpg) use distance from the batch bounds and a telephoto lens to keep the scale comparable.
- [Course video](course.webm), [course start](gl-spawn.jpg) and [driving](gl-drive.jpg) show the actual course. [Touch viewport](touch-front.jpg) is a desktop browser emulation.

The concept has more blue roof face, softer pools of amber light, denser flowering ground cover and a larger vehicle relative to the opening. The game keeps the original truck, path, adjacent wall, equipment pad and mechanic. Its straight gable presents timber and slate edges from the north. The truck uses simpler panels than the new workshop. A separate vehicle art pass could add chamfered fenders, grille recesses and tread wear while retaining its rig and bounds. No new vehicle model or gameplay was added.

## Gameplay and clearance

The north-facing garage sits at (38, 13) with local yaw π. The stationary supply truck is vehicle 2 at (38, 4.06, 12). It is independent of the model selected in the Motor Pool panel. Cog's station is at (43, −7). Rusk keeps the existing tinker routine beside the truck at (36.06, 10.52). Paint, lessons and progression stay in the existing panel and career systems.

Nine legacy collider boxes remain. The side walls are at local ±6.83, rear wall at −4.87, inner posts at ±2.799 and 4.96, plus four rear crate proxies. The original clear width between post colliders is 5.216 m. The floor retains the terrain collision surface and the same path bed. The new footings leave a tested 4.8 m central visual corridor. The truck's measured bounds are x 35.670–39.521, y 4.064–7.055 and z 8.026–15.519. The triangle test checks x 35.6–40.4 from z 15.6 outward through the entrance, from 0.12 m above grade to 3.12 m. The tyre contact strip is excluded. Side props are visual and players can clip through them. The course boundary starts at x 47, beyond the roof.

[All 14 model measurements](Vehicles.md) use conservative static bounds. Maximum model dimensions across the selection are 11.00 m wide, 7.788 m high and 14.827 m long. For the nine course-enabled vehicles the corresponding maxima are 4.358, 3.037 and 10.145 m. These maxima come from different vehicles. The largest simulation dimensions across all specs are 3.70 × 7.70 × 8.40 m. The helicopter, boat, plane, airship and train remain display-only here.

Start and reset use (55, 4, 10). Stop restores the walker and previous perspective at (43, −7), yaw −π/2. There is no boarding at the display truck, garage turning maneuver or in-bay network deployment. Driving remains on x 47–82, z −34–31. Three collision circles of radius hx sit at the center and ±0.59 hz along the heading. Six obstacles use the existing 1.2 m radius. Turning still scales with steer, spec turn, clamped speed/4 and the existing speed falloff. The chase camera trails by the spec distance, up to 12.5 m for course vehicles, at cam[1] + 2.1 above the course. Off-axis camera occlusion around the full course has not been exhaustively tested.

## Engineering

MotorGarage.ts builds one indexed district mesh with the existing Ironwild material, ink and cloth motion. MotorTools.ts provides local-space truck relief, cog and workshop assemblies. The shared machine shop now exposes its bench. The garage-specific occlusion branch runs before rotation. Only the parked truck gets a local material clone with night-dependent bounce, disposed with the Motor Pool. No dynamic lights, global renderer overrides or extra generated textures were added. The existing lettering atlas still draws signs at startup. The hoist and gears are static.

[Performance data](Performance.md) includes repeated WebGPU, WebGL 2 and low-quality emulation runs. [Test results](tests.log) cover the garage, Motor Pool, walker and map. Both the current touch build and the desktop review returned Talk to Cog and Talk to Rusk at their respective positions. The capture exercises selection, course start, forward motion, reset and stop. Physical mobile hardware, live multiplayer, full race completion and a complete cosmetic unlock cycle remain unverified.

## Performance review

The repeat desktop WebGPU exterior measurements rose from 6.7–7.2 ms to 12.1–12.6 ms median frame interval. GPU time rose from 1.245 to 1.638 ms. Within one running scene, full-geometry medians ranged from 7.3 to 11.8 ms versus 8.2–8.3 ms with the garage hidden. Removing the garage saved about 46,000 triangles including its shadow. Removing only its shadow saved about 3,500. Removing the parked truck saved roughly 23,000–28,000 including changing scene content. Timing noise exceeds several of the isolated effects. These runs cannot attribute the full slowdown to one mesh.

WebGL 2 interior medians rose from 7.8 to 9.2–10.2 ms. Low-quality touch emulation added one exterior draw call, about 41,700 triangles and 0.197 ms median exterior GPU time. The existing texture atlas kept paired texture allocations essentially flat. Performance parity remains open. For the next optimization pass, prioritize the slate and secondary fittings at medium and low quality. The review harness logged existing Vite public-asset warnings and Three.js position-attribute warnings during some scene changes. No crash occurred. The source of the attribute warnings remains unconfirmed.

## Reproduction

Run these commands from the repository root with Chrome and the existing Playwright Core install. The comparison harness replaces only the Settlement module in memory using the archived layout, which keeps nearby building placements matched during concurrent work. Other dependencies remain live. Use --live to exercise the current settlement. The review camera changes are confined to the browser test.

~~~powershell
node tools/motor-review.mjs base --old --clay
node tools/motor-review.mjs old --old
node tools/motor-review.mjs final --clay
node tools/motor-review.mjs glold --old --webgl
node tools/motor-review.mjs gl --webgl
node tools/motor-review.mjs touchold --old --mobile
node tools/motor-review.mjs touch --mobile
node tools/motor-review.mjs live --live --mobile
node tools/motor-review.mjs control --old
node tools/motor-review.mjs measured --profile
node tools/motor-sheets.mjs final
node tools/motor-report.mjs
node node_modules/typescript/bin/tsc --noEmit
node node_modules/vitest/vitest.mjs run tests/motorGarage.test.ts tests/warcampMotor.test.ts tests/warcampWalker.test.ts tests/warcampMap.test.ts --maxWorkers=1
~~~

## Scoped rollback

In Settlement.ts replace the motorGarage(w,sign) call with [the saved original block](legacy.txt). Remove the MotorGarage import, restore stores in the CampDetails import and the local pine constant 0x326058 if absent. The [snapshot](Settlement.ts.txt) is for reference only. Replacing the entire file would discard concurrent settlement edits. In MotorPool.ts remove the bayLight field, its constructor setup and disposal, and the two imports for LOOK and TSL. Remove only the garage branch and garage union member in IronwildArchitecture.ts. Remove only bench from the machineShop return value if no other consumer needs it. Keep cabinets and the other Yard exports. Remove the batchDisplay import and call along with the garageRanges import and call. Retire MotorGarage.ts, MotorTools.ts, MotorDisplay.ts, MotorRanges.ts and motorGarage.test.ts after disconnecting the builder. No save migration is needed.
