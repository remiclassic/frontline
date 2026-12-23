# Engineers’ Yard • local review

## Before reconstruction

Settlement.shops builds a generic lodge with two paired stores and two roller tables. The workshop site at (14, −21) faces +Z. The center lane leads to Ash at (15.45, −22.65). The workshop ID, resident, interaction ranges and service routing belong to the existing camp. Preserve Ash’s dialogue, gear, construction, smith, tailor, salvage and river access, engineer and logistics lessons, the workshop level checks, paths, solid bounds and independent lighting anchors. No new progression. The original factory is archived in before/Settlement.ts.txt. Camera fixtures are in tools/yard.mjs.

## Review

[Gallery](index.html) · [Comparison](comparison.jpg) · [Concept](concept.jpg) · [Form studies](form.jpg) · [Exterior](exterior.jpg) · [Mechanisms](mechanics.jpg) · [Lighting](light.jpg) · [Distance](lod.jpg) · [Touch](touch.jpg) · [Services](services.jpg) · [Motion](transmission.mp4) · [Benchmarks](performance.md)

Local only. The workshop now has a broad slate roof with irregular lips, a five-sided ridge finial, exposed timber trusses, a crimson gable and the camp's embroidered insignia. The wall beside the castle hid the first easel. The revised board sits inside the left column line, where the cog drawing and spare wheel can be seen together. The opposite stack uses the camp's existing faction cargo pattern. The drawing table faces into the workshop, with an armillary, compass and rule. Half-height cabinets keep the center clear. The paired demonstration gears sit on bearings at the rear right. Local light on the two shafts corrected a black silhouette in the first moving prototype.

### Implementation

- Settlement calls EngineersYard for the existing workshop. The archived generic lodge remains recoverable. No dialogue, rewards, crafting, movement, network or castle rules changed for the Yard.
- The Yard composes Ironwild's sculpted stock, chipped stone, lipped shakes, painted material atlas, cloth, laurel and prop kits. IronwildMechanics exposes a reusable chamfered annulus, configurable toothed wheel, paired transmission, timber bench, drafting board, vise cabinets and overhead hoist. One indexed shell carries the static geometry. Two separate wheel meshes share the architecture material. The 16-tooth wheel and eight-tooth pinion rotate in opposite directions on a shared clock. Low quality and distant views suppress rotation.
- Shell counts from the geometry test are 412 / 1,204 / 14,216 / 27,176 triangles for skyline through close. The structural shadow pass uses 412. Both full rotors add 1,676 triangles and about 199 KiB. Together the three mesh buffers use about 3.46 MiB. The shell tiers are cumulative with the existing district hysteresis. The wheels choose their own range, drop fasteners, then teeth, then the complete moving parts. Only the shell is forced in the LOD sheet.
- The material response uses the shared illustrated trim atlas, baked vertex shading and indirect light. Three existing pendant anchors are retained. No new point light, physics simulation or texture download is required.

### Validation and limits

TypeScript passed. Ten suites passed with 105 tests covering the Yard, Warcamp seams, walker, visitors, world, conversations, co-op ledger and round trips, economy and frontier economy. The Yard test checks Ash, the unobstructed center aisle, both rear benches and storage rows, roof contact along both sides, four distance bands and the two shafts.

The gallery uses real game renders with fixed inspection cameras. The original settlement factory is pinned for both versions so simultaneous edits to nearby shops do not change the layout between shots. Some views use a near cut to see past neighboring walls or the player. The clay and silhouette passes isolate the main static geometry. Separate signs, live wheels, residents and pendant effects are outside the new static mesh. The character is the existing Ash, whose facing follows gameplay. The concept shows more open sky, more floral ground cover and a different castle setback. The current wall, street surface and neighboring roof remain in place. The demonstration train is decorative, with a simplified tooth profile and stationary hook. No interactive machine or rigid body simulation was added.

### Rollback

From the repository root run `git apply --check docs/warcamp/yard/rollback.patch`, then `git apply docs/warcamp/yard/rollback.patch` to return the site to the old factory. The check was run without applying the patch. Keep shared modules in place because other local buildings now import the mechanical helpers. If nearby edits change the patch context, use the workshop block in before/Settlement.ts.txt as reference and retain the neighboring factories.


### Interaction and benchmark notes

[Current service routes](routes.jpg) shows the magnet-fishing record, Blacksmith, Tailor and construction screens reached from Ash's menu in the integrated workspace. The two benchmark modes opened the gear workshop. The engineer and logistics lessons and technology lab were checked for menu availability. No lesson, craft, purchase, upgrade, gated travel or live multiplayer session was completed during this review. The browser used temporary local profiles.

Median GPU time for the fixed interior camera on WebGPU changed from 1.18 to 1.70 ms. The low WebGL 2 front view went from 90 to 93 calls and 273,416 to 292,560 triangles. Concurrent rendering and asset changes elsewhere in the workspace make boot, resident counts, scene memory and frame-time deltas noisy. The lower frame intervals are not evidence of an overall speedup. The low graphics preset simplifies the wheels and suppresses motion. It can still show full shell detail at short range.

### Reproduction

From the project root with Chrome, Playwright Core, Node and FFmpeg installed, use a local tmp directory. The capture tool defaults to the pinned settlement for art review. The current flag uses the complete working tree. Store the console output as UTF-8.

```powershell
node tools/yard.mjs yardOldGPU --mass > tmp/yardOldGPU.log
node tools/yard.mjs yardFinalGPU --mass --video > tmp/yardFinalGPU.log
node tools/yard.mjs yardOldMatchGL --bench --mobile --webgl > tmp/yardOldMatchGL.log
node tools/yard.mjs yardFinalGL --bench --mobile --webgl > tmp/yardFinalGL.log
node tools/yard.mjs yardCurrent --visit --services --current
ffmpeg -f concat -safe 0 -i tmp/yardFrames.txt -vf fps=24 -pix_fmt yuv420p -c:v libx264 -crf 18 -movflags +faststart docs/warcamp/yard/transmission.mp4
node tools/yard-stats.mjs
node tools/yard-sheets.mjs
```

