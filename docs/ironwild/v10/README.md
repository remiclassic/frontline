# Ironwild Motion · V10 lab review

[Control a finish](http://127.0.0.1:5298/ironwild.html?arsenal&cast=rabbit&weapon=maul&action=execution&view=side&manual&rate=1) · [Impact close-up](http://127.0.0.1:5298/ironwild.html?arsenal&cast=rabbit&weapon=longsword&action=execution&view=contact&rate=0.25) · [100 fighters](http://127.0.0.1:5298/ironwild.html?crowd=100)

## Arsenal

In Control approach use W or S to move, J when in reach and R to repeat. Touch buttons work alongside the keyboard. Clear Control approach to scrub, jump to Contact, step frames or review at quarter speed. Impact close-up and Impact reverse stay aimed at the measured strike. Drag to orbit.

The eight paired finishes cover sabre draw cut, shield rim check, longsword descending cross, axe cleave, maul hammer fall, spear drive, paired dagger cut and unarmed rising cross. Each of eight attackers can perform each move against a shared otter receiver. These are controlled development drills. The original live duel keeps its six Protector executions. No new multiplayer abilities or damage rules are enabled.

[Frame sheet from both sides](approach.jpg) shows the chamber, approach, side contact, two close-ups and early reaction. The guard opens before the blow. The receiver shares a fall track with distinct impulse, roll, timing and compression. Strike fitting samples the front of the posed target and uses the edge, striking head, tip, shield or curled glove. Tests independently check the distance from the selected contact to receiver triangles across all 64 combinations. This check does not bound every intersection during every intermediate frame.

## Live duel and ranged

[Earlier paired frames](../v6/validation/finishes/before.jpg) · [Latest six moves](../v6/validation/finishes/final10.jpg) · [Measurements](../v6/validation/finishes/final10.json)

The rabbit carries both grip orientations through torso reversals. The first two attacks ease the chest toward the recorded rotation. Peak hilt travel on the second fell from 30.11 to 17.94 cm per 60 Hz sample. Ground correction rolls the boots, adjusts the leg from the hip or knee, and raises a fully extended standing pose by the remaining clearance. The blade now fits the corrected receiver. In six kite reviews the deepest boot vertex was about 3 mm below the sand. The shield and sabre no longer sank into the floor in those samples. The buckler has separate regression coverage.

[Bow](http://127.0.0.1:5298/ironwild.html?v=3&sequence=Free%20control&weapon=bow&view=Shoulder) follows vertical aim and anchors beside the cheek. Gun alignment follows lateral lean. Head joint clearance is a proxy for detailed face geometry.

## Formation practice

The default overview keeps all 50 pairs visible and advances their combat and pose clocks at 60 Hz. Distant fighters share instanced rigid geometry with simpler lighting. Nearby fighters retain the complete rig. Training restores health, retains stamina and steers fighters back into their lanes while drills repeat. Select 30 or 15 Hz for additional distance savings. The earlier reduced-rate traces in this directory are separate from the full-rate runs below.

| 1152 × 648 headless Chrome | Overview fps | p95 frame interval | Overview draw calls | Front row fps |
|---|---:|---:|---:|---:|
| [WebGPU](fullrate/gpu.json) | 169.0 | 12.4 ms | 48 | 175.1 |
| [WebGL2](fullrate/gl.json) | 176.4 | 8.4 ms | 47 | 176.5 |

[Overview](fullrate/gpuall.jpg) · [Front row](fullrate/gpuclose.jpg)

These are 12-second local browser throughput samples after warmup. The probe waits for GPU completion at the end and checks elapsed simulation time for every pair. The close camera culled 15 offscreen pairs. This measures repeated costumes in a dedicated arena. A battle with unique equipment, terrain, effects and networking or a physical phone could perform differently. The development-only browser harness uses isolated Chrome WebGPU and SwiftShader startup flags. No production changes or deployment.

The 60 fps result requires distance-based detail. In the separate all-near CPU benchmark, 100 full-detail pose updates alone took [21.455 ms median](pass1/cpu.json) and [22.855 ms on repeat](pass2/cpu.json) under the test runner. Both exceed 16.67 ms. These CPU timings exclude rendering and include concurrent test load.

Both final automated passes completed with 255 tests across 26 files and no skips. They do not substitute for visual sign-off or a physical phone test.

## Reproduction

Use the existing development server on port 5298. The opt-in CPU comparison needs the pre-V5 baseline tree in tmp/iwbaseline. The V10 archive overlays this workspace and requires its engine, assets and dependencies. The prior [V6 checkpoint](../v6/checkpoint.zip) remains available.

~~~powershell
node tools/ironwild-v10-perf.mjs 100
node tools/ironwild-v10-perf.mjs '100&webgl'
node tools/ironwild-v10-approach.mjs
node tools/ironwild-v9-finishes.mjs final10
$env:IW_AUDIT='after'
$env:IW_BENCH='1'
$env:IW_REPORT_DIR='docs/ironwild/v10/pass1/'
node node_modules/vitest/vitest.mjs run tests/ironwild ironwildLatency actorSnapshot footPlacement stairAscent arenaPractice arenaCombo arenaEvade --maxWorkers=3
~~~

[First test pass](pass1/tests.log) · [Repeat](pass2/tests.log)
