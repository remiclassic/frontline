# Foundry V3 street-view verification

[Controls and reproduction](method.md) · [Frame and CPU results](results.csv) · [GPU pairs](tandem.csv) · [Touch capture](verify-touch-street-v3.jpg) · [Gameplay](verify-touch-visit.txt) · [All tests](tests.txt)

## Desktop WebGL2

|Street, V2 → V3|Median frame ms|p95 ms|Median CPU submit ms|Frames over 33.33 ms|
|---|---:|---:|---:|---:|
|[Run 1](verify-gl-short.json)|7.375 → 7.038|10.775 → 10.655|5.225 → 4.895|0 → 0|
|[Run 2](verify-gl-short-repeat.json)|7.428 → 7.175|13.570 → 12.950|5.290 → 4.995|0 → 0|

Each run used 576 intervals per build per camera. Street calls fell from 281 to 229. Neither session reproduced the previous p95 spike. A fresh pre-change launch also had zero V3 street intervals over 33.33 ms. These observations establish improved typical frame time within both final sessions. They do not prove that a sporadic system stall has been eliminated.

## Emulated mobile WebGL2

Each GPU comparison below uses independent GL elapsed-time queries spanning a full submission. Results within each launch are paired across adjacent frames, alternating which version draws first. A negative delta favors V3. These are whole-yard measurements. The original mobile build batched the two walkers. The revised mobile setup indexes each rigid part and shares templates across individual lifts. Desktop keeps its armor batches. Neither path changes the art or detail settings.

|Street|V2 median ms|V3 median ms|Median paired delta ms|V3 faster|
|---|---:|---:|---:|---:|
|[Before](before-touch-tandem.json)|0.675|0.736|+0.084|54/480|
|[Indexed armor](adjacent-touch-tandem.json)|0.512|0.519|+0.006|173/480|
|[Shared paint and indexed lift templates](shared-touch-tandem.json)|0.586|0.601|+0.010|196/480|
|[Separate lift draws](native-touch-tandem.json)|0.545|0.533|−0.010|287/480|
|[Final](verify-touch-tandem.json)|0.777|0.756|−0.017|385/480|
|[Final repeat](verify2-touch-tandem.json)|1.399|1.315|−0.030|254/480|

Both final street comparisons favored V3 in both draw orders. The repeat was noisier. Front-view paired deltas were +0.001 and −0.053 ms, with opposite signs between draw orders in each run. There is no clear front-view GPU win.

**[Mobile pacing without queries](verify-touch-short.json)** improved from 8.190 to 7.620 ms median and 10.875 to 10.460 ms p95 on the street. Neither build had an interval over 33.33 ms. Both submitted a median 154 calls. Front median was 5.313 → 5.270 ms.

**[Long blocks with queries](verify-touch.json)** saw an intermittent slowdown on both builds. Street intervals over 33.33 ms fell from 43 to 31, with p95 at 77.015 → 66.655 ms. In all 74 slow intervals, time outside the callback was the largest component. The first five street blocks had median GPU readings around 13–17 ms and the last three around 0.6–1.8 ms. The pooled timing is sensitive to unequal numbers of completed queries during these stretches. Front frame time in this launch rose from 4.243 to 4.370 ms. The cause of the intermittent stalls remains open.

The [station visit](verify-touch-visit.txt) passed. The normal mobile run compared the two rigs at the same pose on the V3 yard and found zero changed RGB pixels out of 329,160. This checks the moving rigs only. See [front](verify-touch-front-v3.jpg), [street](verify-touch-street-v3.jpg), [Assembly](verify-touch-lens1.jpg), [Trials](verify-touch-lens2.jpg) and [night](verify-touch-night.jpg).
