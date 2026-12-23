# Character animation validation

[Watch the comparison reel](animation/compare.mp4) · [Original contact data](animation/before/contacts.json) · [Updated contact data](animation/after/contacts.json) · [Live browser measurements](PERFORMANCE.md#character-animation-and-contact-costs)

The reference is the local game at `7891974`. A separate copy of that revision with the animation changes isolated the comparison from concurrent campaign, wardrobe, film and world changes. All captures are local, in headless desktop Chrome. No physical mobile device, touch session, audio recording or networked session was used.

## Foot motion

The probe transforms a point on the rendered sole into world space on every simulation step. It measures 3D distance between successive frames where the same foot bears weight, in millimetres per 1/30 s interval. The point is 5 cm forward of the sole origin. On the old combined shin and boot, its vertical position is reconstructed from the boot geometry. The new reference uses the actual child mesh. The metric does not read the stored lock as the measured position.

The original animation had no explicit plant flag. The baseline uses its nominal support half-cycle, `-sin(phase + side × π) > 0`. The revision uses the active support flag. Stance length and contact counts therefore differ, especially at running speeds. A transition from swing to support starts a new pair. Prone travel and flight have no ordinary weight-bearing sole. The first-person camera hides the body, so that video has no sole statistics. An airborne pose in the original clip cannot be compared directly to a later landing.

| Motion | Old mean | Old p95 | Old max | New pairs | New mean / p95 / max | New max floor gap |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Walk | 50.147 | 84.239 | 86.878 | 42 | <0.001 each | 1.366 |
| Run | 119.087 | 191.461 | 249.335 | 18 | <0.001 each | 0.386 |
| Sprint | 161.756 | 252.243 | 256.546 | 13 | <0.001 each | <0.001 |
| Brake | 33.578 | 107.915 | 107.915 | 17 | <0.001 each | <0.001 |
| Left strafe | 129.867 | 170.498 | 172.995 | 14 | <0.001 each | 0.474 |
| Right strafe | 134.961 | 171.461 | 171.662 | 17 | <0.001 each | 0.763 |
| Pivot | 15.282 | 17.280 | 17.459 | 38 | <0.001 each | 1.067 |
| Reverse | 103.045 | 240.338 | 240.338 | 12 | <0.001 each | 2.001 |
| Diagonal | 132.063 | 172.305 | 279.849 | 12 | <0.001 each | 0.432 |
| Crouch | 68.428 | 176.750 | 197.805 | 28 | <0.001 each | 1.465 |
| Uphill | 72.635 | 125.205 | 144.893 | 63 | <0.001 each | 0.178 |
| Downhill | 68.305 | 144.963 | 163.119 | 61 | <0.001 each | 0.178 |
| Ascend, per castle | 100.770 | 366.572 | 657.147 | 62 | <0.001 each | <0.001 |
| Descend, per castle | 85.634 | 363.538 | 366.854 | 63 | <0.001 each | <0.001 |

Across 995 adjacent planted pairs, including idle and reset segments, motion rounded to 0.000 mm at the reporting precision. Across 1,151 individual planted samples, the largest absolute gap to `Match.groundAt` was 2.001 mm. This is a check of specific paths, time steps and support intervals. It cannot detect a foot that lands in an implausible place, leaves support too early, crosses another foot or clips an edge with another vertex. The ground query also uses root height to choose a floor at overlaps.

## Review log

1. **Stride and starts.** The original side view showed the shin sweeping the sole along the ground. World anchors removed that drift. The first attempt still pulled a resting shoe forward as movement began. Starting midway through the existing support interval removed that hitch.
2. **Steps and rubble.** A hard reach correction could drop the hips over 20 cm in one frame. Sampling the next lower tread before touchdown reduced the change. The multi-species step test now limits the vertical change to 11 cm per 30 Hz step at 1.4 m/s. Two short rubble edges initially caused 18.55 and 14.09 mm penetration. A tighter test for ramp curvature removed those errors. The masonry test checks ten elevations, 87 loaded samples and 74 adjacent supports, with 3 mm limits on lowest-vertex error and drift.
3. **Landing.** A transition capture found 17.325 mm peak slip on landing and 5.084 mm while rising from prone. The foot now stops blending back toward the shin at the first loaded sample. Both maxima rounded to 0.000 mm on the repeat. A separate test covers leaving water.
4. **Assistance.** A tall medic missed a nearby target by up to 126 mm. Adjusting knee flexion and forward lean brought the wrist error under 0.001 mm for a level patient 0.51 m ahead. In the treatment capture the patient's root was on the floor, yet part of the model penetrated it by 286 mm. Turning the knees out, adjusting body support depth, folding cloth and stowing the prop reduced the measured penetration at the same sample to 1 mm. The [action log](animation/actions/after.json) records the actual revive event.
5. **Crowds.** A gradual reduction in detail initially drew too many high-detail bodies immediately after a camera cut. The revised lower bound on crowd density reduces that first burst. See [performance](PERFORMANCE.md#character-animation-and-contact-costs) for both the cost and remaining spikes.

## Repeatable coverage

| Scenarios | Evidence |
| --- | --- |
| 1–4. Walk, run, sprint, repeated starts and stops | [Before](animation/before/pace.webp) · [After](animation/after/pace.webp) · [First person before](animation/before/first.webp) · [First person after](animation/after/first.webp) |
| 5–8. Pivot, both strafes, reverse and diagonal travel | [Turn before](animation/before/turn.webp) · [Turn after](animation/after/turn.webp) · [Mixed movement](animation/after/movement.webp) |
| 9–10 and 13. Sloping and uneven terrain | [Before](animation/before/grade.webp) · [After](animation/after/grade.webp) · `footPlacement.test.ts` varies speed and direction on two axes for every species |
| 11–12. Stairs in both directions | [Oakheart](animation/after/oakheart.webp) · [Frostwatch](animation/after/frostwatch.webp) · [Sunstone](animation/after/sunstone.webp) each gain and lose 2.88 m |
| 14. Broken masonry and blocked travel | `footMotion.test.ts` runs actual controller and rig against raised collision boxes and a remaining wall |
| 15–17. Crouch, prone, rise, jump and landing | [Before](animation/before/movement.webp) · [After](animation/after/movement.webp) · [Telemetry](animation/after/movement.json) |
| 18–21. Ladders, vault, swim and equipment change | [Ladder](animation/actions/after-ladder.webp) · [Vault](animation/actions/after-vault.webp) · [Swim](animation/actions/after-swim.webp) · [Switch](animation/actions/after-switch.webp) |
| 22–23 and 30. Treatment, drag, carry, incapacity and recovery | [Treatment](animation/actions/after-aid.webp) · [Evacuation](animation/actions/after-carry.webp) · `secondaryMotion.test.ts` and `interactionPose.test.ts` |
| 24–26. Boarding, riding, exit | [Sidecar](animation/actions/after-sidecar.webp) · `seatMotion.test.ts` checks seat paths for 14 vehicle and variant combinations |
| 27. AI squad movement | [Before](animation/before/squad.webp) · [After](animation/after/squad.webp) · the numeric probe in this clip follows the player |
| 28–29. Warcamp, open battles and packed formation | [Browser runs](animation/after/pacing.json) include a walk through the populated camp, 6v6 through 50v50 and a separate 100-character formation |

Interaction clips pair first-person and external views of repeated inputs. Each has a counterpart named `before-` in the [actions directory](animation/actions/). The reel includes Oakheart. The other castles are available as separate clips. Free camera framing, near-plane clipping and the timing of AI decisions can vary by machine.

The original castle view revealed a separate visibility defect. A decorative stone band filled the tower from 3.30 to 3.52 m above the floor, cutting through the figure at the top of the stairs. The lower band now follows the exterior perimeter. A ray through the standing volume checks the actual scenery mesh on each castle's eighth riser. The three replays use the same rear camera as the reference. Opening the stairwell left all recorded contact statistics unchanged.

## Regression checks

The isolated original suite contained 704 tests. The first parallel baseline run had five timeouts. All 31 tests in the four affected files passed on a lower-concurrency repeat. The animation suite adds 76 cases for a total of **780 passing tests across 87 files**. The original pose checks still use their original thresholds, with the probe moved to the new boot mesh. The isolated production build also passed. The shared workspace, including parallel features, separately passed 853 tests across 96 files before the final stairwell trim correction.

After the trim correction an unrestricted parallel run exhausted Windows worker memory. The final three-worker repeat completed all 780 cases in 78.82 seconds. The shared workspace passed the 76 focused cases after the correction. Both the isolated and shared production builds passed again. The silent H.264 review export contains 1,369 frames at 30 fps, with held source frames from the 15 Hz and 12.5 Hz captures. Browser playback and sampled frames were checked separately from live performance.

The motion tests exercise 20, 30, 60 and 120 Hz sampling. A separate one-second sprint and half-second release at 60 Hz gave the following results for an uninjured rifleman. The spread in stopping distance across 20, 60 and 120 Hz was under 0.5 mm per preset.

| Preset | Time to 90% speed | Braking distance |
| --- | ---: | ---: |
| Arcade | 150 ms | 0.246 m |
| Tactical | 183 ms | 0.285 m |
| Simulation Lite | 217 ms | 0.326 m |

All eight species run the toe, step, wrist, secondary-motion and recovery probes. Four resting fall poses at both detail levels give 64 checks of the lowest visible vertex against a flat floor, bounded between −15 and +30 mm. Interaction tests measure transformed wrist points and check that an unreachable target does not stretch a limb. Carry targets can differ by about 8 mm during movement. The browser captures use representative actors. They do not exhaust every species, seat, slope and equipment combination.

## Run locally

Use the repository's Node dependencies, desktop Chrome and Playwright Core. If the browser helper is absent, install it locally with `npm install --no-save --prefix node_modules/.phase8-tools playwright-core`. Start `npm run dev -- --host 127.0.0.1 --port 5173`, then use a separate terminal.

```powershell
npm test -- --maxWorkers=3
npm run build
node tools/animation.mjs check http://127.0.0.1:5173/
node tools/animation-actions.mjs check http://127.0.0.1:5173/
node tools/animation-perf.mjs check http://127.0.0.1:5173/
```

The label selects the output folder or action prefix. Use `check` for a fresh comparison. To regenerate the two sets, serve the reference and revised games separately and run the same tools against their respective URLs with labels `before` and `after`. The optional `node tools/animation-reel.mjs` combines those sets using FFmpeg with animated WebP and drawtext support.

For each locomotion shot, the JSON beside the new WebP includes selected frames and step events. `requested` is horizontal intent, `velocity` is resolved XYZ velocity, `phase` is radians and `rate` is cycles per second. `weights` lists move, crouch, prone, lie and sprint in that order. `collision` contains body dimensions, floor height, support and planned versus actual horizontal displacement. `contacts` includes world foot targets and normals. Wrist targets are spine-local and pelvis height is root-relative. `viewsMs` is a diagnostic timer from a stepped session. Use the live profile for pacing.

## Remaining limits

These tests do not prove universal contact quality. A carried figure can intersect bulky equipment, hands cannot reach every allowed treatment distance, and a fallen body on irregular ground has no independent collision shape for each limb. The reduced model sacrifices exact foot locking. The time samples are short and unfit for thermal, battery or long-session memory conclusions. Mobile hardware, subjective controller feel and audible timing still need a human playtest.
