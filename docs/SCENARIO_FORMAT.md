# FRONTLINE scenario and package format (scenario version 1, package version 1)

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
| `map` | string | a built-in battlefield (`valley`, `dust`, `frost`, `iron`, `coast`, `alpine`, `reactor`, `medcoast`, `jungle`, `capital`) or `custom:<name>` for one made in the editor | `valley` |
| `layer` | string | a layer id of that battlefield, `""` for Standard | `""` |
| `mode` | string | any game mode id | `conquest` |
| `playerTeam` | 0 or 1 | 0 = the west side, 1 = the east side | 0 |
| `minutes` | number | 2–60 | 15 |
| `difficulty` | string | `casual`, `normal`, `veteran` | `normal` |
| `weather` | string | `clear`, `overcast`, `fog`, `rain` | `clear` |
| `time` | string | `morning`, `afternoon`, `sunset`, `night` | `afternoon` |
| `battlegroups` | [string, string] | `light`, `mechanized`, `armored`, `airmobile`, `logistics`, `recon`, `combined`, or a faction's signature battlegroup (`rearguard`, `strike`, `mountain`, `bastion`, `marines`, `rangers`); a signature battlegroup on another faction becomes its base battlegroup | both `combined` |
| `tickets` | [number, number] | 1–2000 each | [200, 200] |
| `supplies` | [number, number] | extra construction supplies on each side's supply trucks, 0–1000 | [0, 0] |
| `vehicles` | string[] or null | `null` = what the battlefield and battlegroups give; a list limits vehicles to those types (`rover`, `apc`, `truck`, `atv`, `medic`, `tank`, `heli`, `boat`); `[]` = none | null |
| `teamSize` | number | 2–50, used only when a side lists no squads | 12 |
| `squads` | [squad[], squad[]] | at most 12 squads a side | [[], []] |
| `goals` | goal[] | at most 12 | [] |
| `events` | event[] | at most 40, sorted by time | [] |
| `waves` | wave[] | at most 12 | [] |
| `victory` | victory[] | at most 6 | both sides win on tickets |
| `factions` | [string, string] | *0.6, optional.* West then east: `nwc`, `mdp`, `aurora`, `karst`, `tidewater`, `ironwood`; not the same twice. Looks and radio only | Northwind Coalition v Meridian Pact |
| `briefing` | string | *0.6, optional.* Shown on the deploy screen and in campaigns, 900 characters | — |
| `rating` | number | *0.6, optional.* Difficulty 1 (gentle) to 5 (hard), shown as dots | — |
| `owners` | object | *0.6, optional.* Who holds an objective at the start: `{ "D": 0 }` (0 west, 1 east, −1 neutral), at most 12 letters; ignored in Invasion, King of the Hill, Team Deathmatch and Survival | the layer's owners |

Older files without the 0.6 fields load unchanged.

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

`optional: true` (0.6) makes a goal a bonus: it is shown with an OPTIONAL tag, counted in the debrief, and not
needed for a `goals` victory. A side whose victory is `goals` needs at least one required goal.

**Defences.** The commander AI sends squads at objectives named in its side's open goals and guards held points the
enemy's required goals name. In a scenario with `owners`, squads sent to guard a held point make their first
deployment on it. Built-in defence missions give the attacker a `hold` goal of 90 seconds rather than a `capture`,
so one brief loss of the point does not end the battle.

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

## Campaigns and operations

Campaigns and operations (`src/core/Campaigns.ts`, `src/core/Operations.ts`) chain built-in scenarios. Each
mission names the next mission after a win and after a loss. A quarter of the tickets left at the end (at most 100)
and 100 construction supplies per win (at most 300) carry into the next mission. Progress is stored under
`frontline.operations` and included in save backups; each recorded mission also keeps how many required and
optional goals were done. Player-made campaigns are not supported in 0.6.0-alpha.

## Packages

A package bundles battlefields and scenarios into one file, `<name>.frontline-package.json`:

`{ "format": "frontline-package", "version": 1, "name": "…", "author": "…", "description": "…", "created": "2026-12-11", "maps": [ … ], "scenarios": [ … ] }`

- At most 4 MB, 20 battlefields and 100 scenarios. A single battlefield or scenario file is accepted too.
- Battlefields go through the same normaliser as an editor import (`normalizeMap`), scenarios through
  `validateScenario`. Nothing is saved until the player has seen the preview and chosen IMPORT ALL.
- A battlefield whose name is taken here is saved as "Name (2)" and the package's scenarios are pointed at it; a
  scenario whose id is taken is added as a copy. Nothing already saved is overwritten.
- The preview notes scenarios whose battlefield is missing, or that name objectives their battlefield does not have.
- A package from a newer version is read as far as this version understands it, with a warning.
