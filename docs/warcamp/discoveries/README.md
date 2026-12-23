# Camp discoveries

Open Quick access → World → Camp discoveries to track the Little Quartermaster. The hunt can also start directly outside the Copper Acorn. Use the normal interaction control at the pot, the fallen key, the marked tree, the salvage pile and the smith’s bench. A previous successful salvage counts. No materials are spent.

## The Fortieth Moon

Select The Fortieth Moon in Camp discoveries. Finish Clover’s *The Seventh Patient* there, beside the infirmary lantern, or on the apartment bookshelf. Readers who finished it before this update can reread it. There is no time-of-day requirement.

Approach the lantern and follow the moth south toward Sorrel’s Garden. Interact at the willow to let it land. The discovery equips the moth on the Captain’s left shoulder automatically. Use the journal to put it away or equip it again. Return to the lantern to call it for another flight. The moth can accompany both the brass key and the Little Quartermaster.

The trail, moving shoulder attachment and artwork live in MoonTrail.ts, MoonDiscovery.ts and MoonMoth.ts. The route pauses when you stop. A saved encounter resumes from the current stage. Reduced motion skips the landing arc and floating particles. The moth is visible locally in Warcamp in third person.

## The Kettle Medal

Open Camp discoveries → The Kettle Medal or use the Engineers’ Yard magnet fishing entry. Choose a marker or travel to the recovery winch on the south rail of East Bridge. The winch works independently of the River Club, workshop upgrades, and Blackwake decisions.

Cast with the interaction control. Lock when the needle enters the brass band, then haul on the second pass through its new target. A missed pull costs no currency. Four passes without input release the load. Reduced motion holds the needle on target until the player acts. Gear opens the recovery log. End or Escape leaves the winch.

| Contact | Gear | Attachment |
| --- | --- | --- |
| 01 | Last Round | Left belt |
| 02 | Drowned Anchor | Left shoulder |
| 03 | Iron Fang | Right hip |
| 04 | Kettle Medal | Right shoulder |

Every new recovery equips immediately. Stow items individually from the log. After all four recoveries the winch cycles training targets and scores precision out of 100. Only ownership and gear choices persist. The practice best lasts for the current Warcamp session.

The world bible on page 31 attributes the medal to a cook who moved a field hospital across a river. The salvage operation at East Bridge, the inscription and the other three objects are new story details for this adventure. They do not set campaign flags.

Winch.ts handles timing and contact order. MagnetRig.ts animates the cable and load. BridgeSalvage.ts connects the controls, field report and camera. RelicArt.ts builds both the recovered objects and the worn equipment. Use `node tools/quartermaster.mjs --salvage --shots` for the desktop flow and add `--touch` for the assisted mobile flow.

## The Black Arsenal

Open Camp discoveries → The Black Arsenal and mark the hatch or travel to Breaker’s Yard. Inspect the crest near the south end of the salvage yard. The inscription gives the strike order. An incorrect strike resets the tumblers. Once the seal opens, that Captain can reenter without solving it again.

Walk up to each of the five gear racks in any order and use the normal interaction control. The compass points to the next missing record. The raven station shows the count if you arrive early. Once all five records are secured, activate Rook at the workbench. The lift at the south end returns to the yard. Interacting in the central aisle also opens the gear log with a leave option.

| Find | Mount | Shares a slot with |
| --- | --- | --- |
| Death’s Head | Muzzle | — |
| Breach plate | Right shoulder | Kettle Medal |
| Broken oath | Left hip | Last Round |
| Enemy identification tags | Chest | — |
| Last standard | Back | Hides the underlying cloak while worn |
| Rook | Left shoulder | Moon moth |

Changing a shared slot stows the other item without losing ownership. Use **Send Rook** from the log in camp to mark an unfinished discovery. Rook checks the Quartermaster trail first, then the moon moth, then the salvage winch. Reduced motion skips the flyout. The vault, its unnamed company and its gear are additions for Warcamp and do not modify campaign choices.

BlackArsenal.ts defines the seal and equipment records. CampDiscoveries.ts stores the unlock and enforces shared slots in a single Captain journal write. ArsenalVault.ts provides a separate interior with its own movement plan. BlackGear.ts and ArsenalRaven.ts provide the rack models and wearable assets. Run `node tools/quartermaster.mjs --arsenal --shots`, with `--touch` for phone layouts. The browser harness moves the Captain between racks. The vault test checks movement and exit handling independently.

## Adding another find

1. Add a stable entry to the Captain journal in src/core/CampDiscoveries.ts. Default missing entries when reading older saves. Validate the stage and equipped flags together. Keep the unlock separate from the selected cosmetic so using a key never removes the appearance.
2. Add world props and their reach checks to src/warcamp/CampProps.ts. Verify positions against real settlement collisions and gather sites. Keep flight, debris and animation clocks transient. Provide a recovery path for missed drops.
3. Connect the action, waypoint, reward toggles and notes in src/warcamp/CampFinds.ts. Refresh saved state on actions and profile changes. Keep storage reads out of animation loops.
4. Attach wearable geometry via src/render/Keepsakes.ts. Dispose each owned geometry, leaving shared materials intact. Companions live in src/warcamp/CampCompanions.ts. HomeView provides the apartment placement.
5. Add progression, reset, collision, cleanup and replay tests. Run node tools/quartermaster.mjs --shots and repeat with --touch. The browser harness uses Chrome and playwright-core and teleports between locations to exercise the real prompts.

Discovery progress stays personal to the Captain. Trading or shared rewards would require authoritative ownership checks.

## Wearing discoveries in battle

Equip a find in Warcamp before deploying. Your Captain carries the selected pieces into battle. Rook and the moon moth share the left shoulder. The brass mouse follows you at home and rides on your belt in combat and on other players’ screens. First-person body visibility and distant simplified models can hide accessories. Gear never changes damage, collision or movement.

Direct practice includes equipped IDs in the invitation and reply. Recreate the invitation to change that loadout. Hosted rooms need the matching server update to relay IDs on the Captain roster. Older hosts ignore these fields. A server checks the list against known slots but does not certify ownership. Remote IDs never grant local items.

