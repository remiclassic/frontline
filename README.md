# FRONTLINE

A single-player tactical battlefield game that runs in the browser. Three.js on WebGPU with a WebGL 2
fallback, TypeScript, Vite. No backend: everything is static files, and all art and sound is generated at
run time.

Version 0.4.0-alpha (Public Alpha).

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

## Documents

- `docs/MANUAL_CHECKLIST.md` — what a person still has to verify by hand.
- `docs/PERFORMANCE.md` — how to measure performance, and what has been measured.

## Layout

- `src/sim` — the battle simulation (no rendering).
- `src/render` — renderer, terrain, soldier and vehicle views, effects.
- `src/world` — battlefield definitions, layout, navigation, validation.
- `src/editor` — the battlefield editor.
- `src/ui` — menus and HUD, design tokens in `tokens.css`.
- `src/audio` — synthesised sound.
- `src/dev` — the in-browser self-test.
- `tests` — headless tests (vitest).

Landing-page screenshots in `public/shots/` are captured from the running game: open `play.html?debug` in
the dev server and call `__game.shot('name')` from the console.
