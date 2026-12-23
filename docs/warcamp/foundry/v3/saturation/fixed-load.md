# Fixed-load game-side investigation

**Unresolved under saturation.** No runtime change retained. The competing process ran the original 96 passes per batch with no intermediate flushes in all nine launches. Each included 180 warmup frames and 1,600 measured intervals. The eight street runs kept full Foundry detail, the same 1152 × 648 medium preset and fixed camera. The ninth was a separate control with no game code. Chrome compositor events are not measurements of a physical monitor.

|Run|Callback intervals over 33.33 ms|Chrome display p95 ms|Chrome display intervals over 33.33 ms|
|---|---:|---:|---:|
|[Game flush experiment](game4-gl.json)|755|79.05|763|
|[Opaque with low latency](opaqueFast-gl.json)|380|66.69|388|
|[Opaque](opaque-gl.json)|374|62.51|372|
|[Standalone color clear](clear-control.json)|273|54.17|272|
|[Default](default2-gl.json)|402|66.65|403|
|[Opaque repeat](opaque2-gl.json)|372|62.50|374|
|[Default repeat](default3-gl.json)|436|66.65|436|
|[In-game opaque trial](nativeOpaque-gl.json)|490|66.66|502|
|[Original surface](nativeControl-gl.json)|94|50.00|235|

The game flush experiment alternated 50-frame blocks in ABBA BAAB order. Flushing every four game draws raised slow callbacks from 277 to 478 per 800. Opaque presentation initially looked promising but the gain did not hold. The final control had another browser test starting near shutdown, so treat the separate launches as directional. The opaque canvas also produced GL_INVALID_OPERATION in a separate HUD readback test with default-framebuffer MSAA enabled. The street renderer uses four internal samples and a single-sample canvas. The restored original path passed both AA modes, TypeScript and all 23 Foundry and contrast tests.

The standalone control cleared a changing WebGL2 canvas without loading any game code. Its long intervals show the browser can stall independently of the game. It does not assign every game delay to the browser. No frame caps, skipped callbacks, detail changes or competing process changes were used.

[Frame data](results.csv) · [Presentation timings](presentation.csv) · [Gap diagnostics](callback-gaps.csv) · [Original capture](nativeControl-street.jpg) · [Opaque trial](nativeOpaque-street.jpg)

For independent local runs from the repository root use fresh tags and run sequentially.

    $env:GPU_LOAD='96'
    $env:LOAD_CHUNK='0'
    $env:BLOCK_SIZE='50'
    $env:STALL_FRAMES='1600'
    $env:FOUNDRY_RUN='originalLocal'
    node tools/foundry-saturation.mjs gl --capture
    $env:FOUNDRY_RUN='opaqueLocal'
    node tools/foundry-saturation.mjs gl --opaque
    $env:FOUNDRY_RUN='fastLocal'
    node tools/foundry-saturation.mjs gl --opaque --low-latency
    $env:FOUNDRY_RUN='flushLocal'
    $env:GAME_STRIDE='4'
    node tools/foundry-saturation.mjs gl --split
    python tools/foundry-saturation.py
    python tools/foundry-presentation.py

The separate browser-only control is tools/foundry-clear-control.mjs and overwrites clear-control.json.
