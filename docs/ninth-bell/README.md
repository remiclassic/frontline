# FRONTLINE · The Ninth Bell

**Single-player story campaign · Design proposal for Woodland Realms**

[Interactive war table](index.html) · [16 chapter designs and puzzle solutions](MISSIONS.md) · [12 optional stories](DETOURS.md) · [Build plan and playtests](PRODUCTION.md)

> Eight bells answer the morning roll. You take your hand off the rope. Somewhere in the mountains, a ninth bell rings.
> “Marshal, do I write that down?”
> Rowan folds the map along a crease so worn you can see daylight through it. “Give me a minute.”

![Oakheart Keep, where the roll begins](../../public/fields/oakheart.jpg)

**You command Northwind’s relief company.** Find the village missing from the flood map before the spring melt reaches the dam. Fight through the cordon, learn how the river works, and decide what your own side will give up to save the people it erased.

The Northwind Coalition already has a motto. *Hold the line. Bring everyone home.* This story makes the player answer a question the motto leaves open. Who gets counted?

## The shape of one run

[Play Story Mode](https://remiclassic.github.io/frontline/play.html?story) or choose **Story Mode** at the Grand War Table. Choose **Watch introduction** for the Bell Day prologue or **Start story** to play. Ninety animated scenes connect the field battles, puzzle boards and four decisions across 16 chapters and 12 detours. Reply to characters, replay unlocked scenes and switch between automatic and manual dialogue. On supported devices, **Read aloud** uses installed English voices. The design below also describes planned features such as a free walk through Graft. Checkpoints save completed stages. Unfinished battles restart.

| Act | Chapters | Target | What the player learns |
| --- | --- | ---: | --- |
| I · A voice off the map | 01–04 | 99 min | Read a battlefield, lead a small squad, recognise a reply and decide what to defend. |
| II · Forty-three doors | 05–08 | 117 min | Hunt, navigate water, extract supplies and get a convoy through a closing pass. Meet the people behind the signal. |
| III · The marshal’s hand | 09–12 | 122 min | Lead sea and air operations, win a siege and prove who struck the village from the record. |
| IV · The price of dry ground | 13–16 | 134 min | Hold a city together, survive an eruption, command armour and escort a giant to the dam. Set the river’s course. |

**Target length** is 7 hours 52 minutes of first-pass play on Normal, including the opening and playable ending. Allow roughly 9–11 hours with retries, camp conversations and exploration. Twelve optional reports add about three hours. The targets need playtesting. The four acts span four days in fiction. Only committing the next story chapter advances the thaw.

Each chapter gives the player a question to answer, a fight that changes the situation, and something only the player can do. Sometimes discovering the answer first makes a fight easier. Sometimes winning ground buys the quiet needed to think. A chapter ends on an action such as sending a reply, loading a train or handing over a page. A scoreboard alone cannot settle the story.

## The truth under the map

*Full spoilers below.*

Nine years ago the Northwind Coalition and the Karst Republic were drafting families on both sides of the pass. Forty-three households of mixed origin moved into **Graft**, an old orchard settlement above an abandoned flood basin. Graft’s council asked Marshal Rowan to remove their addresses from the recruiting rolls. He also signed the district away on the engineer’s copy, the one map both armies trusted. He thought the upstream spillway would always keep the basin dry. The valley disappeared from official correspondence. Its bell stayed connected.

This spring the Crown Cut, the spillway Rowan counted on, has jammed. **Prefect Senn**, a Karst beaver and the appointed keeper of the dam at Titan Sanctuary, has authority to send the whole surge into a basin marked empty. Eight towns downstream will flood if he simply waits. His cordon occupies the stations that could interrupt the release. At first he believes the ninth reply is an old echo. By the end of Act II he has heard the residents himself and orders the release anyway. Give that order a full beat of silence.

**Nell**, Graft’s otter bell keeper, has already moved people to the chapel ridge. The highest rooms have shelter for one night. The last crossing cannot carry forty-three households and their infirmary before the thaw. The school roof and Fen’s workshop mark just how high Senn’s planned release would rise. She can guide the company to the old engineering works, organise the two evacuation crews and verify the town’s count. She insists on speaking for Graft. She can disagree with the player and still get her neighbours out.

The alternatives must be legible long before the last choice. A wooden working model at the Warcamp gains a part after each act.

1. **The basin is occupied.** Graft sends the old distress reply, a call played backward with a silent beat. Its carved family leaves carry a forked stem. The first one comes in Bryn’s mail.
2. **The river can be divided.** Rivet demonstrates two linked locks. A surviving survey gives the forecast surge as nine marks on a brass gauge. Nell alerts the crews at the two low work sites.
3. **The Cut can carry six marks.** Recover the missing wheel pattern and the survey bearing Rowan’s name. The Cut alone is too small. Two work sites, once empty, can each take three more marks, but their selector shares one spindle. Only one can open.
4. **Someone pays for the other three.** Get both crews’ all-clear signals, cast the wheel with fire amber, test the model, get the Colossus through the pass and unseat the jammed wheel. Flood the evacuated orchard terraces or the evacuated Crown rail yards. Both save the eight towns and Graft’s homes. Both cost a livelihood.

The gauge, channels and sanctuary works are fictional, bespoke story scenery. Use a tabletop model, a moving pointer, sound and two staged aftermaths. No live landscape-wide water simulation is required.

## People the player will remember

| Voice | What they do in play | Where they end up |
| --- | --- | --- |
| **You** | A field captain with a brass tally ring. Take over another soldier when needed. The ring, orders and decisions belong to the company across switches. | Personally finish the roll Rowan could not finish. |
| **Marshal Rowan** | Pays for the search while withholding the original survey. His folded map and his hesitation both have an explanation. He admits it when the player lifts his seal at Kingsfall. | Gives up his authority over the roll. Who reads his confession depends on the player. |
| **Nell** | Starts as taps in the receiver, speaks through the restored relay, then puts the player to work setting forty-three places at Switchback. | Hangs Graft’s own bell at Oakheart and chooses the person who rings it. |
| **Prefect Senn** | Runs the cordon. He lends his patrols to a rescue at sea even while contesting the landing. In the pass he commits his last guard to hold the release timetable. | Once the gauge proves the split, he orders his guard to help the relief crews. He signs a public finding or gives evidence to the council. |
| **Clover and Bramble** | A field diarist who marks independent returns with stars, and an orchard keeper who knows why a family plants a tree. They distinguish a person, a household and a home. | Record the crossing honestly and save a cutting from the oldest tree. |
| **Rivet and Timber** | Their ferry versus ice-road rivalry gives the player competing ways to move people. Each needs the other’s route in the final act. | Together build the first replacement ferry or carry the first sapling. |
| **Wisp and Acorn** | Orient charts by the North Needle and carry messages between stations. Their argument over the fastest route becomes a playable choice of path. | Keep a public copy of the new map and a private route book for the families. |
| **Oak** | Counts beds and bowls. His shortage of one place at supper is the midpoint’s last puzzle clue. | Serves the first meal to people from both sides of the old border. |

The current [company](../../src/core/Hearth.ts), [Warcamp conversations](../../src/warcamp/Conversations.ts), [factions](../../src/sim/Factions.ts) and [Bell Day tradition](../../src/ui/SettlementVisit.ts) supply the starting material. The flood, Graft, Nell, Senn and Rowan’s decision are new fiction. Preserve existing personal missions and their keepsakes. Recruited companions can fill two compatible duty positions. Everyone else has a specific camp, radio or letter version of their lines. No duplicate companion, compulsory recruitment or assumed bond level.

## Four decisions the player can see

Show what each commitment will cost before taking it. The first three decisions change encounters, witnesses and the journey home. The last changes the landscape. All **16 combinations** converge on the same required chapters. Keep earlier flags independent so the finale can pay off every choice in one scene.

| Commitment | Choice and consequence | Alternative and consequence |
| --- | --- | --- |
| **04 · One repair crew** | **Mast** restores a working signal. Start 06 with marked landing points. At 15 a spot report identifies the threatened link before the enemy moves. | **Span** preserves a truck route. Start 06 with transport at the causeway. At 15 a relief truck reaches the first captured link. |
| **08 · First carriage** | **Millwrights** arrive early. In 10 the press has a working test cycle. In 16 a crew restores the deck at the Broken City stop. | **Printers** arrive early. In 10 a clean proof shows the first bend. In 16 a printed drain map opens a marked sheltered approach. |
| **12 · Who gets the seal?** | **Public record**. Print Rowan’s signed order with addresses removed. A Karst squad stands down at Assembly Square. Rowan testifies in public and Senn countersigns the correction. | **Graft council**. Nell takes the original. Couriers open a shorter approach to the square. Rowan and Senn answer before the families, who decide when to publish. |
| **16 · Which ground gives way?** | **Orchard**. Graft loses its old fruit trees. The railway can deliver food. Plant Bramble’s cutting at the new station garden. | **Rail yards**. The oldest trees flower again. The Crown loses the winter freight line. Walk the first food basket aboard Rivet and Timber’s ferry. |

No branch sacrifices the slower passengers. The second carriage in 08 goes by road, in the player’s convoy. The public choice never publishes family addresses. The engineering choice has no secret cost-free ending.

### Homecoming

At the dam, the roar gives way to eight small, separate clacks. A ninth takes long enough to worry the player. Nell comes through on a hand bell. *“Sorry. Had to find a chair. The little one wanted to do it.”* Senn folds his timetable and orders the guard to carry blankets down the steps. Let the player walk past them.

First, look down the same lane you walked in Graft. The school is dry. Either the apple terraces are a lake or the station sign stands alone in the water. Return to Oakheart’s Outer Village in the morning. Show the mast or the supply cart, the crew that arrived first, and the witness who now holds the roll. Make the player perform the orchard or ferry action above. Clover leaves the star column empty beside Fen, the delegate carried on a stretcher. Invite the player to place Fen’s family leaf anyway.

> **Clover** “Stars are for the ones who walked.”
> **Nell** “And the ones we carried?”
> **You** “They get a place at the table.”

Hang the forked leaf from chapter 01 at the front of Graft’s ring of 43 family leaves. Place the ring in a new ninth town socket. Let the bell ring on the player’s input. From the Copper Acorn, hear the terrible joke Acorn has been saving. Roll credits over the supper. The postgame returns to a changed Warcamp with the nine-leaf board, the chosen aftermath, remaining reports and chapter select.

## The rhythm between battles

- **After 04**, return through the Crown Gate. Ask Elm and Mallow to unfold the old border sheet. Pick two companions, try the range or visit the Tailor. The first bridge or mast miniature appears on the table.
- **After 08**, eat with the two crews. Use a story copy of the settlement board to visit a market, spend supplied timber on a reconstruction and link two neighbours for a delivery. A cart arrives visibly at camp. The player can accept Fern’s suggested layout in one action.
- **After 12**, Needle holds the standard against a window. The gold rush thread matches the stitch across Rowan’s survey. The player gives the seal to the press or Nell, then tests the model with both basins empty.
- **Before 16**, play the nine-mark rehearsal without danger, choose the duty pair and inspect the last briefing. An optional walk past the infirmary shows a named bed or a returned coat for each completed relief report.
- **After the credits**, compare the finished journal with the first map. Replay a chapter from its briefing without altering the original run. A new run can explore the other commitments. The Hall displays a forked-leaf clasp for completing the story and a supper scene for all twelve reports. Neither improves combat stats.

See the [chapter book](MISSIONS.md) for the critical path and the [production plan](PRODUCTION.md) for mode coverage, technical boundaries, checkpoints, balancing and release gates.

### Reading the design offline

Open [index.html](index.html) in a browser from this checkout. The guide uses local battlefield photos. The puzzles and decisions run in memory. After editing these Markdown files, run `node docs/ninth-bell/build.mjs` from the project root to refresh the reader.
