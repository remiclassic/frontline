# FRONTLINE 0.5.0-alpha — known limitations

What this release does not do yet, or does only partly. Grouped by the Phase 5 milestone that added the feature.
"Not verified by a person" means the automated tests and the scripted browser self-test pass, but nobody has yet
checked it at a real keyboard, mouse, screen and speakers (see `MANUAL_CHECKLIST.md`).

## Across the whole release

- **No real frame rate has been measured.** Every performance figure in `PERFORMANCE.md` is a frame time taken with
  frames stepped by script in a browser pane that was not on screen. 32 v 32 and 50 v 50 therefore stay
  experimental, and no size is marked recommended until the in-game benchmark suite measures it in a visible window.
- Only one machine has been measured (Intel UHD integrated graphics).
- Pointer lock, gamepads, sound by ear and how things feel have not been verified by a person for anything added in
  this phase.

## Rendering and battle size (M1, M2)

- The frame is limited by pixel shading on integrated graphics; at 1600×950 a 12 v 12 frame takes roughly 18–29 ms
  depending on the map and the view. Lower the quality preset or render scale on such machines.
- Draw calls rise with battle size (one sub-draw per visible soldier body part in the batch).
- Soldier names repeat above 15 a side; the HUD squad list shows five squadmates at the two largest sizes.
- Battlefield vehicle pools were designed for 12 v 12, so the extra transports at 32 and 50 park in a row.

## Infantry, classes, medical (M3–M5)

- AI medics revive and bandage, but do not drag wounded soldiers into cover.
- Class balance has been tuned by automated battles only.

## Commander mode and squads (M6, M7)

- To take command the player must be alive, not hurt in the last 5 seconds, or already on the deploy screen.
- Orders go to squads, fireteams, vehicles and supply trucks; there is no artillery or air support to call.
- Squad changes made in the SQUADS dialog last for the current battle only.

## Construction and logistics (M8)

- Structures add colliders but the navigation grid is not rebuilt, so AI soldiers may try to walk through new walls
  and barriers and have to steer around them; walls can be placed on cells the navigation grid already marks
  blocked.
- AI engineers build only near their own outposts and keep a 70-supply reserve; they do not plan defensive lines.
- Structures are not saved with battlefields made in the editor; they belong to one battle.

## Vehicles (M10)

- Component damage picks mobility or equipment at random (half each), not from where the vehicle was hit.
- AI crews do not drive to a repair station on their own; they wait for the base repair or an engineer.

## Factions, battlegroups and layers (M11, M12)

- Faction differences are small geometry details (badge, chevron, shoulder armour, scarf) and colour; there are no
  separate vehicle models per faction.
- Battlegroup balance has been checked with automated battles only.
- A layer that swaps the sides rebuilds the battlefield when the battle starts, which takes a moment.
- Layer previews in the editor have no terrain picture behind them.

## Modes (M13)

- **Random Advance and Secure**: the route is the battlefield's objectives in west-to-east order with some middle
  ones left out; it never branches. The AI of each side only knows what that side has revealed, which is the same
  rule as for the player.
- **Territory Control**: regions are a fixed 6 × 6 grid of 100 m squares, not shaped to the terrain. Water regions
  count like any other. The legend on the tactical map does not yet explain the territory overlay.
- **Operations**: two built-in operations. Players cannot make their own operations yet. Replaying a mission that
  has already been recorded (PLAY AGAIN on the results screen) is practice and does not change the operation.

## Scenario editor (M14)

- Scenarios cannot place individual soldiers, vehicles or structures, and have no trigger areas; events run on time
  only.
- A scenario that names a player-made battlefield works only on a device that has that battlefield.
- The player always takes the first place in their side's first squad.
- Import accepts files up to 512 KB; PASTE JSON uses the browser's prompt box.
