# Motor Pool optimization

[Comparison gallery](index.html) · [Paired benchmark table](Results.md) · [Regression tests](tests.log)

## Implementation

- MotorGarage keeps the truss silhouette, door clearance, roof courses and lettering. Internal slabs omit the lower vertical ring buried in mortar. Secondary supports use shorter chamfered profiles. Painted markings remain at medium distance while small plants move to the close range.
- MotorRanges builds view-specific index lists once from the district buffer. Each list shares the same vertex data and has four detail prefixes. A triangle can be rejected when the full camera region is behind its face plane. The back wall and solid roof block additional triangles. Animated cloth stays in the batch. The renderer uses the complete level outside these regions, and restores the original range after rendering. Shadow passes use a separate structural prefix. The WebGPU-aligned signed normal stream uses eight bytes per vertex.
- MotorDisplay bakes the original parked truck's visible opaque meshes in truck space. It shares adjacent corners where color, normal and position match. It keeps the two shadow configurations in separate draws. The source geometry templates stay untouched. No driven vehicle, physics, game rules, renderer setting, light or texture has changed.
- The garage still uses one color batch. The parked display falls from 15 to 2 visible parts. Close geometry falls from 42,790 to 39,238 triangles at arbitrary angles, 27,003 at the front camera and 26,732 inside. Medium drops from 35,150 to 29,542, far from 9,928 to 7,952 and skyline from 3,492 to 2,964. The garage's own attribute and index buffers total 5,963,988 bytes including the extra index lists, previously 6,097,448. The original primitive garage shared a larger district mesh. A timing comparison does not imply matching that garage's memory or polygon count.

## Reproduce from the repository root

Use local Chrome, project dependencies and Playwright Core as in tools/motor-review.mjs. Run the comparisons serially. No change to playable game state or save files is required.

~~~powershell
node tools/motor-parity.mjs visual visual 1
node tools/motor-parity.mjs desktop gpu 4
node tools/motor-parity.mjs fallback gl 4
node tools/motor-parity.mjs mobile touch 4
node tools/motor-parity.mjs desktop2 gpu 4 --reverse
node tools/motor-parity.mjs fallback2 gl 4 --reverse
node tools/motor-parity.mjs mobile2 touch 4 --reverse
python tools/motor-similarity.py
node tools/motor-results.mjs
node node_modules/typescript/bin/tsc --noEmit
node node_modules/vitest/vitest.mjs run tests/motorGarage.test.ts tests/warcampMotor.test.ts tests/warcampWalker.test.ts tests/warcampMap.test.ts --maxWorkers=1
~~~

Pillow and NumPy are used only for image comparison. The visual run is for captures, not timing. Its prior version uses the saved garage and equipment generators, with the original separate truck parts and the redesigned lighting. The performance runs use the primitive garage from legacy.txt and the unmodified display material. Each variant receives the same flags. The harness leaves the rest of the live settlement in place. Other ongoing edits in the workspace can affect absolute times between runs.

For an optimization-only rollback use the archived MotorGarage.ts.txt and MotorPool.ts.txt from this directory to restore only the garage geometry and parked-display changes. Keep unrelated changes to those files. Remove the MotorDisplay and MotorRanges imports and files when no longer referenced. Restore the original full-index assertion in the garage test and remove the view-range and batch checks. The original pre-overhaul rollback is in the parent README.
