# Motor Pool GPU profile

[Gallery and timing tables](index.html) · [Individual pairs](Results.md) · [Previous pass](../gpu/Results.md)

## Findings

The earlier draw exposed a nested shadow pass which restored the wrong index offset. The renderer now saves and restores both the start and count independently of the color pass. The test simulates the nested call in all three camera zones at four detail levels. The prior workbench failure did not recur in the final captures.

The garage writes opaque depth early. Within each camera zone, fixture triangles precede the walls behind them. Selecting an index suffix retains the existing LOD membership and avoids duplicate buffers. Surface classification and the sun band share the existing bounce-light vertex output. Texture resolution, filtering, cloth motion and shadow coverage are unchanged. The browser measured 5,248,224 bytes for the garage buffers.

## Profiling method

The [WebGPU](probeFinal.json) and [WebGL](probeFinalGL.json) probes varied one feature at a time on the corrected early-draw build before changing the order of the detail tiers. Each ran twice per view in opposite sequences. Full uses the painted garage, standard restores its normal queue priority, simple substitutes the plain world material, hidden excludes it, and unshadowed disables garage casting. Only the full artwork is used in the final comparison.

The two WebGPU front GPU medians for full were 1.180 and 1.049 ms. Simple measured 0.983 ms both times. The approximate 0.13 ms difference includes material and pipeline changes. Interior results varied more with background activity. These are whole-scene diagnostics, not isolated GPU pass durations. The [walls-first series](walls-first/Results.md) still had a +0.55 ms paired WebGL interior P99 difference. Drawing fixtures before walls gave −1.10 ms in the final series. Different system load across series prevents attributing the whole change to draw order.

The final test compared against the primitive original in eight adjacent pairs per view on each backend. The visual control uses the previous optimized mesh and its original material path. The series used a local copy of the TypeScript source to isolate concurrent edits. The optional MOTOR_SOURCE variable accepts a copy of src with paths relative to that folder. Without it, the harness uses the working tree. Reproduce from the project root with local Chrome and Playwright Core.

```powershell
node tools/motor-parity.mjs visual visual 1 --reverse
node tools/motor-parity.mjs desktop gpu 4
node tools/motor-parity.mjs desktop2 gpu 4 --reverse
node tools/motor-parity.mjs fallback gl 4
node tools/motor-parity.mjs fallback2 gl 4 --reverse
node tools/motor-parity.mjs mobile touch 4
node tools/motor-parity.mjs mobile2 touch 4 --reverse
python tools/motor-similarity.py
node tools/motor-results.mjs
```
