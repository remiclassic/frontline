# Implementing Ascendant in Frontline
[Integration plan](INTEGRATION_PLAN.md) · [Campaign](CAMPAIGN.md) · [Atlas](ATLAS.md)

**Engineering proposal · Start with a read-only feature.** Each existing mode continues to decide what the player has earned. A small layer reads those decisions and supplies the right words, props and next actions to the game. The first two milestones require no new permanent narrative data.

## 1. Organize the content

Introduce a proposed `src/core/ascendant/` directory. Keep it independent of the renderer and the DOM. Build just enough for one leaf in M1.

| Proposed module | Responsibility | First automated check |
|---|---|---|
| `catalog.ts` | Stable IDs and links for people, cultures, places, events, claims, relics, scenes and sources. Keep each book’s prose and images separately loadable. | Unique IDs, every reference resolves, no circular unlock requirements. |
| `evidence.ts` | Read validated snapshots from their owners. Report scope, run or owner, revision where available, and unavailable, missing, damaged or confirmed status. | Missing or damaged data can never manufacture an achievement or wipe another source. |
| `record.ts` | Pure rules compute what is known, what is disputed, which exhibit variant appears and what is safe to display. | Same inputs always produce the same result. Practice, menus and elapsed time grant nothing. |
| `routes.ts` | Choose valid next actions with a reason for each unavailable destination. Return typed requests for the UI to dispatch. | Every actionable item reaches a registered owner. An unknown field cannot default to Green Valley. |
| `continuation.ts` · M3 onward | Validate and commit only the new decisions and checkpoints described below. | Reject impossible transitions, stale writes and duplicate grants. |

**Example authoring record for M1**

| Field | Value |
|---|---|
| Identity and scope | `bell.fen.leaf` · current Ninth Bell run · person Fen · place Oakheart · exhibit Hall |
| Source and status | [Opening scene](../../src/core/BellScript.ts) and [chapter 01](../../src/core/StoryChapters.ts) establish the signed words. The [first puzzle](../../src/core/StoryPuzzles.ts) gives the leaf a forked edge and wheel brand. The camp display and Clover’s note are proposed additions. |
| Evidence | Confirmed `progress['01'].done` in this run. The introductory scene, field reward or a practice save cannot satisfy it. |
| Display | Show the sender and “Still here.” Leave the address blank. Add the location after the Ironwood testimony. Show the completed roll only after the manual bell. |
| Next action | If 02 is current, open Printer Street through Story Mode. Otherwise resume the current checkpoint. Offer earlier scenes as clearly labeled replays. |
| Variants | Text description, low-detail mesh, optional companion line and a first-person alternative for Clover. Remove the display on a fresh run. |

Keep **authorial status** (established, proposed, disputed or deliberately open) separate from **player knowledge** (unseen, reported, corroborated or contradicted). Store page or source file, speaker, scene, prerequisites, replacement text and an earliest safe reveal for each claim. A disputed claim can be seen. A confirmed secret may still be hidden. Keep production annotations outside player-facing bundles. Validate search, recap, achievements, spoken names, thumbnails and accessibility text against the same reveal rules.

## 2. Read the correct history

| Source of truth | What counts | Failure to prevent |
|---|---|---|
| [StorySave](../../src/core/StorySave.ts) and [StoryRun](../../src/core/StoryRun.ts) | Validate `frontline.story.v1`. Respect 01–16 and D01–D12. At 04 read `repair` mast/span, 08 `train` millwrights/printers, 12 `seal` public/council, 16 `basin` orchard/rail. | `story.data` may be practice. Even `story.live` can be session-only after a failed write. Check durable data. Choosing the basin precedes `ring()` and `progress['16'].done`. Never infer completion from the ending film. |
| [Hearth](../../src/core/Hearth.ts) and [Quay](../../src/core/Quay.ts) | Read completed `quay.stage` and its route, then completed `quay.bank.stage` and first worker. Use `complete` for each. | A posted notice can precede the final signature. A signed ferry job does not supply a Blackwake verdict. |
| [BlackwakeSave](../../src/core/BlackwakeSave.ts) | Original `record.ending` binds at `dawn`. Book II finishes at `complete`. Preserve its original route, first worker if present, and `checkpoint.secret`. | `current` may be a paid return. Later ferry activity, a replay or a return expedition cannot replace the original crew or order. |
| [FrostfallSave](../../src/core/FrostfallSave.ts), [FrostStories](../../src/core/FrostStories.ts) and [FrostLife](../../src/core/FrostLife.ts) | Read the locker owner and validated `profile.frostfall`. Require `roll-air` or `roll-home`, `paper-settle` or `paper-print`, and `city.cases === cases.length` for the proposed hearing. Use `line-trap` or `line-quiet`, rail, yard and rescues for variation. | Field notes can outlive failure. Only credited rescues count. A changing report, an active order or simply entering the city cannot finish III. Resume outstanding city business before the hearing. |
| [Hollow Night](../../src/core/HollowNight.ts), [hunts](../../src/core/Hunts.ts) and [trails](../../src/core/TideAtlas.ts) | Read escapes, actual study or victory records and `trailStep` receipts independently. Respect [FrontierSession](../../src/FrontierSession.ts) exclusions for commissions, story, tests and spectators. | Powers can survive a loss. Alternate maps share the original trail’s three steps. A visit cannot count as an escape or a discovery. |
| [Realm](../../src/core/Realm.ts) and [campaigns](../../src/core/Campaigns.ts) | Show a named slot, turn and faction when displaying a strategic overlay. Read operations as separate, resettable achievements. | Losing a keep, deleting a slot or completing two opposing campaigns must leave the Captain’s civilian outcomes intact. |
| [Faction definitions](../../src/sim/Factions.ts) and [culture presentation](../../src/render/creatures/Culture.ts) | Use display aliases from the existing mapping. Retain internal keys for scenarios, saves and faction selection. | Never join two characters, factions, territories or places by matching a displayed name. |

Refresh on opening a screen, returning to camp, committing a checkpoint, completing an import or observing a change in another tab. Read once per change. Avoid scanning storage each frame. During session-only play, keep existing warnings visible and offer the current mode’s normal resume. Hold cross-book commitments until a confirmed save is available.

## 3. Connect screens and scenes

1. In [Game](../../src/Game.ts) keep default Warcamp entry and the featured battle. Add the secondary action in [MarchBrief](../../src/warcamp/MarchBrief.ts) and the [WarTable](../../src/warcamp/WarTable.ts) header. Preserve the seven navigation links, first eight activity cards, three starting roles and keyboard focus tested in [warcampTable](../../tests/warcampTable.test.ts).
2. Follow [UI](../../src/ui/UI.ts) for a cancellable, lazy-loaded Saga view. Save the opening control, selection and zoom in memory. Ignore a delayed import after closing. Back returns one level and restores focus. Keep the standard menu usable if a chunk fails. In classic mode, explain camp-only routes and preserve the actions that work without camp.
3. Dispatch Story via [StoryPanel](../../src/ui/StoryPanel.ts). Respect its introduction, selected chapter, detour, puzzle, pending choice and end sequence. Add a return action at the next safe prompt. Respect both phases of 08 and D02 and the valid setbacks at 03 and 10. Launching another view must never settle a battle.
4. Dispatch `quay-first`, `bank`, `blackwake` and `wake-atlas` through [Warcamp](../../src/warcamp/Warcamp.ts). The existing [Blackwake Atlas](../../src/ui/BlackwakeAtlas.ts) already uses “World atlas”. Subtitle that route “Frontier trails” and keep its behavior. Keep the `realm` modal for strategic turns, [CampMap](../../src/warcamp/CampMap.ts) for walking, [Chronicle](../../src/ui/Chronicle.ts) for collected pages and [F1](../../src/ui/journal/Journal.ts) for help.
5. Validate each destination against its own activity and supported field, then use its setup or session. Do this before `Game.mapSteps` can substitute a fallback. Preserve difficulty, selected Captain, loadout, pending claims and configured custom battle. Only one session owns input at once.
6. In `Warcamp.refresh()`, give [Homecoming](../../src/warcamp/Homecoming.ts) a small display key including the active story identity and relevant outcomes. Rebuild only changed props. Release owned resources. Add a matching [archive](../../src/warcamp/Household.ts) entry, [place](../../src/warcamp/Places.ts) marker and [conversation](../../src/warcamp/Conversations.ts). Keep [QuayPost](../../src/warcamp/QuayPost.ts) and [BlackwakePost](../../src/warcamp/BlackwakePost.ts) responsible for their own consequences.
7. Reuse [BellFilm](../../src/ui/BellFilm.ts), [BellStage](../../src/render/BellStage.ts) and the [coastal film player](../../src/ui/QuayFilm.ts). Check all eight principal characters as Captain. Resolve duplicate roles in script and blocking. Keep Nell off camera until her reveal. Offer captions, visual bell cues, still images, speech controls, skip and reduced motion. Never attach a grant to the last frame.

## 4. Add new saves only as new choices appear

**M3.** Propose `frontline.ascendant.v1` with version, revision, optional ferry schedule, optional hearing and an optional linked continuation. Each record has bounded fields, explicit states, known IDs and validated prerequisites. Bind the ferry schedule to its actual completed ferry history. Bind the hearing to the locker owner and case outcomes. Preserve any missing original ferry context when Blackwake came first.

**M4.** When I, II and the new III conclusion are complete, present a recap and an explicit “Continue to the Cities Beneath”. Capture the minimum necessary history at that point. Include the Story run and four decisions, original Blackwake order and evidence, Frostfall owner and relevant case outcomes. Keep future chapters, their active checkpoint, alliances, appeal and final decision here. Preserve references to sources and avoid copying inventories or entire save objects.

**Starting over.** Keep the current New Story behavior, including banking earned stitch milestones. A new Bell run starts with an empty display. An existing later saga retains its original history under “Continue earlier saga”. Show that history when entering that continuation. Never silently substitute decisions from the new run. Start with one linked continuation. Offer export and a clear replacement choice before linking a different history. Playing I again alone never replaces it.

**Import and recovery.** Add a label and strict schema validation to [SaveData](../../src/core/SaveData.ts). Its prefix already covers export and clear. Import merges keys. An older backup can omit the new record while replacing its sources. Preview conflicts, preserve the old continuation separately from the active run and suspend mismatched dependent rewards. Never attach a different owner’s inventory. Test the 60-character key limit and current 6 × 1024 × 1024 text-length cap. Preserve rollback behavior. Keep malformed data available for recovery.

**Writes and rewards.** Re-read expected raw values and revisions before writing. Use a shared lock where available and verify the result. A browser store cannot make multiple keys atomic. On conflict, show what changed and reload the confirmed checkpoint before retrying. If locker recovery or storage warnings are active, stop new grants.

1. Commit the actual event and a pending grant with a stable ID in one validated record.
2. Under the locker lock, check owner and receipt, then commit receipt and item together using [Store](../../src/loot/Store.ts). Follow the reconciliation pattern in [BlackwakeLoot](../../src/loot/BlackwakeLoot.ts).
3. Acknowledge only after a confirmed commit. On restart, retry missing grants and acknowledge existing receipts without paying twice. Opening a menu, viewing a film or replaying a mission never pays the original grant again.

Existing chapter field awards use `story-<chapter>-<index>`. Leave them alone. No new grant is needed for the leaf, a recap or previously earned information.

## 5. Verification and release

**Measured baseline, 15 December 2026.** All 364 tests in the following 17 files passed on the existing working tree. This covers selected current behavior only. The proposed work and device tests remain to be implemented.

```powershell
node ./node_modules/vitest/vitest.mjs run --maxWorkers=3 tests/StoryChapters.test.ts tests/storyRun.test.ts tests/storyPuzzles.test.ts tests/bellFilm.test.ts tests/blackwakeProgress.test.ts tests/quayProgress.test.ts tests/bankProgress.test.ts tests/frostfallLife.test.ts tests/frostfallRescue.test.ts tests/hollowNight.test.ts tests/tideAtlas.test.ts tests/realm.test.ts tests/kingdom.test.ts tests/saves.test.ts tests/maps.test.ts tests/warcampTable.test.ts tests/journal.test.ts
```

| Test group | Required evidence before enabling the feature |
|---|---|
| Fresh and veteran | No save, every chapter boundary, partial detour, assisted puzzle, failed deployment, live versus practice, pre-ring, completed, story reset, coast-first and city-first. Confirm exact next action and forbidden spoilers. |
| Consequences | Run all 16 Book I histories against both signed orders. Check all four required Frostfall case combinations. Exercise every ending from a representative state and prove Reform remains reachable across the 32 earlier histories. |
| Durability | Reload at each transition and each grant step. Test malformed JSON, well-formed impossible states, missing keys, older backup over a newer save, two tabs, quota, offline storage failure, owner change, interrupted rollback and full clear. Verify unaffected keys. |
| Geography | All 32 view pairs, 33 registered fields, three hunt grounds and the named special sessions. Preserve the nine strategy indexes and twelve links. A rumor, unknown ID or incompatible mode must never launch a substitute battle. |
| Inputs and routes | Test direct entry via `play.html` with `?camp`, `?story`, `?quay`, `?bank`, `?blackwake`, `?frostfall`, `?zombies`, `?field=valley`, `?colossus` and `?classic`. Check back, focus, reload, skip, no sound, reduced motion, touch, keyboard, mouse and controller. |
| Performance | Compare startup, first usable action, frame-time p95 and p99, calls, textures, memory and return time against the same scenes, device, quality and renderer. Loop five returns, then soak on a physical phone. Reject growing resource counts and unexpected loading of unopened regions. |

Run `npm run check` for type checking, all tests and the production build. Add a dedicated M1 browser journey. Extend [story](../../tools/story.mjs), [march](../../tools/march.mjs), [quay](../../tools/quay.mjs), [bank](../../tools/bank.mjs), [Blackwake](../../tools/blackwake.mjs), [Frostfall](../../tools/frostfall.mjs), [Hollow Night](../../tools/zombies.mjs) and [housing](../../tools/housing.mjs) checks as each surface changes. Include one unaccelerated playthrough because the story tool can supply field verdicts.

Use the [existing review procedure](../realm-review/gameplay.md) and [profiler](../../tools/realm-profile.mjs) on WebGPU and WebGL separately. Record device and actual backend. Set budgets from repeated M0 samples. Start with a lightweight relief map and list fallback, shared geometry and a limited set of visible labels. Render one playable destination at a time.

**Release and rollback.** Keep the entry point, display, atlas and each new book independently switchable. Test first with synthetic histories. On a save mismatch, repeated grant, leaked secret or lost resume path, disable the affected entry and stop new writes. Keep readers, exports and original game routes available. Reproduce from the smallest failing fixture, add the regression test and verify restoration before enabling it again.
