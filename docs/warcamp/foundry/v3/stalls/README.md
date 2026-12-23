# WebGL2 callback stalls

The WebGL2 HUD now resolves multisampling on the GPU, scales and flips into a 48 × 30 target and reads 5,760 bytes through a pixel pack buffer after a fence signals. The rendered image stays untouched. The bitmap path remains a fallback. At 1152 × 648 the extra RGBA8 resolve storage costs about 2.85 MiB with MSAA. WebGPU keeps its previous path.

[All interval statistics](summary.csv) cover 18,000 intervals. Each launch used a single V3 street scene at full static detail (37,168 triangles), local Chrome, RTX 4070 Laptop GPU, fixed resolution and 180 warmup frames. All intervals are callback start to callback start. No outliers were discarded.

|Old bitmap → GPU tile|Intervals per path|p95 ms|p99 ms|Over 33.33 ms|Over 50 ms|
|---|---:|---:|---:|---:|---:|
|[Original](base-gl.json) and [separate new launch](tile-gl.json)|3600|54.61 → 17.98|218.44 → 56.09|297 → 69|199 → 42|
|[Desktop 150-frame blocks](paired-gl.json)|1800|14.15 → 45.74|84.65 → 47.16|36 → 114|28 → 3|
|[Desktop 30-frame blocks](repeat-gl.json)|1800|12.57 → 12.47|14.31 → 14.94|1 → 0|0 → 0|
|[Touch emulation with GPU timestamps](paired-touch-queries.json)|1800|9.60 → 10.05|10.61 → 14.80|0 → 0|0 → 0|

Of 290 initial gaps over 22 ms from callback end to next start, 252 followed bitmap capture. In the separate tile launch no bitmap copies or browser long tasks were observed. Separate launches had different system loads and cannot establish causality. In the first alternating desktop test the tile reduced extreme stalls but had more moderate stalls. Other processes occupied a median 91.85% of the same GPU engine during gaps over 22 ms versus 47.96% otherwise, using the next Windows counter sample. This is correlation only. A PowerShell process reported memory exhaustion during testing. The remaining scheduling delays under contention are unresolved.

Desktop used 1152 × 648 medium, emulated touch 844 × 390 low. Alternating runs used ABBA BAAB with the old sampler first. An in-flight sample may finish after a boundary. The first launches predate the sample log. Zero recorded samples there means unavailable. In the short-block repeat all 114 tile calls completed within 110 ms with active HUD history.

## Local reproduction in PowerShell

    $env:FOUNDRY_RUN='local'
    node tools/foundry-stalls.mjs gl --compare
    node tools/foundry-stalls.mjs touch --compare --queries
    $env:BLOCK_SIZE='30'
    $env:FOUNDRY_RUN='local2'
    node tools/foundry-stalls.mjs gl --compare
    python tools/foundry-stalls.py
    node tools/check-gl-contrast.mjs
    node node_modules/typescript/bin/tsc --noEmit
    node node_modules/vitest/vitest.mjs run tests/sceneContrast.test.ts tests/sceneContrastWorker.test.ts tests/warcampFoundry.test.ts

All 23 tests, TypeScript and the browser check passed. The browser check verifies color orientation, resizing and state restoration with antialiasing on and off.
