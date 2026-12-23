# Huntsmaster’s Lodge V2

[Review the in-engine gallery](index.html) · [Original, concept and V2](comparison.jpg) · [Contract interaction](board.jpg)

The original 6.3 m wall span fits the existing lane between the Engineers’ Yard and the Hall of Champions. The roof reaches 8.64 m across, with an upswept verge and a 7.39 m structural ridge. The gilt finial rises above that. The main sign uses the shared camp lettering atlas, with baked relief. All shingle courses, the cast paw, antlers, lanterns and furniture are geometry in one indexed architectural mesh. The central route and the original position of Warden Lark remain open. The Lodge borrows the existing reading gesture with its parchment prop. The guild board is located beside the left post. It displays the three species, including locked species, and uses the normal Lodge interaction. The Hunting contracts option in that menu checks actual availability and Hunter Mastery.

The normal empty displays and an earned-trophy preview are shown separately. The preview passes three species IDs to the existing Homecoming presentation layer for that browser session only. No wins were recorded. Stonemaw’s amber heart and basalt crown follow the game registry. The rear wall retains the space for the selected Frontier roundel.

## Rendering checks

All game images were captured in local Chrome using the game camera and the live scene renderer. The front comparisons share a camera and time of day. Near clipping keeps foreground buildings out of architectural detail views. The adjacent Hall, trees, passing residents and other street objects remain visible on the gameplay approach. The supplied illustration is the middle reference panel. Desktop used WebGPU medium at 1152 × 648. Touch used WebGL 2 low with an 844 × 390 landscape viewport on the same laptop. Physical phone performance, a physical controller and a live multiplayer session have not been tested. No network protocol, controller binding, reward rules or save format changed.

Two windows per view with at least 55 measured frames after warmup. Each row gives the actual last frame draw and triangle counters across the scene, with frame, renderer submission and GPU milliseconds at p50 / p90 / p95 / p99. Times include other Warcamp activity. The oldLodge and oldRerun passes use the same original source. Changes in host load between runs limit direct speed comparisons. Full counters, mesh and texture memory and browser boot times are in [performance.json](performance.json).

|Run|Scene|Calls|Triangles|Frame interval|CPU submission|GPU|
|---|---|---:|---:|---|---|---|
|oldLodge 1|front|409|1,094,651|19.8/41/52.5/108.3|11.6/14.4/14.7/15.7|4.85/27.591/28.77/28.77|
|oldLodge 2|front|404|1,094,668|16.4/57.5/68.4/89.9|10.3/13/13.3/13.7|1.376/21.561/31.064/31.064|
|oldLodge 1|inside|415|1,109,813|19.5/33.6/37.9/52.9|13/15.2/16/16.6|11.6/30.671/32.506/32.506|
|oldLodge 2|inside|432|1,110,772|20.5/65.4/71.8/81.6|12.6/14.8/15.5/17.4|24.052/36.962/37.159/37.159|
|oldLodge 1|night|416|1,096,705|17.4/100.2/109.7/138.7|11.4/13/13.6/14.9|21.758/35.127/36.307/36.307|
|oldLodge 2|night|423|1,099,785|19.7/108.4/122.2/142.9|12.2/14/15.6/17.6|22.675/41.878/42.074/42.074|
|oldRerun 1|front|415|1,101,067|21.1/29.8/35/36.8|11.5/14.8/15.6/19|2.425/3.801/3.998/3.998|
|oldRerun 2|front|407|1,097,905|19.2/28.8/31.8/32.7|12.2/13.7/14.1/14.6|3.08/4.981/4.981/4.981|
|oldRerun 1|inside|437|1,114,157|20.4/33.3/35.7/38.4|12.7/14.6/16.1/16.7|3.08/4.915/6.357/6.357|
|oldRerun 2|inside|455|1,115,152|20.3/34.3/40/52.8|12.9/15.4/15.6/23.3|4.194/7.93/8.847/8.847|
|oldRerun 1|night|422|1,099,935|18.9/26.7/32.2/32.6|12.5/14.2/14.7/15.6|2.621/3.277/3.67/4.391|
|oldRerun 2|night|422|1,099,885|18.9/26.8/32/36.1|12.6/14/14.8/16.9|3.08/5.177/5.374/5.374|
|lodgeV2 1|front|412|1,112,823|8/12.5/13.9/15.1|4.5/7/8.1/8.4|1.507/1.638/1.638/1.638|
|lodgeV2 2|front|414|1,116,198|7.6/10.6/11.3/12.5|4.3/5.7/6.5/8|1.507/1.704/1.704/1.769|
|lodgeV2 1|inside|427|1,135,146|6.5/8.3/11.3/11.8|3.9/4.3/4.7/5.1|2.097/2.228/2.294/2.294|
|lodgeV2 2|inside|424|1,132,255|7.3/10/12.3/13.8|4.7/6.1/6.5/8.6|2.032/2.163/2.163/2.163|
|lodgeV2 1|night|405|1,117,880|6.1/7.7/9.4/14|4/5/5.5/6.3|1.507/1.507/1.507/1.507|
|lodgeV2 2|night|406|1,117,808|5.9/7.5/8.6/10.8|3.9/4.8/5.1/5.6|1.442/1.507/1.507/1.507|
|oldTouchL 1|front|140|377,520|17.1/19.7/20.2/21.3|10.2/11.2/11.7/13|7.459/7.767/7.83/14.208|
|oldTouchL 2|front|140|377,520|17.2/18.7/20.8/21.4|9.6/10.2/10.6/10.9|7.604/7.859/7.907/7.907|
|oldTouchL 1|inside|150|342,640|16.9/20.3/22.1/23|10.2/11.7/12.2/15.8|7.532/7.76/7.927/7.995|
|oldTouchL 2|inside|150|342,708|14.6/16.5/17.3/17.9|9.7/10.6/10.8/11.3|7.502/7.942/14.477/14.477|
|oldTouchL 1|night|139|366,522|14.7/16.7/17.4/18.4|9/10/10.3/10.9|0.69/6.912/7.299/9.745|
|oldTouchL 2|night|139|366,530|14.7/16.2/16.4/17.1|9/9.6/9.8/10.1|7.212/7.764/7.764/13.702|
|v2Touch 1|front|142|397,520|16.1/18.8/19/19.5|9.7/11/11.2/11.8|1.827/2.729/10.792/12.384|
|v2Touch 2|front|142|397,520|16.1/18.8/20.1/20.3|9.4/10.8/11.4/12.3|1.393/2.278/5.706/6.931|
|v2Touch 1|inside|152|362,640|14.9/16.6/16.9/19|9.3/10.3/10.8/11.4|2.088/2.984/6.182/6.182|
|v2Touch 2|inside|151|362,696|13.1/17/18.1/26.4|8.9/10.7/11/11.3|1.919/2.741/4.016/4.016|
|v2Touch 1|night|141|386,530|13.9/16.3/18/20.5|8.9/10.4/10.8/11.9|1.417/2.287/2.733/2.733|
|v2Touch 2|night|140|386,518|13.1/15.6/16.5/17.7|8.4/9.8/10/11.2|1.333/2.166/2.169/2.269|


Front-view frame medians were 7.6 to 8.0 ms for V2 desktop and 16.1 ms for both V2 touch runs. The two original desktop launches differed materially in GPU timing and tail latency. These numbers are indicative only. Full-scene touch draw calls rose from 140 to 142 in the first sample and submitted triangles rose from 377,520 to 397,520. The renderer used the existing shared atlas.

## Geometry, compatibility and tests

The finished static district has 23,900 triangles at close range, 10,756 in the middle range, 2,668 for the far structure and 420 for the skyline. The four ranges share 3,090,240 bytes of vertex and index data. Detail selection uses the existing camera reach and nearest bounding-box face. The shadow pass caps its index count at the structural range and restores the visible range after rendering. The displays are part of the existing Homecoming batch on an earned win. The text stays in the shared sign atlas. No additional shadow-casting lamp was created.

TypeScript passed. Across nine suites 95 of 97 tests passed. The two failures remain the existing Burr and Armory clearance checks in warcampWorld. Lodge coverage includes two walking lanes, the owl post, the bounty board, all three colliders, low-detail wall joints, LOD limits and empty, earned and duplicate specimen states. The board smoke test placed the local walker at the notice board and invoked the standard E action, then clicked Hunting contracts. The [recorded menu](board.jpg) reached the Thornback briefing without accepting a hunt or changing persistent progress.

## Review limits

This is a local art review build. The narrow site and existing approach mean the Engineers’ Yard can partially occlude the board. The crest uses faceted ivory geometry. The expedition map is a small stylized route drawing. Board notices show the three registry silhouettes, while personalized availability remains in the contract menu. Decorative supplies are concentrated in the desk, rack and log pile to keep the lane open. The implementation does not change hunt mechanics or introduce a new NPC animation rig.

The original Lodge sources used for the A/B run are in before/. Reproduce the matched views from the repository root with the following commands. The original and new builds use the same scene, camera and environment settings. Passing actors and performance vary between launches.

```powershell
node tools/lodge.mjs oldLodge --short
node tools/lodge.mjs lodgeV2
node tools/lodge.mjs ridgeL --survey --art
node tools/lodge.mjs v2Touch --webgl --mobile
node tools/lodge.mjs contracts --visit
node tools/lodge-sheets.mjs
```
