# FRONTLINE 0.6.0-alpha — known limitations

What this release does not do yet, or does only partly, grouped by area. "Not verified by a person" means the
automated tests and the scripted browser self-test pass, but nobody has yet checked it at a real keyboard, mouse,
screen and speakers (see `MANUAL_CHECKLIST.md`).

## Across the whole release

- **No real frame rate has been measured.** Every figure in `PERFORMANCE.md` is a frame time from frames stepped by
  script or a short benchmark in a browser pane that was not on screen. 32 v 32 and 50 v 50 stay **experimental**,
  and no size is marked recommended until the in-game benchmark suite measures it in a visible window.
- Only one machine has been measured (Intel UHD integrated graphics).
- Nothing added in 0.6 (new battlefields, factions, campaigns, content browser, packages) has been played by a
  person yet: pointer lock, gamepads, sound by ear and how missions feel are unverified.
- Campaign and example difficulty comes from authored ratings and AI-only simulated battles (`npm run missions`),
  not from human play.

## Phones and tablets

- Touch controls were tested with simulated touches in a desktop browser at phone sizes (844 × 390 and 667 × 375),
  not on a real phone. Real-device feel, frame rate, heat and battery use are unknown.
- Landscape only. iPhones do not allow a web page to go fullscreen or lock the orientation; add the page to the
  home screen for a fullscreen app, and the game asks to be turned sideways when held upright.
- The battlefield and scenario editors still need a mouse. Free look (Alt), leaning left and the inspect key have no
  touch button.
- Menus and the HUD are shrunk to fit; text is small on the smallest phones.

## Battlefields and battle size

- Built-in battlefields are 600 m or 800 m. Sizes up to 1200 m exist for editor maps; resizing an existing map
  spreads its content thinner rather than adding more.
- The frame is limited by pixel shading on integrated graphics. Lower the quality preset or render scale there.
- Draw calls rise with battle size (one sub-draw per visible soldier body part in the batch on WebGPU).
- Soldier names repeat above 15 a side; the HUD squad list shows five squadmates at the two largest sizes.
- Vehicle pools were designed for 12 v 12, so the extra transports at 32 and 50 park in a row.
- When a vehicle's target is in a pocket the vehicle grid cannot reach, its route is a straight line to it.
  A fix that routed to the nearest reachable cell changed AI routes on every map and was reverted.
- Map sides are not perfectly even: in AI-only battles some battlefields favour one side (for example Capital
  District and Reactor Zone in small samples). Emerald Jungle has the most AI navigation failures.

## Factions and battlegroups

- **Factions change looks and radio only**: uniforms, headgear, insignia, equipment colours, vehicle paint,
  headquarters and radio voice. Every faction uses the same weapons, vehicles and rules. This is by design; a test
  plays the same seed with different factions and gets the same result.
- Radio voices are synthesised radio chatter, not recorded speech.
- The first-person view shows the faction's uniform colours only, not its gloves or sleeve details.
- Signature battlegroups (one per faction) have been balanced with small AI-only samples; their win rates move
  with the battlefield and mode.

## Campaigns and missions

- Six campaigns share one branch shape (six missions, three to five played per run).
- Missions that the AI on the player's side did not win in four seeded runs (it may still be winnable by a person):
  Last Stand at the Ice Bridge, The Fire Station Line, Harbour Assault, The Research Station, Ambush at the Crossing,
  The Sawmill, and the examples Hold the Crossing, Night Raid, Caravan Raid, Meltdown Watch, Substation Sabotage,
  Harbour Lights and Assembly Square. Defences of an open central point (Ice Bridge, Crossing) fall quickly in
  AI-only play because defenders on the point are shot from outside it.
- Defences start with the defended point held and the defenders' first deployment on it; after that, respawns use
  the usual spawn points.
- Replaying a recorded mission (PLAY AGAIN on the results screen) is practice and does not change the campaign.
- Players cannot make their own campaigns.

## Scenarios, content browser and packages

- Scenarios cannot place individual soldiers, vehicles or structures and have no trigger areas; events run on time.
- Advance and Secure scenarios must name, as their required captures, the next points along the attacker's chain;
  the built-in checks enforce this for built-in content only.
- A scenario that names a player-made battlefield works only where that battlefield exists (a package carries it).
- Browse keeps its search and filters while the page is open; they can hide everything (the result count says so).
- Packages hold battlefields and scenarios only (no campaigns, settings or career). Imported battlefields are not
  checked for placement problems until opened in the editor. PASTE JSON uses the browser's prompt box.
- Packages are data: nothing in one is ever run. Text loses markup characters, so names like `<b>Hill</b>` come in
  as `bHill/b`.

## Simulation tools

- `npm run balance` and `npm run missions` play AI against AI; the player's side is one soldier short because the
  player never deploys (the player's squad is handed to the commander in `missions`). Results describe the AI, not
  people.
- Results are reproducible per battle (fresh battlefield, fixed seed). Balance figures published before 0.6 were
  repeatable as a whole batch, but each battle could inherit damaged cover from the previous one.

## Infantry, commander mode, construction, vehicles

- Class balance has been tuned by automated battles only.
- To take command the player must be alive and not hurt in the last 5 seconds, or on the deploy screen. There is
  no artillery or air support to call. Squad changes last for the current battle only.
- AI engineers build only near their own outposts and do not plan defensive lines. Structures are not saved with
  editor battlefields.
- Component damage picks mobility or equipment at random, not from where the vehicle was hit.

## Modes

- **Random Advance and Secure**: the route is the battlefield's objectives in west-to-east order with some middle
  ones left out; it never branches.
- **Territory Control**: regions are 100 m squares, not shaped to the terrain; water regions count like any other.
  AI vehicle crews take part less than in other modes.

## Phase 8B · 0.8.1-alpha

Partial implementation. The movement changes need human comfort testing. Keyboard event automation on a touch layout does not establish physical touch, gamepad, browser chrome or battery performance. No visible FPS measurement.

- Indoor routing uses authored stairs and doorways. Assigned medics can climb marked bastions. Lookouts and rescue routes do not form a general graph for every roof, tower, balcony, cellar or wall walk. AI cannot solve every obstruction. Ladder queues, long roof paths around turrets and crowded narrow stairs need further work.
- Assignments cover rescue and recovery. Construction, supply and commander decisions retain their own logic. Recovery depends on a suitable crew and targets near the rig. Returning to HQ has a timeout. No general cargo redesign, full fleet handling pass, universal passenger fit or physical towing cable.
- Selective destruction remains discrete. Gate and bridge collision switches before visual travel finishes. Wrecks expire with respawn. No structural dependency solver, universal breakable interiors, extensive fire spread or new dynamic director.
- Companion records add totals. The roster and bios remain preset. Prior saves without totals infer participation only from retained history. No new dialogue tree, species persistence redesign or broad ambient simulation.
- Siege trials are short and seeded. Both sides need more testing, especially prolonged defender advantages. CPU benchmarks are snapshots. No leak-free or sustained mobile performance claim. The two largest sizes remain experimental.

## Phase 9 alpha

See [remaining scope](PHASE9.md). This build is local. Full offline release certification, complete human matches, visible-window performance, device coverage and audio listening are pending. Auto-resolution uses a probability roll. Campaign slots retain territorial state between matches only. Map replay retains up to 180 half-second samples in memory, without sound, camera tracks, full destruction history or permanent recording. The camera can pass through scenery. Browser storage and downloads depend on browser permissions and quota. Keep exported backups.

## 0.9.5-alpha
Visible performance sampling now covers one short WebGPU view per size. Physical phones, audio listening, full human matches, controller-only operation, long-session resource stability and late-battle frame pacing remain open. Campaign recovery preserves malformed text but cannot recreate lost progress. Writes to different storage keys and simultaneous tabs have no shared transaction. Photo Mode checks static geometry along the center ray and terrain height. Near-plane corners, moving vehicles and decorations can still clip. Replay remains an in-memory tactical map. A blocked route can keep agents waiting until a new path appears. The 4 m grid cannot represent every short wall and narrow aisle. See [next iteration](NEXT_ITERATION.md).

## Phase 9C · 0.9.8-alpha

See the [phase report](PHASE9C.md) for current results. Timed endings can mask AI failures. A queued follower still waited 15.25 seconds in one Frostwatch case. Natural medical transport and vehicle recovery remain unproven. The three aerial command views are observation stations. Relays use existing structures. Wall, floor and roof coverage varies by building. Kits are curated and the replay is a sampled map history. Campaign defeat needs natural verification. Cross-tab checks cannot make multiple storage writes atomic. A 24-cycle run shows heap growth and needs longer profiling. Physical mobile interruption, controller use, multi-hour stability and human balance remain open.

## 0.10.0-alpha · Phase 10

The [phase report](PHASE10.md) compares actual scenes with the visual targets. Terrain density, traditional architecture, close-up faces, cabin interiors and castle differentiation still vary. New roof damage is limited to rear bays of eligible pitched buildings. Natural assignments still include five no-progress failures and two stalled medical approaches in the regular rotation. See [reliability evidence](reliability10/README.md) for cancellations and unfinished work. Physical device, controller and prolonged play remain unverified. Crowds can cause sharp draw-count spikes. Combined simulation p95 increased on 20v20 and 50v50. See [measurements](PERFORMANCE.md).
