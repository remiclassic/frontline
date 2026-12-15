# FRONTLINE · The Drowned Company
## Campaign and dungeon overhaul, first production brief

A funeral ship beaches itself under a white flag. There are no passengers. Three knocks come from the last coffin. Then a fourth. Your medic puts a finger on a name in the book of the dead. The man in the coffin is afraid to face his mother. She buried him in March.

**Combat stays a shooter.** Preserve Frontline’s first-person and over-the-shoulder cameras, reticle aim, movement, equipped kit and view switch. Frame every arena and danger cue at the Captain’s eye level. Only scripted films may take control of the camera. Guided aiming is an explicit option on Story difficulty.

**Keep the woodland cast. Give the Captain command.** War should change who can go home, which roads stay open and what people will admit to doing. The player should learn the ugliest part of the story by doing the job. Reserve close dialogue for an actual confrontation. Let the player see the price of a victory on the way out.

### Audit and placement

This review covers the shipped campaign structure, representative scenes and reusable systems. Existing story IDs, local saves, companion ranks and player decisions stay intact.

| Existing content | Place in the game | What to keep or change |
| --- | --- | --- |
| The Ninth Bell, 01–04 | Main campaign · the missing town | Keep the intercepted mail, empty station, ruined chapel and decision between the mast and the bridge. Bring the approaching release into the playable spaces with a rising flood line. |
| 05–08 | Main campaign · the order | Preserve Thornback, the locks, Hollowlands and the train. Give the stranded crew at Switchback a continuing presence on later maps. Senn knows exactly how many people he is sacrificing. |
| 09–12 | Main campaign · the cover-up | A truce on Shattered Coast ends when the last pilot lands. Keep Blackhammer, the rooftops of Greywatch and Rowan’s culpability. A fresh truce flag opens Blackwake independently, with the same geography and no compulsory replay. |
| 13–16 | Main campaign · the reckoning | Keep the evacuation, Emberfall, Twinfang and the Iron Colossus. Let deployments in the aftermath reflect the rail or orchard decision. Preserve Graft and the existing ending. |
| D01–D12 and seven loyalty letters | Optional field reports and companion operations | Keep access conditions and earned bonds. Future reports should change a route, a contact or a later ally. Use the existing companion rivalries for disagreement in the squad. |
| Last Boat at Six and The Unlit Bank | Optional Iona and Rivet story · East Bridge | Preserve the rescue, race, clothing, lamp and crew list. Career choices carry into the coastal offensive. The ferry timetable finale is shelved. |
| Grand Campaign and Frontier | Territorial strategy and repeatable expeditions | Use the atlas for pressure on regional supply, seasonal events and ruins. Keep kingdoms separate from personal story progress. |
| Frostfall and Beast Hunts | Exploration, contracts and bosses | Keep the extraction economy, radio incidents and survivor housing. Carry the hunts’ readable openings and terrain-based counters into dungeons. |
| Warcamp, workshops and markets | Headquarters and optional civilian life | Give operations priority at the table. Keep housing, errands, racing and meals available. Put rescued soldiers or an active guard detail at the bridge. |

Source anchors include [StoryChapters](../src/core/StoryChapters.ts), [BellLate](../src/core/BellLate.ts), [Loyalty](../src/core/Loyalty.ts), [Hearth](../src/core/Hearth.ts), [FrostStories](../src/core/FrostStories.ts), [BeastEncounter](../src/sim/BeastEncounter.ts), [Quay](../src/core/Quay.ts) and [locker rewards](../src/loot/Rewards.ts).

## First expedition · Blackwake

A stand-alone coastal campaign. Your customized Captain leads Clover. A medic Captain takes Rivet instead. The same pair appears in play and in the films. No level gate. A solemn military rescue gives way to a conspiracy, then to the discovery of a siege nobody on the mainland knows is still underway.

1. **The fourth knock.** Meet the returned soldier. Let the deck go quiet. Cut from his coffin to a whole convoy heading out to sea. Keep the flag in frame. It protects every ship.
2. **The missing shore.** Scout the coast. Pilots start by the cargo crane. Signal leaders come down the clinic steps. New captains arrive at the South Mole. Trace a cargo manifest or hospital tags. Mara’s deliveries make a shortcut available, Penn’s knowledge helps the squad heal. Taking both risks a longer search and reveals the route to a sealed roll of names.
3. **Coffin ships.** Enter the fort. See that some crates travel inland under their own power. The company has been receiving replacements for months.
4. **The dead watch.** Pass the guards and confront Commodore Vey. He declared every member of the company dead to keep a garrison behind a closed front. His son is still on duty. Let Vey make his case before the floor gives way. Defeat the creature that broke through the well.
5. **One tide.** Everyone knows what comes behind it. Withdraw and flood the sea road, or take responsibility for the post and keep the corridor open. Show both costs before confirming the permanent order. Skip can never choose for the player.
6. **Roll call.** Return to the same bridge, with survivors and a field hospital or an active coastal garrison. The archive restores the missing names in either ending. The original service record stays signed during practice.

| Room | What the player learns | Failure and recovery |
| --- | --- | --- |
| The Ferryman · gatehouse | Watch his line, move late, use the space behind him. The environment breaks his advantage. | Leave a readable escape lane and reset the encounter on defeat. |
| The Choir · flooded chapel | Cross the gold note after each voice falls. On Veteran, follow the lead voice as it changes between chords. | Restore both squadmates at the room entrance. |
| The Undertow · sea well | Raise two chains on opposite banks. Stand in the marked ring until each one locks. Save a cast for the crossing. | Preserve the previous two chests and all written evidence. |

### Progression and production rules

* Make one clear, costly decision permanent. No morality meter. Separate practice from the campaign and tell players which they are entering. A side quest may create an advantage, never an admission fee.
* Give each boss a chest that enters the existing locker with XP, materials and equipment. Give the company a signature reward that can be equipped. Protect first-clear receipts across reload, retry, full bags and scene replay. A reward failure must be retriable without fighting the boss again.
* Use one simulation clock, room definitions, checkpoint snapshots and discrete actions independent of the input device. A companion should contribute on its own. Future cooperative seats will need authoritative state, join and disconnect recovery and individual loot receipts before being advertised.
* Frame the Captain in their actual outfit. Use a wide shot to establish risks, a human-scale reaction to make them personal, then a cut back to player control. Support subtitles, pause, manual advance, reduced movement, touch and a readable assist mode. Difficulty should buy different pressure and openings.
* Keep a safe route back to camp from every screen. Validate saved room order, the named squad, the chosen ending and earned receipts. Preserve JSON export and legacy saves. Playtest short and long landscape screens, keyboard, controller and touch on both graphics paths.

## Explore the fort

Manual play uses the match controller, saved class kit and abilities. **M** pauses for the map. **V** switches perspective. **E** interacts, **J** drags, **F** revives and **K** bandages. Use the wheel or **1–6** to equip melee or switch weapons. **G** throws a frag and **T** throws smoke. Cast a power with **-**, **=** or **/** to trigger Tide Pulse when ready. A crest hit, melee or a blast can break a Warden’s guard. Only the optional guided Story mode steers and aims for you.

Mark a foe with **Y** to focus companion fire. Hold **Q** to order an attack, have your companion defend or hold, regroup, ask for aid or call for limited resupply. Watch the status under your health bar. A companion can finish a wounded enemy while you reload or reach a chain.

On Normal and Veteran, the shore watch calls for reinforcements after 11 and 8 seconds respectively. Seize either shore record or stop both sentries before the signal goes out. If the call succeeds, a Warden and a caller join the fight.

**Backspace** opens the field pack. Select equipment, check this room’s companion damage and healing, or use a workshop dressing or ammo supply. Using a workshop item spends it from your locker. Practice keeps workshop supplies locked.

Patrols react to gunfire and movement. Sentries find new angles, hounds close the distance and callers heal the group and summon relief. Stop a caller early, use cover or smoke and switch positions. Normal and Veteran limit reserves. Look for one-use lockers.

* The **Underfleet Canal** connects both landing paths after the first shore record. The Ferryman controls entry to the chapel. Cross the current by skiff, then climb the Sluice Works to recover the brass key. The engineer’s inscription leads to an optional drain puzzle and a concealed chamber. A wrong sequence sets off a pressure trap.
* Inside the **Brass Vault**, vent the Bell Diver’s suit from alternating sides. Open the hoard after he falls. Watch for Bellkeeper, the Hunter pattern and a chance at Riptide.
* After the Choir, choose a seal at the **Sanctum of Tides** to change the final patrol. A side stair leads to the **Toll Spire**. Its hoist links the high galleries to the Works. Ring the bell for two timed waves and Keelwalker. Veteran requires the trial, Bell Diver and Undertow in one expedition for Crownless.
* The **Sea Well** ends the expedition. Sign once on the story path. A hospital supplies a stronger companion on return. A garrison supplies an extra reserve magazine. Practice leaves the locker untouched. Return expeditions use separate checkpoints and preserve the signed order. Each Normal or Veteran return rotates a new arena rule into the boss encounters and bell trial.
* At Warcamp, open **World atlas** under Quests or explore Wild Frontiers directly. The [RPG roadmap and build guide](FRONTLINE_RPG.md) lists the nine trails, their locations and the longer campaign plan.

## Playtest record

[Captain and campaign menu](blackwake/captain.jpg) · [Over the shoulder](blackwake/coast.jpg) · [First person](blackwake/first-person.jpg) · [Landscape touch](blackwake/signal.jpg) · [Sea well](blackwake/undertow.jpg) · [Hospital](blackwake/hospital.jpg) · [Garrison](blackwake/garrison.jpg)

- The production build passed TypeScript and Vite. The [combat suite](../tests/blackwakeDepths.test.ts) drives unassisted Normal and Veteran runs using frame inputs. [Regional tests](../tests/tideAtlas.test.ts) exercise the nine trails and their shared reward ledger. [Simulation tests](../tests/blackwakeRun.test.ts) cover manual aim, movement, hit detection, room mechanics and guided routes. [Progress tests](../tests/blackwakeProgress.test.ts) cover incompatible records, alternate orders, duplicate payouts, interrupted saves and restore.
- [The browser walkthrough](../tools/blackwake.mjs) uses disposable Chrome profiles and advances combat on a fixed clock. Run it against the built game with `node tools/blackwake.mjs`. By default it exercises WebGL 2, desktop and touch landscape. Set `WAKE_GPU=1` for the default graphics backend and `WAKE_PRIOR=1` to complete the earlier quests through their saved events before entry.
- Both endings were reached with Story assist in browser runs. The walkthrough checks actual checkpoint reloads, confirmations, armour equip, film replay and arrival back at camp. It does not establish the difficulty curve for a first-time player on Normal or Veteran. The phone viewport uses touch emulation.

## Expansion sequence

| Phase | Deliverable and exit condition |
| --- | --- |
| 1 · Vertical slice | Blackwake from first contact to a visibly changed East Bridge. Test both outcomes, resume in every room, re-enter on the same save and confirm the locker cannot pay twice. Time the first clear before deciding final lengths. |
| 2 · The Kettle Medal | The same names appear on six unreported hospital crossings. At the old ford the Captain finds a ward of conscripts from both sides. A surgeon faces court martial for refusing to sort patients by uniform. Secure her witnesses or protect the evacuation network. The choice changes which faction will shelter the squad later. |
| 3 · The First Wage | A private guild controls the only winter supply line into Graft. Cross the strike lines, descend beneath Iron Mountain and discover whose labour built the pumps. Choose whether to transfer control to the towns or keep the foundry running under military protection. Tie the outcome to a regional shortage and ally roster. |
| 4 · The Hollow Cathedral | A second interconnected dungeon with a surface shortcut, underwater crypts and a final chamber that moves through three levels. Prove the encounter framework on a second map. Introduce a hard route with altered patrols and boss interactions. Target 30–45 minutes after playtesting. |
| 5 · Living fronts | Add faction envoys, commander contracts, roaming creatures, sieges and time-limited rescue calls to the atlas. Telegraph incursions with scouts and camp changes. Ignoring one opens a recovery operation. Never destroy a player’s home while offline. |
| 6 · Coordinated expeditions | Validate drop-in recovery, shared objectives, support roles, per-player rewards and solo AI replacement before enabling online co-op. Build a raid around a buried city rising through a battlefield, with evidence from earlier regions determining the factions present. |

The nine field trails, expanded solo fort and AI companion are playable. The longer chapters, further dungeons, dynamic campaign links, online co-op and raid remain roadmap work.
