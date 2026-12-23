# Motor Pool visibility and memory pass

[Gallery](index.html) · [Benchmarks](Results.md) · [First optimization](../parity/Results.md)

The garage remains one color batch. Its geometry and index buffers occupy 5,248,224 bytes in Chrome, down from 5,963,988 in the first optimization. This excludes temporary construction arrays, the visibility table, the display vehicle, and textures. The primitive original shared a district batch, so the report also gives whole-scene memory.

| Garage triangles | Previous | This pass |
|---|---:|---:|
| Front | 27,003 | 16,396 |
| Inside | 26,732 | 22,713 |
| Close outside the camera zones | 39,238 | 35,163 |
| Medium | 29,542 | 26,667 |
| Far | 7,952 | 7,383 |
| Skyline and shadow | 2,964 | 2,964 |

The offline rasterizer records the faces seen in at least one sample at each detail level. The runtime preserves the structural shadow prefix, animated banners and nearby backing, and blocks whose geometry differs from the offline source. It compacts the remaining attributes in first-use order. The garage material evaluates banner motion without the plant wind field. It shares the existing paint and trim textures. Camera selection uses the existing three zones and falls back to the all-angle list outside them.

Sampling cannot prove visibility for every position. Check seams at the edges of the camera zones and close to props after edits. Regenerate the table when the model changes. The timing control is the primitive garage. The gallery control is the previous optimized garage, with the same parked truck batching and shared rendering code as the current build.

## Reproduction in PowerShell

Run the first three commands only to regenerate the visibility data. Chrome and Playwright Core must be available for the comparison.

```powershell
$env:GARAGE_BAKE='1'
node node_modules/vitest/vitest.mjs run tests/motor-bake.test.ts
node tools/motor-bake.mjs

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
The early-order experiment reduced WebGPU overhead but lost workbench props in two captures. See [discarded trial](early-order/Results.md) and [failed capture](first-capture/visual-optimized-bench.png). Restoring standard order brought the tools back. The main report uses the full standard-order timing series.
