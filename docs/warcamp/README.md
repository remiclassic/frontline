# Golden Crown Warcamp

[Compare the playable builds and meet the residents](index.html) · [Current view](final/plaza.jpg) · [HUD hidden](final/hero.jpg)

## A first walk

Open [the game](../../play.html) through the Vite server. Press Enter to skip the opening camera move. Look for the fox wearing a plumed cap on the right side of the avenue. Click Lieutenant Reed, tap him on a touchscreen or face him at close range and press E or gamepad Y. Choose **Take a dispatch**. Follow the marker to Fern, take her delivery to Cog and report back to Reed. The Hall of Champions records the Crown Courier badge. This optional errand has its own local storage key.

Press **T** or use **Quick access → Camp residents** to track any of the 30 residents, including people on patrol. **H** waves. Nearby residents who are standing with free hands can wave back. Each character has an authored greeting, a question, directions and a link to a relevant camp activity. Try a game of dice with Pip in the Copper Acorn. The dialogue is text based.

Press **M** to track a station or travel directly. **Q** opens shortcuts and Photo mode. **F2** hides or restores the HUD. **V** changes perspective and **P** opens the war table. The uppermost towers, distant forts and falls are scenic. The lower court, red stair, war table, market, stations and practice areas are accessible.

## What changed in the captures

- [Early courtyard](core/plaza.jpg) and [first playable version](base/plaza.jpg) show the original level approach with the smaller keep.
- [Pass one](pass1/plaza.jpg) and [pass two](pass2/plaza.jpg) show the development of the raised citadel, skyline, avenue and foreground.
- [Pass three](pass3/plaza.jpg) introduced interactive residents. Compare [Fern in that pass](pass3/market-npc.jpg) with [her final portrait](final/market-npc.jpg) to see the change in face lighting and costume detail.
- [The current build](final/plaza.jpg) includes the live directory, hand props, more varied gestures and custom costumes. [The approach at night](final/night.jpg) uses the same scene and clock as the daytime view.

## Checks

The final production build and full test run passed all 702 tests in 79 files. A prior run failed the battlefield bandage transfer assertion once. The isolated repeat and full rerun passed without a change to battlefield logic.

The browser runs use Chrome in fresh, isolated contexts with local Vite servers. The tests place the camera or walker at selected locations to repeat a view. The screenshots are produced by the game renderer. All user data exercised by the tests is confined to the temporary contexts.

- [Resident interactions](people/report.json) covers approaching all 30 residents, asking questions, entering each linked activity and returning to the speaker. The controller path uses simulated standard gamepad input.
- [Courier and patrol checks](final/report.json) cover clicking characters in the 3D scene, interrupting a moving herbalist, resuming the patrol, delivering the dispatch and confirming completion after reload.
- [WebGL 2 playthrough](play-gl/report.json) covers movement, first person, travel, the war table, practice, the garage, changing and saving a kit, the campaign screen, siege deployment, Quick Play and return to camp.
- The unit tests sample each resident route at intervals of at most 15 cm. Residents use lightweight animation and stay passable. A crowd can overlap briefly when paths cross.

## Rendering

| Renderer | Preset | FPS | p95 ms | CPU ms | GPU ms | NPC ms | Draws | Triangles | Heap MiB | Boot ms |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| WebGPU | high | 150 | 8.5 | 6.204 | 1.501 | 0.107 | 456 | 889788 | 114 | 3566 |
| WebGPU | medium | 177 | 8.4 | 5.302 | 1.58 | 0.103 | 428 | 771329 | 105 | 2186 |
| WebGPU | low | 238 | 4.3 | 3.764 | 1.292 | 0.063 | 315 | 475141 | 104 | 2062 |
| WebGPU | mobile | 160 | 8.4 | 5.873 | 0.926 | 0.107 | 433 | 695811 | 129 | 2102 |
| WebGL 2 | high | 153 | 8.4 | 6.19 | 3.319 | 0.114 | 452 | 884430 | 227 | 4453 |
| WebGL 2 | medium | 158 | 8.4 | 5.946 | 2.249 | 0.114 | 428 | 771329 | 206 | 2941 |
| WebGL 2 | low | 226 | 8.3 | 4.064 | 1.54 | 0.073 | 315 | 475141 | 197 | 2041 |
| WebGL 2 | mobile | 162 | 8.4 | 5.777 | 2.112 | 0.113 | 433 | 695811 | 202 | 1770 |

These short, stationary samples on an RTX 4070 Laptop GPU are specific to this PC. Each row uses 55 warm-up frames and 150 measured intervals at the same view and time of day with dynamic resolution disabled. Mobile emulates touch in Chrome at 844 × 390 CSS pixels with device scale 2 and Medium quality. It does not measure a phone GPU. Hardware controller and mobile device testing remain open.

The [WebGPU](matrix/report.json) and [WebGL 2](matrix-gl/report.json) reports include pacing distributions, CPU animation and NPC update time, GPU sample counts where supported, heap size and renderer resources. CPU and GPU work can overlap. The separate functional runs above exercise changing scenes and may overlap other tests. Use the dedicated matrix runs for performance comparisons.

## Reproduce locally

With Chrome and Playwright Core available, run these commands at the project root. The browser script accepts an output directory name under `docs/warcamp`.

```sh
npm run build
npm test -- --maxWorkers=4
node tools/warcamp.mjs final --production --art
node tools/warcamp.mjs people --production --people
node tools/warcamp.mjs play-gl --production --webgl
node tools/warcamp.mjs matrix --production --matrix
node tools/warcamp.mjs matrix-gl --production --matrix --webgl
```
