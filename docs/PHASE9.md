# Frontline 0.9.0-alpha · Woodland Realms

Local playtest on codex/phase8-offline. Install dependencies with `npm ci`, start `npm run dev` and open the printed localhost URL at /play.html. For a production preview use `npm run build` then `npm run preview`. Use a local static server with the built files. No account or remote service is required for matches. Browser saves are origin-specific. Export a backup before changing port or browser profile.

## Implemented in this pass

|Where|Change|Local checkpoint|
|---|---|---|
|Infantry and vehicles|Shared movement presets, field optic and zoom, recovery dispatch, entry clearance|29d61c3|
|Command|Team favour, lookout income, delayed supply with refund checks, faster reinforcement request, optional waves|1856396|
|Custom Battle|Skirmish, Hidden Supplies, Crownfall, dynamic beacon collision and objective retasking|80022ce|
|Campaigns|[Three local kingdom slots](CAMPAIGN_SYSTEM.md), nine existing regions, six faction choices, reactive border defense, battlegroups, companion continuity, save rollback|e0c6d79|
|Pause and Custom Battle|Photo Mode with time preview and PNG, six rotation presets, optional difficulty ramp and signature groups|81920bd|
|Results and Service Record|Position replay, companion comments, faction reputation, two new achievements, procedural campaign cue|See local log|

Use the [baseline inventory](OFFLINE_FEATURE_INVENTORY.md) to distinguish existing features from Phase 9 changes. [Improvement log](GAMEPLAY_IMPROVEMENT_LOG.md) includes failed checks and repairs.

## Verification

- Automatically tested with `npm run check`. TypeScript, 479 tests across 44 files and production build passed.
- Browser tested in scripted Chrome. Both WebGPU and WebGL 2 with touch emulation passed 38/38 built-in checks per backend. Browser interactions also included board creation, selection, auto resolution, reload, deployment, photo downloads, resume, a castle playlist and an accelerated campaign win by setting opposing tickets to zero. This exercised the results path, replay and turn two without playing a full match.
- [Performance measurements](PERFORMANCE.md) include 60 fixed-step workloads and five headless GPU profiles. No visible FPS claims.
- Inspected rendered outputs. Human playtesting, listening, physical mobile and controller sign-off are outstanding. See the [manual checklist](MANUAL_CHECKLIST.md).

![Kingdom](phase9/kingdom.png)
![Crownfall](phase9/crown.png)
![Sunset export](phase9/webgpu.png)
![Tactical replay](phase9/highlights.png)

## Partial scope and continuation

1. Validate long campaigns, castle attacker and defender balance, companion continuity after roster changes, controller focus, notch clearance, audio and visible frame pacing. Cover blocked storage, interrupted imports, repeated match cleanup and full offline reloads. Treat 32v32 and 50v50 as experimental.
2. Extend specialist kits, training, loadouts, transport and recovery behavior. Communications and logistics have a shared economy but lack the full infrastructure, recon views, vehicle systems and variant coverage requested.
3. Expand castle interiors, structural states and route changes. This pass adds beacon destruction and castle campaign integration. Existing fortress geometry, scripted building damage, commander planning and battlefield director remain partial.
4. Expand campaign diplomacy, opponent strategy, dialogue, cosmetics and progression. Tactical replay is an in-memory position overview. It lacks saved 3D playback. Playlist presets lack persistent custom queues. Photo Mode lacks depth of field.
5. Revisit species-specific animation, weather, art, accessibility, field guide and audio. Existing species and environments were retained. Additional rigs, broad animation and music passes, new large battlefields and complete release balancing remain open.

See [limitations](KNOWN_LIMITATIONS.md). No remote push or deployment.

## Follow-up · guidance and storage

Checkpoint ee50314 contains the replay and progression work. Field Manual and Training now filter topics, including mobile instructions and optional portrait practice. Profile loading retains valid counters and match entries when a record is malformed. About & Data warns on blocked access or large saves. Training starts without storage. Chrome with a throwing storage getter reached Quick Play and displayed the warning. The mobile drill test searched for portrait, opened the camera, changed the light and completed on resume.

The production preview test retained 47 XP from a damaged test profile, started an infantry playlist, disconnected Chrome, entered Photo Mode and resumed. Zero external requests were observed in that flow. No service worker was installed. A locally served production build avoids stale hashed modules and supports disconnected play once its files are available. A hosted URL still needs connectivity for a fresh load. Local storage backups are important when changing origins.
