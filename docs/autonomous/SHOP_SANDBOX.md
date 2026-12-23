# Royal Outfitters checkout sandbox

This fixture exercises cosmetic purchase behavior locally. It never connects to a payment provider, the live server, Supabase or a real Captain. Nothing purchased here grants game items or modifies Laurels. The original Royal Outfitters preview and normal earned-currency purchases still work.

## Running the fixture

1. Run `node tools/shop-sandbox.mjs` from the repository root.
2. Open [the local Wildwood checkout](http://127.0.0.1:4197/wildwood), or run the game development server with `?shopSandbox` on localhost and use **Test checkout** for the selected armour set. The link is excluded from normal builds and other origins.
3. Start checkout and confirm the simulated order. To test interrupted delivery, stop after starting checkout and use the generated test key under **Test account and recovery** in another browser on the same machine.
4. Restore, then confirm from both browsers. One receipt should appear. Simulate a full refund and reload the other browser to confirm the entitlement disappears. A new purchase creates a separate receipt.
5. Stop the local server to discard all orders. Clear the old key using **New test account** on the next run.

Use synthetic keys only. Anyone with a fixture key and access to this local endpoint can inspect or change that fixture's orders. The server accepts only JSON from its loopback origin. By default, orders and test account keys live in memory.

## Verification

- `node --test tools/shop-sandbox.test.mjs` passed seven tests for retries, account ownership, signed fixture payloads, conflicting event IDs, late payments, refunds, repurchases, unknown products and request boundaries.
- `node node_modules/vitest/vitest.mjs run tests/shop.test.ts` passed six tests, including explicit local opt-in and the existing Laurels workflow.
- `node tools/shop-sandbox-browser.mjs` passed with Chrome and playwright-core available. Two isolated browser contexts shared a synthetic account, recovered a pending order, confirmed it twice and observed a single refunded receipt.

The local issuer signs a simulated event with a per-process HMAC key. The receiver verifies the raw payload and timestamp, checks order ownership and SKU, and rejects event ID conflicts. Refunds are terminal per receipt. This is a fixture protocol. A real provider requires its own test credentials, authenticated checkout, signed webhook verification, durable event handling, price and currency checks, reconciliation and a production entitlement reader. None of those external paths have been enabled or tested here.

## Optional restart tests

Use Node 24 with the built-in SQLite module. Launch `node tools/shop-sandbox.mjs --persist` to create a new local fixture in an automatically named subdirectory of the OS temporary directory. Save the printed resume command and the generated test account key. After stopping the server run `node tools/shop-sandbox.mjs --resume <fixture-name>` and restore the original test account in the recovery panel. The server never accepts arbitrary database paths. The OS can remove temporary files, so this is unsuitable for real purchases.

Only the isolated fixture uses SQLite. It records accepted local checkout commands and account key digests. The mock signing key and browser key are absent from the database. A write transaction serializes replay, validation and journal append with a checksum head. A checksum mismatch, missing ledger or damaged journal stops recovery without silently replacing the original. The checksum detects accidental damage. Anyone with write access could rewrite the journal and checksum together. No external webhook can be verified by this fixture. New processes generate fresh mock signing keys and reconstruct completed orders by replaying the local simulator's accepted commands.

The three persistence tests cover pending order recovery, duplicate fulfillment and late payment after refund, independent connections, account isolation, rejected transaction rollback, missing journal entries and path rejection. Each test removes only the SQLite file and empty temporary directory it created. No persistent fixture is opened by the default command.


## December 17 persistence update

New persistent test databases authenticate each synthetic account's command history with an HMAC derived from its recovery key. SQLite never stores the key. Duplicate checkout, confirmation and refund retries no longer append duplicate entries. A client that remembers its highest version rejects an older valid restore. A new browser without that version cannot detect a rollback to an older authentic database. Existing checksum-only fixtures remain unverified.

The updated suite passed all 12 tests. The two-browser local fixture recovered after a SQLite restart and restored a refund. No live payments or game grants were made.
