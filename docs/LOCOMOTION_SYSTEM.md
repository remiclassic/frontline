# Locomotion and ground contact

For the December 2026 changes, see [Motion lab and gameplay validation](MOTION_LAB.md). It covers interrupted steps, action blending, the camera, the Warcamp and the latest [matched gameplay capture](animation/motion/comparison.mp4). The earlier recordings below document the original move to planted feet.

The unit of movement is a metre. One cycle of `Soldier.walkPhase` spans two steps. The player, AI and Warcamp all use the same `Gait` class. The controller owns displacement. No render pose writes back to the controller, collision volume, navigation or damage model.

## What caused the slide

At `7891974`, several systems advanced phase independently. A speed-scaled sine moved the lower leg around a moving root. Even when the old phase tracked distance, the backwards velocity of the boot matched the ground only briefly. Strafing could move a foot sideways through its entire nominal support interval. Turning rotated both feet around the root. The toe shared a transform with the shin. Terrain-only height queries missed elevated collision surfaces. Camp footsteps had a separate distance counter.

The old [pace recording](animation/before/pace.webp) shows the effect in profile. During the run, the old sole reference moved an average of 119.087 mm between successive nominal stance samples at 30 Hz. The [turn recording](animation/before/turn.webp) illustrates the same issue under lateral travel.

## From controls to a pose

1. `src/sim/FootMotion.ts` converts requested world velocity into velocity and integrated displacement. Forward response, reversal and braking have different rates, scaled by the match preset. Grade slows movement only on bare terrain. A floor over a hill uses its own surface.
2. `PlayerController.integrateFoot` breaks travel into intervals of at most 22 cm or 40 ms. Each interval resolves walls, steps, vertical motion and head clearance. The controller checks the full horizontal footprint before standing. `clipFootMotion` removes velocity into the obstruction while preserving tangential motion. AI uses the same response and collision projection, including indoor approaches.
3. A player samples the result immediately. `Match` brackets the AI movement paths with `gait.begin` and `gait.finish`. `CampActor.tick` samples the resident's new position. A spawn resets phase. A large discontinuity invalidates old contacts. Moving a camera has no effect on travel distance.
4. `Gait.step` rotates actual velocity into forward and lateral components. The normalised signed pair drives continuous diagonal, sideways and reverse movement. Forward and side acceleration, turn rate, fall speed and landing impulse feed the additive layers. Requested velocity remains available to the diagnostic capture.
5. `FootPlacement` chooses support, swing and rest targets. `SoldierRig` solves the hips, legs and soles, then the torso, interaction sockets and arms. The nearby shoe mesh has its own ankle transform. `CharacterRig` adds species-specific motion. The view model uses the same displacement phase and its own camera space.

### Integration and cadence

For constant target velocity `u`, initial velocity `v`, response `k` and step `dt`, set `a = 1 - exp(-k dt)`. The next velocity is `v + (u - v) a`. The displacement is `u dt + (v - u) a / k`. Integrating through the frame keeps the braking distance stable when the refresh rate changes.

On level ground the base stride in metres is `1.03 + 0.218 min(speed, 7.75)`. Lateral travel shortens it by up to 14 percent and reversing by up to 9.5 percent. Crouching, crawling and steps use shorter cycles. The length is filtered during transitions. Advance phase by `2π × horizontal distance / stride`. Rate is in cycles per second. Phase zero is right touchdown, π is left touchdown. Support shortens from 54 percent toward 29 percent of the cycle with speed. There can be double support during walking and a flight interval during a sprint.

Below 0.045 m/s, phase holds and the last swinging foot settles. After a sustained stop the new cycle begins near mid-support, with the loaded foot already under the body. Crossing a half-cycle fires one contact edge. Warps, vehicles, flight and incapacity suppress normal step events. Ascending a ladder uses rung crossings. Swimming uses alternating stroke crossings, with splashes suppressed while floating.

## State priority and blending

| Condition, highest first | Result | Exit |
| --- | --- | --- |
| Down, dead or knocked over | Release foot locks and blend to supported collapse | Recovery after the simulation restores control |
| Occupied vehicle | Seat pose on a chassis-local anchor | Seat change or dismount handover |
| Ladder or swim | Rung targets or alternating strokes | Lip transfer, release or shore |
| Combat dive or roll | Follow the direction and phase of the action with ordinary strides suspended | Settle into a low stance or carry a queued jump into takeoff |
| Scramble | Catch the lip with both paws, rise and bring one knee onto the deck | Stand on the ledge or fall if support disappears |
| Wall run | Follow the wall with alternating foot contacts and a banked torso | Kick on release, or coast into a fall as support ends |
| Airborne | Vault, takeoff, air or fall, selected by the traversal flag, time and vertical velocity | Ground contact records fall speed and starts compression |
| Dodge | Plant the trailing boot, push sideways or along the requested heading, then catch with the leading heel | Blend back to the current stride or release into a fall at a ledge |
| Slide | Travel low with foot locks released | Finish the slide or carry momentum into a jump, vault or dive |
| Recovery or landing | Short decaying pose over active input | Return to ordinary stance |
| Prone or crouched | Low idle or travel according to actual speed | Clear posture with overhead space |
| Stationary | Idle or pivot according to yaw rate | Translation or completed pivot |
| Moving | Stairs, walk, jog, run or sprint | Speed and recent changes in floor height select the next blend |

Alertness, aim, load, treatment, gestures and carrying are independent upper-body weights. A stationary crouch and a moving crouch share a state and differ in motion weight. A landing never waits for a pose to finish before accepting movement. The jump compresses the pose during takeoff without delaying the input.

## Dodging and jumping

[Watch the Warcamp movement clip](animation/dodge-jump.mp4) for both lateral dodges, a running jump in profile and a diagonal dodge from the chase camera. These are in-game poses captured at 60 simulation steps per second.

Double-tap a movement key or flick the left stick twice in the same direction within 230 ms. The dedicated Dodge key defaults to backslash and can be rebound. On touch, tap Dodge while steering. With no direction the dedicated control steps back. Space, controller A and the Jump button all use the same jump timing.

Both controllers use `MovementActions`. A dodge covers about 3 m in 360 ms on clear ground and can start again after 950 ms. It requires standing on solid ground. In a match it costs 14% stamina at the standard exertion rate. The move grants no invulnerability. The launch heading stays fixed in world space while the player turns. The controller integrates the burst and the underlying stride separately, then resolves the proposed step against the world. A blocked dodge cannot store speed for later. The leading foot catches at 72% of the bound, with one contact sound when moving.

Press Jump again in midair for a second push. Each landing restores one air jump. Holding Jump never repeats it. A fast second tap waits until 140 ms after takeoff so the two pushes stay distinct. A player stepping off a ledge has 90 ms to use the ground jump. After that, only the air jump remains. Once spent, another press can queue a ground jump up to 120 ms before touchdown. Vaults, ladders, deep water and vehicle seats cancel the air jump. In matches the second jump costs the usual 7% stamina at standard exertion and requires enough stamina for the full push.

The second launch keeps the lead leg and blends from the current reach into a fresh tuck. Vertical speed drives extension on descent. The knees absorb the landing while the player can already steer. Reduced motion suppresses the extra camera and first-person movement.

### Chaining combat movement

[Watch the 20-second movement preview](animation/combat-movement.mp4) to see the same two combinations in third person, first person and a half-speed side view. The highlighted keys show the timing.

In a battle or the Movement drill, start with a forward sprint. At speed, slide and jump, then tap Crouch again just before touching down. The second slide carries the jump forward. Try the same sequence starting from a standing dodge and jumping as the leading foot catches. Keep steering through the landing.

| Action | Keyboard defaults | Controller | Touch |
| --- | --- | --- | --- |
| Sprint slide | At speed, tap C or Ctrl | Tap B at speed | Push the stick fully forward, then tap Slide |
| Slide jump or vault | Space during the slide | A | Jump |
| Dive into prone | H at speed or during a slide | Hold L3 and tap LB at speed | Tap Dive |
| Shoulder roll | Dodge while crouched or sliding | Flick twice during a crouch or slide | Steer, then tap Roll during a crouch or slide |
| Dodge jump | Space late in a standing dodge | A late in a dodge | Tap Jump late in a dodge |
| Landing slide or roll | C or Ctrl just before touchdown | B | Crouch |

There is a short grace period to redirect a sprint into a dive. On a controller the dive shortcut requires a new LB press. R3 still selects prone and L3 + R3 still switches view. At walking speed the crouch and prone controls retain their ordinary behaviour.

A slide lasts 620 ms on level ground. It lasts longer downhill, up to 960 ms. To brake early, release movement, aim or press Crouch again. From a slide, Dodge rolls, Prone dives, and Jump launches or vaults. A roll lasts 520 ms and a combat dive lasts 670 ms. Press Jump in the final 120 ms of either to queue takeoff.

Tap Crouch in the last 180 ms before landing to slide at speed. For another slide jump, tap Jump after Crouch in the last 120 ms of descent. The jump waits for contact and saves your air move. A harder landing at 6.4 m/s or more downward while moving triggers a roll. Missing the timing leaves a normal landing. A dodge jump launches in the final 140 ms of the 360 ms dodge and accepts input up to 70 ms early.

At standard exertion a slide or landing roll costs 5.5% stamina, a crouched roll costs 12% and a dive costs 14%. A slide jump or dodge jump takes the usual 7% for a jump and keeps the character's air move available.

Combat dives launch from the ground. Bramble's Power dive still uses Dodge in the air. Rivet keeps River slide when landing a moving double jump without a manual landing input.

### Wall runs, kicks and scrambles

[Watch a complete parkour run](animation/parkour.mp4) from the chase and first-person cameras, followed by side views at half speed. Practice in [Training → Drill yard → Parkour time trial](training/README.md#parkour-time-trial).

| Goal | Input in a match or training drill |
| --- | --- |
| Run along a wall | Sprint alongside a solid wall and hold Jump within arm's reach. Use Space, controller A or touch Jump. |
| Kick to the next wall | Release Jump during the run. Steer toward a second wall and hold Jump again as you reach it. |
| Kick directly away | Use Dodge while airborne beside a wall. On a controller, flick the stick twice. |
| Scramble onto a ledge | Face the edge, jump toward it and hold Jump. The ledge needs room for both hands and a clear place to stand. |
| Land low | Tap Crouch before touchdown to slide or roll according to the drop. |

Try a low stone wall in Green Valley or a round storage tank at Blackhammer Works. Keep moving forward and hold Jump to follow the curve. You can look around freely. Release Jump to kick away from the point your feet have reached.

Any material works if the wall has a solid face beside your legs. Short panels, shallow bends and closed doors can carry one continuous run. Open doorways, sharp corners and destroyed sections break contact. Thin poles and tree trunks cannot support a run.

Runs normally last up to 660 ms. Crossing a seam keeps the same timer and costs no extra stamina. You can push from two distinct walls per flight. A run costs 8.5% stamina, a kick costs 6.5% and a scramble costs 10% at standard exertion. A kick preserves an unused second jump. A scramble pulls the character over a ledge up to 2.66 m above takeoff in 460 ms. Losing a support releases the character to ordinary gravity.

The chase camera favors the open shoulder. In the time trial, the low beam fades as the chase camera passes it. The beam still blocks an upright character. Reduced motion suppresses camera banking, extra field of view and wall debris.

### Animal specialties in matches and training

| Character | Added technique |
| --- | --- |
| Hawthorn | Steer into a longer pounce from a slide jump or wall kick. |
| Bramble | Roll farther from a crouch. The Power dive lands with a heavier sound and camera response. |
| Clover | Travel farther on a late dodge jump. Begin a revive during a slide and keep holding Revive while crouched to finish in 1.15 seconds. |
| Rivet | Steer more sharply during a longer slide. A timed landing slide costs no stamina. |
| Oak | Jump at sprint speed to carry momentum across a gap and lift higher over cover. |
| Wisp | Glide automatically on the descent after a wall kick. |
| Acorn | Run along a wall for up to 1.02 seconds and kick from a tree trunk with Dodge. |
| Timber | Push harder away from a wall or backward through the air. Finish a shoulder roll in 420 ms. |

### Creature movement

The active character sets the movement ability in both Warcamp and matches. Changing the preview alone leaves the current character unchanged. Use the same Jump and Dodge bindings on every character.

| Character | Ability | How to use it |
| --- | --- | --- |
| Hawthorn, fox | Pounce | Steer while pressing Jump a second time to dart in that direction. Leave movement neutral for a vertical jump. |
| Bramble, badger | Power dive | Press Dodge in midair to stop horizontal travel and accelerate down. The dive commits you to landing. |
| Clover, rabbit | High spring | Time the second jump near the apex to reach about 2.25 m above flat ground. |
| Rivet, otter | River slide | Keep steering as a double jump lands for a short slide. Release movement to brake. Rivet also swims 40% faster in deep water. |
| Oak, stag | Long bound | Hold forward through the second jump to cover extra distance. |
| Wisp, owl | Glide | Double jump and steer on the way down. Descent slows automatically and tops out at 2.1 m/s. |
| Acorn, squirrel | Branch turn | Change direction sharply while airborne or release movement to brake. |
| Timber, beaver | Tail kick | Use Dodge in the air for one directional kick per flight. With no direction, kick backward. |

Power dive and Tail kick use the regular dodge stamina cost in matches. Both work off the first or second jump. A dive ends the opportunity for another jump. All movement passes through the same collision checks as normal travel.

### Limb continuity

The jump keeps the launch pose and then unfolds the leading leg toward the direction of travel. The first support after landing starts from the airborne boot position. During a quick reversal the free boot starts a new swing from its current position. Its reach depends on the character's leg length. Warcamp elbows follow the hand arc, and the first-person sleeves keep their length as the wrists move.

These are the largest frame-to-frame movements of the rendered joints in character space across all eight Warcamp builds in a 60 Hz test. The reversal used a 5 m/s lateral target in each direction. Each jump sample includes touchdown. Smaller numbers here reflect removal of abrupt jumps between poses.

| Motion and joint | Previous build a6c2769 | Revised build |
| --- | ---: | ---: |
| Strafe reversal, boot | 109.8 cm | 11.0 cm |
| Strafe reversal, knee | 67.6 cm | 13.5 cm |
| Running jump, boot | 37.8 cm | 10.2 cm |
| Sideways jump, boot | 45.9 cm | 8.5 cm |
| Forward dodge, elbow | 45.9 cm | 9.5 cm |

Run `npx vitest run tests/legContinuity.test.ts tests/campArmMotion.test.ts tests/armContinuity.test.ts` to check the solved joints, reach and sleeve contact. The tests use several frame rates and include the transition frames. They sample representative motions and do not guarantee that every costume clears every pose.

## Locking and release

Each foot holds a world position, surface normal and yaw. On touchdown the target leads the pelvis by the remaining distance to mid-support. Subsequent frames transform the fixed target back through actor space. A heel, toe, centre and two edge probes distinguish ramps from discontinuities. A candidate spanning a high riser shifts onto a tread when possible. Swing uses an eased horizontal path and a lifted arc. The pelvis anticipates a lower tread and rises at a bounded rate on stairs.

Each hip socket is tested against the remaining leg reach after lateral offset and pelvic roll. The more restrictive planted leg bounds pelvis height. An unloaded ankle can rise to stay within reach. A hard reversal or excessive separation releases the lock early. A turn in place lets the chest lead, then repositions one foot at a time. Walking off a destroyed support, teleporting, leaving the camera range and returning from traversal all require a new support sample.

Boot rotation cancels leg rotation during stance. The hip and chest can finish rising while a newly loaded boot is already flat. A single instanced set of soft discs marks nearby supports, including when directional shadows update less often. These marks do not participate in contact measurement.

## Reproducing a fault

Use [validation and recordings](ANIMATION_VALIDATION.md) to locate a problematic segment. Compare requested velocity to planned and actual displacement. Check the mode and contact flags, then inspect the sole world target, sampled normal and hip height. A stationary target with a moving rendered sole indicates a reach or transform problem. A moving target during support points to an unintended release, a moving floor or a phase reset. Test both the surface and the shoe mesh before changing cadence.

The controller uses static-world support and the dedicated vehicle seating path. It does not bind an ordinary foot lock to an arbitrary moving rigid body. Prone travel uses a crawl pose with unloaded soles. The distant model has no independent ankle joints.
