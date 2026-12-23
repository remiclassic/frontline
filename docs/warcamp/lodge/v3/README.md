# Huntsmaster’s Lodge V3

[Open the gallery](index.html) and select a frame to inspect it at capture resolution. Local review only. Production remains unchanged.

## Art review

The silhouette pair shows the new swept eaves, wider feet and higher ridge. The clay pair isolates the static Lodge batch. The roof uses overlapping cedar cuts with shaded roots, lifted tips and a thicker fascia. The crest sits forward so the beams no longer swallow the antlers. The first material trial gave the roof a red cast and was discarded. The final version uses the shared Ironwild palette. Warm pools under the rafters and cool stone shadows use vertex color. No extra dynamic lights were added.

The street view shows the actual space between shops. The concept has a much wider clearing and a mountain backdrop. The Warcamp lane, neighbouring buildings and existing character scale limit that composition. Close views still show facets on bone, foliage and specimen edges. The ridge touches the top of the V3 clay frame. Architectural cameras use near clipping to look past neighbouring scenery. The lane view has no such cut. The trophy sheet uses temporary win data in a disposable session. Normal unearned stands are empty. No account was granted hunts.

## Geometry

|Static Lodge|V2|V3|
|---|---:|---:|
|Skyline|420|456|
|Far|2668|3216|
|Medium|10756|11360|
|Close|23900|23140|
|Attribute and index bytes|3090240|3030768|

The simple plinths stay visible at skyline distance to support separately rendered exhibits and labels. The middle bands cost more. Close geometry falls by 760 triangles. Movable exhibits, characters and lettering are separate.

## Performance

Chrome on the same Windows host. WebGPU medium at 1152 × 648 and WebGL 2 low at 844 × 390 under desktop touch emulation. Each fixed view uses two runs, discarding the first 20 samples per run. The table averages the two medians per view, in milliseconds. CPU measures renderer submission, GPU is the renderer timing sample, and interval includes scheduling. Calls and triangles cover the whole visible frame. [Raw runs](validation/performance.json) include p50/p90/p95/p99, scene memory, heap, boot time and draw ranges. The first capture sequence differed in length and showed slower V3 frame intervals. The repeat uses identical three-view sequences, with version order reversed on WebGL. Neither run isolates Lodge cost from changes in the rest of camp or host load.

|Repeat|View|Interval|CPU|GPU|Calls|Triangles|
|---|---|---:|---:|---:|---:|---:|
|WebGPU V2|front|6.25|3.75|1.25|413.00|1114438.50|
|WebGPU V2|inside|6.55|4.00|1.41|427.50|1134976.00|
|WebGPU V2|night|5.80|3.65|1.11|406.00|1117884.50|
|WebGPU V3|front|7.10|4.15|1.90|413.00|1114310.50|
|WebGPU V3|inside|7.35|4.35|1.44|426.50|1133268.50|
|WebGPU V3|night|5.95|3.70|1.11|422.00|1118856.50|
|WebGL 2 V2|front|4.50|2.50|0.51|141.50|397514.00|
|WebGL 2 V2|inside|5.15|2.85|0.68|151.50|362712.00|
|WebGL 2 V2|night|4.60|2.65|0.53|141.00|386540.00|
|WebGL 2 V3|front|5.65|3.05|0.64|141.50|396750.00|
|WebGL 2 V3|inside|5.45|2.95|0.71|151.50|361952.00|
|WebGL 2 V3|night|4.60|2.60|0.58|140.50|385774.00|

The matched front view took 0.85 ms longer on WebGPU and 1.15 ms longer on emulated WebGL 2. Interior intervals also rose. Night was closer. Treat these as observed regressions pending profiling. Physical mobile and live multiplayer behavior and performance remain unverified.

## Validation

- TypeScript passed with no emit. The [original regression group](validation/v3-final.log) passed 97 of 97. It covers paths, building seams, movement, Warden proximity, trophy gating and duplicate wins, hunting, saves and economy.
- [Additional checks](validation/v3-extra.log) passed 58 of 59 including conversation, neighbouring buildings and local co-op persistence tests. One sightline assertion remains red in warcampAvenue.test.ts at line 28. [Unchanged V2 with ray diagnostics](validation/v3avenue.log) hits Ironwild Tailor at world coordinates (-13.278, 6.985, 20.755) when aiming at the upper merchant sign. This is outside the Lodge area. The Tailor and its test are unchanged. These 156 checks are a targeted set, not the full repository.
- [V2 world failures](validation/v3original.err) reproduced Burr and Armory centre aisle clearance. The probes stood under the 0.42 m raised deck and treated it as an obstacle higher than the 0.40 m step limit. The corrected vendor probe uses the supporting floor. The walking probe follows consecutive treads, preserving the step limit and 0.39 m radius. [V2 after test correction](validation/v3floors.log) passed all eight. Collision geometry is unchanged.
- Local Chrome sessions opened the Lodge and hunting contracts from the board and Warden positions. No contracts were accepted. The capture harness positions the walker directly. Route coverage comes from tests. Vite emitted existing public portrait import warnings. The isolated clay pass also loads a separate Three renderer.

## Reproduction and rollback

Run from the project root using Chrome and Playwright Core. Use a fresh label for each new capture. Labels starting with baseline substitute the four archived V2 modules through Vite.

```powershell
node tools/lodge-v3.mjs baselineV2 --base --mass
node tools/lodge-v3.mjs crafted --mass
node tools/lodge-v3.mjs craftedTouch --webgl --mobile
node tools/lodge-v3.mjs display --art --display
node tools/lodge-v3.mjs visit3 --visit
node tools/lodge-v3.mjs warden --visit --warden
node tools/lodge-v3-sheets.mjs
```

For timing only, use --bench on each version and add --webgl --mobile for touch emulation. Run sequentially. The original view and reference are in the parent directory.

To restore V2 locally, check the patch first. Apply only if the check succeeds. The patch restores the three Lodge source modules and removes LodgeCuts.ts. It preserves unrelated edits and the separate floor-test correction. No production rollback is needed.

```powershell
git apply --check docs/warcamp/lodge/v3/rollback.patch
if ($LASTEXITCODE -eq 0) { git apply docs/warcamp/lodge/v3/rollback.patch }
```

