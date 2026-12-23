# Housing and saved games

Homes travel with the existing Warcamp and Hunter records in **About & saves**. Keep both records together when backing up or restoring. The game uses browser storage on the current origin. Clearing that storage removes the local save. Private sessions can discard changes when the last window closes.

## Existing players

The Warcamp record accepts an optional `housing` field. A record without it receives a furnished 201 and starter stock in memory. The first successful housing change stores that layout. No crowns are spent to migrate. The Hunter record accepts an optional `furnishings` collection and defaults to zero crafted copies. Other progression and existing version keys stay in place.

| Record | Saved data |
| --- | --- |
| `frontline.warcamp.hearth.v1` | Crowns, company and `housing` with version 1, owned rooms, granted and purchased counts, claimed awards and up to 12 recent IDs |
| `frontline.hunter.v1` | Materials, accomplishments and `furnishings` counts earned by crafting |
| Career | Existing medals, wins and battle history used to unlock displays |

Each owned room stores upgrade level, wall and floor palette indices and an ordered list of pieces. Each piece stores a stable catalogue ID, inn-local X and Z coordinates in metres, quarter turns, dye index and an on/off flag. Height comes from the floor, mounting point or supporting surface. Room numbers, catalogue IDs and palette order are part of the save format. Door positions, guests, camera state, unconfirmed previews and undo history are temporary.

## Avoiding lost or duplicated items

The optional `housing.life` record stores the current battle count, completed activities, bookmarks, finished books, best pairs score, growing cutting, harvest count and letter recipient. Earlier version 1 homes gain these fields on first use. [HomeDays](../src/warcamp/housing/HomeDays.ts) applies the gift, crown or bond change together with progress. The next credited battle settles Well rested in the Warcamp payout before incrementing the battle count. A new count refreshes the checklist. Active cuttings, bookmarks, completed stories and personal bests carry over. The physical pose, clock selection and unfinished matching board are temporary.

- [HomeStore](../src/warcamp/housing/HomeStore.ts) saves a purchase or upgrade with the crown debit in a single Warcamp write. Each earned keepsake is claimable once. Crafting writes the material debit and crafted output together in Hunter.
- Available copies equal the sum of furniture grants, purchases, claims and crafted output minus every placed copy across all homes. Moving an item between apartments requires storing it first. Undo replaces the room layout and rechecks available copies.
- [HomePlan](../src/warcamp/housing/HomePlan.ts) checks room ownership, bounds, door clearance, supported placements and walking access. [SaveData](../src/core/SaveData.ts) validates the optional fields during import.
- Housing actions use the Web Locks API when available. The existing ledgers check for changed snapshots before writing. On browsers without Web Locks there is no cross-tab mutex. Reload a stale tab before trying again.
- If the housing field fails validation, the starter layout can still be displayed. Home edits are blocked to preserve the saved record. Restore a known good backup. If browser storage is disabled or full, check the on-screen save warning before leaving.

Run `node node_modules/vitest/vitest.mjs run tests/housing.test.ts tests/socialInn.test.ts` to check migration, recovery, missing funds, stale tabs, grants, furnishing stock and shared company rewards.
