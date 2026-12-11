# FRONTLINE

A single-player tactical battlefield game that runs in the browser. Three.js on WebGPU with a WebGL 2
fallback, TypeScript, Vite. No backend: everything is static files, and all art and sound is generated at
run time.

Version 0.5.0-alpha (Public Alpha).

## Run it

```
npm install
npm run dev
```

Then open the address Vite prints. `index.html` is the landing page; `play.html` is the game.

## Check and build

```
npm run check
```

That runs the TypeScript check, the automated tests and the production build. The build goes to `dist/`.

## Host it

Copy the contents of `dist/` to any static host (it uses relative paths, so a sub-folder works). There is
no server component, no analytics and no cookies. The game stores settings, progress and player-made
battlefields in the browser's local storage only.

## Address options for `play.html`

| Option | Effect |
| --- | --- |
| `?webgl` | Use the WebGL 2 renderer even where WebGPU is available |
| `?selftest` | Run the in-browser integration test and show the results |
| `?benchsuite` | Run the full benchmark suite (keep the window visible) |
| `?bench&size=12&frames=1800` | Run one benchmark scenario |
| `?map=coast` | Load a given battlefield behind the menu |
| `?debug` | Play without capturing the mouse (for automated checks) |
| `?profile&size=12` | Freeze one battle frame and show what each part of the picture costs |

## What is in 0.5.0-alpha

- **Battles from 6 v 6 to 50 v 50.** 32 v 32 and 50 v 50 are experimental: a size is only marked recommended
  after the in-game benchmark suite has measured it on screen on your device.
- **Infantry, eight classes and medical care**: bleeding, bandages, revives, medics and field care.
- **Commander mode** (O, or TAKE COMMAND on the deploy screen): a command post with the tactical map, squad,
  vehicle and logistics orders, reports, and squad management (rename, leaders, fireteams, moving soldiers).
- **Construction and logistics**: construction and ammunition supplies, outposts, and seven field structures
  (B near an outpost) with build progress, repair, take-down and AI engineers.
- **Vehicle depth**: mobility and equipment damage, crew roles, field repair, passengers, configurable respawn
  delays and ticket costs.
- **Factions and seven battlegroups**, chosen per side in Custom Battle.
- **Map layers**: at least six per battlefield, with previews, random selection and an editor panel.
- **Modes**: Conquest, Advance and Secure, **Random Advance and Secure**, **Territory Control**, Frontlines,
  Invasion, Convoy, King of the Hill, Team Deathmatch, Survival and Sandbox.
- **Operations**: connected offline missions where each result picks the next battle and leftover tickets and
  supplies carry over.
- **Scenarios**: a scenario editor with forces, goals, timed events, reinforcement waves, weather changes and
  victory conditions. Scenarios are plain JSON, validated field by field and never run code; they can be saved,
  duplicated, exported, imported and playtested.

## Documents

- `docs/MANUAL_CHECKLIST.md` — what a person still has to verify by hand.
- `docs/PERFORMANCE.md` — how to measure performance, and what has been measured.
- `docs/KNOWN_LIMITATIONS.md` — what 0.5.0-alpha does not do yet, by area.
- `docs/SCENARIO_FORMAT.md` — the scenario file format.

## Layout

- `src/sim` — the battle simulation (no rendering), modes, scenarios and battlegroups.
- `src/render` — renderer, terrain, soldier and vehicle views, effects.
- `src/world` — battlefield definitions, layers, layout, navigation, validation.
- `src/core` — settings, saves, career, training and operations.
- `src/editor` — the battlefield editor.
- `src/ui` — menus and HUD, design tokens in `tokens.css`.
- `src/audio` — synthesised sound.
- `src/dev` — the in-browser self-test.
- `tests` — headless tests (vitest).

Landing-page screenshots in `public/shots/` are captured from the running game: open `play.html?debug` in
the dev server and call `__game.shot('name')` from the console.
