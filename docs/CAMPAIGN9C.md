# Grand Campaign, Phase 9C

## Per-system validation

- Reinforcements. src/core/Realm.ts and src/Game.ts now share applyReinforcements with the autonomous campaign harness. Both economies affect deployments. Siege defenders have unlimited tickets under existing victory rules. General forces cost no stores and signature groups require three. Control of the coast and Iron District determines extra supply income for their respective owners. Rival decisions remain a simple resource threshold.
- Army recovery. src/ui/RealmUI.ts exposes a confirmed two-store action for up to 20 army once per turn. The selected group falls back to Combined Arms when resources run short. The atlas displays opponent army, stores, group and reinforcement level.
- Settlement. Old version 1 records remain readable and initialize optional fields upon settlement. Invalid regions, sides, groups, results and economy bounds are rejected. Deployment checks for stale slots. Saving verifies the committed text. This cannot guarantee an atomic transaction across multiple browser tabs or storage keys. tests/campaign9c.test.ts covers legacy slots, independent spending, wrong sides and groups, rejected stale writes, quota failures and silent dropped writes. tests/realm.test.ts covers three-keep victory and defeat by loss of the last territory with scripted results.
- Faction compatibility. src/sim/Battlegroups.ts accepts only own group keys. tests/factions9c.test.ts initializes 78 real matches with all 6 × 13 requested combinations on both sides and checks effective groups, ticket multipliers, truck capacity, classes and support preconditions. No balance changes from small samples.
- Existing faction reputation remains governed by Career.record following accepted game settlements. tests/career.test.ts checks its accounting. The headless simulation below does not exercise browser career awards.

## Actual simulation

Run `npx vitest run --config tools/vitest.balance.config.ts tools/campaign.sim.ts`. The [round log](phase9c/campaign.json) was produced during Phase 9C development. The harness passes the real campaign config to a fresh simulation with an AI filling the human slot. Decisions prioritize accessible castles. Normal match rules, including the ten-minute timer, decide results. An isolated map-backed store persists turns and companion records. Clover's participation counter is asserted before and after each round.

|ID|Faction|Rounds|Won|Lost|Outcome|
|---|---|---:|---:|---:|---|
|93|nwc|10|5|5|Turn limit|
|124|aurora|24|12|12|Turn limit|
|203|nwc|14|6|8|Turn limit|
|411|mdp|14|7|7|Turn limit|
|512|aurora|8|6|2|Victory|
|631|karst|14|5|9|Turn limit|
|704|tidewater|13|9|4|Victory|
|855|ironwood|8|5|3|Victory|

All 105 matches terminated on their own. Turn limits stop subsequent launches and never alter results. Three runs reached natural campaign victory. No run reached natural campaign defeat. These checks cannot establish comprehensive faction balance or human enjoyment. Human campaign play, multi-tab race testing and physical mobile layout verification remain outstanding.
