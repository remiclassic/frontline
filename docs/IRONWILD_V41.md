# Ironwild V4.1 • Traversal mastery

## Run the local course

Use the existing Warcamp development server and open
[the mastery route](http://127.0.0.1:35183/play.html?camp&debug&living&region&traverse&mastery&notouch&gpu).
Use `webgl` in place of `gpu` to select WebGL2. Add `frontier` for the separate
frontier development flag. Omit `mastery` for V4 behavior. Mastery requires a
local development origin, traversal and an offline Warcamp. GateWatch,
browser-hosted QA and public online rooms cannot enable the new mechanics.

This adds movement states to the existing Walker and poses to CampActor.
Training wings use the existing equipment toggle. Mounts share the Walker's
ground collision, perspective and action cancellation. On a mount, the rider's
seat follows the saddle and the chase camera extends by 1.72 m. Mount control
and ownership are separate from traversal.

## Three continuous routes

All coordinates use the existing Warcamp x and z axes, with positive z south.
Jump, Dodge, Move, View and Use refer to the player's mapped actions. On desktop
these default to Space, directional double-tap, WASD, V and E. The controls use
the same action edges on the controller and touch HUD. A mapping is not
physical-device verification.

| Where | What to try | What to look for |
| --- | --- | --- |
| Foxglove Ridge | Walk south from Crown Gate to z 84, then west to x -94. Face uphill, press Jump and keep moving. Dodge to release. | The slope normal guides the scramble. The flower press at (-116,81) records Foxglove bloom in the existing field book. |
| Foxglove descent | From the press, face east with the valley below. Move downhill and Dodge. Steer left or right. Press Back or Dodge to brake. | Dust, a low stance and downhill acceleration. Rain increases acceleration. Leaving the grade returns control to walking or falling. |
| Windward cairn | From the south road at z 84 head west to x -4. Face south and Jump at the first step, then Jump again at the high face. Move up, release to hang and Jump to pull up. | The dual mantle, stone contact, Northwatch plume and a launch facing north over Crown Gate. |
| Ironwing | Jump forward off the north lip, then Jump again while descending. Fly over the circling golden leaves and switch views. | Thermal lift, bank and brass grips. Jump to fold. The glider also folds on exhaustion, loss of clearance or leaving the allowed zone. |
| Riverlands | Follow East Bridge Road east at z -40. Enter the river near (120,-52). Swim north. At z -85 press Jump to dive. | The blue breath bar, submerged reeds, broken crossing, old gear and marked supply box at (108.25,-94). Move while looking up or down for depth control. |
| Flood runners | Inspect the box while submerged. Continue north, press Jump to surface, and swim behind the northern falls. Follow the bend to the ledger at (116.4,-165). | A stream leads into the familiar cavern. Search the eastern chamber at (120.3,-164.35). Its three red bands echo the marks below the broken crossing. |

Inspecting the submerged box opens the bell puzzle. Ring the bell three times, leaving less
than eight seconds between strikes. The return fare and a one-time mining roll
use the existing `FieldNotes.commit` and hunter save. Existing Supply Corps star
and Ferryman's penny owners retain those discoveries. These are alternate paths
to keepsakes 12 and 29. A player who owns
the star must still discover the submerged box. Journal observations 256 and
512 persist the two discoveries separately from ownership. The latter prevents
another mining reward. A full material inventory can prevent the first ore
award. The original waterfall ledger remains reachable without solving the puzzle.

## Rules and constraints

- `src/living/TraversalFlags.ts` and `TrailTraversal.ts` gate and extend V4.
  Ground normals come from height samples. The climber follows connected terrain
  above a 0.46 rise per metre and releases below 0.32. Ordinary slopes remain
  walkable. Rock, sandstone, moss, gravel, substantial trunks and approved
  solids use collider contact. Thin trunks cannot be stood on. There is no
  general permission to climb private buildings, interiors or quest props.
- The Crownpine recovery frame's raised supply crate becomes a foothold when
  the hydraulic repair is complete and the player is clear of it. The collider
  streams out with the existing site. The unrepaired moving jack is excluded.
- Three lift columns centre on (-4,82), (-112,84) and (24,104). Their radii are
  6, 8 and 7 metres. Altitude caps are 34, 37 and 36 metres above the map datum.
  Lift fades at the rim and near the cap, and rain weakens it. The regular
  glider still spends stamina and samples the world's wind. The course keeps
  the existing dry-land, sky clearance and world boundary restrictions.
- Diving requires swimming, a bed more than 2.1 m below the surface and over
  30% breath. The buoyancy target is 3.52 m below water, limited by the bed.
  Breath drains over 26 seconds or 19 while sprinting. Below 9% the swimmer
  ascends automatically. No drowning or item loss. The broken arch has two
  open approaches and a split crown. The new chamber sits within the original
  cavern footprint. There is no separate cave level, terrain cut or fast travel.
- The underwater tint is a lightweight screen overlay. The two authored sites
  use combined static geometry and existing props, and each current uses a
  single mesh of leaves. The geometry is authored once per route instance,
  distance culled and disposed on exit. No volumetric pass or per-frame
  particle spawning. The visual geometry is more detailed than the physical
  proxies. Fine reed, broken stone, lantern and decorative gear surfaces have
  no individual collision.
- This is solo development work. The isolated V4 host still accepts only the
  [original Windward proof course](IRONWILD_V4_VERTICAL_QA.md).
  Production traversal and collectible transactions remain outside this flag.
  Ropes, specialized slide gear, dynamic bridges and fallen-tree crossings
  remain future work.

## Verification

Run `npm test -- tests/trailTraversal.test.ts` for Walker and host-pose
regression coverage. Use the existing local server for these recordings.

```powershell
python -u tools/v41dive.py gpu --mountain
python -u tools/v41climb.py flight
python -u tools/v41dive.py gpu
```

The scripts select the rabbit and clear weather before the route. They steer
through keyboard inputs, record movement and screenshots, and do not teleport
the player. The evidence directory is `output/living-v41`. These are desktop
browser recordings. They do not establish mobile, physical controller or
multi-computer performance. Capture overhead, loading and different routes
make the traces unsuitable as matched graphics-backend comparisons.

## Review evidence

| Continuous capture with game audio | Checkpoints, in seconds |
| --- | --- |
| [Foxglove Ridge](../output/living-v41/ridge-gpu-final.mp4) | Approach 10, natural slope 25, climb 26–32, flower press 35, turn 38, slide 39–41, brake 42. |
| [Windward cairn and Ironwing](../output/living-v41/flight.mp4) | Parapet 18, ascent 20, hang 23, inscription 25, lift and bank 29, first-person flight 31, on foot inside Crown Gate 36. |
| [River, supply arch and waterfall grotto](../output/living-v41/dive-gpu-final.mp4) | River entry 40, dive 55, supply box 59, first-person dive 66, ascent 68, falls 79, ledger 92, bell 97–101, return swim 109. |

The [first ridge pass](../output/living-v41/ridge-before.jpg) showed the
rabbit holding an invisible vertical wall on a moderate slope. The
[revised slope pose](../output/living-v41/ridge-gpu-final-ascent.jpg) keeps the
ground gait and contact solve active. The steep section gained 7.43 m in height
before release. The plateau at the flower press was 28.19 m above datum.
Ironwing gained 3.16 m on the thermal pass with a peak climb rate of 3.95 m/s.
[Banking](../output/living-v41/flight-bank.jpg) and
[landing](../output/living-v41/flight-land.jpg) are visible in the final take.

The [first supply arch](../output/living-v41/dive-gpu-probe-arch.jpg) had
separated crown stones and a misplaced crate. The
[second pass](../output/living-v41/dive-gpu-final-arch.jpg) connects the stones,
repositions the supply box and adds physical supports. The recorded dive
precedes the final overhead collision guard and separate journal observations.
The following tests cover those refinements.

TypeScript passed. [Sixteen focused suites](../output/living-v41/regression.txt)
passed 143 tests, including 20 traversal tests. Coverage includes the V4
dedicated client prediction loop, daylight and rain lift, altitude cutoff,
scramble gait, brake input, forced and manual surfacing, low clearance, mounted
stance, old and fresh hunter saves, bell timeout, reconnect state for the V4
course, duplicate claims, and rejection in live rooms. The V4.1 browser routes
were recorded in desktop Chrome with the GPU flag. No V4.1 WebGL2, physical
mobile, hardware gamepad or remote co-op claim follows from these recordings.

### Capture timing

The [trace summary](../output/living-v41/capture-metrics.json) comes from
`python tools/v41metrics.py`. It measures browser animation callback intervals
during recording, including pauses to take screenshots. It does not measure
GPU execution time, encoded video cadence or isolated rendering cost.

| Route | Samples | Median ms | 95th percentile ms | Maximum ms | Above 100 ms |
| --- | ---: | ---: | ---: | ---: | ---: |
| Foxglove | 5,862 | 4.3 | 16.6 | 449.9 | 5 |
| Windward | 4,089 | 9.7 | 18.3 | 305.1 | 3 |
| River and cave | 16,664 | 4.2 | 16.7 | 437.4 | 11 |

The long intervals remain visible in these results. The timing data alone does
not separate screenshot capture, simulation, streaming, browser scheduling and
driver work. Use controlled runs without recording to assess regressions.
