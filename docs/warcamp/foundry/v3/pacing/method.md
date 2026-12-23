# Foundry street pacing and touch GPU measurements

[Timing CSV](results.csv) · [Adjacent GPU pairs](tandem.csv) · [Tests and clearances](tests.txt) · [TypeScript](tsc.txt) · [Original controls](../armor/method.md)

## What changed

The Foundry now writes opaque depth early. Armor and lift templates reuse vertices only when all attributes match, including finish, normals and color. Desktop keeps both armor batches and the two instanced lift draws. For enamel its shader evaluates the constant bounce directly because both the rim coefficient and the cloth coefficient are zero. Touch WebGL2 reuses the ordinary camp paint program and draws indexed parts with native transforms. It trades away the 28-call mobile saving to avoid batch matrix texture lookups and separate instanced lift programs. Refit and teardown release the indexed copies. Source meshes used elsewhere stay unchanged.

No quality settings, environment density, viewing distances, motion, detail ranges or triangle budgets were reduced. The tests expand the batch indices and compare each attribute with the source mesh. All 15 tests and TypeScript passed. The four stock frames passed 968 sampled poses across Assembly and Trials. Siege retained 13.9 cm beyond the post guard. This is a sampled check of stock configurations.

## Controls

Each local Chrome launch alternates V2 and V3 within the same live yard on an RTX 4070 Laptop GPU. The test uses the saved V2 Foundry, Forge and rig with the surrounding game held common. The two rigs both animate. Only one draws. The street camera retains the full static tiers of 38,996 and 37,168 triangles. Emulated mobile is a touch viewport at 844 × 390, low quality, DPR 1 on desktop hardware. Desktop is 1152 × 648, medium quality. Dynamic resolution is off. The front camera uses the expected medium geometry tier on mobile. Compare within a launch because background actors, other scene geometry and machine load can change between launches.

- **WebGL2 pacing** uses 576 intervals per camera per build, queries disabled. Alternating balanced 12-frame blocks retain all slow intervals. The profiler appends elapsed pre-render, post-render and synchronous contrast sampling durations. Time left after submission, post-render and the following pre-render work is outside the game callback. It can include browser scheduling and GPU backpressure. It cannot identify a particular driver or OS cause.
- **Adjacent mobile GPU times** use WebGL2 timer queries around the renderer submission, alternating V3/V2 and V2/V3 on consecutive animation callbacks. The test warms both builds, discards 80 more frames and measures 480 pairs per view. It rejects disjoint timestamps, incomplete draws and unexpected geometry tiers. The paired delta is the median of V3 minus V2 within each pair. A discarded two-draw experiment showed large second-draw bias. Only single-draw callbacks enter the adjacent CSV.
- **Longer mobile blocks** use the built-in renderer timestamp collector with 480 frame intervals per build per view. These cover a different timing scope. Completed query counts vary and both builds showed substantial variation over time. The shorter experimental blocks use 40 measured intervals rather than 120. Their frame distributions are retained separately.
- **Files** tagged before capture the previous V3. Index is indexing alone. Repeat GL repeats indexing, while repeat touch includes early depth as does depth. Direct, paired, final, adjacent and shared are intermediate experiments. Native tests separate indexed lifts. Verify and verify2 are the final local candidate. Earlier sessions are retained for diagnosis. The original high-stall session is in [the prior report](../armor/README.md).

## Reproduce from the repository root

Use a fresh local tag for each experiment. Run the commands sequentially.

    $env:ARMOR_CHECK='1'
    $env:FOUNDRY_RUN='local'
    node tools/foundry-final.mjs gl --short
    node tools/foundry-final.mjs touch --tandem
    node tools/foundry-final.mjs touch
    node tools/foundry-final.mjs gl --short --repeat
    node tools/foundry-final.mjs touch --short
    $env:FOUNDRY_RUN='local2'
    node tools/foundry-final.mjs touch --tandem
    python tools/foundry-pacing.py
    Remove-Item Env:ARMOR_CHECK, Env:FOUNDRY_RUN
