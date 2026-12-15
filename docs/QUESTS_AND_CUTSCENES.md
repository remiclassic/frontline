# FRONTLINE · The Captain’s Book

**Design update** · [Blackwake and the regional campaign roadmap](BLACKWAKE.md) supersede this original pitch. The first two Gull Quay quests remain playable as optional side stories. Their choices carry into Blackwake. The timetable finale below is archived. Keep the first- and third-person shooter controls for all combat.

**Quest and cinematic design plan for Woodland Realms** · Includes spoilers for *The Ninth Bell*

**Playable now** · [Last Boat at Six](../play.html?quay) and [The Unlit Bank](../play.html?bank) open *Second Place*. [Controls and rewards](../README.md#last-boat-at-six) cover the playable chapters. The remaining chapters and the timings below are design targets.

> You win the race by half a boat length. Iona is already turning around.
>
> Beyond the last buoy, a ferry has gone dark.

**Build one complete evening at Gull Quay first.** In about 12 minutes the player should win or lose a race, help somebody in trouble, see their own Captain make a promise, earn something they can wear and come home to a camp that remembers. The last thing they see is a reason to go back tomorrow.

The proposal adds **nine quests in three connected stories**, upgrades key scenes in the existing campaign and gives its optional missions a visible place in camp. The nine new quests target about **93–112 minutes** on a first run. Timings and payouts need playtesting.

[First quest](#first-playable-quest--last-boat-at-six) · [Three storylines](#three-stories-nine-quests) · [Cinematic direction](#make-the-captain-the-lead) · [Rewards](#give-players-reasons-to-come-back) · [Build order](#build-order-and-release-checks)

## What the player sees

Give the existing **Mission Board** a **Quests** section and put one **Continue** card on the Grand War Table. A new player can take either of the first two stories immediately. Walking over to the character starts the same quest. Keep Quick Play, the existing Crown Courier errand and daily challenges available.

| On the board | What it does |
| --- | --- |
| **Tonight** | One pinned next action, a person, a place, estimated time and a guaranteed prize. Offer **Track** in camp or **Depart** for the next field step. |
| **Company** | Two independent stories and the seven existing personal missions. Show exactly what opens a locked mission and who to bring. |
| **The Ninth Bell** | Resume the current chapter or a newly available detour. Hide future reveals. After the ending, a letter from Nell opens the third story. |
| **Memories** | Rewatch unlocked scenes, inspect keepsakes and try another outcome in practice. Show what changed in the player’s own run. |

One marker at a time. Give each outing a clear finish and a checkpoint before the next one. Changing the pin never abandons progress. Allow direct travel to a briefing, a finished quest’s new camp feature or the reward screen. Keep F1 for the Field Journal and its existing help.

## First playable quest · Last Boat at Six

The current version is a short outing. The three films run just over a minute in total on Auto. The player races Iona, chooses a rescue and signs the notice. The Captain lifts the old notice during the pier scene. The Pilot or Signal leader role appears at East Bridge and determines how *The Unlit Bank* plays.

[Meet Iona](warcamp/quay/iona.jpg) · [The rescue decision](warcamp/quay/choice.jpg) · [Boarding](warcamp/quay/boarding.jpg) · [The gold hem](warcamp/quay/gold.jpg)

[Rivet already tells the story](../src/core/Hearth.ts) of placing second because of a little owl in the reeds. **Iona** is that owl, now a licensed pilot. She’s come down from the high pass to race the Captain. Rivet still has every letter she sent. He has never answered the question at the bottom of each one. *“What time’s the last boat now?”*

| Target | Play | Direction and feedback |
| --- | --- | --- |
| 0–1 min | Meet Iona at the Engineers’ Yard or pick **Race Iona** from the board. | She takes the starting pennant out of Rivet’s paw and offers it to your Captain. See the blue **Wake scarf** and **2 crowns** up front. No recruit, purchase or fishing upgrade required. |
| 1–4 min | Steer a loaned launch through three buoy gates off Gull Quay on Shattered Coast. Beat Iona’s time for the optional gold hem. | Use a recorded rival route. A missed gate stays lit. Let either racer win and keep the actual result. End the clock before the emergency. |
| 4–5 min | Iona turns as the ferry fails. Choose **Go alongside** or **Light the beacon**. | She holds the ferry off the rocks. Pause for the decision. Preview your job and next mission role. Both routes can get everyone home. |
| 5–9 min | **Alongside** — match the ferry’s pace, stay in its lee for three seconds to take passengers aboard and bring them to the pier. **Beacon** — land at the jetty, climb to the light and line up its beam with two channel markers so the harbour launch can enter. | Use an authored drift path. Show passengers changing boats or the harbour launch following the beam. Restart at the last safe approach after a miss. Offer assisted docking or alignment after two misses. |
| 9–10 min | At the quay, lift a rain-stuck notice to uncover the old timetable. Let the silence sit before answering Iona. | Play the scene below. The notice becomes the first page in your book. |
| 10–12 min | Back at the East Bridge dispatch post, pin up **Gull Quay night crossing · Crew wanted**. The table offers the same action. | Add two crowns and unlock the scarf together. Offer **Wear now**, **Visit the post** and **Continue**. Your time and chosen rescue appear on separate lines. |

**The scene at the pier** · About 28 seconds at the default pace

| Time | Image | Sound and performance |
| --- | --- | --- |
| 0–5 s | From behind Iona, watch the Captain step into the lamplight in their race outfit. A passenger lets go of your sleeve or a dockhand shutters the beacon, depending on the rescue. | Let the water and the engine winding down carry the cut. A distant cheer if the player won. |
| 5–10 s | Close on your paw lifting the wet paper. The paint beneath reads **LAST BOAT 6 PM**. Iona puts an old race photograph against it. The same sign is in the photograph. | **Captain** · “That’s the day Rivet pulled you out.” |
| 10–17 s | Hold the two of you in profile. Iona is looking at the sign. Your Captain follows her gaze. | **Iona** · “Mum finished at seven. I thought I could swim across and walk her home.” |
| 17–23 s | Iona wipes the water off a tiny figure in the photograph. Cut to the Captain’s reaction. | **Iona** · “They gave him a cup for saving me. They still stop at six.” Leave two beats of quiet. |
| 23–28 s | Your Captain turns the notice over and starts writing. Match the chalk stroke to the first line on the board at East Bridge. | **Captain** · “How many of you finish at seven?” **Iona** · “Which bank?” Start the music on the cut. |

If Rivet is the player, Iona hands the pennant directly to him. He recognises the picture with “I still have that cup.” She answers “I know. I polish it every time I visit. They still stop at six.” Let him be the one who finally answers her letter.

## Second playable quest · The Unlit Bank

Four films follow the Captain from a rain-soaked notice at East Bridge to sunrise on the pier. Pilots steer workers through two tide locks and earn Tidekeeper. Signal leaders light the bluff, direct Iona through the fog and earn Dawnfire. Either crew brings home Iona’s brass pilot lamp.

At the landing, the first person you speak with asks you to put the other worker first. That exchange changes the final scene and the signed notice back in camp. The question of who sets the timetable continues into the planned third chapter.

[East Bridge](warcamp/quay/bridge.jpg) · [Lantern procession](warcamp/quay/procession.jpg) · [Tidekeeper](warcamp/quay/tidekeeper.jpg)

## Three stories, nine quests

### A · Second Place

Rivet has spent years trying to make sure a rescue boat is always ready. Iona wants a crossing people can plan their lives around. They have one spare launch and one paid crew. Each gets a chance to prove what the other would miss.

| Quest | What you do | What stays with you |
| --- | --- | --- |
| **A1 · Last Boat at Six** · 12 min | Race, respond to the breakdown and put up the notice. | Wake scarf, 2 crowns, your time on the camp board and the crew notice. Beat Iona later in the time trial to earn the gold hem if you missed it. |
| **A2 · The unlit bank** · 12–15 min | Open the night route during a struggle for Gull Quay. If you went alongside, pilot the workers through two marked inlets while Iona keeps the light. If you lit the beacon, lead the squad up to Signal Bluff and direct her passage through the fog. Finish by meeting the crew on foot. | A brass pilot lamp for apartment 201. Names fill the notice. A baker clocks out at seven every night. An infirmary porter never knows when he’ll be free. |
| **A3 · One boat, two banks** · 10–12 min | Commit the launch. **Scheduled service** means threading two stops to make the works connection. **On call** means reading a lantern signal, finding the waiting passenger and bringing them over. Personally cast off on the first run. | Unlock the **Night Pilot** boat finish and a permanent service at Gull Quay. Back in camp, the East Bridge post gains a ticket window or a working call lantern. Either opens a repeatable crossing challenge. |

Show the tradeoff before signing. The scheduled launch may leave late workers waiting. The call launch cannot guarantee a connection. Turn Iona’s last letter over and write either **“Seven fifteen out. Half past back.”** or **“Pull twice. We’ll come.”** In the final scene Iona’s mother steps off the boat and asks if they can walk home the long way.

### B · The Kettle Medal

[Archivist Elm’s favourite exhibit](../src/warcamp/Conversations.ts) is a medal pressed from a copper kettle. A cook carried a field hospital across the ford one cart at a time. The citation counts six trips. A wheelwright’s invoice charges for twelve loaded crossings. Elm suspects theft. The cook is still alive and has been paying the difference.

| Quest | What you do | What stays with you |
| --- | --- | --- |
| **B1 · Six empty journeys** · 6–8 min | Turn the medal under the Hall lamp. Match its dents to the cart maker’s stamp. At the Motor Pool, run the same bend with an empty cart and a loaded one. Timber shows you why the return tracks are just as deep. | 2 crowns and an inspectable rubbing. The Hall opens the reverse of the display case. |
| **B2 · The other bank** · 12–15 min | Cross Green Valley during a new evacuation. Take the contested stone bridge and collect the toll book, or drive the shallow ford and bring back the crossing guard as a witness. Reach the far aid post. On the return leg, take the waiting Karst medics aboard. | Unlock a copper wheel pattern for the truck. At the far post a retired medic recognises the kettle mark. She rode back in the first cart. |
| **B3 · Paid in full** · 8–10 min | Bring the medic and cook together at the Copper Acorn. Match the medic’s receipts to the toll book or the guard’s account. The cook had carried wounded people from the other side on every return. The army finally reimburses her for those six trips. She asks you to spend it on the next crew. | **Open a field kitchen** at the ford and serve the first shift with Oak, or **fund a relief cart** and drive a new apprentice through the yard. Get a tabletop kettle and unlock the chosen supper or driving challenge. |

The cook turns the medal over in your paw. *“They asked me what I wanted engraved. I said, ‘Both ways.’ They thought I meant both sides.”* Have your Captain add those two words to the case. Later, if A is complete, the porter can arrive by the crossing you opened. Otherwise he comes by cart.

### C · The First Wage

**Finish chapter 16** to open a letter from Graft dated the day after the Bell Day reunion. Forty-three households made it home. The compensation form asks how many homes the river took. The correct answer is zero. Nell sends the form back with a single question. *“What do I put down for a year’s work?”*

Senn can buy a season of deliveries for the eight towns. His contract guarantees wages but gives his office the first claim on every shipment. Bramble needs the money now. Nell wants Graft to set its own prices. They ask you to prove another route can pay.

| Quest | What you do | What stays with you |
| --- | --- | --- |
| **C1 · Zero** · 8–10 min | Walk the damaged work site in a compact playable set. **Orchard flooded** — tie the first graft to the cutting by the station and pack nursery stock for the train. **Rail yards flooded** — replace the worn hinge on Rivet and Timber’s ferry ramp and load the apples. | A living sapling or working ferry miniature at the War Table. The former orchard keeper or rail porter joins your trial run. |
| **C2 · Proof of delivery** · 15–18 min | Take a trial consignment through a contested route. Escort the train to Switchback if the rails stand. Otherwise guide the loaded ferry through the inlet and secure its landing. Return with a signed receipt, even if the optional second delivery fails. | 3 crowns and a ledger comparing the contract to the trial’s actual returns. Complete a late delivery and that buyer offers an advance, paying for an extra relief cart on either final route. |
| **C3 · Our own mark** · 10–12 min | Present the terms to Graft. The council approves both plans and asks which one your company will support. **Guarantee the contract** and lead the first convoy, or **back the cooperative** and plot a route to two buyers. Put the company mark beside Nell’s. | Earn the **Graft standard** for home and camp. The contract brings supply carts to the plaza. The cooperative opens a market where you can meet the buyers. Both scenes can be revisited on demand. |

Bring forward the other three campaign decisions independently. The **mast** supplies an early radio warning or the **bridge** brings a spare cart. **Printers** mark a short route or **millwrights** restore a stalled crossing. With a **public** record Senn signs openly on a redacted copy. With a **council** record Nell carries the testimony in privately. Never publish addresses. All 16 histories preserve both the survival of the families and the cost of the flood.

Finish on a small purchase. A worker spends the first wage on two tickets home. If A is complete, use its timetable or call lantern. Otherwise show the regular coach. If B is complete, the kitchen packs supper or the relief cart meets the passengers. Revisit the departure in Memories to see later changes, even if the player finished C first.

## Make the Captain the lead

The game already has [90 scenes across 16 chapters and 12 detours](../README.md#campaigns). Today [BellFilm](../src/ui/BellFilm.ts) leaves the Captain out of the cast and [BellStage](../src/render/BellStage.ts) redirects their lines to another actor. Keep the existing scripts, playback controls and renderer. Start with a small number of carefully staged scenes.

| Existing moment | What to put on screen | Reward on chapter completion |
| --- | --- | --- |
| **01 · The extra leaf** | Open over Clover’s sketchbook. Reveal the player posing badly. Follow their paw to the long rope. After eight replies, hold close on the open paw. The rope twitches on its own. Cut to the Captain before Rowan speaks. | A framed sketch of the Captain for the Golden Fox Inn. |
| **04 · A light on the ford** | The player holds the phone against their cheek and traces Nell’s house on the map. Keep her off camera. On confirmation put the crew marker on the mast or bridge. | Add the chosen working miniature to the War Table. |
| **08 · The second carriage** | Pass the Captain’s bowl into the frame. Follow it up to Nell’s face for her first reveal. After the train choice show the other crew getting on Timber’s truck. | Set the blue serving bowl at the inn. Invite a companion to hear an extra supper conversation. |
| **12 · The name in the wax** | Line the Captain’s chipped seal up with the wax. Let Rowan look at your character before he answers. Show the Captain covering the addresses or handing the page to Nell. | Unlock a wax seal for letters sent from home. |
| **16 · Let it answer** | Let the player hang Fen’s leaf. Return to the framing from 01 on the next Bell Day. The Captain sits still for once. Clover turns the sketchbook around. | A forked-leaf clasp and the second drawing in the same frame. Preserve the original sketch if the player changed outfits. |

**Casting and camera rules**

- Take the Captain from the chosen Warcamp main, with the resolved outfit, colours, headgear and special skin. Keep that identity from departure through the closing scene even after switching soldiers. Capture again for the next outing. Save compact appearance IDs for the two sketches. Give scene replay an option to use today’s outfit.
- Seven of the eight mains also appear as companions. Resolve the speaker before casting or writing captions. If Clover is Captain, Bramble borrows her spare pencil and sketches her. If Timber is Captain, he demonstrates the cart test himself. Carry this rule into calls, party selection and the return shot. Give Iona a pilot’s hood and distinct markings so Wisp can stand beside her.
- For major scenes, build a small foreground set with real props, contact shadows and depth behind the actors. Frame to eyes, ears, antlers and hats. Cut on a movement, show the listener’s reaction and hold the consequence. Reserve camera travel for a reveal. Give the race a three-note fiddle phrase that returns slowly on the tavern piano when the night service opens.
- Keep captions, manual advance, optional read-aloud, skip, reduced motion and a readable fallback. Label sound clues visually. Skip always stops at an unresolved decision. Playback never grants a prize. Avoid interrupting active play with a cutscene.

## Give players reasons to come back

**Pay out visibly.** A credited story field stage already calls [grantReward](../src/loot/Rewards.ts) from [Game.ts](../src/Game.ts). The current story flow drops the result. Present the actual gear, destination, XP and credits after the scene, with **Inspect** and **Continue**. Distinguish a completed field stage from a finished chapter. Show a saved checkpoint even when the locker write needs a retry.

**Make every detour leave a trace.** For the first pass, give each completed report a matching object in a single evolving Hall exhibit. Add the richer callbacks below in groups as the player progresses. Finish all twelve to unlock a cast supper and a group portrait including the Captain. Keep the main ending available without them.

| Available after | Existing reports in order | Visible payoffs |
| --- | --- | --- |
| 04 | D01–03 | The porter’s folding cot, the sisters’ yellow blanket at the infirmary and three family leaves above a bread oven. |
| 08 | D04–06 | Dry boots at the door, a survey chart on the wall and Rivet’s pawprint on the model skiff. |
| 12 | D07–09 | The press-cloth awning, a string of silver fish and the choir call as a playable piano request. |
| 14 | D10–12 | An oak tile above the door, the road’s first shade tree and curtains that can finally close around a bed. |

**Connect the existing company missions.** Keep the one shared battle and 10 bond requirements, current keepsakes and first-win rewards. A completed *Ferry Bell* puts Rivet’s brass token in the opening shot. *The Singing Wheels* lets Timber recognise the overloaded axle by ear. Oak serves his pine syrup dumplings if *The Barley Pot* is complete. Give the player a shortcut to the relevant personal mission after each callback or hint. Every new story remains playable without these bonuses.

**Reward mastery without a chore list.** Let players challenge their best race time, try the ferry route in fog or repeat the relief run with a different crew. A dedicated time trial can improve a personal best and award the gold hem once. Replaying story choices in practice grants nothing. No streak resets or expiring quests. Keep the same permanent prize on both sides of each decision. Spending choices affect services and play, with no permanent combat advantage. The proposed seven extra crowns across all nine quests are a starting budget alongside existing payouts. A first camp upgrade costs four or five.

## Build order and release checks

| Order | Work | Ready when |
| --- | --- | --- |
| **1 · Show the reward and the hero** | Return the real story reward summary to [StoryPanel](../src/ui/StoryPanel.ts). Add the Captain to chapter 01 and stage the rope action. | Complete 01, inspect a real grant, skip and replay the opener, change main and reload. No duplicated payout or duplicate character. |
| **2 · Prove the first 12 minutes** | Add one board card, race, both rescue routes, dock scene, scarf, two crowns, East Bridge notice and the two different starts to A2. Use simple scenery until movement feels good. | A fresh save can finish either route, equip the prize immediately, leave and resume in the right role. If the boat gets stuck, return it to the last gate. |
| **3 · Finish the first two stories** | Build A2–3 and B1–3, the services, rewards, practice runs and character-specific dialogue. Add the 04, 08 and 12 scenes and first nine detour objects. | A and B work in either order with no recruit requirement. A replay cannot change the permanent service. Each return to camp shows the consequence. |
| **4 · Pay off the campaign** | Finish 16, C1–3, the last three objects, optional supper and richer camp callbacks. Review the remaining scenes for the Captain’s presence, starting with every line addressed to the player. | All 16 campaign histories lead to the correct work site and ending. Test C with neither side story, each alone and both. Old completed saves receive eligible milestones once. |

### Implementation notes

1. **Quest progress.** Add a small, versioned quest record to [Hearth](../src/core/Hearth.ts) for the pin, accepted steps, choices, best time, permanent unlocks and grant IDs. Keep the strict [StorySave](../src/core/StorySave.ts) chapter list intact. Use [StoryRun](../src/core/StoryRun.ts) live completed checkpoints for campaign milestones, including the final bell action. Store C progress by story run. Starting a new campaign resets its C story and campaign scenery while preserving A, B and earned collectibles. Explain this in the reset prompt.
2. **Rewards and recovery.** Save a camp quest’s step, crowns and unlock flags in one checked Hearth write. Read those flags for Tailor, Motor Pool and [home awards](../src/warcamp/housing/FurnitureCatalog.ts). Offer placement in free apartment 201. Never force placement in a full room. Reconcile completed chapters on load with stable IDs. Retain the existing locker receipt per field stage and retry pending grants with that same ID. Never pay from a movie callback. Keep practice isolated, including after a refresh. Test legacy saves, storage failure, stale tabs, interrupted claims and [backup import](../src/core/SaveData.ts).
3. **Field work.** Extend the existing [board](../src/warcamp/CampSections.ts), [resident conversations](../src/warcamp/Conversations.ts) and [scenario goals](../src/sim/Scenario.ts). Reuse Shattered Coast, Green Valley, existing vehicles and the Motor Pool’s gate-course pattern. Budget new work for a race ghost, dock and drift paths, passenger transfers, beacon alignment, the two camp services and compact aftermath sets. The current water-travel goal alone cannot validate a rescue.
4. **Cinema.** Reuse [Warcamp appearance](../src/warcamp/Walker.ts), [CampRig](../src/warcamp/CampActor.ts), [head framing](../src/render/HonorActors.ts) and [paw reach](../src/warcamp/TavernStage.ts). Add explicit speaker, listener, prop contact and reaction cues. Keep the lightweight stage for brief exchanges. Record comparison frames for all eight mains, including the tallest headgear, in landscape and portrait on WebGPU and WebGL 2. Check replay, skip, controls and disposal with [film tests](../tests/bellFilm.test.ts) and the [story walkthrough](../tools/story.mjs).

**First playtest decision.** Give five unfamiliar players a fresh save. Aim for four to start without directions, finish within 15 minutes, find and wear the scarf, explain why Iona wants a night crossing and predict their next job. Ask what they would choose to do next and watch whether they do it. If they remember the race but miss the story, hold on the two timetables longer. If they miss the reward, put the scarf on the character in the preview and move **Wear now** ahead of the totals. Fix the first outing before expanding the quest count.
