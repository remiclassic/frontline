# Ironwild Motion V13

The Sword Arena rack has Weapon and Rival selectors. Pick a weapon and choose Practice duel or Fight for Azure. Rival sets the opposing captain. The gear cards restore the rack selection. A lethal melee attack triggers a paired finish. Reduced motion keeps the standard knockout. The original animation path is available with the ironwild=0 query parameter.

| Weapon | Finish | Contact key |
| --- | --- | ---: |
| Sabre | Draw cut | 58 |
| Sabre + shield | Rim check | 65 |
| Longsword | Descending cross | 74 |
| Axe | Crook and cleave | 77 |
| Maul | Hammer fall | 88 |
| Spear | Long drive | 68 |
| Paired daggers | Crossing blades | 52 |
| Unarmed | Rising cross | 60 |

The animation keys are mapped to the existing hit and knockout events. The visual pose is applied to the equipped characters without changing simulation roots. Sword Arena supports all eight equipment profiles. Battlefield combat uses the equipped field weapon and the existing network protocol. The three extra arena profiles are not new multiplayer inventory items. The bow remains a development study.

## Validation

- The staged WebGL2 and WebGPU games completed all eight seeded arena fights, alternating the winning team. The test sets the defender to 1 HP, feeds attack and movement inputs through Lists, and checks one execution impact and one knockout. The WebGL2 field check used a controlled execution in a Quick Play match. The JPGs are staging captures.
- Production integration tests exercise both roles on every weapon. TypeScript passed. The final focused run passed 424 tests across 46 files. Three opt-in lab checks also passed separately. The production CPU benchmark was run separately.
- The initial full project run passed 4,808 tests, failed 23 and skipped five. Corrections to aiming, ledge grips and recovery resolved 19 failures. Rerunning all seven affected files left four failures in windmill collision, a missing training terrain fixture, mobile grove visibility and meadow visibility. The optional garage bake and long peer campaign were not run.
- The stress test measures CPU sampling of moving full-detail arena actors in Node. It excludes drawing, AI, networking and paired finishes. The separate legacy lab benchmark in cpu.json uses different actors and workloads. The 100-actor target remains open. Use distance and visibility scheduling for crowds and keep active nearby fights at full rate. No physical mobile device or multiplayer session was profiled.

| Actors | Median ms | p95 ms |
| ---: | ---: | ---: |
| 1 | 0.60 | 0.91 |
| 8 | 4.59 | 5.53 |
| 32 | 11.74 | 14.27 |
| 64 | 20.87 | 23.67 |
| 100 | 30.63 | 34.69 |

## Release history

The gameplay release uses the existing published game as its base. Only the affected compiled chunks, their referring chunks and play.html were updated. The development pages are excluded. The local checkpoint contains source, tests and staging helpers. It is a partial workspace snapshot, not an independent checkout.

- 8eb06719 was the previous release
- e566b084 added the paired performances and arena loadouts
- 89ed92e6 protected wall traversal and the game sight line
- 9c7f508a blended the firearm pose back in after a fall

Verified the published assets against the release hashes. All eight fights passed on the public game at 9c7f508a. See [live results](live.json).
