# Woodland Bark V2.1

The game selects woodland on startup. Reload with `?bark=legacy` or append `&bark=legacy` to keep the original vertex colors and portrait WebPs. To roll back the project default, change the comparison in src/world/WoodlandBark.ts to `option === 'woodland'` and rebuild.

## Material paths

- Generated trees use the original pigments to calculate wind flags and distant canopy color before applying the wood-only vertex pass. Static districts finish before batching. Botanical trees use their existing wood cells.
- Crownpine, Ironwood and Wisteria retain atlas UVs. The red cast came from the source pigments and atlas wash, amplified by warm light. The palette compensates locally. The projected bark masks for the distant portraits are approximate at twig boundaries. The old and new alpha channels must match exactly.
- The sculpted maple and master V7 captures require the preview switches. They do not replace live geometry. Active Warcamp uses V8N1 and standard broadleaf models.
- The passes add CPU work during template construction. No GPU program, draw, vertex attribute or per-frame update was added. Lossless portrait files increase cold transfer. The benchmark measures rendering after upload, excluding startup and simulation.

## Reproduction

Run from the repository root with Chrome and playwright-core available (the local node_modules/.tree-tools installation is also detected). FFmpeg is needed for the optional rebake and alpha checks.

~~~powershell
node tools/bark-v21/verify-atlases.mjs
node tools/bark-v21/paired.mjs gl gpu mobile
$env:LOOKS='legacy,default'
$env:PROFILE='gl'
node tools/bark-v21/validate.mjs live oakheart valley kingsfall hollowlands briarwood
node tools/bark-v21/validate.mjs sculpted seven
$env:PROFILE='zones'
node tools/bark-v21/validate.mjs vermilion hollow silt cairns frostfall
$env:PROFILE='gpu'
node tools/bark-v21/validate.mjs live oakheart
$env:PROFILE='mobile'
node tools/bark-v21/validate.mjs live valley
node tools/bark-v21/report.mjs
~~~

Open output/bark-v21/index.html. The scene counters come from independent boots. The paired test uses one fixed Warcamp camera, swaps the wood buffers and portraits between batches, then waits for the GPU. The mobile profile emulates low quality and touch in desktop Chrome. The measurements do not characterize a physical phone or sustained thermals.
