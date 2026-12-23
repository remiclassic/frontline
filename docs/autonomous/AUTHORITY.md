# Battlefield authority audit

## Scope and evidence

Run `node --test server/live/authority.test.mjs` from the repository root with the current generated worker bundle. All nine cases passed locally. The tests use the production Room input decoder and the bundled Match, PlayerController and battlefield simulation. They supply fixture seats and advance the clock manually at 30 Hz. Repeated inputs within each tick test simulation authority independently of transport rate limits.

No production account, WebSocket, hosted service, database, paid resource or live player was involved. These cases do not establish transport security, durable economy integrity or resistance to automated aiming. They cover Green Valley rifleman, team deathmatch and opposing conquest fixtures.

| Boundary | Verified behavior |
| --- | --- |
| Movement and pose | Malformed arrays and non-finite values leave controls unchanged. Analog input is normalized, wheel and pitch bounded. Claimed position, team, score, damage, HP and ammo cannot replace simulation state. One simulated second of oversized steering stays below 10 m of displacement. |
| Rifle | Twelve fire messages per tick still produce shots separated by at least the weapon interval. Each shot spends one round. Firing during reload cannot shorten the configured delay or create reserve ammunition. |
| Loss of control | Expired held input and disconnected reserved seats stop firing. Downed or empty-reserve shooters cannot shoot. |
| Construction | Failed placement and duplicate overlap do not consume stock. Accepted construction debits the camp. Enemy dismantling and repeated refunds fail. Raw build coordinates and supplies are ignored by Room.input. |
| Vehicles | A seat cannot be claimed twice. Opposing players cannot board an occupied enemy aircraft. Switching cannot evict a human pilot. The pilot's gun rejects non-occupants and consecutive shots during cooldown. A distant aircraft ID cannot steer entry. |
| Damage | The simulation ray reaches the enemy behind a friendly soldier and misses when the enemy moves clear. The hit fixture deliberately isolates the geometry above terrain. |
| Loadout | A movement message cannot change class, kit or primary weapon. |

Construction and mount checks call simulation methods directly after server-side fixture placement. Only input tests exercise the Room decoder. The ninth test passes real simulation snapshots through squadFrame and broadcast using a local WebSocket stand-in. Both compressed baseline and delta frames are decoded and inspected. The production worker merges edges across packets, so retain browser and socket tests for transport ordering, skipped frames and queue transitions. Run `server/live/versus.test.mjs`, `server/live/delta.test.mjs` and `server/live/duel.test.mjs` with Node's test runner for the complementary roster, visibility, reconnection and combat coverage.

## Equipment and effects privacy

The opposing-team projection removes private vehicle ammunition, readiness times, fuel, recovery requests, mount ammunition and refill state, truck cargo, camp stock, structure ammunition, power cooldowns and enemy sonar contacts. Vehicle hull health is rounded upward in 25 HP increments and component health to quarter steps, so smoke threshold changes can appear slightly earlier or later than in solo. Active shield strength is reduced to an on/off indicator. A friendly crew retains its actual resources. The co-op projection is unchanged.

The projection retains seat references, tow links, orientation, shot and missile effects, active power durations, visible root and service beam endpoints, and signature effect positions. Tests check that filtering one side leaves the original worker snapshot and opposite view unchanged. The positional vehicle format is shared with LiveMachinery. Keep the indexes in authority.mjs aligned with the encoder when adding new fields.

## Findings and next checks

1. **Combat visibility remains broad.** Team-filtered snapshots hide exact opposing HP, ammo, supplies, personal activity messages and secret route definitions. They still replicate opposing transforms, equipped items and visible animations. Before enabling ranked play, implement server-side visibility and interest filtering with a short grace interval. Apply identical visibility decisions to full frames, patches, marks, audio and spectator views. Test transitions behind occluders and through smoke on both teams.
2. **A valid Captain identity does not establish item provenance.** The account path reads a cloud save for equipment. Keep ranked or paid power, inventory grants and rewards under server-owned entitlements with version checks and idempotent award records. Test a stale revision, repeated settlement and simultaneous device claims using isolated accounts before enabling competitive progression.
3. **Location checks depend on the call path.** PlayerController chooses nearby interactables. Match.enterVehicle, Match.placeStructure and Match.dismantle are also used for scripted actions and do not independently require human interaction range in every case. Keep raw object IDs and coordinates out of gameplay commands. Add a shared human-interaction check for team, range, line of sight and current state before adding new direct interaction messages.
4. **Aim validation is limited.** The decoder bounds finite angles while accepting immediate turns for mouse, touch and controller. Add privacy-preserving aggregate telemetry for impossible motion and firing patterns, compare device-specific baselines and review anomalies before imposing penalties. High sensitivity or one delayed packet alone should not trigger enforcement.
5. **Transport and lifecycle require separate coverage.** The socket handler checks token ownership, setup, message size and rate. This suite does not perform an authenticated reconnect or verify order under worker overload. Use isolated browser clients to check duplicate sessions, permission changes, seat expiry and the first full frame after reconnect. Verify outcomes against the server rather than client UI alone.
6. **Repeat across weapon and vehicle families.** Current evidence uses a rifle and helicopter mount. Extend the same clock-based assertions to burst weapons, launchers, explosives, melee, vehicle repairs, powers and mode-specific interactions. Retain positive controls so a disabled mechanic cannot satisfy a rejection-only test.
