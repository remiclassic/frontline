# Cooperative adventures audit

## What players can do

The Ninth Bell uses a dedicated party story table. A leader chooses the campaign and every Captain confirms. Matching checkpoints advance together. Different checkpoints enter visitor mode. The visitor keeps their chapter, dispatches, puzzle stage and choices, takes part in the party’s decisions and battles, and receives their own battle journal rewards. A Captain starting at chapter one can join a new campaign normally. Only the inviter can intentionally replace an existing checkpoint by starting over.

If a Captain misses a checkpoint while disconnected they become a visitor for this session. A new invitation compares their saved progress again. Deployed seats retained by the battle server still receive the outcome. When every writer leaves, visitors can keep playing but cannot resume that shared story without an eligible writer. The original host remains the inviter even when party leadership changes.

## Persistence

The server partitions a checkpoint by eligibility. Visitors receive finish_coop only for deployed battles. Writers use store_bell. Requests retain the original timestamp and payload across retries. Visitor rewards are sent first. These are separate transactions, so a failed writer request may leave earned visitor rewards saved. Retrying uses the same battle key. No client supplies chapter credit or loot quantities.

First cooperative victories on Thornback, Frostfang and Stonemaw unlock their locker workshop patterns, one hide and a species component. Earlier victories have a separate harvest receipt so existing XP and gear are preserved. Solo hunt records, solo story flags and timed challenges stay independent.

## Coverage and remaining work

| Content | Evidence | Remaining checks |
| --- | --- | --- |
| 16 main chapters, 12 side dispatches | State-machine tests exercise 30 fields, including the two multi-field routes, puzzles, decisions, return bookmarks and ending | Puzzle tests set solution states directly. Full human walkthroughs, synchronised cinematics and group skip votes remain unverified. |
| High Pass, Containment, Blue Shore, Green Canopy, Iron Capital and Long Road | Six missions each in the live operation registry | Verify every branching outcome with real parties. |
| Riverline, Cold Front, Lantern Road | Four, two and four live missions respectively | Verify transport and recovery edge cases per role. |
| Standalone story battles | Ten separate scenario missions in bell-fields | Check independent journal rewards with different leader choices. |
| Glacier, Cairns, Ledger Steps, Far Lantern, Whirlpool, Sounding and Reedlight | Network journey snapshots and shared guide selection. Ledger Steps tests cover seal collision, correct tablet choice and victory. | Expedition-wide persistent rewards and full browser playthroughs pending. |
| Mountain hunts | Party damage, pack and site snapshots, guest harvest through live controls and winner checks | Browser rendering, telegraphs and performance in full encounters. |
| Blackwake dungeon | DungeonMatch creates a single deployed player. Blackwake owns its actors and loot cycle. | Needs shared server encounter state, entry, resets, revive, exits and individual receipts. |
| Reach raid | Colossus snapshots exist. | Verify turret seats, raid flier and bolt state, boss phases, wipes and rewards. |
| Open exploration, world events and legendary encounters | No complete parity evidence | Inventory by map and verify each server trigger, interaction and reward. |

## Reproduction

Run the focused Vitest suites bellVisitors, bellRun, bellDispatch, bellMountain, coopJournal and coopLedger. Rebuild the server from the repository root with node server/live/build.mjs before running node --test server/live/bell.test.mjs. Browser and hosted validation must be recorded separately. Tests use isolated players and synthetic checkpoints.

## Integrity review and test evidence

- A party member could inherit the inviter’s campaign despite different story choices, a later personal chapter, or never starting chapter one. The server now identifies checkpoint writers from the accepted invitation. Unrecognised seats default to visiting. A host missing a durable transition keeps their earlier checkpoint on reconnect.
- An earlier operation replay could replace a guest’s later mission. The operation journal now groups requests by the individual destination. Only matching mission indices advance, with fresh Captains eligible from mission zero. Other players retain their own carry-over or empty checkpoint. All deployed players retain the battle reward. Settlement waits on previous results for the same session and captures mission data before the room changes.
- A guest at the correct Ledger Steps departure tablet could lose to a teammate nearer the chamber centre. The shared guide now selects an eligible reader. The server ticks the seal collider and the client receives archive progress after reconnect.
- Focused runs covered eight-seat startup of all 30 story battles for 60 ticks each, checkpoint branching, restored hunt snapshots, duplicate receipts, absent hosts, invitation eligibility, and operation retries. The operation suite is node --test server/live/operationJournal.test.mjs.
- Remaining failure window: a process termination before an RPC persists can lose a result. Operation writes are serialized per live seat, without an external durable queue. Replaying an operation with the same mission index can still adopt party reserves. Results that cannot save after four network attempts are reported to affected players.

## Sanctuary Assault follow-up

The guided Titan’s Reach assault has its own operation entry. Regular custom Breakthrough remains separate. A guest can operate the shared sky emplacement, take off in a Kite and release it on disconnect. Only one Captain can control the sky system at once. The other Captains retain ground controls. The encounter now checks living human participants for capture presence.

Live frames include approaching craft, incoming bolts, the rival, chains, aircraft pose, turret sights and shots, moving support surfaces and route works. Replaying a snapshot on a client opens the same bridge, city and gate colliders as the host. That engineering fix also applies to standard Reach matches.

Source verification in tests/liveReach.test.ts exercises 331 server ticks with guest inputs, reconstruction of aircraft and bolts, turret ownership, launch and pilot disconnect. The second test uses separate simulation instances to check repeated collider snapshots and rider attachment and detachment. The generated server test checks an eight-seat start and result. A full raid victory, all chain rescues, multi-browser visual checks and physical mobile controls remain outstanding. These tests do not establish Blackwake support.
A third Reach test stages the party at the final objective. The guest advances the hold while the host stays at headquarters, releases the wrist trap through the wire E input and earns the shared victory verdict. Earlier sectors were staged for this check.

## Local service and PostgreSQL round trip

The actual coop_journal and bell_runs migrations were executed in a disposable embedded PostgreSQL database with synthetic auth and Captain rows. The test called finish_coop through the operation settlement payload, called store_bell, and selected rows as authenticated. RLS isolated the two owners. The saved operation contained reserves, supplies and all four choices. The main campaign retained its separate decision book.

Two local WebSocket clients joined a private party on the game service, with HTTP calls intercepted against the local SQL results. Both received the saved operation in the field frame despite a conflicting standalone journal answer. The game’s Supabase client also parsed the resulting SQL rows through Cloud.journal with an intercepted fetch. The repeatable client test is tests/coopRoundtrip.test.ts. It accepts a synthetic local row export via LOCAL_JOURNAL_FIXTURE or uses a built-in fixture. This does not test a deployed PostgREST instance.

## Full co-op story protocol replay

Run node --test server/live/bellJourney.test.mjs against up-to-date generated server modules. The test forks the actual local service on a loopback-only ephemeral port. The fixture supplies synthetic identities and writes acknowledged checkpoint and journal records to a temporary file. A guest starts with a divergent chapter-five checkpoint. The host starts at chapter one. Both sockets submit the same puzzle actions as the solo UI suite, split votes, deploy and ring the final bell. The guest disconnects after chapter four, then recovers the same seat and personal progress. The party closes and resumes the table after chapter eight.

The fixture shortens the queue countdown and stages a victory on each real worker after deployment and at least 12 simulation ticks. It verifies every field reaches each client and checks journal and visitor isolation. This exercises chapter transitions, without proving the party can defeat every enemy or finish every battlefield objective by playing. No test hooks ship in the Fly container.

## Input-only campaign combat

Run `node --test server/live/bellCombat.test.mjs` with freshly generated server modules. The test uses the same battlefield simulation as the worker and passes both Captains’ controls through Room.input every tick. The simulated players read positions, line of sight and pathfinding from the server and use a repeatable random seed. No code in this test moves characters directly, completes goals or overrides a winner. Each field starts from a fresh deployment. The simulation runs faster than real time without the network, browser rendering or human decisions.

The file covers 26 fields across 24 missions. Independent controllers cover special encounters separately. Both Captains must score kills in combat, both must bank cargo before successful evacuation in 07 and 14, and both must sail on the moving ferry in D08. Allied AI is active and can contribute to goals such as building the chapter 04 outpost. The tests establish that these encounters can be completed with the selected seeds and controls. They do not measure difficulty or demonstrate every branch and loadout.

D08 previously generated the ordinary Coast terrain. The flagship deck was at 2.5 m with terrain around 13.55 m at spawn, leaving the ferry buried. Both the live client and authoritative simulation now select Pearl Sound for maritime scenarios using the solo map transformation. Standard Coast is unchanged. The D08 test boards both players, sails, brakes at the buoy, unloads and reaches friendly Pearl Fort.

`tests/coopPearl.test.ts` checks the separate dispatch and story battle map routes plus client landing reconstruction. The server includes the completed landing in subsequent expedition snapshots. Clients recreate the pier geometry and collision boxes once, so a player joining after unloading receives the same walkway as the original crew.

## Continuous input-only journey

After a normal server build, use PowerShell to run the heavier checks sequentially.

```powershell
$env:BELL_COMBAT='1'
$env:BELL_PARTY='matched'
node --test server/live/bellJourney.test.mjs
$env:BELL_PARTY='visitor'
node --test server/live/bellJourney.test.mjs
Remove-Item Env:BELL_COMBAT,Env:BELL_PARTY
```

Both runs start at the opening conversation, alternate investigation moves, split votes, play 30 fields across 16 chapters and 12 dispatches, reconnect the guest after chapter four, reopen the campaign after chapter eight, then ring the final bell together. The matched run compares both personal checkpoints at each durable transition. The visitor run checks that a conflicting chapter-five save is unchanged. Both require exactly one journal victory per participant on each field. The local fixture records every settlement so duplicate awards fail the test.

The clients are two loopback WebSocket connections. In combat mode the test preloads the dedicated worker with two input controllers using Room.input. The worker advances at normal fixed timesteps on an accelerated wall clock, publishes fewer intermediate snapshots, and uses predetermined seeds with a separate random stream for simulation. The controllers know the simulated positions and pathfinding. They never set combat outcomes. This exercises server progression, deployment and combat together. It does not measure real-time networking or browser input latency. Without BELL_COMBAT, the default protocol-only test still stages results to limit routine test time.

## Cold restart recovery

With both clients still connected, the replay forcibly stops the forked game service after the first field of dispatch D02 and again after the first field of chapter eight. It repeats this during the final bell after only one player has rung. Each replacement process loads synthetic records from disk. Both clients authenticate again, receive fresh session IDs, create a new private room and use the normal resume and ready actions. The host and guest must see the expected individual checkpoint, including dispatch return information. The last bell needs both fresh votes.

Combat mode also stops the service while both clients are receiving chapter 15. A partly played battle must award no victory. On restart, the party deploys again from the saved battle boundary and both clients must receive the new field. This checks checkpoint recovery across a process loss. It does not preserve moment-to-moment battlefield state. The temporary store is removed after the test and never contacts hosted authentication or production saves.
