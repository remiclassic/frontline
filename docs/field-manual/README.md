# Ink & Iron · Second pass

[Compare the first pass, reference and revision](gallery.html) · [New artwork](second-print.jpg) · [Desktop](Desktop) · [Touch](Touch) · [Checklist](checklist.csv)

The gallery defaults to the previous game build, supplied reference and latest in-game image. Select Original for the supplied pre-redesign screenshot. The first-pass copies are archived in FirstPass. The comparisons use the original extracted references on this computer.

All 63 desktop pairs were compared in contact sheets. Changes focus on the biggest gaps, with refreshed runtime captures for all 63 routes at both resolutions. The live Warcamp camera now remains behind seven model previews. Rotation controls, captions and character switching are visible outside the paper panel. The 3D objects retain their own lighting and get a contact shadow. Registration keeps the studio backdrop. The equivalent UI remains functional with different amounts of text, so dense lists, model poses, time of day and campaign content can differ from the illustrations.

The built-in image generator created [nine engraved vignettes](etch.png) and [four landscape headers](bands.png). [Exact prompts](second-print.json) and [export script](second-print.cjs) are included. Nine playlist icons and 17 host portraits were isolated from supplied artwork on sheets 23 and 57 via badges.cjs. The new exports are in public/print. The manifest covers 79 assets including the previous pass. Rebuild the previous exports first, then run second-print.cjs and badges.cjs from the project root with Sharp available before rebuilding the checklist. Use pass2gpu as the capture label.

Production build and TypeScript passed. Seven targeted suites passed all 37 tests. turn-check.py verified left, right, spin, stop and drag at 1440 × 900 and 844 × 390 in Chrome. Touch buttons used emulated taps and drag used a mouse. Gallery controls, image sizes and asset byte counts were checked. The full suite and hardware performance benchmarks were not repeated for this pass. Some artwork is desktop-only to keep controls accessible on small screens. The earlier performance results below predate these changes.
# Ink & Iron · Local review

[Comparison gallery](gallery.html) · [63-screen checklist](checklist.csv) · [Desktop](Desktop) · [Landscape touch](Touch) · [Additional sizes](sizes) · [Art sheet](prints.jpg) · [Manifest](assets.json) · [Generation prompts](prompts.json)

## First pass scope

The shared game layer in [field-manual.css](../../public/field-manual.css) loads from play.html. It targets the live DOM, Warcamp stations, combat overlays, settings, dialogs and related states. Game data still supplies names, inventory, unlocks, costs, prompts and bindings. Existing models, map canvases and gameplay handlers remain in place. No deployment.

63 reference routes received a visual pass. All 63 desktop and 63 emulated touch views were captured and checked on contact sheets, with individual follow-up on selected images. Zero routes blocked at capture. This is visual coverage of the illustrated states, not sign-off on every interaction or match to every detail. The full-size pairs were inventoried programmatically and reviewed in reduced comparisons, with selected full-size inspections. The original and direction columns require the supplied archive extracted at tmp/iron-master in this checkout. Runtime images are independent JPEGs.

## Design and assets

Use navy #10243D for text, #F5E5C5 for paper, #B72E19 for action surfaces and brighter vermilion for decoration. Use condensed IronPoster titles, Field for small labels and the existing body family for longer text. Keep new interactive controls semantic. Use the page-specific --ii-plate illustration with live titles, the shared --ii-stock paper for reading surfaces and --ii-edge for clipped corners. Use existing selected, disabled, keyboard focus and reduced motion states. The field layer takes precedence over legacy themes where they conflict. Future theme edits need to check those selectors.

The built-in image generator produced [camp](camp.png), [company](company.png) and [panels](panels.png). Twelve power illustrations, eleven workshop icons, the Thornback and the foothills use isolated source art from the supplied concepts. No full mockup is a runtime screen. There are 38 WebPs totaling 1,096,604 bytes and two original SVGs in public/print. Existing game symbols and animated ability renderers cover unmatched items. The generated headers are shared across families. Some reference-specific vignettes, ornate dividers and large illustrated layouts are simplified. Existing interactive model stages and dense tables retain their game layouts.

## HUD

[SceneContrast](../../src/ui/SceneContrast.ts) requests a 48 × 30 copy of the presented scene at most once per 140 ms. It samples local linear luminance before the DOM overlays, groups layout reads, waits three readings before reversing foreground and backing, and increases opacity on high-range scenes. Failed or slow copies drop to fixed plates. Accessibility includes Fixed high-contrast HUD. The contrast target is tested analytically for the plate colours. This does not certify every pixel, warning, icon or browser. An isolated real canvas test checked a bright area beside a dark area, a flash, sustained changes and disabling adaptation.

| View | Previous area | Revised area | Reduction |
|---|---:|---:|---:|
|1280 × 720|235254|165210|29.8%|
|1440 × 900|226174|161909|28.4%|
|1920 × 1080|235254|169095|28.1%|
|2560 × 1080|235254|169095|28.1%|
|740 × 360 touch|33541|32614|2.8%|

These are approximate union areas in CSS pixels of the ticket row, timer, compass, minimap, squad, vitals, weapon, drill and ability rectangles in training. The comparison disables the new sheet and removes the brief class on the same live scene. It excludes the reticle, world markers and extra virtual buttons. Touch retains its compact control layout and falls short of the desktop reduction target.

## Reproduction

Run from the project root. The Python tools use Playwright with installed Chrome and Pillow. Serve the game production build on loopback port 5196. Run `python docs/field-manual/capture.py finalgpu all 1440x900,844x390` with isolated browser saves. The fixture opens debug routes, activates panels and stages selected match states directly. It does not simulate an entire campaign. Use `measure.py` with the same parameters and label sizes to request WebGL 2. The gallery generators are checklist.py and gallery.py. The contrast and controller probes use the local Vite dev server on 5192. The optional art export script uses Sharp and the extracted concepts.

The build and TypeScript checks passed. The targeted run passed 48 tests in 11 files. Seven simulated standard gamepad buttons registered and released. Keyboard Tab, mouse and emulated touch were exercised in the capture flow. The clipped-label detector identified the intentionally collapsed Warcamp identity labels and locker close text in landscape. The avatar and close symbol remain visible.

Remaining release QA includes physical phones and controllers, full input remapping and accessibility sweeps, localization and maximum text scale, persistence across account changes, multiplayer sessions, all locked and conditional variants, exhaustive scene lighting including snow, smoke and interiors, and a controlled busy-match performance run. No claim of full functional parity or hardware certification is made.

## Performance and motion

[Training comparison](training.mp4) shows the previous build on the left and the first adaptive pass on the right, using 18 captured frames per side at six frames per second. The two training runs are independent and retimed. The final revision samples the actual panel positions after touch layout and scaling. [Raw measurements](performance.jsonl) contain three passes in order. To repeat, serve the earlier build at 5219 and the current build at 5196 and run performance.py from the root.

180 animation frames per run at 1440 × 900, Chrome low quality. Boot is seconds until the classic menu appeared. Frame intervals and synchronous UI.frame durations are milliseconds. Heap is approximate decimal MB. Transfer covers /print/ requests at the training checkpoint only.

| Second run | Boot | Median | p95 | UI p95 | Heap | Print bytes |
|---|---:|---:|---:|---:|---:|---:|
| WebGL 2 baseline | 31.82 | 4.3 | 6.7 | 0.4 | 217 | 0 |
| WebGL 2 revised | 10.18 | 19.5 | 42.4 | 20.5 | 215 | 240623 |
| WebGPU baseline | 6.96 | 14.4 | 130.4 | 10.7 | 225 | 0 |
| WebGPU revised | 6.37 | 16.8 | 72.4 | 15.7 | 212 | 149443 |

Both revised backends assigned the local ink state. The first WebGL 2 comparison showed the opposite direction, from 18.9 to 4.3 ms median. Concurrent automated tests and browser runs produced large timing swings. These numbers cannot establish a speedup or rule out a regression. UI.frame excludes asynchronous sampling and browser compositing. Measure again on idle target hardware before performance sign-off.

## Final regression pass

The initial repository-wide run had 4,138 passing tests, two failures and one skipped test in 512 files. The two failures exposed missing SVG preview semantics and a missing bundled portrait fallback. The updated implementation puts the engravings inside the original SVG preview contract and uses browser image selection to retain the embedded portraits, PNG fallback and glyph. Both affected suites and the contrast suite passed on rerun, 11 tests in total. The assertions were unchanged. TypeScript and production build passed after those fixes. A second full run was not performed. Captures 09, 44 and 47 were refreshed on desktop and touch after the fixes.

A third measurement followed the portrait and power preview repairs. WebGL 2 median rose from 19.5 to 20.1 ms, p95 from 34.9 to 49.3 ms and UI p95 from 14.7 to 20.3 ms. WebGPU median fell from 17.8 to 4.7 ms and p95 from 85 to 18.7 ms. The WebGL 2 tail latency remains an open performance risk. The test suite had ended, although the capture pass overlapped the beginning of that measurement.

