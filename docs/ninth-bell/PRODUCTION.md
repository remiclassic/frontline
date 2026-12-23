# The Ninth Bell · Production plan

[Story](README.md) · [Chapters](MISSIONS.md) · [Detours](DETOURS.md) · [Interactive studies](index.html)

**Scope.** Build a dedicated offline Story entry for FRONTLINE. The game already has more than enough battle rules. The first investment is an authored sequence of player actions, short fights, quiet investigation and durable checkpoints. Keep all work in a story context. Existing modes retain their own rules and rewards when launched normally.

## Build this first

**The Ironwood test, 25–35 minutes.** Build chapter 04 first, with a small playable arrival from 06 to show the consequence. It tests whether the player can read the ground, solve a spatial problem, direct a squad in a firefight and remember a decision after closing the browser. Use borrowed scenery, subtitles and simple wood blocks. No new cinematics, large maps, multiplayer, online services or voice recording on this critical path.

| Time | Player experience | Progress condition | Failure and recovery |
| --- | --- | --- | --- |
| 0–3 | Rowan offers one repair crew. Inspect two damaged miniatures, pick two duty slots or accept defaults and board a supply truck. | Player starts the truck or selects Ride with driver. | A replacement arrives if it leaves the route. Unlimited rehearsal. |
| 3–7 | Drive to Amber Fields, switch seats and issue one queued route or accept the squad’s marked route. | Arrive at the survey with cargo. | Restore a parked truck at a validated pad if stuck. Save on arrival. |
| 7–12 | Solve the four-stake survey. Preview, build and stock a real forward camp. | Valid player construction or an explicitly ordered assisted build. | Invalid placement costs nothing. Clear the apron and re-offer the last valid ghost if blocked. Save the solved survey separately. |
| 12–18 | Advance on Relay D with a squad through a short farm lane or a longer timber approach. | First friendly capture while the player participates in the approach, orders or support. | Local redeploy at the OP. If the AI gets there early it waits at the receiver. |
| 18–25 | Face two distinct groups. One contests the relay. The other heads for the OP after the resupply signal. | Hold for 60 cumulative seconds across both groups and personally reconnect the field phone. | A lost flag pauses the count. A lost squad can regroup once at HQ. Exhaustion retries the defence with a usable OP. |
| 25–30 | Listen to Nell. Assign the crew to the mast or span, then inspect the changed model. | One explicit confirmation, one saved consequence. | On a failed write retain the choice in memory, flag unsaved progress and offer Retry save. |
| 30–35 | Reload into the Dreadmarsh arrival. Walk to shore markers or board the relief truck. | Both versions reach Reed Hamlet with the same next objective. | Run the opposite path in practice. Verify that the original save is unchanged. |

**Gate before producing more chapters.** In a first test with eight unfamiliar players, aim for six to finish without facilitator help, six to describe why their site was legal, and seven to identify what their crew changed. Everyone must be able to resume, get help and exit. If players camp behind the AI, move the field phone into the last playable space. If construction dominates the time, keep the survey and shorten driving before deleting its payoff.

## Combat direction and difficulty

Design at squad scale. The numbers below are proposed *active local opponents* for Normal, including enemies already in the playable space. They are not whole-team settings. Skyfall, hunts, expeditions and Iron modes keep their own supported populations. On lower performance presets stagger arrivals within the supported roster. Preserve information, timing cues, cover and sight lines.

| Peak pressure | Local opposition | Demand and example |
| --- | --- | --- |
| 1 | 3–4, one group | One readable approach, one ally to help. The market in 01. |
| 2 | 4–6, two separated groups | Choose a route, then react to a change. The glass yard in 02. |
| 3 | 6–8 with one delayed reserve | Direct one squad, fight with another, choose when to return. The OP in 04. |
| 4 | 8–10 or two competing threats | Protect moving progress while the level changes. The pass in 08 and eruption in 14. |
| 5 | 10–14 in staggered groups | Keep a route, company and shared objective working simultaneously. The last gates in 12 and 16. |

- **Gunfights have endings.** Each has a physical gain, withdrawal trigger or objective threshold. Set a finite local reserve for authored encounters. A signal, banner or changing objective announces reinforcements. Never introduce a wave on a visible, occupied or only retreat path. Stop arrivals in solved spaces. Break up longer matches with 20–40 seconds of resupply, radio or observation time at a secured landmark.
- **Make opponents legible.** A patrol contests space, a relief squad retakes it, a mobile crew changes which road is usable. Give named guard formations a visible standard and a distinct radio cue. Senn is a decision-maker. The final challenge is keeping infantry, giant and passage working under pressure. No inflated health pool or mandatory elimination count.
- **Service is a way to lead.** Capture, medical aid, deliveries, a completed squad order and recovery can all count as player participation. Use a stocked aid point after long crossings. No puzzle failure spends ammunition, supplies or reinforcements.
- **Keep choices open.** Open the Armory at briefings with a role recommendation, the existing full catalogue and two suggested kits. Show a contextual match shop prompt in 03 and a reminder in 10. Credits and upgrades last through normal respawns in that battle. New battle, fresh shop. Never force a purchase.
- **Failure has a boundary.** A downed player can wait for help, switch to an eligible soldier or redeploy under mode rules. Team exhaustion or timeout retries the current encounter, except for explicit alternate openings in 03 and 10. Use Retry, Adjust difficulty, Return to camp and Quit from the failure screen. Never silently advance a story choice on loss.

| Setting | Fights | Puzzle support and retry |
| --- | --- | --- |
| Casual | Existing Casual AI. Extra reserve squad in authored battles, longer arrival cues, assisted driving offered up front. | Offer first clue after 45 idle seconds. Restore at a safe rally with full field stock. |
| Normal | Existing Normal AI. Phase gates and budgets above. | Offer first clue after 90 idle seconds. Restore a guaranteed minimum at each saved beat. |
| Veteran | Existing Veteran AI. Change reserve approach after a visible cue and remove one discretionary relief call in long fights. | Hints on demand. Preserve every story checkpoint, and every accessibility option. |

Changing difficulty restarts the encounter with a preview of the change and preserves previous decisions. Never silently adjust accuracy or puzzle rules. After two failed attempts offer a marked alternate path. After three offer an opt-in assisted clear of that obstacle. A player who uses help gets the same ending. Record assistance only in their own chapter notes.

### Reading, movement and interaction

A journal page holds the current question, observed evidence and one next action. Show a large readable version of every physical clue. In-world indicators initially point to a search area. Give the exact walking trail only on request. Hint one recalls evidence, hint two demonstrates one manipulation, hint three guides the remaining steps. Separate **Explain** from **Finish for me**. Preserve partial work when leaving a puzzle. Never rely on colour, hearing, tiny text, weather, precise timing or double jumps alone.

Use remappable Interact, labelled controller controls and large touch targets. All manipulation supports select then select, undo and reset. Pause simulation, clocks, weather and AI during study. Separate safe puzzle sockets from vehicles, loot, lamps and medical interactions. Face a puzzle to preview its name. Confirm once to enter. Back returns focus and pointer lock to play. Support first and third person, adjustable camera motion and larger captions.

| Class and existing movement | Authored opportunity | Equally valid route |
| --- | --- | --- |
| Rifleman · badger Power dive | Drop from a cider platform to the grove in 01. | Take the stall ramp. |
| Medic · rabbit High spring | Reach an elevated aid porch in 13. | Use the courtyard stairs or call medical support. |
| Scout · squirrel Branch turn | Reverse from a canal balcony to a cloth awning in 02. | Walk the lock path. |
| Squad Leader · fox Pounce | Reach the relay’s short lookout shelf in 04. | Follow the timber approach. |
| Engineer · otter River slide | Swim back to the landing in 06. | Recall the boat. |
| Support · stag Long bound | Cross a broken timber walk near Sunken Court in 07. | Use the high trail. |
| Marksman · owl Glide | Descend from the survey ledge in 09. | Descend the new stairs. |
| Vehicle Specialist · beaver Tail kick | Cross the service yard gap beside the transport in 15. | Walk round the bay. |

Offer short role trials at the Training Grounds when each ability appears. Use the existing [class movement definitions](../../src/sim/CreatureMovement.ts). Test the proposed ledges with every character rig and both cameras. Never require a specific recruit, switch or upgrade. In modes without switching, select the role before the phase or use the alternate route.

## Coverage and optional depth

The story teaches every major family of systems. The reports and postgame offer the rest of the rule sets without forcing the player to complete every catalogue item, class build or strategic campaign. Use the [18 modes](../../src/config.ts), [28 fields](../../src/world/maps/index.ts) and [Frontier recommendations](../../src/sim/FrontierRules.ts) as the coverage list. Each number below points to a specific playable example. Variants teach the named rules while changing how the chapter ends.

| Rules | Where to play |
| --- | --- |
| Conquest, Skyfall, Advance and Secure, Convoy | 02 and 04, 03, 06, 08 |
| Invasion, Skirmish, Castle Siege, Frontlines | 09 and 11, 10, 12, 13 |
| Territory Control, Colossus Breakthrough | 15 and 16 |
| King of the Hill, Team Deathmatch, Crownfall, Hidden Supplies | D01, D02, D03, D06 |
| Survival, Random Advance and Secure, Sandbox | D09, D11, D12 |
| Clash of Colossi | Postgame exercise **Both Hands** at Titan’s Reach. Lead the other crew in a separate 15-minute linked-sector duel for Broken City. The table calls it a war game so the story victory still stands. |

- **Travel and service** — the main line includes driving, crew swaps, air drop, helicopter flight, boating, rail, AI convoy escort, tactical pause, rally, healing, recovery, building, resupply, destruction, changing weather and the moving giant. D07, D08 and D12 add Cloudberry flight, the Pearl Sound ferry and the Swift. Between sorties try the Motor Pool, fitting room, fishing and dice. Include step-free routes, swimming and climbable ladders in the first field pass.
- **Hunts and expeditions** — 05, D04 and D05 cover all three structured hunts. 07 and 14 teach Lost Expedition and Crystal Rush. After a first extraction, put optional training orders on the story board for Resource Wars and Titan Hunt at Hollowlands, Ancient Relic Hunt at Greywatch, Monster Infestation and Kingdom Salvage at Blackhammer, Hold the Kingdom at Twinfang, Siege of the Beasts and Royal Expedition at Kingsfall, Leviathan Expedition at Shattered Coast and The Long Night at Mourning Bells. Use the existing suggested presets including a 30-minute Royal Expedition. Label these as repeatable practice outside the chapter count.
- **Warcamp and realm** — company conversations, duty choice, gear and practice arrive before 04. From 05 use a story loan kit for crafting and include a forge preview after harvesting. After 08 use a disposable charter with neighbouring Oakheart and Green Valley, damaged property, enough stock to rebuild and open a trade route. A narrated season change previews production. Keep seeded kingdoms, automatic turns, loyalty missions and their rewards in their existing entries. Offer direct links after the credits.
- **Replays and exploration** — offer the ordinary replay controls on supported battles, including the first skirmish. Store journal sketches for scenes with no 3D replay, especially the moving Colossus. Photo mode and the Hall remain optional. A gallery checklist shows unseen vehicles, classes, fields and activities with direct launches. No 100% requirement to hear the ninth bell.

## Proposed implementation

### One story run across several types of play

1. Add Story, Continue, Chapter select and Reports to [WarTable](../../src/warcamp/WarTable.ts) and the classic campaign menu. Report the last safe location, estimated time and any pending decision before deployment. Use a new typed chapter list with stable chapter, phase, puzzle, spawn and fixture IDs. Validate every edge, map, mode, layer and required role at build time.
2. Add a story session above [Game.startMatch](../../src/Game.ts). Launch each phase as a normal battle, an authored scenario, a Hunt, a Frontier expedition or a quiet visit. Only the active phase owns the verdict. Route story settlement through one guarded end handler before the native results and reward paths. Preserve standalone behavior. The existing [Operations](../../src/core/Operations.ts) record is too small for puzzles and cross-mode saves. Its normal win/loss cursor also advances on draws.
3. In [Match](../../src/sim/Match.ts), a scenario suppresses the normal Skyfall drop, hunt and expedition setup. It also replaces the mode verdict. Keep 03’s drop, 05, 07, 14 and 16’s giant battle separate from ordinary scenario objects. Observe their native events. Transition to story scenes at a safe stop. Preserve the Breakthrough sector rebates and require its bridge, city, lift and gate work.
4. Add a simulation-side objective sequence for **enter → inspect → solve → fight → commit** in whatever order a phase needs. Listen for current phase events only. The existing [Scenario](../../src/sim/Scenario.ts) checks many goals concurrently. An AI capture can satisfy ground control. Only a local interaction, explicit delegated action or saved guided solution can mark a puzzle. Keep the HUD as a reader of that state. Use stable identifiers for story lamps, switches and cuttings.
5. Check custom geometry in the actual world. Follow the [Pearl Sound variant](../../src/sim/Journey.ts) approach to clone definitions. Its journey IDs and eligible layouts are restricted. Register a new Frostbite rail prelude and a separate recovery phase where needed. Keep Briarwood’s train overhead. Supply a Kestrel and valid pads for 11 before loading the regular ascent. Override weather after selecting Three Bells in 12. Validate A–D in the new 06 layout and keep separate surveyed sites for 04. Rebuild navigation after any changed crossing.
6. Isolate [hunt](../../src/HuntSession.ts), [expedition](../../src/FrontierSession.ts), company, shop and settlement persistence. The normal hunt can consume supplies at launch and expeditions can commit goods before results. Give story phases their own inventory and vendors from the first frame. In [Frontier](../../src/sim/Frontier.ts) copy each player delivery manifest before goods merge. The existing bank event carries score, insufficient to identify the items. Gate voluntary evacuation on the required dispatch, delivery and rubbing. An automatic end with missing proof retries the appropriate stage.

### Save and replay rules

Store a local, versioned **frontline.story.v1** record. A run contains an ID, revision, seed, difficulty, chapter and phase IDs, safe spawn, solved and partial puzzles, discovered clues, decisions, duty pair, story stores, report completions, sketches and a bounded checkpoint payload. Include current objective ownership, stable world changes and necessary vehicle or giant progress. Save before a set piece, after a solved puzzle, after a major capture, on every confirmed decision and after a story return. Show the last saved landmark and keep the previous good record for recovery.

Rebuild a safe deterministic scene from this data. Never serialise live meshes, physics, animation, timers tied to wall time or AI paths. For a sector restore the correct gate state, friendly foothold, usable supplies, appropriate remaining clock and minimum tickets. For a giant restore active state, route work, deck and power at a stable stop. Spawn riders on solid ground. Disallow checkpoints during a palm transfer. For a Frontier retry carry only banked story goods and required knowledge. For an ordinary match preserve phase-local purchases across respawn and retry, clearing them on a new battle.

Use one result ID per run, phase and attempt. Reject stale revisions, double results, old callbacks and writes from practice. Validate backups in [SaveData](../../src/core/SaveData.ts), following [Realm](../../src/core/Realm.ts) for stale-turn checks. A failed write keeps progress in memory with a visible warning and backup option. Quitting resumes the last safe beat. Chapter select forks the prior briefing in memory with a clear **Practice** label. Reports save independently inside the same story record and return to the exact bookmarked main chapter.

## Production order and exit gates

| Milestone | What to build | Do not advance until |
| --- | --- | --- |
| 0 · Paper rehearsal | Try the four interactive studies. Print the rest as clue cards. Block out both last choices and the homecoming first. | Blind testers can explain the last trade and every puzzle has a verified route, feedback and an accessible alternative. |
| 1 · Ironwood | One story slot, the director, player interactions, 04 and both 06 arrivals. | The first-play gate above passes, including a fresh profile, controller, touch and a full reload. |
| 2 · Risk tests | Start and exit each special phase in isolation. Prototype both sides of a 16 sector reload, 07 banking, 08 train transition and 11 flight. | No accidental rewards, reset cargo, missing phase, bad platform spawn or duplicate conclusion. |
| 3 · Complete rough story | Build 01–08, then 09–16. Connect all four decisions, journal clues, homecomings and assistance. Use placeholder dialogue and effects. | A fresh player can reach credits without debug controls, grind or player-specific setup. Replay all 16 decision combinations from fixtures. |
| 4 · Content and polish | Add the 12 parallel reports, practice orders, movement routes, camp changes, final audio, captions, lighting, portraits and environment details. | Every item in the coverage table has a working launch and a return. Reports remain available after credits. |
| 5 · Release candidate | Tune three difficulties, run full-length human tests and validate offline backups, older saves, performance and all input schemes. | No known progression blocker, unauthorised currency change, lost confirmed choice or mandatory precision input. |

**Production risk.** The largest unknown is reconstructing a large moving battle after a restart. Prove it before building expensive set pieces. If sector reconstruction is unreliable, make the pass a sequence of staged encounters at safe platforms with the same seven objectives. If performance is tight, reduce decorative crowd work and simultaneous background actors first. Protect the playable ending, the four consequences and puzzle accessibility. Estimate staffing and calendar dates from measured slice work.

### Verification checklist

- Add chapter graph, puzzle solver, save migration, mode transition, duplicate resolution and campaign replay tests. Include impossible inventory, lost OP, dead escort, damaged bridge, unavailable specialist, victory before inspection, stale tab and corrupt save cases. Verify partial puzzle recovery and both outcomes of every choice after import.
- Run the full project check and a new story harness. The current missions simulation covers ordinary content and cannot establish that a person understands a clue. Use deterministic input for pressure plates, seating, recovery, underwater routes and the final ring. Check a native match, old operation, Grand Campaign, Hunt and Frontier before and after the story.
- On keyboard, controller and touch, test every puzzle with audio muted, high-contrast symbols, no colour assumptions and both camera views. Test pause, background, browser restart, offline launch, storage denial and low graphics on WebGPU and WebGL 2. Repeat long battle transitions to catch leaks.
- Record optional local test notes for time to first objective, hint stage, retry reason, deaths per encounter, choices remembered and time lost on reload. Target a median of two to six minutes per core puzzle and one to three attempts on late Normal set pieces. Investigate any checkpoint losing over five minutes outside intact native rounds, any three consecutive losses for the same cause and any objective a player cannot explain after the second hint. These are targets to measure.
