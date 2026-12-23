# Ironwild V5 combat validation

## What changed

The otter previously moved a loaded lead boot toward a new attack target during release. At 60 Hz in seed 3 its sole travelled 19.7 cm in a single frame at tick 1279. The corrected step starts during anticipation, predicts a reachable landing from velocity, clears the ground on a short arc, then locks through release. The gait resumes when the anchor exceeds reach. Recovery stops the hold without running the step backwards. A lab comparison can set `duel.rival.pose.before` to restore the previous behavior.

Ten consecutive rendered frames from tick 1275 to 1284 in each strip, left to right. The first row runs directly into the second.

![Before](before-boots.jpg)
![After](after-boots.jpg)

The new automated check measures the actual boot transform throughout the eight release ticks. The worst left or right **contact target** shift between consecutive planted samples in the full lab and live sweep fell from 28.47 cm to 0.92 mm per frame. This statistic excludes knockdowns. The execution layer can separately override an ankle or raise a boot, so this does not certify all visible sole contacts.

## Evidence and limits

[Inventory](inventory.json) lists 8 body profiles, 85 library clips, 14 run tracks, 9 melee tracks, 31 Protector body entries, 14 shield and combat tracks, 18 paired travel tracks, 30 KayKit tracks, 90 first-person move mappings, 48 ranged timelines and 41 duel reviews. Counts span overlapping clip banks, program cues and weapon mappings. Names do not guarantee in-game use. Ranged timelines describe cue order only.

- Fighter, Lists and FieldMelee own combat timing. MeleeMotion blends state and stance. ProtectorBody and MeleePerformance retime imported motion. MeleeResponse and MeleeTrail supply impact and trail layers.
- CharacterRig, SoldierRig and MeleeRig build poses and solve limbs. FootPlacement, FootArc and MeleeFootwork determine ground contacts. LibraryPose, MotionStyle, EarMotion and TailMotion supply shared and species-specific movement.
- The duel adds DuelGuard, RivalRig, LongswordGrip, FinishFit, Knockdown and DuelKnockout. The ranged lab adds RangeRig, IronwildV2Rig and Refinement. Viewmodel clips, WeaponTracks, FingerRig and ShotMotion cover the camera weapon.
- The [shared rig sweep](after-species.json) samples 720 frames per combination across 8 species and 4 melee weapons. It exercises guard, slash, thrust, overhead and dodge, then repeats while moving diagonally with opposite attack side. Every weapon vertex is transformed to world height. This avoided two false positives from approximating the curved sabre as a straight line. No ground penetration or grip errors above 1 cm were found in these runs. Sabre uses a kite shield and measures its weapon hand only. See [baseline](before-species.json).
- [Input matrix](presses.json) covers 4 weapons × 3 shields × 7 source phases × 7 inputs × 3 press points, 1,764 cases. Each array records 8%, 48% and 92% progress, with idle triggered immediately. Each @ value counts 120 Hz ticks from the press. Outcomes include rejected actions and expired queues. These isolated tests have no opponent and check release commitment and finite state. They do not establish that every possible interrupt was exercised.
- [Drills before](before-drills.json) and [after](after-drills.json) record cues, phase changes and peaks. Each peak array gives maximum value, zero-based raw tick and rabbit/otter phase. The harness starts after the 92-tick warmup. Lab display frames can differ because of its lead-in. [Live matrix before](before-matrix.json) and [after](after-matrix.json) aggregate observed transition counts. Recovery tuple order is contact, recovered, counter, end. Missing markers use −1. Both revisions use the current scripted inputs so added drills also run against the saved original rigs.
- 41 scripted state traces and recovery tuples matched between revisions. The six additional 28-second adaptive sessions used seeds 3 and 17 at 30, 60 and 120 Hz with randomized inputs at 6 Hz. Combined coverage reached 39 rabbit and 31 otter directed phase edges. Event counts can vary across rates because the input pulses last one caller update. Deterministic networking and equivalent trajectories across rates remain unverified.
- Grip, palm axis, wrist, elbow and knee step, root, hilt, blade, tip, body proxy and feet diagnostics sample the otter while intentionally holding the sword. Distances are metres and angles radians. The body proxy checks centreline proximity to spheres at the spine, hips, head, elbows and knees. It cannot certify finger contact or collision-free skinning. Violations record total frames and longest consecutive runs above diagnostic thresholds. These are review flags. Full mesh checks apply only to the separate shared rig sweep.
- No local terrain, network reconciliation, physical mobile or GPU performance certification follows from these CPU checks. No artistic score was assigned from test results.


## Performance

[CPU results](cpu.json) are elapsed milliseconds in Vitest. One actor updates the rival. Larger samples evaluate mixed full-detail paired poses at fixed times. Each row uses 60 samples per revision after 16 warmups, alternating revision order. Simulation, rendering and network costs are excluded. Timing varies under host load.

| Actors | Earlier median | Current median | Earlier p95 | Current p95 |
|---:|---:|---:|---:|---:|
| 1 | 0.08 | 0.069 | 0.176 | 0.107 |
| 8 | 1.287 | 0.71 | 1.56 | 0.829 |
| 32 | 3.096 | 2.706 | 3.801 | 3.35 |
| 64 | 6.185 | 5.508 | 7.097 | 6.192 |
| 100 | 9.281 | 8.775 | 9.879 | 9.315 |

### Crowded render stress

Chrome in headless mode, 1152 × 648. The stress scene uses grouped duel rigs and simple lighting on a flat plane. See [WebGL2](webgl-crowd.jpg) and [WebGPU](webgpu-crowd.jpg). Each count uses four warmups and twenty timed samples. Each sample includes simulation, pose, rendering and a deliberate GPU completion wait for measurement only. The single-visible-actor row still simulates one duel. The process runs with WebGPU and fallback support enabled. Backend names identify the renderer, with no hardware acceleration guarantee. These runs were separate and sensitive to other work on this PC.

| Visible | WebGL2 earlier median / p95 | WebGL2 current | WebGPU earlier median / p95 | WebGPU current |
|---:|---:|---:|---:|---:|
| 1 | 1.5 / 2.7 | 1.7 / 2 | 2.3 / 5.7 | 5 / 6.2 |
| 8 | 3.9 / 4.3 | 3.5 / 4 | 5.9 / 8.5 | 10.1 / 13.6 |
| 32 | 9.9 / 11.6 | 8.6 / 9.6 | 18.6 / 19.9 | 21.1 / 25.9 |
| 64 | 20.4 / 24.4 | 18.1 / 20.1 | 32.7 / 34.5 | 34.1 / 40.6 |
| 100 | 31 / 37 | 27.3 / 34.2 | 46.4 / 50.4 | 50.1 / 56 |

The 100-actor synchronized stress case exceeds a 16.67 ms frame on both backends. The WebGPU median rose in this run. A full-detail stress scene does not reproduce production distance levels or a two-fighter lab session. Measure on target hardware with production visibility, animation LOD, GPU timers and mobile power settings before considering rollout.

## Follow-up

- The prior 0.85 radian knee jump at exchange tick 292 was traced to a shortened swing and corrected with a bounded free-foot step. The blocked lunge now blends from the displayed weight. Remaining diagnostic flags and locations appear in [the matrix](../matrix.md).
- Full-body paired animation can override gait contacts. In Rabbit 01, evaluate the airborne boot separately from support-target drift. Grounded contact and garment clearance still require a skin-level review.
- CharacterRig terrain tests include gradients and 36 cm steps. ActorSnapshot tests cover delayed and reordered packets. These are subsystem checks. Ironwild duel itself runs locally on flat sand.
- Three new network cases at 30, 60 and 120 Hz pass 20 Hz RemoteActors packets through 30–140 ms synthetic delay, reordering, every seventh update dropped, and a 250 ms display buffer. They check movement, impact, reload and slot ordering. There is no connected server in these tests.

## Reproduce

Use the saved source in tmp/iwbaseline/src for comparisons. For a restored tree, reconstruct that directory from the matching working tree and the baseline files listed in the checkpoint. Use the project root as the current directory.

~~~powershell
$env:IW_AUDIT='before'
node node_modules/vitest/vitest.mjs run ironwildCoverageV5 ironwildPressV5 --maxWorkers=1
$env:IW_AUDIT='after'
$env:IW_BENCH='yes'
$env:IW_FIELD_REPORT='yes'
node node_modules/vitest/vitest.mjs run ironwildCoverageV5 ironwildPressV5 ironwildDuel ironwildProgramsV5 --maxWorkers=1
Remove-Item Env:IW_AUDIT, Env:IW_BENCH, Env:IW_FIELD_REPORT
~~~
