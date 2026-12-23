# Mech Foundry V2

[Interactive review](index.html) · [Three builds](progression.jpg) · [Construction](construction.jpg) · [Gameplay](gameplay.jpg) · [Siege video](siege.mp4) · [Clearance](clearance.md) · [Benchmarks](performance.md)

## Scope and evidence

The [supplied concept](concept.png) uses the merchant name. The assembly station in the game is **Mech Foundry**, reached at (39, −15). The same 3:2 camera shows the [architecture](live-comparison.jpg) and [both working mechs](live-assembly.jpg). The comparison view temporarily hides the moving group for inspection. All game views use the actual Warcamp, including the neighbouring castle, trees, NPCs and other buildings. The reference is displayed unchanged.

The [recorded V1 contract](v1/clearance.md) and original source were saved before editing. The fixed radius 2.87 deck is still at 0.34. The three travelling heads use the existing rail at 8.13. The 5.9 × 12.8 trial lane remains at 0.16 with 13 pressure indices, a ±3.2 stride and the original turns. The desk retains the wooden collider and has no independent interaction. The stationary hook is separate from the active heads. Existing mechs, locomotion, progression, networking, lighting settings and navigation proxies are unchanged.

### Visual inspection

- Compare [original](before-hero.jpg), [V1](v1-hero.jpg) and [V2](v2-hero.jpg). Matching clay and silhouettes isolate each static batch. Text, moving models and accessories in other batches are absent. The paved apron is part of the V2 silhouette. The original used a different district batch, so the accessory sets differ.
- Inspect the [roof](v2-roof.jpg), [truss](v2-joint.jpg), [rear drive](v2-wall.jpg), [reduction gearing](v2-gear.jpg), [service hoist](v2-hoist.jpg), [assembly](v2-table.jpg), [stride deck](v2-track.jpg), [plan](v2-board.jpg) and [console](v2-desk.jpg).
- Review [lighting](light.jpg), [detail levels](distance.jpg), [approach](v2-angle.jpg), [overhead](v2-overview.jpg) and [yard at night](live-night.jpg). The first review caught a strip of exposed underlay and a floating fascia strip. The deck now follows the hip in shorter spans and the strip is seated against the verge.
- [Ten tests and local interaction check](validation.txt). E opened the mechs panel. All three buttons selected the expected lenses. Escape made the walker visible again and released the camera offset. The first extended clearance sweep exposed a forward reach of 2.381 on Siege. Shifting the decorative front supports and beam provided clearance without moving the collision cores. The [sweep](clearance.md) covers all four stock frames in both roles.
- The silent video steps the game's animation clock through 48 assembly poses and 48 stride poses in a local browser, switching the personal Siege frame to the lane at 12 seconds. This is an inspection sequence, not a frame-rate recording.

## Source changes

|Path|Change|
|---|---|
|src/warcamp/Foundry.ts|Rebuilds the site using existing Ironwild batching, hewn timber, fittings, banners and district hysteresis. Retains proxies, labels, workstation, lighting anchors and plate spacing.|
|src/warcamp/FoundryForge.ts|Adds the V2 pier, hipped slate courses, swept pipe and hook sections, gearbox, cage lights, recessed markings, board, optimized paving and baked contact shading. The Siege plan uses twelve-direction support polygons projected from the actual part meshes in the seated pose.|
|src/warcamp/Settlement.ts|Adds an optional foundry mount to the shared inscription path. Only the foundry opts in to the shaded wood face and uses its own physical frame.|
|tests/warcampFoundry.test.ts|Extends the Siege sweep to all four frames, including forward reach, corner lights and post depth.|
|tools/foundry-v2.mjs and tools/foundry-v2-report.py|Browser capture, geometry studies, timing, contact sheets and reports. The optional pin mode reads a saved copy of the current Warcamp TypeScript files during measurements.|

The existing FoundryView, IronwildMachinery, IronwildMechanics, IronwildArchitecture and mech model sources are reused. All changes remain local.

## Limitations

The scene retains the game's taller proportions and assembly viewing rail. The service tackle can overlap the right arm in projection. The [clearance checks](clearance.md) evaluate space in the world. The separate exposed reduction gears, spare chain and dial needles remain static. The existing travelling heads, cable motion, sparks, banners, pressure lights and walker animations continue. There is no added physics or point-light pass. The drawing is an outline study, not an equipment specification. The full game test suite, live multiplayer, physical phones and long thermal runs remain unverified. The visual result still needs creator approval.

## Rollback

Save later edits first. From the repository root in PowerShell run

    Copy-Item -LiteralPath docs/warcamp/foundry/v2/v1/Foundry.ts.txt -Destination src/warcamp/Foundry.ts
    Copy-Item -LiteralPath docs/warcamp/foundry/v2/v1/warcampFoundry.test.ts.txt -Destination tests/warcampFoundry.test.ts

Restart the dev server. V1 does not import FoundryForge or request the optional inscription mount. Those dormant additions can stay in place. Do not revert all of Settlement.ts because other building work shares it. No data or server migration is required.

## Reproduce

Use Chrome with the optional project Playwright Core installation and Python with Pillow. Run the following from the project root.

    node tools/foundry-v2.mjs before --mass --history --art
    node tools/foundry-v2.mjs v1 --mass --history --art
    node tools/foundry-v2.mjs v2 --mass --art
    node tools/foundry-v2.mjs live --rig --motion --visit
    node node_modules/typescript/bin/tsc --noEmit
    node node_modules/vitest/vitest.mjs run tests/warcampFoundry.test.ts --reporter=verbose

For a matched run copy src/warcamp/*.ts into tmp/foundry-pinned, then run the capture tool with labels v1 and v2 using --bench --effects --pin. Use v1GL and v2GL with --bench --webgl --pair --pin. Pass the resulting UTF-8 console logs to python tools/foundry-v2-report.py. Motion frames are written to tmp/foundry-v2-000.jpg through 095.
