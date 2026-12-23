# Frontline Ascendant mobile review

The original 844 × 390 local Warcamp had simultaneous account and activity bars, Fieldwork, a keyboard hint, permanent Use and View buttons, and overlapping priorities between exploration and deployment. The live session also owns separate chat and connection controls. The redesign uses the existing Warcamp page history, the touch combat modes and native modal dialogs. Physical camp stations retain their original handlers.

## Navigation

| Entry | Destinations |
| --- | --- |
| Portrait | Change Captain and character management |
| Compass | Headquarters map and station directory. Choose World map for Ascendant |
| Deploy | Grand War Table, Live and party, settings, selected mode and its launch or setup action |
| Menu → Play | War Table, Quick Play, Story Mode, Sword Arena, Practice, Vehicles, Last Light |
| Menu → Character | Barracks, Armory, inventory, locker, Tailor, armour, squad wardrobe, celebrations, mechs, progression |
| Menu → World | World and camp maps, challenges, journal, hunts, Wild Frontiers, Fieldwork, photo mode |
| Menu → Social | Live and party, chat and calls when available, company, residents, emotes, tavern, gym |
| Menu → Services | Crafting, gathering, workshop, smith, sewing, shop and housing |
| Menu → System | Settings, Touch layout, camera view, binoculars, orientation, saves, sync when available and exit |
| Locker header | Section selector, Expand, Close. Search and Filters sit above the gear list |
| Deployment | Class, Team, spawn point and Deploy |
| Combat | More opens Fieldwork, Score, Orders-related actions and gear. Pause opens Edit controls |
| Results | Summary and Scoreboard share one view with replay and return actions |
| Live | Party, Servers, Social and Records. Party invitations appear directly below the tabs |

Touch layout saves presets and preferences in the existing settings store. Drag the two groups vertically within their respective thumb zones. Left-handed mode swaps sides. Combat has a separate editor with six swappable action slots. Aim and Fire stay anchored. The layout adapts to resizing and supports Immersive, Balanced and Tactical presets. The portrait number is the existing career rank, starting at 1.

## Verification

- Chrome with WebGL 2 and synthetic touch input, at 568 × 320, 667 × 375, 812 × 375, 844 × 390, 915 × 412, 932 × 430, 1024 × 768, 1366 × 1024 and 1920 × 1080. The review script checks primary control sizes, viewport bounds and the element at each tested control’s center. It exercises Deploy, Conquest selection without launching a match, Back, System, layout editor, Fieldwork and Close. It opens additional stations programmatically for screenshots. A separate mouse run opens the desktop table at 1920 × 1080.
- The 844 × 390 offline guest measurement summed visible bounding rectangles for Warcamp HUD buttons, joystick and Fieldwork. The baseline had 21 targets using 64,259 square pixels (19.52%). The revision had 7 using 18,981 (5.77%). This is a 70.5% reduction in control area. It excludes labels, online overlays and transient messages.
- The median synchronous cost of creating the War Table, forcing layout and closing it across 14 iterations was 12.9 ms before and 2.9 ms after on this host. This microbenchmark excludes painting and GPU frame time. The Warcamp JavaScript and CSS bundles together grew from 1,032,101 to 1,057,743 bytes before compression.
- TypeScript and Vite production bundling passed. Local preview uses the existing public assets. Optional trailer files were absent. The full Vitest rerun reported 4,081 passed and one skipped. Enabling the optional suite separately with `PEER_COMBAT=1` ran all 30 two-player practice story battles successfully. The film mocks now implement the renderer entry point. The batch tests mark actors explicitly and inspect the separate prop pool.
- Reproduce with Chrome, playwright-core and a local preview using `node tools/mobile-camp-review.mjs http://127.0.0.1:5394`. Screenshots go under `tmp/mobile-review`. The review uses a new browser context, a low graphics preset and no existing account.

## Additional checks

The local gallery at `tmp/mobile-review/full.html` groups before and after captures. Select an image to inspect its original resolution. The preview runs the production bundle at [Play](http://127.0.0.1:5394/play.html?camp&touch&webgl&nowarm) and uses the project's public assets.

- Run `node tools/mobile-game-review.mjs game-release http://127.0.0.1:5394 --matrix` for inventory, loadout, settings, deployment, combat, pause and results at all nine sizes. Additional views include the world map, modes, vehicles, action tray, control swap and scoreboard. A synthetic downed state and an immediate results render exercise those panels without playing a full round. The inventory stress check clones 90 rows in the browser without touching saved gear.
- Run `node tools/mobile-game-review.mjs game-extra http://127.0.0.1:5394 --extras` for housing, tavern, gym, mechs, emotes, hunts, workshop, statistics and settings tabs. Both scripts check 44 CSS pixels on visible controls hit at their center. Offscreen, occluded and custom canvas controls need separate review.
- Run `node tools/mobile-social-review.mjs` with free loopback ports 44700–44705. Two local clients with fixture accounts exchanged Warcamp and party messages, created and joined a private party and recovered from forced offline mode and socket closure. An injected invitation, long message, simulated long roster, expanded German heading and competing notifications tested presentation. These are separate from a live production invitation or a full party of connected clients.
- Run `node tools/mobile-gallery.mjs` after capturing all groups. The review checks actual rendered pages. It does not compare fixed pixel baselines because the scenes are animated.
- The full suite ran before final presentation and input fixes. Focused journal, camp map, cloud, save and mobile surface tests passed again, with 59 checks.

## Follow-up verification on December 18

- `node tools/mobile-rare-review.mjs` exercises Spectate, Command, tactical pause, map layers, scoreboard, field construction, helicopter pilot and gunner, patrol boat, tank, revive, death, timed redeployment, portrait rotation and settings persistence. It holds Fire across two nested dialogs and checks release, topmost input ownership and restoration. The fixture installs a supplied outpost, spawns vehicles near the player and forces down and death transitions. It tests the controls and HUD, without claiming a complete flight or voyage.
- `node tools/mobile-mode-review.mjs` opens a Thornback hunt, Hollow Night, outpost training, Photo Mode, Wild Frontiers and Frostfall at 568 × 320 and 844 × 390. It returns to Warcamp between activities. These are interactive smoke tests, not completed campaigns.
- `node tools/mobile-device-review.mjs` checks a left-handed layout with 44 px side insets and a 21 px bottom inset at 812 × 375. Chrome reported WebGPU on NVIDIA Lovelace. The test covers old key binding migration, invalid control settings, the War Table, deployment and combat. A separate 1920 × 1080 mouse session opened the table and used Escape to return to camp. The chat test also reduces the viewport to 568 × 185 during composition and checks the input, Send and Close bounds.
- The local cloud and save unit tests cover handoff between slots, divergent saves, write failures, corruption, recovery and export/import. They run against fixtures.
- Follow-up fixes include touch targets on command, spectator, map, construction and photo controls, placement feedback beside the build panel, field messages sharing a queue and removal of duplicate training messages. The input handler ignores blank areas of the action tray and releases held touches when dialogs open.

## Limits of this review

Desktop Chrome exercised WebGL 2 and WebGPU with emulated touch. Physical phones, native keyboards and notches, mobile GPU performance, production sign-in, purchases, live cloud migration and exhaustive combinations of encounters and dialogs remain unverified. Many panels share responsive styles and retain their original navigation handlers. Mode artwork is illustrative. The control-area and layout measurements are local comparisons, not frame-rate measurements. No production deployment or live account edits were performed.

## Changed files

- Game and settings in `src/Game.ts`, `src/core/Settings.ts`, `src/core/Cloud.ts`
- Input and common styles in `src/ui/Touch.ts`, `src/ui/PhotoMode.ts`, `src/ui/Fieldwork.ts`, `src/ui/mobile.css`, `src/ui/MobileSurface.ts`, `src/ui/TouchLayout.ts`, `src/ui/UI.ts`, `src/ui/Locker.ts`, `src/ui/ascendant/Atlas.ts`, `src/ui/journal/Journal.ts`, `src/ui/mobileSurfaces.css`
- Warcamp in `src/warcamp/MobileCamp.ts`, `src/warcamp/mobileCamp.css`, `src/warcamp/Guide.ts`, `src/warcamp/Warcamp.ts`, `src/warcamp/VisitorTags.ts`, `src/warcamp/Correspondence.ts`, `src/warcamp/LiveCamp.ts`, `src/warcamp/SocialPanel.ts`
- Regression tests in `tests/mobileSurfaces.test.ts`, `tests/bankFilm.test.ts`, `tests/quayFilm.test.ts`, `tests/forwardCampView.test.ts`, `tests/polish10b.test.ts`
- Review scripts in `tools/mobile-camp-review.mjs`, `tools/mobile-game-review.mjs`, `tools/mobile-social-review.mjs`, `tools/mobile-gallery.mjs`, `tools/mobile-rare-review.mjs`, `tools/mobile-mode-review.mjs`, `tools/mobile-device-review.mjs` and this report in `docs/warcamp/mobile-review.md`

