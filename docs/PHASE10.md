# Frontline 0.10.0-alpha · Woodland Realms Visual Transformation

This is a local offline alpha. Three agents covered characters, environments and simulation. Rendering, fleet design, the atlas, UI and integration were handled in the shared checkout with file ownership split by subsystem. A separate archive of 82b724e served the original game. The [master guide](ART_DIRECTION_MASTER.md) and supplied visual board informed the work. All images below are from running game code.

## Visual review

|Scene|0.9.8-alpha|0.10.0-alpha|Assessment against the reference|
|---|---|---|---|
|Hawthorn|[Portrait](characters10/before-hawthorn.webp)|[Portrait](characters10/after-hawthorn.webp)|The eyes, cheek fur and scarf frame the face. The muzzle still looks angular in profile.|
|Eight companions|[Roster](characters10/before-roster.webp)|[Roster](characters10/after-roster.webp) · [Faces](characters10/after-faces.webp) · [Turnaround](characters10/after-turnaround.webp)|Species read better from the ears, brows, beaks and costume shapes. Inspect the shoulder seams and moving seats in person.|
|Patrol|[First person](phase10/before/patrol.jpg)|[First person](phase10/after/patrol.jpg) · [Squad](characters10/after-patrol.jpg)|Paws, sleeves and silhouette detail are visible in play. The bright faction sleeve can still dominate the lower frame.|
|Green Valley HQ|[Camp](phase10/before/camp.jpg)|[Camp](phase10/after/camp.jpg) · [Counter](characters10/hq-counter.png)|A draped canopy, relay, service counter, map and fittings make the two tents distinct. The concept's denser encampment and broad foreground foliage remain stronger.|
|Fortified village|[Village](phase10/before/village.jpg)|[Village](phase10/after/village.jpg) · [Convoy](phase10/after/convoy0.jpg)|Trim, foliage and atmospheric depth improved. The plaza is still sparse.|
|Oakheart|[Approach](phase10/before/oakheart.jpg) · [Court](environment10/before/court.png)|[Approach](phase10/after/oakheart.jpg) · [Court](environment10/after/court.png)|Arched masonry, gates and trim give the stonework depth. The outer silhouette still shares a common plan with the other keeps.|
|Frostwatch|[Winter](phase10/before/frostwatch.jpg)|[Winter](phase10/after/frostwatch.jpg)|Snow boughs now break the conical outline. Some bare branches still look too regular.|
|Sunstone|[Fortress](phase10/before/sunstone.jpg)|[Fortress](phase10/after/sunstone.jpg)|Roof caps, stone faces, desert vegetation and banners distinguish the region.|
|Other terrain|[Alpine](phase10/before/mountains.jpg) · [Water](phase10/before/river.jpg)|[Alpine](phase10/after/mountains.jpg) · [Water](phase10/after/river.jpg)|A cooler distance gradient separates peaks. River highlights were reduced after the [first pass](phase10/light/river.jpg).|
|Fleet|[14 models](phase10/before/fleet.jpg)|[14 models](phase10/after/fleet.jpg) · [Selection](phase10/after/fleet-menu.jpg)|The airship, train and aircraft read more clearly. Ground vehicles still have some boxy panels. Each studio view fits its subject independently.|
|Combined arms|[20v20](phase10/before/battle.jpg)|[20v20](phase10/after/battle.jpg) · [In motion](phase10/after/convoy2.jpg)|The fixed overview shows the layout. The moving capture follows a live group at a different instant.|
|Campaign|[Previous chart](phase10/before/atlas.jpg)|[Atlas](phase10/after/atlas.jpg) · [667×320](phase10/after/atlas667.jpg)|The nine pins use the saved region order. The SVG draws roads from legal neighbours. Native buttons retain keyboard access.|
|Player UI|[Menu](phase10/before/menu.jpg)|[Menu](phase10/after/menu.jpg) · [Deployment](phase10/after/deployment.jpg) · [Command](phase10/after/command.jpg)|Quick Play regained dark text after a contrast check. Selection portraits are offline renders of the game rigs.|
|Structural response|[Intact](phase10/after/roof0.jpg)|[Damaged](phase10/after/roof2.jpg) · [Opened](phase10/after/roof3.jpg)|Three stages within one new-build match. A pitched roof strip shares the rear wall's damage state. The truss stays standing.|

Further comparisons are in the [character study](characters10/README.md) and [environment iterations](environment10/README.md). The gameplay captures are scripted. The studio poses and fixed cameras are for visual inspection. Camera position and settings can be reproduced, but live soldiers, animation, wind and frame scheduling vary.

## Reliability evidence

- The existing 551 tests passed on the starting revision. The integrated check passed TypeScript, 569 tests in 59 files and production bundling. Chrome returned 39/39 on WebGPU and 39/39 on forced WebGL 2 with emulated touch on both revisions.
- The [standard rotation](reliability10/matches.json) ended all 33 scored matches and observed two open sandboxes. The 42 no-progress failures in the baseline fell to five. Two additional transport approaches stalled. See [dispatch and cancellation analysis](reliability10/README.md).
- Eight recovery-equipped matches recorded 40 medical assignments. Nine ended in revival, seven involved movement and three reached a treatment area. Of 29 recovery assignments, six finished a tow. These are separate samples from the ordinary rotation. Cancellations, failures and open reservations receive no success credit.
- A [browser dispatch](phase10/after/dispatch.png) initially failed when the downed character was inside a trunk. Applying infantry clearance to uncarried casualties let that same test verify pickup, 70.9 m of travel, treatment, discharge, crew release and return from command.
- [All 54 timed sieges](phase10/after/siege.json) ended. Total queue time fell from 86.2 to 46.9 seconds. Maximum wait fell from 15.25 to 10.35 seconds. Both runs recorded 27 navigation recoveries.
- Four [campaign rounds](phase10/after/turns.json) ran to their actual game endings, opened replay, returned to the atlas and persisted through turn five. Simulation was accelerated in 50 ms steps. This is distinct from uninterrupted human play.
- A repeated quality change test reproduced hundreds of destroyed shadow texture messages in the original WebGPU build. Letting Three.js resize its own target eliminated the errors in the six-step retry. The [performance record](PERFORMANCE.md) separates CPU simulation, visible rendering and cleanup.

## Reproduction

Run `npm run check` and start Vite on port 5173. Browser scripts use Chrome with Playwright Core installed locally or under node_modules/.phase8-tools. For comparisons serve the archived starting revision on 5193 and give the capture tools the argument `before`. The review camera and pose parameters are in the scripts.

- `node tools/visual10.mjs after` captures 11 scenes and both self-tests. `node tools/patrol10.mjs` follows a populated group, while `node tools/roof10.mjs` checks the roof transition.
- `node tools/fleet10.mjs after` renders all vehicles and refreshes UI portraits. `node tools/ui10.mjs after` exercises the atlas, deployment and command screens.
- `node tools/turns10.mjs` and `node tools/shadows10.mjs` check campaign persistence and renderer changes. Run `node tools/browser10.mjs` and `node tools/soak10.mjs` separately on the production build.
- Run `npx vitest run --config tools/vitest.balance.config.ts tools/siege.sim.ts tools/sandbox.sim.ts` for match outcomes and fixed-step simulation. Run performance workloads individually for timing comparisons.

## Local history and sign-off

From 82b724e, the local checkpoints are 84dc08e for support assignments, c1978d6 for character art, f9ee66f for traversal, 4b022c4 for fleet and rendering, 2a7c5fd for scenery, b3924e5 for the atlas and menus, 282080b for roof damage and 7aa185c for patient clearance. No remote push or deployment.

See the [completion matrix](OFFLINE_COMPLETION_MATRIX.md) and [remaining verification](NEXT_ITERATION.md). The art still needs human comparison at normal play distance. Physical mobile, controller-only navigation, extended memory stability and large battle balance remain unverified.
