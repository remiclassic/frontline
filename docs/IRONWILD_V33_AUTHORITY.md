# Warcamp V3.3 account authority

This is an opt-in server experiment covering the five Crownpine Approach actions. It adds no account database, client inventory, new credentials or public RPC. The regular client does not emit the experimental packets. Shared production rewards stay disabled.

## Trust boundary

The existing live server resolves the bearer token with Supabase Auth and reads the selected Captain under its owner's identity before it creates a session. Only the current session and WebSocket, with the same Captain and camp roster membership, can join the experiment. Each run belongs to one active camp at a time. The local writer checks that the same owner and Captain exist in the provisioned development database. The browser cannot supply a room ID, owner, inventory, reward amount, interaction coordinates or authority epoch for takeover.

* A regional join returns a private sequence number and authority position plus shared objects, epoch and revision. A reconnect resumes the last committed interaction position. Walking between checkpoints is ephemeral.
* Movement provides horizontal direction. The existing terrain survey and server clock bound travel to 4.6 metres per second, check obstacles and floor transitions, and expire held input after 240 ms. The social pose feed is excluded. This is a server eligibility estimate, with no V4 climbing, gliding or dynamic blocker parity. The QA client waits for the estimate to be within 65 cm of the walker before submitting a request. When the two routes diverge, return to the south road. There is no forced teleport or full character reconciliation.
* An action supplies the object, verb, object revision, room version, epoch and increasing seat sequence. The existing environmental validator checks contact, range, line of sight, allowed verbs, cooldowns and material consumption. Three repairs precede the dig.
* The writer locks the run, verifies that credit remains disabled, and records the transition, sequence and authority position in one database transaction. It publishes only committed changes. An ambiguous write failure disables the writer until recovery.
* Restart uses the existing run ID and the last epoch. A conditional update fences the previous writer. Replay of the bounded seven events restores the shared objects and per-Captain checkpoints. A missing checkpoint, incompatible history or a run with credit enabled prevents startup.

## Reproducing the tests

Use Node 24 with the server dependencies available. Install PGlite in a disposable external directory. Run from the repository root in PowerShell.

```powershell
$env:PGLITE_DIR = Join-Path $env:TEMP 'warcamp-pglite-033'
npm install --prefix $env:PGLITE_DIR --no-save @electric-sql/pglite@0.6.3
node --test --test-concurrency=1 server/live/warcampSettlement.check.mjs server/live/warcampAccounts.check.mjs server/live/warcampWire.check.mjs server/live/environment.test.mjs server/live/regionLab.test.mjs server/live/warcampOnly.test.mjs
```

All 18 tests passed in 29.37 seconds on the development machine. See [the test log](../output/living-v33/authority-tests.txt).

The wire test imports the same TypeScript codec used by GateWatch. Two synthetic clients see the same harvest, and neither can reissue it. The test starts the existing server with its isolated fixture, mocks remote identity responses, uses the normal hello and session path, and restarts the process on the same disposable local database. The account test injects concurrent actions and competing epochs. The settlement test exercises the official progression ledger and deliberate rollback with synthetic balances only. PGlite serializes SQL access. These tests do not verify multi-connection database contention, live tokens, automatic host election, physical clients, distributed failover or cloud durability.

The local writer requires NODE_ENV=development, WARCAMP_ONLY=1, BIND_HOST=127.0.0.1, WARCAMP_ACCOUNT_DEV=1, PGLITE_DIR, WARCAMP_ACCOUNT_DB pointing to an already provisioned local data directory, WARCAMP_ACCOUNT_RUN as a UUID and WARCAMP_ACCOUNT_EPOCH set to 0 for creation or the previous epoch for takeover. The fixture supplies the full configuration. No migration or grant should be applied to production from this experiment.

## Optional Warcamp client exercise

Keep the game on a local development server at 127.0.0.1 port 35183. With PGLITE_DIR set as above, run `node server/live/warcampAccountLab.mjs` in a separate terminal. This starts the isolated LiveCamp fixture on loopback port 35185. A new disposable run and two synthetic accounts are created for this process. Stop with Ctrl+C to discard the local fixture.

Use two temporary browser profiles without active cloud sessions. Open [seat 0](http://127.0.0.1:35183/play.html?camp&debug&living&region&gateQA&accountQA=0) and [seat 1](http://127.0.0.1:35183/play.html?camp&debug&living&region&gateQA&accountQA=1). Both clients use the normal 3D Warcamp controls. The explicit development flags disable normal LiveCamp sign-in and select the fixed local fixture endpoint. This path cannot supply an arbitrary destination, a save ID or a real access token. Leave browser-host and vertical traversal flags off.

Walk south to the supper patch. Have both players try to harvest it. Expect one transition, visible to both players. Continue south to cook, salvage the cart, repair the frame three times and inspect the cairn. Refresh one tab mid-route. The world should retain the committed stages. Rejoin movement starts from the server checkpoint, so the authority may need to catch up to the walker. Shared actions do not call the solo reward flow. The test does not make other single-player activities part of the shared economy.

The Node test covers the actual client message codec and the server. The browser smoke test (run `python tools/v33account.py` with PGLITE_DIR set and port 35185 free) reached the supper patch on foot, harvested, retried and verified that the second profile saw the same spent object. Only the first profile advanced to sequence 1. See the [observations](../output/living-v33/account-client.json) and [game view](../output/living-v33/harvest.jpg). The remaining four actions and reconnection used automated protocol checks.
