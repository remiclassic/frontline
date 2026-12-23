# Interface Reforged • PC validation

**Published game build 4c820250** • [Play](https://frontlineascendant.com/play.html) • [Deployment](https://github.com/remiclassic/frontline/actions/runs/50295872992)

[View the gallery](tmp/pc-gallery.html) • [Source inventory and requested checklist](PC_SCREEN_INVENTORY.md) • [Open work](PC_UI_IMPLEMENTATION_TRACKER.md) • [Design system](PC_DESIGN_SYSTEM.md) • [Audit](PC_UI_UX_AUDIT.md)

## Visual evidence

| Surface | Before | Release |
|---|---|---|
| War Table | [Original](tmp/pc-before/table.jpg) | [Selection and deployment](tmp/pc-release-check/table.jpg) |
| Warcamp | [Original](tmp/pc-before/camp.jpg) | [Exploration](tmp/pc-release-check/camp.jpg) |
| Third person | [Original](tmp/pc-before/third.jpg) | [New HUD](tmp/pc-release-check/third.jpg) |
| First person | [Original](tmp/pc-before/first.jpg) | [New HUD](tmp/pc-release-check/first.jpg) |
| Pause | [Original](tmp/pc-before/pause.jpg) | [New pause](tmp/pc-release-check/pause.jpg) and [HUD editor](tmp/pc-release-check/editor.jpg) |

221 linked captures checked for file availability. Visual review used contact sheets for layout, with targeted full-size inspection for problems. No pixel-perfect sign-off of all controls. The before set covers five states. The gallery combines separate runs during implementation. The standalone release check follows the Quick Play wording and relative artwork URL correction.

## Automated and manual evidence

- TypeScript and Vite production build passed. Full regression with PEER_COMBAT=1 passed 4,114 tests in 494 files. This suite ran during iteration. A final targeted run of access, squad and input tests passed all 27. [Suite output](tmp/pc-regression) and [targeted output](tmp/pc-unit).
- [Resolution data](tmp/pc-matrix/report.json) and [contact sheet](tmp/pc-matrix/sheet-all0.png) cover 119 captures. Nine surfaces at 1280×720, 1366×768, 1280×1024, 1600×900, 1920×1080, 1920×1200, 2560×1440, 2560×1080, 3440×1440, 3840×2160, 5120×1440 and a 1536×640 window. Quick access at two sizes, atlas, tactical map and command at three each. The extra window approximates a wide reference. The original screenshot was unavailable.
- No reported page overflow, tested primary-button center obstruction or overlap among the measured groups. The width heuristic flagged 16 atlas labels at each of three sizes. The oversized decorative pseudo-element extends outside the button. The overview shows readable labels, but individual label hit testing remains open. The results screen used a synthetic draw. Geometry runs use reduced render scale to shorten capture time.
- WebGL2 rendered 52 views including War Table search and no matches, Custom Battle, 23 camp pages, eight Locker sections, mode selection, Settings and the editor. [Inventory](tmp/pc-verified/locker-inventory.jpg) and [editor](tmp/pc-verified/editor.jpg). Tested saving 150% and an offset, reopening the editor, resetting and canceling. Escape from the pause editor returned to pause. The test exercised an in-session reopen, without a cold restart.
- WebGPU fixtures exercised weapon switching, empty magazine, scoreboard, helicopter, boat, tank, long squad names, downed, revived, death with tactical map open, respawn and a fitted Competitive preset. Fixed the stale map and vehicle tip overlap. The [inventory stress test](tmp/pc-combat/inventory-stress.jpg) added 100 cloned tiles to four initial rows. Zero rows exceeded their bounds after the grid fix. This measures layout, not a large persistent save.
- Two isolated loopback clients exercised Captain and account screens, local chat delivery, joining by code, party chat, friends, synthetic invitation, long roster, creator, offline and Warcamp reconnect. [Server browser](tmp/pc-social/live.png) and [local log](tmp/social4). Authentication uses the fixture. No production outage was induced.
- [Touch comparison](tmp/pc-touch/sheet0.png) covers 812×375 with simulated insets. Camp, table, deploy and battle target checks passed. A second desktop context confirmed mouse and Escape navigation.

## Performance

Chrome headless, WebGPU, 1920×1080, default rendering settings, Valley Conquest, 90 animation frame intervals following ten warmup frames. Camera position and simulation state varied.

| Run | Sum of sampled HUD boxes | Median | 95th percentile |
|---|---:|---:|---:|
| [Original](tmp/pc-before/profile.json) | 216,371 px² | 15.1 ms | 29.4 ms |
| [Revised](tmp/pc-after/profile.json) | 126,576 px² | 18.5 ms | 36.4 ms |
| [Standalone build](tmp/pc-release-check/profile.json) | 126,576 px² | 14.4 ms | 33.8 ms |

The **41.5% reduction** measures score, minimap, field status, weapon, mech call, ability bar and closed fieldwork rectangles. Transparent pixels count. Projected markers and transient messages are excluded. Tail latency exceeded the 16.7 ms frame budget in all three samples. No sustained 60 FPS or speedup claim.

## Completion review

All 80 previously open rows now identify the evidence available for that feature. The 147 entries include shared views, related controls and logic tests. They are not 147 end-to-end passes. See the inventory for individual limits.

- 230 tests passed in 26 focused files. The earlier full run is recorded above.
- Two local clients exercised private hosting, password rejection and disconnection. Account and save conflict panels used fixture data. No invitations or reports were sent.
- Accelerated Blackwake play reached bosses, campaign rewards, ending and expedition. The corrected coastal HUD passed the objective overlap check. Ebbgate confirmed active swimming with no measured button overflow. A separate preview timed out during boot. The successful swim run used the local preview on port 5395.
- The gallery includes historical captures. Rebuild it with node tools/pc-index-gallery.mjs.

## Limits

Production matchmaking, real account recovery and conflicting writes, voice transmission, live migration, controller hardware, OS scaling and physical multi-monitor behavior remain unverified. Company setup, player inspection, mounts and community management have related or partial evidence. Raids and migration have logic coverage. See the tracker for broader design, performance and interaction gaps.
