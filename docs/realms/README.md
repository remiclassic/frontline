# Woodland Realms environment review

[Compare the in-game captures](index.html) · [First-person camp view](after/camp-view.jpg) · [Looking across the valley](after/aerial.jpg) · [After dark](after/night.jpg)

The gallery uses the running Three.js game. The **First patrol** and **Camp in first person** views include the player HUD. The second was taken by placing the player on the camp path facing the command tent. The other shots use a free camera in the same world. There are no painted backdrops or concept-art layers in the renderer.

## Explore

Visit the [live gallery](https://remiclassic.github.io/frontline/docs/realms/) or [landscape studio](https://remiclassic.github.io/frontline/review.html?scene=camp). To explore locally, start Vite with `npm run dev` and use the address it prints.

- [Play](../../play.html). In Green Valley, deploy at the western headquarters and turn back towards the tower. Both the medical and command tents are open. Follow the road to the village or the crossing. Try Oakheart, Frostwatch and Sunstone in Siege for the gatehouses, ladders, guardrooms and great halls.
- [Landscape studio](../../review.html?scene=camp). Drag to turn, fly with WASD, descend or climb with Q/E, hold Shift to move faster and press H to hide the controls. **Bookmark view** puts the current pose, lens and adjusted settings into the URL. Copy the URL or save it as a browser bookmark. **Save PNG** exports the rendered view without the panel. Append `&webgl` to force WebGL 2.
- [Headwaters](../../review.html?scene=waterfall) · [Market approach](../../review.html?scene=village) · [Watermill](../../review.html?scene=watermill) · [Oakheart](../../review.html?scene=oakheart) · [Frostwatch](../../review.html?scene=frostwatch) · [Sunstone](../../review.html?scene=sunstone) · [Night camp](../../review.html?scene=camp&time=night)
- The in-game editor remains the place to sculpt elevations, paint ground and groves, edit roads and the river, position objectives and assets, change forest cover, tree families, precipitation and light. Save a map there to select it from the studio. The studio adjusts preview values only. Its statistics include draw calls, triangles, frame time, texture and geometry counts, and JavaScript heap where Chrome reports it.
- The day and night cycle starts enabled. One full day takes 36 minutes of ordinary play. Disable it in graphics settings to hold the clock. Weather has a separate setting. Training, scripted scenarios, benchmarks and the studio keep their own lighting schedule. On snowy maps the water surface looks icy but still follows the existing swimming and vehicle rules.

## What changed

| Area | How it works |
| --- | --- |
| Terrain and roads | Seeded drainage, terraced foothills, cut river valleys, road grading, bank colours and transitions between cart tracks, dirt, stone and paved sites. The original placement data still controls vehicle routes and objective approaches. |
| Horizon | Twelve cullable sectors of mountain faces, forested ridges, cliff settlements, towers and headlands, with low fog, snow lines and moving 3D clouds. |
| Woodland | Sculpted conifers and broadleaf crowns, clustered species, seasonal colours, snags and forest-floor plants. Trees use three distances. Dense understory streams in 24 m cells. Buildings share batched geometry with three draw ranges. |
| Water | Local depth, current and turbulence are baked at map build. The shader uses them for foam, ripples, highlights and reflected sky. Headwater spray, mills, docks, quay bracing, fishing boats and offshore traffic add movement and landmarks. |
| Settlements | Shopfronts, chimneys, gardens, wells, markets, damaged plaster, barns, mills, stations with working clocks, and region-specific towers. Damaged walls shed their stone facing and the centre of a destroyed bridge loses its timberwork. |
| Camps | Faction emblems, draped tents, noticeboards, a lit workshop, raised watchtowers, stockades, boardwalks, medical stores and seven ambient characters per headquarters. Camp hands and animals animate independently of combat AI. |
| Atmosphere | Interpolated sun and moon keys, directional haze, a shared contact-shade and lamplight map, lantern sway, warm windows, fire, cloud shadows, rain bands and flashes, snow and dust. Reduced motion disables the storm flash. |
| Quality | Low omits fine ground plants, shadows and post-processing. Medium adds shadows, grade, animated water, clouds and vegetation. High adds bloom and longer detail ranges. Ultra adds ambient occlusion and 4096-pixel shadows. Individual effect and resolution settings still apply. |

## Measured performance

Headless Chrome on the local NVIDIA GeForce RTX 4070 Laptop GPU. Medium at 1280 × 720, device pixel ratio 1, dynamic resolution off, seed 93. The baseline was built from `f043bed` before environment changes. The paired runs used bundled review builds, a visible page and a live advancing match clock. Fixed-step gallery captures are separate from frame timing.

| Live match and camera | Renderer | Prior FPS | Updated FPS | Updated 95th percentile frame interval | Mean draws | Mean triangles |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Green Valley, spawn, 12 v 12 | WebGPU | 239.8 | 186.6 | 8.4 ms | 406 | 848,284 |
| Green Valley, aerial, 12 v 12 | WebGPU | 239.8 | 239.8 | 4.3 ms | 243 | 637,833 |
| Oakheart, gate, 12 v 12 | WebGPU | 239.8 | 239.8 | 4.3 ms | 233 | 721,793 |
| Green Valley, spawn, 12 v 12 | WebGL 2 | 239.8 | 215.5 | 8.4 ms | 273 | 849,313 |
| Oakheart, gate, 12 v 12 | WebGL 2 | 239.8 | 239.8 | 4.3 ms | 197 | 721,951 |
| Green Valley, spawn, 50 v 50 | WebGPU | — | 198.4 | 8.4 ms | 575 | 886,346 |
| Oakheart, gate, 50 v 50 | WebGPU | — | 239.8 | 4.3 ms | 280 | 734,512 |

The paired samples run for 3.6 seconds after 1.4 seconds of warm-up. The 50 v 50 samples run for 12 seconds after 4 seconds of warm-up. These are short runs near match start with a stationary player. Browser frame callbacks plateau near 240 Hz. Timing varies with load and shader warm-up. Results do not establish sustained performance in a full battle, on integrated graphics or at higher resolutions. The extra detail increased triangle counts and cost about 53 FPS at the WebGPU spawn in this comparison. JavaScript heap samples vary with garbage collection and exclude GPU allocations.

[Original WebGPU](before/report.json) · [Updated WebGPU](after/report.json) · [Original WebGL 2](beforegl/report.json) · [Updated WebGL 2](gl/report.json) · [50 v 50](large/report.json)

## Verification and reproduction

`npm run build` checks TypeScript and creates the production client. The studio and comparison gallery ship as separate pages alongside the game. The commands below use the project's optional Playwright Core installation and local Chrome. On a fresh checkout, install Playwright Core as a development tool before using the capture scripts.

```sh
npm test -- --maxWorkers=4
npm run build
node tools/realms-check.mjs --gallery --production
node tools/realms-check.mjs --webgl --production
node tools/realms.mjs latest --bundle --measure
node tools/realms.mjs latest-gl play,keep,camp --bundle --measure --webgl
node tools/realms.mjs latest-large play,keep --bundle --measure --stress
```

Each named capture set writes to a separate folder here. The original measurements and images are retained for comparison. `--original` requires the local pre-change review build in `node_modules/.realms-original`. The camera coordinates are in [the capture script](../../tools/realms.mjs). URLs use `view=x,heightAboveTerrain,z,yaw,pitch` with angles in radians. Moving actors, water, flags and cloud phases can differ across runs.

[WebGPU browser checks](checks-gpu.json) · [WebGL 2 browser checks](checks-gl.json) · [Studio](studio-gpu.jpg) · [Live match](playing-gpu.jpg)

## Boundaries

The playable map extents and offline game model are unchanged. Distant settlements, waterfalls, offshore craft, upper roof spires, the windmill shell and parts of the outer stockade are scenic. The static terrain and main structures load at map build. Fine vegetation streams around the camera. Background camp routines are scripted and have no combat, economy or navigation state. AI reserves tent footprints even where players can enter. Some vegetation can intersect props and individual tree detail changes can still be visible. Water reflections, atmospheric light shafts and contact shadows use approximations. The supplied artwork is an art-direction target. The screenshots show the actual level of detail achieved.
