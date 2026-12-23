# Warcamp field guide • V4.1 and V5 review

See the [stabilization review](IRONWILD_STABILIZATION.md) for the newer integrated expedition host, regression fixes, test results and remaining performance issues.

Start the repository's development server with `node tools/living-lab.mjs`. [Enter Warcamp with all solo trials](http://127.0.0.1:35183/play.html?camp&living&region&traverse&mastery&frontier&prepareHud&gpu&notouch). Choose Clover. Use WASD to move, V to change view and E to interact. Open the quick menu with Q and choose Field Journal. Touch users can replace notouch with touch. Keep production rewards off.

## Regional feature matrix

| Existing route | Trial and player actions | Evidence | Limits |
|---|---|---|---|
| Crown Gate south road | Near z 42 repair the stag, interact again to mount, accelerate, switch view and park. Visit Keepsakes for tack, paint and six names. | [Ride](../output/living-v5/stag-gpu-final.mp4) · [Earlier framing](../output/living-v5/stag-gpu-before.mp4) | One mechanical mount. Appearance and repairs persist locally. Parking position resets. |
| Foxglove Ridge | Follow the south road then turn west. Scramble the hillside, inspect the flower press and dodge downhill. | [Ascent and slide](../output/living-v41/ridge-gpu-final.mp4) | Height samples and approved contacts. Private and quest interiors excluded. |
| Windward cairn | Climb, hang, mantle and launch toward the golden leaves. Bank back into rising air. | [Ironwing](../output/living-v41/flight.mp4) | Local thermals react to rain. No region-wide fluid simulation. |
| Crownpine | Repair the hydraulic lift for a higher foothold. | [Traversal routes and restrictions](IRONWILD_V41.md) | Only when repaired and clear. |
| East Bridge | Watch the reed hare and copper kite near (108, −48). Face the river, cast, wait and reel. Check the journal and return to a hearth. | [Fishing and wildlife](../output/living-v5/kingfisher-gpu-final.mp4) · [Journal](../output/living-v5/kingfisher-gpu-final-journal.jpg) | Six fish species, five solo reaches, 90 second cooldown. One additional predator and prey pairing. |
| Broken crossing and waterfall | Swim north, dive near z −85 and inspect the submerged supply box. Surface, follow the bend past the ledger and ring the eastern bell three times. | [Dive and cave](../output/living-v41/dive-gpu-final.mp4) | One connected chamber. Previously owned keepsakes do not bypass discovery. |
| Western hunting trail | Inspect tracks west of Crown Gate, make camp, fight the Thornback and report back. | [Solo](../output/living-v5/hunt-gpu-final.mp4) · [Two clients](../output/living-v5/hunt-pair-gpu-final.mp4) | One encounter. Shared progress is practice only. No new ranged, mech or Colossus combat. |
| All routes | Review trail observations, fish, foraging, recipes and keepsakes through the existing menu. | [Regional map with recorded paths](../output/living-v5/region.png) | Selected discoveries use the existing hunter record. No cloud journal sync. |

## Trial isolation

Use living and region with traverse for the V4 baseline. Add mastery for V4.1. Add any of mount, angling, habitat, hunt and journal individually or use frontier for all five. Keep prepareHud constant for comparisons. Use webgl in place of gpu for WebGL2. Shared practice uses its own [dedicated fixture and safety rules](IRONWILD_V5_AUTHORITY.md). Ordinary rooms stay outside these trials.

[Hunt mechanics](IRONWILD_V5_HUNT.md) · [Performance and verification](IRONWILD_V5_PERFORMANCE.md) · [Earlier technical evidence](IRONWILD_V33.md) · [Preserved roadmap](IRONWILD_V4_PLAN.md)

## Review boundaries

This is a first playable pass in the existing world. Contact poses still rely on approximate geometry. The new river wildlife reuses existing animal behavior and localized cues. This does not establish a persistent food chain. Fish records and cooking supplies use separate local storage writes. A storage failure between them can leave those records inconsistent. Keep experimental saves separate from live accounts. Production inventory, account and multiplayer clearance remain pending.
