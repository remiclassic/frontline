# Browser-hosted practice

Public matchmaking and permanent online rewards are separate.

## Two-player direct practice without an official instance

Open Live and expand Direct practice. Both devices need a signed-in account and linked Captain. The game verifies access to the selected save using the existing authenticated, owner-scoped Captain history lookup. This path does not request an official game server or join the Warcamp socket.

The host chooses an activity and map, agrees to address sharing, creates an invitation and sends the full code privately to the other player. The guest pastes the invitation, confirms the sender and address disclosure and creates a reply. The host pastes that reply and presses Accept reply and play. Each side can separately enable Cloudflare STUN for internet traversal. Local-network mode uses no external ICE services. Some networks require a relay and cannot connect this way.

Codes expire after ten minutes and contain temporary WebRTC connection details, including network addresses. Treat both as private. Share only in a trusted channel. The sender's public Captain profile is self-reported. The service checks each local sign-in but does not attest the remote identity, enforce a contact list or protect against a modified peer. No official credential, saved equipment, permanent rewards, voice, invitation URL or matchmaking ticket is exchanged. There is no host migration or automatic route chaining in this two-person mode. Closing either side ends the session.

The implementation is in src/warcamp/DirectPractice.ts, LiveCamp.ts and PeerPanel.ts. Run node tools/direct-browser.mjs for the isolated Chrome check with mock linked accounts and no external connections. The test confirms both consent gates, copied offer and reply, two Captain names, worker packets and guest controls, disconnect cleanup and no allocator, STUN or WebSocket traffic. tests/directPractice.test.ts covers narrow profile encoding and malformed, expired or mismatched codes.

## Warcamp-hosted player flow

Open Live, sign in and expand Create server. Choose an activity, map, capacity and privacy. Share the private code or invite link with trusted players. The fragment prefills the code and does not automatically join. Press Start match when all links are ready. Keep the hosting tab active.

With directory support enabled, Private is the default and stays off the list. Friends and Guild require a current relationship to the host, even for copied codes. Public lists the room for eligible players in the same signaling service. A block in either direction excludes the room and invalidates a stale invitation. Listing identifiers are separate from invite codes. Optional 4–64 character passwords stay out of listings, rosters and links. The signaling service stores only an in-memory keyed digest. Five failed joins lock that account out of joining for ten minutes on this service. Listed direct rooms require explicit address-sharing consent from hosts and guests. A listed room's region identifies its signaling service. The host device and latency can be elsewhere.

Team deathmatch and Wild Hunt have optional score limits of 10, 20 or 40 and durations of 3, 5 or 10 minutes. Allow late arrivals reserves remaining spots at kickoff and assigns an arriving player a rifleman slot. Opposing-team operations distribute the initial players across teams and keep never-occupied seats out of combat. A new guest replays the same initial roster and input history before resuming current actions. Previous participants retain their own disconnected seats. If a friends-only or guild-only host leaves, new admission closes to avoid exposing the party to a successor's contacts. Existing players can reconnect with their own Captain and code.

Run `node --test server/live/peers.test.mjs` for signaling and privacy checks. With Chrome and playwright-core available, run `node server/live/peerDirectorySmoke.mjs` for three concurrent local WebRTC players and a fourth returning browser context. The fixture uses synthetic camp membership, real password-protected signaling and live simulation workers. It covers discovery, late entry, host migration and return via the fragment invitation. Team deathmatch passed at ticks 70 → 104 → 182 and Operation Riverline passed at ticks 70 → 108 → 1128 with `PEER_ACTIVITY=campaign:riverline`. These short checks do not establish full campaign completion, cross-network connectivity or standalone Blackwake dungeon support.

The same Chrome flow also passed for the following selections, each with the host activity and map checked before joining.

| Activity | PEER_ACTIVITY | PEER_MAP |
| --- | --- | --- |
| Wild Hunt | wild | dust |
| Castle Siege | front:siege | oakheart |
| Archive expedition | front:survival | ledger |
| Opposing-team Conquest | versus:conquest | valley |

After changing the shared battlefield source, rebuild the server simulation from the repository root with `node server/live/build.mjs` before packaging. Rebuild the client too, since the browser simulation runs in a separate worker.

A direct connection can reveal IP addresses to the other endpoint. Choose Relay only before creating or joining to prevent direct ICE negotiation. Practice voice requires a separate opt-in and a private party or friends setting. Participants need the signaling service throughout play.

The selector covers 35 team deathmatch arenas and Wild Hunt on the same maps. The battlefield selector includes all 478 generated map/mode combinations across 55 locations, including specialized activity maps, with 397 compatible opposing-team choices. Among the 20 modes are Castle Siege, Survival and Sandbox. Private campaign practice lists 57 individual route missions, plus standalone battle encounters from The Ninth Bell including the mountain hunts. The counts describe menu and validation coverage. They do not imply full playthroughs.

Choose Play campaign to follow a multi-mission route from its first encounter. After seven seconds the host requests the next branch. The signaling service selects the allowed next mission from the authored route, caps reserve carryover at 100 and adds 100 supplies per win up to 300. A loss clears supplies. The same invitation, party seats and voice room stay active across maps. New rounds have a fresh generation and replay journal. A disconnected participant can rejoin a still-active room. Closing the last seat discards the journey.

Practice is unranked. The private host can influence play and every replica contains simulation data including opposing forces. No official XP, loot, save completion or unlocks are accepted. Browser practice does not include conversations or puzzle progression. The Ninth Bell route covers the existing sequence of story battles only. Standalone dispatches and hunts can be selected separately. Use official adventures for persisted narrative play. Custom server rules and solo training outside the supported battlefield presets are not offered.

## Recovery design

- src/warcamp/LiveCamp.ts manages official Warcamp restoration and separates private frames from journal, result and reward handling.
- src/warcamp/PeerChoices.ts and server/live/peers.mjs validate independently against client and server content. The server uses temporary player aliases, locked seats, a single elected host per epoch and rejects stale signals. A lost player may rejoin the reserved seat with the same account, Captain and code while the room is active.
- src/warcamp/PeerPanel.ts manages direct WebRTC or relay in a host-centered star. A reliable ordered DataChannel carries player controls to the host. The host emits a compact increment every two simulation ticks. Only matching signed-in roster members can signal.
- src/warcamp/PeerProtocol.ts validates the fixed-width control vectors, participant mask, tick and predecessor checksum. No foreign world, quest, reward or inventory object is installed.
- src/warcamp/PeerWorker.ts and PeerSimulation.ts run an isolated seeded server/live/field.ts simulation in each browser. The host advances the clock. Guests consume the identical 30 Hz input sequence, producing their own local render snapshots. The checksum covers the sequence, sampled simulation values and equipment. It detects ordinary drift, not deliberate cheating. Inconsistency stops the local session.
- Host promotion changes the input source and clock in the existing survivor worker. The simulation object graph is not replaced. Collision damage, structures, vehicle occupants, grenades, projectiles, ongoing abilities, AI state, RNG, local objectives, spawn timers and inventories continue in that worker. Cosmetic render particles are not part of the checksummed state. A dropped player's own body follows the existing disconnect rules.
- DataChannel reconnect uses the last verified prefix. A stale or conflicting receiver can replay from the beginning using the successor's journal. A missing tail not yet received by the successor can be lost. No disk save or server-hosted recovery exists after every participant leaves. The input journal is bounded at 54,000 increments or 48 MiB of ASCII packets. A full journal ends practice. Very long replays and cross-engine floating point divergence remain risks. Clients must run compatible versions.

## Validation

Run from the project root with Chrome and a resolvable playwright-core. Use only isolated fixtures on loopback ports 44700–44704. The preview excludes optional public assets.

- node tools/peer-browser.mjs runs three fully rendered game contexts with no external ICE. Set PEER_ACTIVITY and optionally PEER_MAP to select another activity. The test inspects actual ICE candidate pairs, guest controls, host closure, takeover continuity, inventory and score. Oathstone Castle Siege passed, reaching tick 310 after host departure around 146.
- node tools/peer-capacity.mjs 4 8 12 16 exercises real browser contexts, WebRTC, signaling, gameplay workers and input without WebGL. Run sizes individually when diagnosing host contention. Independent short trials passed for all four sizes, with all peers reaching tick 120 before closing the host and all remaining peers reaching tick 240 after promotion. These are connectivity checks, not sustained capacity or frame-rate claims. Twelve and sixteen remain experimental and are limited to Green Valley and Dust team deathmatch. The menu suggests four or eight based on device and network hints where available.
- node node_modules/vitest/vitest.mjs run tests/peerMigration.test.ts covers menu-to-service parity, invalid inputs and duplicate ticks, independent seeded replicas, continuation of a live grenade, damage, door state and ammunition on six representative activities.
- node --test server/live/peers.test.mjs includes a signaling regression for a High Pass campaign. Test branch requests followed mission indices 0 → 1 → 3 → 5 → completion across host migration. Non-host, out-of-range and old-generation requests were rejected. A standalone mission could not become a campaign. These are branch tests, not a played campaign.
- server/live/fixture.mjs supplies temporary identities. tools/peer-browser.ps1 is a separate staging-only opt-in requiring specific authorization for real TURN traffic. It keeps privileged provider variables out of Chrome. The bounded fixture only permits the configured staging grant URL. The standalone community package excludes the fixture, peer service and credentials.

Earlier relay transport checks used the previous pose-based game protocol. Forced TURN selected relay candidates before and after takeover. A separate automatic fallback trial observed relay gameplay and takeover, then hit its shutdown watchdog. These results do not validate the replacement replicated simulation through a provider. The current checks are direct loopback only. Independent networks, physical mobile hardware, every content scenario, long sessions and new-protocol TURN still require testing.

The mountain hunt D04 passed the seeded replay regression and a fully rendered three-client Chrome check with PEER_ACTIVITY=bell:D04:0 and --small --channel-loss. A guest channel closed at tick 100, reopened on the healthy connection and resumed by tick 250. Closing the host then promoted another browser, which advanced to tick 312. The first post-handoff packet advanced two ticks with matching predecessor checksum, score and inventory at the exact handoff boundary. All selected ICE candidates were direct. No fixture listeners or matching test processes remained. Earlier attempts exposed a harness comparison across different ticks and a startup timeout during CPU contention. The corrected test passed after load subsided.
