# Frontline Ascendant · Ink & Iron

This local build applies a shared visual system across three presentation levels. The scope remains open. It has not been published to the game servers or Pages.

[Visual review](gallery.html) · [Screen register](screens.csv) · [Source discovery](inventory.csv) · [Chart timings](benchmark.json)

## Coverage

The register identifies 89 screens and routes from the game UI, Warcamp station switch and named overlays. 63 have shared styling and a pair of visually reviewed captures. 26 still need review. This is a lower bound. A route can contain several tabs, dialogs and conditional states. The 317-file source discovery list is a static search including CSS, generated DOM, canvas and mixed rendering code. Some matches may be incidental. It records the initial audit and does not certify migration.

The gallery includes before and after captures where the original flow was captured. No matching baseline was captured for the Captain screen. The first baseline visit reached the introductory film. Some earlier screenshots precede final style refinements. Open a capture at full size to inspect it.

## Implementation

* Shared rules in public/ink-iron.css use the existing Anton and Field fonts, campaign art, Marshal Rowan engraving, and species portraits. New programmatic graphics include cut edges, layered paper, a map grid and shield-shaped objectives. No new generated raster assets.
* The title, roster, menu and startup screens inherit the brand treatment. Management screens share typography, selected states, controls and focus styling. The modal manager restores focus to an available trigger.
* The field HUD follows the player's species, preserves team colours and scales back ornament on touch. The chart keeps game coordinates and draws its tint underneath tactical data. Lighting follows the renderer's night value. This is global lighting adaptation, without per-pixel sampling.
* Open /ink-lab.html on the Vite development server for the interactive component gallery. It is outside production build inputs. The gallery covers paper, navy, icons, character and weapon data, buttons, inputs, dialog, lighting, sample statuses and loading. It does not cover every component state.

## Verification

Chrome at 1440 by 900 and landscape touch emulation at 844 by 390. Screens were reached via menu actions, game methods, or controlled local state in isolated browser profiles. A subset was reviewed with the 3D loop paused to stabilize captures, so these checks cover panel layout only. Some fitting previews lack the live mesh in the stills. Match state captures include forced UI transitions and do not prove a full round or reward settlement. No external account was authenticated. No inventory or purchase was submitted.

* Production build and TypeScript passed. Ten targeted suites passed, 45 tests total. Coverage includes accessibility, Captain slots, HUD markers, training, loot, squad and map HUDs, twilight hysteresis and canvas state. No full-suite claim.
* Keyboard focus returned to Settings on both layouts. Escape closed the component dialog. A simulated standard gamepad triggered seven mapped buttons and released them without stuck actions. Physical controller navigation, controller focus across menus and device-specific touch ergonomics remain unverified.
* In Chrome, ten batches of 100 draws of a 192-square canvas with a fill, tint, grid and five markers measured about 0.49 ms per draw for the middle batches. This includes a readback per batch. It is an isolated timing, not gameplay FPS. The contrast test switched to night at 0.61, retained it at 0.48 and returned to day at 0.39. Bright explosions, fog, snow, dark interiors and live low-end GPU performance still need coverage.

## Open work

loading, live-party, benchmark, field-emotes, frostChart, highlights, realm, wc-apartment, wc-bench, wc-buildview, wc-companion, wc-decorate, wc-emotes, wc-fire, wc-hearth, wc-ironseal, wc-life, wc-lodge, wc-march, wc-mechs, wc-moonbook, wc-photo, wc-projects, wc-rangebook, wc-rumour, wc-talk.

The Frostfall chart requires an active expedition ledger. Multiplayer, voice and account flows require suitable sessions. Remaining unvisited stations and match states need dedicated checks. The design pass does not yet replace every legacy component or every canvas label. In particular the full training checklist is still visible on desktop, and some mode-specific gold or green controls remain. The missing separate Captain reference was handled using the supplied website and HUD examples and the game's existing roster flow.
