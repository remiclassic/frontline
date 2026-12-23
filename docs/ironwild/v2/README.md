# Ironwild Motion V2 • Rabbit field study

Open /ironwild.html?v=2 on the local development server. The original /ironwild.html lab is still available. V2 has no production entry point. The lab simulates inputs and target responses locally. It sends no match or damage events.

[All five studies](field.mp4) · [Half speed](half.mp4) · [Production left and V2 right](F.mp4)

| Study | Watch for |
|---|---|
| [A · Rifle patrol](A.mp4) | Acceleration from walk to sprint, brake, shoulder, burst, exchange magazine, walk away |
| [B · Tactical movement](B.mp4) | Two lateral passes with bursts, retreat, crouch, reload and sprint |
| [C · Reactive combat](C.mp4) | Stop, turn, fire, dodge, recover and reload |
| [D · Bow combat](D.mp4) | Draw while moving, strafe, release, reposition and draw again |
| [E · Mixed combat](E.mp4) | Sprint, equip sabre, three attacks, dodge, return to rifle |

Select Take control to use WASD, Shift, Alt, C, Q/E, R, X and Space. Hold the right mouse button to aim and drag to turn. Fire with the left button. Hold and release to shoot a bow. Touch buttons appear in free control. Drag in Orbit to inspect. Use the direction menu with walk, jog, run or sprint. The left lane has stairs and the right lane has a ramp. Crates block travel.

Pause and use the frame buttons. Change the source or individual overrides without leaving the current frame. A cue override takes priority over its category, then the main source. Clear overrides restores inheritance. Select Production to disable the V2 grip, ear and posture treatment. Bow falls back to V1. Sole markers show green below 25 mm. Gold marks the rendered wrist and the dark centre marks the requested grip. The IK toggle removes V2 grip refinement while leaving the base rig functional.

## Preservation and decisions

[Pre-change inventory](baseline.json) indexes 85 shared motion entries, 14 directional run tracks, 9 melee takes, 14 protector takes, 90 viewmodel mappings and 139 KayKit medium entries including repeated reference poses. It records hashes and exports for 616 candidate source files. This is a source scan and table inventory, not an exhaustive authored transition graph.

| Category | Existing and Quaternius | KayKit | V2 choice |
|---|---|---|---|
| Travel | Existing stride controller and planted legs. Walk_Loop for isolated comparison | Walking, running, lateral and held-weapon references | Keep controller distance and ground solve. Use sampled elbow directions and speed-dependent upper-body posture |
| Crouch | Existing Crouch_Fwd_Loop and Crouch_Idle_Loop | Sneaking and Crouching | Keep legs, lower the visible pelvis to actual supporting boot geometry, leave controller position unchanged |
| Aim and fire | Existing grips and pistol takes | One- and two-handed aiming and shooting | Retain weapon sockets. Add shoulder turn, support elbow guidance, kick and ear response |
| Reload | Existing moving magazine and support-hand path where the model supports it. Pistol_Reload for comparison | One- and two-handed reload poses | Keep the weapon-specific exchange and clock. Turn torso and lift the head clear of the sight |
| Bow | V1 grip and string. No production equivalent | Draw, aiming idle and release | Keep V1 prop and timing, add movement and torso tension |
| Melee and swaps | Existing field sabre, sword clips and swap system | No replacement | Reuse the field combo and keep V1 shield combat separate |

The source selector uses approximate, unarmed reference poses. KayKit uses 30 sampled limb-direction tracks from the supplied archive. Reference poses do not retarget every bone or reproduce source root motion. Quaternius uses available shared clips, including pistol and walk proxies where there is no exact match. V1 uses the earlier range grip over the shared moving rig. No existing animation asset was replaced. Direct Zelda footage review remains outstanding.

## Measurements and limits

134 tests passed in 22 targeted suites. The V2 tests compare all five simulation traces and check free input and moving crouch clearance. WebGL2 and WebGPU browser checks covered playback and source switching. WebGL2 recordings use 60 Hz stepping sampled at 30 fps. Frames are silent. TypeScript passed for the existing typed project. Development JS is exercised by browser and runtime tests.

[CPU measurements](bench.json) in milliseconds per batch of full-detail lab actors. The run covered the early patrol, with 20 warm-up steps and 120 measured steps. It includes movement, pose and world transforms and excludes drawing. Production denotes the original pose path in the same lab harness. It runs first, so treat small differences as inconclusive.

| Actors | Production mean | V2 mean | Production p95 | V2 p95 |
|---:|---:|---:|---:|---:|
| 1 | 0.18 | 0.18 | 0.4 | 0.3 |
| 8 | 0.57 | 0.42 | 1.0 | 0.8 |
| 32 | 2.47 | 2.50 | 4.4 | 4.6 |
| 64 | 5.20 | 5.30 | 8.1 | 8.4 |
| 100 | 6.95 | 7.83 | 9.6 | 11.7 |

[Contact samples](contact.json) measure 3D boot-origin travel across consecutive frames with the lowest mesh vertex below 28 mm, including rolling feet. The baseline crouch had no qualifying pairs. V2 averaged 7.49 mm per qualifying crouch step at 60 Hz. Five inspected support clearances dropped from roughly 29–48 mm to 3–4 mm. Additional horizontal stance correction needs further review. Wrist error measures the requested IK target, not fingertip or trigger contact.

Remaining work includes physical mobile and live multiplayer validation, full-crowd GPU and LOD profiling, detailed finger fit across the full arsenal, and inspection of tight turns near props. Only the seven V1 selectable guns are exposed. Targets and obstacles use simplified lab checks. Free input and reload timing are for animation review and do not establish combat parity with a network match. The two source previews and the main rig intentionally run at local-player quality.
