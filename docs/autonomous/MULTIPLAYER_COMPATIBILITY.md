# Multiplayer compatibility

The current battlefield catalog includes 55 maps, 20 native modes and 478 selectable map and mode combinations. Opposing Teams accepts 397 combinations. The quick Team Deathmatch and Wild Hunt activities share 35 maps. This table describes code paths. A listed mode does not imply a completed browser, mobile or production playtest.

## Map and mode eligibility

Every mode in the middle columns uses the offline battle simulation with its native mode logic. Online co-op can use either column. Opposing Teams is available only for entries in the second column. The server validates map, mode and party size against the generated catalog. Standard matches take two to eight human seats. Limits below two cannot launch from a multiplayer queue. Values in parentheses indicate the co-op cap. The final column indicates availability of both quick activities.

| Map ID | Offline, online co-op and opposing teams | Offline and co-op only | Quick activities |
| --- | --- | --- | --- |
| valley | conquest, convoy, aas, skyfall, raas, territory, frontlines, invasion, koth, tdm, skirmish, caches, crowns | sandbox (8), survival (8) | Both |
| dust | territory, conquest, raas, skyfall, aas, frontlines, invasion, convoy, koth, tdm, skirmish, caches, crowns | survival (8), sandbox (8) | Both |
| frost | frontlines, convoy, aas, skyfall, conquest, raas, territory, invasion, koth, tdm, skirmish, caches, crowns | survival (8), sandbox (8) | Both |
| iron | tdm, frontlines, koth, skyfall, conquest, aas, raas, territory, invasion, convoy, skirmish, caches, crowns | survival (8), sandbox (8) | Both |
| coast | invasion, conquest, skyfall, aas, raas, territory, frontlines, convoy, koth, tdm, skirmish, caches, crowns | sandbox (8), survival (8) | Both |
| alpine | raas, territory, caches, conquest, aas, frontlines, invasion, convoy, koth, tdm, skirmish, crowns, skyfall | survival (8), sandbox (8) | Both |
| reactor | aas, conquest, convoy, raas, territory, frontlines, invasion, koth, tdm, skirmish, caches, crowns, skyfall | survival (8), sandbox (8) | Both |
| medcoast | invasion, crowns, koth, skyfall, conquest, aas, raas, territory, frontlines, convoy, tdm, skirmish, caches | survival (8), sandbox (8) | Both |
| jungle | caches, raas, skyfall, conquest, aas, territory, frontlines, invasion, convoy, koth, tdm, skirmish, crowns | survival (8), sandbox (8) | Both |
| capital | frontlines, koth, tdm, skyfall, conquest, aas, raas, territory, invasion, convoy, skirmish, caches, crowns | survival (8), sandbox (8) | Both |
| oakheart | siege, crowns, invasion, skyfall, conquest, aas, raas, territory, frontlines, convoy, koth, tdm, skirmish, caches | survival (8), sandbox (8) | Both |
| frostwatch | siege, crowns, skyfall, conquest, aas, raas, territory, frontlines, invasion, convoy, koth, tdm, skirmish, caches | survival (8), sandbox (8) | Both |
| sunstone | siege, invasion, crowns, skyfall, conquest, aas, raas, territory, frontlines, convoy, koth, tdm, skirmish, caches | survival (8), sandbox (8) | Both |
| ironwood | conquest, raas, territory, aas, frontlines, invasion, convoy, koth, tdm, skirmish, caches, crowns, skyfall | sandbox (8), survival (8) | Both |
| shattered | invasion, aas, conquest, raas, territory, frontlines, convoy, koth, tdm, skirmish, caches, crowns, skyfall | survival (8), sandbox (8) | Both |
| twinfang | frontlines, aas, territory, skyfall, conquest, raas, invasion, convoy, koth, tdm, skirmish, caches, crowns | survival (8), sandbox (8) | Both |
| frostbite | convoy, raas, conquest, aas, territory, frontlines, invasion, koth, tdm, skirmish, caches, crowns, skyfall | survival (8), sandbox (8) | Both |
| kingsfall | siege, invasion, crowns, skyfall, conquest, aas, raas, territory, frontlines, convoy, koth, tdm, skirmish, caches | survival (8), sandbox (8) | Both |
| ashwick | tdm, koth, frontlines, skyfall, conquest, aas, raas, territory, invasion, convoy, skirmish, caches, crowns | survival (8), sandbox (8) | Both |
| blackhammer | skirmish, tdm, skyfall, conquest, aas, raas, territory, frontlines, invasion, convoy, koth, caches, crowns | survival (8), sandbox (8) | Both |
| hollowlands | caches, koth, conquest, aas, raas, territory, frontlines, invasion, convoy, tdm, skirmish, crowns, skyfall | survival (8), sandbox (8) | Both |
| dreadmarsh | aas, frontlines, conquest, skyfall, raas, territory, invasion, convoy, koth, tdm, skirmish, caches, crowns | survival (8), sandbox (8) | Both |
| emberfall | koth, conquest, skyfall, aas, raas, territory, frontlines, invasion, convoy, tdm, skirmish, caches, crowns | survival (8), sandbox (8) | Both |
| ravenspike | frontlines, conquest, koth, tdm, invasion, skyfall, aas, raas, territory, convoy, skirmish, caches, crowns | survival (8), sandbox (8) | Both |
| briarwood | koth, tdm, frontlines, skyfall, conquest, aas, raas, territory, invasion, convoy, skirmish, caches, crowns | survival (8), sandbox (8) | Both |
| greywatch | invasion, aas, conquest, skyfall, raas, territory, frontlines, convoy, koth, tdm, skirmish, caches, crowns | survival (8), sandbox (8) | Both |
| mourning | conquest, frontlines, skirmish, skyfall, aas, raas, territory, invasion, convoy, koth, tdm, caches, crowns | survival (8), sandbox (8) | Both |
| titans-reach | breakthrough, duel | — | — |
| sunspire | skyfall | — | — |
| bellgarden | skyfall | — | — |
| rimeworks | skyfall | — | — |
| oathstone | siege, conquest | sandbox (8) | — |
| vermilion | siege, conquest, koth, tdm | sandbox (8) | Both |
| silt | conquest, koth, tdm | sandbox (8) | Both |
| meridian | koth, conquest | sandbox (8) | — |
| longnight | tdm | survival (8), sandbox (8) | Both |
| reedlight | conquest | survival (8), sandbox (8) | — |
| cinder | convoy, conquest, tdm | sandbox (8) | Both |
| hollow | conquest | survival (8), sandbox (8) | — |
| glacier | — | survival (8), sandbox (8) | — |
| cairns | — | survival (8), sandbox (8) | — |
| understep | conquest, koth, tdm | sandbox (8) | Both |
| exchange | conquest, tdm | sandbox (8) | Both |
| ebbgate | siege, conquest | sandbox (8) | — |
| ledger | — | survival (6), sandbox (8) | — |
| loft | tdm | sandbox (8) | Both |
| windlass | skyfall, koth, tdm | sandbox (8) | Both |
| chainhaven | conquest | sandbox (8) | — |
| lanternfleet | conquest, invasion | sandbox (8) | — |
| farlantern | — | survival (8) | — |
| whirlpool | — | survival (8) | — |
| sounding | — | survival (8) | — |
| brassworks | mechclash, mechcontrol | — | — |
| starfrost | mechclash, mechcontrol | — | — |
| amber | mechclash, mechcontrol | — | — |

## Gameplay systems

| System | Offline | Co-op | Opposing teams | Scope and known limitations |
| --- | --- | --- | --- | --- |
| Movement, aiming, weapons, melee, healing, carrying and respawn | Native | Shared | Shared | Server runs each Captain controller and reconciles pose, ammo, damage and equipment. Animation, camera and movement prediction remain local. |
| Class kits, abilities, specialist actions | Native | Shared | Shared | Per-seat inputs and cooldowns. Exhaustive kit interactions still need human playtests. |
| Squads, orders, rallies and deployment | Native | Two squads | One human squad per side | Multiplayer sends private orders, spawn keys, marks, rally state and command panels by squad. AI fills native rosters. |
| Objective control, territory and assault | Native | Shared | Shared | Mode rules resolve tickets and winners. Human seats split evenly with one extra seat on the first side for odd parties. |
| RAAS and cache search | Native | Shared | Shared | Opposing teams receive only discovered flag definitions and an inert seed. Search guidance remains team-specific. |
| Vehicles, seats, mechs, construction and destruction | Native | Shared | Shared | Full operations replicate seats, tow links, secondary gun mounts, aircraft, train progress, structures, bridge decks, active fires, damage and supplies. Arena activities run infantry only. Verify each vehicle role and destruction stage in browser. |
| Air deployment | Native | Shared | Shared | One jump starts the insertion. Each Captain steers their own glider. |
| Survival and extraction | Native | Scenario dependent | Unavailable | Shared extraction does not implement competing crews. Sandbox has no competitive outcome. |
| Campaign, quests and narrative travel | Native | Authored routes | Unavailable | Campaign checkpoints and rewards use the cooperative progression path. Competitive outcomes do not write story choices. |
| Team Deathmatch and Wild Hunt quick activities | Separate native TDM | No party-versus-AI variant of Wild Hunt | Shared | Fixed five-minute or twenty-point arena. Wild Hunt adds neutral predators. |
| Disconnect and recovery | Local | Reserved | Reserved | A connected replacement session can claim its reserved seat. In full opposing battles, expired seats hand off to AI. No arbitrary mid-match joining or durable match recovery on process loss. |
| Trust and capacity | Local | Server simulation | Server simulation | Opposing poses omit exact HP, ammunition and private action messages on full and delta frames. Remote positions remain visible to clients. No claim of complete anti-cheat, 100 human seats or physical mobile verification. |

## Local verification

The eight-seat startup sweep passed 343 map and mode combinations and a follow-up sweep passed the remaining 54 RAAS and cache combinations. The quick arena check passed 140 map and team-size combinations after a Green Valley spawn adjustment. A separate two-replica test on Oakheart verified active fires, bridge deck state, helicopter controls, secondary weapons and towing links after a late snapshot. These are simulation tests. Browser playthrough coverage is tracked separately.

## Reproducible checks

From the repository root, run these commands after changing a mode or map.

    node server/live/build.mjs
    node server/live/compatibility.mjs
    node --test server/live/versus.test.mjs server/live/duel.test.mjs server/live/parity.test.mjs server/live/delta.test.mjs server/live/machinery.test.mjs server/live/test.mjs
    node --expose-gc server/live/versus-catalog.mjs
    node server/live/arena-catalog.mjs

The mode tests advance four simulated seats on a representative battlefield per mode. The opposing catalog check launches eight simulated seats for six ticks and checks both team views. The arena catalog exercises even team sizes for thirty ticks. These checks cover startup and frame integrity. Release verification still requires independent browser clients and full-length gameplay.
