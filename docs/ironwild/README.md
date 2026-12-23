# Ironwild Motion V1 • Rabbit review

[Compare](comparison.mp4) · [Quarter speed](quarter.mp4) · [Orbit](orbit.mp4) · [Poses](poses.jpg)

Open /ironwild.html on the development server or choose Ironwild combat from the motion lab. Select Original to roll back. In normal development play, add ironwild=1 to the query to opt in. Omit it to keep the original. The lab is outside the Vite production inputs. No deployment.

## Scope and review

The medic rabbit uses the actual Lists Fighter, MeleeRig, IK, cape, ears, weapon mesh and trail against an otter. The recordings use a controlled grid, fixed simulation steps and a silent camera. They are not live match footage. The orbit hides the opponent for a clear silhouette. The dummy still receives contact. During release the amber fan samples the simulation hit predicate. Green dots indicate sole origins below 4 cm and red indicates lift. The outer arc is a reach guide.

Watch the change from a high opening wrist to a low reverse and then a steeper finishing cut. At the side angle the forearm and shield overlap on contact. Review the shield clearance from the front and compare the shoulder turn on the return before expanding the set. The second cut and the finisher still read similarly at full extension. Try a wider elbow on the return and a longer low catch on the finish. Check interruption and clipping on other proportions before approving.

## Runtime audit

- Fighter owns windup, release, recovery, buffered attacks, contact and damage. The new code reads that clock. It does not change root displacement, hit windows, network messages, camera or simulation time.
- MeleeMotion snapshots the previous pose on interruption. Ironwild.ts adds three authored five-key shoulder-space curves, a phase layer and support transfer before the existing limb solve. MeleeRig constrains hilt displacement before solving arm reach and aligning the blade. These are rig controls layered over existing skeletal tracks. No new baked bone library or GPU skinning path was added.
- Existing Gait, MeleeFootwork, SoldierRig and creature layers handle locomotion, contact, procedural limbs and species motion. Existing first-person and reduced-motion routes retain the original poses. The development override applies to shielded sabres on the shared rig, including other species selected for inspection. Only the rabbit was tuned.
- [Runtime inventory](inventory.json) lists 85 shared motion entries, 14 directional run tracks, 9 melee tracks, 14 protector tracks and 90 viewmodel mappings. It covers those runtime tables. It excludes bespoke procedural actions, other asset files and cinematics.
- The Lists weapon choices are sabre, longsword, axe and maul. Shields require sabre. Other weapon selections show their baseline. No new combat categories have been introduced.

## KayKit 1.1 reference

Read the medium CombatRanged GLB directly from the supplied archive. End samples below are hand-slot translations relative to the head node in scene axes, after composing parent transforms. Values are reference measurements, not offsets to paste into Frontline.

| Clip | Left xyz | Right xyz |
|---|---|---|
| Ranged_1H_Aiming | .574, -.473, -.395 | -.267, -.226, .559 |
| Ranged_2H_Aiming | -.133, -.162, .476 | -.426, -.248, -.009 |
| Ranged_Bow_Draw and Ranged_Bow_Aiming_Idle | -.020, -.190, .944 | -.248, -.125, .209 |

For the rifle, place the rear hand near the shoulder and let the fore-end determine support reach. For the bow, carry the forward arm farther out and draw the string hand near the cheek. The draw ends at the same socket positions as the aiming idle. No KayKit assets were installed. Direct review of Zelda footage remains outstanding.

## Verification

TypeScript passed. 100 arena, melee and Ironwild tests passed. The new tests compare damage, stamina, phase, displacement, reduced motion and per-frame hilt continuity. The live server authority, motion, delta and duel suites passed 19 tests. No two-client session was run. [Recorded frames](frames.json) show three hits for both versions with HP 100 → 77 → 54 → 31.

Headless Chrome rendered frame 49 on WebGPU and WebGL2 in a touch-emulated browser. Only the WebGL2 run used touch emulation. Real mobile thermals, GPU time, live latency and large-match frame rates remain unmeasured.

| Actors | Original mean ms | V1 mean ms | Original p95 ms | V1 p95 ms |
|---:|---:|---:|---:|---:|
| 1 | .32 | .29 | .50 | .50 |
| 8 | 1.50 | 1.30 | 2.30 | 2.10 |
| 32 | 6.64 | 7.49 | 8.20 | 9.90 |
| 64 | 11.67 | 11.55 | 14.50 | 13.80 |
| 100 | 18.11 | 18.50 | 22.40 | 22.80 |

[Raw run](study.json) from tools/ironwild-review.mjs. Each case measures 140 full-quality CPU ticks and world matrix updates after 20 startup ticks, excluding simulation and drawing. The baseline runs first. Browser smoke testing overlapped this run, so small differences are inconclusive. At 100 actors both versions exceed a 16.7 ms frame budget on this run. Profile visibility and distance throttling in a real match before drawing conclusions about shipping performance.

Expansion to other weapon sets, dedicated species layers, firearm and bow choreography, feedback, crowd optimization and multiplayer device validation remain pending visual review.
