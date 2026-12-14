# Golden Fox release checks

[Play from the courtyard](https://remiclassic.github.io/frontline/play.html?housing) · [28-second gameplay capture](warcamp/housing/golden-fox.mp4) · [Player guide](PLAYER_HOUSING.md) · [Frame times and resource counts](PERFORMANCE.md#golden-fox-inn)

## How the west gate changed

| Before | After |
| --- | --- |
| ![The west side before construction](warcamp/housing/before.jpg) | ![The new inn from the same position](warcamp/housing/after.jpg) |

The silent 720p tour uses the running game at a fixed simulation step. It cuts between the approach, a table camera, the stairs, apartment 201 and the editor. [The recording script](../tools/housing-tour.mjs) requires Chrome, Playwright Core and FFmpeg.

## Release checks

TypeScript and the production Vite build passed. The full regression run passed **2,175 tests in 238 files**. After the final interface and save-lock changes the focused run passed **48 tests in eight files**. The browser walkthrough uses the production build, disposable Chrome profiles and the Warcamp walker. It supplies movement vectors along waypoints and uses the real collision solver. It also drives the actual menus and checks the resulting ledgers.

| Area | Checks |
| --- | --- |
| [Inn and stairs](../tests/innStructure.test.ts) | Arrival route, first and third person, sprints, door and balcony collision, rooftop access, cutaway, distance visibility, teardown |
| [Furnishings](../tests/furniture.test.ts) | Catalogue and unlocks, recipe definitions, mesh size, dyes, lights, thumbnails and triangle budgets |
| [Homes](../tests/housing.test.ts) | Previous saves, damaged records, simultaneous tabs, insufficient funds and materials, all starter layouts, blocked doors, overlaps, supported objects and return to storage |
| [Dining and company](../tests/socialInn.test.ts) | Service hours, payment, shared stories, food and drink props, all eight species, cooking and packing, porter stair routes, visitor departure |
| [Browser walkthrough](../tools/housing.mjs) | Preview the suite, walk from camp, order stew, sit, invite a companion, climb to 201, open the door and decorate. Rotate and dye a chair, undo and redo, hang art, change finishes, use both camera modes, answer a knock, open storage, rest on the bed and walk out. |
| Save continuity | Deploy through Quick Play, return to camp, compare layouts, reload, revisit 201, buy 202, restart Chrome and compare ownership and placements. The trophy and crafting test sets a Thornback win and two Timber in a disposable Hunter record. |
| Repeat visits | After warm-up, repeatedly enter 201, preview a chair, cancel and return outdoors. The final 100 cycles kept collider and texture counts unchanged. |

## Reproduction

Run these commands with the repository dependencies installed and Chrome available. Each walkthrough writes screenshots under `docs/warcamp/housing`. Use a separate checkout of the previous version for a before capture.

```sh
node node_modules/typescript/bin/tsc --noEmit
node node_modules/vitest/vitest.mjs run --maxWorkers=3
node node_modules/vite/bin/vite.js build
node tools/housing.mjs --production --awards --restart --stress --measure
node tools/housing.mjs --production --webgl --touch --restart --measure
```

| Supper and visitors | The player’s room |
| --- | --- |
| ![Supper in the inn](warcamp/housing/supper.jpg) | ![Furnished 201](warcamp/housing/bedroom.jpg) |
| ![An invited visitor](warcamp/housing/home-guest.jpg) | ![Placing Thornback tusks](warcamp/housing/trophy.jpg) |
| ![The kitchen on a touch screen](warcamp/housing/mobile-menu.jpg) | ![Positioning a chair on a touch screen](warcamp/housing/mobile-placing.jpg) |

## Limits

This release covers a single inn with four open-plan homes, two private balconies and a shared rooftop. Additional housing blocks, estates and partitioned bedrooms remain outside this release. Residents follow set routes and shifts. Admitted guests appear at their assigned seat or by the door. They have no independent daily routine in the apartments.

Armour and medal displays use authored models. They do not replicate the exact loadout, individual medal history or imported Photo Mode images. Warcamp movement uses the existing walker with no separate crouch mode.

Touch checks use Chrome emulation at 844 × 390 on the test laptop. Physical phone thermals, gamepad-only play, a multi-hour endurance run and every possible arrangement remain unverified. The repeat-visit check can detect steady growth in several renderer counters but cannot exclude all memory leaks.

## Home comforts follow-up

Run `node tools/home-life.mjs --production` after building. Add `--touch` for a landscape WebGL 2 pass or `--touch --portrait` to go through Browse Warcamp. This walkthrough plays a full evening in a disposable profile, leaves a book mid-story, resumes it, checks the gift, waters a cutting, sleeps until dawn, matches the board, recruits a guest, sends a letter and reloads to check the balance and progress. The perfect board uses known tile positions to exercise scoring deterministically.

The focused tests cover lying down across all eight species and four bed orientations, chair poses, reusing and releasing the held book, recovery of first-person view, all four books and their gifts, invalid save records, stale tabs, credited battle payouts and repeat activity limits. See [home activities](../tests/homeDays.test.ts), [poses](../tests/homePose.test.ts) and [Woodland Pairs](../tests/homePairs.test.ts).
