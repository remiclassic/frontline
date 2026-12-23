# Frontline Woodland Realms · 0.9.8-alpha

Local offline build on codex/phase8-offline. The [individual acceptance table](OFFLINE_COMPLETION_MATRIX.md) identifies the implementation, test and verification level for each change. This build still needs human playtesting.

## Implemented and exercised

- [Navigation](NAV9C.md) now distinguishes an unavailable route from a stalled mover. Narrow passages use local collision, doorway occupants get room to leave and vehicles reconsider routes when newly blocked cells cross their path.
- [Crew assignments](TASKS9C.md) reserve targets and track retry delays, waiting, job stages and release reasons. A scripted medical dispatch covered 13 m, treated the casualty and released the job in 8.84 seconds.
- [Kits and missions](KITS9C.md) include 24 class packages, saved choices and four Lantern Road missions. The four seeded independent rounds produced three wins and a loss. Parking, pushing and requesting a passenger stop use the existing vehicles.
- Observation stations support live views and a tactical chart. The balloon test covered switching view, zooming, marking and returning to deployment. Desktop high settings support a second binocular view. Smaller configurations use single-view zoom.
- [Destructible scenery](ENVIRONMENT9C.md) includes workshop sections and tower parapets. Match cleanup removes temporary collision and navigation changes.
- [Campaign](CAMPAIGN9C.md) adds resource decisions and safeguards stale turns. Favourites and a custom queue of up to 24 rounds persist. Replay offers 30, 90 and 180 seconds of map history. A scripted Skirmish reached its time limit, displayed 360 samples and advanced to the next round after testing seek and 4× playback.

## Measured outcomes

|Run|Observation|
|---|---|
|Baseline and final npm run check|495 to 551 passing tests. Final run covered 56 files. TypeScript and production build passed.|
|Chrome browser suites|39/39 WebGPU and 39/39 forced WebGL 2 with touch emulation, both before and after.|
|[Autonomous rotation](phase9c/matches.json)|33/33 scored battles ended, two Sandbox sessions remained open by design. All 15 mode IDs and 13 battlegroups represented.|
|Task releases|436 completed, 50 failed including 42 with no progress, 261 cancelled and 11 active on termination. No completed medical transport or recovery dispatch in this rotation.|
|[Timed sieges](phase9c/siege.json)|54/54 ended. Across the doorway fix, aggregate queue time fell from 315.75 to 86.2 seconds while recoveries rose from 26 to 27. Frostwatch seed 124 team 1 maximum wait fell from 32.65 to 15.25 seconds.|
|[Campaign runs](phase9c/campaign.json)|105 rounds across eight runs, three victories and five turn caps. No natural defeat observed.|
|[Performance](PERFORMANCE.md)|50v50 combined simulation p95 fell from 1.566 to 0.861 ms. Separate visible WebGPU measurements on an RTX 4070 laptop at 1080p Medium showed 236.8 FPS in a four-second late 12v12 sample. Rendering and soak runs preceded the final AI refinements.|
|[Soak](phase9c/soak.json)|24 match cycles with six photo exports. Valley heap grew from 33.41 to 42.58 MiB. Longer runs needed to distinguish warm-up from retention.|

Browser checks used disposable profiles. A second tab refused a stale campaign launch after recruitment in the first. Injecting a hidden document flag and visibility event paused the game and released touch input. Resume restored both. Switching actual automated tabs produced no visibility event. Device behavior remains unverified.

## Actual game captures

[Field kit](phase9c/kit.png) · [First Light](phase9c/firstlight.png) · [Lantern Road](phase9c/lantern.png) · [Dispatch](phase9c/dispatch.png) · [Parking](phase9c/parking.png) · [Observation](phase9c/watch.png) · [Binoculars](phase9c/glass-final.png) · Workshop [before](phase9c/workshop-before.png) and [after](phase9c/workshop-after.png) · [Campaign](phase9c/realm.png) · [Playlist](phase9c/playlist.png) · [Replay](phase9c/replay.png)

## Partial and missing work

- Partial coverage remains for indoor queues, autonomous casualty transport, recovery and multi-stop logistics. Specialist AI uses recommended kits. Structural damage covers selected sections. Relay coverage uses existing towers and shelters. Replay may miss changes between samples.
- Missing features include unrestricted individual equipment configuration and preview, independent aerial observation vehicles, dedicated multi-hop relay structures and full structural coverage across interiors, castles and roofs. The replay intentionally stores map samples only.
- Human checks still needed for full missions and balance, phone interruptions and orientation, physical controller usability, extended sessions and small-screen readability. No human sign-off or release promotion. See [limitations](KNOWN_LIMITATIONS.md) and [next steps](NEXT_ITERATION.md).

## Local checkpoints

Starting at f03cc0a, f5b4c37 integrated navigation, support tasks, kits and rotations. 932543b added campaign, missions, replay and scenery. bc5ac36 addressed doorway queues and browser handback. 2ef4b1e narrowed vehicle route invalidation and recorded the final simulation runs. No publication or deployment.
