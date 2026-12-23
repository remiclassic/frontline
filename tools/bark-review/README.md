# Woodland bark review

Open [the local comparison](../../output/bark/index.html). No production files are patched on disk. Only the dedicated Vite server transforms the tree generators. The normal game server ignores the bark query. The current captures cover procedural trees in Green Valley and Oakheart.

Run from the repository root in PowerShell with Chrome, Vite, playwright-core and Python 3 installed. The browser runner also looks for playwright-core under node_modules/.tree-tools.

```powershell
$looks = 'production','woodland','weathered','chestnut','ancient'
$env:PROFILE='webgl'
$env:MAP='oakheart'
node tools/bark-review/capture.mjs @looks
$env:MAP='valley'
node tools/bark-review/capture.mjs @looks
$env:BENCH='1'
node tools/bark-review/capture.mjs @looks
Remove-Item Env:BENCH
foreach ($profileName in 'gpu','mobile') {
  $env:PROFILE=$profileName
  node tools/bark-review/capture.mjs production woodland
}
Remove-Item Env:PROFILE,Env:MAP
python tools/bark-review/results.py
node tools/bark-review/check.mjs
```

The palette uses the original triangle shading to interpolate four linear RGB stops, adds template and species shifts, and blends moss by local height and position. Original root contact shading is restored below grade. The deferred pass runs after motion data and skyline foliage are derived. Clean up the source hooks before any production integration by passing a palette into the wood builders explicitly. Review the separate Warcamp atlas meshes, their baked distant portraits and physical mobile hardware before rollout.
