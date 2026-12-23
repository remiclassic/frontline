# FRONTLINE release notes

## 0.6.0-alpha (Phase 6)

Everything from 0.5 is still here and older saves, battlefields, scenarios and campaign progress load unchanged.
Nothing in this release has been played by a person yet; see `MANUAL_CHECKLIST.md` section 13 and
`KNOWN_LIMITATIONS.md`. No frame rate has been measured; 32 v 32 and 50 v 50 stay experimental.

### Stability (M1)
- AI soldiers route around field structures and sandbags as they go up (the navigation grid now updates).
- AI medics drag casualties into cover under fire; damaged AI armour drives to a repair station or headquarters.
- Cheaper sky, cloud, snow and terrain shading: GPU time per frame on the test machine went from about 15 ms to 10 ms.
- Adaptive resolution steps on frame time with a target of 30, 45 or 60; pointer-lock failures pause with a note.

### Larger battlefields (M2)
- Battlefields from 400 m to 1200 m: terrain in chunks with distance detail, distance culling of ground cover and
  scenery, size-aware navigation, territory grids and tactical maps. The editor can resize a battlefield.

### Five new battlefields (M3)
- **Alpine Divide** (800 m), **Reactor Zone** (800 m), **Mediterranean Coast**, **Emerald Jungle** and
  **Capital District**, each with its own landmarks, trees, buildings and ambience, six layers each, and the new
  props, sites and trees available in the editor.

### Four new factions (M4)
- **Aurora Highland Guard**, **Karst Republic**, **Tidewater League** and **Ironwood Free Corps** join the Northwind
  Coalition and the Meridian Pact. Each has its own uniform, headgear, silhouette, insignia, equipment colours,
  vehicle paint, headquarters, radio voice and interface accent. Any two factions can meet; all share the same
  weapons and rules.

### Battlegroups and the matchup screen (M5)
- A signature battlegroup per faction (Northwind Rearguard, Meridian Strike Column, Highland Mountain Patrol, Karst
  Bastion Brigade, Tidewater Marine Landing Group, Ironwood Ranger Company). Custom Battle shows both sides side by side with armour value, tickets and role mix.

### Six campaigns (M6)
- **High Pass, Containment, Blue Shore, Green Canopy, Iron Capital, Long Road**: 36 missions with branching on win
  and loss, carried-over tickets and supplies, briefings and a debrief at the end. The two 0.5 operations remain.

### Example scenarios (M7)
- 27 examples (24 new) across all ten battlefields and six factions, with previews, difficulty and length.

### Mission presentation (M8)
- A mission card on the deploy screen, optional objectives, TAKE / HOLD / DEFEND tags on objective markers,
  objective-complete banners and a Goals column in the campaign debrief.

### Simulation and presets (M9)
- `npm run missions` plays every campaign mission and example AI against AI with fixed seeds; every simulated battle
  now starts on a freshly built battlefield, so the same seed always gives the same battle.
- The commander AI follows scenario goals and defenders start in position; defence attackers must hold the point
  for 90 seconds. Rules presets in Custom Battle: Arcade, Tactical, Simulation-lite, Custom.

### Browse (M10)
- One place for everything playable: search, filters, sorting, favourites, recently played, Quick Play and a random
  pick.

### Packages (M11)
- Share battlefields and scenarios as one file. Imports are previewed first, never overwrite anything and never run
  code.

### Loading (M12)
- The editor loads on demand, Three.js is cached separately, and changing battlefield shows each loading stage.

### Release (M13)
- Regression tests for 0.5 saves and files; updated README, landing page, performance notes, known limitations,
  scenario and package format and manual checklist. 33 test files, 345 tests; browser self-test 19 of 19 on WebGPU
  and WebGL 2.
