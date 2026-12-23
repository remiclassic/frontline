# Official locker and recovery

This implementation was exercised locally against synthetic accounts. No production migration, live backup or hosted recovery was performed. The database migrations precede any release of the locker or voice sync controls.

## What counts as official

The central PostgreSQL journal is the source for cooperative rewards. Its existing transaction writes the campaign result and the new ledger trigger together. A failure rolls back the transaction. The game client never posts a reward amount, loot roll, item identifier to mint, balance or checkpoint as evidence of victory. Dedicated community servers must never receive the central writer capability, privileged database credentials, or a signed-in user's account token.

Each known field awards 25 XP and 2 scrap once for participation. Its first victory adds 100 XP, 4 scrap and a uniquely identified armor piece. Thornback and Stonemaw add one hide and one horn. Frostfang adds one hide and one crystal. The ledger mirrors existing co-op XP, scrap and harvest rates. It uses a separate four-slot official armor catalog and server-issued UUIDs. Generic armor has no stat modifier. One worn hunt trophy grants the matching signature in eligible hunts and expeditions. Solo random gear, competitive rewards, purchases and offline custom kits remain separate. No paid or tradable currency is introduced.

The migration backfills verified journal rows for linked Captains, including earlier losses followed by wins. Only listed route and battle indexes qualify. Extend the database catalog before releasing new qualifying fields. The original saves, their retained revisions and the solo locker stay untouched. No client-supplied XP, scrap, receipt, purchase or item is imported. Existing solo progression remains available offline. The official tab can be smaller than a player's solo locker.

Authenticated callers use the following functions. Their identity comes from the session. Every command checks that the Captain belongs to that owner.

| RPC | Behavior |
| --- | --- |
| `official_load(p_captain)` | Read latest post-transaction state, including equipped IDs and materials |
| `official_change(p_captain,p_request,p_expected,p_action,p_value)` | Equip, unequip or salvage an owned UUID, or craft a named slot |
| `official_history(p_captain,p_before)` | Read up to 25 newest entries below an optional revision |
| `official_signature(p_captain)` | Resolve a worn hunt trophy from the trusted ledger for official play |
| `voice_preferences(p_owner,p_patch)` | Validate authenticated owner, merge explicit volume and mute changes and return current preferences |

Crafting costs six scrap. Salvage returns two scrap and requires unequipping first. A transaction lock serializes commands for each account and Captain. Different requests using the same revision cannot both apply. A duplicate request with the same arguments returns the latest state, even if later rewards arrived. Reusing an ID for another command fails. Reconciliation validates every equipped reference and rejects duplicate item IDs. The newest complete ledger row supplies the authoritative state on refresh, including after a lost response. The ledger keeps complete snapshots for rollback. Large-scale storage growth and real multi-connection contention still need measurement.

The official server reads the worn trophy at authentication. Reconnect after changing or salvaging a trophy. An already connected session retains the prior selection until reconnect. An unavailable RPC falls back to class signatures. Client-authored hunter JSON cannot grant a live trophy, including from an otherwise valid custom save. Solo play still uses the existing hunter system.

## Restore and rollback drill

The drill constructs fresh, in-memory PGlite databases. There is no connection string or production endpoint. The test generates the identities, snapshots, AES-256-GCM key and temporary archive locally. It closes the source database before restoring. The archive authenticates the schema version and is bound to the owner and Captain. A restore requires that the destination already contain the synthetic account. It rejects a different owner, wrong key, damaged ciphertext, incompatible data or an occupied destination. Importing an exact existing match is a no-op.

The archive covers `captain_saves`, `official_ledger`, `coop_journal`, `bell_runs` and `party_studies`. It excludes auth secrets, other Captains, account settings and payment records. The drill checks the retained first save and latest 30 revisions, including a gap. It restores the trusted ledger before replaying journal inserts, so reissued rewards fail comparison. It verifies every row, re-enables the save validation trigger within the same local transaction and checks that a deliberate failure rolls back. Browser clients never receive access to this recovery helper.

For a mistaken locker transaction in staging, inspect history and the desired snapshot with `frontline_private.official_at(owner,captain,revision)`. A privileged operator can append a new transaction with `frontline_private.official_apply(owner,captain,'support/' || ticket,expected_revision,'restore',target_revision::text)`. Use a unique ticket and verify the resulting inventory. This restores the entire earlier locker, including balances, without deleting old receipts. Later wins remain consumed, so review intervening legitimate rewards before choosing a target. To reverse a mistaken restore, append another restore to the previous head. This operation cannot restore an account, revive a deleted auth identity or reverse a payment.

Production preparation remains separate. Verify backup retention and a restore point, test a restore in an isolated staging project, review the grant and trigger changes, compare eligible journal counts against projected receipts, and take a fresh backup before any live migration. Preserve the writer capability separately. The synthetic archive is a drill, not a scheduled backup system. Existing accounts continue to use email sign-in codes. Loss of the email account still requires account support.

## Voice privacy

The player opts in separately on each browser and account. Only the official relay and a linked owner receive the control. The server stores nearby and radio volume and the directional listener aliases of muted speakers. Browser mutes migrate when that speaker appears in a verified roster. No microphone choice, audio, device ID, privacy scope or microphone consent is synchronized. A stable relay alias secret is required across upgrades. Rotating it changes aliases. Voice stays off if account mute lookup fails or a legacy relay cannot verify aliases. Turning sync off keeps known mutes in the browser and leaves the account record for other devices.

## Repeating the checks

Use Node 24, project dependencies, installed Chrome and a separate npm prefix containing `@electric-sql/pglite` (tested with 0.6.3) and `playwright-core`. Point `PGLITE_DIR` at that prefix and include its `node_modules` in `NODE_PATH`. Run sequentially from the repository root.

```powershell
node --test --test-concurrency=1 server/live/economy.test.mjs server/live/economy.check.mjs server/live/economyRecovery.check.mjs
node tools/economy-browser.mjs
node tools/voice-browser.mjs
node node_modules/vitest/vitest.mjs run tests/officialHunt.test.ts
node node_modules/typescript/bin/tsc --noEmit
```

Two isolated Chrome contexts use the real UI modules and disposable PostgreSQL functions in the economy test. Authentication, HTTP and the voice socket are intercepted locally. The separate voice test exercises the real loopback relay with synthetic microphone input. No physical device or hosted database is involved.

## Files

- Database migrations in `supabase/migrations/20261217125519_official_economy.sql` and `supabase/migrations/20261217130049_voice_preferences.sql`
- Locker adapter and declarations in `server/live/economy.mjs` and `server/live/economy.d.mts`
- Live trophy validation in `server/live/index.mjs` and `server/live/field.ts` with `tests/officialHunt.test.ts`
- UI in `src/warcamp/OfficialLocker.ts`, `src/warcamp/VoiceChat.ts` and their mounting code in `src/warcamp/LiveCamp.ts`
- Local-only recovery in `server/live/economyRecovery.mjs` and `server/live/economyRecovery.check.mjs`
- Additional tests in `server/live/economy.test.mjs`, `server/live/economy.check.mjs` and `tools/economy-browser.mjs`
