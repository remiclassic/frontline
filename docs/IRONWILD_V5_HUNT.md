# Western ridge expedition

Development trial in the playable Warcamp. Enable `living&region&hunt` on the local development URL. The combined frontier flag also includes the hunt. The regional gate practice room additionally requires `gateQA&huntQA`, loopback port 35183 and a dedicated host with `WARCAMP_HUNT_QA=1`. Account QA, vertical movement and browser hosting remain separate.

## Following the hoofprints

Prepare your class primary, hunt or melee slot in Warcamp. Take the south road and head west along the Foxglove corridor, past the woodcutters and the forester’s cache. A pair of split prints and a lantern by the Hare stones lead west. Inspect them near (−90, 78). Establish the temporary camp at (−103, 79). The expedition uses the existing Walker, camera, interaction button and weapon equipment.

The Thornback sleeps farther uphill near (−126, 79). It turns to pursue when the camp is established and a hunter closes in. Face the animal and use the normal interaction action or primary fire. The range determines whether to use the blade or firearm. A frontal hit while it is advancing or winding up chips the crown. Breaking that plate staggers the beast. The ordinary BeastView rig and signal system show the sweep. Move out of its warning ring and strike while it recovers. Three hits require a return to the ridge fire. The animal's movement stays between the two tree lines, beyond the press and the social hub.

Take word back to Crown Gate near (0, 27). The local Hunter record stores tracks, camp, victory and report as four successive stages. The final report adds one Thornhide and unlocks the existing tooth keepsake if missing, using the same save and warehouse capacity checks as the rest of the camp. A full stack leaves the report pending. The local save is trusted for solo play only.

## Shared practice and limits

The isolated host uses its existing Room membership, movement survey, session tickets, checkpoint file and authority epoch. It validates the verb against server positions, checks aim, static cover, shared stage and seat cooldown, and computes damage itself. Members can split tracking, camp setup and the fight. A successful action, damaging sweep or departure checkpoints the encounter. A replacement host resumes the saved stage. All shared progress stays in the room and pays no inventory, currency or XP. No online account or production endpoint is involved.

The western encounter uses a field-specific guard and range model, the camp's loadout and practice effects. Third-person weapons use the existing drill rifle and sabre silhouettes. This trial does not offer bows, mech combat, per-weapon ballistic simulation or cross-server rewards. The camp supports recovery. It does not require ingredients or apply a shared meal multiplier. The hunt does not claim the separate Beast Hunt match's victory, crafting recipes or career record.

## Reproduction

Run `node --test server/live/thornHunt.test.mjs server/live/regionLab.test.mjs`. The [13 passing tests](../output/living-v5/hunt-tests.txt) include a walked movement survey, a simulated shared takedown and two real loopback sockets starting at seeded fixture positions. They check stale-epoch claims, admission into a shared camp, reconnection, disk recovery, the territorial boundary, direction and cooldown for melee strikes, crown versus flank damage, stagger and an empty shared grants ledger.

With the local Warcamp running on port 35183, `python -u tools/v5hunt.py gpu` drives the real player with keyboard controls. Add `--pair` to launch a fresh dedicated local host and a second browser context. The recording helper sets a character class and daylight before play. It does not set player positions, grant inventory or drive combat state directly.

## Local run evidence

The [solo WebGPU recording](../output/living-v5/hunt-gpu-final.mp4) runs 75 seconds at 1280 × 720 with in-game sound. It follows the medic rabbit out of Crown Gate in third person, inspects tracks at 25 seconds, pitches camp at 32 seconds, approaches the resting Thornback at 36 seconds, switches to first person for combat, and reports at Crown Gate in third person. The [sample log](../output/living-v5/hunt-gpu-final.json) contains 8,725 animation-frame samples. Its largest horizontal step is 0.385 m. The final FieldBook contains stage 4 and tooth 26. No page errors were observed. The earlier partial attempt stopped against the Hare stones. The successful recording takes the clear side of the existing rocks.

This exercise used a keyboard on one desktop. It does not verify physical touch or controller input.

The [two-player recording](../output/living-v5/hunt-pair-gpu-final.mp4) runs 108 seconds. The [companion inspected the hoofprints](../output/living-v5/hunt-pair-gpu-final-ally-tracks.jpg) before the medic started walking. From the medic’s perspective, the pair [establish camp](../output/living-v5/hunt-pair-gpu-final-camp.jpg) and meet at the [Thornback’s den](../output/living-v5/hunt-pair-gpu-final-den.jpg). The companion’s opening shots brought the creature to 80% health. The medic completed the encounter, confirmed the same victory on the companion’s client, and returned to report after that client disconnected.

The [paired run log](../output/living-v5/hunt-pair-gpu-final.json) shows two room members, final seat sequences 11 and 4, stage 4, no grants, and no local hunt reward. The main client recorded 19,707 frame samples including the waiting period before the walk. Maximum horizontal step was 0.23 m. Both clients used WebGPU in separate Chrome contexts on the same machine. This is a loopback check. Remote hunter facing and weapon gestures are not yet reproduced by the practice transport.

An earlier pair attempt timed out at the tracks. The rerun used a capped elapsed-time accumulator for host walking, longer key holds and a longer wait at the tracks. These changes were tested together. The first timeout has no isolated root cause.
