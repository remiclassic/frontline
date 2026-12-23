# FRONTLINE — manual verification checklist

Version 0.6.0-alpha. This list is for a person at a real keyboard, mouse, screen and speakers.
It covers what automated tests and scripted browser checks **cannot** confirm.

Status key: `[ ]` not yet checked by a person · `[x]` checked, with date and initials.
Nothing here has been ticked by the development tooling: everything below is still open.

Run the game with `npm run dev` (or serve `dist/` after `npm run build`) and open it in a normal,
visible browser window.

## 1. Start-up and compatibility

- [ ] Landing page loads, screenshots show, **Play Now** opens the game.
- [ ] Loading bar advances and the menu appears (note the time on a cold cache).
- [ ] Chrome or Edge: Settings → "This browser" shows WebGPU **In use**.
- [ ] Firefox or Safari, or `play.html?webgl`: game starts on WebGL 2 and looks acceptable.
- [ ] Hardware acceleration switched off in the browser: the menu shows the software-rendering note.
- [ ] Private window: the menu notes that progress will not be kept; the game still plays.
- [ ] About & Data shows the right graphics card name and a sensible suggested quality.

### First Captain

- [ ] In a fresh profile, rotate the Captain. Change species, coat and colours. Check the feet stay planted and the view keeps its angle. Repeat the colour changes in close-up.
- [ ] Name the Captain using a phone in landscape. Confirm the name button and the starter option can each be tapped independently.
- [ ] Let the full camera descent play. Watch the roofline and vegetation for stalls or sudden gaps. Repeat with WebGL 2.
- [ ] Walk a few steps. Use **Play Conquest** in First orders and check that a casual battle starts with bots. On another fresh profile choose **Weapons drill** and check the instructions match the current aim controls.

## 2. Controls and feel (pointer lock cannot be scripted)

- [ ] Clicking Deploy captures the mouse; Esc releases it and pauses.
- [ ] Sprint in third person with an unscoped rifle. Hold right mouse or LT, check the sights line up, then release and check the previous camera returns. Repeat with toggle aim and **Aim over shoulder**.
- [ ] Take fire in solo and live play. Check direction, sound and HP lost through the downed transition. In a delayed live session check that grouped shots stay readable and the delay warning clears after recovery.
- [ ] Mouse look is smooth at low, default and high sensitivity; ADS sensitivity feels right.
- [ ] Sprint, crouch, prone, lean, jump and vault respond immediately and never get stuck.
- [ ] In Training → Movement, sprint and tap C to slide. Jump during the slide, tap C just before landing and jump out of the next slide. Repeat with Ctrl and with crouch set to hold.
- [ ] Double-tap a direction while standing and press Jump as the leading foot catches. Repeat from crouch to roll instead. Drop from a ledge while moving and tap C just before touchdown to roll. Check a normal landing without C as well.
- [ ] Sprint and change direction into an H dive. Try a slide into a dive. Check that you finish prone, can crawl and can queue a jump near the end of a dive or roll.
- [ ] Repeat in first and third person, including close to a wall and under low cover. Check the level horizon, hand and leg transitions, and smooth return to movement. Repeat with Reduced motion on.
- [ ] On a controller, sprint and use B → A → B to link slide, jump and landing slide. Hold L3 at speed and tap LB to dive. Release L3 first and check that no other action fires. L3 + R3 still switches view.
- [ ] In both camera views, press H and crawl forward, back and sideways while aiming, firing and reloading. Press H again to stand. Try R3 on a controller.
- [ ] Stand or crouch near a wall and hold Z or X. Check both sides, aim steeply upwards and fire. Release or move away and check that the brace clears. Repeat with LT and D-pad left or right.
- [ ] Weapon sway, recoil and recovery feel controllable on every weapon class.
- [ ] Reload, weapon switch and inspect animations line up with their sounds.
- [ ] Gamepad: sticks, triggers and menu navigation work after pressing any button.
- [ ] Rebinding a key in Settings takes effect and survives a reload.

## 3. Picture

- [ ] Each of the five battlefields at morning, afternoon, sunset and night: no black or pink surfaces,
      no flickering shadows, no popping terrain.
- [ ] Quality presets low / medium / high / ultra each visibly differ and none breaks the picture.
- [ ] Bloom, ambient occlusion and colour grade toggles each change the picture and can be turned off.
- [ ] Grass and tree wind sway is visible and not distracting.
- [ ] Soldiers: walk, run, crouch, prone, aim, reload, climb a ladder, fall when hit — no snapping limbs.
- [ ] First-person weapon does not clip through walls or the camera in any stance.
- [ ] Vehicles: wheels and tracks turn, suspension settles, rotor spins, boat wake shows.
- [ ] Vehicle seat cameras (driver, gunner, passenger, cockpit) are placed correctly in every vehicle.
- [ ] Drive a Lynx across Green Valley on a high refresh rate display. Check steady cruising, tight turns, braking and a hard stop against a wall in both views. Watch the hood and passengers as well as the horizon.
- [ ] Look for Emberwake near Green Valley E and Shatterbell near B. Collect with Use, switch back to your usual kit and swap the special. Check the case opens again when the map countdown ends.
- [ ] Ignite a watchtower and release fire. Check for visible flames, audible crackle and continuing damage. Finish it off, cross the rubble and start another match to check the ladder returns.
- [ ] Breach a rear wall, then bring down the whole house. Check its trim, windows and chimney at close range and from afar. Replay the collapse and scrub backward.
- [ ] In the Bastion, Warden and Heron, turn and fire at a nearby wall and a distant vehicle. Check the impact against the dot in both views, then switch seats and repeat. Confirm the hit marker on direct hits and the amber ring during reload.
- [ ] Aim over low cover in chase view. When the vehicle cannot clear it, the dot and impact should both land on the cover. Hold Left Alt and fire to check that free look spends no ammo.
- [ ] Stand still, let the sights settle and tap fire briefly on foot. Check the first impact against the dot in first person and over both shoulders. Hold fire to check recoil and spread.
- [ ] Explosions, smoke, tracers, muzzle flash and impact effects read clearly at 10 m and 200 m.
- [ ] Rain, snow, dust and fog look right and do not appear indoors.

## 4. Sound (by ear)

- [ ] Each weapon sounds distinct; distant fire is duller and delayed.
- [ ] Indoors is audibly different from outdoors (reverb and muffled ambience).
- [ ] Each vehicle type has a recognisable engine; helicopter rotor and boat wash are present.
- [ ] Footsteps change with surface; reload foley matches the animation.
- [ ] Radio voice is audible but never covers gunfire; subtitles match the radio text.
- [ ] Master, effects, ambience, interface and radio sliders each work; nothing clips at full volume.
- [ ] Night ambience (crickets, owl) and each map's ambience bed play.

## 5. Interface

- [ ] 1280 × 720, 1920 × 1080, 2560 × 1440, 3840 × 2160: menu and HUD fit, text is readable.
- [ ] Ultrawide (21:9 and 32:9): HUD stays near the centre of view, nothing is cut off.
- [ ] Resizing the window during a battle keeps the HUD and picture correct.
- [ ] Lean HUD, HUD size, colour-blind palettes, captions and reduced motion each behave as described.
- [ ] Tactical map opens, pans, zooms, and orders can be given by clicking objectives.
- [ ] Every menu can be operated by keyboard alone with a visible focus ring.

## 6. Training

- [ ] Each of the 15 drills can be completed with real input and shows a completion tick.
- [ ] Page Down / Page Up / Home move between drills and travel to the drill area.
- [ ] Boat drill (Broken Coast) and helicopter drill are completable by a new player.
- [ ] Training can be skipped entirely; Quick Play starts a battle in one click.

## 7. Battles

- [ ] One full battle on each battlefield, 12 v 12, normal difficulty: fair, no stuck AI, ends correctly.
- [ ] One 20 v 20 battle: playable frame rate on the target machine.
- [ ] AI uses vehicles, helicopters drop troops and return, medics revive, engineers repair.
- [ ] Watch for AI on ladders and in boats (rare in normal play — see Known limitations).
- [ ] Each game mode starts, scores and ends correctly.
- [ ] Results screen, service record and unlocks update after the battle.

## 8. Editor

- [ ] Raise, lower, flatten and smooth by dragging feel continuous; undo reverts one stroke.
- [ ] Paint, trees and clear by dragging; brush size with `[` and `]`.
- [ ] Placement outline turns red over water, steep ground and other objects; Shift-click overrides.
- [ ] Shift-click multi-select, group drag, Ctrl+D duplicate, Delete, snapping (G), nav overlay (N).
- [ ] Validation warnings jump to the problem when clicked.
- [ ] Save, reopen from the thumbnail list, play-test, export to file, import the file in another browser.
- [ ] A battlefield saved with an earlier version still opens and plays.

## 9. Saved data

- [ ] Export backup, delete all data, import backup: settings, career and battlefields return.
- [ ] Importing a damaged or unrelated file is refused with a clear message and changes nothing.

## 10. Performance (visible window only)

- [ ] Settings → Benchmark → **Full suite** on WebGPU; copy the JSON into `docs/PERFORMANCE.md`.
- [ ] `play.html?webgl&benchsuite` for WebGL 2.
- [ ] Run the suite a second time and confirm the comparison column appears.
- [ ] 30 minutes of continuous play: memory in the browser task manager stays level.

## 11. Hosting

- [ ] `npm run build`, serve `dist/` from a plain static server in a sub-folder: landing page and game load.
- [ ] With the network tab open, confirm no requests are made after the page has loaded.

## 12. Phase 5 additions (0.5.0-alpha)

Automated tests and the browser self-test cover the rules behind each item below; these checks are about how
they look, sound and feel with a real mouse, keyboard and screen.

### Large battles
- [ ] Custom Battle at 32 v 32 and 50 v 50 on every battlefield: note real FPS from the in-game benchmark suite
      (visible window) and whether the size is then marked "Recommended here".
- [ ] 50 v 50 for 15 minutes: memory in the browser task manager stays level.

### Infantry, classes and medical
- [ ] Each of the eight classes: loadout, ability key and HUD hints make sense.
- [ ] Bleeding, bandaging, being revived and reviving feel readable; the bleed warning is noticeable.

### Commander mode and squads
- [ ] O (or TAKE COMMAND) opens the command post; RETURN TO THE FIELD puts you back on the deploy screen.
- [ ] Map: drag to pan, wheel to zoom, filter chips, legend, grid reference under the cursor.
- [ ] Right-click menu orders a squad, a fireteam, a vehicle and a supply truck; the units carry them out.
- [ ] SQUADS dialog: rename, change purpose and leader, move a soldier between squads, create a squad.

### Construction and logistics
- [ ] In Forward camps & defenses, enter and exit the truck. Preview with B and cancel. The truck keeps all its supplies.
- [ ] Confirm on a solid outline. The camp gets 150 supplies. F in Build unloads the remaining cargo. B opens and closes Build on foot.
- [ ] Move and rotate a wall into a blocked site. The dashed preview explains the issue and confirming costs nothing.
- [ ] Place a wall and a Ward turret on clear ground. Stay close until the Ward reads Guarding and its range appears on the map.
- [ ] Repeat the drill with the touch controls. Unload, the eight structure tiles, Rotate, Place and Back are reachable.
- [ ] A structure rises while soldiers work on it; repair tool repairs it; hold U takes it down with a refund.
- [ ] Spawn shelter appears as a deploy point; medical station heals; repair station repairs vehicles.

### Vehicles
- [ ] On Green Valley, nudge a hay bale with the Mule, brake and watch it roll to a stop. Hit a second bale at speed and drive through the straw without snagging.
- [ ] Reverse into a barrel. Check that it tips, stops at a wall and leaves its old location clear. Rewind the 3D replay and check that the barrel returns to its starting position.
- [ ] Drive parallel to a fence, then through it. Only the contacted panels should break. Repeat with Structural damage off and check that they stay intact.
- [ ] Damage a vehicle until mobility and equipment show damaged/out of action on the HUD; it slows / cannot fire.
- [ ] A crewman's field fix and the base repair bring components back; L lets passengers out.

### Factions, battlegroups and layers
- [ ] The two sides look different (chest badge vs sleeve chevron, shoulder armour vs scarf) at 10 m and 50 m.
- [ ] By ear: the two factions' radio voices are distinguishable and not unpleasant.
- [ ] Custom Battle layer cards: previews match the battle that loads; a sides-swapped layer starts each side at
      the other headquarters.
- [ ] Each battlegroup fields the vehicles and squads its description promises.
- [ ] Editor → Layers: copy, rename, reorder objectives and playtest a layer.

### Modes
- [ ] Random Advance and Secure: unseen objectives show as "?" on the HUD and are missing from the map,
      compass and world markers; they appear as the front reaches them. The same route seed gives the same route.
- [ ] Territory Control: the map shows owned regions, cut-off ground (hatched), the regions you can attack next
      (dashed) and capture bars; the HUD shows the region count.

### Operations and scenarios
- [ ] Play Operation Riverline through: a win and a loss lead to different next missions; carried-over tickets
      and supplies appear in the next battle; the completion summary appears.
- [ ] SCENARIOS: copy an example, change forces, goals, an event and a wave, save, duplicate, export the file,
      delete it, import the file again, and playtest.
- [ ] Import a hand-edited file with mistakes: the problems are listed and nothing breaks.
- [ ] Timed events in a scenario: radio messages appear and are heard; weather visibly changes.

## 13. Phase 6 additions (0.6.0-alpha)

The rules behind each item are covered by automated tests and the browser self-test; these checks are about how
they look, sound and feel. Nothing below has been checked by a person.

### Battlefields
- [ ] Each new battlefield in first person (Alpine Divide, Reactor Zone, Mediterranean Coast, Emerald Jungle,
      Capital District): landmarks read at a distance, no floating or buried props near objectives, paths
      between objectives can be walked and driven.
- [ ] An editor battlefield resized to 1200 m: distant terrain does not visibly pop when walking; grass fades out
      rather than vanishing in a line.
- [ ] By ear: the five new ambiences (alpine wind, reactor hum, harbour, jungle, city) sound right and loop cleanly.

### Factions and battlegroups
- [ ] Each of the six factions at 10 m and 50 m: headgear, torso, insignia and vehicle paint are distinct, and the
      two sides of every pairing can be told apart at a glance (including in night and fog).
- [ ] By ear: the six radio voices are distinguishable and not unpleasant.
- [ ] Custom Battle matchup: faction chips, signature battlegroup cards and the centre comparison read clearly at
      1280×720 and on a narrow window.

### Campaigns and missions
- [ ] Play one campaign start to finish (any branch): briefings, deploy mission card, goal markers (TAKE / HOLD /
      DEFEND), goal-complete banners and radio lines, results block and the final debrief table.
- [ ] Play each defence mission once: is the point defensible by a person? Note Ice Bridge and the Crossing in
      particular (the AI loses them quickly).
- [ ] Difficulty dots match how hard each mission felt.

### Browse, presets and packages
- [ ] BROWSE: search, every filter and sort, favourites survive a reload, Recent fills as you play, Random Pick and
      Quick Play start something sensible.
- [ ] Custom Battle → Rules: Arcade, Tactical and Simulation-lite feel different; changing a rule by hand shows Custom.
- [ ] PACKAGES: export a package with a scenario on your own battlefield, delete both, import the file on another
      browser or profile, and play it. Import the same file twice: the second copy is renamed, nothing is lost.
- [ ] Download works in Chrome, Edge and Firefox; the file name is sensible.

### Loading and performance
- [ ] Changing battlefield shows the stage messages and the bar moves; no white flash or half-built frame.
- [ ] First open of the editor after a fresh load: the short "Loading the editor" note, then the editor.
- [ ] `?benchsuite` and `?benchsuite&webgl` in a visible window; record FPS in `PERFORMANCE.md`.

### Phones and tablets
- [ ] On a real Android phone (Chrome) and an iPhone (Safari): the page opens, asks to be turned sideways when upright,
      and the menus can be read and tapped.
- [ ] Android: the first tap goes fullscreen and locks landscape. iPhone: Add to Home Screen opens full screen.
- [ ] Stick, look, FIRE (drag while firing), AIM, JUMP, RELOAD, CROUCH, PRONE, GRENADE, SWAP, USE, REVIVE · FIX,
      ORDERS (hold and slide), MAP, SCORE, pause and the ••• drawer all respond with two thumbs at once.
- [ ] In landscape, check the character stays visible between the pads on both shoulders. Verify the minimap, health, three ability icons and team scores on a short phone and a tablet.
- [ ] Slot Spring step and Mending mist. Check the first jump gets a boost, and mist waits until you slow beside an injured ally. Turn off Auto abilities in •••, reload the game and confirm the icons wait for a tap. Turn it back on in Settings.
- [ ] Keep the stick fully forward, tap Aim, zoom to 3× and drag Fire. Try 6× with a scoped gun. Check Wide, switching equipment and respawning. Try slow adjustments, fast turns and a double-tap with a held second drag. Releasing the gesture or rotating the phone should stop firing.
- [ ] Tap Aim or Crouch to reveal Prone and Lean. Tap Prone and drag Fire while pushing the stick forward. Stand and hold Lean L or Lean R while dragging Fire upwards. Enable Always show Lean and Prone in Controls, reload, then check the buttons remain visible while standing. Turn it off and check the training controls.
- [ ] Board a vehicle. Verify Exit sits above the stick, seat and camera stay separate from Fire, and the action drawer stays at the right. Return to infantry and confirm the Fire position is unchanged.
- [ ] Sprint with the stick. Check that CROUCH and PRONE change to SLIDE and DIVE. Tap SLIDE, then JUMP, then CROUCH just before landing. At rest, crouch and tap ROLL while steering.
- [ ] Bleeding shows a BANDAGE button beside the prompt; holding it bandages.
- [ ] Drive a vehicle and fly the helicopter (UP / DOWN) by touch.
- [ ] A 12 v 12 battle for 10 minutes: frame rate, heat and battery are acceptable.

## Phase 8B · 0.8.1-alpha

These are pending human checks. Use a separate profile for scripted self-tests.

- Quick Play from the menu. Check focus, pausing and resuming with keyboard and touch. Try a small landscape phone with safe areas, real orientation changes, fullscreen and an attached controller.
- Switch shoulders beside trees and door frames. Vary chase distance between 2 and 5 metres. Try stairs, uneven ground and swimming with reduced motion enabled.
- Drop two supply types together. Collect each from the pack. Confirm a closed wall prevents sharing and pickup.
- In Training try Haven evacuation, Tower lookout, Opening the gate and Bison recovery. Check the prompts with both key bindings and touch. Retry after dropping a patient or releasing the cable.
- On each castle, follow a medic into a gallery and up the exterior ladder. Interrupt a rescue. Check the substitute rescuer and the stairs with several squadmates.
- Attempt a gate closure while the bridge is occupied, then step clear. Check visibility of the moving gate, audio from both sides and reopening. Repeat with destruction disabled.
- Observe an AI recovery and try taking the vehicle back mid-job. Check damaged mobility and mixed passenger species during tight turns. Check wreck collisions, respawn and restarting the same map.
- Play full-length Siege on both teams. Record first capture time, stalls, alternative routes and where the HUD obscures a destination. Check long-session memory and frame pacing on physical hardware.

## Woodland Realms · pending human verification

- [ ] Start from a fresh browser profile, run offline with only localhost available, change controls and restore an older JSON backup.
- [ ] Test 640×320, notched phones, tablets and controller focus. Switch orientation during Photo Mode. Confirm fullscreen recovery and multi-touch movement.
- [ ] Complete all three new modes on both teams. Check HUD discovery, dominance and spawn distances. Try waves with a blocked outpost and a courier cancellation.
- [ ] Play a Grand Campaign to defeat and victory, with a defense, a restart and a companion reunion. Verify autosave under real quota pressure.
- [ ] Listen to the campaign cue and verify audio sliders. Check character lines, faction reputation and unlocks. Inspect movement, clipping, weather previews, PNG exports and resuming play.
- [ ] Seek through a full replay, advance a playlist through difficulty changes and run ten rounds while monitoring memory.
- [ ] Capture visible 1080p frame pacing and sustained mobile thermal behavior. Compare WebGPU and WebGL 2. Keep large sizes experimental.

## Phase 9B · Remaining human sign-off
- [ ] Finish full matches on each castle as both sides. Observe gate transitions, interior rescues, vehicle exits and route recovery, especially Frostwatch.
- [ ] Play five campaign battles without forcing outcomes. Resume a slot after a browser restart. Verify the opponent, costs, specialized force fallback, bonds, win and defeat cues.
- [ ] On iPhone Safari and Android Chrome verify landscape safe areas, three simultaneous touches, rotation, interrupted play, photo export and small-screen dialogs. Check 640 × 320 or comparable short viewports.
- [ ] Try controller-only, keyboard-only, reduced motion, contrast and muted play. Listen for repeated or overlapping audio. Judge passenger clearance and gait transitions on all rigs.
- [ ] Run long 20v20 and experimental larger games. Record thermals, memory and frame pacing across repeated sessions. Use disposable profiles for quota and interrupted restore tests.

## 0.10.5-alpha hardware sign-off

Record device, browser, graphics backend and preset for each pass. Keep a photo or recording of failures.

- [ ] On Android Chrome and iPhone Safari, open Quick Play from portrait, rotate to landscape and try fullscreen from a touch gesture. Check safe areas, camera cutouts, browser bars, minimap, gauges and all four screen corners.
- [ ] Walk and turn simultaneously, sprint, open the pack, board a vehicle and return to the field. Interrupt with the app switcher, lock the screen, then resume. Verify no stuck inputs, blank canvas, repeated pause or silent audio.
- [ ] Play a 30-minute match rotation on battery power. Record heat, frame pacing, screen dimming and any resolution changes after ten and thirty minutes.
- [ ] With a physical controller alone, navigate deployment, atlas, inventory and results. Disconnect and reconnect mid-match. Check stick drift, focus and button hints.
- [ ] Test reduced motion, zero arm sway, text scale, contrast and each bus mute. Listen on speakers and headphones for harsh transients, lost calls, looping notes and abrupt music transitions.
- [ ] Compare [the gallery](phase10b/gallery.html) with live play at near and far distances. Check carry starts, headwear and dashboard clipping. Repeat a late campaign save and reload with companions enabled.

Browser emulation covers layout and scripted input only. No physical-device approval is recorded here.
