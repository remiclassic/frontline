# FRONTLINE — manual verification checklist

Version 0.4.0-alpha. This list is for a person at a real keyboard, mouse, screen and speakers.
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

## 2. Controls and feel (pointer lock cannot be scripted)

- [ ] Clicking Deploy captures the mouse; Esc releases it and pauses.
- [ ] Mouse look is smooth at low, default and high sensitivity; ADS sensitivity feels right.
- [ ] Sprint, crouch, prone, lean, jump and vault respond immediately and never get stuck.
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
