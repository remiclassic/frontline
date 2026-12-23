# Woodland Bark V2

Open [the gallery](../../output/bark-v2/index.html) locally. The private Vite server injects review hooks without patching the game on disk.

## Reproduction

Run from the repository root with Chrome, Node, Vite, playwright-core and Python with Pillow. The capture script also looks under node_modules/.tree-tools. Keep the gallery HTML in place. Start in a shell without REPEAT or VIEWS set.

```powershell
$env:PROFILE='gl'
node tools/bark-v2/run.mjs sculpted live seven
$env:PROFILE='gpu'
node tools/bark-v2/run.mjs sculpted
$env:PROFILE='mobile'
node tools/bark-v2/run.mjs sculpted
$env:PROFILE='gl'
$env:REPEAT='1'
node tools/bark-v2/run.mjs sculpted
```

Then run python tools/bark-v2/report.py and node tools/bark-v2/check.mjs.

## Review scope

- run.mjs selects the Warcamp pipelines and records wood indices during generation. The separate high-detail maple study supplies its own loader. No instance moves or model changes occur within a material comparison.
- wood.js derives linear vertex RGB from baked shade, ring UVs or local coordinates, species and template variation. It checks unchanged colors outside the selection. Shared trees keep the existing instance variation.
- portraits.js projects the original bake geometries through an alpha-tested depth buffer. CPU mask coverage is approximate along filtered boundaries. The review reuses native texture sizes and keeps CPU copies for instant switching. Bake the chosen colors offline before any rollout.
- views.mjs freezes simulation and uses the Warcamp camera and Alpine clock. The view parameters are target X, target Z, bearing, range, eye height above camera terrain, pitch tangent, hour and vertical field of view.
- report.py checks resource counters and band populations. Those counts describe assigned instances, not pixel visibility. check.mjs validates the gallery, image loading, slider and narrow layout.
- Captures cover Warcamp. Other maps, stand-alone landmarks, older experiments and physical mobile hardware are outside this validation.
