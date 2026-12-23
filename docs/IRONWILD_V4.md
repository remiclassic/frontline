# Signal runners in Warcamp · V4 development review

Use Node with the installed project dependencies. From the repository root run `node tools/living-lab.mjs` if the lab is stopped. Open the [WebGPU route](http://127.0.0.1:35183/play.html?camp&debug&living&region&traverse&gpu&notouch) or [WebGL2 route](http://127.0.0.1:35183/play.html?camp&debug&living&region&traverse&webgl&notouch). Choose Clover in the barracks. Remove `traverse` for V3.3 control measurements. Remove `living&region` instead for traversal without field rewards. Use a separate browser profile for clean discovery saves. No production deployment.

[Regional field survey](../output/living-v4/region.png) · [Preserved roadmap, movement audit and reservations A–E](IRONWILD_V4_PLAN.md) · [V3.2 baseline](IRONWILD_V32.md) · [Account validation](IRONWILD_V33_AUTHORITY.md) · [Dedicated course](IRONWILD_V4_VERTICAL_QA.md)

## A first walk

- Ask the drill captain about the signal runners. The Academy and keepsake menus let you stow or equip the loaned Ironwing for this visit. Try the red-striped horse and practice wall north of the Academy at (−27, −48) and (−27, −52).
- Follow Crownpine Approach uphill from the gate. Pass the supper patch, tow frame and memorial. The bell marks the stone steps on the right as you head south. Jump facing the short wall, step forward and jump at the tall face. Climb with movement, release forward at the rim to hang, jump to pull over or dodge to let go. Stand still on the summit and use the inscription.
- Face Crown Gate, run and jump. Jump again on the descent, steer for the road and let the wing fold on approach to town. Jump to fold early. Watch the thin stamina strip. Rain increases effort on rock. A sideways camera move lets you inspect hand and boot contact.
- From Hare Stones, climb west along Foxglove Ridge to the press near (−116, 81). At East Bridge Road, reach the current from the shallow bank and swim north. Stop moving to tread water. Follow the falling water into the quartz grotto and walk up onto the shelf. Read the waterproof ledger. Head south through the pool to return. The press, summit and ledger reuse existing keepsake IDs 23, 25 and 7. Prior finds still give the story. Ore is bundled with the first ledger keepsake claim.
- Jump uses Space, the touch jump control, or gamepad A. Use E, the contextual action or Y for discoveries. V switches the desktop camera. The existing control remapping remains available.

## Gameplay evidence

| Recording | What to check |
| --- | --- |
| [Continuous south route](../output/living-v4/flight.mp4) | From spawn on foot. Approach at 14 s, low pull at 19 s, high hold at 23 s, inscription at 25 s, wing at 29 s, return by 36 s. |
| [Mantles in both views](../output/living-v4/mantles.mp4) | Two separate approaches shown together at two-thirds speed. Compare low and high reach, lip clearance and transition to walking. |
| [Side angle](../output/living-v4/side.mp4) and [first person](../output/living-v4/first.mp4) | Side hold at 24 s. First person continues through the descent. |
| [River and cave with audio](../output/living-v4/river-gpu-final.mp4) | Bridge at 32 s, swim at 43 s, first person at 61 s, falls at 76 s, ledger at 89 s, outside again by 112 s. |
| [Dedicated runner](../output/living-v4/paired.mp4) and [observer](../output/living-v4/observer.mp4) | Two Chrome profiles on one computer. The observer sees Clover approach, climb and pass overhead. No shared summit reward. [Received poses](../output/living-v4/observer.json). |

Reproduce with Python Playwright, Chrome and FFmpeg using `python tools/v4climb.py flight` or modes `side`, `first`, `pad`, `touch`, `webgl`, `paired`. Start the [vertical host](IRONWILD_V4_VERTICAL_QA.md) first for paired mode. Use `python tools/v4river.py gpu` for the river. Character selection, weather and initial arrival state are set before the routes. Movement comes from normal controls. The climb recordings are silent. These captures are functional evidence, excluded from the controlled performance matrix. The river recording had 12 intervals over 100 ms including one reaching 1,446 ms under concurrent QA load.

## Scope and remaining acceptance

Walker owns stride, jump, ground, camera, water and collision. TrailTraversal adds local surface probes, registered supports, stamina and wind using the same world. CampActor applies bounded pose adjustments and the hinged Ironwing to the character rig. The two camera angles exposed an inscription overlap with the original stamina prompt. Moving it below the toast fixed the recorded conflict. Terrain scrambling, trees and rounded corners need broader spot checks across species and sizes. Only Clover was visually reviewed on the filmed routes. The same clearance envelope does not guarantee exact finger contact on every irregular rock.

The current cave extends the existing grotto. Surface swimming comes first. The next stage requires submerged camera transitions, fog and water underside rendering, depth collision, oxygen, safe resurfacing, underwater pickups and host checks. High mountain reservations A and B remain available. The woodland press and Academy obstacles need separate playthroughs. The Ironwing is a temporary loan. There is no permanent unlock or new currency.

The dedicated course certifies two faces within the southern corridor. The first recording exposed seven corrections. A bounded monotonic accumulator fixed late interval handling and the rerun recorded zero. Vertical QA uses the medic appearance for peers, so arbitrary character replication remains open. Browser-hosted traversal, river authority, general wilderness validation, private-area audits, adversarial play and cross-machine recovery remain release blockers. The ordinary lab and public game do not enable these shared movements.

