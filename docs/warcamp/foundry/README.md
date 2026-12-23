# Mech Foundry • Warcamp review

[Interactive review](index.html) · [Before and after](comparison.jpg) · [Clay studies](mechanisms.jpg) · [Mechanical details](detail.jpg) · [Light](light.jpg) · [LOD](distance.jpg) · [Siege sequence](assembly.mp4) · [Measurements](performance.md)

## Gameplay contract recorded before the rebuild

The requested assembly station is the **Mech Foundry** at the mechs interaction point (39, −15). The Engineers’ Yard merchant and the Motor Pool are separate. The desk is scenery with a wood collision box. Players interact through the foundry panel, which offers Yard, Assembly and Stride trials cameras and links to mech customization, parts and battles.

The circular deck stays fixed at radius 2.87, height 0.34. Three tracking hoists on the 8.13 rail assemble and lift the carriage. The separate 5.9 × 12.8 deck at height 0.16 cycles a second mech over 13 pressure plates at 0.96 spacing. The travel limit is ±3.2. Stride trials exchanges the personal and display roles. Both interiors block walking. The two viewing aprons stay open. No vehicle placement, drive binding, desk binding or player-controlled lifting exists here.

## Visual review

- Compare [day](final-front.jpg), [sunset](final-sunset.jpg), [night](final-night.jpg), [approach](final-angle.jpg), [elevated](final-overview.jpg) and [apron](final-street.jpg).
- Inspect the [casting](final-table.jpg), [test lane](final-track.jpg), [rear wall](final-wall.jpg), [gears](final-gear.jpg), [console](final-desk.jpg) and [hoists](final-hoist.jpg).
- [Original silhouette](beforeFinal-silhouette.jpg) and [new silhouette](final-silhouette.jpg) use the same camera as the [original clay](beforeFinal-clay.jpg) and [rebuild clay](final-clay.jpg). These isolate the captured static batch. Dynamic rigs, lettering and fixtures batched elsewhere are excluded. The original district includes more accessories in that batch. Several detail cameras hide the walkers to expose working surfaces.
- The [Siege demonstration](assembly.mp4) steps the actual rig through a 12-second assembly and 10-second stride trial in 96 sampled poses. It is a silent inspection sequence with a camera override. [Four poses](clearance.jpg) show the personal frame changing sides.
- The paired review uses the archived settlement in docs/warcamp/motor/Settlement.ts.txt to hold nearby architecture fixed during concurrent edits. Files prefixed live use the current settlement. The distance sheet forces cumulative detail ranges at one camera for comparison.
- The shared Ironwild architecture batch compacts hard-edged triangles into indexed geometry, uses the existing illustrated atlas and cloth motion, and reuses district distance hysteresis. The new machineryV1 kit caches beveled radial sectors, fits the shared gear generator to the two shaft sizes and builds piston stacks. The foundry shade profile adds localized vent bounce and contact shade. The moving heads retain the original gantry lifecycle and shared geometry. Rear gears, gauges and parked service tackle are static.

## Validation and limits

The six tests in tests/warcampFoundry.test.ts cover map links and shortcuts, collision and road access, the full trial path, assembly and part changes, Siege clearance, camera handoff, preview hiding and cleanup. The Siege test samples visible mesh vertices at 0.1-second intervals for 12 seconds in each role. In the measured sweep the standard rose to 8.107 behind the rail, beneath the 8.475 roof deck. The rear extent was −1.540. Below the trial barriers the maximum lateral and longitudinal offsets were 1.833 and 4.923. These checks sample the default Siege loadout. They are not continuous collision detection or exhaustive cosmetic coverage.

Physical mobile, live multiplayer and sustained thermal behavior remain unverified. The bench uses camera views, with the live interaction check kept separate. Browser timing includes unrelated camp animation and contention. Use the raw runs to inspect variability. No dedicated dynamic light was added. The lighting experiment estimates whole-scene cost by removing shadows and lights in turn. The visual goal still needs creator review. Nothing was published.

## Reproduce from the repository root

Run with Chrome and the project's optional Playwright Core install. The sheet and report helpers use Python with Pillow for contact sheets.

    node tools/foundry.mjs beforeFinal --snapshot --mass
    node tools/foundry.mjs final --snapshot --mass --motion
    node tools/foundry.mjs live --art --lod --visit
    python tools/foundry-sheets.py
    node node_modules/vitest/vitest.mjs run tests/warcampFoundry.test.ts
    node node_modules/typescript/bin/tsc --noEmit

Use beforeBench and newBench as separate labels with --snapshot --bench --cases for WebGPU. Use beforeBenchGL and newBenchGL with --snapshot --bench --webgl --pair for the fallback and touch emulation. Capture console output to a UTF-8 log and run python tools/foundry-report.py followed by the log paths. Motion frames go to tmp/foundry-000.jpg through 095.

## Roll back locally

Save any later work in the two source files first. From the project root in PowerShell run

    Copy-Item -LiteralPath docs/warcamp/foundry/before/Foundry.ts.txt -Destination src/warcamp/Foundry.ts
    Copy-Item -LiteralPath docs/warcamp/foundry/before/FoundryView.ts.txt -Destination src/warcamp/FoundryView.ts

Restart the dev server. The restored build no longer imports IronwildMachinery or selects the foundry shading branch. Leave the other shared library profiles in place. No save migration or server rollback is needed.

## Live checks

[Gameplay cameras](gameplay.jpg) · [Check output](validation.txt) · [Live front](live-front.jpg) · [Low quality](lowTune-front.jpg)

In a local Chrome session the harness moved the walker to the existing interaction point, invoked E and confirmed the mechs page. It selected all three visible lens buttons and closed the panel with Escape. The walker was visible and the camera view offset disabled on exit. The project type check and all six foundry tests passed. This was a targeted run. Other Warcamp content was being edited concurrently.

To reproduce the low-quality follow-up, use lowTune --snapshot --bench --webgl --mobile. Use beforeLight and newLight with --snapshot --bench --effects to sample the front camera with shadows and then lights disabled in the test browser. Keep all measurements in the report by passing the log paths together.
