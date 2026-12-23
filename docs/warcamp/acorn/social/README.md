# The Copper Acorn in Warcamp

[Open the comparison gallery](index.html) · [Pre-merge source archive](../before.zip)

Walk in from the square. At the left bench, approach the near end for blackjack or the far end for poker. The right bench offers dice. Forte plays by the door on the right, Biscuit stands on the left, and Oak hosts at the back. Approach the fire for the house menu or go behind the card table to speak with Pip. Use the displayed interaction binding, controller Y or the touch prompt. Quick access still opens the house menu remotely.

## What changed

The old entrance offered a general tavern action through Guide.nearest. OffDuty used a private scene containing TavernRoom, a separate light rig and a camera. The newer building already occupied walkable space in Settlement. The unified path keeps the walking camera and district geometry until an activity opens. The activity camera renders that same world, with a horizontal offset for the docked menu. It blends between activity shots. The initial cut and return to walking are immediate. Escape backs out through the house menu. Close restores the walker. Step outside and ordering beer intentionally move the player to the porch.

## Source and asset inventory

All paths below are relative to src/warcamp unless otherwise indicated. The archive contains the complete pre-edit src, tests and tools trees plus the package manifest, lockfile and entry HTML. It contains both procedural implementations and imported Ironwild textures together. It does not contain the whole repository, public site content, dependencies or user saves.

| Library | Assets and responsibilities |
| --- | --- |
| Acorn, AcornRoof, Settlement | Single district building, porch, upper trusses, masonry, floor, gables, flared roof, battens, opening, counter, shelves, windows, fireplace, flue, pendants, signs, chimney smoke, paths, collider boxes and detail tiers |
| IronwildKit, IronwildArchitecture, Heroic | Palette, beams, braces, hewn cuts, casements, lamps, arches, baked finishes and material atlas. The textures are ironwild-v6.png, ironwild-trim-v7.png, ironwild-travel.webp and ironwild-artisan.webp. |
| IronwildArtisan, IronwildCloth, IronwildProps, IronwildSupply, IronwildReliefs | Stone, casks, plants, valance, lanterns, heraldry, shields, crates, sacks, chest, carved motifs and flags |
| IronwildTavern | Acorn and leaf, hoop, mugs, bottles, jugs, dish and food, basket, firewood, pot, candle, spoon, trestle and two attached benches. gameMat builds the brass-trimmed teal card layout or red dice layout, chips and pieces in local coordinates. socialFurniture defines version 1 identifiers. |
| TavernRoom | Original joinery, wall bays, sign, hearth flames, bar, round felt tables, seating, mugs and baked light pools remain available in fallback. Integrated mode builds just the animated upright with bench, keys, sheet music, floating note, candles, bunting and acorn medallion. The new runner stays underneath. |
| TavernStage, CampActor | Guest rigs, costumes, rosettes, tankard, hand targets, seated poses, clapping, serving, keyboard animation, combat poses, pie and contact pads. Only one cast is retained. The stage is hidden beyond 16 world units and ticks less often beyond 9. |
| SocialStations, Warcamp, OffDuty | Closest in-range activity, HUD and input dispatch, menu history, walking and activity controls, local piano audio and camera lifecycle. Reuse closestStation with venue-local points and route actions to the existing handlers. |
| TavernGames, TavernCards, OffDutyGames | Visit wallets, pass-and-play privacy, decks, ranking, AI, dice, blackjack, piano requests, rhythm cues and brawl state. The old game UI remains in OffDuty, tavernGames.css and offDuty.css. |

The original dedicated cast has ten named guests. Nell pours and shares gossip, Tess jokes and waves, Forte plays, Biscuit spars, Pip deals and offers house rules, Berry can deal poker, Mallow watches cards, and Larkspur and Fennel sit at dice. Oak was a seated support guest with a separate Winter steward company record. He now hosts alongside Nell and Tess, with a direct link to that record. He takes Pip’s seat during dice. Pip’s street model hides while his indoor model is active. Existing outdoor routines for Berry and Fennel are separate from their tavern roles. The player avatar takes a bench for table games and stands for the fight.

## Verification

The six focused Vitest files are warcampAcorn, warcampOffDuty, warcampTavernGames, warcampHearth, warcampSeams and warcampWorld. All 32 tests passed. They include collision sweeps, each approach, stage reuse and disposal, and the following rules.

| Activity | Automated coverage |
| --- | --- |
| Five-card draw | Nine rankings, discard limits, betting, resolution, wallet protection, local hidden hands and interrupted-hand refunds |
| Blackjack | Hidden dealer card, double-down timing and shared chip balance |
| Pig & Whistle | Bank, bust on one and win at 24 |
| Piano | All requests and response scoring. Existing completion calls recordStitchRequest. |
| Biscuit | Timed calls, first to five and rig poses |
| Bar | Existing drink, water, movement, expiry and reduced-motion behavior |

Chrome automation in tools/acorn-social.mjs uses Playwright Core and the existing debug build. Run with arguments gpu touch gl legacy check. Desktop runs walk the center aisle in both directions and use E. The harness then positions the walker at each station. It verifies menu state, starts each table game through Deal, checks bar dialogue, exits and checks position. Desktop uses Escape, while touch emulation taps prompts and deals and uses the camp close method for exit. The gallery includes live hands. These are browser checks, not physical phone or controller tests.

| Chrome run | Viewport | Quality | Mean FPS | Median frame ms | 95th percentile ms |
| --- | --- | --- | ---: | ---: | ---: |
| WebGPU | 1152 × 648 | Low | 69.1 | 14.0 | 22.8 |
| WebGL2 | 1152 × 648 | Medium | 49.8 | 19.6 | 27.3 |
| Touch emulation, WebGL2 | 844 × 390 | Low | 66.3 | 13.5 | 22.5 |

Each sample measures 60 browser frame intervals from the entrance at night with the cast and tables loaded. See each folder’s stats.json. Presets differ, so these samples cannot establish a backend speed advantage. They do not measure long-session heap stability or device thermals.

## Limits and recovery

The games remain local. Only poker has two-player pass-and-play. No server seat ownership, network rewards or reconnect protocol was added. Warcamp keeps its existing live update path. No live peer session, historical save migration, production deployment, physical device or long GPU memory soak was tested. Free chips are session state. Existing progression and save handlers remain in place. Quick roll, supper, crafting and emotes retain their menu links. The general-purpose assets available here follow the existing kits. Room-specific walls, counter and fireplace still live in Acorn. There is no standalone catalog of every possible furniture type.

For the original private stage, append &legacyTavern to play.html?camp and open the tavern through Quick access. This leaves the new physical furnishings in the district. For exact source recovery, extract before.zip into a separate folder. Compare and restore only the relevant files after protecting any later edits. Under src/warcamp these are Acorn.ts, IronwildTavern.ts, TavernRoom.ts, TavernStage.ts, OffDuty.ts, Residents.ts, Warcamp.ts and offDuty.css. Also compare src/ui/journal/CampGuides.ts and both modified tests, warcampAcorn.test.ts and warcampOffDuty.test.ts. SocialStations.ts and tools/acorn-social.mjs are new. They can be retired after reverting their callers. Avoid restoring the entire archive over unrelated ongoing work.

The ZIP passed a CRC check on 2,137 entries. SHA-256 is F5E95CE9040A92DF06B028382F423F40F45CBC37AAB52C8CB50B219BDFD48009.

## Repeatability

The initial desktop walk completed on both backends. Later WebGL2 retries exceeded the 15 and 40 second limits before reaching the back of the aisle. The diagnostic run registered forward input and captured the player inside the hall. The cause of the slowdown remains unresolved. The frame samples describe successful runs only. Physical testing and a longer performance trace are still needed. The separate service check passed for Pip, Oak, starting a bout and starting a piano request. See [browser results](browser-results.txt).

## WebGL2 follow-up

[Performance report and before-and-after measurements](../webgl/README.md). The follow-up completed 44 round trips including intermediate builds. Its paired comparisons use the same browser session and the same quality settings for each path.
