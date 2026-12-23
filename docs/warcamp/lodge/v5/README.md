# Huntsmaster’s Lodge V5

[Open the gallery](index.html) · [Benchmark tables](timings.md) · [Raw timing samples by run](validation/measurements.json) · [Restore V4](rollback.patch)

Local review only. There is no production or save migration.

## Matching the supplied concept

The ridge of the structural roof is 6.895 local units above the floor, down from 7.49. The last roof stations are 10.052 units apart, up from 9.82. The visual change comes mostly from reducing pitch and extending the shallow shoulder. Posts, deck and collision proxies stay in place. Both slopes, the front and rear gables and the carved fascia follow the same sampled curve. The first silhouette had a forked eave tip. Reducing the rate of curvature at the last station brought the layers closer together. A seam remains visible where the slate projects beyond the timber.

The split shingles now have raised crowns, chipped lips, thicker profiles, varied green pigment and fewer longitudinal repeats. The entrance arches are heavier. Each post tapers into a single chamfered granite foot, and three staggered rows of low polygonal flags lead to the carpet. The ground changes are local to the door. Existing vegetation, log stacks and noticeboard remain in place.

The antlers follow tapered spline branches. The raised toes and heel are built from rounded relief sections. A first render looked gray in shadow, so the final crest has local warm bounce. It can still read honey-colored under the night lanterns. The lettering atlas has a Lodge-only timber field over the carved lintel. The rectangular gold border and extra box frame are gone. The existing name and interaction IDs are unchanged.

Each exhibit has a narrower crown and a quieter light pool. The desk, rear banner, bow rack and Warden area remain in their existing positions. The normal starting view has three empty mounts. The specimen sheet uses temporary win IDs in a disposable browser session only. It does not change player data.

## How to read the images

[Daylight](comparison.jpg), [street](street.jpg), [interior](interior.jpg) and [lighting](light.jpg) use V4 source snapshots and V5 in the same Warcamp. Each pair uses the same pose, lens, clipping plane, medium quality, default exposure, sky, time and neighboring visibility. The time presets are 14, 18.5 and 22 hours in clear weather. The street view retains neighboring obstructions. The approach view uses a near cut to see past the adjacent shop. Residents and particles can move between browser sessions.

[Silhouette and clay](form.jpg) show the static architecture from a fixed 46-degree camera without separate lettering or actors. [Flat and textured views](isolated.jpg) separate baked vertex color from the game material. The textured isolation uses the live game renderer, masks other meshes at draw time and retains the local sign lettering. The concept comparison uses this isolation to show shape. It is not a gameplay screenshot. The original illustration has a wider wilderness clearing, larger character and stronger atmospheric separation. V5 retains a narrower site, faceted geometry and less fine painted edge wear. The antlers still have visible planes at close range.

## Technical review

|Version|Skyline|Far and shadow cap|Medium|Close|Static mesh bytes|
|---|---:|---:|---:|---:|---:|
|V3|456|3,216|11,360|23,140|3,030,768|
|V4|456|3,216|11,648|24,388|3,207,568|
|V5|480|3,478|11,190|24,246|3,194,912|

The close range saves 142 triangles and 12,656 bytes against V4. The far cap increases by 262 triangles because the crest stays recognizable down the lane. The static mesh remains one opaque, indexed, frustum-culled batch. No new material group, shader variant, dynamic light, postprocess, texture sampler or per-frame prop update was introduced. The sign still uses the shared canvas atlas. Foliage stays opaque. The original shadow callback uses the far prefix of the same index buffer. No distance or global quality reduction was made.

The crossover harness builds V3 and V4 with isolated collectors from the archives. Within one session it first measures V3 and V4, then V5. It changes only the live static geometry and its shadow callbacks, leaving the current shared scene, sign atlas, material, lighting, actors and camera in place. The order per view is 3, 4, 5, 5, 4, 3, 4, 3, 5. Each swap allows at least 30 warmup frames and drops the first 20 of at least 130 recorded samples. The tables use the median of the three run statistics for each percentile. CPU is renderer submission time. GPU timestamps are asynchronous and can repeat. These are whole-scene timings. They do not isolate startup, scene construction or changes to the separate sign batch. Close views exercise the full LOD. The gallery and tests also force each range.

The previous independent entrance result was 8.5 ms for V3 and 9.7 ms for V4. Only within-session comparisons on the same backend are meaningful. Browser scheduling, actor motion and other host activity can affect the tails. The GPU coverage diagnostic counts front-facing projected triangles at 320 × 180 before occlusion. It includes the whole Lodge including ground cover, not neighboring foliage, and is a proxy for possible overdraw. No hardware per-fragment or shader instruction counters were available.


### What the timing runs show

The V3 to V4 entrance slowdown did not reproduce at the earlier magnitude. WebGPU medium at 1152 × 648 measured 5.1, 5.2 and 4.9 ms for V3, V4 and V5. In that order, the three V5 run medians over time were 5.3, 4.9 and 4.7 ms. The variation between repeats exceeds the V4 to V5 gap. All three versions returned a 1.25 ms median GPU timer. V5's entrance CPU median fell from 3.3 to 3.1 ms. Its interior median rose from 5.1 to 5.3 ms and its night median fell from 5.1 to 4.8 ms. V5 should not be described as consistently faster.

WebGL 2 touch emulation on the same PC at low quality and 844 × 390 measured 4.2, 4.1 and 4.2 ms at the entrance. V5 p95 and p99 there were 4.7 and 4.9 ms. Its interior and night medians were both 4.2 ms. This does not establish phone performance.

The active scene held three lights throughout. Renderer frame calls stayed at four on WebGPU and three on WebGL 2. WebGPU had 67–69 visible materials and 412–470 potential shadow casters across the views. WebGL 2 had 59–60 and 306–391. Program caches changed as views changed. The Lodge retained the same material and no extra pass. Whole-scene entrance median draws on WebGPU were 415, 417 and 418 respectively. These totals include residents and other buildings.

In the [WebGPU capture](validation/gpu5.log) V4 covered 22,605 sample pixels with 121,645 triangle hits. V5 covered 22,636 with 119,986 hits, a change from 5.38 to 5.30 projected layers per covered pixel. [WebGL 2](validation/gl5.log) changed from 5.39 to 5.32. The figures give no indication of a major new overdraw cost. The existing data cannot identify one cause of the earlier 14.1% result. A single-session mesh swap largely removes the difference while individual samples still vary. The measurements do not support a persistent mesh-driven slowdown.

## Reproduction

Use the repository root with Chrome and Playwright Core. The baseline capture substitutes the archived V4 files including Settlement so the signs are correct. The timing harness also needs V3 from the previous review archive. Run timing jobs sequentially without test workers.

```powershell
node tools/lodge-v5.mjs baseline4 --base --mass --art
node tools/lodge-v5.mjs woodland --mass --art
node tools/lodge-v5.mjs gpu5 --bench --swap --coverage
node tools/lodge-v5.mjs gl5 --bench --swap --coverage --webgl --mobile
node tools/lodge-v5.mjs warden5 --visit --warden
node tools/lodge-v5.mjs board5 --visit
node tools/lodge-v5-sheets.mjs
```

## Rollback to V4

The [before directory](before/) contains the five source snapshots, including the shared sign module. The inverse patch affects only V5 changes. Check first from the repository root. If a later change conflicts, merge against the snapshots to preserve unrelated work.

```powershell
git apply --check docs/warcamp/lodge/v5/rollback.patch
if ($LASTEXITCODE -eq 0) { git apply docs/warcamp/lodge/v5/rollback.patch }
```


## Validation

TypeScript passed with no emit. [Original checks](validation/v5-tests.log) passed 97/97. [Extended checks](validation/v5-extra.log) passed 58/59. That is 155/156 targeted checks, not the full repository. [Commands](validation/v5-tests.ps1) and [exit codes](validation/v5-tests.status) are included. The Lodge test covers both walking lanes, host and board proximity, roof joins, detail budgets, empty displays, existing hunt IDs and duplicate wins. Existing campaign, save, co-op and traversal checks found no new failures.

The sole remaining failure is warcampAvenue.test.ts at line 28. [V5 diagnostic](validation/sight5.log) and [archived V2 diagnostic](../v3/validation/v3avenue.log) both hit Ironwild Tailor at (-13.27782, 6.98490, 20.75477) along the upper sign sightline. No Tailor or test change was made.

The [Warden route](warden5-visit.jpg) and [board route](board5-visit.jpg) both opened hunting contracts through normal controls from scripted walker positions. No hunt was accepted. [Contract list](board5-hunts.jpg). Vite reported existing public portrait import warnings. The isolated clay pass also imports a second Three renderer for review only.

Physical mobile and live multiplayer behavior and performance remain unverified. Release requires artistic and technical approval.

