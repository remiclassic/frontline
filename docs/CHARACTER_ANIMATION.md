# Character animation

[Watch the paired review](animation/compare.mp4) · [Locomotion and contact](LOCOMOTION_SYSTEM.md) · [Validation](ANIMATION_VALIDATION.md) · [Performance](PERFORMANCE.md#character-animation-and-contact-costs)

## Design and ownership

The original low-poly characters remain articulated meshes with per-species proportions. The revision separates simulation, world-space constraints, body posing and presentation. It adds no runtime dependencies or external animation assets.

| Layer | Owner | Data passed forward |
| --- | --- | --- |
| Input and collision | `PlayerController`, `AI`, `FootMotion`, `Colliders` | Desired velocity, resolved displacement, floor, traversal flags |
| Motion state | `Soldier.gait`, `Match`, `CampActor` | Speed, direction, acceleration, cadence, landing and contact events |
| View transitions | `EntityViews`, `SeatMotion` | Smoothed stance, recovery, equipment use, partner and chassis transforms |
| Lower body | `FootPlacement`, `SoldierRig` | Planted sole frames, ankle targets, bounded hip displacement |
| Upper body | `SoldierRig`, `InteractionPose` | Spine compensation, aim, prop transform, hand targets and joint solutions |
| Expression and load | `CharacterRig`, `Faces`, `Figure` | Gaze, brow, blink, head, ears, pack, cape and tail movement |
| First person | `ViewModel`, `Motion`, `Controls`, `Arm` | Camera-space grips, reach and control poses |
| Sound and particles | `Game`, `Audio`, `Effects`, `Walker` | Surface steps, cloth, landings, rung contacts and splashes |

The rig input is reused for each character. Copy values needed on later frames. Keeping a reference to the shared input would cause one soldier to inherit the next soldier's pose.

## Body and equipment

The shoulders counter-rotate the pelvis while changing direction. Acceleration, turning, grade and deceleration steer bounded additive lean. Breath and load response diminish as other actions take priority. Existing aim and action timing still come from the simulation.

Held equipment provides sockets in a common local frame. `InteractionPose` fits a held prop within the reachable volume of both arms before solving the elbows. Utility items reuse the first-person mesh definitions at world scale. The rig can switch back to its current detail level after bandaging or swapping items. Inspect and door events use the active rig and expire without holding up input. A vault stores its contact point while the body passes over it. Ladder hands and feet use alternating rungs.

The regular view model still renders separately from the world. Acceleration and landing move the arms and view through independent damped offsets. The desired camera position follows the selected shoulder, with obstruction checks before the camera extends again. Driver paws follow a common steering pivot. Passenger hands brace on a stationary rail. The carried model is hidden in the carrier's first-person camera to keep it clear of the near plane.

**Accessibility.** The settings panel includes motion intensity, camera shake, head bob, camera sway, landing motion, arm sway, third-person follow smoothing and distance. Reduced motion suppresses decorative motion. These controls leave input, collision and the world aim direction under player control.

## Paired actions and physical reactions

- **Treatment.** The reviver and patient share a target supplied by the current match. Treatment progress drives a short alternating hand motion. A taller figure bends farther at the waist and flexes its knees. A distant patient can exceed arm reach. The rig limits extension and leaves both collision bodies in place.
- **Evacuation.** Drag uses the partner's position and facing. A carried casualty follows the final carrier transform, including crouch height, shoulder tilt and a small gait contribution. The rear medical loading path curves around the corner of the vehicle. Dropping, recovery or changing seats ends the prior pose.
- **Boarding.** Each seat has a local reference. ATV, sidecar, rear amphibian and open boat passenger positions keep visible bodies. A closed cabin uses its entry step or sill and hides the occupant once inside. The chassis supplies pitch, roll and suspension. A reversal starts at the last displayed transform. Large discontinuities and respawns reset the transition. Gameplay seat ownership changes immediately.
- **Incapacitation.** The controller retains bounded momentum. A damped angular response, constrained knees, head turn, torso depth and folded cloth settle the character into a front or back pose. Recovery blends the figure back to supported control. This is partial physical animation. There are no independent limb rigid bodies, dynamic cloth collisions or per-limb terrain contacts on a fallen character.

## Character identity

Species use the existing body dimensions in `Figure.ts`. These change the reach calculation and presentation only. Gameplay speeds, team identity and collision dimensions remain independent of cosmetics.

| Species | Visible response |
| --- | --- |
| Fox | Midweight cadence, brush counter-swing and delayed tip |
| Badger | Broad stance, greater weight transfer and reduced vertical spring |
| Rabbit | Quick attention shifts, tall ear flex and light push-off |
| Otter | Fluid tail follow and stronger rudder response in water |
| Stag | Tall shoulder reach, restrained roll and heavier load response |
| Owl | Wider head-led glance, head tilt and feather fan motion |
| Squirrel | Faster settling, springier steps and a curled tail with delayed follow |
| Beaver | Broad support, heavy pack response and a paddle-shaped tail sweep |

Nearby faces separate the pupils and brow from the head for gaze and effort. The cheaper head preserves the original silhouette. Per-actor phase offsets vary glances, blinks and ear motion. During a fall the tail folds alongside the body. Riding and carrying reduce cape length and swing.

Warcamp keeps its existing routes, work stations, conversations, benches and gesture triggers. Walking, sitting, crate carrying, watching, study, workshop gestures and greetings reuse the same skeleton. Nearby resting residents can look toward the visitor within a limited angle. Movement and actions take priority. The walker receives footfalls from its own resolved travel.

## Events and detail levels

Player, nearby AI and camp footsteps follow phase edges. Wet ground, raised floors, roads and biome select water, wood, gravel, concrete, grass, snow or sand. The surface classifier uses terrain and navigation hints, so a raised stone floor may sound like wood. Landing, clothing, switching, inspection, treatment, boarding and building feedback reuse game events and existing audio channels. Water hand entries drive short local spray and sound. Game audio settings and captions remain in place.

The renderer keeps the original actor batch. Nearby characters retain the full solve, expressions and secondary motion. Middle-distance soles use a centre probe. Settled, non-interacting idle rigs can accumulate time between samples. Motion keeps its contact solve. Packed formations progressively shorten the detailed ranges, with hysteresis and exceptions for the player, riders and paired interactions. Distant limbs interpolate a simplified directional swing sampled at 18 Hz. A silhouette change at a detail boundary is still possible. See the [profile](PERFORMANCE.md#character-animation-and-contact-costs) for the packed-scene costs and limits.
