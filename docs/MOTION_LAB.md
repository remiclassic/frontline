# Motion lab and gameplay validation

## Universal Animation Library 1

Choose **Gameplay** in the **UAL 1 full body** menu to inspect normal movement and contact handling. Choose a named clip to loop its unarmed performance on the selected creature. [Compare the game walk](http://localhost:5173/motion.html?cast=fox&travel=walk&action=unarmed) with [the standalone walk](http://localhost:5173/motion.html?cast=fox&library=Walk_Loop).

The gameplay rig uses the simulation stride and action clocks. The library supplies forward gaits, jump phases, the roll, swimming, camp gestures and item handling. Planted soles, grips, aiming, water level, seats and the roll support plane constrain the result. Directional travel without a matching clip, special traversal, facial motion, listening ears, tails and cloth retain their game controllers. Standalone clips do not introduce new gameplay actions.

Quaternius released Universal Animation Library 1 Standard under [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). To regenerate the compact tracks, install NumPy and SciPy and run `python tools/bake_ual.py "path/to/UAL1_Standard.glb"` from the repository root. Use the in-place file because the simulation moves the character.

[December 14 animation pass](ANIMATION_DEC14.md) covers the current rig, lab controls, recordings and 50v50 performance measurements.

December 13, 2026 · [Watch the 12-second comparison](animation/motion/comparison.mp4) · [Before](animation/motion/before.json) · [After](animation/motion/after.json)

## Warcamp walk follow-up

[Watch Fern and Clover before and after](animation/warcamp/rabbit-walk.mp4) · [Measurements](animation/warcamp/rabbit-walk.json) · [Inspect the rabbit walk](http://localhost:5173/motion.html?cast=rabbit&travel=walk&action=unarmed)

The first clip follows Fern on her regular patrol. The second follows Clover crossing the avenue at the standard keyboard pace and stopping. The left side shows the first movement overhaul. The right side includes the follow-up changes to walking. Both passes use the same routes, camera offsets, simulation rate and input. The video shows every other simulation step at 30 fps.

| Peak vertical change between adjacent 60 Hz samples | First pass | Revised walk |
| --- | ---: | ---: |
| Fern, hips at 1.33 m/s | 24.1 mm | 3.9 mm |
| Fern, boot at 1.33 m/s | 31.5 mm | 22.7 mm |
| Clover, hips at 4.60 m/s | 47.8 mm | 9.2 mm |
| Clover, boot at 4.60 m/s | 51.0 mm | 29.1 mm |

The measurement covers steady travel from simulation ticks 50 through 199. It shows how sharply each pose changes, independently of the total rise and fall over a stride. Peak drift on consecutive planted samples rounded to zero in both passes. Clover's rear foot releases earlier during a run so it spends less time planted.

The shorter walk cycle follows leg proportions. The pelvis transfers weight gradually, the knee cushions the landing and the heel gathers before passing the planted foot. On the avenue the rig checks the landing and intervening pavers before lifting over a curb. Camp wrists follow the shoulder and elbow arcs, the head leads a turn and the rabbit's ears settle at different rates. The controller's travel speeds are unchanged.

To reproduce the comparison, run `node tools/warcamp-walk.mjs before path/to/starting-source` followed by `node tools/warcamp-walk.mjs after .` with the same browser and FFmpeg setup described below. The starting tree needs `play.html`, `src`, `public/portraits` and access to the project dependencies.

## Try the movement

[Watch the combat stances in a Valley test match](animation/combat-stances.mp4). The clip shows crawling fire from the side and in first person, then a standing wall brace, upward aim and a crouched peek. In a battle, press **H** to toggle prone and use **WASD** to crawl. Stand or crouch near a wall and hold **Z** or **X** to lean and brace. Aim, fire and reload normally in either stance.

Run `npm run dev` and use the server address Vite prints. These links assume port 5173.

* [Motion lab](http://localhost:5173/motion.html) opens on a sprint stop. Orbit by dragging, zoom with the wheel, pause with Space and advance one simulation step with Right Arrow. Switch on **Skeleton**. Turn on **Reduced detail** to check the cheaper pose. A URL saves the selected scenario, rate and playback speed.
* [Walk and reload](http://localhost:5173/motion.html?travel=walk&action=reload&speed=0.25) shows the feet continuing under an upper-body action. Compare a different performer without changing the movement style, or use **Character default** for each species' own motion. Some actions hold the root in place or select compatible equipment.
* [Crawl and fire](http://localhost:5173/motion.html?travel=crawl&action=fire), [brace against a wall](http://localhost:5173/motion.html?travel=idle&action=wall+aim) and [aim high from prone](http://localhost:5173/motion.html?travel=prone&action=aim+high) show the contact points and grip changes. Try **Step** to follow a single shot.
* [First-person studio](http://localhost:5173/viewmodel.html?clip=reload-moving) has a scrubber, orbit view, hand contacts, joint and finger checks, and a reduced-motion toggle. Use the lab’s **First person** link or open [crawling fire](http://localhost:5173/viewmodel.html?clip=crawl-fire) and [wall lean](http://localhost:5173/viewmodel.html?clip=wall-aim) directly.
* [Live Valley match](http://localhost:5173/review.html?scene=play&map=valley&third&rig&size=6&nowarm&clean) overlays pose measurements on the player. Append `&webgl` to force WebGL 2. Remove `&rig` for normal playback. The normal [game](http://localhost:5173/play.html) does not collect these measurements.

![Hawthorn walking with skeleton, hand targets, foot support and motion measurements](animation/motion/lab.png)

Green shows the support target and normal. Cyan marks wrist targets. Gold shows free feet and travel. The timer beside the state measures time since the last gait transition. Layers have independent weights and may sum to more than one. The lab times the selected rig's pose update. The live HUD times the whole actor view update, including the distant actors. Neither is a GPU frame time.

## Findings and changes

The starting build already had a joint hierarchy, a distance-driven stride and planted foot IK. The clearest remaining failure happened **between** plants. Releasing sprint or reversing during a swing could leave both feet unloaded after the body had nearly stopped. Looking only at drift during a plant concealed that problem.

| Area | What changed |
| --- | --- |
| Controller and gait | `FootMotion` divides a reversal at zero velocity so braking and accelerating consume the correct portions of a frame. `Gait` uses collision-resolved travel and filters changes in world velocity before resolving them into character space. The same distance clock drives diagonal travel, pivots and the two legs. |
| Ground contact | `FootPlacement` shortens interrupted steps, restores support after a stop, separates lateral foot lanes, checks tread edges and releases missing ground. The rig shifts and compresses the pelvis before leg IK. On moving supports, the foot anchor follows the platform transform. |
| Hands and torso | `ActionLayers` samples shared, time-normalized tracks with separate hand weights. `InteractionPose` follows live sockets, door handles and other targets. Changes in gear and interrupted actions retarget from the current pose. Lower-body phase keeps advancing. `SeatMotion` and `CasualtyMotion` preserve the visible transform as attachments change. |
| Impacts and replay | `BodyReaction` uses event age and impact direction for torso, pelvis and head recovery. During collapse, eight limb segments swing under gravity in steps of at most 1/120 s and settle into the terrain-aligned downed pose. Knockback is visual and bounded by the character's existing gameplay volume. There are no separate collision bodies for each bone. `BattleFilm` retains action, equipment, air and hit state for replay. |
| Camera and hands | `CameraSweep` accounts for the near plane, pulls in promptly at obstructions and eases back with separate thresholds. The viewmodel uses angular rates, equipment reach, movement, landing and action phase. Visual inertia and impact offsets leave gameplay aim unchanged. |
| AI and residents | Small separation pushes no longer turn a bot away from its route. Wall slides can redirect it. Shortest-arc turns and measured travel feed the pose. Residents brake at stops, take conversational turns, look toward visitors, handle props and sit on benches. Species response curves drive shoulder loading, ear movement, gaze and tail timing. |
| Animation cost | The player and nearby combatants within 12 m take priority. Outside the protected set, idle poses can update at 24 or 15 Hz and distant animation at 20 or 12 Hz. Culling leaves the simulation clock running. Far actors use shared geometry, cheaper secondary motion and time-based blending. |

The studio offers the eight roster bodies and Rowan. Bear and wolf are movement styles on those bodies. The saddled pack wolf is a studio prototype for rider and paw contacts. Live transport uses the game's existing vehicles, mounts and Colossus surfaces. The studio drives real pose code with controlled inputs. Its mock terrain, moving deck, door and vehicle sequences do not replace playthroughs of every map.

## Read the comparison

Both sides use the actual workspace source from their respective passes, including the edits already present at the start. A scripted 6v6 Valley match uses seed 93, identical inputs and a fixed 30 Hz step in Chrome WebGL 2. Each segment lasts four seconds. The first follows a curved sprint, braking, diagonal travel, strafing and a pivot. The second follows an aimed strafe, reload, forward and backward travel, jump and landing. The third repeats the second input sequence in first person.

| Grounded player measurement | Before | After |
| --- | ---: | ---: |
| Longest low-speed gap during the sprint and pivot | 133 ms | 33 ms |
| Consecutive planted-foot samples during the sprint and pivot | 68 | 82 |
| Longest low-speed gap during the moving action | 0 ms | 0 ms |
| Consecutive planted-foot samples during the moving action | 75 | 76 |

The gap counts uninterrupted time with neither sole planted at speeds up to 2.4 m/s. Slip measures the 3D change in the same boot's rendered reference point on consecutive planted frames. It rounded to 0.0000 mm in both recordings. This says nothing about a free foot crossing the ground or whether a step looks natural. Inspect the video alongside the measurements. First person has no visible foot samples. In the lab, moving surfaces use platform-relative coordinates.

The separate `supportTransfer` regression runs eight builds through repeated diagonal stops and crouched pivots on a slope at 20, 30, 60 and 120 Hz. It checks the rendered boot and requires a support gap below 75 ms, planted drift below 3 mm and ground error below 3 mm. It also exercises lateral stairs, interrupted support and reversal timing.

## Validation and limits

All 1,568 tests in 163 files passed after the Warcamp walk follow-up. TypeScript and the production build passed in a separate output folder. The build reported seven missing files under `Trailers`. Those promotional assets were absent before the work began and will be absent from a clean build. The existing `dist` directory was left in place.

Chrome exercised keyboard, mouse and emulated 844 × 390 touch input on both APIs. Checks included simultaneous sprint and look, stopping, changing stance and perspective, jumping, dodging, aiming during a strafe, moving through a reload and switching equipment. The studio smoke test stepped through each menu independently on both backends, covering 26 locomotion choices, 41 action choices, 12 style choices including the default, 9 performers and 104 items. This does not exhaust all combinations.

### Desktop frame pacing

[Final measurements](animation/motion-final/pacing.json) cover 22 live samples in headless Chrome 159 on an RTX 4070 Laptop GPU at 960 × 540, medium quality. Each ran for about 2.2 seconds with the explicit prewarm step disabled. Values below are mean animation frames per second, excluding loading. The 100-character formation holds AI decisions to isolate rendering and pose work. The Valley matches run the AI.

| Scene | WebGPU | WebGL 2 |
| --- | ---: | ---: |
| Valley 6v6 | 171.6 | 182.0 |
| Valley 12v12 | 158.8 | 157.5 |
| Valley 20v20 | 140.7 | 144.3 |
| Valley 32v32 | 119.3 | 135.7 |
| Valley 50v50 | 113.9 | 113.4 |
| 100-character formation | 198.8 | 198.8 |
| Warcamp, early walk | 43.6 | 101.2 |
| Warcamp, warmed 10-second walk | 135.0 | 123.6 |

At 50v50, the 95th percentile frame interval was 12.5 ms on both APIs. Actor views took 2.59 ms on WebGPU and 2.85 ms on WebGL 2 on average. The JSON also includes siege, interior, fleet and debris scenes. The [longer Warcamp walk](animation/motion-warm/pacing.json) used normal startup and waited six seconds before input. Its longest frame intervals were 112.4 ms on WebGPU and 25 ms on WebGL 2. A visible hitch remains possible on WebGPU. An [earlier run](animation/motion-current/pacing.json) and [earlier warmed sample](animation/motion-current/warcamp-warm.json) show run-to-run variability.

These figures describe short runs on one desktop GPU. They do not establish sustained frame rates on a physical phone or account for mobile thermal throttling. Long sessions and visual review of all terrain, prop and character combinations remain open.

## Repeat the checks

Run commands from the project root. Browser scripts use Chrome and `playwright-core` from the project or its local `.phase8-tools` installation. The capture requires FFmpeg with H.264 and text filters. The performance script uses a running dev server. The other browser scripts start their own.

```sh
npm test -- --maxWorkers=3
npm run build -- --outDir node_modules/.motion-build
node tools/motion-lab.mjs
node tools/animation-input.mjs
node tools/animation-input.mjs --gpu
node tools/animation-perf.mjs local-run http://localhost:5173/
```

For the longer Warcamp run in PowerShell, set `$env:ANIM_SCENE='warcamp'` and run `node tools/animation-perf.mjs local-warm http://localhost:5173/ --warm`. Clear that environment variable to return to all scenes.

To replace the comparison, use a separate copy of the starting source with `src`, `review.html`, `public/portraits` and access to its dependencies. Keep the intermediate videos under `node_modules/.motion-review` between passes. The second command combines the two captures in `docs/animation/motion`.

```sh
node tools/motion-review.mjs before path/to/starting-tree
node tools/motion-review.mjs after .
```
