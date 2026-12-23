# Alpha 2.0 • Interface Reforged

Working milestone. The full production acceptance gate remains open. Paths below are relative to this checkout. The source inventory and test evidence have different scopes.

| Phase | Delivered | Open work |
|---|---|---|
| 1 Discovery | Pre-edit inventory of interface candidates, static actions and owner groups | Trace nested, procedural, error and live-only branches individually |
| 2 System | Shared desktop visual tokens, focus states, action hierarchy and contrast treatment | Migrate remaining specialty styles and audit every icon |
| 3 Ownership | DesktopCamp delegates to station actions. DesktopHUD controls preferences and native modal focus. Input guards protect form editing. | No universal modal, audio or notification coordinator |
| 4 Combat | Compact score, minimap, squad, medical and gear elements, ability strip, cached arsenal images, situational names and tips | Per-weapon projection and hit feedback review, voice activity, special mode variants |
| 5 Exploration | Compact dock, station shortcuts and separate menu | Check event-dependent prompts and social alerts together |
| 6 Play | Searchable War Table and Q navigation, illustrated selection, launch and loadout. Shared Warcamp directory and party controls share the desktop dialog. | Dynamic queue, eligibility, reward and difficulty metadata still belong to mode-specific pages |
| 7 Equipment | Filter column on wide inventory, adaptive tile grid, selected and equipped comparison, retained preview and destructive confirmations | Inspect every roll, set and attachment, including lost effects and drag alternatives |
| 8 World | Collision culling at all atlas scales, preserved geography, selected-site priority | True count-based clusters and detailed campaign progression review |
| 9 Multiplayer | Two-client local camp, party, account surface, chat, invite and offline recovery harness | Production auth, AWS GameLift, private and community hosting, live voice, host migration |
| 10 Economy | Reviewed vendor, materials, workshop, stash and gear surfaces | Housing placement, transaction failure, upgrade and trade flows |
| 11 Other interfaces | WebGL2 camp and mode page review, WebGPU combat state fixtures | Cinematics, full story routes, replay and rare gameplay combinations |
| 12 Accessibility | Focus, editable controls, team overrides, caption size and background, existing color presets and reduced motion | Controller-only traversal, OS scaling and complete contrast review |
| 13 Customization | Four presets, saved PC display controls and six placement groups. History is session-local. | Free placement collision resolution, additional groups and live battlefield preview |
| 14 Polish | Hover and comparison motion, switch feedback, existing game audio | Audio balancing and all reduced motion variants |
| 15 Responsive | Eleven desktop test sizes and a short wide window | Physical multi-monitor DPI changes, browser zoom, actual screenshot ratio unavailable |
| 16 Performance | Cached weapon SVG, bounded tip buffer, 90-frame browser samples | Hardware benchmarks, long sessions, memory and large list profiling |
| 17 Regression | Browser scenarios, type check and Vitest. See validation report. | Hosted and hardware coverage |
| 18 Review | Local playable build and screenshot gallery | Full individual sign-off of every state and transition |

## Recovery points

- tmp/pc-original.tar holds the source before this pass. tmp/pc-base holds its local bundle.
- tmp/pc-nav.tar captures navigation work. tmp/pc-hud.tar holds the next checkpoint.
- tmp/newui contains the built entry point and chunks. Serve with the project's public directory as the static fallback. These temporary artifacts are local to this checkout.

## Review policy

A captured menu shows only its visible contents. Selecting Play does not validate a whole match. A local party is evidence of local socket behavior. Hosted account data and provider availability need their own checks. The validation report lists evidence by route.

## Follow-up release 4c820250

The 80 outstanding inventory entries now link to local evidence with scope notes. See [validation](PC_UI_VALIDATION_REPORT.md) for the deployment and outstanding integration checks. Earlier phase notes describe the initial pass.
