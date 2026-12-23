# PC screen inventory

Source discovery only. A source match is not visual evidence. The validation report identifies actual captures. Generated action names and world-only prompts also require tracing their owners.

| Family | Entry | Owners | Goal and primary action | Secondary actions | Design concern |
|---|---|---|---|---|---|
| Identity | Launch or Captain menu | CaptainSelect, CaptainCreator, CloudPanel | Select a Captain or restore a slot | Edit appearance, account or recovery | Protect local progress and distinguish conflicts |
| Warcamp | Explore or Q | Guide, Warcamp, MobileCamp | Visit a station or open Play | Track, inspect or return | Remove redundant service bars and retain shortcuts |
| Deployment | War Table or P | WarTable, UI, CommandUI | Choose a mode, class and spawn | Change team, inspect map or spectate | Separate mode selection from launch |
| Equipment | L or Armory | Locker, LockerGear, LockerFleet, MechFitting | Inspect, compare and equip | Filter, save, inspect or salvage | Separate selected from equipped items |
| Combat | Deploy into a match | UI, SquadHUD, Access, Reticle, AbilityHUD | Read threats and interact | Map, orders, recovery and pause | Move peripheral data off the aiming area |
| World | Shift + M or the Play menu | Atlas, RealmUI, StoryPanel, Journal | Select a destination or mission | Zoom, inspect, track and return | Preserve geographic anchors and prioritize selected labels |
| Multiplayer | Live or J | LiveCamp, Correspondence, ServerBrowser, PeerPanel | Connect or join a party | Filter servers, communicate or leave | Preserve connection and explain ownership |
| Services | Q or a station | WorkshopUI, Residence, Shop, GuildPanel | Craft, improve or manage | Inspect costs and cancel | Keep costs and irreversible actions distinct |
| System | Escape or Settings | UI, Access, Bindings, Settings | Configure or resume | Restore preferences and review help | Retain an escape route and visible focus |

## Static routes

| Action | Declared in |
|---|---|
| act / abilities | src/ui/AbilityPicker.ts, src/ui/UI.ts |
| act / about | src/ui/UI.ts |
| act / again | src/Game.ts, src/ui/FrontierPanel.ts, src/ui/HuntsUI.ts, src/ui/ZombieHUD.ts |
| act / arsenal | src/ui/HuntsUI.ts, src/ui/UI.ts |
| act / back | src/warcamp/CaptainCreator.ts |
| act / battle | src/ui/Playlists.ts, src/ui/UI.ts |
| act / bbg | src/ui/UI.ts |
| act / bcopy | src/ui/UI.ts |
| act / bench | src/ui/UI.ts |
| act / benchcopy | src/ui/UI.ts |
| act / benchsuite | src/ui/UI.ts |
| act / bfac | src/ui/UI.ts |
| act / bind | src/ui/UI.ts |
| act / blayer | src/ui/UI.ts |
| act / bpreset | src/ui/UI.ts |
| act / breset | src/ui/UI.ts |
| act / brief-x | src/ui/UI.ts |
| act / browse | src/ui/UI.ts |
| act / bset | src/ui/BattlefieldPicker.ts, src/ui/UI.ts |
| act / bstart | src/ui/UI.ts |
| act / cinema | src/ui/UI.ts |
| act / class | src/ui/UI.ts |
| act / close | src/ui/FrontierLodge.ts, src/ui/FrontierPanel.ts, src/ui/IronBrief.ts, src/ui/MechBattles.ts, src/ui/MechFitting.ts, src/ui/NightBrief.ts, src/ui/PanelHeading.ts, src/ui/StoryPanel.ts, src/ui/TrainingMap.ts, src/ui/UI.ts, src/ui/WorkshopUI.ts |
| act / cls | src/ui/UI.ts |
| act / custom | src/ui/UI.ts |
| act / dep-menu | src/ui/UI.ts |
| act / details | src/warcamp/CaptainCreator.ts |
| act / drill | src/ui/journal/Journal.ts |
| act / dyntarget | src/ui/UI.ts |
| act / editor | src/ui/UI.ts |
| act / field-pose | src/ui/FieldEmotes.ts |
| act / field-shop | src/ui/UI.ts |
| act / freeTrain | src/ui/TrainingMap.ts |
| act / frontier-open | src/ui/FrontierLodge.ts, src/ui/FrontierPanel.ts, src/ui/UI.ts |
| act / frontier-start | src/ui/FrontierPanel.ts |
| act / frontier-threat | src/ui/FrontierPanel.ts |
| act / frost-abandon | src/ui/FrostfallPanel.ts |
| act / frost-chart | src/ui/UI.ts |
| act / frost-discard | src/ui/FrostfallPanel.ts |
| act / frost-do | src/ui/FrostCityBook.ts |
| act / frost-goal | src/ui/FrostfallPanel.ts |
| act / frost-mission | src/ui/FrostRescueBook.ts |
| act / frost-open | src/ui/FrostfallPanel.ts, src/ui/UI.ts |
| act / frost-page | src/ui/FrostCityBook.ts |
| act / frost-passenger | src/ui/FrostRescueBook.ts |
| act / frost-pin | src/ui/FrostfallPanel.ts |
| act / frost-post | src/ui/FrostPeople.ts |
| act / frost-recover | src/ui/FrostfallPanel.ts |
| act / frost-retry | src/ui/FrostfallPanel.ts |
| act / frost-role | src/ui/FrostfallPanel.ts |
| act / frost-track | src/ui/FrostCityBook.ts, src/ui/FrostPeople.ts, src/ui/FrostRescueBook.ts, src/ui/FrostStoryBook.ts |
| act / fullscreen | src/ui/Touch.ts, src/ui/UI.ts |
| act / group | src/warcamp/CaptainCreator.ts |
| act / highlights | src/ui/UI.ts |
| act / hunt-brew | src/ui/HuntsUI.ts |
| act / hunt-home | src/ui/HuntsUI.ts |
| act / hunt-lodge | src/ui/HuntsUI.ts |
| act / hunt-make | src/ui/HuntsUI.ts |
| act / hunt-open | src/ui/UI.ts |
| act / hunt-pick | src/ui/HuntsUI.ts, src/ui/UI.ts |
| act / hunt-start | src/ui/HuntsUI.ts |
| act / hunt-tab | src/ui/HuntsUI.ts |
| act / iron-custom | src/ui/IronBrief.ts |
| act / iron-mode | src/ui/IronBrief.ts |
| act / iron-open | src/ui/UI.ts |
| act / iron-play | src/ui/IronBrief.ts |
| act / iron-size | src/ui/IronBrief.ts |
| act / journal | src/ui/UI.ts |
| act / keys | src/ui/UI.ts |
| act / keysReset | src/ui/UI.ts |
| act / kit-choice | src/ui/UI.ts |
| act / kits | src/ui/ArsenalPicker.ts, src/ui/UI.ts |
| act / left | src/warcamp/CaptainCreator.ts |
| act / lists | src/ui/PanelHeading.ts |
| act / locker | src/ui/FrostfallPanel.ts, src/ui/UI.ts |
| act / lodge-open | src/ui/FrontierPanel.ts |
| act / look | src/ui/UI.ts |
| act / map-expedition | src/ui/BattlefieldPicker.ts |
| act / map-filter | src/ui/BattlefieldPicker.ts |
| act / map-scroll | src/ui/BattlefieldPicker.ts |
| act / map-setup | src/ui/BattlefieldPicker.ts |
| act / mech-battles | src/ui/MechFitting.ts, src/ui/UI.ts |
| act / mech-fit | src/ui/UI.ts |
| act / menu | src/ui/FrontierPanel.ts, src/ui/HuntsUI.ts, src/ui/UI.ts, src/ui/ZombieHUD.ts |
| act / next | src/warcamp/CaptainCreator.ts |
| act / nextRound | src/ui/UI.ts |
| act / night-crown | src/ui/NightBrief.ts |
| act / night-level | src/ui/NightBrief.ts |
| act / night-open | src/ui/NightRewards.ts, src/ui/UI.ts |
| act / night-play | src/ui/NightBrief.ts |
| act / ops | src/ui/UI.ts |
| act / pack-back | src/ui/FieldEmotes.ts, src/ui/PanelHeading.ts |
| act / packages | src/ui/Browser.ts, src/ui/OpsUI.ts |
| act / packed | src/ui/FieldEmotes.ts, src/ui/UI.ts |
| act / pal | src/ui/UI.ts |
| act / perspective | src/ui/UI.ts |
| act / photo | src/ui/UI.ts |
| act / play | src/dev/SelfTest.ts, src/ui/UI.ts |
| act / quit | src/ui/FrostfallPanel.ts, src/ui/UI.ts |
| act / rack | src/ui/ArsenalPicker.ts, src/ui/UI.ts |
| act / rack-back | src/ui/UI.ts |
| act / realm | src/ui/OpsUI.ts |
| act / realm-book | src/ui/Chronicle.ts |
| act / realm-relief-return | src/ui/FrontierPanel.ts |
| act / realm-slot | src/ui/RealmUI.ts |
| act / realm-work | src/ui/RealmUI.ts |
| act / redo | src/warcamp/CaptainCreator.ts |
| act / rehint | src/ui/UI.ts |
| act / reset | src/ui/UI.ts, src/warcamp/CaptainCreator.ts |
| act / resetCareer | src/ui/UI.ts |
| act / resume | src/ui/UI.ts |
| act / right | src/warcamp/CaptainCreator.ts |
| act / roll | src/warcamp/CaptainCreator.ts |
| act / rotate | src/ui/Playlists.ts |
| act / saveClear | src/ui/UI.ts |
| act / saveExport | src/ui/UI.ts |
| act / saveImport | src/ui/UI.ts |
| act / scen | src/ui/UI.ts |
| act / settings | src/ui/UI.ts |
| act / skip | src/warcamp/CaptainCreator.ts |
| act / spawn | src/ui/UI.ts |
| act / spec-back | src/ui/UI.ts |
| act / spec-next | src/ui/UI.ts |
| act / spec-prev | src/ui/UI.ts |
| act / spectate | src/ui/UI.ts |
| act / stats | src/ui/UI.ts |
| act / story | src/ui/UI.ts |
| act / suitecopy | src/ui/UI.ts |
| act / team | src/ui/UI.ts |
| act / tog | src/ui/UI.ts |
| act / trail | src/ui/UI.ts |
| act / training | src/ui/UI.ts |
| act / training-case | src/ui/TrainingMap.ts |
| act / training-return | src/ui/UI.ts |
| act / undo | src/warcamp/CaptainCreator.ts |
| act / work-open | src/ui/FrontierLodge.ts, src/ui/HuntsUI.ts, src/ui/UI.ts |
| act / world-map | src/Game.ts, src/ui/UI.ts |
| act / zoom | src/warcamp/CaptainCreator.ts |
| atlas / index | src/ui/ascendant/Atlas.ts |
| atlas / list | src/ui/ascendant/Atlas.ts |
| atlas / next | src/ui/ascendant/Atlas.ts |
| atlas / north | src/ui/ascendant/Atlas.ts |
| atlas / prev | src/ui/ascendant/Atlas.ts |
| atlas / reset | src/ui/ascendant/Atlas.ts |
| atlas / valen | src/ui/ascendant/Atlas.ts |
| atlas / world | src/ui/ascendant/Atlas.ts |
| camp / all-modes | src/warcamp/MarchBrief.ts |
| camp / arena | src/warcamp/WarTable.ts |
| camp / artisan:building | src/warcamp/BenchBook.ts |
| camp / artisan:cancel | src/warcamp/BenchBook.ts, src/warcamp/Crafting.ts |
| camp / artisan:clear | src/warcamp/Crafting.ts |
| camp / artisan:confirm | src/warcamp/Crafting.ts |
| camp / artisan:copy | src/warcamp/Crafting.ts |
| camp / artisan:dress | src/warcamp/BenchBook.ts, src/warcamp/Crafting.ts |
| camp / artisan:filter:All | src/warcamp/BenchBook.ts |
| camp / artisan:hit | src/warcamp/BenchBook.ts |
| camp / artisan:keep | src/warcamp/Crafting.ts |
| camp / artisan:preview | src/warcamp/BenchBook.ts |
| camp / artisan:spin | src/warcamp/Crafting.ts |
| camp / artisan:start | src/warcamp/BenchBook.ts |
| camp / artisan:steady | src/warcamp/BenchBook.ts |
| camp / artisan:turn:-1 | src/warcamp/Crafting.ts |
| camp / artisan:turn:1 | src/warcamp/Crafting.ts |
| camp / back | src/warcamp/BuildingPreview.ts, src/warcamp/Guide.ts, src/warcamp/MobileCamp.ts |
| camp / barracks | src/warcamp/Guide.ts, src/warcamp/WarTable.ts |
| camp / binoculars | src/warcamp/Guide.ts |
| camp / blackwake | src/warcamp/marchBrief.css, src/warcamp/MarchBrief.ts, src/warcamp/WarTable.ts |
| camp / celebrate | src/warcamp/EmoteWheel.ts |
| camp / close | src/warcamp/MarchBrief.ts |
| camp / command | src/warcamp/Guide.ts, src/warcamp/Warcamp.ts |
| camp / decor:camera | src/warcamp/housing/housing.css |
| camp / decor:confirm | src/warcamp/housing/Decorator.ts |
| camp / decor:rotate | src/warcamp/housing/Decorator.ts |
| camp / emote-page | src/warcamp/EmoteWheel.ts |
| camp / emotes | src/warcamp/EmoteWheel.ts |
| camp / explore | src/warcamp/Warcamp.ts |
| camp / fit:choose | src/warcamp/Fitting.ts |
| camp / fit:kits | src/ui/ArsenalPicker.ts |
| camp / fit:replay | src/warcamp/celebrations.css |
| camp / fit:right | src/warcamp/fitting.css |
| camp / fit:surface-next | src/warcamp/Fitting.ts |
| camp / fit:surface-prev | src/warcamp/Fitting.ts |
| camp / fit:thread-dye-enter | src/warcamp/dyeStudio.css |
| camp / hearth | src/warcamp/Guide.ts |
| camp / homes | src/warcamp/WarTable.ts |
| camp / hunts:contracts | src/warcamp/Guide.ts |
| camp / hunts:forge | src/warcamp/BenchBook.ts |
| camp / interact | src/warcamp/Guide.ts |
| camp / life:back | src/warcamp/housing/HomePairs.ts |
| camp / life:shuffle | src/warcamp/housing/HomePairs.ts |
| camp / live | src/warcamp/WarTable.ts |
| camp / locker:inventory | src/warcamp/MarchBrief.ts, src/warcamp/warTable.css, src/warcamp/WarTable.ts |
| camp / map | src/warcamp/Guide.ts |
| camp / march-menu | src/warcamp/WarTable.ts |
| camp / march-play | src/warcamp/MarchBrief.ts |
| camp / march-role:medic | src/warcamp/marchBrief.css |
| camp / march-role:rifleman | src/warcamp/marchBrief.css |
| camp / mechs | src/warcamp/WarTable.ts |
| camp / modal:frontier | src/warcamp/Guide.ts |
| camp / modal:frostfall | src/warcamp/WarTable.ts |
| camp / modal:journal | src/ui/journal/journal.css, src/warcamp/Guide.ts, src/warcamp/housing/housing.css, src/warcamp/warTable.css, src/warcamp/WarTable.ts |
| camp / modal:settings | src/warcamp/Guide.ts, src/warcamp/MarchBrief.ts, src/warcamp/MobileCamp.ts |
| camp / modal:story | src/warcamp/WarTable.ts |
| camp / modal:zombies | src/warcamp/WarTable.ts |
| camp / mouse-mode | src/warcamp/Guide.ts |
| camp / pin:workshop | src/warcamp/campMap.css, src/warcamp/warcamp.css |
| camp / play | src/warcamp/WarTable.ts |
| camp / pub:home | src/warcamp/TavernGames.ts |
| camp / pub:repeat | src/warcamp/OffDuty.ts |
| camp / quick | src/warcamp/Guide.ts, src/warcamp/WarTable.ts |
| camp / shop | src/warcamp/WarTable.ts |
| camp / social | src/warcamp/Guide.ts |
| camp / tailor | src/warcamp/StitchRoom.ts |
| camp / water | src/warcamp/Guide.ts |
| camp / works:craft | src/ui/abilityPicker.css, src/ui/arsenal.css, src/warcamp/BenchBook.ts, src/warcamp/Guide.ts |
| camp / works:gather | src/warcamp/BenchBook.ts, src/warcamp/DyeStudio.ts, src/warcamp/LacquerStudio.ts |
| camp / works:pack | src/warcamp/BenchBook.ts |
| camp / works:skills | src/warcamp/BenchBook.ts |
| camp / world-map | src/warcamp/Guide.ts, src/warcamp/MarchBrief.ts, src/warcamp/MobileCamp.ts, src/warcamp/WarTable.ts |
| camp / zoom | src/warcamp/Guide.ts |
| cmd / assume | src/ui/CommandUI.ts |
| cmd / auto | src/ui/CommandUI.ts |
| cmd / cancel | src/ui/CommandUI.ts |
| cmd / enter | src/ui/CommandUI.ts, src/ui/UI.ts |
| cmd / filter | src/ui/CommandUI.ts |
| cmd / handback | src/ui/CommandUI.ts |
| cmd / leave | src/ui/CommandUI.ts |
| cmd / legend | src/ui/CommandUI.ts |
| cmd / menu | src/ui/CommandUI.ts |
| cmd / muster | src/dev/SelfTest.ts |
| cmd / next | src/ui/CommandUI.ts |
| cmd / note-ok | src/ui/CommandUI.ts |
| cmd / omit | src/ui/CommandUI.ts, src/ui/fieldCommand.css |
| cmd / queue | src/ui/CommandUI.ts |
| cmd / ride | src/ui/CommandUI.ts |
| cmd / sel-squad | src/ui/CommandUI.ts |
| cmd / sel-veh | src/ui/CommandUI.ts |
| cmd / show | src/ui/CommandUI.ts |
| cmd / spec-assume | src/ui/CommandUI.ts, src/ui/UI.ts |
| cmd / speed | src/ui/CommandUI.ts |
| cmd / sq-ft | src/ui/CommandUI.ts |
| cmd / sq-kind | src/ui/CommandUI.ts |
| cmd / sq-lead | src/ui/CommandUI.ts |
| cmd / sq-new | src/ui/CommandUI.ts |
| cmd / sq-pick | src/ui/CommandUI.ts |
| cmd / squads | src/ui/CommandUI.ts, src/ui/UI.ts |
| cmd / tactical | src/ui/CommandUI.ts, src/ui/UI.ts |
| cmd / watch | src/ui/WatchView.ts |
| cmd / zoom | src/ui/CommandUI.ts |
| fj / back | src/ui/journal/Journal.ts |
| fj / clear | src/ui/journal/Journal.ts |
| fj / clip | src/ui/journal/Journal.ts |
| fj / reset | src/ui/journal/Journal.ts |
| fj / save | src/ui/journal/Journal.ts |
| go / account | src/warcamp/LiveCamp.ts |
| go / back | src/ui/MatchShop.ts |
| go / bellwatch | src/warcamp/LiveCamp.ts |
| go / campaign | src/warcamp/LiveCamp.ts |
| go / cancel | src/warcamp/LiveCamp.ts |
| go / close | src/warcamp/LiveCamp.ts |
| go / connect | src/warcamp/LiveCamp.ts |
| go / continue | src/warcamp/LiveCamp.ts |
| go / create | src/warcamp/LiveCamp.ts |
| go / duel | src/warcamp/LiveCamp.ts |
| go / flex | src/warcamp/LiveCamp.ts |
| go / front | src/warcamp/LiveCamp.ts |
| go / hub | src/warcamp/LiveCamp.ts |
| go / join | src/warcamp/LiveCamp.ts |
| go / large | src/warcamp/LiveCamp.ts |
| go / leave | src/warcamp/LiveCamp.ts |
| go / match | src/warcamp/LiveCamp.ts |
| go / official-only | src/warcamp/LiveCamp.ts |
| go / prep-armory | src/warcamp/LiveCamp.ts |
| go / prep-inventory | src/warcamp/LiveCamp.ts |
| go / prep-tailor | src/warcamp/LiveCamp.ts |
| go / prep-training | src/warcamp/LiveCamp.ts |
| go / quick | src/warcamp/LiveCamp.ts |
| go / rally | src/warcamp/LiveCamp.ts |
| go / resume | src/warcamp/LiveCamp.ts |
| go / retry | src/warcamp/LiveCamp.ts |
| go / return-social | src/warcamp/LiveCamp.ts |
| go / rift | src/warcamp/LiveCamp.ts |
| go / squad | src/warcamp/LiveCamp.ts |
| go / versus | src/warcamp/LiveCamp.ts |
| go / vigil | src/warcamp/LiveCamp.ts |
| go / wild | src/warcamp/LiveCamp.ts |

## Candidate surfaces

Scanned 5535 runtime source files. Canvas and input matches include simulation dependencies.

| Source | Signals |
|---|---|
| [magic-gallery.html](magic-gallery.html) | markup |
| [motion.html](motion.html) | markup |
| [play.html](play.html) | markup |
| [review.html](review.html) | markup |
| [server/community/browser.local.mjs](server/community/browser.local.mjs) | keys |
| [server/community/selfService.local.mjs](server/community/selfService.local.mjs) | keys |
| [server/gamelift/node_modules/@aws-sdk/client-dynamodb/dist-types/runtimeConfig.browser.d.ts](server/gamelift/node_modules/@aws-sdk/client-dynamodb/dist-types/runtimeConfig.browser.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/client-dynamodb/dist-types/runtimeConfig.d.ts](server/gamelift/node_modules/@aws-sdk/client-dynamodb/dist-types/runtimeConfig.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/client-dynamodb/dist-types/runtimeConfig.native.d.ts](server/gamelift/node_modules/@aws-sdk/client-dynamodb/dist-types/runtimeConfig.native.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/client-dynamodb/dist-types/ts3.4/runtimeConfig.browser.d.ts](server/gamelift/node_modules/@aws-sdk/client-dynamodb/dist-types/ts3.4/runtimeConfig.browser.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/client-dynamodb/dist-types/ts3.4/runtimeConfig.d.ts](server/gamelift/node_modules/@aws-sdk/client-dynamodb/dist-types/ts3.4/runtimeConfig.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/client-dynamodb/dist-types/ts3.4/runtimeConfig.native.d.ts](server/gamelift/node_modules/@aws-sdk/client-dynamodb/dist-types/ts3.4/runtimeConfig.native.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/client-gamelift/dist-types/runtimeConfig.browser.d.ts](server/gamelift/node_modules/@aws-sdk/client-gamelift/dist-types/runtimeConfig.browser.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/client-gamelift/dist-types/runtimeConfig.d.ts](server/gamelift/node_modules/@aws-sdk/client-gamelift/dist-types/runtimeConfig.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/client-gamelift/dist-types/runtimeConfig.native.d.ts](server/gamelift/node_modules/@aws-sdk/client-gamelift/dist-types/runtimeConfig.native.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/client-gamelift/dist-types/ts3.4/runtimeConfig.browser.d.ts](server/gamelift/node_modules/@aws-sdk/client-gamelift/dist-types/ts3.4/runtimeConfig.browser.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/client-gamelift/dist-types/ts3.4/runtimeConfig.d.ts](server/gamelift/node_modules/@aws-sdk/client-gamelift/dist-types/ts3.4/runtimeConfig.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/client-gamelift/dist-types/ts3.4/runtimeConfig.native.d.ts](server/gamelift/node_modules/@aws-sdk/client-gamelift/dist-types/ts3.4/runtimeConfig.native.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/client-ssm/dist-types/runtimeConfig.browser.d.ts](server/gamelift/node_modules/@aws-sdk/client-ssm/dist-types/runtimeConfig.browser.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/client-ssm/dist-types/runtimeConfig.d.ts](server/gamelift/node_modules/@aws-sdk/client-ssm/dist-types/runtimeConfig.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/client-ssm/dist-types/runtimeConfig.native.d.ts](server/gamelift/node_modules/@aws-sdk/client-ssm/dist-types/runtimeConfig.native.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/client-ssm/dist-types/ts3.4/runtimeConfig.browser.d.ts](server/gamelift/node_modules/@aws-sdk/client-ssm/dist-types/ts3.4/runtimeConfig.browser.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/client-ssm/dist-types/ts3.4/runtimeConfig.d.ts](server/gamelift/node_modules/@aws-sdk/client-ssm/dist-types/ts3.4/runtimeConfig.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/client-ssm/dist-types/ts3.4/runtimeConfig.native.d.ts](server/gamelift/node_modules/@aws-sdk/client-ssm/dist-types/ts3.4/runtimeConfig.native.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/core/dist-cjs/submodules/httpAuthSchemes/index.js](server/gamelift/node_modules/@aws-sdk/core/dist-cjs/submodules/httpAuthSchemes/index.js) | keys |
| [server/gamelift/node_modules/@aws-sdk/core/dist-es/submodules/httpAuthSchemes/aws_sdk/resolveAwsSdkSigV4Config.js](server/gamelift/node_modules/@aws-sdk/core/dist-es/submodules/httpAuthSchemes/aws_sdk/resolveAwsSdkSigV4Config.js) | keys |
| [server/gamelift/node_modules/@aws-sdk/core/dist-types/submodules/httpAuthSchemes/aws_sdk/resolveAwsSdkSigV4Config.d.ts](server/gamelift/node_modules/@aws-sdk/core/dist-types/submodules/httpAuthSchemes/aws_sdk/resolveAwsSdkSigV4Config.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/core/dist-types/ts3.4/submodules/httpAuthSchemes/aws_sdk/resolveAwsSdkSigV4Config.d.ts](server/gamelift/node_modules/@aws-sdk/core/dist-types/ts3.4/submodules/httpAuthSchemes/aws_sdk/resolveAwsSdkSigV4Config.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/submodules/cognito-identity/runtimeConfig.browser.d.ts](server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/submodules/cognito-identity/runtimeConfig.browser.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/submodules/cognito-identity/runtimeConfig.d.ts](server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/submodules/cognito-identity/runtimeConfig.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/submodules/cognito-identity/runtimeConfig.native.d.ts](server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/submodules/cognito-identity/runtimeConfig.native.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/submodules/signin/runtimeConfig.browser.d.ts](server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/submodules/signin/runtimeConfig.browser.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/submodules/signin/runtimeConfig.d.ts](server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/submodules/signin/runtimeConfig.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/submodules/signin/runtimeConfig.native.d.ts](server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/submodules/signin/runtimeConfig.native.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/submodules/sso/runtimeConfig.browser.d.ts](server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/submodules/sso/runtimeConfig.browser.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/submodules/sso/runtimeConfig.d.ts](server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/submodules/sso/runtimeConfig.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/submodules/sso/runtimeConfig.native.d.ts](server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/submodules/sso/runtimeConfig.native.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/submodules/sso-oidc/runtimeConfig.browser.d.ts](server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/submodules/sso-oidc/runtimeConfig.browser.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/submodules/sso-oidc/runtimeConfig.d.ts](server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/submodules/sso-oidc/runtimeConfig.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/submodules/sso-oidc/runtimeConfig.native.d.ts](server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/submodules/sso-oidc/runtimeConfig.native.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/submodules/sts/runtimeConfig.browser.d.ts](server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/submodules/sts/runtimeConfig.browser.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/submodules/sts/runtimeConfig.d.ts](server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/submodules/sts/runtimeConfig.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/submodules/sts/runtimeConfig.native.d.ts](server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/submodules/sts/runtimeConfig.native.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/ts3.4/submodules/cognito-identity/runtimeConfig.browser.d.ts](server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/ts3.4/submodules/cognito-identity/runtimeConfig.browser.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/ts3.4/submodules/cognito-identity/runtimeConfig.d.ts](server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/ts3.4/submodules/cognito-identity/runtimeConfig.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/ts3.4/submodules/cognito-identity/runtimeConfig.native.d.ts](server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/ts3.4/submodules/cognito-identity/runtimeConfig.native.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/ts3.4/submodules/signin/runtimeConfig.browser.d.ts](server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/ts3.4/submodules/signin/runtimeConfig.browser.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/ts3.4/submodules/signin/runtimeConfig.d.ts](server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/ts3.4/submodules/signin/runtimeConfig.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/ts3.4/submodules/signin/runtimeConfig.native.d.ts](server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/ts3.4/submodules/signin/runtimeConfig.native.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/ts3.4/submodules/sso/runtimeConfig.browser.d.ts](server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/ts3.4/submodules/sso/runtimeConfig.browser.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/ts3.4/submodules/sso/runtimeConfig.d.ts](server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/ts3.4/submodules/sso/runtimeConfig.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/ts3.4/submodules/sso/runtimeConfig.native.d.ts](server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/ts3.4/submodules/sso/runtimeConfig.native.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/ts3.4/submodules/sso-oidc/runtimeConfig.browser.d.ts](server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/ts3.4/submodules/sso-oidc/runtimeConfig.browser.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/ts3.4/submodules/sso-oidc/runtimeConfig.d.ts](server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/ts3.4/submodules/sso-oidc/runtimeConfig.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/ts3.4/submodules/sso-oidc/runtimeConfig.native.d.ts](server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/ts3.4/submodules/sso-oidc/runtimeConfig.native.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/ts3.4/submodules/sts/runtimeConfig.browser.d.ts](server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/ts3.4/submodules/sts/runtimeConfig.browser.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/ts3.4/submodules/sts/runtimeConfig.d.ts](server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/ts3.4/submodules/sts/runtimeConfig.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/ts3.4/submodules/sts/runtimeConfig.native.d.ts](server/gamelift/node_modules/@aws-sdk/nested-clients/dist-types/ts3.4/submodules/sts/runtimeConfig.native.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/xml-builder/dist-types/escape-attribute.d.ts](server/gamelift/node_modules/@aws-sdk/xml-builder/dist-types/escape-attribute.d.ts) | keys |
| [server/gamelift/node_modules/@aws-sdk/xml-builder/dist-types/escape-element.d.ts](server/gamelift/node_modules/@aws-sdk/xml-builder/dist-types/escape-element.d.ts) | keys |
| [server/gamelift/node_modules/@smithy/core/dist-cjs/submodules/protocols/index.js](server/gamelift/node_modules/@smithy/core/dist-cjs/submodules/protocols/index.js) | keys |
| [server/gamelift/node_modules/@smithy/core/dist-es/submodules/protocols/json/codec-v2/JsonShapeSerializer2.js](server/gamelift/node_modules/@smithy/core/dist-es/submodules/protocols/json/codec-v2/JsonShapeSerializer2.js) | keys |
| [server/gamelift/node_modules/@smithy/core/dist-types/submodules/protocols/json/codec-v2/JsonShapeSerializer2.d.ts](server/gamelift/node_modules/@smithy/core/dist-types/submodules/protocols/json/codec-v2/JsonShapeSerializer2.d.ts) | keys |
| [server/gamelift/node_modules/@smithy/core/dist-types/ts3.4/submodules/protocols/json/codec-v2/JsonShapeSerializer2.d.ts](server/gamelift/node_modules/@smithy/core/dist-types/ts3.4/submodules/protocols/json/codec-v2/JsonShapeSerializer2.d.ts) | keys |
| [server/gamelift/node_modules/@smithy/signature-v4/dist-cjs/index.js](server/gamelift/node_modules/@smithy/signature-v4/dist-cjs/index.js) | keys |
| [server/gamelift/node_modules/@smithy/signature-v4/dist-es/SignatureV4.js](server/gamelift/node_modules/@smithy/signature-v4/dist-es/SignatureV4.js) | keys |
| [server/gamelift/node_modules/@smithy/signature-v4/dist-es/SignatureV4Base.js](server/gamelift/node_modules/@smithy/signature-v4/dist-es/SignatureV4Base.js) | keys |
| [server/gamelift/node_modules/@smithy/signature-v4/dist-types/SignatureV4.d.ts](server/gamelift/node_modules/@smithy/signature-v4/dist-types/SignatureV4.d.ts) | keys |
| [server/gamelift/node_modules/@smithy/signature-v4/dist-types/SignatureV4Base.d.ts](server/gamelift/node_modules/@smithy/signature-v4/dist-types/SignatureV4Base.d.ts) | keys |
| [server/gamelift/node_modules/@smithy/signature-v4/dist-types/ts3.4/SignatureV4.d.ts](server/gamelift/node_modules/@smithy/signature-v4/dist-types/ts3.4/SignatureV4.d.ts) | keys |
| [server/gamelift/node_modules/@smithy/signature-v4/dist-types/ts3.4/SignatureV4Base.d.ts](server/gamelift/node_modules/@smithy/signature-v4/dist-types/ts3.4/SignatureV4Base.d.ts) | keys |
| [server/gamelift/node_modules/bowser/bundled.js](server/gamelift/node_modules/bowser/bundled.js) | markup |
| [server/live/field.ts](server/live/field.ts) | keys |
| [server/live/generated/bell.mjs](server/live/generated/bell.mjs) | markup, draw, keys |
| [server/live/generated/field.mjs](server/live/generated/field.mjs) | markup, draw, keys, failure |
| [server/live/generated/study.mjs](server/live/generated/study.mjs) | markup, draw, keys |
| [showcase.html](showcase.html) | markup |
| [src/audio/Audio.ts](src/audio/Audio.ts) | keys |
| [src/BankSession.ts](src/BankSession.ts) | markup, keys |
| [src/BlackwakeSession.ts](src/BlackwakeSession.ts) | markup, keys, failure |
| [src/core/Bindings.ts](src/core/Bindings.ts) | keys |
| [src/core/Cloud.ts](src/core/Cloud.ts) | markup, failure |
| [src/core/Compat.ts](src/core/Compat.ts) | markup |
| [src/core/Frostfall.ts](src/core/Frostfall.ts) | keys |
| [src/core/Input.ts](src/core/Input.ts) | keys |
| [src/core/Release.ts](src/core/Release.ts) | markup, failure |
| [src/core/Resolution.ts](src/core/Resolution.ts) | markup |
| [src/core/Settings.ts](src/core/Settings.ts) | keys |
| [src/core/StitchDesigns.ts](src/core/StitchDesigns.ts) | keys |
| [src/core/StitchDyes.ts](src/core/StitchDyes.ts) | keys |
| [src/core/StitchRewards.ts](src/core/StitchRewards.ts) | keys |
| [src/core/StoryChapters.ts](src/core/StoryChapters.ts) | keys |
| [src/core/TideAtlas.ts](src/core/TideAtlas.ts) | keys |
| [src/dev/Atelier.ts](src/dev/Atelier.ts) | markup, draw |
| [src/dev/cel-preview.css](src/dev/cel-preview.css) | style |
| [src/dev/CelPreview.ts](src/dev/CelPreview.ts) | markup, draw, keys |
| [src/dev/LandscapeStudio.ts](src/dev/LandscapeStudio.ts) | markup, keys |
| [src/dev/LootLab.ts](src/dev/LootLab.ts) | markup, keys, debug |
| [src/dev/MagicGallery.ts](src/dev/MagicGallery.ts) | draw |
| [src/dev/motion.css](src/dev/motion.css) | style |
| [src/dev/MotionLab.ts](src/dev/MotionLab.ts) | keys, state |
| [src/dev/MotionMonitor.ts](src/dev/MotionMonitor.ts) | markup |
| [src/dev/Profiler.ts](src/dev/Profiler.ts) | markup |
| [src/dev/Review.ts](src/dev/Review.ts) | markup, state |
| [src/dev/SelfTest.ts](src/dev/SelfTest.ts) | markup, keys, state |
| [src/dev/Showcase.ts](src/dev/Showcase.ts) | markup, draw, debug |
| [src/dev/SwimSurface.ts](src/dev/SwimSurface.ts) | markup, draw |
| [src/dev/ViewmodelStudio.ts](src/dev/ViewmodelStudio.ts) | markup, keys |
| [src/editor/Editor.ts](src/editor/Editor.ts) | markup, draw, keys |
| [src/FrostExploration.ts](src/FrostExploration.ts) | state, failure |
| [src/FrostfallSession.ts](src/FrostfallSession.ts) | markup, keys, state, failure |
| [src/Game.ts](src/Game.ts) | markup, draw, keys, state, failure, debug |
| [src/main.ts](src/main.ts) | markup |
| [src/player/AutoInspection.ts](src/player/AutoInspection.ts) | keys |
| [src/player/DungeonPlayer.ts](src/player/DungeonPlayer.ts) | keys |
| [src/player/FieldConstruction.ts](src/player/FieldConstruction.ts) | keys |
| [src/player/InfantryBar.ts](src/player/InfantryBar.ts) | keys |
| [src/player/MeleeControls.ts](src/player/MeleeControls.ts) | keys |
| [src/player/PlayerController.ts](src/player/PlayerController.ts) | keys |
| [src/QuaySession.ts](src/QuaySession.ts) | markup, keys |
| [src/render/BankStage.ts](src/render/BankStage.ts) | markup, draw |
| [src/render/BankWorld.ts](src/render/BankWorld.ts) | markup, draw |
| [src/render/BlackwakePlay.ts](src/render/BlackwakePlay.ts) | markup, draw |
| [src/render/BlackwakeProps.ts](src/render/BlackwakeProps.ts) | markup, draw |
| [src/render/BlackwakeStage.ts](src/render/BlackwakeStage.ts) | markup, draw |
| [src/render/BlackwakeStone.ts](src/render/BlackwakeStone.ts) | markup, draw |
| [src/render/FrostfallView.ts](src/render/FrostfallView.ts) | keys |
| [src/render/FrostNightSigns.ts](src/render/FrostNightSigns.ts) | markup, draw |
| [src/render/FrostRescueArt.ts](src/render/FrostRescueArt.ts) | markup, draw |
| [src/render/GunFX.ts](src/render/GunFX.ts) | markup |
| [src/render/HonorStage.ts](src/render/HonorStage.ts) | markup, draw |
| [src/render/LockerStand.ts](src/render/LockerStand.ts) | markup |
| [src/render/lootView.css](src/render/lootView.css) | style |
| [src/render/LootView.ts](src/render/LootView.ts) | markup |
| [src/render/MagicPackFX.ts](src/render/MagicPackFX.ts) | markup |
| [src/render/QuayStage.ts](src/render/QuayStage.ts) | markup, draw |
| [src/render/Renderer.ts](src/render/Renderer.ts) | markup, draw, debug |
| [src/render/TrainingGrounds.ts](src/render/TrainingGrounds.ts) | keys |
| [src/sim/Frostfall.ts](src/sim/Frostfall.ts) | failure |
| [src/sim/FrostRoute.ts](src/sim/FrostRoute.ts) | keys |
| [src/sim/LiveInfantry.ts](src/sim/LiveInfantry.ts) | keys |
| [src/sim/ZombieSurvival.ts](src/sim/ZombieSurvival.ts) | keys |
| [src/SkyfallSession.ts](src/SkyfallSession.ts) | markup, keys |
| [src/ui/abilityBar.css](src/ui/abilityBar.css) | style |
| [src/ui/AbilityHUD.ts](src/ui/AbilityHUD.ts) | markup |
| [src/ui/abilityPicker.css](src/ui/abilityPicker.css) | style |
| [src/ui/AbilityPicker.ts](src/ui/AbilityPicker.ts) | markup |
| [src/ui/Access.ts](src/ui/Access.ts) | markup, keys |
| [src/ui/arsenal.css](src/ui/arsenal.css) | style |
| [src/ui/ArsenalPicker.ts](src/ui/ArsenalPicker.ts) | markup |
| [src/ui/ascendant/atlas.css](src/ui/ascendant/atlas.css) | style |
| [src/ui/ascendant/Atlas.ts](src/ui/ascendant/Atlas.ts) | markup |
| [src/ui/ascendant/Portable.ts](src/ui/ascendant/Portable.ts) | keys |
| [src/ui/ascendant/TableFlight.ts](src/ui/ascendant/TableFlight.ts) | markup, draw |
| [src/ui/ascendant/Travel.ts](src/ui/ascendant/Travel.ts) | markup |
| [src/ui/ascendant/WorldMap.ts](src/ui/ascendant/WorldMap.ts) | markup, keys, state |
| [src/ui/ascendant/WorldQuests.ts](src/ui/ascendant/WorldQuests.ts) | state |
| [src/ui/bank.css](src/ui/bank.css) | style |
| [src/ui/BattlefieldPicker.ts](src/ui/BattlefieldPicker.ts) | markup |
| [src/ui/battlefields.css](src/ui/battlefields.css) | style |
| [src/ui/bellFilm.css](src/ui/bellFilm.css) | style |
| [src/ui/BellFilm.ts](src/ui/BellFilm.ts) | markup, keys |
| [src/ui/blackwake.css](src/ui/blackwake.css) | style |
| [src/ui/blackwakeAtlas.css](src/ui/blackwakeAtlas.css) | style |
| [src/ui/BlackwakeAtlas.ts](src/ui/BlackwakeAtlas.ts) | markup |
| [src/ui/blackwakeKit.css](src/ui/blackwakeKit.css) | style |
| [src/ui/BlackwakeKit.ts](src/ui/BlackwakeKit.ts) | markup |
| [src/ui/Browser.ts](src/ui/Browser.ts) | markup, state |
| [src/ui/CampPanel.ts](src/ui/CampPanel.ts) | keys |
| [src/ui/CaptainPortrait.ts](src/ui/CaptainPortrait.ts) | markup |
| [src/ui/CastFlare.ts](src/ui/CastFlare.ts) | markup |
| [src/ui/Chronicle.ts](src/ui/Chronicle.ts) | markup |
| [src/ui/cinema.css](src/ui/cinema.css) | style |
| [src/ui/Cinema.ts](src/ui/Cinema.ts) | markup, keys, state |
| [src/ui/colossus.css](src/ui/colossus.css) | style |
| [src/ui/CommandUI.ts](src/ui/CommandUI.ts) | markup, keys, state |
| [src/ui/DebugOverlay.ts](src/ui/DebugOverlay.ts) | markup, draw, debug |
| [src/ui/desktop.css](src/ui/desktop.css) | style |
| [src/ui/dispatch.css](src/ui/dispatch.css) | style |
| [src/ui/expeditionControls.css](src/ui/expeditionControls.css) | style |
| [src/ui/fieldCommand.css](src/ui/fieldCommand.css) | style |
| [src/ui/fieldEmotes.css](src/ui/fieldEmotes.css) | style |
| [src/ui/FieldEmotes.ts](src/ui/FieldEmotes.ts) | markup, keys |
| [src/ui/fieldwork.css](src/ui/fieldwork.css) | style |
| [src/ui/Fieldwork.ts](src/ui/Fieldwork.ts) | markup, keys |
| [src/ui/frontier.css](src/ui/frontier.css) | style |
| [src/ui/FrontierHUD.ts](src/ui/FrontierHUD.ts) | markup, draw |
| [src/ui/frontierLodge.css](src/ui/frontierLodge.css) | style |
| [src/ui/FrontierLodge.ts](src/ui/FrontierLodge.ts) | markup, state |
| [src/ui/FrontierPanel.ts](src/ui/FrontierPanel.ts) | markup, keys, state |
| [src/ui/FrostCityBook.ts](src/ui/FrostCityBook.ts) | markup |
| [src/ui/frostfall.css](src/ui/frostfall.css) | style |
| [src/ui/FrostfallPanel.ts](src/ui/FrostfallPanel.ts) | markup, keys, state, failure |
| [src/ui/FrostPeople.ts](src/ui/FrostPeople.ts) | markup |
| [src/ui/FrostRescueBook.ts](src/ui/FrostRescueBook.ts) | markup |
| [src/ui/FrostStoryBook.ts](src/ui/FrostStoryBook.ts) | markup |
| [src/ui/Highlights.ts](src/ui/Highlights.ts) | markup, draw |
| [src/ui/HuntHUD.ts](src/ui/HuntHUD.ts) | markup |
| [src/ui/hunts.css](src/ui/hunts.css) | style |
| [src/ui/HuntsUI.ts](src/ui/HuntsUI.ts) | markup, state, failure |
| [src/ui/IronBrief.ts](src/ui/IronBrief.ts) | markup, keys, state |
| [src/ui/IronHUD.ts](src/ui/IronHUD.ts) | markup, draw |
| [src/ui/journal/CampGuides.ts](src/ui/journal/CampGuides.ts) | keys |
| [src/ui/journal/FieldGuides.ts](src/ui/journal/FieldGuides.ts) | keys |
| [src/ui/journal/journal.css](src/ui/journal/journal.css) | style |
| [src/ui/journal/Journal.ts](src/ui/journal/Journal.ts) | markup, keys |
| [src/ui/journal/ModeGuides.ts](src/ui/journal/ModeGuides.ts) | keys |
| [src/ui/journal/Topics.ts](src/ui/journal/Topics.ts) | keys |
| [src/ui/kingdom.css](src/ui/kingdom.css) | style |
| [src/ui/landscape.css](src/ui/landscape.css) | style |
| [src/ui/locker.css](src/ui/locker.css) | style |
| [src/ui/Locker.ts](src/ui/Locker.ts) | markup, keys, state |
| [src/ui/LockerCommon.ts](src/ui/LockerCommon.ts) | markup |
| [src/ui/LockerGear.ts](src/ui/LockerGear.ts) | markup |
| [src/ui/MapPreview.ts](src/ui/MapPreview.ts) | markup, draw |
| [src/ui/MapView.ts](src/ui/MapView.ts) | markup, draw |
| [src/ui/matchShop.css](src/ui/matchShop.css) | style |
| [src/ui/MatchShop.ts](src/ui/MatchShop.ts) | markup, keys, state |
| [src/ui/mechBattles.css](src/ui/mechBattles.css) | style |
| [src/ui/MechBattles.ts](src/ui/MechBattles.ts) | markup, keys, state |
| [src/ui/mechFitting.css](src/ui/mechFitting.css) | style |
| [src/ui/MechFitting.ts](src/ui/MechFitting.ts) | markup, keys, state |
| [src/ui/mobile.css](src/ui/mobile.css) | style |
| [src/ui/MobileSurface.ts](src/ui/MobileSurface.ts) | markup |
| [src/ui/mobileSurfaces.css](src/ui/mobileSurfaces.css) | style |
| [src/ui/MountainHUD.ts](src/ui/MountainHUD.ts) | markup |
| [src/ui/nightBrief.css](src/ui/nightBrief.css) | style |
| [src/ui/NightBrief.ts](src/ui/NightBrief.ts) | markup, keys, state |
| [src/ui/NightRewards.ts](src/ui/NightRewards.ts) | markup, keys, failure |
| [src/ui/OpsUI.ts](src/ui/OpsUI.ts) | markup, state |
| [src/ui/Packages.ts](src/ui/Packages.ts) | markup |
| [src/ui/PanelHeading.ts](src/ui/PanelHeading.ts) | markup |
| [src/ui/ParkourPanel.ts](src/ui/ParkourPanel.ts) | keys |
| [src/ui/PhotoMode.ts](src/ui/PhotoMode.ts) | markup, keys, state |
| [src/ui/playlists.css](src/ui/playlists.css) | style |
| [src/ui/Playlists.ts](src/ui/Playlists.ts) | markup |
| [src/ui/quay.css](src/ui/quay.css) | style |
| [src/ui/quayFilm.css](src/ui/quayFilm.css) | style |
| [src/ui/QuayFilm.ts](src/ui/QuayFilm.ts) | markup, keys |
| [src/ui/ReachAlerts.ts](src/ui/ReachAlerts.ts) | markup |
| [src/ui/reachFlight.css](src/ui/reachFlight.css) | style |
| [src/ui/ReachFlightHUD.ts](src/ui/ReachFlightHUD.ts) | markup, keys |
| [src/ui/ReachTurretHUD.ts](src/ui/ReachTurretHUD.ts) | markup |
| [src/ui/reachTurrets.css](src/ui/reachTurrets.css) | style |
| [src/ui/RealmUI.ts](src/ui/RealmUI.ts) | markup, state |
| [src/ui/Reticle.ts](src/ui/Reticle.ts) | markup |
| [src/ui/roundCeremony.css](src/ui/roundCeremony.css) | style |
| [src/ui/RoundCeremony.ts](src/ui/RoundCeremony.ts) | markup, keys |
| [src/ui/royal.css](src/ui/royal.css) | style |
| [src/ui/royalMatch.css](src/ui/royalMatch.css) | style |
| [src/ui/royalModes.css](src/ui/royalModes.css) | style |
| [src/ui/sectorChoice.css](src/ui/sectorChoice.css) | style |
| [src/ui/SectorChoice.ts](src/ui/SectorChoice.ts) | markup, keys, state |
| [src/ui/settlementVisit.css](src/ui/settlementVisit.css) | style |
| [src/ui/SettlementVisit.ts](src/ui/SettlementVisit.ts) | markup, keys, state |
| [src/ui/skyfall.css](src/ui/skyfall.css) | style |
| [src/ui/SpeedEffects.ts](src/ui/SpeedEffects.ts) | markup |
| [src/ui/SquadHUD.ts](src/ui/SquadHUD.ts) | markup |
| [src/ui/story.css](src/ui/story.css) | style |
| [src/ui/StoryPanel.ts](src/ui/StoryPanel.ts) | markup |
| [src/ui/storyPuzzle.css](src/ui/storyPuzzle.css) | style |
| [src/ui/StoryPuzzle.ts](src/ui/StoryPuzzle.ts) | markup, keys |
| [src/ui/style.css](src/ui/style.css) | style |
| [src/ui/tokens.css](src/ui/tokens.css) | style |
| [src/ui/Touch.ts](src/ui/Touch.ts) | markup, keys |
| [src/ui/TouchLayout.ts](src/ui/TouchLayout.ts) | markup, state |
| [src/ui/training.css](src/ui/training.css) | style |
| [src/ui/TrainingCard.ts](src/ui/TrainingCard.ts) | markup, draw |
| [src/ui/TrainingMap.ts](src/ui/TrainingMap.ts) | markup |
| [src/ui/UI.ts](src/ui/UI.ts) | markup, draw, keys, state, failure |
| [src/ui/ValleyHUD.ts](src/ui/ValleyHUD.ts) | markup |
| [src/ui/watch.css](src/ui/watch.css) | style |
| [src/ui/WatchView.ts](src/ui/WatchView.ts) | markup |
| [src/ui/woodland.css](src/ui/woodland.css) | style |
| [src/ui/workshop.css](src/ui/workshop.css) | style |
| [src/ui/WorkshopUI.ts](src/ui/WorkshopUI.ts) | markup, state |
| [src/ui/zombieHUD.css](src/ui/zombieHUD.css) | style |
| [src/ui/ZombieHUD.ts](src/ui/ZombieHUD.ts) | markup, draw, keys |
| [src/warcamp/arena.css](src/warcamp/arena.css) | style |
| [src/warcamp/ArenaUI.ts](src/warcamp/ArenaUI.ts) | markup, keys |
| [src/warcamp/arrival.css](src/warcamp/arrival.css) | style |
| [src/warcamp/BenchArt.ts](src/warcamp/BenchArt.ts) | markup, draw |
| [src/warcamp/BenchBook.ts](src/warcamp/BenchBook.ts) | markup |
| [src/warcamp/BlackwakePost.ts](src/warcamp/BlackwakePost.ts) | markup, draw |
| [src/warcamp/buildingPreview.css](src/warcamp/buildingPreview.css) | style |
| [src/warcamp/BuildingPreview.ts](src/warcamp/BuildingPreview.ts) | markup |
| [src/warcamp/CampBadges.ts](src/warcamp/CampBadges.ts) | markup |
| [src/warcamp/campMap.css](src/warcamp/campMap.css) | style |
| [src/warcamp/campSections.css](src/warcamp/campSections.css) | style |
| [src/warcamp/CampSections.ts](src/warcamp/CampSections.ts) | markup |
| [src/warcamp/captain.css](src/warcamp/captain.css) | style |
| [src/warcamp/CaptainCreator.ts](src/warcamp/CaptainCreator.ts) | markup, keys, state, failure |
| [src/warcamp/captainSelect.css](src/warcamp/captainSelect.css) | style |
| [src/warcamp/CaptainSelect.ts](src/warcamp/CaptainSelect.ts) | markup, state, failure |
| [src/warcamp/CelebrationFitting.ts](src/warcamp/CelebrationFitting.ts) | markup |
| [src/warcamp/celebrations.css](src/warcamp/celebrations.css) | style |
| [src/warcamp/CloudPanel.ts](src/warcamp/CloudPanel.ts) | markup, state, failure |
| [src/warcamp/Community.ts](src/warcamp/Community.ts) | markup |
| [src/warcamp/correspondence.css](src/warcamp/correspondence.css) | style |
| [src/warcamp/Correspondence.ts](src/warcamp/Correspondence.ts) | markup, keys, state, failure |
| [src/warcamp/crafting.css](src/warcamp/crafting.css) | style |
| [src/warcamp/Crafting.ts](src/warcamp/Crafting.ts) | markup |
| [src/warcamp/CrownArena.ts](src/warcamp/CrownArena.ts) | markup, keys |
| [src/warcamp/DirectPractice.ts](src/warcamp/DirectPractice.ts) | markup |
| [src/warcamp/dyeStudio.css](src/warcamp/dyeStudio.css) | style |
| [src/warcamp/DyeStudio.ts](src/warcamp/DyeStudio.ts) | markup |
| [src/warcamp/EmoteWheel.ts](src/warcamp/EmoteWheel.ts) | markup |
| [src/warcamp/FirstBattle.ts](src/warcamp/FirstBattle.ts) | markup, keys |
| [src/warcamp/fitting.css](src/warcamp/fitting.css) | style |
| [src/warcamp/Fitting.ts](src/warcamp/Fitting.ts) | markup, keys |
| [src/warcamp/FoundryView.ts](src/warcamp/FoundryView.ts) | markup |
| [src/warcamp/Guide.ts](src/warcamp/Guide.ts) | markup |
| [src/warcamp/GuildPanel.css](src/warcamp/GuildPanel.css) | style |
| [src/warcamp/GuildPanel.ts](src/warcamp/GuildPanel.ts) | markup, keys, failure |
| [src/warcamp/Household.ts](src/warcamp/Household.ts) | markup |
| [src/warcamp/housing/Decorator.ts](src/warcamp/housing/Decorator.ts) | markup, keys |
| [src/warcamp/housing/FurnitureIcon.ts](src/warcamp/housing/FurnitureIcon.ts) | markup |
| [src/warcamp/housing/HomeBooks.css](src/warcamp/housing/HomeBooks.css) | style |
| [src/warcamp/housing/HomeBooks.ts](src/warcamp/housing/HomeBooks.ts) | markup |
| [src/warcamp/housing/HomeLife.css](src/warcamp/housing/HomeLife.css) | style |
| [src/warcamp/housing/HomeLife.ts](src/warcamp/housing/HomeLife.ts) | markup |
| [src/warcamp/housing/HomePairs.css](src/warcamp/housing/HomePairs.css) | style |
| [src/warcamp/housing/HomePairs.ts](src/warcamp/housing/HomePairs.ts) | markup |
| [src/warcamp/housing/housing.css](src/warcamp/housing/housing.css) | style |
| [src/warcamp/housing/InnArt.ts](src/warcamp/housing/InnArt.ts) | markup, draw |
| [src/warcamp/housing/Social.css](src/warcamp/housing/Social.css) | style |
| [src/warcamp/housing/Social.ts](src/warcamp/housing/Social.ts) | markup |
| [src/warcamp/KeepArt.ts](src/warcamp/KeepArt.ts) | keys |
| [src/warcamp/KeepPlan.ts](src/warcamp/KeepPlan.ts) | keys |
| [src/warcamp/lacquerStudio.css](src/warcamp/lacquerStudio.css) | style |
| [src/warcamp/LacquerStudio.ts](src/warcamp/LacquerStudio.ts) | markup |
| [src/warcamp/liveCamp.css](src/warcamp/liveCamp.css) | style |
| [src/warcamp/LiveCamp.ts](src/warcamp/LiveCamp.ts) | markup, keys, state |
| [src/warcamp/marchBrief.css](src/warcamp/marchBrief.css) | style |
| [src/warcamp/MarchBrief.ts](src/warcamp/MarchBrief.ts) | markup |
| [src/warcamp/MatchHistory.ts](src/warcamp/MatchHistory.ts) | markup |
| [src/warcamp/mobileCamp.css](src/warcamp/mobileCamp.css) | style |
| [src/warcamp/MobileCamp.ts](src/warcamp/MobileCamp.ts) | markup, state |
| [src/warcamp/MobileDiagnostics.ts](src/warcamp/MobileDiagnostics.ts) | markup |
| [src/warcamp/offDuty.css](src/warcamp/offDuty.css) | style |
| [src/warcamp/OffDuty.ts](src/warcamp/OffDuty.ts) | markup |
| [src/warcamp/OfficialLocker.ts](src/warcamp/OfficialLocker.ts) | markup, failure |
| [src/warcamp/PatternIcon.ts](src/warcamp/PatternIcon.ts) | markup |
| [src/warcamp/patternShelf.css](src/warcamp/patternShelf.css) | style |
| [src/warcamp/PeerPanel.ts](src/warcamp/PeerPanel.ts) | markup, failure |
| [src/warcamp/PeerWakeView.ts](src/warcamp/PeerWakeView.ts) | markup, keys |
| [src/warcamp/Playtest.ts](src/warcamp/Playtest.ts) | markup, state |
| [src/warcamp/Practice.ts](src/warcamp/Practice.ts) | markup, keys |
| [src/warcamp/Prologue.ts](src/warcamp/Prologue.ts) | markup, keys, state |
| [src/warcamp/QuayPost.ts](src/warcamp/QuayPost.ts) | markup, draw |
| [src/warcamp/range.css](src/warcamp/range.css) | style |
| [src/warcamp/RangeBook.ts](src/warcamp/RangeBook.ts) | markup |
| [src/warcamp/serverBrowser.css](src/warcamp/serverBrowser.css) | style |
| [src/warcamp/ServerBrowser.ts](src/warcamp/ServerBrowser.ts) | markup |
| [src/warcamp/ServerOwner.ts](src/warcamp/ServerOwner.ts) | markup, failure |
| [src/warcamp/Settlement.ts](src/warcamp/Settlement.ts) | markup, draw |
| [src/warcamp/shop.css](src/warcamp/shop.css) | style |
| [src/warcamp/Shop.ts](src/warcamp/Shop.ts) | markup, debug |
| [src/warcamp/social.css](src/warcamp/social.css) | style |
| [src/warcamp/SocialPanel.ts](src/warcamp/SocialPanel.ts) | markup, keys |
| [src/warcamp/SquadField.ts](src/warcamp/SquadField.ts) | draw |
| [src/warcamp/stitchRoom.css](src/warcamp/stitchRoom.css) | style |
| [src/warcamp/StitchRoom.ts](src/warcamp/StitchRoom.ts) | markup |
| [src/warcamp/StoryTable.ts](src/warcamp/StoryTable.ts) | markup |
| [src/warcamp/tavernGames.css](src/warcamp/tavernGames.css) | style |
| [src/warcamp/TavernGames.ts](src/warcamp/TavernGames.ts) | markup |
| [src/warcamp/TavernRoom.ts](src/warcamp/TavernRoom.ts) | markup, draw |
| [src/warcamp/Turntable.ts](src/warcamp/Turntable.ts) | markup, draw |
| [src/warcamp/VisitorTags.ts](src/warcamp/VisitorTags.ts) | markup |
| [src/warcamp/VoiceChat.ts](src/warcamp/VoiceChat.ts) | markup, keys |
| [src/warcamp/warcamp.css](src/warcamp/warcamp.css) | style |
| [src/warcamp/Warcamp.ts](src/warcamp/Warcamp.ts) | markup, keys, state |
| [src/warcamp/warTable.css](src/warcamp/warTable.css) | style |
| [src/warcamp/WarTable.ts](src/warcamp/WarTable.ts) | markup |
| [src/watch/main.ts](src/watch/main.ts) | markup, keys, state |
| [src/watch/style.css](src/watch/style.css) | style |
| [src/world/FrostfallRoads.ts](src/world/FrostfallRoads.ts) | markup, draw |
| [src/world/FrostfallSigns.ts](src/world/FrostfallSigns.ts) | markup, draw |
| [src/world/FrostfallSkyline.ts](src/world/FrostfallSkyline.ts) | markup, draw |
| [src/world/FrostfallStreetArt.ts](src/world/FrostfallStreetArt.ts) | markup, draw |
| [src/world/FrostfallSurfaces.ts](src/world/FrostfallSurfaces.ts) | markup, draw |
| [src/world/FrostFinishes.ts](src/world/FrostFinishes.ts) | markup, draw |
| [src/world/FrostRailSigns.ts](src/world/FrostRailSigns.ts) | markup, draw |
| [src/world/FrostRoomPrint.ts](src/world/FrostRoomPrint.ts) | markup, draw |
| [src/world/FrostSceneArt.ts](src/world/FrostSceneArt.ts) | markup, draw |
| [src/world/Layers.ts](src/world/Layers.ts) | markup, draw |
| [src/world/Terrain.ts](src/world/Terrain.ts) | markup |
| [src/ZombieSession.ts](src/ZombieSession.ts) | markup, draw, keys |
| [viewmodel.html](viewmodel.html) | markup |
| [watch.html](watch.html) | markup |

## Requested review checklist

A related view is evidence for the surface or entry only. Some rows point to the same screenshot. The creator example is edit mode. Mode pages show setup. The invitation uses a synthetic local event. Reconnection is in camp. Account views use local data. Historical captures may precede fixes. Consult the owner families above for entry paths and the implementation tracker for remaining work.

| Group | Requested surface | Evidence |
|---|---|---|
| Authentication and onboarding | Splash screen | [View](tmp/pc-water/loading-camp.jpg) splash |
| Authentication and onboarding | Loading screen | [View](tmp/pc-water/loading-camp.jpg) renderer startup |
| Authentication and onboarding | Login | [View](tmp/pc-account/password.jpg) fixture |
| Authentication and onboarding | Registration | [View](tmp/pc-account/register.jpg) fixture |
| Authentication and onboarding | Guest access | [View](tmp/pc-account/guest.jpg) fixture |
| Authentication and onboarding | Account linking | [View](tmp/pc-account/link.jpg) fixture |
| Authentication and onboarding | Captain selection | [Related view](tmp/pc-social/captains-0.png) |
| Authentication and onboarding | Character creation | [Related view](tmp/pc-social/creator.png) |
| Authentication and onboarding | Company creation | [View](tmp/pc-completion/hearth.jpg) related company view only |
| Authentication and onboarding | Cloud save restoration | [View](tmp/pc-account/restore.jpg) fixture |
| Authentication and onboarding | Save conflict resolution | [View](tmp/pc-account/conflict.jpg) fixture |
| Authentication and onboarding | First-time user experience | [View](tmp/pc-social/creator.png) edit mode only |
| Authentication and onboarding | Tutorials | [Related view](tmp/pc-combat/third.jpg) |
| Authentication and onboarding | Training grounds | [Related view](tmp/pc-verified/camp-training.jpg) |
| Core navigation | Main menu | [View](tmp/pc-completion/menu.jpg)  |
| Core navigation | Warcamp | [Related view](tmp/pc-release-check/camp.jpg) |
| Core navigation | Grand War Table | [Related view](tmp/pc-release-check/table.jpg) |
| Core navigation | Quick Play | [Related view](tmp/pc-release-check/table.jpg) |
| Core navigation | Game mode selection | [Related view](tmp/pc-release-check/table.jpg) |
| Core navigation | Map selection | [Related view](tmp/pc-verified/custom.jpg) |
| Core navigation | Custom Battle | [Related view](tmp/pc-verified/custom.jpg) |
| Core navigation | Difficulty selection | [View](tmp/pc-completion/difficulty.jpg)  |
| Core navigation | Matchmaking | [View](tmp/pc-network/live.png) local directory only |
| Core navigation | Party lobby | [Related view](tmp/pc-social/party.png) |
| Core navigation | Deployment | [Related view](tmp/pc-matrix/deploy-1920x1080.jpg) |
| Core navigation | Team selection | [Related view](tmp/pc-matrix/deploy-1920x1080.jpg) |
| Core navigation | Class selection | [Related view](tmp/pc-matrix/deploy-1920x1080.jpg) |
| Core navigation | Spawn selection | [Related view](tmp/pc-matrix/deploy-1920x1080.jpg) |
| Character and progression | Character profile | [View](tmp/pc-finalcheck/profile.jpg) companion |
| Character and progression | Inventory | [Related view](tmp/pc-verified/locker-inventory.jpg) |
| Character and progression | Equipment | [Related view](tmp/pc-verified/locker-build.jpg) |
| Character and progression | Weapon inspection | [Related view](tmp/pc-matrix/armory-1280x720.jpg) |
| Character and progression | Weapon attachments | [View](tmp/pc-extras/attachments.jpg)  |
| Character and progression | Class kits | [Related view](tmp/pc-matrix/armory-1280x720.jpg) |
| Character and progression | Loadouts | [Related view](tmp/pc-verified/locker-build.jpg) |
| Character and progression | Skills | [Related view](tmp/pc-verified/locker-skills.jpg) |
| Character and progression | Abilities | [Related view](tmp/pc-release-check/third.jpg) |
| Character and progression | Progression | [Related view](tmp/pc-verified/locker-records.jpg) |
| Character and progression | Cosmetics | [Related view](tmp/pc-verified/camp-stitches.jpg) |
| Character and progression | Character customization | [Related view](tmp/pc-verified/camp-tailor.jpg) |
| Character and progression | Locker | [Related view](tmp/pc-verified/locker-inventory.jpg) |
| Character and progression | Mounts | [View](tmp/pc-combat/tank.jpg) vehicle crew only |
| Character and progression | Mechanical mounts | [View](tmp/pc-extras/mech-setup.jpg) mech setup |
| Character and progression | Mechs | [Related view](tmp/pc-verified/camp-mechs.jpg) |
| Character and progression | Vehicle management | [Related view](tmp/pc-verified/locker-garage.jpg) |
| Gameplay | First-person HUD | [Related view](tmp/pc-release-check/first.jpg) |
| Gameplay | Third-person HUD | [Related view](tmp/pc-release-check/third.jpg) |
| Gameplay | Exploration HUD | [Related view](tmp/pc-release-check/camp.jpg) |
| Gameplay | Competitive HUD | [View](tmp/pc-completion/siege.jpg) AI opponents |
| Gameplay | Cooperative HUD | [View](tmp/pc-modes/night-1440.png) local survival |
| Gameplay | Campaign HUD | [View](tmp/pc-epilogue/evacuate-coast.jpg) corrected layout |
| Gameplay | Vehicle HUD | [Related view](tmp/pc-combat/tank.jpg) |
| Gameplay | Aircraft HUD | [Related view](tmp/pc-combat/heli.jpg) |
| Gameplay | Mech HUD | [View](tmp/pc-extras/mech.jpg)  |
| Gameplay | Mounted combat HUD | [View](tmp/pc-combat/tank.jpg)  |
| Gameplay | Swimming HUD | [View](tmp/pc-water/swim.jpg) confirmed swimming on Ebbgate |
| Gameplay | Commander interface | [Related view](tmp/pc-matrix/command-1366.jpg) |
| Gameplay | Tactical map | [Related view](tmp/pc-matrix/map-1366.jpg) |
| Gameplay | Squad commands | [View](tmp/pc-completion/orders.jpg)  |
| Gameplay | Ping system | [View](tmp/pc-completion/ping.jpg) no target |
| Gameplay | Communication wheel | [View](tmp/pc-completion/orders.jpg) shared wheel |
| Gameplay | Emote wheel | [Related view](tmp/pc-verified/camp-emotes.jpg) |
| Gameplay | Scoreboard | [Related view](tmp/pc-combat/scoreboard.jpg) |
| Gameplay | Spectator mode | [View](tmp/pc-completion/spectating.jpg) empty state |
| Gameplay | Downed state | [Related view](tmp/pc-combat/downed.jpg) |
| Gameplay | Medical treatment | [View](tmp/pc-completion/healing.jpg)  |
| Gameplay | Revive interface | [View](tmp/pc-completion/revive.jpg)  |
| Gameplay | Death screen | [Related view](tmp/pc-combat/death.jpg) |
| Gameplay | Respawn | [Related view](tmp/pc-combat/respawn.jpg) |
| Gameplay | Victory | [View](tmp/pc-completion/victory.jpg) simulated result |
| Gameplay | Defeat | [View](tmp/pc-completion/defeat.jpg) simulated result |
| Gameplay | Match results | [Related view](tmp/pc-matrix/results-1280x720.jpg) |
| Gameplay | Rewards | [View](tmp/pc-completion/victory.jpg) simulated XP |
| Gameplay | Tactical replay | [View](tmp/pc-completion/replay.jpg) simulated result |
| Gameplay | Photo mode | [View](tmp/pc-extras/photo.jpg)  |
| Adventure and world | World map | [Related view](tmp/pc-matrix/atlas-1366.jpg) |
| Adventure and world | Grand Campaign | [Related view](tmp/pc-verified/ui-realm.jpg) |
| Adventure and world | Territory management | [View](tmp/pc-finalcheck/realm.jpg)  |
| Adventure and world | Quest journal | [Related view](tmp/pc-verified/ui-journal.jpg) |
| Adventure and world | Mission tracking | [View](tmp/pc-completion/tracking.jpg) waypoint |
| Adventure and world | Story missions | [Related view](tmp/pc-verified/ui-story.jpg) |
| Adventure and world | Dialogue | [View](tmp/pc-completion/dialogue.jpg)  |
| Adventure and world | Cutscenes | [View](tmp/pc-wake/evacuate-dawn.jpg)  |
| Adventure and world | Dungeons | [View](tmp/pc-wake/evacuate-sanctum.jpg)  |
| Adventure and world | Raids | [Test](tests/reachRaid.test.ts) logic only |
| Adventure and world | Boss encounters | [View](tmp/pc-wake/evacuate-ferryman.jpg)  |
| Adventure and world | Beast Hunts | [View](tmp/pc-modes/hunt-1440.png)  |
| Adventure and world | Castle Siege | [View](tmp/pc-completion/siege-deploy.jpg)  |
| Adventure and world | Zombie Survival | [Related view](tmp/pc-verified/ui-zombies.jpg) |
| Adventure and world | Wild Frontiers | [Related view](tmp/pc-verified/ui-frontier.jpg) |
| Adventure and world | Frostfall | [Related view](tmp/pc-verified/ui-frostfall.jpg) |
| Adventure and world | Sword Arena | [View](tmp/pc-completion/sword.jpg)  |
| Adventure and world | Resource collection | [View](tmp/pc-completion/resource.jpg)  |
| Adventure and world | Extraction | [View](tmp/pc-extras/extraction.jpg) accelerated phase |
| Adventure and world | Loot collection | [View](tmp/pc-wake/evacuate-chest.jpg)  |
| Adventure and world | Fieldwork | [View](tmp/pc-completion/fieldwork.jpg)  |
| Adventure and world | World events | [View](tmp/pc-finalcheck/world-event.jpg) accelerated event |
| Multiplayer and social | Friends | [Related view](tmp/pc-social/friends.png) |
| Multiplayer and social | Party management | [Related view](tmp/pc-social/party.png) |
| Multiplayer and social | Company management | [Related view](tmp/pc-verified/camp-hearth.jpg) |
| Multiplayer and social | Guild management | [View](tmp/pc-account/guild.jpg) fixture |
| Multiplayer and social | Invitations | [Related view](tmp/pc-social/invitation.png) |
| Multiplayer and social | Player inspection | [View](tmp/pc-account/report.jpg) contact actions only |
| Multiplayer and social | Chat | [Related view](tmp/pc-social/party-chat.png) |
| Multiplayer and social | Voice chat | [View](tmp/pc-network/voice.png) controls only |
| Multiplayer and social | Proximity voice | [View](tmp/pc-network/voice.png) controls only |
| Multiplayer and social | Squad radio | [View](tmp/pc-network/radio.png) controls only |
| Multiplayer and social | Mute and block | [View](tmp/pc-network/moderation.png) controls only |
| Multiplayer and social | Player reporting | [View](tmp/pc-account/report.jpg) fixture |
| Multiplayer and social | Server browser | [Related view](tmp/pc-social/live.png) |
| Multiplayer and social | Community server management | [View](tmp/pc-network/community.png) entry only |
| Multiplayer and social | Private hosting | [View](tmp/pc-network/hosted.png) loopback |
| Multiplayer and social | Password-protected sessions | [View](tmp/pc-network/invalid.png) password rejection |
| Multiplayer and social | Invitation links | [View](tmp/pc-network/hosted.png) copy control only |
| Multiplayer and social | Host migration | [Test](tests/peerMigration.test.ts) logic only |
| Multiplayer and social | Reconnection | [Related view](tmp/pc-social/reconnected.png) |
| Multiplayer and social | Multiplayer connection errors | [View](tmp/pc-network/disconnect.png) loopback |
| Economy and services | Shop | [Related view](tmp/pc-verified/camp-shop.jpg) |
| Economy and services | Vendors | [Related view](tmp/pc-verified/locker-vendor.jpg) |
| Economy and services | Crafting | [Related view](tmp/pc-verified/locker-forge.jpg) |
| Economy and services | Upgrades | [View](tmp/pc-extras/attachments.jpg) weapon options |
| Economy and services | Salvaging | [View](tmp/pc-finalcheck/salvage.jpg) confirmation |
| Economy and services | Currency | [View](tmp/pc-completion/market.jpg) displayed balances |
| Economy and services | Trading | [View](tmp/pc-extras/trade.jpg) territory links |
| Economy and services | Housing | [View](tmp/pc-completion/homes.jpg)  |
| Economy and services | Furniture placement | [View](tmp/pc-completion/decorating.jpg)  |
| Economy and services | Storage | [Related view](tmp/pc-verified/locker-stash.jpg) |
| Economy and services | Rewards | [View](tmp/pc-wake/evacuate-reward.jpg) campaign |
| Economy and services | Notifications | [View](tmp/pc-completion/notification.jpg)  |
| Settings and system | General settings | [Related view](tmp/pc-verified/ui-settings.jpg) |
| Settings and system | Graphics | [View](tmp/pc-completion/settings-Graphics.jpg)  |
| Settings and system | Audio | [View](tmp/pc-completion/settings-Audio.jpg)  |
| Settings and system | Voice settings | [View](tmp/pc-network/voice.png) controls only |
| Settings and system | Gameplay settings | [View](tmp/pc-completion/settings-Controls.jpg)  |
| Settings and system | Keybindings | [Related view](tmp/pc-verified/ui-keys.jpg) |
| Settings and system | Mouse sensitivity | [Related view](tmp/pc-verified/ui-settings.jpg) |
| Settings and system | Controller settings | [View](tmp/pc-completion/settings-Controls.jpg) settings only |
| Settings and system | Interface settings | [Related view](tmp/pc-verified/editor.jpg) |
| Settings and system | Accessibility | [Related view](tmp/pc-verified/editor.jpg) |
| Settings and system | Account management | [Related view](tmp/pc-social/account.png) |
| Settings and system | Save management | [View](tmp/pc-account/restore.jpg) fixture |
| Settings and system | Pause menu | [Related view](tmp/pc-release-check/pause.jpg) |
| Settings and system | Confirmation dialogs | [View](tmp/pc-finalcheck/salvage.jpg)  |
| Settings and system | Error handling | [View](tmp/pc-account/validation.jpg) fixture |
| Settings and system | Disconnection screens | [View](tmp/pc-network/disconnect.png) loopback |
| Settings and system | Loading transitions | [View](tmp/pc-water/loading-camp.jpg) startup |
| Settings and system | Help and field manual | [Related view](tmp/pc-verified/ui-journal.jpg) |
