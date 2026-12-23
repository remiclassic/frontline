# Frontline 0.10.5-alpha · Woodland Realms Production Polish

[Compare 54 scenes and animations](phase10b/gallery.html) · [Listen to the music study](phase10b/score.wav) · [Read the measurements](phase10b/metrics.md) · [Review AI results](reliability10b/README.md)

Open the HTML gallery locally. Select a scene, toggle Compare or use the arrow keys. The two columns use captures from the previous game and from individual development passes. Open either frame at full resolution. The gallery uses only relative local files.

The baseline is aad64fb. The simulation candidate is 0eaf669. The tested release candidate is 78e9a4a, which disables the slower grouping experiment in gameplay. Its source and production build were checked separately from overlapping work on the shared checkout. No online services, new maps, classes or save format were introduced. The local commits are on the existing codex/phase8-offline branch. This remains an alpha.

## What changed on screen

| Subject | Inspect | What to look for |
| --- | --- | --- |
| Hawthorn, roster and movement | [Faces, turnaround, stance motion and gameplay clips](characters10b/README.md) | Eye closure, cuff separation, foot placement, cape and tail motion. The first carry pose can still intersect. |
| Patrol and tactical HUD | [Original](phase10b/before/tactical.jpg) · [Revision](phase10b/after/tactical.jpg) | First-person composition with the actual map, objective strip and controls. Arm sway has a separate setting. |
| Headquarters, fortified village and forest | [Thirteen paired views](environment10b/README.md) | Camp work areas, vegetation clusters, workshop interiors, fence lines and gate details. Some static views cost more draws. |
| Oakheart, Frostwatch and Sunstone | [Oakheart](phase10b/after/oakheart.jpg) · [Frostwatch](phase10b/after/frostwatch.jpg) · [Sunstone](phase10b/after/sunstone.jpg) | Compare the gates, rooflines and regional materials with the paired views in the gallery. |
| Winter, atmosphere and effects | [Lighting studies](weather10b/README.md) · [Winter](environment10b/after/winter.png) | Same Valley camera under eight lighting conditions. High sun is a comparison state. The number of player presets stays the same. |
| Ground fleet, aircraft and airship | [All fourteen vehicles and seat framing](fleet10b/README.md) | Body profiles, arches, wheel and track motion. The first seat pass clipped the truck roof. The corrected framing uses shared gauges and does not provide a complete modeled interior for every vehicle. |
| Combined arms and damaged structures | [Battle](phase10b/after/battle.jpg) · [Damage](phase10b/after/damage.jpg) | Bounded fracture pieces vary by material and structure. They follow the existing stage, collision and route model. Individual fragments are decorative. |
| Menu, atlas, deployment and command | [Desktop and simulated touch screens](ui10b/README.md) | Territory ownership, selected mission and force stay together. Nine marker buttons were checked at 844 × 390, 667 × 320 and 390 × 844. |

The review was scripted in Chrome using game models and scenes. Studio sheets isolate the assets. The patrol, ride and casualty clips show motion with the game camera. Scripted views can differ in timing, population and lighting. No human playtest or independent art sign-off is implied.

## Feel and sound

Stopping and changes of direction respond sooner. Sprint FOV blends and vehicle FOV is limited. Clothing, landings, boarding, packs, hitch changes, doors, gates, ambient bells and engine motion use layered cues. Indoor and cockpit sound treatment follows the player location. Campaign companions can greet the player, remember a prior journey, respond to help and comment on snow or the castle. Cooldowns yield to orders. Dialogue uses existing companion identities and history.

The original six-eight score uses synthesized reed, string, horn and percussion voices. It has independent volume, patrol rests and reduced level under radio. [The 64-second render](phase10b/score.wav) changes every eight seconds through menu, atlas, deployment, patrol, action, victory, defeat and silence. [Signal measurements](phase10b/score.json) check the isolated browser render after each transition. The highest measured sample magnitude in those windows was 0.2602 and the quiet tail measured zero. This does not validate the full mix, all output devices or listening quality.

## Reliability and trade-offs

The balance regression found on c2d3bff was real. The default Conquest test produced a ratio of 53/93 against an unchanged lower bound of 0.6. Keeping displacement history when reassigning a blocked driver and braking according to the boarding radius gave 75/81 on the same seed. All eight fresh-map balance trials stayed in range. Seven still favored the side without the player.

The original 35-session rotation had zero no-progress failures versus five before. A second seed group had seven, all outdoors. Three medical approaches stalled and one return was interrupted across both sets. All 66 scored matches ended. Four additional sandboxes reached their time limit.

| Original eight natural matches | Before | Candidate |
| --- | ---: | ---: |
| Medical dispatches | 40 | 34 |
| Revivals | 9 | 6 |
| Revivals with a ride | 7 | 4 |
| Reached treatment | 3 | 1 |
| Recovery dispatches | 29 | 22 |
| Completed recoveries | 6 | 5 |
| Lost tow connections | 7 | 0 |

The final candidate resolves the standard approach failures but still completes fewer service jobs in this sample. The [full report](reliability10b/README.md) separates demand, eligibility, starts, cancellations, failures, pending jobs and successful trips. It includes the intermediate passes and the 16-match comparison. The folders named final and extra predate the balance fix. Use balance and balanceextra for 0eaf669.

## Reproduction

Run `npm run check` in an isolated checkout. Serve the baseline on port 5193 and the candidate on 5173, or set FL_PORT to its local port. Keep hot reload off during measurements. Use Chrome and Playwright Core as in the earlier review tools. Capture tools write to their named evidence paths, so use a separate checkout when reproducing.

- Run `node tools/visual10b.mjs after` for the scene series and both self-tests. Run `node tools/gallery10b.mjs` to check decoded files and audio metadata.
- Run `node tools/crowd10b.mjs after` and `node tools/pacing10b.mjs after` in a focused desktop session. Repeat with before. The crowd isolates posing while the Oakheart run advances gameplay.
- Run `node tools/browser10b.mjs`, `node tools/turns10b.mjs`, `node tools/shadows10b.mjs` and `node tools/soak10b.mjs` sequentially after building. Use `node tools/active10b.mjs 60` for the separate active session.
- Run `npx vitest run --config tools/vitest.balance.config.ts tools/siege.sim.ts` and repeat with tools/sandbox.sim.ts. Save the simulation outputs as sim1 through sim3 in each version folder. Run `node tools/metrics10b.mjs` after collecting all data.
- See [hardware checks](MANUAL_CHECKLIST.md), [performance](PERFORMANCE.md) and [open work](NEXT_ITERATION.md) before release.

## Final build checks

On 78e9a4a, TypeScript, 584 tests in 62 files and the Vite production build passed. Both [baseline](phase10b/before/selftest.json) and [revised](phase10b/after/selftest.json) Chrome self-tests returned 39/39 on each backend. The suite steps frames and does not measure FPS. A dev reload interrupted an earlier run and two screenshots initially contained blank frames. The repeated runs used isolated servers. The gallery test decoded both sides of every pair and checked for blank images.

- [54 Castle Siege endings](phase10b/after/siege.json) on the same simulation code. The final one-line gameplay change disables an optional renderer path.
- Production smoke tests exercised dispatch, save archival and restoration, playback, rotating battles, command observation and return to play. The [four-turn run](phase10b/after/turns.json) exercised replay and reload. No new save key migration was required.
- [Eighteen quality selections](phase10b/after/shadows.txt) completed without a captured destroyed-texture or GPU validation error. [Forty-eight fast cycles](phase10b/after/soak.json) included twelve photo downloads. Heap after collection increased from 53.63 to 66.49 MiB on Oakheart and from 48.40 to 59.13 MiB on Valley. This warrants follow-up.
- The final crowd profiling tool records the actual instance flag. Its first logging pass had printed the loop setting even when the experiment was disabled. The repeated default capture and [paired experiment](phase10b/after/isolation.json) are distinct. See [performance notes](PERFORMANCE.md) for the decision to leave grouping off.

## Local history

| Commit | Scope |
| --- | --- |
| 2093f06 | Characters, animation, camp and landscape pass |
| 8d64d48 | Route and tow changes with dispatch records |
| df03c0f | Fleet shapes and driver view |
| 4b117ce | Lighting and effects |
| 6dcc8e6 | Sound, dialogue, first crowd experiment |
| ca3aab6 | Atlas and deployment |
| 3061ed0 | Version and measurement tools |
| c2d3bff and cbf1b2b | Fence and pickup checks with two rotations |
| 0eaf669 and 6ee4f94 | Corrected driver progress, braking and balance evidence |
| 78e9a4a | Gameplay candidate with original submission path restored |

Additional working-tree changes from the concurrent Atelier work are outside this comparison. No remote push or deployment was made.

## Duration and baseline caveats

[The active run](phase10b/active.json) recorded 358 samples over 3,603.491 wall seconds, spanning six matches including a partial sixth. It crossed the 30-minute mark during the third match. No page exceptions or watched GPU validation errors were captured. Headless Chrome ran WebGPU at 960 × 540, medium, 12 per side. Wall time includes transitions and periods of host contention. This was one continuous session with a midpoint observation. It started before the final vehicle, dialogue, AI and rendering edits. It is not an hour of manual play or a leak-free certification of 78e9a4a.

The pre-change workspace check recorded 569 tests passing. Repeated archive runs encountered five-second timeouts during concurrent work. The last archive run passed 568 of 569, with one timeout in editor2. Its entire file passed separately, 11 of 11, with the same timeout. The candidate passed the complete suite together. No assertions or time limits were relaxed.
