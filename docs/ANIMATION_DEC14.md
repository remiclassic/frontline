# FRONTLINE animation review

14 December 2026

[Valley match](animation/dec14/comparison.mp4) · [Footwork at normal and quarter speed](animation/dec14/stride.mp4) · [First person](animation/dec14/first-person.mp4) · [Warcamp performances](animation/dec14/performances.mp4)

Start with the footwork reel at 4.4 seconds. Watch Acorn’s free boot as it clears a step, then compare the next weight transfer. In the Valley recording, watch how the legs separate during the reversal around 1.9 seconds. For close-up grip changes, watch the first-person reel or pause the lab during Timber’s reload.

| Timber’s hand transfer | Wisp’s field signal |
| --- | --- |
| ![Timber carrying the detached insert during a moving reload](animation/dec14/timber.png) | ![Wisp raising the free glove while the other stays attached](animation/dec14/rally.png) |

## Using the lab

Run `npm run dev` and use the address Vite prints. In a match, press **F3** to display the debug menu and **F4** to pause the match and open the lab. These links assume the default port.

* [Steps](http://localhost:5173/motion.html?cast=squirrel&travel=stairs&speed=0.25), [rough ground](http://localhost:5173/motion.html?cast=badger&travel=cobbles) and [deck motion](http://localhost:5173/motion.html?action=moving+deck) exercise the production pose solver on controlled surfaces.
* [Timber’s moving reload](http://localhost:5173/motion.html?cast=beaver&travel=back+left&action=reload&item=lmg&speed=0.25), [a field signal](http://localhost:5173/motion.html?cast=owl&travel=idle&action=field+rally) and [a fall and recovery](http://localhost:5173/motion.html?cast=rabbit&travel=idle&action=incapacitated&speed=0.25) show the upper-body layers. Frame the hands to inspect the wrists. Pink shows the attachment, cyan the wrist. The error meter excludes deliberately released hands from its peak.
* Drag to orbit, scroll to zoom, use Space to pause and Right Arrow to step. Pace changes travel speed. Playback speed changes the viewing rate. **Before / after** opens the recordings with independent speed and frame controls. **First person** opens the corresponding studio track where one exists. Social actions have an external view.
* In Warcamp, press **G** and choose **More** for the second page of gestures. In a match, open the pack with **Backspace** and choose **Rally**. Local squad members can respond.

The lab offers 30 travel choices, 59 actions, 12 style choices, 9 performers and 104 items. Selections are independent where the activity permits. For example, a seat holds the root in place and a melee preview selects a compatible item. Cycling the selectors checks that each choice loads. It does not exercise every possible combination.

## Audit and animation decisions

The starting build already had a shared skeleton, foot locks, motion layers, medical and seat transitions, and a lab. Drift while the foot was locked was already close to zero. The conspicuous problems occurred during the free step, at stair edges, on lateral reversals and as a fall interrupted the stride. The original fists were part of the forearm. A correct elbow target could still leave an unconvincing grip. Several distinct props also shared a default third-person silhouette.

I sampled the [first reference](https://youtu.be/C0ly561bKkA) for the order of the glance, shoulder turn and held pose, and the [second](https://youtu.be/6u0YZrjZIdo) for short follow-through around a stable screen centre. [Riot’s design article](https://playvalorant.com/en-gb/news/dev/how-the-valorant-arsenal-was-built/) informed the use of distinct silhouettes and readable timing. All new curves, joints and glove geometry were made for FRONTLINE.

* **Stride and contact.** The collision-resolved gait drives the heel arc, knee drive, toe roll, opposite shoulder and equipment tracks. Terrain checks look ahead along the free foot’s route. The solver banks the pelvis and adapts the swing to leg length and tread height.
* **Hands and equipment.** Nearby characters use separate wrist frames and 11 bones per weighted glove, with independent digit curls. The support contact adjusts to arm span and prone posture. The detachable part follows a reachable hand during the exchange. Camera-space tracks have independent poses and family timing. Their phase comes from the same action state as the external rig.
* **Weight and expression.** The coat, suspended belt gear and pack can settle at different rates on the field rig. Warcamp keeps its recolourable resident costumes and prop joints. Species-specific posture, overlapping ear and tail movement, gaze, fingers and a close-up jaw morph support social gestures. Rowan retains his own face.
* **Physical reactions.** The rig carries the previous pose into directional collapse, then settles and pushes back up. Gravity, contact corrections and a local support plane constrain the limbs. The rig leaves game collision volumes, medical rules and occupancy authoritative. Seats use rider-space hand targets and handovers between stations.
* **Runtime.** The standard battle world and AI run in 1/60 s ticks, with up to three ticks after a late frame. Camera and input deltas are consumed once per displayed frame. Local movement and special modes retain their controllers. The local actor stays detailed. Lower detail uses baked fists, single-piece clothes and simpler foot and face work. Shared rigid pieces stay in the actor batch.
* **Playback.** BattleFilm and `RemoteActors` share typed snapshots. Each snapshot uses 79 float32 values per actor, a fixed roster and shared equipment definitions. The 12-frame buffer accepts reordered samples and interpolates orientation and stride, then changes discrete actions at their timestamps. Transport, clock synchronization, vehicle transform delivery and bandwidth compression remain future work.

## What the recordings establish

The three comparisons use the workspace at the start of the pass and the revised implementation. They include local edits that were already present. The performance reel shows the new work only. It covers 15 of 16 social gestures across eight species and Rowan. Sitting is available in the lab.

The [before](animation/dec14/before.json) and [after](animation/dec14/after.json) traces use the same seed 93, 6v6 Valley scene, camera plan and 30 Hz inputs in Chrome WebGL 2. The later recording uses the revised world clock. The Valley capture predates the final pack separation and recovery refinements.

| Rendered boot measurement | Before | Revised |
| --- | ---: | ---: |
| Consecutive planted samples, sprint and pivot | 78 | 80 |
| Consecutive planted samples, moving action | 68 | 71 |
| Peak displacement between consecutive locked samples | 0.0000 mm | 0.0000 mm |
| Longest low-speed gap without a lock, sprint and pivot | 33 ms | 33 ms |
| Longest low-speed gap without a lock, moving action | 0 ms | 33 ms |

That last gap is one recorded frame. A planted sample excludes the free step. It cannot establish that there is no apparent sliding during a handoff. In separate controlled 60 Hz sweeps, the largest one-frame change in boot height on a 36 cm step fell from 373 to 96 mm climbing and 323 to 96 mm descending. A 1.6 m/s strafe fell from 73 to 19 mm. The recovery test measures the actual boot vertices on level ground over eight builds, two orientations and three starting states.

## Frame pacing

[Final measurements](animation/dec14-final/pacing.json) · [Earlier development run](animation/dec14/pacing.json)

Chrome 159 on a GeForce RTX 4070 Laptop GPU, 960 × 540, medium quality, dynamic resolution disabled. Each scene settles for six seconds before setup and one more second before a ten-second live sample. The battle has 50 soldiers per team and active AI. The crowd stresses visibility with 100 actors concentrated near the camera and tactical decisions held. Actor time includes the complete entity view update.

| Scene | Renderer | Mean FPS | 95th percentile interval | Longest interval | Mean actor CPU |
| --- | --- | ---: | ---: | ---: | ---: |
| Valley 50v50 | WebGPU | 68.3 | 25.0 ms | 41.7 ms | 4.93 ms |
| Valley 50v50 | WebGL 2 | 75.8 | 21.1 ms | 54.2 ms | 4.42 ms |
| Packed formation | WebGPU | 120.6 | 12.5 ms | 20.8 ms | 2.30 ms |
| Packed formation | WebGL 2 | 108.6 | 16.6 ms | 25.3 ms | 2.45 ms |

The average battle rate cleared 60 FPS. The slowest frames missed a 16.7 ms budget. The earlier 79.0 and 93.7 FPS runs preceded the final gear work. Background activity and the number of visible actors varied between runs. These samples cannot isolate the cost of a single feature.

## Reproduction and limits

The production build and TypeScript check passed. The build reported seven missing optional promotional files under `Trailers`. All four motion reels were present in the production output and played in the built lab on WebGPU and WebGL 2.

The full test run passed 1,973 of 1,976 tests. Sunstone’s rooftop rescue, Bell Patrol movement and a fortress rendering test failed while the workspace was changing. A follow-up trace showed a medic waiting in a combat state after reviving a rooftop patient. The ladder now responds to a ground-level follow or regroup order once the patient is clear. I reran all three affected files alongside the related fortress tests on the updated tree. All 33 passed in that run. The separate six-file movement and rescue run passed all 57 tests.

The browser scripts use local Chrome and Playwright Core. Recording also requires FFmpeg. Run the following from the project root, substituting a saved starting tree for `path/to/start`. Use the current Vite address for scripts that take a server URL. Recording commands replace their respective outputs.

```powershell
npm.cmd test -- --maxWorkers=5
npm.cmd run build
node tools/motion-lab.mjs
node tools/animation-input.mjs
node tools/animation-input.mjs --gpu
node tools/pose-review.mjs http://localhost:5173/ --movies
node tools/motion-review.mjs before path/to/start dec14
node tools/motion-review.mjs after . dec14
node tools/stride-review.mjs path/to/start
node tools/first-person-review.mjs path/to/start
node tools/performance-reel.mjs
$env:ANIM_SIZE='50'
$env:ANIM_SCENE='battle crowd'
node tools/animation-perf.mjs dec14-final http://localhost:5173/ --warm
```

Desktop and emulated 844 × 390 touch input ran on both renderers. No physical phone or tablet was measured. Hand checks cover socket alignment, selected digit paths and sampled poses. They cannot guarantee clearance across every costume, item, terrain edge or moving platform. Some inherited interactions still use generic targets, and the fall model has no independent collision body for each bone. The result combines authored curves, linked rigid pieces, skinning and procedural corrections. It still needs art review on target devices and in individual maps before visual sign-off.
