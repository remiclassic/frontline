# FRONTLINE scenario format (version 1)

A scenario is one JSON object. It is **data only**: the game never runs code from a scenario. Every file is
checked field by field when it is imported or loaded (`validateScenario` in `src/sim/Scenario.ts`). Unknown fields
are dropped, numbers are clamped to their allowed range, unknown values fall back to a default, and text loses the
characters `< > & " \``. Problems are listed in the editor and on import.

Files exported by the game are named `<id>.frontline-scenario.json`.

## Top level

| Field | Type | Allowed | Default |
|---|---|---|---|
| `format` | string | `"frontline-scenario"` (anything else is refused) | — |
| `version` | number | `1` | 1 |
| `id` | string | letters, digits, `-`, `_`; 32 characters | `scenario` |
| `name` | string | 48 characters | `New scenario` |
| `desc` | string | briefing, 400 characters | `""` |
| `map` | string | a built-in battlefield (`valley`, `dust`, `frost`, `iron`, `coast`) or `custom:<id>` for one made in the editor | `valley` |
| `layer` | string | a layer id of that battlefield, `""` for Standard | `""` |
| `mode` | string | any game mode id | `conquest` |
| `playerTeam` | 0 or 1 | 0 = Northwind Coalition (west), 1 = Meridian Pact (east) | 0 |
| `minutes` | number | 2–60 | 15 |
| `difficulty` | string | `casual`, `normal`, `veteran` | `normal` |
| `weather` | string | `clear`, `overcast`, `fog`, `rain` | `clear` |
| `time` | string | `morning`, `afternoon`, `sunset`, `night` | `afternoon` |
| `battlegroups` | [string, string] | `light`, `mechanized`, `armored`, `airmobile`, `logistics`, `recon`, `combined` | both `combined` |
| `tickets` | [number, number] | 1–2000 each | [200, 200] |
| `supplies` | [number, number] | extra construction supplies on each side's supply trucks, 0–1000 | [0, 0] |
| `vehicles` | string[] or null | `null` = what the battlefield and battlegroups give; a list limits vehicles to those types (`rover`, `apc`, `truck`, `atv`, `medic`, `tank`, `heli`, `boat`); `[]` = none | null |
| `teamSize` | number | 2–50, used only when a side lists no squads | 12 |
| `squads` | [squad[], squad[]] | at most 12 squads a side | [[], []] |
| `goals` | goal[] | at most 12 | [] |
| `events` | event[] | at most 40, sorted by time | [] |
| `waves` | wave[] | at most 12 | [] |
| `victory` | victory[] | at most 6 | both sides win on tickets |

## Squad

`{ "name": "Haulers", "kind": "logistics", "roles": ["leader", "engineer", "engineer"], "wave": 0 }`

- `kind`: `infantry`, `vehicle`, `recon`, `logistics` (and any other squad kind the game lists).
- `roles`: classes, one soldier each, up to the largest squad size. Unknown classes are dropped; a squad with none
  is dropped. The player takes the first place of their own side's first squad, with the class they choose.
- `wave` (optional): index into `waves`. The squad stays out of the battle until that wave arrives. The player's
  own squad cannot wait for a wave.

## Goal

`{ "team": 0, "kind": "hold", "obj": "D", "seconds": 360, "text": "Hold the River Crossing" }`

| `kind` | Extra fields | Complete when |
|---|---|---|
| `capture` | `obj` (objective letter) | the side owns the objective |
| `hold` | `obj`, `seconds` (10–3600) | the side has owned it for that long without a break |
| `destroy` | `count` (1–500) | the side has destroyed that many enemy vehicles |
| `eliminate` | `count` | the side has defeated that many enemy soldiers |
| `survive` | `seconds` | that much battle time has passed |

`text` (optional) replaces the generated description on the HUD.

## Event

`{ "at": 240, "kind": "weather", "weather": "rain", "text": "Rain moving in." }`

| `kind` | Fields | Effect |
|---|---|---|
| `message` | `team`, `text` | a radio message to that side |
| `weather` | `weather`, `text` (optional) | the weather changes for everyone |
| `tickets` | `team`, `amount` (−1000–1000), `text` (optional) | tickets added (or taken) |
| `supplies` | `team`, `amount`, `text` (optional) | construction supplies shared among that side's outposts (onto its trucks if it has none) |

`at` is seconds from the start of the battle (0–3600).

## Wave

`{ "at": 180, "team": 1, "tickets": 60, "text": "Second wave committed." }` — at that time the side gains the
tickets, and every squad waiting for this wave starts deploying.

## Victory

`{ "team": 0, "when": "goals" }` — the conditions are checked in order:

- `goals`: the side wins when all of its goals are complete.
- `tickets`: the side wins when the enemy runs out of tickets.
- `time`: the side wins if the battle reaches its time limit (only one side may have this).

If none applies when time runs out, the side with more tickets wins; equal tickets is a draw.

## Operations

Operations (`src/core/Operations.ts`) chain built-in scenarios. Each mission names the next mission after a win
and after a loss. A quarter of the tickets left at the end (at most 100) and 100 construction supplies per win (at
most 300) carry into the next mission. Progress is stored under `frontline.operations` and included in save
backups. Player-made operations are not supported in 0.5.0-alpha.
