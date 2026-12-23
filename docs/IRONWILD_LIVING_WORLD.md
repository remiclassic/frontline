# Ironwild Living World in Warcamp

See the [V3.2 technical review](IRONWILD_V32.md) and [V4 traversal plan](IRONWILD_V4_PLAN.md).

See the [V3.1 field guide](IRONWILD_V31.md) for regional encounters, recordings, measurements and the roadmap.

See the [V2 playtest report](IRONWILD_V2.md) for continuous gameplay captures, performance and remaining work. The notes below describe V1.

Run `node tools/living-lab.mjs` and open [the playable camp](http://127.0.0.1:35183/play.html?camp&living&debug). On an existing Vite development server append `&living` to a Warcamp URL with a query string. The additional `&livingDebug` flag opens access to the collapsible diagnostic panel. The normal game has no panel. Neither flag enables the experiments in a production build.

These interactions use the current Captain’s actual gathering timers, inventory and discovery journal. Feeding spends a berry. Use a disposable local profile for repeatable QA. The capture tool runs Chrome with an isolated browser context. The ordinary camp selection and camera controls still apply. The test recordings use the medic Clover, and move between locations with the developer teleport function.

## A walking route

1. At the Copper Acorn, look for the original cracked pot (15, 13) if the Quartermaster discovery is still at its first stage. Use the normal interaction twice to carry and throw. Pick up the key. Previously completed journals stay completed.
2. Visit Sorrel’s Garden west of the avenue. Pick herbs with the normal prompt to receive the existing mix of herbs, mushrooms and berries.
3. Approach the hare at Mill Grove from the east (-34.4, 11.8) in daylight. Feed it a berry. Watch it run toward the tree at (-37, 10). The original key still gates digging. The hare can return to the Captain. Its trust lasts for the camp session. Walk to the two timber stands and cut a tree. The stump and gathering timer remain intact. The hive is just south of the hare.
4. Walk into the loose boulder at (-32, 6). It stays within four metres of its start. West of it, light the five tufts by the lantern at (-40, 2). Use Warcamp weather to switch to rain. No permanent vegetation or structures are eligible for fire.
5. At the training entrance, pick up a stone at (-42, -4). Throw north and watch Yew step toward the sound, then return to his post. The practice bell to the west also draws his attention. Yew is the existing trial judge. Hostile combat AI is unchanged.
6. Inside the Academy, look by the desk at (-36, -16). Break the original crate and barrel. Each scatters three pieces with one shared pickup per container. Taking the parts calls the existing scrap gathering transaction. This counts toward the existing repair of the Little Quartermaster at the smith’s bench. Equip the brass key in Camp discoveries to also display it in the mech cockpit on next creation.

## What runs where

- CampFinds supplies the existing Use prompt, with E, controller Y or a touch on the prompt. CampProps shares the carry rig and collision flight with the stone. The leg of the marked road beside the Academy uses the existing release-candidate bend to avoid the stall.
- The Living World overlay reports device backend, frame and available GPU timing, local update cost, moving projectile speed, player position, prop and fire counts, room lock and recent sound events. It can toggle interactions, investigation, fire ignition and pushing, place stones, and change Warcamp time or weather.
- Camp objects stay local. The experimental actions lock on live room entry. The original quest and gathering workflows are unchanged. No new shared rewards, drop ownership, persistent fires, enemy damage or network commands are deployed.
- The old transport experiment stays under tests/living. Only tests load its mock players and objects. Its checkpoint and ordered delta tests do not demonstrate live-room support. Reconnection, host migration and concurrent reward validation for these new interactions still need actual room tests before multiplayer enablement.

## Verification

Run `npm run typecheck`, `npm test -- tests/livingCamp.test.ts tests/ironwildField.test.ts tests/campProps.test.ts tests/warcampGather.test.ts tests/warcampWorld.test.ts` and `node --test server/live/authority.test.mjs server/live/delta.test.mjs server/live/peers.test.mjs server/live/bellReconnect.test.mjs`.

With local Chrome and Python Playwright installed, run `python tools/living-capture.py` for desktop WebGL2 or append `touch gpu` for Chrome touch emulation on WebGPU. The tool prints the selected backend, interaction prompts and state samples, and records screenshots and WebM video in output/living. Touch emulation does not measure physical device performance. Timings from captured runs include recording overhead and are unsuitable for a frame-rate guarantee.
