# Rabbit sword and shield review

[Lab](http://127.0.0.1:5298/ironwild.html?duel&combo=combo&view=Side) · [Before and after at 60 fps](combo.mp4) · [Half](half.mp4) · [Quarter](quarter.mp4) · [Impact close-up](109.jpg)

The left panel uses the previous cut keys and boot lift and the right uses the revised ones, with identical scripted inputs. The upper row shows the side camera and the lower row shows hands. WebGL2 lab capture, silent. File names for stills use zero-based simulation ticks and the video labels use one-based frames.

## Backlog and evidence

- High, rabbit sabre, third release. Replay the combo and step through frames 107–117. The hilt covered 27.3 cm during one 60 Hz tick near impact and the edge still appeared well above the spark burst in frame 110. Chest turn, compression and extension peaked together. Redistributed those keys and brought the blade down earlier on a second pass. Maximum world hilt step fell to 19.6 cm. The edge now overlaps the burst in the side view. The follow-through still clears sand in the axial tip sample, with the low point rising from 6.2 to 8.7 cm. This sample does not prove full mesh clearance. No gameplay changes.
- Medium, rabbit, third recovery. The gait stalled near 60% swing progress after the lunge. Its rear boot remained raised about 5 cm for several frames before a second step. The [low-angle before](foot-before.jpg) and [after](foot.jpg) show the new heel descent at frame 120. The lead anchor remains planted while the moving foot brushes down to under 5 mm before its return. The step still has some horizontal travel during touchdown. Check against uneven ground before considering a wider rollout.
- Shared arena rigs, all eight class bodies. The 60 Hz three-strike previews in tests/arenaWrist.test.ts showed peak palm rotations of 0.530–0.556 radians per tick, with no samples above 0.7. Maximum grip center error under 1 mm and grip-axis misalignment under 0.001 radian. Kept the existing solver. This checks shared arena grips, not forearm pronation, finger penetration or a visual pass on every species.
- Screened the rabbit's hand centers across 14 scripted drill runs before changes. No separation above 1 cm in combo, parry, block, bash, fall, left, right, hitguard, break, hitreturn, hitdodge, run, brace or circle. Rendered representative frames for combo, parry, bash and fall in before.jpg. Further interruption, opposite-angle and species review remains open.

Run node node_modules/vitest/vitest.mjs run arenaWrist for the two new regression checks. The existing ironwildShield, arenaCombo and ironwildDuel suites also passed in this workspace. Art review is provisional. No overall approval or score based on a single camera pair. Recover original cuts from tmp/rabbitpre/IronwildShield.js in the workspace. Capture harness tmp/rabfilm.mjs.

## Species review

[Longsword](longsword.jpg) · [Sabre](sabre.jpg) · [Axe](axe.jpg) · [Maul](maul.jpg) · [Ground measurements](floor.csv)

Each sheet has six key poses per class body, covering idle, first windup, each release, and third recovery. Captured in the lab scene with the standard MeleeRig preview, no shield, at a fixed world origin. These are standard arena combos, separate from the custom duel guard and rival. Reviewed 192 rendered poses. Weapon clearance was measured from every weapon vertex over 330 ticks at 60 Hz per pairing. No below-ground frames on flat terrain. Squirrel had the closest clearance, 12.2 cm with axe. The exercise does not cover moving terrain, reactions, executions or live interruptions.

- Squirrel and owl have the smallest axe and maul clearance. The squirrel tail rises behind the backswing, especially axe windup. Review the rear silhouette in motion for overlap.
- Fox and otter tails extend away from the stance at first release. The forward lean reads clearly from the side. The visible arc is similar across bodies and would benefit from more species variation.
- Stag antlers approach the top of the crop. The sabre cuts remain readable. Check tall cast framing before using fixed cameras to judge overhead moves.
- Badger and beaver retain a wide torso silhouette. The long weapon shafts can obscure the far wrist from the side. A reverse view is needed for finger clearance.
- Rabbit and owl show the support arm clearly on the maul's second release. The axe head is outside the left edge of the idle crop on several bodies. The vertex check still includes it.

No shared renderer changes made here. New regression test also checks the early recovery touchdown. Original guard source in tmp/rabbitpre/IronwildGuard.js. Capture harness tmp/rabspecies.mjs.
