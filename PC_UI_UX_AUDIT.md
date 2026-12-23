# Interface Reforged • PC audit

The source index in [PC_SCREEN_INVENTORY.md](PC_SCREEN_INVENTORY.md) records runtime entry points and static actions. Conditional routes can share one panel. Only rendered checks in [PC_UI_VALIDATION_REPORT.md](PC_UI_VALIDATION_REPORT.md) count as visual review.

| Area | Finding | Intervention and dependency |
|---|---|---|
| First launch | Account and Captain selection precede the game HUD. Login, restore and conflict prompts have separate focus lifetimes. | Keep CloudPanel and CaptainSelect native dialogs. Scope the PC skin away from touch. Preserve all save decisions. |
| Exploration | Two service toolbars compete with movement instructions. Characters and Barracks duplicate an entry. | Keep identity, nearby Use, tracking, world map and Deploy. Put management in Q. Preserve station actions and keyboard handlers. |
| War Table | The separate Play button opens a different mission from Quick Play. Page controls fragment discovery. | Use a single selected mission and one launch action, grouped search, map artwork, party and kit access. Route through Warcamp.act. |
| Battle | The ability panel extends the minimap, the shop covers ammo, roster rows repeat orders and tutorial cards occupy the sightline. | Anchor equipment to the lower edge, retain alert text and indicators, compact vitals, move hints and expose independent PC settings. |
| Tactical maps | Coordinates come from camera and world projection. A CSS zoom on the canvas alone desynchronizes controls. | Keep map-space calculations, scale controls independently, preserve intelligence checks. |
| Equipment | The Locker combines filtering, lists and inspection in a narrow two-column surface. | Separate filters, selection and inspection where width allows. Preserve existing confirmation, preview and salvage handlers. |
| Social | Account, party, chat, world and matchmaking use separate lifetimes and asynchronous events. | Keep the live socket owner, give the party entry a persistent location in Play, protect typing and modal input. |
| Economy and housing | Different station panels own shopping, crafting and furnishing. | Preserve costs, item identities and destructive-action guards. Apply shared focus and selection rules. |
| Campaign and adventures | Story reads, cinematics, arena and extraction modes have custom displays and rewards. | Keep original state and lore. Do not turn local story rewards into server progression. |
| System | UI zoom and HUD size share a settings store with touch. Developer diagnostics use separate routes. | Store PC layout separately. Keep renderer controls and development flags independent. |

The existing project supplies portraits, item atlases, field illustrations, ability glyphs and heraldry. Reuse the actual game assets and map data. No separate screenshot was attached with this brief.

## Desktop follow-up

Moved the Blackwake ability bar below map controls to clear the objective. Restored photo inputs to 28px, constrained the camera hint, suppressed conflicting overlays and brought territory badges inside their buttons. Cleared stale connection text on account forms and redirected housing navigation when the life context is missing.
