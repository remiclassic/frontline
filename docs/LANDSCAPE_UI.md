# Landscape UI audit

Run `node tools/landscape.mjs` with Chrome and the project's optional Playwright Core installation. Add `--details` to see each panel's rendered width, height and remaining vertical scroll distance in CSS pixels. Use `--captures` to save sample reports, field menus and editor screenshots under `node_modules/.landscape-check`. The script starts a local Vite server and uses fresh browser storage. Run `node tools/locker.mjs` and `node tools/world-map.mjs` for the separate Field Locker and Atlas interaction checks.

| Input | Viewports |
| --- | --- |
| Touch | 568×320, 667×320, 844×390, 932×430 |
| Desktop menus | 1024×576, 1024×768, 1280×720, 1366×768, 1920×1080, 2560×1440, 3421×1282, 3440×1440, 3840×2160 |
| Desktop match HUD | 1024×576, 1366×768, 1920×1080, 2560×1440, 3440×1440 |

Warcamp and the Grand War Table share a 16 CSS pixel desktop base size limit. The table can shrink to fit short windows. The menu sweep checks the board and sidebar alignment and reserves space for a six-digit Laurel balance. The desktop menu, pause, deployment, reports and dialogs keep their normal scale when the viewport crosses 1300 or 1900 pixels tall. The player's combat HUD setting is independent.

[Grand War Table at 3421×1282](landscape/war-table-3421.jpg)

## What changed

| Area | Layout decision |
| --- | --- |
| Menu and Pause | Fit action tiles across the available width. Give Resume its own row. |
| Settings | Keep five categories visible while the options scroll. Keep the selected category and scroll offset after toggles. Display short controls in pairs on wide panels. |
| Battle setup and training | Keep the map strip at its content height. Pair short rules. Leave space for the drill launcher below the scrolling drill list. |
| Story and Field Journal | Show chapter context beside the objective, with the chapter library below. Keep the journal index beside the article down to 560px in landscape. |
| Warcamp | Widen list screens beside the rail. Keep space for live previews at fitting and vehicle stations. |
| Other collections | Fit additional columns of key bindings, scenarios, campaigns, browser cards, medals, classes and abilities where space allows. |
| Field menus | Show supplies and slot actions before skill explanations. Place the emote instructions beside the wheel on short screens and keep Photo Mode controls at the edges. |
| Data and sharing | Place import beside export. Separate backup controls from credits and troubleshooting. |
| Editor | Keep Close reachable through long template and layer lists. Provide touch controls to finish or cancel a road. |
| End screens | Keep Hunt and Frontier actions accessible during scrolling. Pair the Hollow Night outcome with the squad report. |

At 1366×768, My Company and Camp Improvements grew from 574 to 1062 pixels wide and both fit without scrolling on a fresh save. Key Bindings went from 2247 to 193 pixels of vertical scrolling. At 667×320 the My Company panel grew from 333 to 588 pixels wide.

## Chrome touch previews

![The Journal keeps the topic list visible beside the article at 568×320.](landscape/journal-568.jpg)

![The map, drill list and launch action at 568×320.](landscape/training-568.jpg)

![The chapter introduction and objective at 667×320.](landscape/story-667.jpg)

![Field Pack slots and supplies at 568×320.](landscape/pack-568.jpg)

![Emote wheel with a separate Close action at 568×320.](landscape/field-emotes-568.jpg)

![The editor template gallery at 568×320.](landscape/open-568.jpg)

![A sample Hunt report with its actions visible at 568×320.](landscape/hunt-568.jpg)

## Late-game HUD checks

Run `node tools/hud-audit.mjs` with Chrome and Playwright Core. Use `--only=conquest,nightmare,training` for a smaller sweep or `--captures` for every scenario at 568×320 and 1024×576. Captures go to `node_modules/.hud-check`. The test launches disposable browser contexts, validates its fixtures and checks that the Woodland renderer is active. The classic URL flag selects legacy soldier models and is deliberately absent.

The test profile has all 16 chapters, 12 detours, training drills, class masteries and hunting records complete. It equips level 50 gear, assigns all 25 specialization points and fills 72 pack slots, 144 stash slots and 72 pending rewards. Its story choices are test data. The locker sweep opens eight tabs at each size.

The HUD sweep starts all 20 configured modes, Frostfall, Hollow Night, a Nightmare boss encounter with the borrowed crown, Wild Frontiers, three hunts and training. It checks the rectangles of visible panels and controls at requested scales of 100% and 150%. Desktop scaling is capped by available space. Map and gear touch targets intentionally sit on their readouts. The Conquest case combines three nearby pickups with a Mythic boss award and a crowded results screen. The award uses the reward system. The end-of-match medals and achievements are layout fixtures.

![Hawthorn in Colossus Breakthrough with a shield and endgame gear at 568×320.](landscape/hud-breakthrough-568.jpg)

![A Mythic boss reward with the pack, stash and pending rewards full.](landscape/hud-reward-568.jpg)

## Limits and manual checks

The browser sweep measures panel bounds and unintended horizontal overflow, plus the map strip height, training launcher and deployment button. It opens the ordinary match overlays from deployment and renders sample reports for a standard match, Hollow Night, Beast Hunts, Wild Frontiers and Frostfall. The report fixtures exercise layout without recording an outcome. Long lists still scroll. The battlefield carousel and editor toolbar deliberately scroll horizontally.

Check the following on real hardware before release.

- Rotate a notched phone, collapse and restore browser chrome, and check the edges in fullscreen.
- Check expanded Warcamp details with a long-running save.
- Check live HUD prompts, captions, touch gestures and the virtual keyboard during play. Repeat with increased HUD scale.
- Check mode-specific rewards, editor tools and nested dialogs with a populated save. Outer panel measurements cannot detect every overlap or judge readability.
